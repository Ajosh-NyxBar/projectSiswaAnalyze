# SIPERFORMA Full Stack Integration

Integrasi antara backend dan frontend telah berhasil diselesaikan!

## 🚀 Cara Menjalankan Aplikasi

### Windows (Menggunakan Batch File)
```bash
# Jalankan script startup otomatis
./start-all.bat
```

### Linux/Mac (Menggunakan Shell Script)
```bash
# Berikan permission untuk execute
chmod +x start-all.sh

# Jalankan script
./start-all.sh
```

### Manual (Terminal Terpisah)

#### Terminal 1 - Backend
```bash
cd backend
npm install  # jika belum install dependencies
npm run dev  # Menjalankan backend di http://localhost:3001
```

#### Terminal 2 - Frontend
```bash
cd frontend
npm install  # jika belum install dependencies
npm run dev  # Menjalankan frontend di http://localhost:5173
```

## 📊 Fitur yang Sudah Terintegrasi

### ✅ Authentication
- Form login menggunakan **username** (bukan email)
- JWT token authentication
- Automatic redirect pada token expired
- Demo credentials tersedia

### ✅ Data Management
- **TabelSiswa**: Menampilkan data siswa real dari database
- **DataEntry**: Input siswa dan nilai terintegrasi dengan API
- **Filtering & Search**: Fitur pencarian dan filter data
- **Export**: Export data ke CSV

### ✅ Analytics & Visualization
- **ChartNilai**: Grafik nilai real dari database
- **Dashboard**: Statistik dan overview data real
- **SAWAnalysis**: Decision support system dengan data real
- **KMeansAnalysis**: Clustering analysis dengan data real

### ✅ Error Handling
- Loading states untuk semua komponen
- Error handling yang comprehensive
- Fallback mechanisms untuk komponen analytics

## 🔧 API Endpoints yang Tersedia

### Authentication
- `POST /api/auth/login` - Login dengan username/password
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/verify` - Verify JWT token

### Students
- `GET /api/students` - Get semua siswa (dengan filter)
- `GET /api/students/:id` - Get siswa berdasarkan ID
- `POST /api/students` - Tambah siswa baru
- `PUT /api/students/:id` - Update siswa
- `DELETE /api/students/:id` - Hapus siswa

### Grades/Nilai
- `GET /api/grades` - Get semua nilai (dengan filter)
- `GET /api/grades/student/:studentId` - Get nilai berdasarkan siswa
- `GET /api/grades/statistics` - Get statistik nilai
- `POST /api/grades` - Tambah nilai baru
- `PUT /api/grades/:id` - Update nilai
- `DELETE /api/grades/:id` - Hapus nilai

### Analytics
- `GET /api/analytics/dashboard` - Dashboard statistics
- `GET /api/analytics/trends` - Performance trends
- `GET /api/analytics/subjects` - Subject comparison
- `GET /api/analytics/saw-analysis` - SAW analysis
- `GET /api/analytics/kmeans-clustering` - K-Means clustering
- `GET /api/analytics/advanced` - Advanced analytics

### Reports
- `GET /api/reports/class/:classId` - Class report
- `GET /api/reports/student/:studentId` - Student report
- `POST /api/reports/export/excel` - Export to Excel
- `POST /api/reports/export/pdf` - Export to PDF

## 🗄️ Database Schema

Database menggunakan PostgreSQL dengan tabel:
- `users` - Data pengguna/admin
- `students` - Data siswa
- `grades` - Data nilai siswa
- `classes` - Data kelas (opsional)

## 🔐 Demo Credentials

```
Username: admin
Password: admin123

atau

Username: teacher1
Password: teacher123
```

## 🛠️ Environment Variables

Pastikan file `.env` di backend sudah dikonfigurasi:

```env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_NAME=siperforma
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret
NODE_ENV=development
```

## 📱 URL Akses

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001
- **API Documentation**: http://localhost:3001/api (jika tersedia)

## 🎯 Fitur Unggulan

1. **Real-time Data**: Semua data langsung dari database PostgreSQL
2. **Responsive Design**: UI yang mobile-friendly dengan Tailwind CSS
3. **Interactive Charts**: Menggunakan Recharts untuk visualisasi data
4. **Decision Support**: SAW analysis dan K-Means clustering
5. **Export Capabilities**: Export data ke CSV dan Excel
6. **Modern UI/UX**: Glassmorphism design dengan animasi smooth

## 🔄 Workflow Development

1. Backend menyediakan REST API
2. Frontend mengkonsumsi API menggunakan Axios
3. Error handling dan loading states di setiap komponen
4. Real-time updates pada perubahan data
5. Consistent state management

Integrasi berhasil! Aplikasi siap untuk development dan testing. 🎉
