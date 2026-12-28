const test = require("node:test");
const assert = require("node:assert/strict");
const { canAccessRecipe } = require("../utils/recipeAccess");
const { validateIngredientMetadata } = require("../utils/ingredientMetadata");
const { isThirdYear, normaliseFullName } = require("../utils/studentYear");

const privateSubject = {
  SubmittedBy: 11,
  AssignedFacultyID: 22,
  Status: "Pending",
  Visibility: "Private",
  IsSubjectSubmission: 1,
  is_active: 1,
};
const student = { UserID: 11, Role: "Student" };
const assignedFaculty = { UserID: 22, Role: "Faculty" };

test("private subject access is limited to uploader and assigned instructor", () => {
  assert.equal(canAccessRecipe(privateSubject, student), true);
  assert.equal(canAccessRecipe(privateSubject, assignedFaculty), true);
  assert.equal(canAccessRecipe(privateSubject, { UserID: 23, Role: "Faculty" }), false);
  assert.equal(canAccessRecipe(privateSubject, { UserID: 24, Role: "Admin" }), false);
  assert.equal(canAccessRecipe(privateSubject, null), false);
});

test("private non-subject recipes are only visible to their uploader", () => {
  const privateRecipe = {
    ...privateSubject,
    IsSubjectSubmission: 0,
    AssignedFacultyID: null,
    Status: "Approved",
  };
  assert.equal(canAccessRecipe(privateRecipe, student), true);
  assert.equal(canAccessRecipe(privateRecipe, assignedFaculty), false);
  assert.equal(canAccessRecipe(privateRecipe, { UserID: 24, Role: "Admin" }), false);
});

test("pending private non-subject recipes are accessible to reviewers but private after review", () => {
  const pendingPrivateRecipe = {
    ...privateSubject,
    IsSubjectSubmission: 0,
    AssignedFacultyID: null,
  };
  const approvedPrivateRecipe = { ...pendingPrivateRecipe, Status: "Approved" };
  assert.equal(canAccessRecipe(pendingPrivateRecipe, assignedFaculty), true);
  assert.equal(canAccessRecipe(pendingPrivateRecipe, { UserID: 24, Role: "Admin" }), true);
  assert.equal(canAccessRecipe(approvedPrivateRecipe, assignedFaculty), false);
  assert.equal(canAccessRecipe(approvedPrivateRecipe, { UserID: 24, Role: "Admin" }), false);
});

test("public recipes require approval for public access but remain reviewable by faculty", () => {
  const pending = {
    ...privateSubject,
    IsSubjectSubmission: 0,
    AssignedFacultyID: null,
    Visibility: "Public",
  };
  const approved = { ...pending, Status: "Approved" };
  assert.equal(canAccessRecipe(pending, null), false);
  assert.equal(canAccessRecipe(pending, { UserID: 23, Role: "Faculty" }), true);
  assert.equal(canAccessRecipe(pending, { UserID: 24, Role: "Admin" }), true);
  assert.equal(canAccessRecipe(approved, null), true);
});

test("third-year matching supports numeric and named forms", () => {
  assert.equal(isThirdYear("3"), true);
  assert.equal(isThirdYear("3rd Year"), true);
  assert.equal(isThirdYear("Third Year"), true);
  assert.equal(isThirdYear("4th Year"), false);
});

test("faculty full-name matching ignores case and repeated whitespace", () => {
  assert.equal(normaliseFullName("  JoHN   DOE "), normaliseFullName("John Doe"));
  assert.notEqual(normaliseFullName("John Doe"), normaliseFullName("John"));
});

test("ingredient metadata requires locality only for regional specialities", () => {
  assert.equal(
    validateIngredientMetadata([
      { name: "Tamarind", originLocality: "Northern Samar", ingredientType: "Regional Speciality" },
      { name: "Cooking oil", originLocality: "", ingredientType: "Commercial" },
      { name: "Salt", ingredientType: "Commercial" },
    ]),
    null,
  );
  assert.match(
    validateIngredientMetadata([
      { name: "Tamarind", originLocality: "", ingredientType: "Regional Speciality" },
    ]),
    /origin or locality/i,
  );
  assert.match(
    validateIngredientMetadata([
      { name: "Tamarind", originLocality: "Northern Samar", ingredientType: "Local" },
    ]),
    /Regional Speciality or Commercial/,
  );
  assert.match(
    validateIngredientMetadata([
      { name: "Tamarind", originLocality: "x".repeat(256), ingredientType: "Regional Speciality" },
    ]),
    /255 characters or fewer/,
  );
});
