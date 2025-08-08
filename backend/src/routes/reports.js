import express from 'express';
import { query } from '../utils/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import ExcelJS from 'exceljs';
import puppeteer from 'puppeteer';

const router = express.Router();

// Generate class report
router.get('/class/:classId', authenticateToken, async (req, res, next) => {
  try {
    const { classId } = req.params;
    const { semester, tahunAjaran, mataPelajaran } = req.query;

    // Get class information
    const [classes] = await query(
      'SELECT * FROM classes WHERE id = ?',
      [classId]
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

    // Build query for students and grades
    let query = `
      SELECT 
        s.id,
        s.nis,
        s.nama,
        s.kelas,
        AVG(g.nilai_angka) as rata_rata,
        COUNT(g.id) as total_nilai
      FROM students s
      LEFT JOIN grades g ON s.id = g.siswa_id
      WHERE s.kelas = ? AND s.is_active = true
    `;

    const queryParams = [className];

    if (semester) {
      query += ' AND (g.semester = ? OR g.semester IS NULL)';
      queryParams.push(semester);
    }

    if (tahunAjaran) {
      query += ' AND (g.tahun_ajaran = ? OR g.tahun_ajaran IS NULL)';
      queryParams.push(tahunAjaran);
    }

    if (mataPelajaran) {
      query += ' AND (g.mata_pelajaran = ? OR g.mata_pelajaran IS NULL)';
      queryParams.push(mataPelajaran);
    }

    query += ' GROUP BY s.id, s.nis, s.nama, s.kelas ORDER BY s.nama';

    const [studentsData] = await query(query, queryParams);

    // Get detailed grades for each student
    const studentsWithDetailedGrades = await Promise.all(
      studentsData.map(async (student) => {
        let gradeQuery = `
          SELECT 
            mata_pelajaran,
            semester,
            tahun_ajaran,
            nilai_angka,
            nilai_huruf,
            jenis_nilai
          FROM grades 
          WHERE siswa_id = ?
        `;

        const gradeParams = [student.id];

        if (semester) {
          gradeQuery += ' AND semester = ?';
          gradeParams.push(semester);
        }

        if (tahunAjaran) {
          gradeQuery += ' AND tahun_ajaran = ?';
          gradeParams.push(tahunAjaran);
        }

        if (mataPelajaran) {
          gradeQuery += ' AND mata_pelajaran = ?';
          gradeParams.push(mataPelajaran);
        }

        gradeQuery += ' ORDER BY mata_pelajaran, jenis_nilai';

        const [grades] = await query(gradeQuery, gradeParams);

        return {
          ...student,
          grades
        };
      })
    );

    // Calculate class statistics
    const totalStudents = studentsData.length;
    const studentsWithGrades = studentsData.filter(s => s.total_nilai > 0);
    const classAverage = studentsWithGrades.length > 0 
      ? studentsWithGrades.reduce((sum, s) => sum + (s.rata_rata || 0), 0) / studentsWithGrades.length
      : 0;

    const report = {
      class: classes[0],
      filters: {
        semester,
        tahunAjaran,
        mataPelajaran
      },
      statistics: {
        totalStudents,
        studentsWithGrades: studentsWithGrades.length,
        classAverage: parseFloat(classAverage.toFixed(2))
      },
      students: studentsWithDetailedGrades,
      generatedAt: new Date().toISOString()
    };

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    next(error);
  }
});

// Generate student report
router.get('/student/:studentId', authenticateToken, async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { semester, tahunAjaran } = req.query;

    // Get student information
    const [students] = await query(
      'SELECT * FROM students WHERE id = ? AND is_active = true',
      [studentId]
    );

    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Student not found'
        }
      });
    }

    const student = students[0];

    // Get student grades
    let gradeQuery = `
      SELECT 
        mata_pelajaran,
        semester,
        tahun_ajaran,
        nilai_angka,
        nilai_huruf,
        jenis_nilai,
        keterangan,
        created_at
      FROM grades 
      WHERE siswa_id = ?
    `;

    const gradeParams = [studentId];

    if (semester) {
      gradeQuery += ' AND semester = ?';
      gradeParams.push(semester);
    }

    if (tahunAjaran) {
      gradeQuery += ' AND tahun_ajaran = ?';
      gradeParams.push(tahunAjaran);
    }

    gradeQuery += ' ORDER BY tahun_ajaran DESC, semester DESC, mata_pelajaran ASC';

    const [grades] = await query(gradeQuery, gradeParams);

    // Calculate statistics
    const totalGrades = grades.length;
    const averageGrade = totalGrades > 0 
      ? grades.reduce((sum, g) => sum + g.nilai_angka, 0) / totalGrades
      : 0;

    const gradeDistribution = grades.reduce((acc, grade) => {
      acc[grade.nilai_huruf] = (acc[grade.nilai_huruf] || 0) + 1;
      return acc;
    }, {});

    // Subject performance
    const subjectPerformance = grades.reduce((acc, grade) => {
      if (!acc[grade.mata_pelajaran]) {
        acc[grade.mata_pelajaran] = {
          mata_pelajaran: grade.mata_pelajaran,
          total_nilai: 0,
          rata_rata: 0,
          nilai_list: []
        };
      }
      acc[grade.mata_pelajaran].total_nilai++;
      acc[grade.mata_pelajaran].nilai_list.push(grade.nilai_angka);
      acc[grade.mata_pelajaran].rata_rata = 
        acc[grade.mata_pelajaran].nilai_list.reduce((sum, n) => sum + n, 0) / 
        acc[grade.mata_pelajaran].nilai_list.length;
      return acc;
    }, {});

    const report = {
      student,
      filters: {
        semester,
        tahunAjaran
      },
      statistics: {
        totalGrades,
        averageGrade: parseFloat(averageGrade.toFixed(2)),
        gradeDistribution,
        subjectPerformance: Object.values(subjectPerformance)
      },
      grades,
      generatedAt: new Date().toISOString()
    };

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    next(error);
  }
});

