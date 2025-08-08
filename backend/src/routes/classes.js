import express from 'express';
import { query } from '../utils/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { validateRequest, schemas } from '../middleware/validation.js';

const router = express.Router();

// Get all classes
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { academicYear, level, isActive } = req.query;

    let query = 'SELECT * FROM classes WHERE 1=1';
    const queryParams = [];

    if (academicYear) {
      query += ' AND academic_year = ?';
      queryParams.push(academicYear);
    }

    if (level) {
      query += ' AND level = ?';
      queryParams.push(level);
    }

    if (isActive !== undefined) {
      query += ' AND is_active = ?';
      queryParams.push(isActive === 'true');
    }

    query += ' ORDER BY level ASC, name ASC';

    const [classes] = await query(query, queryParams);

    res.json({
      success: true,
      data: classes
    });
  } catch (error) {
    next(error);
  }
});

// Get class by ID
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const [classes] = await query(
      'SELECT * FROM classes WHERE id = ?',
      [id]
    );

    if (classes.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Class not found'
        }
      });
    }

    // Get students in this class
    const [students] = await query(
      `SELECT s.*, 
              COUNT(g.id) as total_nilai,
              AVG(g.nilai_angka) as rata_rata_nilai
       FROM students s 
       LEFT JOIN grades g ON s.id = g.siswa_id 
       WHERE s.kelas = ? AND s.is_active = true
       GROUP BY s.id 
       ORDER BY s.nama ASC`,
      [classes[0].name]
    );

    const classData = {
      ...classes[0],
      students,
      totalStudents: students.length
    };

    res.json({
      success: true,
      data: classData
    });
  } catch (error) {
    next(error);
  }
});

