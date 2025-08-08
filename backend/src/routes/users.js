import express from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../utils/database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { validateRequest, schemas } from '../middleware/validation.js';

const router = express.Router();

// Get all users (admin only)
router.get('/', authenticateToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const [users] = await query(
      'SELECT id, username, email, role, full_name, assigned_class, is_active, created_at FROM users ORDER BY created_at DESC'
    );

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    next(error);
  }
});

// Create new teacher account (admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), validateRequest(schemas.createUser), async (req, res, next) => {
  try {
    const { username, email, password, full_name, assigned_class, role = 'teacher' } = req.body;

    // Check if username already exists
    const [existingUsers] = await query(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'Username or email already exists',
          details: 'Username atau email sudah terdaftar'
        }
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const [result] = await query(
      'INSERT INTO users (username, email, password, role, full_name, assigned_class) VALUES (?, ?, ?, ?, ?, ?)',
      [username, email, hashedPassword, role, full_name, assigned_class]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, new_data) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'CREATE', 'users', result.insertId, JSON.stringify({ username, email, role, full_name, assigned_class })]
    );

    // Get the created user (without password)
    const [newUser] = await query(
      'SELECT id, username, email, role, full_name, assigned_class, is_active, created_at FROM users WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      data: newUser[0],
      message: 'User created successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Update user (admin only)
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { username, email, full_name, assigned_class, role, is_active } = req.body;

    // Check if user exists
    const [existingUsers] = await query('SELECT * FROM users WHERE id = ?', [id]);
    if (existingUsers.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'User not found' }
      });
    }

    // Check if username/email already exists for other users
    const [duplicateUsers] = await query(
      'SELECT id FROM users WHERE (username = ? OR email = ?) AND id != ?',
      [username, email, id]
    );

    if (duplicateUsers.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'Username or email already exists',
          details: 'Username atau email sudah digunakan user lain'
        }
      });
    }

    // Update user
    await query(
      'UPDATE users SET username = ?, email = ?, full_name = ?, assigned_class = ?, role = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [username, email, full_name, assigned_class, role, is_active, id]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, new_data) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'UPDATE', 'users', id, JSON.stringify({ username, email, full_name, assigned_class, role, is_active })]
    );

    // Get updated user
    const [updatedUser] = await query(
      'SELECT id, username, email, role, full_name, assigned_class, is_active, created_at FROM users WHERE id = ?',
      [id]
    );

    res.json({
      success: true,
      data: updatedUser[0],
      message: 'User updated successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Delete user (admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const [existingUsers] = await query('SELECT * FROM users WHERE id = ?', [id]);
    if (existingUsers.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'User not found' }
      });
    }

    // Prevent admin from deleting themselves
    if (req.user.id === parseInt(id)) {
      return res.status(400).json({
        success: false,
        error: { message: 'Cannot delete your own account' }
      });
    }

    // Soft delete user
    await query(
      'UPDATE users SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id) VALUES (?, ?, ?, ?)',
      [req.user.id, 'DELETE', 'users', id]
    );

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Reset user password (admin only)
router.post('/:id/reset-password', authenticateToken, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { new_password } = req.body;

    if (!new_password || new_password.length < 6) {
      return res.status(400).json({
        success: false,
        error: { message: 'Password must be at least 6 characters long' }
      });
    }

    // Check if user exists
    const [existingUsers] = await query('SELECT * FROM users WHERE id = ?', [id]);
    if (existingUsers.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'User not found' }
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(new_password, 10);

    // Update password
    await query(
      'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [hashedPassword, id]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, new_data) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'UPDATE', 'users', id, JSON.stringify({ action: 'password_reset' })]
    );

    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
