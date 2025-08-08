# PostgreSQL Setup Guide untuk SIPERFORMA

## 📋 Prerequisites
Aplikasi SIPERFORMA sudah dikonfigurasi untuk menggunakan PostgreSQL. Berikut langkah-langkah untuk setup:

## 🚀 Installation PostgreSQL

### Windows:
1. Download PostgreSQL dari: https://www.postgresql.org/download/windows/
2. Install dengan default settings
3. Catat password untuk user `postgres`

### Alternative - Docker:
```bash
docker run --name siperforma-postgres -e POSTGRES_PASSWORD=yourpassword -e POSTGRES_DB=siperforma_db -p 5432:5432 -d postgres:15
```

## ⚙️ Configuration

1. **Edit file `.env`** di folder `backend/`:
```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_actual_password
DB_NAME=siperforma_db
```

2. **Buat database** (jika belum ada):
```sql
-- Connect ke PostgreSQL sebagai superuser
CREATE DATABASE siperforma_db;
CREATE USER siperforma_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE siperforma_db TO siperforma_user;
```

## 🔧 Konfigurasi yang Sudah Ada

✅ **Driver Database**: `pg` (node-postgres)
✅ **Connection Pooling**: Configured
✅ **Schema Management**: Auto-create tables
✅ **Indexes**: Optimized for performance
✅ **ENUM Types**: For data validation
✅ **Triggers**: Auto-update timestamps
✅ **Default Data**: Admin user & subjects

## 📊 Database Schema

Aplikasi akan otomatis membuat:
- **users** - User management
- **students** - Data siswa
- **classes** - Data kelas
- **subjects** - Mata pelajaran
- **grades** - Nilai siswa
- **attendance** - Absensi
- **activity_logs** - Audit trail

## 🚀 Running the Application

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Or production
npm start
```

## 📝 Default Login

- **Username**: admin
- **Password**: admin123
- **Email**: admin@siperforma.com

## 🔍 Troubleshooting

1. **Connection Error**: Periksa PostgreSQL service sudah running
2. **Authentication Error**: Periksa DB_PASSWORD di .env
3. **Database Not Found**: Buat database `siperforma_db` manual
4. **Permission Error**: Grant privileges ke user

## 🧪 Testing Connection

Aplikasi akan otomatis test koneksi saat startup dan menampilkan:
- ✅ Database connected successfully
- 📊 Database initialized successfully