// Export to Excel
router.post('/export/excel', authenticateToken, async (req, res, next) => {
  try {
    const { data, type = 'grades', filename } = req.body;

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Data Export');

    if (type === 'grades') {
      // Headers for grades export
      worksheet.columns = [
        { header: 'NIS', key: 'nis', width: 15 },
        { header: 'Nama Siswa', key: 'nama_siswa', width: 25 },
        { header: 'Kelas', key: 'kelas', width: 15 },
        { header: 'Mata Pelajaran', key: 'mata_pelajaran', width: 20 },
        { header: 'Semester', key: 'semester', width: 10 },
        { header: 'Tahun Ajaran', key: 'tahun_ajaran', width: 15 },
        { header: 'Nilai Angka', key: 'nilai_angka', width: 12 },
        { header: 'Nilai Huruf', key: 'nilai_huruf', width: 12 },
        { header: 'Jenis Nilai', key: 'jenis_nilai', width: 15 }
      ];

      // Add data rows
      data.forEach(row => {
        worksheet.addRow(row);
      });

    } else if (type === 'students') {
      // Headers for students export
      worksheet.columns = [
        { header: 'NIS', key: 'nis', width: 15 },
        { header: 'Nama', key: 'nama', width: 25 },
        { header: 'Kelas', key: 'kelas', width: 15 },
        { header: 'Tahun Ajaran', key: 'tahun_ajaran', width: 15 },
        { header: 'Rata-rata Nilai', key: 'rata_rata_nilai', width: 15 },
        { header: 'Total Nilai', key: 'total_nilai', width: 12 }
      ];

      // Add data rows
      data.forEach(row => {
        worksheet.addRow(row);
      });
    }

    // Style the header row
    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };
    });

    // Set response headers
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename || 'export.xlsx'}"`
    );

    // Write to response
    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    next(error);
  }
});

