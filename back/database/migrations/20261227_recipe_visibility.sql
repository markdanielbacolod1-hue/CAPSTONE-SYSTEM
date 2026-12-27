USE culinary_archive_db;

ALTER TABLE recipe
  ADD COLUMN Visibility ENUM('Public', 'Private') NOT NULL DEFAULT 'Public' AFTER Status,
  ADD COLUMN IsSubjectSubmission TINYINT(1) NOT NULL DEFAULT 0 AFTER Visibility,
  ADD COLUMN AssignedFacultyID INT UNSIGNED NULL AFTER ReviewedBy,
  ADD KEY idx_recipe_assigned_faculty (AssignedFacultyID),
  ADD CONSTRAINT fk_recipe_assigned_faculty FOREIGN KEY (AssignedFacultyID)
    REFERENCES `user` (UserID) ON DELETE RESTRICT;
