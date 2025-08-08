import dotenv from 'dotenv';
import { pool, testConnection } from '../src/config/database.js';

// Load environment variables
dotenv.config();

/**
 * Test PostgreSQL Database Connection
 */
async function testDatabaseConnection() {
  console.log('🔍 Testing PostgreSQL Database Connection...\n');
  
  try {
    // Test basic connection
    console.log('📡 Testing basic connection...');
    const isConnected = await testConnection();
    
    if (!isConnected) {
      throw new Error('Failed to connect to database');
    }

    // Test database info
    console.log('📊 Getting database information...');
    const client = await pool.connect();
    
    const dbInfo = await client.query(`
      SELECT 
        current_database() as database_name,
        current_user as current_user,
        version() as postgresql_version
    `);
    
    console.log('✅ Database Info:');
    console.log(`   Database: ${dbInfo.rows[0].database_name}`);
    console.log(`   User: ${dbInfo.rows[0].current_user}`);
    console.log(`   PostgreSQL Version: ${dbInfo.rows[0].postgresql_version.split(',')[0]}`);
    console.log('');

    // Test tables existence
    console.log('🗃️  Checking tables...');
    const tables = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    
    if (tables.rows.length > 0) {
      console.log('✅ Existing tables:');
      tables.rows.forEach(table => {
        console.log(`   - ${table.table_name}`);
      });
    } else {
      console.log('⚠️  No tables found. Run the application to create tables automatically.');
    }
    console.log('');

    // Test ENUM types
    console.log('🔧 Checking ENUM types...');
    const enums = await client.query(`
      SELECT typname 
      FROM pg_type 
      WHERE typtype = 'e'
      ORDER BY typname
    `);
    
    if (enums.rows.length > 0) {
      console.log('✅ ENUM types:');
      enums.rows.forEach(enumType => {
        console.log(`   - ${enumType.typname}`);
      });
    } else {
      console.log('⚠️  No ENUM types found. Run the application to create ENUMs automatically.');
    }
    console.log('');

    // Test connection pool
    console.log('🏊 Testing connection pool...');
    console.log(`   Total connections: ${pool.totalCount}`);
    console.log(`   Idle connections: ${pool.idleCount}`);
    console.log(`   Waiting clients: ${pool.waitingCount}`);
    console.log('');

    client.release();
    
    console.log('🎉 All database tests passed successfully!');
    console.log('📝 Your PostgreSQL database is ready for SIPERFORMA.');
    
  } catch (error) {
    console.error('❌ Database connection test failed:');
    console.error(`   Error: ${error.message}`);
    console.error('');
    console.error('🔧 Troubleshooting steps:');
    console.error('   1. Make sure PostgreSQL is running');
    console.error('   2. Check database credentials in .env file');
    console.error('   3. Verify database exists: siperforma_db');
    console.error('   4. Check user permissions');
    console.error('');
    console.error('📋 Current configuration:');
    console.error(`   Host: ${process.env.DB_HOST || 'localhost'}`);
    console.error(`   Port: ${process.env.DB_PORT || '5432'}`);
    console.error(`   Database: ${process.env.DB_NAME || 'siperforma_db'}`);
    console.error(`   User: ${process.env.DB_USER || 'postgres'}`);
    
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run the test
testDatabaseConnection();
