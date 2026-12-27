const ingredientTypes = ["Regional Speciality", "Commercial"];

function validateIngredientMetadata(ingredients) {
  for (const ingredient of ingredients) {
    if (!ingredient || typeof ingredient !== "object") {
      return "Each ingredient must be a valid object.";
    }
    if (typeof ingredient.name !== "string") {
      return "Each ingredient must have a valid name.";
    }
    const name = ingredient.name.trim();
    if (!name) continue;
    if (!ingredientTypes.includes(ingredient.ingredientType)) {
      return `Choose Regional Speciality or Commercial for ${name}.`;
    }
    if (ingredient.ingredientType === "Regional Speciality") {
      if (typeof ingredient.originLocality !== "string" || !ingredient.originLocality.trim()) {
        return `Enter the origin or locality for ${name}.`;
      }
      if (ingredient.originLocality.trim().length > 255) {
        return `The origin or locality for ${name} must be 255 characters or fewer.`;
      }
    }
  }
  return null;
}

module.exports = { ingredientTypes, validateIngredientMetadata };