// Create new class
router.post('/', authenticateToken, authorizeRoles('admin'), validateRequest(schemas.class), async (req, res, next) => {
  try {
    const classData = req.body;

    // Check if class name already exists for the same academic year
    const [existingClasses] = await query(
      'SELECT id FROM classes WHERE name = ? AND academic_year = ?',
      [classData.name, classData.academic_year]
    );

    if (existingClasses.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'Class already exists',
          details: 'Kelas dengan nama dan tahun ajaran yang sama sudah ada'
        }
      });
    }

    const [result] = await query(
      'INSERT INTO classes (name, level, major, academic_year, homeroom_teacher) VALUES (?, ?, ?, ?, ?)',
      [
        classData.name,
        classData.level,
        classData.major || null,
        classData.academic_year,
        classData.homeroom_teacher || null
      ]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, new_data) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'CREATE', 'classes', result.insertId, JSON.stringify(classData)]
    );

    // Get the created class
    const [newClass] = await query(
      'SELECT * FROM classes WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      data: newClass[0],
      message: 'Class created successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Update class
router.put('/:id', authenticateToken, authorizeRoles('admin'), validateRequest(schemas.class), async (req, res, next) => {
  try {
    const { id } = req.params;
    const classData = req.body;

    // Check if class exists
    const [existingClasses] = await query(
      'SELECT * FROM classes WHERE id = ?',
      [id]
    );

    if (existingClasses.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Class not found'
        }
      });
    }

    // Check if class name already exists for other classes in the same academic year
    const [duplicateClasses] = await query(
      'SELECT id FROM classes WHERE name = ? AND academic_year = ? AND id != ?',
      [classData.name, classData.academic_year, id]
    );

    if (duplicateClasses.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'Class already exists',
          details: 'Kelas dengan nama dan tahun ajaran yang sama sudah ada'
        }
      });
    }

    const oldData = existingClasses[0];

    await query(
      'UPDATE classes SET name = ?, level = ?, major = ?, academic_year = ?, homeroom_teacher = ? WHERE id = ?',
      [
        classData.name,
        classData.level,
        classData.major || null,
        classData.academic_year,
        classData.homeroom_teacher || null,
        id
      ]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, old_data, new_data) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, 'UPDATE', 'classes', id, JSON.stringify(oldData), JSON.stringify(classData)]
    );

    // Get updated class
    const [updatedClass] = await query(
      'SELECT * FROM classes WHERE id = ?',
      [id]
    );

    res.json({
      success: true,
      data: updatedClass[0],
      message: 'Class updated successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Delete class (soft delete)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if class exists
    const [existingClasses] = await query(
      'SELECT * FROM classes WHERE id = ?',
      [id]
    );

    if (existingClasses.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Class not found'
        }
      });
    }

    // Check if there are students in this class
    const [studentsInClass] = await query(
      'SELECT COUNT(*) as count FROM students WHERE kelas = ? AND is_active = true',
      [existingClasses[0].name]
    );

    if (studentsInClass[0].count > 0) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Cannot delete class with active students',
          details: 'Kelas masih memiliki siswa aktif. Pindahkan atau hapus siswa terlebih dahulu.'
        }
      });
    }

    // Soft delete
    await query(
      'UPDATE classes SET is_active = false WHERE id = ?',
      [id]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, old_data) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'DELETE', 'classes', id, JSON.stringify(existingClasses[0])]
    );

    res.json({
      success: true,
      message: 'Class deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get class statistics
router.get('/:id/statistics', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { semester, tahunAjaran } = req.query;

    // Get class info
    const [classes] = await query(
      'SELECT * FROM classes WHERE id = ?',
      [id]
    );

    if (classes.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Class not found'
        }
      });
    }

    const className = classes[0].name;

    // Build where clause for grades filter
    let gradeWhereClause = 'WHERE s.kelas = ? AND s.is_active = true';
    const gradeParams = [className];

    if (semester) {
      gradeWhereClause += ' AND g.semester = ?';
      gradeParams.push(semester);
    }

    if (tahunAjaran) {
      gradeWhereClause += ' AND g.tahun_ajaran = ?';
      gradeParams.push(tahunAjaran);
    }

    // Total students
    const [totalStudents] = await query(
      'SELECT COUNT(*) as total FROM students WHERE kelas = ? AND is_active = true',
      [className]
    );

    // Average grade for the class
    const [avgGrade] = await query(
      `SELECT AVG(g.nilai_angka) as rata_rata 
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${gradeWhereClause}`,
      gradeParams
    );

    // Grade distribution
    const [gradeDistribution] = await query(
      `SELECT 
         g.nilai_huruf,
         COUNT(*) as jumlah
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${gradeWhereClause}
       GROUP BY g.nilai_huruf 
       ORDER BY g.nilai_huruf`,
      gradeParams
    );

    // Subject performance
    const [subjectPerformance] = await query(
      `SELECT 
         g.mata_pelajaran,
         COUNT(*) as total_nilai,
         AVG(g.nilai_angka) as rata_rata,
         MIN(g.nilai_angka) as nilai_minimum,
         MAX(g.nilai_angka) as nilai_maximum
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${gradeWhereClause}
       GROUP BY g.mata_pelajaran 
       ORDER BY rata_rata DESC`,
      gradeParams
    );

    // Top performing students
    const [topStudents] = await query(
      `SELECT 
         s.id,
         s.nama,
         s.nis,
         AVG(g.nilai_angka) as rata_rata
       FROM students s 
       JOIN grades g ON s.id = g.siswa_id 
       ${gradeWhereClause}
       GROUP BY s.id, s.nama, s.nis 
       ORDER BY rata_rata DESC 
       LIMIT 10`,
      gradeParams
    );

    res.json({
      success: true,
      data: {
        class: classes[0],
        statistics: {
          totalStudents: totalStudents[0].total,
          averageGrade: avgGrade[0].rata_rata || 0,
          gradeDistribution,
          subjectPerformance,
          topStudents
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get available academic years
router.get('/academic-years/list', authenticateToken, async (req, res, next) => {
  try {
    const [academicYears] = await query(
      'SELECT DISTINCT academic_year FROM classes ORDER BY academic_year DESC'
    );

    const yearList = academicYears.map(ay => ay.academic_year);

    res.json({
      success: true,
      data: yearList
    });
  } catch (error) {
    next(error);
  }
});

// Get classes by academic year
router.get('/academic-year/:year', authenticateToken, async (req, res, next) => {
  try {
    const { year } = req.params;

    const [classes] = await query(
      `SELECT c.*, 
              COUNT(s.id) as total_students
       FROM classes c 
       LEFT JOIN students s ON c.name = s.kelas AND s.is_active = true
       WHERE c.academic_year = ? AND c.is_active = true
       GROUP BY c.id 
       ORDER BY c.level ASC, c.name ASC`,
      [year]
    );

    res.json({
      success: true,
      data: classes
    });
  } catch (error) {
    next(error);
  }
});

export default router;
