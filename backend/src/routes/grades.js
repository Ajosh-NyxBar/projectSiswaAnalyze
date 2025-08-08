import express from 'express';
import { query } from '../utils/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { validateRequest, schemas } from '../middleware/validation.js';

const router = express.Router();

// Helper function to convert number grade to letter grade
const convertNumberToGrade = (nilai) => {
  const angka = parseFloat(nilai);
  if (angka >= 90) return 'A';
  if (angka >= 80) return 'B';
  if (angka >= 70) return 'C';
  if (angka >= 60) return 'D';
  return 'E';
};

// Get all grades with filtering
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { 
      siswaId, 
      mataPelajaran, 
      semester, 
      tahunAjaran, 
      kelas,
      search,
      page = 1, 
      limit = 50 
    } = req.query;
    
    let sqlQuery = `
      SELECT g.*, s.nama as nama_siswa, s.nis, s.kelas
      FROM grades g 
      JOIN students s ON g.siswa_id = s.id 
      WHERE s.is_active = true
    `;
    
    const queryParams = [];

    // Role-based access control
    if (req.user.role === 'teacher') {
      // Teachers can only see grades from students in their assigned classes
      if (req.user.assigned_class) {
        sqlQuery += ' AND s.kelas = ?';
        queryParams.push(req.user.assigned_class);
      } else {
        // Fallback to teacher_classes table
        const [assignedClasses] = await query(
          'SELECT DISTINCT class_name FROM teacher_classes WHERE user_id = ? AND is_active = true',
          [req.user.id]
        );
        
        if (assignedClasses.length === 0) {
          return res.json({
            success: true,
            data: [],
            pagination: { page: 1, limit: 50, total: 0, totalPages: 0 },
            message: 'No classes assigned to this teacher'
          });
        }
        
        const classNames = assignedClasses.map(c => c.class_name);
        const placeholders = classNames.map(() => '?').join(',');
        sqlQuery += ` AND s.kelas IN (${placeholders})`;
        queryParams.push(...classNames);
      }
    }

    // Add filters
    if (siswaId) {
      sqlQuery += ' AND g.siswa_id = ?';
      queryParams.push(siswaId);
    }

    if (mataPelajaran) {
      sqlQuery += ' AND g.mata_pelajaran = ?';
      queryParams.push(mataPelajaran);
    }

    if (semester) {
      sqlQuery += ' AND g.semester = ?';
      queryParams.push(semester);
    }

    if (tahunAjaran) {
      sqlQuery += ' AND g.tahun_ajaran = ?';
      queryParams.push(tahunAjaran);
    }

    if (kelas) {
      sqlQuery += ' AND s.kelas = ?';
      queryParams.push(kelas);
    }

    if (search) {
      sqlQuery += ' AND (s.nama LIKE ? OR s.nis LIKE ? OR g.mata_pelajaran LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sqlQuery += ' ORDER BY g.created_at DESC';

    // Add pagination
    const offset = (page - 1) * limit;
    sqlQuery += ' LIMIT ? OFFSET ?';
    queryParams.push(parseInt(limit), parseInt(offset));

    const [grades] = await query(sqlQuery, queryParams);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM grades g 
      JOIN students s ON g.siswa_id = s.id 
      WHERE s.is_active = true
    `;
    const countParams = [];

    // Apply same role-based filtering for count
    if (req.user.role === 'teacher') {
      if (req.user.assigned_class) {
        countQuery += ' AND s.kelas = ?';
        countParams.push(req.user.assigned_class);
      } else {
        const [assignedClasses] = await query(
          'SELECT DISTINCT class_name FROM teacher_classes WHERE user_id = ? AND is_active = true',
          [req.user.id]
        );
        
        if (assignedClasses.length > 0) {
          const classNames = assignedClasses.map(c => c.class_name);
          const placeholders = classNames.map(() => '?').join(',');
          countQuery += ` AND s.kelas IN (${placeholders})`;
          countParams.push(...classNames);
        }
      }
    }

    if (siswaId) {
      countQuery += ' AND g.siswa_id = ?';
      countParams.push(siswaId);
    }

    if (mataPelajaran) {
      countQuery += ' AND g.mata_pelajaran = ?';
      countParams.push(mataPelajaran);
    }

    if (semester) {
      countQuery += ' AND g.semester = ?';
      countParams.push(semester);
    }

    if (tahunAjaran) {
      countQuery += ' AND g.tahun_ajaran = ?';
      countParams.push(tahunAjaran);
    }

    if (kelas) {
      countQuery += ' AND s.kelas = ?';
      countParams.push(kelas);
    }

    if (search) {
      countQuery += ' AND (s.nama LIKE ? OR s.nis LIKE ? OR g.mata_pelajaran LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [countResult] = await query(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      success: true,
      data: grades,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get grades by student ID
router.get('/student/:studentId', authenticateToken, async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { semester, tahunAjaran, mataPelajaran } = req.query;

    let query = `
      SELECT g.*, s.nama as nama_siswa, s.nis, s.kelas
      FROM grades g 
      JOIN students s ON g.siswa_id = s.id 
      WHERE g.siswa_id = ? AND s.is_active = true
    `;
    
    const queryParams = [studentId];

    if (semester) {
      query += ' AND g.semester = ?';
      queryParams.push(semester);
    }

    if (tahunAjaran) {
      query += ' AND g.tahun_ajaran = ?';
      queryParams.push(tahunAjaran);
    }

    if (mataPelajaran) {
      query += ' AND g.mata_pelajaran = ?';
      queryParams.push(mataPelajaran);
    }

    query += ' ORDER BY g.tahun_ajaran DESC, g.semester DESC, g.mata_pelajaran ASC';

    const [grades] = await query(query, queryParams);

    res.json({
      success: true,
      data: grades
    });
  } catch (error) {
    next(error);
  }
});

// Get grade statistics
router.get('/statistics', authenticateToken, async (req, res, next) => {
  try {
    const { tahunAjaran, semester, mataPelajaran, kelas } = req.query;

    let whereClause = 'WHERE s.is_active = true';
    const queryParams = [];

    if (tahunAjaran) {
      whereClause += ' AND g.tahun_ajaran = ?';
      queryParams.push(tahunAjaran);
    }

    if (semester) {
      whereClause += ' AND g.semester = ?';
      queryParams.push(semester);
    }

    if (mataPelajaran) {
      whereClause += ' AND g.mata_pelajaran = ?';
      queryParams.push(mataPelajaran);
    }

    if (kelas) {
      whereClause += ' AND s.kelas = ?';
      queryParams.push(kelas);
    }

    // Overall statistics
    const [overallStats] = await query(
      `SELECT 
         COUNT(*) as total_grades,
         AVG(g.nilai_angka) as rata_rata,
         MIN(g.nilai_angka) as nilai_minimum,
         MAX(g.nilai_angka) as nilai_maximum,
         COUNT(DISTINCT g.siswa_id) as total_students
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${whereClause}`,
      queryParams
    );

    // Grade distribution
    const [gradeDistribution] = await query(
      `SELECT 
         g.nilai_huruf,
         COUNT(*) as jumlah,
         ROUND((COUNT(*) * 100.0 / (SELECT COUNT(*) FROM grades g2 JOIN students s2 ON g2.siswa_id = s2.id ${whereClause})), 2) as persentase
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${whereClause}
       GROUP BY g.nilai_huruf 
       ORDER BY g.nilai_huruf`,
      queryParams
    );

    // Subject statistics
    const [subjectStats] = await query(
      `SELECT 
         g.mata_pelajaran,
         COUNT(*) as total_nilai,
         AVG(g.nilai_angka) as rata_rata,
         MIN(g.nilai_angka) as nilai_minimum,
         MAX(g.nilai_angka) as nilai_maximum
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${whereClause}
       GROUP BY g.mata_pelajaran 
       ORDER BY rata_rata DESC`,
      queryParams
    );

    // Class statistics (if not filtered by specific class)
    let classStats = [];
    if (!kelas) {
      const [classStatsResult] = await query(
        `SELECT 
           s.kelas,
           COUNT(*) as total_nilai,
           AVG(g.nilai_angka) as rata_rata,
           COUNT(DISTINCT g.siswa_id) as total_siswa
         FROM grades g 
         JOIN students s ON g.siswa_id = s.id 
         ${whereClause}
         GROUP BY s.kelas 
         ORDER BY rata_rata DESC`,
        queryParams
      );
      classStats = classStatsResult;
    }

    res.json({
      success: true,
      data: {
        overall: overallStats[0],
        gradeDistribution,
        subjectStats,
        classStats
      }
    });
  } catch (error) {
    next(error);
  }
});

// Check if grade exists before creating
router.post('/check-duplicate', authenticateToken, async (req, res, next) => {
  try {
    const { siswaId, mataPelajaran, semester, tahunAjaran, jenisNilai } = req.body;

    const [existingGrades] = await query(
      'SELECT id, nilai_angka, nilai_huruf, jenis_nilai, created_at FROM grades WHERE siswa_id = ? AND mata_pelajaran = ? AND semester = ? AND tahun_ajaran = ? AND jenis_nilai = ?',
      [siswaId, mataPelajaran, semester, tahunAjaran, jenisNilai || 'UH']
    );

    if (existingGrades.length > 0) {
      return res.json({
        success: false,
        exists: true,
        data: existingGrades[0],
        message: 'Nilai sudah ada untuk periode ini'
      });
    }

    res.json({
      success: true,
      exists: false,
      message: 'Nilai belum ada, dapat ditambahkan'
    });
  } catch (error) {
    next(error);
  }
});

// Create new grade
router.post('/', authenticateToken, authorizeRoles('admin', 'teacher'), validateRequest(schemas.grade), async (req, res, next) => {
  try {
    const gradeData = req.body;

    // Check if student exists
    const [students] = await query(
      'SELECT id, nama, kelas FROM students WHERE id = ? AND is_active = true',
      [gradeData.siswaId]
    );

    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Student not found'
        }
      });
    }

    // Check for duplicate grade entry
    const [existingGrades] = await query(
      'SELECT id, nilai_angka, jenis_nilai FROM grades WHERE siswa_id = ? AND mata_pelajaran = ? AND semester = ? AND tahun_ajaran = ? AND jenis_nilai = ?',
      [
        gradeData.siswaId, 
        gradeData.mataPelajaran, 
        gradeData.semester, 
        gradeData.tahunAjaran,
        gradeData.jenisNilai || 'UH'
      ]
    );

    if (existingGrades.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'Grade already exists',
          details: `Nilai ${gradeData.jenisNilai || 'UH'} untuk mata pelajaran ${gradeData.mataPelajaran} semester ${gradeData.semester} tahun ${gradeData.tahunAjaran} sudah ada (${existingGrades[0].nilai_angka}). Gunakan fitur edit untuk mengubah nilai.`,
          existingGrade: {
            id: existingGrades[0].id,
            nilai: existingGrades[0].nilai_angka,
            jenis: existingGrades[0].jenis_nilai
          }
        }
      });
    }

    // Convert number grade to letter grade
    const nilaiHuruf = convertNumberToGrade(gradeData.nilaiAngka);

    const dbData = {
      siswa_id: gradeData.siswaId,
      mata_pelajaran: gradeData.mataPelajaran,
      semester: gradeData.semester,
      tahun_ajaran: gradeData.tahunAjaran,
      nilai_angka: gradeData.nilaiAngka,
      nilai_huruf: nilaiHuruf,
      jenis_nilai: gradeData.jenisNilai || 'UH',
      keterangan: gradeData.keterangan || null,
      teacher_id: req.user.id
    };

    const [result] = await query(
      `INSERT INTO grades (siswa_id, mata_pelajaran, semester, tahun_ajaran, nilai_angka, nilai_huruf, jenis_nilai, keterangan, teacher_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      Object.values(dbData)
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, new_data) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'CREATE', 'grades', result.insertId, JSON.stringify(dbData)]
    );

    // Get the created grade with student info
    const [newGrade] = await query(
      `SELECT g.*, s.nama as nama_siswa, s.nis, s.kelas
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       WHERE g.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      data: newGrade[0],
      message: 'Grade created successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Update grade
router.put('/:id', authenticateToken, authorizeRoles('admin', 'teacher'), validateRequest(schemas.grade), async (req, res, next) => {
  try {
    const { id } = req.params;
    const gradeData = req.body;

    // Check if grade exists
    const [existingGrades] = await query(
      'SELECT * FROM grades WHERE id = ?',
      [id]
    );

    if (existingGrades.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Grade not found'
        }
      });
    }

    // Check if student exists
    const [students] = await query(
      'SELECT id FROM students WHERE id = ? AND is_active = true',
      [gradeData.siswaId]
    );

    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Student not found'
        }
      });
    }

    // Check for duplicate grade entry (excluding current record)
    const [duplicateGrades] = await query(
      'SELECT id FROM grades WHERE siswa_id = ? AND mata_pelajaran = ? AND semester = ? AND tahun_ajaran = ? AND jenis_nilai = ? AND id != ?',
      [
        gradeData.siswaId, 
        gradeData.mataPelajaran, 
        gradeData.semester, 
        gradeData.tahunAjaran,
        gradeData.jenisNilai || 'UH',
        id
      ]
    );

    if (duplicateGrades.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'Grade already exists',
          details: 'Nilai untuk mata pelajaran dan periode ini sudah ada'
        }
      });
    }

    const oldData = existingGrades[0];

    // Convert number grade to letter grade
    const nilaiHuruf = convertNumberToGrade(gradeData.nilaiAngka);

    const dbData = {
      siswa_id: gradeData.siswaId,
      mata_pelajaran: gradeData.mataPelajaran,
      semester: gradeData.semester,
      tahun_ajaran: gradeData.tahunAjaran,
      nilai_angka: gradeData.nilaiAngka,
      nilai_huruf: nilaiHuruf,
      jenis_nilai: gradeData.jenisNilai || 'UH',
      keterangan: gradeData.keterangan || null
    };

    await query(
      `UPDATE grades SET 
       siswa_id = ?, mata_pelajaran = ?, semester = ?, tahun_ajaran = ?, 
       nilai_angka = ?, nilai_huruf = ?, jenis_nilai = ?, keterangan = ?
       WHERE id = ?`,
      [...Object.values(dbData), id]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, old_data, new_data) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, 'UPDATE', 'grades', id, JSON.stringify(oldData), JSON.stringify(dbData)]
    );

    // Get updated grade with student info
    const [updatedGrade] = await query(
      `SELECT g.*, s.nama as nama_siswa, s.nis, s.kelas
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       WHERE g.id = ?`,
      [id]
    );

    res.json({
      success: true,
      data: updatedGrade[0],
      message: 'Grade updated successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Delete grade
router.delete('/:id', authenticateToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if grade exists
    const [existingGrades] = await query(
      'SELECT * FROM grades WHERE id = ?',
      [id]
    );

    if (existingGrades.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Grade not found'
        }
      });
    }

    // Delete grade
    await query(
      'DELETE FROM grades WHERE id = ?',
      [id]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, old_data) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'DELETE', 'grades', id, JSON.stringify(existingGrades[0])]
    );

    res.json({
      success: true,
      message: 'Grade deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get available subjects (mata pelajaran)
router.get('/subjects/list', authenticateToken, async (req, res, next) => {
  try {
    const [subjects] = await query(
      'SELECT DISTINCT mata_pelajaran FROM grades ORDER BY mata_pelajaran ASC'
    );

    const subjectList = subjects.map(s => s.mata_pelajaran);

    res.json({
      success: true,
      data: subjectList
    });
  } catch (error) {
    next(error);
  }
});

// Get grade trends for a student
router.get('/trends/student/:studentId', authenticateToken, async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { mataPelajaran } = req.query;

    let query = `
      SELECT 
        g.mata_pelajaran,
        g.semester,
        g.tahun_ajaran,
        AVG(g.nilai_angka) as rata_rata_nilai
      FROM grades g 
      JOIN students s ON g.siswa_id = s.id 
      WHERE g.siswa_id = ? AND s.is_active = true
    `;
    
    const queryParams = [studentId];

    if (mataPelajaran) {
      query += ' AND g.mata_pelajaran = ?';
      queryParams.push(mataPelajaran);
    }

    query += ' GROUP BY g.mata_pelajaran, g.tahun_ajaran, g.semester ORDER BY g.tahun_ajaran, g.semester, g.mata_pelajaran';

    const [trends] = await query(query, queryParams);

    res.json({
      success: true,
      data: trends
    });
  } catch (error) {
    next(error);
  }
});

export default router;
