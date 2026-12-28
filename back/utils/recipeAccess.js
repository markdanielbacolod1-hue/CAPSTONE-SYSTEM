function canAccessRecipe(recipe, user) {
  const isPublic =
    recipe.Visibility === "Public" &&
    recipe.Status === "Approved" &&
    Boolean(recipe.is_active);
  if (isPublic) return true;
  if (!user) return false;
  if (recipe.SubmittedBy === user.UserID) return true;
  if (recipe.IsSubjectSubmission) {
    return user.Role === "Faculty" && recipe.AssignedFacultyID === user.UserID;
  }
  if (
    recipe.Visibility === "Private" &&
    recipe.Status === "Pending" &&
    ["Faculty", "Admin"].includes(user.Role)
  ) {
    return true;
  }
  return ["Faculty", "Admin"].includes(user.Role) && recipe.Visibility === "Public";
}

module.exports = { canAccessRecipe };
