const pool=require("../config/database"), asyncHandler=require("../utils/asyncHandler"), audit=require("../utils/audit");
const path=require("path"), fs=require("fs");
const {isThirdYear,normaliseFullName}=require("../utils/studentYear");
const {canAccessRecipe}=require("../utils/recipeAccess");
const {validateIngredientMetadata}=require("../utils/ingredientMetadata");
const fields=`r.RecipeID AS id,r.Title AS title,r.Description AS description,r.CategoryID AS categoryId,
 c.CategoryName AS categoryName,r.SubmittedBy AS submittedBy,u.FullName AS student,
 r.DishPhoto AS dishPhoto,r.PDFFile AS pdfFile,r.DateSubmitted AS submittedAt,r.Status AS status,
 r.Visibility AS visibility,r.IsSubjectSubmission AS subjectOnly,r.AssignedFacultyID AS assignedFacultyId,
 r.SubjectClassID AS classId,
 af.FullName AS assignedFacultyName,r.ReviewedBy AS reviewedBy,rv.FullName AS reviewer,
 r.DateReviewed AS reviewedAt,r.Remarks AS reviewRemarks,
 r.prep_time_minutes AS prepTime,r.cook_time_minutes AS cookTime,r.total_duration_minutes AS totalDuration,
 r.is_copy AS isCopy,r.original_recipe_id AS originalRecipeId,r.duplication_rule AS duplicationRule,
 r.is_active AS active,r.is_edited AS edited,r.last_edited_by AS lastEditedBy,r.last_edited_at AS lastEditedAt`;
