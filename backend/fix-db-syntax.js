#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const routesDir = 'D:/AKbar/Artikel Ilmiah/SIPERFORMA/backend/src/routes';
const scriptsDir = 'D:/AKbar/Artikel Ilmiah/SIPERFORMA/backend/src/scripts';

const filesToFix = [
  `${routesDir}/analytics.js`,
  `${routesDir}/auth.js`,
  `${routesDir}/classes.js`,
  `${routesDir}/grades.js`,
  `${routesDir}/reports.js`,
  `${routesDir}/students.js`,
  `${scriptsDir}/seedData.js`
];

function fixFile(filePath) {
  console.log(`Fixing: ${filePath}`);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Fix imports - replace pool import with query import
  if (content.includes("import pool from '../config/database.js'")) {
    content = content.replace(
      "import pool from '../config/database.js'",
      "import { query } from '../utils/database.js'"
    );
  }
  
  if (content.includes("import { pool } from '../config/database.js'")) {
    content = content.replace(
      "import { pool } from '../config/database.js'",
      "import { query } from '../utils/database.js'"
    );
  }
  
  // Replace all pool.execute with query
  content = content.replace(/pool\.execute/g, 'query');
  
  // Fix PostgreSQL-specific syntax
  // Replace MySQL DATE_FORMAT with PostgreSQL TO_CHAR
  content = content.replace(/DATE_FORMAT\(([^,]+),\s*'%Y-%m'\)/g, "TO_CHAR($1, 'YYYY-MM')");
  content = content.replace(/DATE_FORMAT\(([^,]+),\s*'%Y-%m-%d'\)/g, "TO_CHAR($1, 'YYYY-MM-DD')");
  
  // Fix MySQL AUTO_INCREMENT for PostgreSQL
  content = content.replace(/ALTER TABLE (\w+) AUTO_INCREMENT = 1/g, "ALTER SEQUENCE $1_id_seq RESTART WITH 1");
  
  fs.writeFileSync(filePath, content);
  console.log(`Fixed: ${filePath}`);
}

// Fix all files
filesToFix.forEach(filePath => {
  if (fs.existsSync(filePath)) {
    try {
      fixFile(filePath);
    } catch (error) {
      console.error(`Error fixing ${filePath}:`, error.message);
    }
  } else {
    console.log(`File not found: ${filePath}`);
  }
});

console.log('All files fixed!');
