-- =====================================================
-- SIPERFORMA PostgreSQL Database Setup Script
-- =====================================================

-- 1. Buat database dan user (jalankan sebagai superuser postgres)
CREATE DATABASE siperforma_db 
    WITH ENCODING 'UTF8' 
    LC_COLLATE = 'en_US.UTF-8' 
    LC_CTYPE = 'en_US.UTF-8';

-- 2. Buat user khusus untuk aplikasi (optional)
CREATE USER siperforma_user WITH PASSWORD 'siperforma123';

-- 3. Grant privileges
GRANT ALL PRIVILEGES ON DATABASE siperforma_db TO siperforma_user;

-- 4. Connect ke database siperforma_db
\c siperforma_db;

-- 5. Grant schema privileges
GRANT ALL ON SCHEMA public TO siperforma_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO siperforma_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO siperforma_user;

-- 6. Set default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO siperforma_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO siperforma_user;

-- =====================================================
-- Info: Tables akan dibuat otomatis oleh aplikasi
-- =====================================================

-- Struktur yang akan dibuat:
-- 
-- ENUM Types:
-- - role_enum: 'admin', 'teacher', 'staff'
-- - level_enum: 'X', 'XI', 'XII'
-- - gender_enum: 'L', 'P'
-- - semester_enum: '1', '2'
-- - grade_enum: 'A', 'B', 'C', 'D', 'E'
-- - exam_type_enum: 'UH', 'UTS', 'UAS', 'Tugas', 'Praktek'
-- - category_enum: 'Wajib', 'Peminatan', 'Mulok'
-- - attendance_enum: 'Hadir', 'Sakit', 'Izin', 'Alpha'
--
-- Tables:
-- - users (id, username, email, password, role, full_name, is_active, timestamps)
-- - classes (id, name, level, major, academic_year, homeroom_teacher, is_active, timestamps)
-- - students (id, nis, nama, kelas, tahun_ajaran, biodata, is_active, timestamps)
-- - subjects (id, name, code, description, category, is_active, timestamps)
-- - grades (id, siswa_id, mata_pelajaran, semester, tahun_ajaran, nilai, jenis_nilai, timestamps)
-- - attendance (id, siswa_id, tanggal, status, keterangan, semester, timestamps)
-- - activity_logs (id, user_id, action, table_name, record_id, old_data, new_data, timestamps)

-- =====================================================
-- Quick Setup Commands
-- =====================================================

-- Windows PostgreSQL:
-- 1. Open Command Prompt as Administrator
-- 2. psql -U postgres
-- 3. \i path/to/this/file.sql

-- Docker PostgreSQL:
-- 1. docker exec -it siperforma-postgres psql -U postgres
-- 2. \i /path/to/this/file.sql
