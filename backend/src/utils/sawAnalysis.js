/**
 * Simple Additive Weighting (SAW) Analysis
 * 
 * This module performs SAW analysis for student performance evaluation
 * based on multiple criteria including grades, consistency, and other metrics.
 */

export function performSAWAnalysis(studentsData) {
  if (!studentsData || studentsData.length === 0) {
    return {
      data: [],
      criteria: [],
      summary: {
        berprestasi: 0,
        cukup: 0,
        perluPerhatian: 0
      }
    };
  }

  // Define criteria and weights
  const criteria = [
    {
      name: 'rata_rata_nilai',
      label: 'Rata-rata Nilai',
      weight: 0.4,
      type: 'benefit' // higher is better
    },
    {
      name: 'jumlah_nilai',
      label: 'Jumlah Nilai',
      weight: 0.2,
      type: 'benefit'
    },
    {
      name: 'konsistensi_nilai',
      label: 'Konsistensi Nilai',
      weight: 0.25,
      type: 'benefit'
    },
    {
      name: 'tingkat_kelulusan',
      label: 'Tingkat Kelulusan',
      weight: 0.15,
      type: 'benefit'
    }
  ];

  // Prepare data with calculated metrics
  const preparedData = studentsData.map(student => {
    const rataRataNilai = student.rata_rata_nilai || 0;
    const jumlahNilai = student.jumlah_nilai || 0;
    const nilaiBagus = student.nilai_bagus || 0;
    const nilaiKurang = student.nilai_kurang || 0;
    
    // Calculate consistency score (ratio of good grades)
    const konsistensiNilai = jumlahNilai > 0 ? (nilaiBagus / jumlahNilai) * 100 : 0;
    
    // Calculate passing rate (inverse of failing grades ratio)
    const tingkatKelulusan = jumlahNilai > 0 ? ((jumlahNilai - nilaiKurang) / jumlahNilai) * 100 : 0;

    return {
      ...student,
      metrics: {
        rata_rata_nilai: rataRataNilai,
        jumlah_nilai: jumlahNilai,
        konsistensi_nilai: konsistensiNilai,
        tingkat_kelulusan: tingkatKelulusan
      }
    };
  });

  // Filter out students with no grades for meaningful analysis
  const validStudents = preparedData.filter(s => s.jumlah_nilai > 0);

  if (validStudents.length === 0) {
    return {
      data: [],
      criteria,
      summary: {
        berprestasi: 0,
        cukup: 0,
        perluPerhatian: 0
      }
    };
  }

  // Find min and max values for normalization
  const minMax = criteria.reduce((acc, criterion) => {
    const values = validStudents.map(s => s.metrics[criterion.name]);
    acc[criterion.name] = {
      min: Math.min(...values),
      max: Math.max(...values)
    };
    return acc;
  }, {});

  // Normalize the data
  const normalizedData = validStudents.map(student => {
    const normalizedMetrics = {};
    
    criteria.forEach(criterion => {
      const value = student.metrics[criterion.name];
      const { min, max } = minMax[criterion.name];
      
      // Normalize to 0-1 scale
      if (max === min) {
        normalizedMetrics[criterion.name] = 1; // All values are same
      } else if (criterion.type === 'benefit') {
        // Higher values are better
        normalizedMetrics[criterion.name] = (value - min) / (max - min);
      } else {
        // Lower values are better (cost criteria)
        normalizedMetrics[criterion.name] = (max - value) / (max - min);
      }
    });

    return {
      ...student,
      normalizedMetrics
    };
  });

  // Calculate SAW scores
  const scoredData = normalizedData.map(student => {
    let sawScore = 0;
    
    criteria.forEach(criterion => {
      sawScore += student.normalizedMetrics[criterion.name] * criterion.weight;
    });

    // Determine category based on score
    let category;
    if (sawScore >= 0.75) {
      category = 'Berprestasi';
    } else if (sawScore >= 0.5) {
      category = 'Cukup';
    } else {
      category = 'Perlu Perhatian';
    }

    return {
      id: student.id,
      nis: student.nis,
      nama: student.nama,
      kelas: student.kelas,
      metrics: student.metrics,
      normalizedMetrics: student.normalizedMetrics,
      sawScore: parseFloat(sawScore.toFixed(4)),
      category,
      rank: 0 // Will be set after sorting
    };
  });

  // Sort by SAW score (descending) and assign ranks
  scoredData.sort((a, b) => b.sawScore - a.sawScore);
  scoredData.forEach((student, index) => {
    student.rank = index + 1;
  });

  // Calculate summary
  const summary = scoredData.reduce((acc, student) => {
    acc[student.category.toLowerCase().replace(' ', '')] = 
      (acc[student.category.toLowerCase().replace(' ', '')] || 0) + 1;
    return acc;
  }, {
    berprestasi: 0,
    cukup: 0,
    perluPerhatian: 0
  });

  return {
    data: scoredData,
    criteria: criteria.map(c => ({
      ...c,
      minValue: minMax[c.name]?.min || 0,
      maxValue: minMax[c.name]?.max || 0
    })),
    summary
  };
}

export function calculateSAWScore(student, criteria, minMaxValues) {
  let score = 0;
  
  criteria.forEach(criterion => {
    const value = student[criterion.name] || 0;
    const { min, max } = minMaxValues[criterion.name];
    
    let normalizedValue;
    if (max === min) {
      normalizedValue = 1;
    } else if (criterion.type === 'benefit') {
      normalizedValue = (value - min) / (max - min);
    } else {
      normalizedValue = (max - value) / (max - min);
    }
    
    score += normalizedValue * criterion.weight;
  });
  
  return score;
}

export function categorizeSAWScore(score) {
  if (score >= 0.75) return 'Berprestasi';
  if (score >= 0.5) return 'Cukup';
  return 'Perlu Perhatian';
}
