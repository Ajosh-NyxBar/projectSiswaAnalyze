import { query } from './src/utils/database.js';

async function testStudentsQuery() {
  try {
    console.log('Testing students query function...');
    
    // Test the exact query from students.js
    let sqlQuery = `
      SELECT s.*, 
             COUNT(g.id) as total_nilai,
             AVG(g.nilai_angka) as rata_rata_nilai
      FROM students s 
      LEFT JOIN grades g ON s.id = g.siswa_id 
      WHERE s.is_active = true
    `;
    
    const queryParams = [];
    sqlQuery += ' GROUP BY s.id ORDER BY s.nama ASC';
    sqlQuery += ' LIMIT ? OFFSET ?';
    queryParams.push(10, 0);

    const [students] = await query(sqlQuery, queryParams);
    console.log('Students query result:', students);
  } catch (error) {
    console.error('Students query error:', error);
    console.error('Error stack:', error.stack);
  }
  process.exit(0);
}

testStudentsQuery();
