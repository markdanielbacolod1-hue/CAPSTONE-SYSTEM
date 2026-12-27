const pool=require("../config/database"),asyncHandler=require("../utils/asyncHandler");
exports.list=asyncHandler(async(req,res)=>{
 const visibilityForUser=(alias)=>`(${alias}.Visibility='Public' OR ${alias}.SubmittedBy=? OR (${alias}.AssignedFacultyID=? AND ?='Faculty'))`;
 const args=[req.user.UserID,req.user.UserID,req.user.Role,req.user.UserID,req.user.UserID,req.user.Role];
 const [rows]=await pool.execute(`SELECT l.log_id AS id,l.source_recipe_id AS sourceRecipeId,s.Title AS sourceTitle,l.new_recipe_id AS newRecipeId,n.Title AS newTitle,l.copied_by AS copiedBy,u.FullName AS copiedByName,l.copied_at AS copiedAt,l.override_reason AS overrideReason
  FROM recipe_duplication_log l
  JOIN recipe s ON s.RecipeID=l.source_recipe_id
  JOIN recipe n ON n.RecipeID=l.new_recipe_id
  JOIN \`user\` u ON u.UserID=l.copied_by
  WHERE ${visibilityForUser("s")} AND ${visibilityForUser("n")}
  ORDER BY l.copied_at DESC`,args);
 res.json(rows);
});
