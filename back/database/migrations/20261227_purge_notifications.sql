USE culinary_archive_db;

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
