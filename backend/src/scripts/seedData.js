import { query } from '../utils/database.js';
import bcrypt from 'bcryptjs';

async function seedData() {
  try {
    console.log('🌱 Starting data seeding...');

    // Clear existing data (optional - remove if you want to keep existing data)
    console.log('🗑️  Clearing existing data...');
    await query('DELETE FROM grades');
    await query('DELETE FROM students WHERE id > 0'); // Reset auto increment
    await query('ALTER SEQUENCE students_id_seq RESTART WITH 1');

    // Insert sample students
    console.log('👥 Inserting sample students...');
    const students = [
      ['2024001', 'Ahmad Rizki Pratama', 'X-A', '2024/2025'],
      ['2024002', 'Siti Nurmala Sari', 'X-A', '2024/2025'],
      ['2024003', 'Budi Santoso', 'X-A', '2024/2025'],
      ['2024004', 'Dewi Kartika', 'X-B', '2024/2025'],
      ['2024005', 'Andi Wijaya', 'X-B', '2024/2025'],
      ['2024006', 'Fitri Handayani', 'X-B', '2024/2025'],
      ['2024007', 'Rudi Hermawan', 'X-C', '2024/2025'],
      ['2024008', 'Maya Sari', 'X-C', '2024/2025'],
      ['2024009', 'Dian Pratiwi', 'X-C', '2024/2025'],
      ['2024010', 'Hendra Gunawan', 'XI-IPA-1', '2024/2025'],
      ['2024011', 'Lina Marlina', 'XI-IPA-1', '2024/2025'],
      ['2024012', 'Fajar Nugroho', 'XI-IPA-1', '2024/2025'],
      ['2024013', 'Rina Kusuma', 'XI-IPA-2', '2024/2025'],
      ['2024014', 'Agus Setiawan', 'XI-IPA-2', '2024/2025'],
      ['2024015', 'Nita Savitri', 'XI-IPA-2', '2024/2025'],
      ['2024016', 'Rahman Hidayat', 'XI-IPS-1', '2024/2025'],
      ['2024017', 'Sari Indrawati', 'XI-IPS-1', '2024/2025'],
      ['2024018', 'Yudi Prasetyo', 'XI-IPS-1', '2024/2025'],
      ['2024019', 'Mega Putri', 'XI-IPS-2', '2024/2025'],
      ['2024020', 'Joko Susilo', 'XI-IPS-2', '2024/2025'],
      ['2024021', 'Eka Novita', 'XII-IPA-1', '2024/2025'],
      ['2024022', 'Bagus Pranoto', 'XII-IPA-1', '2024/2025'],
      ['2024023', 'Citra Dewi', 'XII-IPA-1', '2024/2025'],
      ['2024024', 'Doni Setiawan', 'XII-IPA-2', '2024/2025'],
      ['2024025', 'Erna Widya', 'XII-IPA-2', '2024/2025'],
      ['2024026', 'Fandi Kurniawan', 'XII-IPS-1', '2024/2025'],
      ['2024027', 'Gina Septiani', 'XII-IPS-1', '2024/2025'],
      ['2024028', 'Hadi Susanto', 'XII-IPS-2', '2024/2025'],
      ['2024029', 'Ika Pratiwi', 'XII-IPS-2', '2024/2025'],
      ['2024030', 'Jaka Permana', 'XII-IPS-2', '2024/2025']
    ];

    for (const student of students) {
      await query(
        'INSERT INTO students (nis, nama, kelas, tahun_ajaran) VALUES (?, ?, ?, ?)',
        student
      );
    }

    // Get inserted student IDs
    const [insertedStudents] = await query('SELECT id, nis, nama, kelas FROM students');

    // Define subjects
    const subjects = [
      'Matematika',
      'Bahasa Indonesia',
      'Bahasa Inggris',
      'IPA (Fisika)',
      'IPA (Kimia)',
      'IPA (Biologi)',
      'IPS (Sejarah)',
      'IPS (Geografi)',
      'IPS (Ekonomi)',
      'Pendidikan Agama',
      'Pendidikan Kewarganegaraan',
      'Seni Budaya',
      'Pendidikan Jasmani'
    ];

    // Helper function to convert number grade to letter grade
    const convertToLetterGrade = (nilai) => {
      if (nilai >= 90) return 'A';
      if (nilai >= 80) return 'B';
      if (nilai >= 70) return 'C';
      if (nilai >= 60) return 'D';
      return 'E';
    };

    // Insert sample grades
    console.log('📊 Inserting sample grades...');
    let gradeCount = 0;

    for (const student of insertedStudents) {
      // Determine subjects based on class level
      let studentSubjects = [...subjects]; // Base subjects for all
      
      if (student.kelas.includes('IPA')) {
        studentSubjects = subjects.filter(s => 
          !s.includes('IPS') || ['Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'Pendidikan Agama', 'Pendidikan Kewarganegaraan', 'Seni Budaya', 'Pendidikan Jasmani'].includes(s)
        );
      } else if (student.kelas.includes('IPS')) {
        studentSubjects = subjects.filter(s => 
          !s.includes('IPA') || ['Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'Pendidikan Agama', 'Pendidikan Kewarganegaraan', 'Seni Budaya', 'Pendidikan Jasmani'].includes(s)
        );
      }

      // Generate random performance level for each student
      const performanceLevel = Math.random();
      let baseScore;
      
      if (performanceLevel > 0.8) {
        baseScore = 85; // High performer
      } else if (performanceLevel > 0.6) {
        baseScore = 75; // Average performer
      } else if (performanceLevel > 0.3) {
        baseScore = 65; // Below average
      } else {
        baseScore = 55; // Low performer
      }

      // Generate grades for both semesters
      for (const semester of ['1', '2']) {
        for (const subject of studentSubjects) {
          // Add some randomness to the base score
          const variation = (Math.random() - 0.5) * 20; // ±10 points variation
          let nilai = Math.round((baseScore + variation) * 10) / 10; // Round to 1 decimal
          
          // Ensure nilai is within valid range
          nilai = Math.max(40, Math.min(100, nilai));
          
          const nilaiHuruf = convertToLetterGrade(nilai);

          await query(
            `INSERT INTO grades (siswa_id, mata_pelajaran, semester, tahun_ajaran, nilai_angka, nilai_huruf, jenis_nilai) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [student.id, subject, semester, '2024/2025', nilai, nilaiHuruf, 'UH']
          );
          
          gradeCount++;
        }
      }
    }

    // Insert additional teacher user
    console.log('👨‍🏫 Inserting sample teachers...');
    const hashedPassword = await bcrypt.hash('teacher123', 10);
    
    await query(
      'INSERT INTO users (username, email, password, role, full_name, assigned_class) VALUES (?, ?, ?, ?, ?, ?)',
      ['teacher1', 'teacher1@siperforma.com', hashedPassword, 'teacher', 'Guru Matematika', 'X-A']
    );

    await query(
      'INSERT INTO users (username, email, password, role, full_name, assigned_class) VALUES (?, ?, ?, ?, ?, ?)',
      ['teacher2', 'teacher2@siperforma.com', hashedPassword, 'teacher', 'Guru Bahasa Indonesia', 'X-B']
    );

    console.log('✅ Data seeding completed successfully!');
    console.log(`📈 Summary:`);
    console.log(`   - Students: ${insertedStudents.length}`);
    console.log(`   - Grades: ${gradeCount}`);
    console.log(`   - Teachers: 2 additional users`);
    console.log('');
    console.log('🔑 Default login credentials:');
    console.log('   Admin: username=admin, password=admin123');
    console.log('   Teacher 1: username=teacher1, password=teacher123');
    console.log('   Teacher 2: username=teacher2, password=teacher123');

  } catch (error) {
    console.error('❌ Error seeding data:', error);
  } finally {
    process.exit(0);
  }
}

// Run seeding
seedData();
