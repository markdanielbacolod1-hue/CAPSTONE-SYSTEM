USE culinary_archive_db;

ALTER TABLE recipe
  ADD COLUMN SubjectClassID VARCHAR(100) NULL AFTER AssignedFacultyID;
