# 🔧 DIAGNOSA DAN SOLUSI: Tidak Bisa Menambah Data Siswa & Nilai

## 📋 RINGKASAN MASALAH
Berdasarkan analisis kode, berikut adalah kemungkinan penyebab mengapa tidak bisa menambah data siswa dan nilai:

## 🔍 KEMUNGKINAN PENYEBAB

### 1. **User Belum Login (Paling Mungkin)**
- Backend memerlukan authentication token untuk semua operasi CRUD
- Frontend menggunakan `localStorage.getItem('user')` untuk token
- Jika user belum login, API akan return 401 Unauthorized

### 2. **CORS Configuration Issues**
- Frontend berjalan di port 5174, backend di 3001
- File .env backend sudah di-update untuk include port 5174
- Tapi mungkin masih ada issue

### 3. **Validation Errors**
- Backend menggunakan Joi validation yang ketat
- NIS harus 7-10 digit angka
- Semua field required harus diisi

## 🛠 LANGKAH DEBUGGING

### Step 1: Cek Status Login
1. Buka frontend di browser: `http://localhost:5174`
2. Buka Developer Console (F12)
3. Paste kode ini:
```javascript
const userData = localStorage.getItem('user');
console.log('User data:', userData ? JSON.parse(userData) : 'No user data found');
```

**Jika userData kosong** → User belum login, perlu login dulu

### Step 2: Test Login
Jika belum login, coba login dengan:
- Username: `admin`
- Password: `admin123`

### Step 3: Test API Connection
Paste kode ini di browser console:
```javascript
// Test direct API call
fetch('http://localhost:3001/api/students', {
  headers: {
    'Authorization': 'Bearer ' + JSON.parse(localStorage.getItem('user')).token,
    'Content-Type': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('API Test:', data))
.catch(err => console.error('API Error:', err));
```

### Step 4: Test Create Student
```javascript
const userData = JSON.parse(localStorage.getItem('user'));
fetch('http://localhost:3001/api/students', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + userData.token,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    nis: '2024999',
    nama: 'Test Frontend',
    kelas: 'X-A',
    tahunAjaran: '2024/2025'
  })
})
.then(r => r.json())
.then(data => console.log('Create Student:', data))
.catch(err => console.error('Create Error:', err));
```

## 🔥 SOLUSI CEPAT

### Quick Fix 1: Pastikan Login
1. Refresh browser
2. Login dengan credentials:
   - Username: `admin`
   - Password: `admin123`
3. Coba tambah data siswa lagi

### Quick Fix 2: Format Data Sesuai Validasi
Pastikan data yang diinput sesuai dengan aturan:

**Untuk Siswa:**
- NIS: 7-10 digit angka (contoh: `2024001`)
- Nama: Minimal 2 karakter
- Kelas: Wajib dipilih
- Tahun Ajaran: Format `YYYY/YYYY`

**Untuk Nilai:**
- Pilih siswa yang sudah ada
- Mata pelajaran: Wajib dipilih
- Semester: 1 atau 2
- Nilai: 0-100

### Quick Fix 3: Restart Aplikasi
Jika masih error:
1. Stop frontend (Ctrl+C)
2. Stop backend (Ctrl+C)
3. Restart backend: `npm start`
4. Restart frontend: `npm run dev`

## 🚨 ERROR MESSAGES UMUM

### "Student not found" / "User tidak ditemukan"
- User belum login atau token expired
- **Solusi**: Login ulang

### "NIS already exists"
- NIS sudah digunakan siswa lain
- **Solusi**: Gunakan NIS yang berbeda

### "Validation Error"
- Data tidak sesuai format yang diminta
- **Solusi**: Periksa format data input

### "Network Error" / "CORS Error"
- Backend tidak berjalan atau CORS issue
- **Solusi**: Pastikan backend running di port 3001

## ✅ VERIFIKASI BERHASIL

Setelah berhasil menambah data:
1. Data siswa muncul di tabel
2. Ada pesan sukses "Data berhasil disimpan"
3. Form ter-reset otomatis
4. Bisa lihat data di dashboard

## 🔧 JIKA MASIH BERMASALAH

Jika setelah semua langkah di atas masih tidak bisa:

1. **Cek Network Tab** di Developer Tools
   - Lihat request API yang dikirim
   - Lihat response code (200, 401, 400, etc)
   - Lihat error message detail

2. **Cek Console Errors**
   - Buka Console tab di Developer Tools
   - Lihat error JavaScript yang muncul

3. **Cek Backend Logs**
   - Lihat terminal backend
   - Cek apakah ada error di server

4. **Contact Developer**
   - Screenshot error message
   - Screenshot network tab
   - Jelaskan langkah yang sudah dicoba

---

**Status Backend:** ✅ Running & Tested (Create student & grade berhasil)
**Status Frontend:** ⚠️ Perlu debugging login & API calls
**Prioritas Fix:** Login authentication → API calls → UI feedback
