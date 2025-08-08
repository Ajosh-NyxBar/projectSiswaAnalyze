import { query } from './src/utils/database.js';

(async () => {
  try {
    console.log('Checking existing grades for student ID 1...');
    
    // Check existing grades
    const [existing] = await query(
      'SELECT * FROM grades WHERE siswa_id = 1 AND mata_pelajaran = ? AND semester = ? AND tahun_ajaran = ?', 
      ['Matematika', '1', '2024/2025']
    );
    
    console.log('Existing grades count:', existing.length);
    if (existing.length > 0) {
      console.log('Existing grades:', JSON.stringify(existing, null, 2));
    }
    
    // Check all grades for student ID 1
    const [allGrades] = await query(
      'SELECT * FROM grades WHERE siswa_id = 1 ORDER BY created_at DESC LIMIT 5'
    );
    
    console.log('\nAll recent grades for student ID 1:');
    console.log(JSON.stringify(allGrades, null, 2));
    
    // Check table structure
    const [tableInfo] = await query(
      "SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = 'grades' ORDER BY ordinal_position"
    );
    
    console.log('\nGrades table structure:');
    console.log(JSON.stringify(tableInfo, null, 2));
    
  } catch (error) {
    console.error('Database error:', error);
  }
  
  process.exit();
})();
