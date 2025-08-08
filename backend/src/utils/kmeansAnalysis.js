/**
 * K-Means Clustering Analysis
 * 
 * This module performs K-Means clustering for student performance analysis
 * to group students based on their academic performance patterns.
 */

export function performKMeansAnalysis(studentsData, k = 3) {
  if (!studentsData || studentsData.length === 0) {
    return {
      data: [],
      clusterStats: [],
      iterations: 0,
      summary: {
        berprestasi: 0,
        cukup: 0,
        perluPerhatian: 0
      }
    };
  }

  // Filter out students with no grades
  const validStudents = studentsData.filter(s => s.jumlah_nilai > 0);

  if (validStudents.length < k) {
    // Not enough data points for clustering
    return {
      data: validStudents.map(s => ({
        ...s,
        cluster: 0,
        clusterLabel: 'Cukup'
      })),
      clusterStats: [],
      iterations: 0,
      summary: {
        berprestasi: 0,
        cukup: validStudents.length,
        perluPerhatian: 0
      }
    };
  }

  // Prepare features for clustering
  const features = validStudents.map(student => {
    const rataRataNilai = student.rata_rata_nilai || 0;
    const jumlahNilai = student.jumlah_nilai || 0;
    const nilaiBagus = student.nilai_bagus || 0;
    const nilaiKurang = student.nilai_kurang || 0;
    const nilaiMinimum = student.nilai_minimum || 0;
    const nilaiMaksimum = student.nilai_maksimum || 100;
    const standarDeviasi = student.standar_deviasi || 0;

    // Calculate additional metrics
    const konsistensiNilai = jumlahNilai > 0 ? (nilaiBagus / jumlahNilai) * 100 : 0;
    const tingkatKelulusan = jumlahNilai > 0 ? ((jumlahNilai - nilaiKurang) / jumlahNilai) * 100 : 0;
    const rentangNilai = nilaiMaksimum - nilaiMinimum;

    return [
      rataRataNilai,           // 0: Average grade
      konsistensiNilai,        // 1: Consistency (% of good grades)
      tingkatKelulusan,        // 2: Pass rate
      rentangNilai,            // 3: Grade range
      standarDeviasi || 0      // 4: Standard deviation
    ];
  });

  // Normalize features
  const normalizedFeatures = normalizeFeatures(features);

  // Perform K-Means clustering
  const { clusters, centroids, iterations } = kMeansClustering(normalizedFeatures, k);

  // Analyze clusters and assign labels
  const clusterStats = analyzeClusterStats(clusters, centroids, validStudents);

  // Assign cluster labels based on performance
  const sortedClusters = clusterStats
    .map((stat, index) => ({ ...stat, originalIndex: index }))
    .sort((a, b) => b.avgPerformance - a.avgPerformance);

  const clusterLabels = new Map();
  sortedClusters.forEach((cluster, index) => {
    if (index === 0) {
      clusterLabels.set(cluster.originalIndex, 'Berprestasi');
    } else if (index === sortedClusters.length - 1 && sortedClusters.length > 1) {
      clusterLabels.set(cluster.originalIndex, 'Perlu Perhatian');
    } else {
      clusterLabels.set(cluster.originalIndex, 'Cukup');
    }
  });

  // Create result data
  const resultData = validStudents.map((student, index) => ({
    id: student.id,
    nis: student.nis,
    nama: student.nama,
    kelas: student.kelas,
    nilaiRataRata: student.rata_rata_nilai || 0,
    jumlahNilai: student.jumlah_nilai || 0,
    cluster: clusters[index],
    clusterLabel: clusterLabels.get(clusters[index]) || 'Cukup',
    kehadiran: 85, // Mock attendance data - you can replace with real data
    features: {
      rataRataNilai: features[index][0],
      konsistensiNilai: features[index][1],
      tingkatKelulusan: features[index][2],
      rentangNilai: features[index][3],
      standarDeviasi: features[index][4]
    }
  }));

  // Update cluster stats with labels
  const labeledClusterStats = clusterStats.map((stat, index) => ({
    ...stat,
    label: clusterLabels.get(index) || 'Cukup'
  }));

  // Calculate summary
  const summary = resultData.reduce((acc, student) => {
    const key = student.clusterLabel.toLowerCase().replace(' ', '');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {
    berprestasi: 0,
    cukup: 0,
    perluPerhatian: 0
  });

  return {
    data: resultData,
    clusterStats: labeledClusterStats,
    iterations,
    summary
  };
}

function normalizeFeatures(features) {
  if (features.length === 0) return [];

  const numFeatures = features[0].length;
  const mins = new Array(numFeatures).fill(Infinity);
  const maxs = new Array(numFeatures).fill(-Infinity);

  // Find min and max for each feature
  features.forEach(feature => {
    feature.forEach((value, index) => {
      mins[index] = Math.min(mins[index], value);
      maxs[index] = Math.max(maxs[index], value);
    });
  });

  // Normalize features to 0-1 range
  return features.map(feature => 
    feature.map((value, index) => {
      const range = maxs[index] - mins[index];
      return range === 0 ? 0 : (value - mins[index]) / range;
    })
  );
}

function kMeansClustering(data, k, maxIterations = 100) {
  if (data.length === 0) {
    return { clusters: [], centroids: [], iterations: 0 };
  }

  const numFeatures = data[0].length;
  
  // Initialize centroids randomly
  let centroids = [];
  for (let i = 0; i < k; i++) {
    centroids.push(
      Array.from({ length: numFeatures }, () => Math.random())
    );
  }

  let clusters = new Array(data.length);
  let iterations = 0;
  let hasChanged = true;

  while (hasChanged && iterations < maxIterations) {
    hasChanged = false;

    // Assign points to nearest centroids
    for (let i = 0; i < data.length; i++) {
      let minDistance = Infinity;
      let nearestCentroid = 0;

      for (let j = 0; j < k; j++) {
        const distance = euclideanDistance(data[i], centroids[j]);
        if (distance < minDistance) {
          minDistance = distance;
          nearestCentroid = j;
        }
      }

      if (clusters[i] !== nearestCentroid) {
        hasChanged = true;
        clusters[i] = nearestCentroid;
      }
    }

    // Update centroids
    const newCentroids = [];
    for (let j = 0; j < k; j++) {
      const clusterPoints = data.filter((_, index) => clusters[index] === j);
      
      if (clusterPoints.length === 0) {
        // Keep the old centroid if no points assigned
        newCentroids.push([...centroids[j]]);
      } else {
        const newCentroid = new Array(numFeatures).fill(0);
        clusterPoints.forEach(point => {
          point.forEach((value, index) => {
            newCentroid[index] += value;
          });
        });
        newCentroid.forEach((sum, index) => {
          newCentroid[index] = sum / clusterPoints.length;
        });
        newCentroids.push(newCentroid);
      }
    }

    centroids = newCentroids;
    iterations++;
  }

  return { clusters, centroids, iterations };
}

function euclideanDistance(point1, point2) {
  return Math.sqrt(
    point1.reduce((sum, value, index) => {
      const diff = value - point2[index];
      return sum + diff * diff;
    }, 0)
  );
}

function analyzeClusterStats(clusters, centroids, studentsData) {
  const stats = [];
  const k = centroids.length;

  for (let i = 0; i < k; i++) {
    const clusterStudents = studentsData.filter((_, index) => clusters[index] === i);
    
    if (clusterStudents.length === 0) {
      stats.push({
        clusterId: i,
        count: 0,
        avgPerformance: 0,
        avgGrade: 0,
        minGrade: 0,
        maxGrade: 0,
        stdDev: 0
      });
      continue;
    }

    const grades = clusterStudents.map(s => s.rata_rata_nilai || 0);
    const avgGrade = grades.reduce((sum, grade) => sum + grade, 0) / grades.length;
    const minGrade = Math.min(...grades);
    const maxGrade = Math.max(...grades);
    
    // Calculate standard deviation
    const variance = grades.reduce((sum, grade) => {
      const diff = grade - avgGrade;
      return sum + diff * diff;
    }, 0) / grades.length;
    const stdDev = Math.sqrt(variance);

    // Calculate overall performance score (normalized average)
    const avgPerformance = avgGrade / 100; // Normalize to 0-1

    stats.push({
      clusterId: i,
      count: clusterStudents.length,
      avgPerformance: parseFloat(avgPerformance.toFixed(3)),
      avgGrade: parseFloat(avgGrade.toFixed(2)),
      minGrade: parseFloat(minGrade.toFixed(2)),
      maxGrade: parseFloat(maxGrade.toFixed(2)),
      stdDev: parseFloat(stdDev.toFixed(2))
    });
  }

  return stats;
}
