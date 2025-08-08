import express from 'express';
import { query } from '../utils/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { validateRequest, schemas } from '../middleware/validation.js';

const router = express.Router();

// Get all students with filtering
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { kelas, tahunAjaran, search, page = 1, limit = 50 } = req.query;
    
    let sqlQuery = `
      SELECT s.*, 
             COUNT(g.id) as total_nilai,
             AVG(g.nilai_angka) as rata_rata_nilai
      FROM students s 
      LEFT JOIN grades g ON s.id = g.siswa_id 
      WHERE s.is_active = true
    `;
    
    const queryParams = [];

    // Role-based access control
    if (req.user.role === 'teacher') {
      // Teachers can only see students from their assigned classes
      // First check assigned_class field from users table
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
    if (kelas) {
      sqlQuery += ' AND s.kelas = ?';
      queryParams.push(kelas);
    }

    if (tahunAjaran) {
      sqlQuery += ' AND s.tahun_ajaran = ?';
      queryParams.push(tahunAjaran);
    }

    if (search) {
      sqlQuery += ' AND (s.nama LIKE ? OR s.nis LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    sqlQuery += ' GROUP BY s.id ORDER BY s.nama ASC';

    // Add pagination
    const offset = (page - 1) * limit;
    sqlQuery += ' LIMIT ? OFFSET ?';
    queryParams.push(parseInt(limit), parseInt(offset));

    const [students] = await query(sqlQuery, queryParams);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM students s WHERE s.is_active = true';
    const countParams = [];

    // Apply same role-based filtering for count
    if (req.user.role === 'teacher') {
      // First check assigned_class field from users table
      if (req.user.assigned_class) {
        countQuery += ' AND s.kelas = ?';
        countParams.push(req.user.assigned_class);
      } else {
        // Fallback to teacher_classes table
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

    if (kelas) {
      countQuery += ' AND s.kelas = ?';
      countParams.push(kelas);
    }

    if (tahunAjaran) {
      countQuery += ' AND s.tahun_ajaran = ?';
      countParams.push(tahunAjaran);
    }

    if (search) {
      countQuery += ' AND (s.nama LIKE ? OR s.nis LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`);
    }

    const [countResult] = await query(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      success: true,
      data: students,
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

// Get student by ID
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const [students] = await query(
      `SELECT s.*, 
              COUNT(g.id) as total_nilai,
              AVG(g.nilai_angka) as rata_rata_nilai
       FROM students s 
       LEFT JOIN grades g ON s.id = g.siswa_id 
       WHERE s.id = ? AND s.is_active = true
       GROUP BY s.id`,
      [id]
    );

    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Student not found'
        }
      });
    }

    // Get student grades
    const [grades] = await query(
      'SELECT * FROM grades WHERE siswa_id = ? ORDER BY tahun_ajaran DESC, semester DESC, mata_pelajaran ASC',
      [id]
    );

    const studentData = {
      ...students[0],
      grades
    };

    res.json({
      success: true,
      data: studentData
    });
  } catch (error) {
    next(error);
  }
});

