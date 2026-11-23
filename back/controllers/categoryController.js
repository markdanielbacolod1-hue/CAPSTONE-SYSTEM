const pool = require("../config/database");
const asyncHandler = require("../utils/asyncHandler");
const audit = require("../utils/audit");

const defaultRecipeCategories = [
  ["Northern Samar Culinary Recipes", "Traditional and locally originated culinary recipes from Northern Samar."],
  ["Pastries Recipes", "Pastry and baked dessert recipes."],
  ["Drink Recipes", "Hot, cold, alcoholic-free, and beverage recipes."],
];

exports.list = asyncHandler(async (req, res) => {
  const oldName = "Northern Samar Originated Culinary Recipes";
  const newName = "Northern Samar Culinary Recipes";
  const [oldRows] = await pool.execute(
    "SELECT CategoryID AS id FROM category WHERE CategoryName = ?",
    [oldName]
  );
  const [newRows] = await pool.execute(
    "SELECT CategoryID AS id FROM category WHERE CategoryName = ?",
    [newName]
  );

  if (oldRows.length) {
    if (newRows.length) {
      await pool.execute(
        "UPDATE recipe SET CategoryID = ? WHERE CategoryID = ?",
        [newRows[0].id, oldRows[0].id]
      );
      await pool.execute("DELETE FROM category WHERE CategoryID = ?", [oldRows[0].id]);
    } else {
      await pool.execute(
        "UPDATE category SET CategoryName = ?, Description = ? WHERE CategoryID = ?",
        [newName, "Traditional and locally originated culinary recipes from Northern Samar.", oldRows[0].id]
      );
    }
  }

  await Promise.all(
    defaultRecipeCategories.map(([name, description]) =>
      pool.execute(
        "INSERT IGNORE INTO category (CategoryName, Description) VALUES (?, ?)",
        [name, description]
      )
    )
  );

  const [breadRows] = await pool.execute(
    "SELECT CategoryID AS id FROM category WHERE CategoryName = ?",
    ["Bread Recipes"]
  );
  const [pastryRows] = await pool.execute(
    "SELECT CategoryID AS id FROM category WHERE CategoryName = ?",
    ["Pastries Recipes"]
  );

  if (breadRows.length && pastryRows.length) {
    await pool.execute(
      "UPDATE recipe SET CategoryID = ? WHERE CategoryID = ?",
      [pastryRows[0].id, breadRows[0].id]
    );
    await pool.execute("DELETE FROM category WHERE CategoryID = ?", [breadRows[0].id]);
  }

  const [r] = await pool.execute(
    "SELECT CategoryID AS id, CategoryName AS name, Description AS description FROM category ORDER BY CategoryName"
  );
  res.json(r);
});

exports.create = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  if (!name?.trim()) {
    return res.status(400).json({ message: "Category name is required." });
  }

  const [r] = await pool.execute(
    "INSERT INTO category (CategoryName, Description) VALUES (?, ?)",
    [name.trim(), description || null]
  );

  await audit(
    req.user.UserID,
    "CREATE",
    "Recipe category",
    r.insertId,
    `Created category: ${name.trim()}`
  );

  res.status(201).json({
    id: r.insertId,
    name: name.trim(),
    description: description || null,
  });
});

exports.update = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  if (!name?.trim()) {
    return res.status(400).json({ message: "Category name is required." });
  }

  const [r] = await pool.execute(
    "UPDATE category SET CategoryName = ?, Description = ? WHERE CategoryID = ?",
    [name.trim(), description || null, req.params.id]
  );

  if (!r.affectedRows) {
    return res.status(404).json({ message: "Category not found." });
  }

  await audit(
    req.user.UserID,
    "UPDATE",
    "Recipe category",
    req.params.id,
    `Updated category: ${name.trim()}`
  );

  res.json({ message: "Category updated." });
});

exports.remove = asyncHandler(async (req, res) => {
  const [r] = await pool.execute("DELETE FROM category WHERE CategoryID = ?", [req.params.id]);

  if (!r.affectedRows) {
    return res.status(404).json({ message: "Category not found." });
  }

  await audit(
    req.user.UserID,
    "DELETE",
    "Recipe category",
    req.params.id,
    "Deleted recipe category."
  );

  res.json({ message: "Category deleted." });
});