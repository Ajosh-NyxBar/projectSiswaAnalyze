import express from 'express';
import { query } from '../utils/database.js';
import { authenticateToken } from '../middleware/auth.js';
import { performSAWAnalysis } from '../utils/sawAnalysis.js';
import { performKMeansAnalysis } from '../utils/kmeansAnalysis.js';

const router = express.Router();

// Get dashboard statistics
router.get('/dashboard', authenticateToken, async (req, res, next) => {
  try {
    const { tahunAjaran, semester } = req.query;
    
    // Role-based access control
    const isTeacher = req.user.role === 'teacher';
    const teacherClass = req.user.assigned_class;

    let whereClause = 'WHERE s.is_active = true';
    const queryParams = [];

    // Teacher can only see their assigned class
    if (isTeacher && teacherClass) {
      whereClause += ' AND s.kelas = ?';
      queryParams.push(teacherClass);
    }

    if (tahunAjaran) {
      whereClause += ' AND s.tahun_ajaran = ?';
      queryParams.push(tahunAjaran);
    }

    let gradeWhereClause = 'WHERE s.is_active = true';
    const gradeParams = [];

    // Teacher can only see their assigned class for grades too
    if (isTeacher && teacherClass) {
      gradeWhereClause += ' AND s.kelas = ?';
      gradeParams.push(teacherClass);
    }

    if (tahunAjaran) {
      gradeWhereClause += ' AND g.tahun_ajaran = ?';
      gradeParams.push(tahunAjaran);
    }

    if (semester) {
      gradeWhereClause += ' AND g.semester = ?';
      gradeParams.push(semester);
    }

    // Total students
    const [totalStudents] = await query(
      `SELECT COUNT(*) as total FROM students s ${whereClause}`,
      queryParams
    );

    // Total grades
    const [totalGrades] = await query(
      `SELECT COUNT(*) as total FROM grades g JOIN students s ON g.siswa_id = s.id ${gradeWhereClause}`,
      gradeParams
    );

    // Average grade
    const [avgGrade] = await query(
      `SELECT AVG(g.nilai_angka) as rata_rata FROM grades g JOIN students s ON g.siswa_id = s.id ${gradeWhereClause}`,
      gradeParams
    );

    // Total classes
    const [totalClasses] = await query(
      'SELECT COUNT(*) as total FROM classes WHERE is_active = true'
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

    // Performance trends by month
    const [performanceTrends] = await query(
      `SELECT 
         TO_CHAR(g.created_at, 'YYYY-MM') as bulan,
         AVG(g.nilai_angka) as rata_rata,
         COUNT(*) as total_nilai
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${gradeWhereClause}
       GROUP BY TO_CHAR(g.created_at, 'YYYY-MM') 
       ORDER BY bulan DESC 
       LIMIT 12`,
      gradeParams
    );

    // Top performing classes
    const [topClasses] = await query(
      `SELECT 
         s.kelas,
         COUNT(DISTINCT s.id) as total_siswa,
         AVG(g.nilai_angka) as rata_rata
       FROM students s 
       JOIN grades g ON s.id = g.siswa_id 
       ${gradeWhereClause}
       GROUP BY s.kelas 
       ORDER BY rata_rata DESC 
       LIMIT 10`,
      gradeParams
    );

    // Subject performance
    const [subjectPerformance] = await query(
      `SELECT 
         g.mata_pelajaran,
         AVG(g.nilai_angka) as rata_rata,
         COUNT(*) as total_nilai
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${gradeWhereClause}
       GROUP BY g.mata_pelajaran 
       ORDER BY rata_rata DESC`,
      gradeParams
    );

    res.json({
      success: true,
      data: {
        overview: {
          totalStudents: totalStudents[0].total,
          totalGrades: totalGrades[0].total,
          averageGrade: avgGrade[0].rata_rata ? parseFloat(avgGrade[0].rata_rata).toFixed(2) : '0.00',
          totalClasses: totalClasses[0].total
        },
        gradeDistribution,
        performanceTrends,
        topClasses,
        subjectPerformance
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get performance trends
router.get('/trends', authenticateToken, async (req, res, next) => {
  try {
    const { tahunAjaran, mataPelajaran, kelas } = req.query;

    let whereClause = 'WHERE s.is_active = true';
    const queryParams = [];

    if (tahunAjaran) {
      whereClause += ' AND g.tahun_ajaran = ?';
      queryParams.push(tahunAjaran);
    }

    if (mataPelajaran) {
      whereClause += ' AND g.mata_pelajaran = ?';
      queryParams.push(mataPelajaran);
    }

    if (kelas) {
      whereClause += ' AND s.kelas = ?';
      queryParams.push(kelas);
    }

    // Monthly trends
    const [monthlyTrends] = await query(
      `SELECT 
         TO_CHAR(g.created_at, 'YYYY-MM') as periode,
         AVG(g.nilai_angka) as rata_rata,
         COUNT(*) as total_nilai,
         COUNT(DISTINCT g.siswa_id) as total_siswa
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${whereClause}
       GROUP BY TO_CHAR(g.created_at, 'YYYY-MM') 
       ORDER BY periode ASC`,
      queryParams
    );

    // Semester trends
    const [semesterTrends] = await query(
      `SELECT 
         g.tahun_ajaran,
         g.semester,
         AVG(g.nilai_angka) as rata_rata,
         COUNT(*) as total_nilai,
         COUNT(DISTINCT g.siswa_id) as total_siswa
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${whereClause}
       GROUP BY g.tahun_ajaran, g.semester 
       ORDER BY g.tahun_ajaran ASC, g.semester ASC`,
      queryParams
    );

    res.json({
      success: true,
      data: {
        monthlyTrends,
        semesterTrends
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get subject comparison
router.get('/subjects', authenticateToken, async (req, res, next) => {
  try {
    const { tahunAjaran, semester, kelas } = req.query;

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

    if (kelas) {
      whereClause += ' AND s.kelas = ?';
      queryParams.push(kelas);
    }

    // Subject performance comparison
    const [subjectComparison] = await query(
      `SELECT 
         g.mata_pelajaran,
         AVG(g.nilai_angka) as rata_rata,
         MIN(g.nilai_angka) as nilai_minimum,
         MAX(g.nilai_angka) as nilai_maksimum,
         COUNT(*) as total_nilai,
         COUNT(DISTINCT g.siswa_id) as total_siswa,
         STDDEV(g.nilai_angka) as standar_deviasi
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${whereClause}
       GROUP BY g.mata_pelajaran 
       ORDER BY rata_rata DESC`,
      queryParams
    );

    // Grade distribution by subject
    const [gradeDistribution] = await query(
      `SELECT 
         g.mata_pelajaran,
         g.nilai_huruf,
         COUNT(*) as jumlah
       FROM grades g 
       JOIN students s ON g.siswa_id = s.id 
       ${whereClause}
       GROUP BY g.mata_pelajaran, g.nilai_huruf 
       ORDER BY g.mata_pelajaran ASC, g.nilai_huruf ASC`,
      queryParams
    );

    res.json({
      success: true,
      data: {
        subjectComparison,
        gradeDistribution
      }
    });
  } catch (error) {
    next(error);
  }
});

// SAW Analysis endpoint
router.get('/saw-analysis', authenticateToken, async (req, res, next) => {
  try {
    const { tahunAjaran, semester, kelas } = req.query;
    
    // Role-based access control
    const isTeacher = req.user.role === 'teacher';
    const teacherClass = req.user.assigned_class;

    // Get student data with grades
    let sqlQuery = `
      SELECT 
        s.id,
        s.nis,
        s.nama,
        s.kelas,
        AVG(g.nilai_angka) as rata_rata_nilai,
        COUNT(g.id) as jumlah_nilai,
        COUNT(CASE WHEN g.nilai_huruf IN ('A', 'B') THEN 1 END) as nilai_bagus,
        COUNT(CASE WHEN g.nilai_huruf IN ('D', 'E') THEN 1 END) as nilai_kurang
      FROM students s
      LEFT JOIN grades g ON s.id = g.siswa_id
      WHERE s.is_active = true
    `;

    const queryParams = [];

    // Teacher can only see their assigned class
    if (isTeacher && teacherClass) {
      sqlQuery += ' AND s.kelas = ?';
      queryParams.push(teacherClass);
    } else if (!isTeacher && kelas) {
      // Admin can filter by any class
      sqlQuery += ' AND s.kelas = ?';
      queryParams.push(kelas);
    }

    if (tahunAjaran) {
      sqlQuery += ' AND (g.tahun_ajaran = ? OR g.tahun_ajaran IS NULL)';
      queryParams.push(tahunAjaran);
    }

    if (semester) {
      sqlQuery += ' AND (g.semester = ? OR g.semester IS NULL)';
      queryParams.push(semester);
    }

    sqlQuery += ' GROUP BY s.id, s.nis, s.nama, s.kelas ORDER BY s.nama';

    const [studentsData] = await query(sqlQuery, queryParams);

    if (studentsData.length === 0) {
      return res.json({
        success: true,
        data: {
          data: [],
          criteria: [],
          summary: {
            berprestasi: 0,
            cukup: 0,
            perluPerhatian: 0
          }
        },
        message: 'No data available for analysis'
      });
    }

    // Perform SAW analysis
    const analysisResult = performSAWAnalysis(studentsData);

    res.json({
      success: true,
      data: analysisResult
    });
  } catch (error) {
    next(error);
  }
});

// K-Means Clustering endpoint
router.get('/kmeans-clustering', authenticateToken, async (req, res, next) => {
  try {
    const { tahunAjaran, semester, kelas, k = 3 } = req.query;
    
    // Role-based access control
    const isTeacher = req.user.role === 'teacher';
    const teacherClass = req.user.assigned_class;

    // Get student data with comprehensive metrics
    let sqlQuery = `
      SELECT 
        s.id,
        s.nis,
        s.nama,
        s.kelas,
        AVG(g.nilai_angka) as rata_rata_nilai,
        COUNT(g.id) as jumlah_nilai,
        COUNT(CASE WHEN g.nilai_huruf IN ('A', 'B') THEN 1 END) as nilai_bagus,
        COUNT(CASE WHEN g.nilai_huruf IN ('D', 'E') THEN 1 END) as nilai_kurang,
        MIN(g.nilai_angka) as nilai_minimum,
        MAX(g.nilai_angka) as nilai_maksimum,
        STDDEV(g.nilai_angka) as standar_deviasi
      FROM students s
      LEFT JOIN grades g ON s.id = g.siswa_id
      WHERE s.is_active = true
    `;

    const queryParams = [];

    // Teacher can only see their assigned class
    if (isTeacher && teacherClass) {
      sqlQuery += ' AND s.kelas = ?';
      queryParams.push(teacherClass);
    } else if (!isTeacher && kelas) {
      // Admin can filter by any class
      sqlQuery += ' AND s.kelas = ?';
      queryParams.push(kelas);
    }

    if (tahunAjaran) {
      sqlQuery += ' AND (g.tahun_ajaran = ? OR g.tahun_ajaran IS NULL)';
      queryParams.push(tahunAjaran);
    }

    if (semester) {
      sqlQuery += ' AND (g.semester = ? OR g.semester IS NULL)';
      queryParams.push(semester);
    }

    sqlQuery += ' GROUP BY s.id, s.nis, s.nama, s.kelas HAVING jumlah_nilai > 0 ORDER BY s.nama';

    const [studentsData] = await query(sqlQuery, queryParams);

    if (studentsData.length === 0) {
      return res.json({
        success: true,
        data: {
          data: [],
          clusterStats: [],
          iterations: 0,
          summary: {
            berprestasi: 0,
            cukup: 0,
            perluPerhatian: 0
          }
        },
        message: 'No data available for clustering'
      });
    }

    // Perform K-Means clustering
    const clusteringResult = performKMeansAnalysis(studentsData, parseInt(k));

    res.json({
      success: true,
      data: clusteringResult
    });
  } catch (error) {
    next(error);
  }
});

// Advanced Analytics combining both SAW and K-Means
router.get('/advanced', authenticateToken, async (req, res, next) => {
  try {
    const { tahunAjaran, semester, kelas } = req.query;
    
    // Role-based access control
    const isTeacher = req.user.role === 'teacher';
    const teacherClass = req.user.assigned_class;

    // Get comprehensive student data
    let sqlQuery = `
      SELECT 
        s.id,
        s.nis,
        s.nama,
        s.kelas,
        AVG(g.nilai_angka) as rata_rata_nilai,
        COUNT(g.id) as jumlah_nilai,
        COUNT(CASE WHEN g.nilai_huruf IN ('A', 'B') THEN 1 END) as nilai_bagus,
        COUNT(CASE WHEN g.nilai_huruf IN ('D', 'E') THEN 1 END) as nilai_kurang,
        MIN(g.nilai_angka) as nilai_minimum,
        MAX(g.nilai_angka) as nilai_maksimum,
        STDDEV(g.nilai_angka) as standar_deviasi
      FROM students s
      LEFT JOIN grades g ON s.id = g.siswa_id
      WHERE s.is_active = true
    `;

    const queryParams = [];

    // Teacher can only see their assigned class
    if (isTeacher && teacherClass) {
      sqlQuery += ' AND s.kelas = ?';
      queryParams.push(teacherClass);
    } else if (!isTeacher && kelas) {
      // Admin can filter by any class
      sqlQuery += ' AND s.kelas = ?';
      queryParams.push(kelas);
    }

    if (tahunAjaran) {
      sqlQuery += ' AND (g.tahun_ajaran = ? OR g.tahun_ajaran IS NULL)';
      queryParams.push(tahunAjaran);
    }

    if (semester) {
      sqlQuery += ' AND (g.semester = ? OR g.semester IS NULL)';
      queryParams.push(semester);
    }

    sqlQuery += ' GROUP BY s.id, s.nis, s.nama, s.kelas ORDER BY s.nama';

    const [studentsData] = await query(sqlQuery, queryParams);

    if (studentsData.length === 0) {
      return res.json({
        success: true,
        data: {
          saw: null,
          kmeans: null,
          comparison: null
        },
        message: 'No data available for analysis'
      });
    }

    // Perform both analyses
    const sawResult = performSAWAnalysis(studentsData);
    const kmeansResult = performKMeansAnalysis(studentsData.filter(s => s.jumlah_nilai > 0), 3);

    // Compare results
    const comparison = {
      totalStudents: studentsData.length,
      studentsWithGrades: studentsData.filter(s => s.jumlah_nilai > 0).length,
      correlation: calculateCorrelation(sawResult.data, kmeansResult.data),
      recommendations: generateRecommendations(sawResult, kmeansResult)
    };

    res.json({
      success: true,
      data: {
        saw: sawResult,
        kmeans: kmeansResult,
        comparison
      }
    });
  } catch (error) {
    next(error);
  }
});

// Helper function to calculate correlation between SAW and K-Means results
function calculateCorrelation(sawData, kmeansData) {
  const matchedStudents = sawData.filter(saw => 
    kmeansData.some(kmeans => kmeans.id === saw.id)
  );

  if (matchedStudents.length === 0) return 0;

  let agreement = 0;
  matchedStudents.forEach(sawStudent => {
    const kmeansStudent = kmeansData.find(k => k.id === sawStudent.id);
    if (kmeansStudent) {
      // Simple correlation: both methods agree on performance level
      const sawCategory = sawStudent.category;
      const kmeansCategory = kmeansStudent.clusterLabel;
      
      if ((sawCategory === 'Berprestasi' && kmeansCategory === 'Berprestasi') ||
          (sawCategory === 'Cukup' && kmeansCategory === 'Cukup') ||
          (sawCategory === 'Perlu Perhatian' && kmeansCategory === 'Perlu Perhatian')) {
        agreement++;
      }
    }
  });

  return (agreement / matchedStudents.length * 100).toFixed(2);
}

// Helper function to generate recommendations
function generateRecommendations(sawResult, kmeansResult) {
  const recommendations = [];

  // Based on SAW analysis
  if (sawResult.summary.perluPerhatian > 0) {
    recommendations.push({
      type: 'warning',
      message: `${sawResult.summary.perluPerhatian} siswa memerlukan perhatian khusus berdasarkan analisis SAW`
    });
  }

  // Based on K-Means clustering
  if (kmeansResult.summary.perluPerhatian > 0) {
    recommendations.push({
      type: 'info',
      message: `Clustering mengidentifikasi ${kmeansResult.summary.perluPerhatian} siswa dalam cluster perlu perhatian`
    });
  }

  // Performance recommendations
  if (sawResult.summary.berprestasi > sawResult.summary.perluPerhatian) {
    recommendations.push({
      type: 'success',
      message: 'Sebagian besar siswa menunjukkan performa yang baik'
    });
  } else {
    recommendations.push({
      type: 'warning',
      message: 'Diperlukan program peningkatan kualitas pembelajaran'
    });
  }

  return recommendations;
}

export default router;
