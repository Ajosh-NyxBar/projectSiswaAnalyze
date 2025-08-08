import { pool } from './src/config/database.js';

async function checkUsers() {
  try {
    const result = await pool.query('SELECT username, email, role, is_active FROM users');
    console.log('Users in database:', result.rows);
    
    // Test password
    const adminUser = await pool.query('SELECT password FROM users WHERE username = $1', ['admin']);
    if (adminUser.rows.length > 0) {
      console.log('Admin user found with password hash:', adminUser.rows[0].password);
    } else {
      console.log('Admin user not found');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkUsers();
