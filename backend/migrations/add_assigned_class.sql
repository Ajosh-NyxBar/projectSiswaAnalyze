-- Migration: Add assigned_class column to users table
-- Run this to update existing database

-- Add assigned_class column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'assigned_class'
    ) THEN
        ALTER TABLE users ADD COLUMN assigned_class VARCHAR(50) NULL;
        PRINT 'Added assigned_class column to users table';
    ELSE
        PRINT 'assigned_class column already exists';
    END IF;
END $$;

-- Update existing teacher users with sample class assignments
UPDATE users 
SET assigned_class = CASE 
    WHEN username = 'teacher1' THEN 'X-A'
    WHEN username = 'teacher2' THEN 'X-B'
    ELSE NULL
END
WHERE role = 'teacher' AND assigned_class IS NULL;
