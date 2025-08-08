@echo off
echo.
echo ========================================
echo   SIPERFORMA PostgreSQL Quick Setup
echo ========================================
echo.

echo 🔍 Checking current configuration...
if exist ".env" (
    echo ✅ .env file found
    findstr "DB_PORT=5432" .env >nul
    if errorlevel 1 (
        echo ⚠️  Database port is not set to PostgreSQL (5432)
        echo 🔧 Updating .env for PostgreSQL...
        powershell -Command "(Get-Content .env) -replace 'DB_PORT=3306', 'DB_PORT=5432' -replace 'DB_USER=root', 'DB_USER=postgres' | Set-Content .env"
        echo ✅ Updated .env for PostgreSQL
    ) else (
        echo ✅ Database configured for PostgreSQL
    )
) else (
    echo ⚠️  .env file not found, creating from template...
    copy ".env.example" ".env"
    powershell -Command "(Get-Content .env) -replace 'DB_PORT=5432', 'DB_PORT=5432' -replace 'your_password', 'postgres' | Set-Content .env"
    echo ✅ Created .env file
)

echo.
echo 📦 Installing dependencies...
call npm install
if errorlevel 1 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)
echo ✅ Dependencies installed

echo.
echo 🧪 Testing database connection...
call npm run test-db
if errorlevel 1 (
    echo.
    echo ❌ Database connection failed
    echo.
    echo 📋 Manual setup required:
    echo 1. Install PostgreSQL: https://www.postgresql.org/download/windows/
    echo 2. Or use Docker: docker run --name siperforma-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=siperforma_db -p 5432:5432 -d postgres:15
    echo 3. Update DB_PASSWORD in .env file
    echo 4. Run this script again
    echo.
    pause
    exit /b 1
)

echo.
echo 🎉 Setup completed successfully!
echo.
echo 📋 Next steps:
echo 1. Run: npm run dev
echo 2. Open: http://localhost:3001/health
echo 3. Login with: admin / admin123
echo.
echo 📚 For more info, check DATABASE_MIGRATION.md
echo.
pause
