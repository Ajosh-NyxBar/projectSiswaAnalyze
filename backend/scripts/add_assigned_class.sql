-- =====================================================
-- Add assigned_class column to users table
-- =====================================================

-- Connect ke database siperforma_db
\c siperforma_db;

-- Add assigned_class column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_class VARCHAR(10);

-- Add comment
COMMENT ON COLUMN users.assigned_class IS 'Kelas yang ditugaskan untuk teacher (X, XI, XII)';

-- Update existing admin user to ensure it works
UPDATE users SET assigned_class = NULL WHERE role = 'admin';

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_users_assigned_class ON users(assigned_class);

SELECT 'assigned_class column added successfully!' as status;
