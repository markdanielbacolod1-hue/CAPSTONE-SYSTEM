CREATE DATABASE IF NOT EXISTS culinary_archive_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE culinary_archive_db;

CREATE TABLE IF NOT EXISTS `user` (
  UserID INT UNSIGNED NOT NULL AUTO_INCREMENT,
  Username VARCHAR(100) NOT NULL,
  `Password` VARCHAR(255) NOT NULL,
  FullName VARCHAR(200) NOT NULL,
  Email VARCHAR(255) NOT NULL,
  Role ENUM('Student', 'Faculty', 'Admin', 'CommunityMember') NOT NULL DEFAULT 'Student',
  DateRegistered TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (UserID),
  UNIQUE KEY uq_user_username (Username),
  UNIQUE KEY uq_user_email (Email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student (
  StudentID INT UNSIGNED NOT NULL AUTO_INCREMENT,
  UserID INT UNSIGNED NOT NULL,
  StudentNumber VARCHAR(50) NOT NULL,
  Course VARCHAR(150) NOT NULL,
  YearLevel VARCHAR(50) NOT NULL,
  PRIMARY KEY (StudentID),
  UNIQUE KEY uq_student_user (UserID),
  UNIQUE KEY uq_student_number (StudentNumber),
  CONSTRAINT fk_student_user FOREIGN KEY (UserID)
    REFERENCES `user` (UserID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS category (
  CategoryID INT UNSIGNED NOT NULL AUTO_INCREMENT,
  CategoryName VARCHAR(150) NOT NULL,
  Description TEXT NULL,
  PRIMARY KEY (CategoryID),
  UNIQUE KEY uq_category_name (CategoryName)
) ENGINE=InnoDB;

INSERT IGNORE INTO category (CategoryName, Description) VALUES
  ('Northern Samar Culinary Recipes', 'Traditional and locally originated culinary recipes from Northern Samar.'),
  ('Pastries Recipes', 'Pastry and baked dessert recipes.'),
  ('Drink Recipes', 'Hot, cold, alcoholic-free, and beverage recipes.');

CREATE TABLE IF NOT EXISTS ingredient_categories (
  ingredient_category_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_name VARCHAR(150) NOT NULL,
  description TEXT NULL,
  PRIMARY KEY (ingredient_category_id),
  UNIQUE KEY uq_ingredient_category_name (category_name)
) ENGINE=InnoDB;

INSERT IGNORE INTO ingredient_categories (category_name, description) VALUES
  ('Spices & Seasonings', 'Spices, herbs, and seasoning ingredients.'),
  ('Produce', 'Fruits, vegetables, and other fresh produce.'),
  ('Grains', 'Grains, cereals, flours, and grain products.'),
  ('Proteins & Meats', 'Meat, seafood, eggs, and other protein ingredients.'),
  ('Cooking Oils', 'Oils and fats used for cooking.'),
  ('Condiments', 'Sauces, pastes, and other condiments.'),
  ('Sweeteners', 'Sugar, syrups, and other sweeteners.'),
  ('Beverages & Liquids', 'Drinks, stocks, and other liquid ingredients.');

CREATE TABLE IF NOT EXISTS ingredient (
  IngredientID INT UNSIGNED NOT NULL AUTO_INCREMENT,
  IngredientName VARCHAR(200) NOT NULL,
  ingredient_category_id INT UNSIGNED NULL,
  PRIMARY KEY (IngredientID),
  UNIQUE KEY uq_ingredient_name (IngredientName),
  KEY idx_ingredient_category (ingredient_category_id),
  CONSTRAINT fk_ingredient_category FOREIGN KEY (ingredient_category_id)
    REFERENCES ingredient_categories (ingredient_category_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS recipe (
  RecipeID INT UNSIGNED NOT NULL AUTO_INCREMENT,
  Title VARCHAR(255) NOT NULL,
  Description TEXT NULL,
  CategoryID INT UNSIGNED NOT NULL,
  SubmittedBy INT UNSIGNED NOT NULL,
  DishPhoto VARCHAR(500) NOT NULL,
  PDFFile VARCHAR(500) NOT NULL,
  Status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Pending',
  Visibility ENUM('Public', 'Private') NOT NULL DEFAULT 'Public',
  IsSubjectSubmission TINYINT(1) NOT NULL DEFAULT 0,
  ReviewedBy INT UNSIGNED NULL,
  AssignedFacultyID INT UNSIGNED NULL,
  SubjectClassID VARCHAR(100) NULL,
  DateSubmitted TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  DateReviewed DATETIME NULL,
  Remarks TEXT NULL,
  prep_time_minutes INT UNSIGNED NOT NULL DEFAULT 0,
  cook_time_minutes INT UNSIGNED NOT NULL DEFAULT 0,
  total_duration_minutes INT UNSIGNED
    GENERATED ALWAYS AS (prep_time_minutes + cook_time_minutes) STORED,
  is_copy TINYINT(1) NOT NULL DEFAULT 0,
  original_recipe_id INT UNSIGNED NULL,
  duplication_rule VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_edited TINYINT(1) NOT NULL DEFAULT 0,
  last_edited_by INT UNSIGNED NULL,
  last_edited_at DATETIME NULL,
  PRIMARY KEY (RecipeID),
  KEY idx_recipe_category (CategoryID),
  KEY idx_recipe_submitter (SubmittedBy),
  KEY idx_recipe_reviewer (ReviewedBy),
  KEY idx_recipe_assigned_faculty (AssignedFacultyID),
  KEY idx_recipe_status_active_date (Status, is_active, DateSubmitted),
  KEY idx_recipe_original (original_recipe_id),
  CONSTRAINT fk_recipe_category FOREIGN KEY (CategoryID)
    REFERENCES category (CategoryID),
  CONSTRAINT fk_recipe_submitter FOREIGN KEY (SubmittedBy)
    REFERENCES `user` (UserID),
  CONSTRAINT fk_recipe_reviewer FOREIGN KEY (ReviewedBy)
    REFERENCES `user` (UserID) ON DELETE SET NULL,
  CONSTRAINT fk_recipe_assigned_faculty FOREIGN KEY (AssignedFacultyID)
    REFERENCES `user` (UserID) ON DELETE RESTRICT,
  CONSTRAINT fk_recipe_original FOREIGN KEY (original_recipe_id)
    REFERENCES recipe (RecipeID) ON DELETE SET NULL,
  CONSTRAINT fk_recipe_last_editor FOREIGN KEY (last_edited_by)
    REFERENCES `user` (UserID) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS recipe_ingredient (
  RecipeIngredientID INT UNSIGNED NOT NULL AUTO_INCREMENT,
  RecipeID INT UNSIGNED NOT NULL,
  IngredientID INT UNSIGNED NOT NULL,
  Quantity DECIMAL(10, 2) NOT NULL DEFAULT 0,
  Unit VARCHAR(20) NOT NULL DEFAULT '',
  OriginLocality VARCHAR(255) NULL,
  IngredientType ENUM('Regional Speciality', 'Commercial') NOT NULL DEFAULT 'Commercial',
  PRIMARY KEY (RecipeIngredientID),
  KEY idx_recipe_ingredient_recipe (RecipeID),
  KEY idx_recipe_ingredient_ingredient (IngredientID),
  CONSTRAINT fk_recipe_ingredient_recipe FOREIGN KEY (RecipeID)
    REFERENCES recipe (RecipeID) ON DELETE CASCADE,
  CONSTRAINT fk_recipe_ingredient_ingredient FOREIGN KEY (IngredientID)
    REFERENCES ingredient (IngredientID)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS recipe_step (
  StepID INT UNSIGNED NOT NULL AUTO_INCREMENT,
  RecipeID INT UNSIGNED NOT NULL,
  StepNumber INT UNSIGNED NOT NULL,
  Instruction TEXT NOT NULL,
  PRIMARY KEY (StepID),
  UNIQUE KEY uq_recipe_step_number (RecipeID, StepNumber),
  CONSTRAINT fk_recipe_step_recipe FOREIGN KEY (RecipeID)
    REFERENCES recipe (RecipeID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS favorite (
  FavoriteID INT UNSIGNED NOT NULL AUTO_INCREMENT,
  UserID INT UNSIGNED NOT NULL,
  RecipeID INT UNSIGNED NOT NULL,
  DateSaved TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (FavoriteID),
  UNIQUE KEY uq_favorite_user_recipe (UserID, RecipeID),
  CONSTRAINT fk_favorite_user FOREIGN KEY (UserID)
    REFERENCES `user` (UserID) ON DELETE CASCADE,
  CONSTRAINT fk_favorite_recipe FOREIGN KEY (RecipeID)
    REFERENCES recipe (RecipeID) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS recipe_duplication_log (
  log_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  source_recipe_id INT UNSIGNED NOT NULL,
  new_recipe_id INT UNSIGNED NOT NULL,
  copied_by INT UNSIGNED NULL,
  copied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  override_reason VARCHAR(500) NULL,
  PRIMARY KEY (log_id),
  KEY idx_duplication_source (source_recipe_id),
  KEY idx_duplication_new_recipe (new_recipe_id),
  KEY idx_duplication_user (copied_by),
  CONSTRAINT fk_duplication_source FOREIGN KEY (source_recipe_id)
    REFERENCES recipe (RecipeID) ON DELETE CASCADE,
  CONSTRAINT fk_duplication_new_recipe FOREIGN KEY (new_recipe_id)
    REFERENCES recipe (RecipeID) ON DELETE CASCADE,
  CONSTRAINT fk_duplication_user FOREIGN KEY (copied_by)
    REFERENCES `user` (UserID) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS activity_log (
  log_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id INT UNSIGNED NULL,
  description VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (log_id),
  KEY idx_activity_created (created_at),
  KEY idx_activity_user (user_id),
  CONSTRAINT fk_activity_user FOREIGN KEY (user_id)
    REFERENCES `user` (UserID) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notification (
  NotificationID INT UNSIGNED NOT NULL AUTO_INCREMENT,
  UserID INT UNSIGNED NOT NULL,
  Title VARCHAR(200) NOT NULL,
  RecipeTitle VARCHAR(255) NOT NULL,
  Message TEXT NOT NULL,
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ReadAt DATETIME NULL,
  PRIMARY KEY (NotificationID),
  KEY idx_notification_user_created (UserID, CreatedAt),
  CONSTRAINT fk_notification_user FOREIGN KEY (UserID)
    REFERENCES `user` (UserID) ON DELETE CASCADE
) ENGINE=InnoDB;
