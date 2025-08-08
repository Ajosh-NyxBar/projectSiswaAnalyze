// Add assigned_class column to users table
import { pool } from './src/config/database.js';

async function addAssignedClassColumn() {
  try {
    console.log('Adding assigned_class column to users table...');
    
    // Add column if not exists
    await pool.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_class VARCHAR(10)
    `);
    
    // Add comment
    await pool.query(`
      COMMENT ON COLUMN users.assigned_class IS 'Kelas yang ditugaskan untuk teacher (X, XI, XII)'
    `);
    
    // Create index for better performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_users_assigned_class ON users(assigned_class)
    `);
    
    console.log('✅ assigned_class column added successfully!');
    
    // Check current users table structure
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'users'
      ORDER BY ordinal_position
    `);
    
    console.log('\n📋 Current users table structure:');
    console.table(result.rows);
    
  } catch (error) {
    console.error('❌ Error adding assigned_class column:', error.message);
  } finally {
    await pool.end();
  }
}

addAssignedClassColumn();
