USE culinary_archive_db;

INSERT IGNORE INTO ingredient_categories (category_name, description) VALUES
  ('Spices & Seasonings', 'Spices, herbs, and seasoning ingredients.'),
  ('Produce', 'Fruits, vegetables, and other fresh produce.'),
  ('Grains', 'Grains, cereals, flours, and grain products.'),
  ('Proteins & Meats', 'Meat, seafood, eggs, and other protein ingredients.'),
  ('Cooking Oils', 'Oils and fats used for cooking.'),
  ('Condiments', 'Sauces, pastes, and other condiments.'),
  ('Sweeteners', 'Sugar, syrups, and other sweeteners.'),
  ('Beverages & Liquids', 'Drinks, stocks, and other liquid ingredients.');

ALTER TABLE recipe_ingredient
  ADD COLUMN OriginLocality VARCHAR(255) NULL AFTER Unit,
  ADD COLUMN IngredientType ENUM('Regional Speciality', 'Commercial')
    NOT NULL DEFAULT 'Commercial' AFTER OriginLocality;