// Export to PDF
router.post('/export/pdf', authenticateToken, async (req, res, next) => {
  try {
    const { data, type = 'grades', title = 'Data Export' } = req.body;

    // Create HTML content
    let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
          .subtitle { font-size: 14px; color: #666; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
          th { background-color: #f2f2f2; font-weight: bold; }
          .footer { margin-top: 30px; text-align: right; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">${title}</div>
          <div class="subtitle">Generated on ${new Date().toLocaleDateString('id-ID')}</div>
        </div>
    `;

    if (type === 'grades') {
      htmlContent += `
        <table>
          <thead>
            <tr>
              <th>NIS</th>
              <th>Nama Siswa</th>
              <th>Kelas</th>
              <th>Mata Pelajaran</th>
              <th>Semester</th>
              <th>Tahun Ajaran</th>
              <th>Nilai</th>
              <th>Grade</th>
            </tr>
          </thead>
          <tbody>
      `;

      data.forEach(row => {
        htmlContent += `
          <tr>
            <td>${row.nis || ''}</td>
            <td>${row.nama_siswa || ''}</td>
            <td>${row.kelas || ''}</td>
            <td>${row.mata_pelajaran || ''}</td>
            <td>${row.semester || ''}</td>
            <td>${row.tahun_ajaran || ''}</td>
            <td>${row.nilai_angka || ''}</td>
            <td>${row.nilai_huruf || ''}</td>
          </tr>
        `;
      });

    } else if (type === 'students') {
      htmlContent += `
        <table>
          <thead>
            <tr>
              <th>NIS</th>
              <th>Nama</th>
              <th>Kelas</th>
              <th>Tahun Ajaran</th>
              <th>Rata-rata</th>
              <th>Total Nilai</th>
            </tr>
          </thead>
          <tbody>
      `;

      data.forEach(row => {
        htmlContent += `
          <tr>
            <td>${row.nis || ''}</td>
            <td>${row.nama || ''}</td>
            <td>${row.kelas || ''}</td>
            <td>${row.tahun_ajaran || ''}</td>
            <td>${parseFloat(row.rata_rata_nilai || 0).toFixed(2)}</td>
            <td>${row.total_nilai || 0}</td>
          </tr>
        `;
      });
    }

    htmlContent += `
          </tbody>
        </table>
        <div class="footer">
          Generated by SIPERFORMA System
        </div>
      </body>
      </html>
    `;

    // Launch puppeteer
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setContent(htmlContent);

    // Generate PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      }
    });

    await browser.close();

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="export.pdf"');

    res.send(pdfBuffer);

  } catch (error) {
    next(error);
  }
});

// Generate comprehensive report
router.get('/comprehensive/:type/:id', authenticateToken, async (req, res, next) => {
  try {
    const { type, id } = req.params; // type: 'class' or 'student'
    const { format = 'json' } = req.query;

    let reportData;

    if (type === 'class') {
      // Generate class comprehensive report
      const classReport = await generateClassReport(id);
      reportData = classReport;
    } else if (type === 'student') {
      // Generate student comprehensive report
      const studentReport = await generateStudentReport(id);
      reportData = studentReport;
    } else {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Invalid report type. Use "class" or "student"'
        }
      });
    }

    if (format === 'excel') {
      // Return Excel file
      return generateExcelReport(res, reportData, type);
    } else if (format === 'pdf') {
      // Return PDF file
      return generatePDFReport(res, reportData, type);
    }

    res.json({
      success: true,
      data: reportData
    });

  } catch (error) {
    next(error);
  }
});

// Helper functions
async function generateClassReport(classId) {
  // Implementation for comprehensive class report
  // This would include analytics, charts data, recommendations, etc.
  // You can expand this based on your specific requirements
  
  const [classInfo] = await query(
    'SELECT * FROM classes WHERE id = ?',
    [classId]
  );

  if (classInfo.length === 0) {
    throw new Error('Class not found');
  }

  return {
    class: classInfo[0],
    generated_at: new Date().toISOString(),
    // Add more comprehensive data here
  };
}

async function generateStudentReport(studentId) {
  // Implementation for comprehensive student report
  const [studentInfo] = await query(
    'SELECT * FROM students WHERE id = ? AND is_active = true',
    [studentId]
  );

  if (studentInfo.length === 0) {
    throw new Error('Student not found');
  }

  return {
    student: studentInfo[0],
    generated_at: new Date().toISOString(),
    // Add more comprehensive data here
  };
}

export default router;
