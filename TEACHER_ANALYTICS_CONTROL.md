# Teacher Analytics Access Control

## 📋 Overview

Fitur Advanced Analytics (SAW dan K-Means) sekarang telah dikonfigurasi dengan role-based access control yang membatasi guru hanya dapat melihat analytics untuk kelas yang mereka ampu.

## 🔐 Access Control Rules

### Untuk Guru (Teacher Role)
- **SAW Analysis**: Hanya menampilkan analisis untuk siswa di kelas yang ditugaskan (`assigned_class`)
- **K-Means Clustering**: Hanya menampilkan clustering untuk siswa di kelas yang ditugaskan
- **Advanced Analytics**: Kombinasi SAW dan K-Means dibatasi untuk kelas yang diampu
- **Indikator Visual**: Menampilkan badge kelas di header komponen analytics

### Untuk Admin
- **Full Access**: Dapat melihat analytics untuk semua kelas
- **Filter Options**: Dapat memfilter berdasarkan kelas tertentu jika diinginkan
- **Complete View**: Akses penuh ke semua data siswa

## 🛠️ Implementation Details

### Backend Implementation

#### 1. Analytics Routes (`/api/analytics/`)
```javascript
// Role-based access control
const isTeacher = req.user.role === 'teacher';
const teacherClass = req.user.assigned_class;

// Filter query berdasarkan role
if (isTeacher && teacherClass) {
  sqlQuery += ' AND s.kelas = ?';
  queryParams.push(teacherClass);
} else if (!isTeacher && kelas) {
  // Admin can filter by any class
  sqlQuery += ' AND s.kelas = ?';
  queryParams.push(kelas);
}
```

#### 2. Endpoints yang Terpengaruh
- `GET /api/analytics/saw-analysis`
- `GET /api/analytics/kmeans-clustering` 
- `GET /api/analytics/advanced`
- `GET /api/students` (sudah memiliki filter kelas)

### Frontend Implementation

#### 1. Component Updates
- **SAWAnalysis.jsx**: Menampilkan badge kelas untuk guru
- **KMeansAnalysis.jsx**: Menampilkan badge kelas untuk guru
- **Analytics.jsx**: Banner informasi untuk guru tentang scope analisis

#### 2. Visual Indicators
```jsx
{isTeacher && teacherClass && (
  <div className="mt-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-lg inline-block text-sm font-medium">
    📚 Kelas: {teacherClass}
  </div>
)}
```

#### 3. Overview Banner
```jsx
{user?.role === 'teacher' && user?.assigned_class && (
  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
    <h4 className="font-semibold text-blue-900">Analisis untuk Kelas {user.assigned_class}</h4>
    <p className="text-sm text-blue-700">
      Semua analisis SAW dan K-Means dibatasi untuk siswa di kelas yang Anda ampu
    </p>
  </div>
)}
```

## 🧪 Testing

### Test File: `test-teacher-analytics.html`

File test khusus untuk memverifikasi:
1. **Teacher Login**: Login sebagai guru dan cek assigned class
2. **SAW Analysis**: Verifikasi hanya siswa dari kelas guru yang muncul
3. **K-Means Analysis**: Verifikasi clustering hanya untuk kelas guru
4. **Advanced Analytics**: Verifikasi kombinasi analytics terbatas
5. **Admin Comparison**: Verifikasi admin dapat melihat semua kelas

### How to Run Test
```bash
# Buka file test di browser
start test-teacher-analytics.html
```

## 📊 Expected Behavior

### Guru Login Sebagai "teacher1" (Kelas X-A)
- ✅ SAW Analysis: Hanya siswa dari kelas X-A
- ✅ K-Means Clustering: Hanya siswa dari kelas X-A  
- ✅ Advanced Analytics: Kombinasi terbatas untuk X-A
- ✅ Visual Indicator: Badge "📚 Kelas: X-A"

### Admin Login
- ✅ SAW Analysis: Semua siswa dari semua kelas
- ✅ K-Means Clustering: Semua siswa dari semua kelas
- ✅ Advanced Analytics: Data lengkap
- ✅ Filter Option: Dapat memfilter per kelas

## 🔍 Verification Points

1. **Database Level**: Query SQL memiliki filter `s.kelas = ?` untuk guru
2. **API Level**: Response hanya berisi data kelas yang ditugaskan
3. **UI Level**: Visual indicator menunjukkan kelas yang dianalisis
4. **Consistency**: Semua analytics endpoints menggunakan filter yang sama

## 📚 Database Requirements

Pastikan table `users` memiliki field `assigned_class` yang berisi kelas yang ditugaskan untuk guru:

```sql
-- Example user data
INSERT INTO users (username, password, role, assigned_class) VALUES
('teacher1', 'hashed_password', 'teacher', 'X-A'),
('teacher2', 'hashed_password', 'teacher', 'X-B'),
('admin', 'hashed_password', 'admin', NULL);
```

## 🚀 Next Steps

1. **Test Integration**: Jalankan test file untuk memverifikasi implementasi
2. **User Training**: Dokumentasikan perubahan untuk pengguna
3. **Monitoring**: Monitor log untuk memastikan filter bekerja dengan benar
4. **Enhancement**: Pertimbangkan fitur multi-class assignment untuk guru di masa depan

## 🎯 Benefits

- **Data Security**: Guru hanya dapat mengakses data siswa mereka
- **Privacy Protection**: Siswa dari kelas lain tidak terlihat oleh guru lain
- **Clear Context**: Visual indicator menunjukkan scope analisis
- **Consistent Experience**: Semua analytics menggunakan filter yang sama
- **Administrative Control**: Admin tetap memiliki akses penuh untuk oversight
