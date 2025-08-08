@echo off
echo Starting SIPERFORMA Development Environment...
echo.

echo [1/3] Starting PostgreSQL Database...
echo Please ensure PostgreSQL is running on port 5432
echo.

echo [2/3] Starting Backend Server...
start "Backend Server" cmd /k "cd backend && npm run dev"
timeout /t 3 >nul

echo [3/3] Starting Frontend Development Server...
start "Frontend Server" cmd /k "cd frontend && npm run dev"

echo.
echo ================================
echo   SIPERFORMA Dev Environment
echo ================================
echo Backend:  http://localhost:3001
echo Frontend: http://localhost:5173
echo.
echo Press any key to close this window...
pause >nul
