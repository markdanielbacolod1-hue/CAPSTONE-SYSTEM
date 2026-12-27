const pool=require("../config/database"),bcrypt=require("bcryptjs"),asyncHandler=require("../utils/asyncHandler"),audit=require("../utils/audit");
exports.list=asyncHandler(async(req,res)=>{const [r]=await pool.execute("SELECT UserID AS id,Username AS username,FullName AS fullName,Email AS email,Role AS role,DateRegistered AS dateRegistered FROM `user` ORDER BY DateRegistered DESC");res.json(r);});
exports.get=asyncHandler(async(req,res)=>{const [r]=await pool.execute("SELECT UserID AS id,Username AS username,FullName AS fullName,Email AS email,Role AS role,DateRegistered AS dateRegistered FROM `user` WHERE UserID=?",[req.params.id]);if(!r.length)return res.status(404).json({message:"User not found."});res.json(r[0]);});
exports.create=asyncHandler(async(req,res)=>{
	const {username,password,fullName,email,role,studentNumber,yearLevel}=req.body;
	const allowedRoles=["Student","CommunityMember","Faculty"];
	if(!username?.trim()||!password||!fullName?.trim()||!email?.trim())return res.status(400).json({message:"Username, password, full name, and email are required."});
	if(String(password).length<8)return res.status(400).json({message:"Password must contain at least 8 characters."});
	if(!allowedRoles.includes(role))return res.status(400).json({message:"Choose Student, Community Member, or Faculty."});
	const normalisedEmail=email.trim();
	const atIndex=normalisedEmail.indexOf("@");
	const domain=normalisedEmail.slice(atIndex+1);
	if(atIndex<1||atIndex!==normalisedEmail.lastIndexOf("@")||!domain.includes(".")||domain.startsWith(".")||domain.endsWith("."))return res.status(400).json({message:"Enter a valid email address."});
	if(role==="Student"&&(!studentNumber?.trim()||!yearLevel?.trim()))return res.status(400).json({message:"Student number and year level are required for student accounts."});
	const conn=await pool.getConnection();
	try{
		await conn.beginTransaction();
		const hash=await bcrypt.hash(password,12);
		const [result]=await conn.execute("INSERT INTO `user` (Username,Password,FullName,Email,Role) VALUES (?,?,?,?,?)",[username.trim(),hash,fullName.trim(),email.trim(),role]);
		if(role==="Student")await conn.execute("INSERT INTO student (UserID,StudentNumber,Course,YearLevel) VALUES (?,?,?,?)",[result.insertId,studentNumber.trim(),"BSHM",yearLevel.trim()]);
		await conn.commit();
		await audit(req.user.UserID,"CREATE","User",result.insertId,`Created ${role} account.`);
		res.status(201).json({id:result.insertId,message:"User account created."});
	}catch(error){
		await conn.rollback();
		if(error.code==="ER_DUP_ENTRY")return res.status(409).json({message:"Username, email, or student number is already in use."});
		throw error;
	}finally{conn.release();}
});
exports.update=asyncHandler(async(req,res)=>{
 const {fullName,email,role,password}=req.body;
 const sets=[],args=[];
 if(fullName!==undefined){sets.push("FullName=?");args.push(fullName);}
 if(email!==undefined){sets.push("Email=?");args.push(email);}
 if(role!==undefined){
  if(!["Student","Faculty","Admin","CommunityMember"].includes(role))return res.status(400).json({message:"Invalid role."});
  if(role!=="Faculty"){
   const [assigned]=await pool.execute("SELECT RecipeID FROM recipe WHERE AssignedFacultyID=? LIMIT 1",[req.params.id]);
   if(assigned.length)return res.status(409).json({message:"This faculty member is assigned to subject recipes and cannot be changed to another role."});
  }
  sets.push("Role=?");args.push(role);
 }
 if(password){if(password.length<8)return res.status(400).json({message:"Password must be at least 8 characters."});sets.push("Password=?");args.push(await bcrypt.hash(password,12));}
 if(!sets.length)return res.status(400).json({message:"No changes supplied."});
 args.push(req.params.id);
 const [r]=await pool.execute(`UPDATE \`user\` SET ${sets.join(",")} WHERE UserID=?`,args);
 if(!r.affectedRows)return res.status(404).json({message:"User not found."});
 await audit(req.user.UserID,"UPDATE","User",req.params.id,"Updated user account.");
 res.json({message:"User updated."});
});
exports.deactivate=asyncHandler(async(req,res)=>{
 try{
  const [r]=await pool.execute("DELETE FROM `user` WHERE UserID=?",[req.params.id]);
  if(!r.affectedRows)return res.status(404).json({message:"User not found."});
 }catch(error){
  if(error.code==="ER_ROW_IS_REFERENCED_2")return res.status(409).json({message:"This account is linked to recipes or other records and cannot be deleted."});
  throw error;
 }
 await audit(req.user.UserID,"DELETE","User",req.params.id,"Deleted user account.");
 res.json({message:"User deleted. Related records follow the existing foreign-key rules."});
});
