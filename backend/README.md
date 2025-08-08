# SIPERFORMA Backend

Backend API untuk sistem manajemen performa siswa SIPERFORMA yang menyediakan analisis menggunakan metode SAW (Simple Additive Weighting) dan K-Means Clustering.

## Fitur Utama

- **Manajemen Data Siswa**: CRUD operasi untuk data siswa
- **Manajemen Nilai**: Input dan pengelolaan nilai siswa
- **Manajemen Kelas**: Organisasi kelas dan tahun ajaran
- **Analisis SAW**: Evaluasi performa siswa menggunakan Simple Additive Weighting
- **Analisis K-Means**: Clustering siswa berdasarkan pola performa akademik
- **Laporan**: Ekspor data ke Excel dan PDF
- **Autentikasi**: Sistem login dengan JWT
- **Dashboard Analytics**: Statistik dan visualisasi data

## Teknologi

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Excel Export**: ExcelJS
- **PDF Export**: Puppeteer
- **Security**: Helmet, CORS, Rate Limiting

## Instalasi

### Prasyarat

- Node.js (versi 16 atau lebih baru)
- PostgreSQL Server (versi 12 atau lebih baru)
- npm atau yarn

### Langkah Instalasi

1. **Clone atau masuk ke direktori backend**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup Database PostgreSQL**
   
   **Option A: Quick Setup (Windows)**
   ```bash
   # Jalankan script setup otomatis
   quick-setup.bat
   ```
   
   **Option B: Docker (Recommended)**
   ```bash
   docker run --name siperforma-postgres \
     -e POSTGRES_PASSWORD=postgres \
     -e POSTGRES_DB=siperforma_db \
     -p 5432:5432 \
     -d postgres:15
   ```
   
   **Option C: Manual Install**
   - Download PostgreSQL dari: https://www.postgresql.org/download/
   - Install dengan default settings
   - Buat database `siperforma_db`

4. **Konfigurasi Environment**
   ```env
   NODE_ENV=development
   PORT=3001
   
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_NAME=siperforma_db
   
   # JWT Configuration
   JWT_SECRET=your_super_secret_jwt_key_here
   JWT_EXPIRES_IN=24h
   
   # CORS Configuration
   FRONTEND_URL=http://localhost:5173
   ```

5. **Test Database Connection**
   ```bash
   # Test koneksi PostgreSQL
   npm run test-db
   ```

6. **Jalankan Server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

7. **Seed Data (Opsional)**
   ```bash
   npm run seed
   ```

### Database Scripts

- `npm run test-db` - Test koneksi PostgreSQL
- `npm run setup-db` - Setup database manual (memerlukan psql)
- `quick-setup.bat` - Setup otomatis untuk Windows

### Default Login

Setelah setup berhasil:
- **Username**: `admin`
- **Password**: `admin123`
- **Email**: `admin@siperforma.com`

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/verify` - Verify token
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/change-password` - Change password

### Students
- `GET /api/students` - Get all students
- `GET /api/students/:id` - Get student by ID
- `POST /api/students` - Create new student
- `PUT /api/students/:id` - Update student
- `DELETE /api/students/:id` - Delete student
- `GET /api/students/class/:className` - Get students by class
- `GET /api/students/stats/overview` - Get student statistics

### Grades
- `GET /api/grades` - Get all grades
- `GET /api/grades/student/:studentId` - Get grades by student
- `GET /api/grades/statistics` - Get grade statistics
- `POST /api/grades` - Create new grade
- `PUT /api/grades/:id` - Update grade
- `DELETE /api/grades/:id` - Delete grade
- `GET /api/grades/subjects/list` - Get available subjects
- `GET /api/grades/trends/student/:studentId` - Get grade trends

### Classes
- `GET /api/classes` - Get all classes
- `GET /api/classes/:id` - Get class by ID
- `POST /api/classes` - Create new class
- `PUT /api/classes/:id` - Update class
- `DELETE /api/classes/:id` - Delete class
- `GET /api/classes/:id/statistics` - Get class statistics
- `GET /api/classes/academic-years/list` - Get academic years
- `GET /api/classes/academic-year/:year` - Get classes by year

### Analytics
- `GET /api/analytics/dashboard` - Dashboard statistics
- `GET /api/analytics/trends` - Performance trends
- `GET /api/analytics/subjects` - Subject comparison
- `GET /api/analytics/saw-analysis` - SAW analysis
- `GET /api/analytics/kmeans-clustering` - K-Means clustering
- `GET /api/analytics/advanced` - Combined analysis

### Reports
- `GET /api/reports/class/:classId` - Generate class report
- `GET /api/reports/student/:studentId` - Generate student report
- `POST /api/reports/export/excel` - Export to Excel
- `POST /api/reports/export/pdf` - Export to PDF

## Struktur Database

### Tables

1. **users** - Data pengguna sistem
2. **students** - Data siswa
3. **classes** - Data kelas
4. **subjects** - Data mata pelajaran
5. **grades** - Data nilai siswa
6. **attendance** - Data kehadiran (untuk pengembangan future)
7. **activity_logs** - Log aktivitas sistem

### Default Data

Sistem akan otomatis membuat:
- User admin (username: `admin`, password: `admin123`)
- Mata pelajaran default
- Kelas default untuk tahun ajaran 2024/2025

## Algoritma Analisis

### SAW (Simple Additive Weighting)

Metode pengambilan keputusan multi-kriteria yang mengevaluasi siswa berdasarkan:
- Rata-rata nilai (bobot: 40%)
- Jumlah nilai (bobot: 20%)
- Konsistensi nilai (bobot: 25%)
- Tingkat kelulusan (bobot: 15%)

### K-Means Clustering

Algoritma clustering untuk mengelompokkan siswa berdasarkan:
- Rata-rata nilai
- Konsistensi performa
- Tingkat kelulusan
- Rentang nilai
- Standar deviasi

## Security Features

- JWT Authentication
- Password hashing dengan bcrypt
- Rate limiting
- CORS protection
- Helmet security headers
- Input validation dengan Joi
- SQL injection prevention

## Development

### Scripts

```bash
# Start development server with auto-reload
npm run dev

# Start production server
npm start

# Run tests
npm test

# Seed database with sample data
npm run seed
```

### Code Structure

```
src/
├── config/         # Database configuration
├── middleware/     # Express middleware
├── routes/         # API routes
├── utils/          # Utility functions
└── server.js       # Main server file
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | development |
| `PORT` | Server port | 3001 |
| `DB_HOST` | Database host | localhost |
| `DB_PORT` | Database port | 3306 |
| `DB_USER` | Database user | root |
| `DB_PASSWORD` | Database password | |
| `DB_NAME` | Database name | siperforma_db |
| `JWT_SECRET` | JWT secret key | |
| `JWT_EXPIRES_IN` | JWT expiration time | 24h |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:5173 |

## Troubleshooting

### Database Connection Issues
1. Pastikan MySQL server berjalan
2. Periksa konfigurasi database di `.env`
3. Pastikan database `siperforma_db` sudah dibuat

### JWT Errors
1. Pastikan `JWT_SECRET` sudah diset di `.env`
2. Cek apakah token masih valid (belum expired)

### CORS Issues
1. Pastikan `FRONTEND_URL` sesuai dengan URL frontend
2. Cek apakah frontend mengirim request ke port yang benar

## Contributing

1. Fork repository
2. Buat branch feature (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push ke branch (`git push origin feature/amazing-feature`)
5. Buat Pull Request

## License

MIT License - lihat file LICENSE untuk detail.

## Support

Untuk bantuan atau pertanyaan, silakan buat issue di repository GitHub atau hubungi tim development.
