import bcrypt from 'bcryptjs';
import { pool } from './src/config/database.js';

async function fixPassword() {
  try {
    // Generate correct hash for admin123
    const correctHash = await bcrypt.hash('admin123', 10);
    console.log('Generated new hash:', correctHash);
    
    // Update admin password
    const result = await pool.query(
      'UPDATE users SET password = $1 WHERE username = $2',
      [correctHash, 'admin']
    );
    
    console.log('Admin password updated successfully');
    
    // Also update teacher1 password
    const teacherHash = await bcrypt.hash('teacher123', 10);
    await pool.query(
      'UPDATE users SET password = $1 WHERE username = $2',
      [teacherHash, 'teacher1']
    );
    
    console.log('Teacher1 password updated successfully');
    
    // Verify the update
    const adminUser = await pool.query('SELECT username, password FROM users WHERE username = $1', ['admin']);
    if (adminUser.rows.length > 0) {
      const isValid = await bcrypt.compare('admin123', adminUser.rows[0].password);
      console.log('Admin password verification:', isValid);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

fixPassword();