// Create new student
router.post('/', authenticateToken, authorizeRoles('admin', 'teacher'), validateRequest(schemas.student), async (req, res, next) => {
  try {
    const studentData = req.body;

    // Check if NIS already exists
    const [existingStudents] = await query(
      'SELECT id FROM students WHERE nis = ?',
      [studentData.nis]
    );

    if (existingStudents.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'NIS already exists',
          details: 'Nomor Induk Siswa sudah terdaftar'
        }
      });
    }

    // Convert frontend field names to database field names
    const dbData = {
      nis: studentData.nis,
      nama: studentData.nama,
      kelas: studentData.kelas,
      tahun_ajaran: studentData.tahunAjaran,
      tanggal_lahir: studentData.tanggal_lahir || null,
      jenis_kelamin: studentData.jenis_kelamin || null,
      alamat: studentData.alamat || null,
      no_telepon: studentData.no_telepon || null,
      email: studentData.email || null,
      nama_orang_tua: studentData.nama_orang_tua || null,
      pekerjaan_orang_tua: studentData.pekerjaan_orang_tua || null
    };

    const [result] = await query(
      `INSERT INTO students (nis, nama, kelas, tahun_ajaran, tanggal_lahir, jenis_kelamin, alamat, no_telepon, email, nama_orang_tua, pekerjaan_orang_tua) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      Object.values(dbData)
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, new_data) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'CREATE', 'students', result.insertId, JSON.stringify(dbData)]
    );

    // Get the created student
    const [newStudent] = await query(
      'SELECT * FROM students WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      data: newStudent[0],
      message: 'Student created successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Update student
router.put('/:id', authenticateToken, authorizeRoles('admin', 'teacher'), validateRequest(schemas.student), async (req, res, next) => {
  try {
    const { id } = req.params;
    const studentData = req.body;

    // Check if student exists
    const [existingStudents] = await query(
      'SELECT * FROM students WHERE id = ? AND is_active = true',
      [id]
    );

    if (existingStudents.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Student not found'
        }
      });
    }

    // Check if NIS already exists for other students
    const [duplicateNIS] = await query(
      'SELECT id FROM students WHERE nis = ? AND id != ?',
      [studentData.nis, id]
    );

    if (duplicateNIS.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'NIS already exists',
          details: 'Nomor Induk Siswa sudah terdaftar'
        }
      });
    }

    const oldData = existingStudents[0];

    // Convert frontend field names to database field names
    const dbData = {
      nis: studentData.nis,
      nama: studentData.nama,
      kelas: studentData.kelas,
      tahun_ajaran: studentData.tahunAjaran,
      tanggal_lahir: studentData.tanggal_lahir || null,
      jenis_kelamin: studentData.jenis_kelamin || null,
      alamat: studentData.alamat || null,
      no_telepon: studentData.no_telepon || null,
      email: studentData.email || null,
      nama_orang_tua: studentData.nama_orang_tua || null,
      pekerjaan_orang_tua: studentData.pekerjaan_orang_tua || null
    };

    await query(
      `UPDATE students SET 
       nis = ?, nama = ?, kelas = ?, tahun_ajaran = ?, tanggal_lahir = ?, 
       jenis_kelamin = ?, alamat = ?, no_telepon = ?, email = ?, 
       nama_orang_tua = ?, pekerjaan_orang_tua = ?
       WHERE id = ?`,
      [...Object.values(dbData), id]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, old_data, new_data) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, 'UPDATE', 'students', id, JSON.stringify(oldData), JSON.stringify(dbData)]
    );

    // Get updated student
    const [updatedStudent] = await query(
      'SELECT * FROM students WHERE id = ?',
      [id]
    );

    res.json({
      success: true,
      data: updatedStudent[0],
      message: 'Student updated successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Delete student (soft delete)
router.delete('/:id', authenticateToken, authorizeRoles('admin', 'teacher'), async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if student exists
    const [existingStudents] = await query(
      'SELECT * FROM students WHERE id = ? AND is_active = true',
      [id]
    );

    if (existingStudents.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Student not found'
        }
      });
    }

    // Soft delete
    await query(
      'UPDATE students SET is_active = false WHERE id = ?',
      [id]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, old_data) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'DELETE', 'students', id, JSON.stringify(existingStudents[0])]
    );

    res.json({
      success: true,
      message: 'Student deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get students by class
router.get('/class/:className', authenticateToken, async (req, res, next) => {
  try {
    const { className } = req.params;
    const { tahunAjaran } = req.query;

    let sqlQuery = `
      SELECT s.*, 
             COUNT(g.id) as total_nilai,
             AVG(g.nilai_angka) as rata_rata_nilai
      FROM students s 
      LEFT JOIN grades g ON s.id = g.siswa_id 
      WHERE s.is_active = true AND s.kelas = ?
    `;
    
    const queryParams = [className];

    if (tahunAjaran) {
      sqlQuery += ' AND s.tahun_ajaran = ?';
      queryParams.push(tahunAjaran);
    }

    sqlQuery += ' GROUP BY s.id ORDER BY s.nama ASC';

    const [students] = await query(sqlQuery, queryParams);

    res.json({
      success: true,
      data: students
    });
  } catch (error) {
    next(error);
  }
});

// Get student statistics
router.get('/stats/overview', authenticateToken, async (req, res, next) => {
  try {
    const { tahunAjaran } = req.query;

    let whereClause = 'WHERE s.is_active = true';
    const queryParams = [];

    if (tahunAjaran) {
      whereClause += ' AND s.tahun_ajaran = ?';
      queryParams.push(tahunAjaran);
    }

    // Total students
    const [totalStudents] = await query(
      `SELECT COUNT(*) as total FROM students s ${whereClause}`,
      queryParams
    );

    // Students by class
    const [studentsByClass] = await query(
      `SELECT kelas, COUNT(*) as total FROM students s ${whereClause} GROUP BY kelas ORDER BY kelas`,
      queryParams
    );

    // Students by gender
    const [studentsByGender] = await query(
      `SELECT jenis_kelamin, COUNT(*) as total FROM students s ${whereClause} GROUP BY jenis_kelamin`,
      queryParams
    );

    // Recent students (last 30 days)
    const [recentStudents] = await query(
      `SELECT COUNT(*) as total FROM students s ${whereClause} AND s.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`,
      queryParams
    );

    res.json({
      success: true,
      data: {
        totalStudents: totalStudents[0].total,
        studentsByClass,
        studentsByGender,
        recentStudents: recentStudents[0].total
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
