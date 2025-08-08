# SIPERFORMA Development Setup

## Prerequisites
- Node.js (v18+)
- PostgreSQL (v14+)
- npm atau yarn

## Quick Start

### 1. Setup Database
```bash
# Run PostgreSQL setup
cd backend
npm run setup-db

# Run database migrations and seed data
npm run seed
```

### 2. Install Dependencies
```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

### 3. Environment Configuration
Create `.env` file in backend directory:
```env
NODE_ENV=development
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_NAME=siperforma_db
DB_USER=siperforma_user
DB_PASSWORD=siperforma123
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=24h
```

### 4. Start Development Servers
```bash
# Option 1: Use batch script (Windows)
start-dev.bat

# Option 2: Manual start
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

## Access Points
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- API Documentation: http://localhost:3001/api-docs

## Default Login Credentials
- **Admin**: username=`admin`, password=`admin123`
- **Teacher**: username=`teacher1`, password=`teacher123`

## API Integration Features
- [x] User Authentication (JWT)
- [x] Student Management CRUD
- [x] Grade Management CRUD
- [x] Dashboard Analytics
- [x] SAW Analysis
- [x] K-Means Clustering
- [x] Error Handling
- [x] Input Validation
- [x] Activity Logging

## Development Notes
- Backend menggunakan PostgreSQL dengan pooling connection
- Frontend menggunakan Axios dengan interceptors untuk auth
- Real-time data synchronization antara frontend dan backend
- Responsive design dengan Tailwind CSS
- Charts menggunakan Recharts library
