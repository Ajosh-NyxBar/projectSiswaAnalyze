# =====================================================
# SIPERFORMA PostgreSQL Setup Script for Windows
# =====================================================

Write-Host "🚀 SIPERFORMA PostgreSQL Setup" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green
Write-Host ""

# Check if PostgreSQL is installed
Write-Host "🔍 Checking PostgreSQL installation..." -ForegroundColor Yellow

try {
    $pgVersion = & psql --version 2>$null
    if ($pgVersion) {
        Write-Host "✅ PostgreSQL found: $pgVersion" -ForegroundColor Green
    }
} catch {
    Write-Host "❌ PostgreSQL not found in PATH" -ForegroundColor Red
    Write-Host "📥 Please install PostgreSQL from: https://www.postgresql.org/download/windows/" -ForegroundColor Yellow
    Write-Host "⚠️  Or use Docker: docker run --name siperforma-postgres -e POSTGRES_PASSWORD=yourpassword -e POSTGRES_DB=siperforma_db -p 5432:5432 -d postgres:15" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# Check if .env file exists
Write-Host "📋 Checking configuration..." -ForegroundColor Yellow

if (Test-Path ".env") {
    Write-Host "✅ .env file exists" -ForegroundColor Green
} else {
    Write-Host "⚠️  Creating .env file from template..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "📝 Please edit .env file and set your database password" -ForegroundColor Yellow
}

Write-Host ""

# Prompt for database setup
$setupDb = Read-Host "🗄️  Do you want to setup the database? (y/n)"

if ($setupDb -eq "y" -or $setupDb -eq "Y") {
    Write-Host "🔧 Setting up database..." -ForegroundColor Yellow
    
    $dbPassword = Read-Host "🔑 Enter PostgreSQL superuser (postgres) password" -AsSecureString
    $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($dbPassword))
    
    # Set environment variable for psql
    $env:PGPASSWORD = $plainPassword
    
    try {
        Write-Host "📊 Creating database and user..." -ForegroundColor Yellow
        & psql -U postgres -f "scripts/setup_postgresql.sql"
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Database setup completed successfully!" -ForegroundColor Green
        } else {
            Write-Host "❌ Database setup failed" -ForegroundColor Red
        }
    } catch {
        Write-Host "❌ Error during database setup: $_" -ForegroundColor Red
    } finally {
        # Clear password from environment
        Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    }
}

Write-Host ""

# Test database connection
Write-Host "🧪 Testing database connection..." -ForegroundColor Yellow

try {
    & npm run test-db
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Database connection test passed!" -ForegroundColor Green
    } else {
        Write-Host "❌ Database connection test failed" -ForegroundColor Red
        Write-Host "📝 Please check your .env configuration" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ Error testing database connection: $_" -ForegroundColor Red
}

Write-Host ""

# Final instructions
Write-Host "🎉 Setup completed!" -ForegroundColor Green
Write-Host "========================" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next steps:" -ForegroundColor Yellow
Write-Host "1. Edit .env file and set your database credentials"
Write-Host "2. Run: npm install"
Write-Host "3. Run: npm run dev"
Write-Host ""
Write-Host "🔑 Default login credentials:" -ForegroundColor Yellow
Write-Host "   Username: admin"
Write-Host "   Password: admin123"
Write-Host ""
Write-Host "📚 For more information, check POSTGRESQL_SETUP.md" -ForegroundColor Cyan
