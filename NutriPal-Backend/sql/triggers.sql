-- ////////////////////////////////////////////////////////////
-- // triggers.sql
-- // Run this manually in MySQL Workbench after running
-- // Prisma migration for main tables (User, Goal, Meal)
-- // This creates audit log tables and triggers
-- ////////////////////////////////////////////////////////////

-- ================================
-- User Creation Log Table
-- ================================
CREATE TABLE IF NOT EXISTS UserCreationLog (
  logId INT NOT NULL AUTO_INCREMENT PRIMARY KEY,  -- Auto increment to prevent NULL errors
  userId INT NOT NULL,
  email VARCHAR(191) NOT NULL,
  name VARCHAR(191) NOT NULL,
  age INT NOT NULL,
  height INT NOT NULL,
  weight DOUBLE NOT NULL,
  activityLevel VARCHAR(191) NOT NULL,
  goal VARCHAR(191) NOT NULL,
  gender VARCHAR(191) NOT NULL,
  createdAt DATETIME(3) NOT NULL
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ================================
-- User Update Log Table
-- ================================
CREATE TABLE IF NOT EXISTS UserUpdateLog (
  logId INT NOT NULL AUTO_INCREMENT PRIMARY KEY,  -- Auto increment
  userId INT NOT NULL,
  oldEmail VARCHAR(191) NULL,
  newEmail VARCHAR(191) NULL,
  oldName VARCHAR(191) NULL,
  newName VARCHAR(191) NULL,
  oldAge INT NULL,
  newAge INT NULL,
  oldHeight INT NULL,
  newHeight INT NULL,
  oldWeight DOUBLE NULL,
  newWeight DOUBLE NULL,
  oldActivityLevel VARCHAR(191) NULL,
  newActivityLevel VARCHAR(191) NULL,
  oldGoal VARCHAR(191) NULL,
  newGoal VARCHAR(191) NULL,
  oldGender VARCHAR(191) NULL,
  newGender VARCHAR(191) NULL,
  updatedAt DATETIME(3) NOT NULL
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ================================
-- User Deletion Log Table
-- ================================
CREATE TABLE IF NOT EXISTS UserDeletionLog (
  logId INT NOT NULL AUTO_INCREMENT PRIMARY KEY,  -- Auto increment
  userId INT NOT NULL,
  email VARCHAR(191) NOT NULL,
  name VARCHAR(191) NOT NULL,
  age INT NOT NULL,
  height INT NOT NULL,
  weight DOUBLE NOT NULL,
  activityLevel VARCHAR(191) NOT NULL,
  goal VARCHAR(191) NOT NULL,
  gender VARCHAR(191) NOT NULL,
  createdAt DATETIME(3) NOT NULL,
  deletedAt DATETIME(3) NOT NULL
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ================================
-- Triggers for audit logs
-- ================================

-- Trigger for insert
CREATE TRIGGER after_user_insert
AFTER INSERT ON `User`
FOR EACH ROW
INSERT INTO UserCreationLog (
  userId, email, name, age, height, weight, activityLevel, goal, gender, createdAt
) VALUES (
  NEW.id, NEW.email, NEW.name, NEW.age, NEW.height, NEW.weight, NEW.activityLevel, NEW.goal, NEW.gender, NEW.createdAt
);

-- Trigger for update
CREATE TRIGGER after_user_update
AFTER UPDATE ON `User`
FOR EACH ROW
INSERT INTO UserUpdateLog (
  userId, oldEmail, newEmail, oldName, newName, oldAge, newAge, oldHeight, newHeight,
  oldWeight, newWeight, oldActivityLevel, newActivityLevel, oldGoal, newGoal,
  oldGender, newGender, updatedAt
) VALUES (
  OLD.id, OLD.email, NEW.email, OLD.name, NEW.name, OLD.age, NEW.age, OLD.height, NEW.height,
  OLD.weight, NEW.weight, OLD.activityLevel, NEW.activityLevel, OLD.goal, NEW.goal,
  OLD.gender, NEW.gender, NOW()
);

-- Trigger for delete
CREATE TRIGGER after_user_delete
AFTER DELETE ON `User`
FOR EACH ROW
INSERT INTO UserDeletionLog (
  userId, email, name, age, height, weight, activityLevel, goal, gender, createdAt, deletedAt
) VALUES (
  OLD.id, OLD.email, OLD.name, OLD.age, OLD.height, OLD.weight, OLD.activityLevel, OLD.goal, OLD.gender, OLD.createdAt, NOW()
); 
