import { pool } from '../config/database.js';

/**
 * Execute a query with PostgreSQL syntax
 * @param {string} query - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise<Object>} - Query result
 */
export const executeQuery = async (query, params = []) => {
  try {
    const result = await pool.query(query, params);
    return { 
      rows: result.rows, 
      rowCount: result.rowCount,
      insertId: result.rows[0]?.id || null 
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Execute a query and return rows in MySQL-like format
 * @param {string} query - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise<Array>} - Array with rows and metadata
 */
export const query = async (queryText, params = []) => {
  try {
    // Convert MySQL-style ? placeholders to PostgreSQL-style $1, $2, etc.
    let paramIndex = 1;
    const pgQuery = queryText.replace(/\?/g, () => `$${paramIndex++}`);
    
    const result = await pool.query(pgQuery, params);
    return [result.rows, { insertId: result.rows[0]?.id || null, affectedRows: result.rowCount }];
  } catch (error) {
    throw error;
  }
};

/**
 * Begin transaction
 */
export const beginTransaction = async () => {
  const client = await pool.connect();
  await client.query('BEGIN');
  return client;
};

/**
 * Commit transaction
 */
export const commitTransaction = async (client) => {
  await client.query('COMMIT');
  client.release();
};

/**
 * Rollback transaction
 */
export const rollbackTransaction = async (client) => {
  await client.query('ROLLBACK');
  client.release();
};

export default pool;
