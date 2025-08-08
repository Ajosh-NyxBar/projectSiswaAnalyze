import pkg from 'pg';
import dotenv from 'dotenv';

const { Pool } = pkg;

dotenv.config();

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'siperforma_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

// Create connection pool
export const pool = new Pool(dbConfig);

// Test database connection
export const testConnection = async () => {
  try {
    const client = await pool.connect();
    console.log('✅ Database connected successfully');
    client.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
};

// Initialize database tables
export const initializeDatabase = async () => {
  try {
    // Test connection
    await testConnection();

    // Create tables
    await createTables();
    console.log('📊 Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    throw error;
  }
};

// Create database tables
const createTables = async () => {
  // Create custom ENUM types first (with proper error handling)
  const createEnumTypes = [
    { name: 'role_enum', values: ['admin', 'teacher', 'staff'] },
    { name: 'level_enum', values: ['X', 'XI', 'XII'] },
    { name: 'gender_enum', values: ['L', 'P'] },
    { name: 'semester_enum', values: ['1', '2'] },
    { name: 'grade_enum', values: ['A', 'B', 'C', 'D', 'E'] },
    { name: 'exam_type_enum', values: ['UH', 'UTS', 'UAS', 'Tugas', 'Praktek'] },
    { name: 'category_enum', values: ['Wajib', 'Peminatan', 'Mulok'] },
    { name: 'attendance_enum', values: ['Hadir', 'Sakit', 'Izin', 'Alpha'] }
  ];

  // Create ENUM types with proper error handling
  for (const enumType of createEnumTypes) {
    try {
      // Check if type exists first
      const typeExists = await pool.query(
        `SELECT 1 FROM pg_type WHERE typname = $1`,
        [enumType.name]
      );
      
      if (typeExists.rows.length === 0) {
        const valuesString = enumType.values.map(v => `'${v}'`).join(', ');
        await pool.query(`CREATE TYPE ${enumType.name} AS ENUM (${valuesString})`);
        console.log(`✅ Created ENUM type: ${enumType.name}`);
      }
    } catch (error) {
      console.log(`⚠️  ENUM type ${enumType.name} might already exist, skipping...`);
    }
  }

  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(100) UNIQUE NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role role_enum DEFAULT 'teacher',
      full_name VARCHAR(200) NOT NULL,
      assigned_class VARCHAR(50) NULL,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createTeacherClassesTable = `
    CREATE TABLE IF NOT EXISTS teacher_classes (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      class_name VARCHAR(50) NOT NULL,
      subject VARCHAR(100),
      academic_year VARCHAR(20) NOT NULL,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, class_name, academic_year)
    )
  `;

  const createClassesTable = `
    CREATE TABLE IF NOT EXISTS classes (
      id SERIAL PRIMARY KEY,
      name VARCHAR(50) NOT NULL,
      level level_enum NOT NULL,
      major VARCHAR(50) DEFAULT NULL,
      academic_year VARCHAR(20) NOT NULL,
      homeroom_teacher VARCHAR(200),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createStudentsTable = `
    CREATE TABLE IF NOT EXISTS students (
      id SERIAL PRIMARY KEY,
      nis VARCHAR(20) UNIQUE NOT NULL,
      nama VARCHAR(200) NOT NULL,
      kelas VARCHAR(50) NOT NULL,
      tahun_ajaran VARCHAR(20) NOT NULL,
      tanggal_lahir DATE,
      jenis_kelamin gender_enum,
      alamat TEXT,
      no_telepon VARCHAR(20),
      email VARCHAR(100),
      nama_orang_tua VARCHAR(200),
      pekerjaan_orang_tua VARCHAR(100),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createStudentsIndexes = [
    `CREATE INDEX IF NOT EXISTS idx_students_nis ON students (nis)`,
    `CREATE INDEX IF NOT EXISTS idx_students_kelas ON students (kelas)`,
    `CREATE INDEX IF NOT EXISTS idx_students_tahun_ajaran ON students (tahun_ajaran)`
  ];

  const createSubjectsTable = `
    CREATE TABLE IF NOT EXISTS subjects (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      code VARCHAR(20) UNIQUE NOT NULL,
      description TEXT,
      category category_enum DEFAULT 'Wajib',
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createGradesTable = `
    CREATE TABLE IF NOT EXISTS grades (
      id SERIAL PRIMARY KEY,
      siswa_id INTEGER NOT NULL,
      mata_pelajaran VARCHAR(100) NOT NULL,
      semester semester_enum NOT NULL,
      tahun_ajaran VARCHAR(20) NOT NULL,
      nilai_angka DECIMAL(5,2) NOT NULL,
      nilai_huruf grade_enum NOT NULL,
      jenis_nilai exam_type_enum DEFAULT 'UH',
      keterangan TEXT,
      teacher_id INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (siswa_id) REFERENCES students(id) ON DELETE CASCADE
    )
  `;

  const createGradesIndexes = [
    `CREATE INDEX IF NOT EXISTS idx_grades_siswa_id ON grades (siswa_id)`,
    `CREATE INDEX IF NOT EXISTS idx_grades_semester ON grades (semester)`,
    `CREATE INDEX IF NOT EXISTS idx_grades_tahun_ajaran ON grades (tahun_ajaran)`,
    `CREATE INDEX IF NOT EXISTS idx_grades_mata_pelajaran ON grades (mata_pelajaran)`
  ];

  const createAttendanceTable = `
    CREATE TABLE IF NOT EXISTS attendance (
      id SERIAL PRIMARY KEY,
      siswa_id INTEGER NOT NULL,
      tanggal DATE NOT NULL,
      status attendance_enum NOT NULL,
      keterangan TEXT,
      semester semester_enum NOT NULL,
      tahun_ajaran VARCHAR(20) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (siswa_id) REFERENCES students(id) ON DELETE CASCADE
    )
  `;

  const createAttendanceIndexes = [
    `CREATE INDEX IF NOT EXISTS idx_attendance_siswa_id ON attendance (siswa_id)`,
    `CREATE INDEX IF NOT EXISTS idx_attendance_tanggal ON attendance (tanggal)`,
    `CREATE INDEX IF NOT EXISTS idx_attendance_semester ON attendance (semester)`
  ];

  const createActivityLogsTable = `
    CREATE TABLE IF NOT EXISTS activity_logs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER,
      action VARCHAR(100) NOT NULL,
      table_name VARCHAR(50),
      record_id INTEGER,
      old_data JSONB,
      new_data JSONB,
      ip_address VARCHAR(45),
      user_agent TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `;

  const createActivityLogsIndexes = [
    `CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs (user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON activity_logs (action)`,
    `CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs (created_at)`
  ];

  // Create trigger function for updated_at
  const createUpdateTriggerFunction = `
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
    END;
    $$ language 'plpgsql';
  `;

  const tables = [
    createUsersTable,
    createTeacherClassesTable,
    createClassesTable, 
    createStudentsTable,
    createSubjectsTable,
    createGradesTable,
    createAttendanceTable,
    createActivityLogsTable
  ];

  // Create trigger function first
  await pool.query(createUpdateTriggerFunction);

  // Create tables
  for (const tableQuery of tables) {
    await pool.query(tableQuery);
  }

  // Create indexes
  const allIndexes = [
    ...createStudentsIndexes,
    ...createGradesIndexes,
    ...createAttendanceIndexes,
    ...createActivityLogsIndexes
  ];

  for (const indexQuery of allIndexes) {
    await pool.query(indexQuery);
  }

  // Create triggers for updated_at
  const updateTriggers = [
    `CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,
    `CREATE TRIGGER update_classes_updated_at BEFORE UPDATE ON classes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,
    `CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON students FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,
    `CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON subjects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,
    `CREATE TRIGGER update_grades_updated_at BEFORE UPDATE ON grades FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,
    `CREATE TRIGGER update_attendance_updated_at BEFORE UPDATE ON attendance FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`
  ];

  for (const triggerQuery of updateTriggers) {
    try {
      await pool.query(triggerQuery);
    } catch (error) {
      // Ignore if trigger already exists
      if (!error.message.includes('already exists')) {
        throw error;
      }
    }
  }

  // Insert default data
  await insertDefaultData();
};

// Insert default data
const insertDefaultData = async () => {
  try {
    // Check if admin user exists
    const userResult = await pool.query('SELECT COUNT(*) as count FROM users');
    if (parseInt(userResult.rows[0].count) === 0) {
      // Insert default admin user (password: admin123)
      const hashedPassword = '$2a$10$X8vKXwPJ9qLKG6GqX5oE2e3YHQCJKz8RGE1HXYMZQNv3zFGz2EQJW'; // admin123
      await pool.query(
        'INSERT INTO users (username, email, password, role, full_name) VALUES ($1, $2, $3, $4, $5)',
        ['admin', 'admin@siperforma.com', hashedPassword, 'admin', 'Administrator']
      );
      console.log('✅ Default admin user created (username: admin, password: admin123)');
    }

    // Check if subjects exist
    const subjectResult = await pool.query('SELECT COUNT(*) as count FROM subjects');
    if (parseInt(subjectResult.rows[0].count) === 0) {
      const defaultSubjects = [
        ['Matematika', 'MAT', 'Matematika Wajib', 'Wajib'],
        ['Bahasa Indonesia', 'BI', 'Bahasa Indonesia', 'Wajib'],
        ['Bahasa Inggris', 'BE', 'Bahasa Inggris', 'Wajib'],
        ['Fisika', 'FIS', 'Ilmu Pengetahuan Alam - Fisika', 'Wajib'],
        ['Kimia', 'KIM', 'Ilmu Pengetahuan Alam - Kimia', 'Wajib'],
        ['Biologi', 'BIO', 'Ilmu Pengetahuan Alam - Biologi', 'Wajib'],
        ['Sejarah', 'SEJ', 'Ilmu Pengetahuan Sosial - Sejarah', 'Wajib'],
        ['Geografi', 'GEO', 'Ilmu Pengetahuan Sosial - Geografi', 'Wajib'],
        ['Ekonomi', 'EKO', 'Ilmu Pengetahuan Sosial - Ekonomi', 'Wajib'],
        ['Sosiologi', 'SOS', 'Ilmu Pengetahuan Sosial - Sosiologi', 'Wajib'],
        ['PAI', 'PAI', 'Pendidikan Agama Islam', 'Wajib'],
        ['PKN', 'PKN', 'Pendidikan Kewarganegaraan', 'Wajib'],
        ['Seni Budaya', 'SB', 'Seni Budaya', 'Wajib'],
        ['PJOK', 'PJOK', 'Pendidikan Jasmani Olahraga dan Kesehatan', 'Wajib'],
        ['Prakarya', 'PKY', 'Prakarya dan Kewirausahaan', 'Wajib']
      ];

      for (const subject of defaultSubjects) {
        await pool.query(
          'INSERT INTO subjects (name, code, description, category) VALUES ($1, $2, $3, $4)',
          subject
        );
      }
      console.log('✅ Default subjects created');
    }

    // Insert default classes
    const classResult = await pool.query('SELECT COUNT(*) as count FROM classes');
    if (parseInt(classResult.rows[0].count) === 0) {
      const defaultClasses = [
        ['X-A', 'X', null, '2024/2025', 'Budi Santoso, S.Pd'],
        ['X-B', 'X', null, '2024/2025', 'Siti Rahayu, S.Pd'],
        ['X-C', 'X', null, '2024/2025', 'Ahmad Hidayat, S.Pd'],
        ['XI-IPA-1', 'XI', 'IPA', '2024/2025', 'Dr. Fitri Handayani'],
        ['XI-IPA-2', 'XI', 'IPA', '2024/2025', 'Drs. Bambang Sutrisno'],
        ['XI-IPS-1', 'XI', 'IPS', '2024/2025', 'Dewi Sartika, M.Pd'],
        ['XI-IPS-2', 'XI', 'IPS', '2024/2025', 'Rudi Hermawan, S.Sos'],
        ['XII-IPA-1', 'XII', 'IPA', '2024/2025', 'Prof. Suci Indrawati'],
        ['XII-IPA-2', 'XII', 'IPA', '2024/2025', 'Dr. Agus Setiawan'],
        ['XII-IPS-1', 'XII', 'IPS', '2024/2025', 'Henny Purwanti, M.A'],
        ['XII-IPS-2', 'XII', 'IPS', '2024/2025', 'Yanto Subroto, S.H']
      ];

      for (const kelas of defaultClasses) {
        await pool.query(
          'INSERT INTO classes (name, level, major, academic_year, homeroom_teacher) VALUES ($1, $2, $3, $4, $5)',
          kelas
        );
      }
      console.log('✅ Default classes created');
    }

  } catch (error) {
    console.error('❌ Error inserting default data:', error.message);
  }
};

export default pool;
