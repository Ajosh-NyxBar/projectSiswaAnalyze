# 🔄 Migrasi Database ke PostgreSQL

## ✅ Status Migrasi
**SIPERFORMA sudah menggunakan PostgreSQL!** 

Aplikasi Anda sudah dikonfigurasi dengan:
- ✅ Driver PostgreSQL (`pg`)
- ✅ Connection pooling
- ✅ Auto-create tables & schema
- ✅ ENUM types untuk validasi data
- ✅ Indexes untuk performa
- ✅ Triggers untuk timestamps
- ✅ Default data (admin user, subjects, classes)

## 🚀 Langkah-langkah Setup

### 1. Install PostgreSQL

**Option A: Windows Installer**
```bash
# Download dari: https://www.postgresql.org/download/windows/
# Install dengan default settings
# Catat password untuk user 'postgres'
```

**Option B: Docker (Recommended)**
```bash
docker run --name siperforma-postgres \
  -e POSTGRES_PASSWORD=siperforma123 \
  -e POSTGRES_DB=siperforma_db \
  -p 5432:5432 \
  -d postgres:15
```

### 2. Konfigurasi Database

Edit file `.env`:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_actual_password
DB_NAME=siperforma_db
```

### 3. Setup Database (Manual)

Jika perlu setup manual, jalankan SQL berikut:
```sql
-- Connect sebagai superuser postgres
psql -U postgres

-- Buat database
CREATE DATABASE siperforma_db;

-- Optional: Buat user khusus
CREATE USER siperforma_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE siperforma_db TO siperforma_user;
```

### 4. Install Dependencies & Test

```bash
# Install dependencies
npm install

# Test koneksi database
npm run test-db

# Jalankan aplikasi (akan auto-create tables)
npm run dev
```

## 🏗️ Schema Database

Aplikasi akan otomatis membuat:

### Tables:
- **users** - User management (admin, teacher, staff)
- **students** - Data siswa lengkap
- **classes** - Kelas dan jurusan
- **subjects** - Mata pelajaran
- **grades** - Nilai siswa (UH, UTS, UAS, dll)
- **attendance** - Data absensi
- **activity_logs** - Audit trail

### ENUM Types:
- `role_enum`: admin, teacher, staff
- `level_enum`: X, XI, XII
- `gender_enum`: L, P
- `semester_enum`: 1, 2
- `grade_enum`: A, B, C, D, E
- `exam_type_enum`: UH, UTS, UAS, Tugas, Praktek
- `category_enum`: Wajib, Peminatan, Mulok
- `attendance_enum`: Hadir, Sakit, Izin, Alpha

## 🔑 Default Login

Setelah setup berhasil:
- **Username**: `admin`
- **Password**: `admin123`
- **Email**: `admin@siperforma.com`

## 🧪 Testing & Troubleshooting

### Test Commands:
```bash
# Test koneksi database
npm run test-db

# Jalankan seeder (optional)
npm run seed

# Start development server
npm run dev
```

### Common Issues:

**1. Authentication Failed**
```bash
# Solution: Update DB_PASSWORD di .env dengan password postgres yang benar
DB_PASSWORD=your_actual_postgres_password
```

**2. Database Not Found**
```bash
# Solution: Buat database manual
psql -U postgres -c "CREATE DATABASE siperforma_db;"
```

**3. Connection Refused**
```bash
# Solution: Pastikan PostgreSQL service running
# Windows: services.msc → PostgreSQL
# Docker: docker start siperforma-postgres
```

**4. Permission Denied**
```bash
# Solution: Grant privileges
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE siperforma_db TO postgres;"
```

## 📊 Fitur Database

### Auto-Schema Management
- Tables dibuat otomatis saat first run
- Indexes untuk optimasi query
- Foreign keys untuk referential integrity
- Triggers untuk auto-update timestamps

### Data Analytics Support
- K-Means clustering untuk analisis performa
- SAW (Simple Additive Weighting) untuk ranking
- Historical data tracking
- Performance metrics

### Security Features
- Password hashing (bcrypt)
- JWT authentication
- Rate limiting
- SQL injection protection
- Activity logging

## 🔧 Advanced Configuration

### Connection Pool Settings:
```javascript
// src/config/database.js
const dbConfig = {
  max: 20,                    // max connections
  idleTimeoutMillis: 30000,   // close idle clients after 30s
  connectionTimeoutMillis: 2000, // timeout after 2s
};
```

### Performance Tuning:
- Menggunakan prepared statements
- Connection pooling
- Optimized indexes
- Query result caching (future)

## 📝 Migration Notes

Jika sebelumnya menggunakan MySQL/SQLite:
1. ✅ Schema sudah disesuaikan untuk PostgreSQL
2. ✅ ENUM types menggantikan CHECK constraints
3. ✅ SERIAL menggantikan AUTO_INCREMENT
4. ✅ JSONB untuk flexible data storage
5. ✅ Advanced indexing strategies

## 🎉 Selesai!

Database PostgreSQL siap digunakan untuk SIPERFORMA. Aplikasi akan otomatis membuat semua table dan data default saat pertama kali dijalankan.