async function accessRecord(id){
 const [rows]=await pool.execute("SELECT RecipeID,SubmittedBy,Status,Visibility,IsSubjectSubmission,AssignedFacultyID,is_active,DishPhoto,PDFFile FROM recipe WHERE RecipeID=?",[id]);
 return rows[0]||null;
}
async function details(id,executor=pool){
 const [rows]=await executor.execute(`SELECT ${fields} FROM recipe r JOIN category c ON c.CategoryID=r.CategoryID JOIN \`user\` u ON u.UserID=r.SubmittedBy LEFT JOIN \`user\` rv ON rv.UserID=r.ReviewedBy LEFT JOIN \`user\` af ON af.UserID=r.AssignedFacultyID WHERE r.RecipeID=?`,[id]);
 if(!rows.length)return null;
 const [ings]=await executor.execute(`SELECT ri.RecipeIngredientID AS id,i.IngredientID AS ingredientId,i.IngredientName AS name,ri.Quantity AS quantity,ri.Unit AS unit,ri.OriginLocality AS originLocality,ri.IngredientType AS ingredientType,ic.category_name AS categoryName FROM recipe_ingredient ri JOIN ingredient i ON i.IngredientID=ri.IngredientID LEFT JOIN ingredient_categories ic ON ic.ingredient_category_id=i.ingredient_category_id WHERE ri.RecipeID=? ORDER BY i.IngredientName`,[id]);
 const [steps]=await executor.execute("SELECT StepID AS id,StepNumber AS stepNumber,Instruction AS instruction FROM recipe_step WHERE RecipeID=? ORDER BY StepNumber",[id]);
 return {...rows[0],ingredients:ings,steps};
}
exports.list=asyncHandler(async(req,res)=>{
 const {search="",categoryId,status}=req.query;
 const clauses=[],args=[];
 if(!req.user||req.user.Role==="CommunityMember"){
  clauses.push("r.Status='Approved'","r.is_active=1","r.Visibility='Public'");
 }else if(req.user.Role==="Student"){
  clauses.push("((r.Visibility='Public' AND r.Status='Approved' AND r.is_active=1) OR r.SubmittedBy=?)");
  args.push(req.user.UserID);
 }else{
  clauses.push("(r.Visibility='Public' OR r.SubmittedBy=? OR (r.AssignedFacultyID=? AND ?='Faculty'))");
  args.push(req.user.UserID,req.user.UserID,req.user.Role);
 }
 if(status){clauses.push("r.Status=?");args.push(status);}
 if(categoryId){clauses.push("r.CategoryID=?");args.push(categoryId);}
 if(search.trim()){clauses.push("(r.Title LIKE ? OR r.Description LIKE ? OR u.FullName LIKE ?)");args.push(`%${search.trim()}%`,`%${search.trim()}%`,`%${search.trim()}%`);}
 const where=clauses.length?`WHERE ${clauses.join(" AND ")}`:"";
 const [rows]=await pool.execute(`SELECT ${fields} FROM recipe r JOIN category c ON c.CategoryID=r.CategoryID JOIN \`user\` u ON u.UserID=r.SubmittedBy LEFT JOIN \`user\` rv ON rv.UserID=r.ReviewedBy LEFT JOIN \`user\` af ON af.UserID=r.AssignedFacultyID ${where} ORDER BY r.DateSubmitted DESC`,args);
 res.json(rows);
});
exports.get=asyncHandler(async(req,res)=>{
 const recipe=await details(req.params.id);
 if(!recipe)return res.status(404).json({message:"Recipe not found."});
 const record={SubmittedBy:recipe.submittedBy,Status:recipe.status,Visibility:recipe.visibility,is_active:recipe.active,AssignedFacultyID:recipe.assignedFacultyId};
 if(!canAccessRecipe(record,req.user))return res.status(404).json({message:"Recipe not found."});
 res.json(recipe);
});
exports.file=asyncHandler(async(req,res)=>{
 const column=req.params.type==="photo"?"DishPhoto":req.params.type==="pdf"?"PDFFile":null;
 if(!column)return res.status(404).json({message:"Recipe file not found."});
 const recipe=await accessRecord(req.params.id);
 if(!recipe||!canAccessRecipe(recipe,req.user))return res.status(404).json({message:"Recipe file not found."});
 const uploadsRoot=path.resolve(process.env.UPLOAD_DIR||"uploads");
 const filePath=path.resolve(uploadsRoot,recipe[column]);
 if(!filePath.startsWith(`${uploadsRoot}${path.sep}`))return res.status(404).json({message:"Recipe file not found."});
 try{await fs.promises.access(filePath);}catch(error){if(error.code==="ENOENT")return res.status(404).json({message:"Recipe file not found."});throw error;}
 res.sendFile(filePath);
});
exports.create=asyncHandler(async(req,res)=>{
 const {title,description,categoryId,prepTime=0,cookTime=0,ingredients="[]",steps="[]",originalRecipeId,submissionType="Public",facultyName="",classId=""}=req.body;
 if(!title?.trim()||!categoryId||!req.files?.dishPhoto?.[0]||!req.files?.pdfFile?.[0])return res.status(400).json({message:"Title, category, dish image, and PDF are required."});
 if(!["Public","Subject"].includes(submissionType))return res.status(400).json({message:"Choose a valid submission type."});
 let assignedFacultyId=null;
 let subjectClassId=null;
 if(submissionType==="Subject"){
  const [students]=await pool.execute("SELECT YearLevel FROM student WHERE UserID=?",[req.user.UserID]);
  if(!students.length||!isThirdYear(students[0].YearLevel))return res.status(403).json({message:"Only third-year students can submit a recipe for a subject."});
  subjectClassId=String(classId||"").trim();
  if(!subjectClassId)return res.status(400).json({message:"Enter the class ID for this subject submission."});
  if(subjectClassId.length>100)return res.status(400).json({message:"The class ID must be 100 characters or fewer."});
  const requestedName=normaliseFullName(facultyName);
  if(!requestedName)return res.status(400).json({message:"Enter the faculty member's full name."});
  const [faculty]=await pool.execute("SELECT UserID,FullName FROM `user` WHERE Role='Faculty'");
  const matches=faculty.filter((member)=>normaliseFullName(member.FullName)===requestedName);
  if(!matches.length)return res.status(400).json({message:"No faculty account matches that full name."});
  if(matches.length>1)return res.status(409).json({message:"More than one faculty account matches that name. Contact an administrator to resolve the duplicate names."});
  assignedFacultyId=matches[0].UserID;
 }
 let ing,st;try{ing=JSON.parse(ingredients);st=JSON.parse(steps);}catch{return res.status(400).json({message:"Ingredients and steps must be valid JSON arrays."});}
 if(!Array.isArray(ing)||!Array.isArray(st))return res.status(400).json({message:"Ingredients and steps must be arrays."});
 const ingredientMetadataError=validateIngredientMetadata(ing);
 if(ingredientMetadataError)return res.status(400).json({message:ingredientMetadataError});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const photo=path.posix.join("images",req.files.dishPhoto[0].filename),pdf=path.posix.join("pdfs",req.files.pdfFile[0].filename);
  const visibility=submissionType==="Subject"?"Private":"Public";
  const [r]=await conn.execute(`INSERT INTO recipe(Title,Description,CategoryID,SubmittedBy,DishPhoto,PDFFile,Status,Visibility,IsSubjectSubmission,AssignedFacultyID,SubjectClassID,prep_time_minutes,cook_time_minutes,is_copy,original_recipe_id) VALUES(?,?,?,?,?,?,'Pending',?,?,?,?,?,?,?,?)`,
  [title.trim(),description||null,categoryId,req.user.UserID,photo,pdf,visibility,submissionType==="Subject"?1:0,assignedFacultyId,subjectClassId,Number(prepTime)||0,Number(cookTime)||0,originalRecipeId?1:0,originalRecipeId||null]);
  const recipeId=r.insertId;
  for(const item of ing){
   if(!item.name?.trim())continue;
   let [found]=await conn.execute("SELECT IngredientID FROM ingredient WHERE IngredientName=?",[item.name.trim()]);
   let ingredientId;
   if(found.length)ingredientId=found[0].IngredientID;
   else {const [created]=await conn.execute("INSERT INTO ingredient(IngredientName,ingredient_category_id) VALUES(?,?)",[item.name.trim(),item.categoryId||null]);ingredientId=created.insertId;}
   await conn.execute("INSERT INTO recipe_ingredient(RecipeID,IngredientID,Quantity,Unit,OriginLocality,IngredientType) VALUES(?,?,?,?,?,?)",[recipeId,ingredientId,Number(item.quantity)||0,String(item.unit||"").slice(0,20),item.ingredientType==="Regional Speciality"?item.originLocality.trim():null,item.ingredientType]);
  }
  for(let i=0;i<st.length;i++){if(st[i].instruction?.trim())await conn.execute("INSERT INTO recipe_step(RecipeID,StepNumber,Instruction) VALUES(?,?,?)",[recipeId,i+1,st[i].instruction.trim()]);}
  if(originalRecipeId) await conn.execute("INSERT INTO recipe_duplication_log(source_recipe_id,new_recipe_id,copied_by,override_reason) VALUES(?,?,?,?)",[originalRecipeId,recipeId,req.user.UserID,"Submitted as a revision."]);
  await conn.commit();
    await audit(
      req.user.UserID,
      "CREATE",
      "Recipe",
      recipeId,
      submissionType==="Subject"?"Submitted private subject recipe.":`Submitted recipe: ${title.trim()}`,
    );
  res.status(201).json({message:"Recipe submitted for faculty review.",recipe:await details(recipeId)});
 }catch(e){await conn.rollback();throw e;}finally{conn.release();}
});
exports.update=asyncHandler(async(req,res)=>{
 const id=req.params.id,old=await accessRecord(id);
 if(!old||!canAccessRecipe(old,req.user))return res.status(404).json({message:"Recipe not found."});
 if(req.user.Role==="Student"&&(old.SubmittedBy!==req.user.UserID||old.Status==="Pending"))return res.status(403).json({message:"You can only edit your own reviewed submissions."});
 if(["Faculty","Admin"].includes(req.user.Role)&&old.Visibility==="Private"&&!(req.user.Role==="Faculty"&&old.AssignedFacultyID===req.user.UserID))return res.status(404).json({message:"Recipe not found."});
 const {title,description,categoryId,prepTime,cookTime}=req.body;
 const sets=[],args=[];
 for(const [k,v] of [["Title",title],["Description",description],["CategoryID",categoryId],["prep_time_minutes",prepTime],["cook_time_minutes",cookTime]])if(v!==undefined){sets.push(`\`${k}\`=?`);args.push(v);}
 if(req.files?.dishPhoto?.[0]){sets.push("DishPhoto=?");args.push(path.posix.join("images",req.files.dishPhoto[0].filename));}
 if(req.files?.pdfFile?.[0]){sets.push("PDFFile=?");args.push(path.posix.join("pdfs",req.files.pdfFile[0].filename));}
 if(!sets.length)return res.status(400).json({message:"No changes supplied."});
 sets.push("is_edited=1","last_edited_by=?","last_edited_at=NOW()");args.push(req.user.UserID,id);
 await pool.execute(`UPDATE recipe SET ${sets.join(",")} WHERE RecipeID=?`,args);
 await audit(req.user.UserID,"UPDATE","Recipe",id,"Updated recipe details.");
 res.json({message:"Recipe updated.",recipe:await details(id)});
});
exports.review=asyncHandler(async(req,res)=>{
 const {status,remarks}=req.body;
 if(!["Pending","Approved","Rejected"].includes(status))return res.status(400).json({message:"Invalid recipe status."});
 const recipe=await accessRecord(req.params.id);
 if(!recipe)return res.status(404).json({message:"Recipe not found."});
 if(recipe.Visibility==="Private"&&!(req.user.Role==="Faculty"&&recipe.AssignedFacultyID===req.user.UserID))return res.status(404).json({message:"Recipe not found."});
 if(recipe.IsSubjectSubmission&&!(req.user.Role==="Faculty"&&recipe.AssignedFacultyID===req.user.UserID))return res.status(403).json({message:"Only the assigned instructor can review this subject submission."});
 const [r]=await pool.execute("UPDATE recipe SET Status=?,ReviewedBy=?,DateReviewed=NOW(),Remarks=? WHERE RecipeID=?",[status,req.user.UserID,remarks||null,req.params.id]);
 if(!r.affectedRows)return res.status(404).json({message:"Recipe not found."});
 await audit(req.user.UserID,"REVIEW","Recipe",req.params.id,`Changed recipe status to ${status}.`);
 res.json({message:`Recipe ${status.toLowerCase()}.`});
});
exports.setActive=asyncHandler(async(req,res)=>{
 const recipe=await accessRecord(req.params.id);
 if(!recipe||!canAccessRecipe(recipe,req.user))return res.status(404).json({message:"Recipe not found."});
 if(recipe.Visibility==="Private"&&!(req.user.Role==="Faculty"&&recipe.AssignedFacultyID===req.user.UserID))return res.status(404).json({message:"Recipe not found."});
 const [r]=await pool.execute("UPDATE recipe SET is_active=? WHERE RecipeID=?",[req.body.active?1:0,req.params.id]);
 if(!r.affectedRows)return res.status(404).json({message:"Recipe not found."});
 await audit(req.user.UserID,"VISIBILITY","Recipe",req.params.id,`Set recipe visibility to ${req.body.active?"active":"inactive"}.`);
 res.json({message:"Recipe visibility updated."});
});
exports.setVisibility=asyncHandler(async(req,res)=>{
 const {visibility}=req.body;
 if(!["Public","Private"].includes(visibility))return res.status(400).json({message:"Choose Public or Private visibility."});
 const recipe=await accessRecord(req.params.id);
 if(!recipe)return res.status(404).json({message:"Recipe not found."});
 if(req.user.Role!=="Student"||recipe.SubmittedBy!==req.user.UserID)return res.status(403).json({message:"Only the recipe uploader can change its visibility."});
 if(recipe.Status!=="Approved")return res.status(409).json({message:"Recipe visibility can only be changed after faculty approval."});
 await pool.execute("UPDATE recipe SET Visibility=? WHERE RecipeID=?",[visibility,req.params.id]);
 await audit(req.user.UserID,"VISIBILITY","Recipe",req.params.id,`Set recipe visibility to ${visibility.toLowerCase()}.`);
 res.json({message:`Recipe set to ${visibility.toLowerCase()}.`});
});
exports.remove=asyncHandler(async(req,res)=>{
 const reason=String(req.body.reason||"").trim();
 if(!reason)return res.status(400).json({message:"A purge reason is required."});
 if(reason.length>2000)return res.status(400).json({message:"The purge reason must be 2000 characters or fewer."});
 const conn=await pool.getConnection();
 try{
  await conn.beginTransaction();
  const [rows]=await conn.execute(
   "SELECT RecipeID,SubmittedBy,Status,Visibility,is_active,AssignedFacultyID,Title FROM recipe WHERE RecipeID=? FOR UPDATE",
   [req.params.id],
  );
  const recipe=rows[0];
  if(!recipe||!canAccessRecipe(recipe,req.user)){
   await conn.rollback();
   return res.status(404).json({message:"Recipe not found."});
  }
  const [result]=await conn.execute("DELETE FROM recipe WHERE RecipeID=?",[req.params.id]);
  if(!result.affectedRows){
   await conn.rollback();
   return res.status(404).json({message:"Recipe not found."});
  }
  const message=`Your recipe "${recipe.Title}" was permanently deleted by ${req.user.FullName}. Reason: ${reason}`;
  await conn.execute(
   "INSERT INTO notification(UserID,Title,RecipeTitle,Message) VALUES(?,?,?,?)",
   [recipe.SubmittedBy,"Recipe purged",recipe.Title,message],
  );
  await conn.commit();
 }catch(error){
  await conn.rollback();
  if(error.code==="ER_ROW_IS_REFERENCED_2")return res.status(409).json({message:"This recipe is linked to other records and cannot be purged."});
  throw error;
 }finally{
  conn.release();
 }
 await audit(req.user.UserID,"DELETE","Recipe",req.params.id,`Purged recipe. Reason: ${reason}`);
 res.json({message:"Recipe deleted and uploader notified."});
});
