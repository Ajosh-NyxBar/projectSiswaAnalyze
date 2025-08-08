import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../utils/database.js';
import { authenticateToken } from '../middleware/auth.js';
import { validateRequest, schemas } from '../middleware/validation.js';

const router = express.Router();

// Login
router.post('/login', validateRequest(schemas.login), async (req, res, next) => {
  try {
    const { username, password } = req.body;

    // Find user
    const [users] = await query(
      'SELECT id, username, email, password, role, full_name, assigned_class, is_active FROM users WHERE username = $1 OR email = $1',
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Invalid credentials'
        }
      });
    }

    const user = users[0];

    // Check if user is active
    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Account is deactivated'
        }
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Invalid credentials'
        }
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        username: user.username,
        role: user.role,
        assigned_class: user.assigned_class
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, ip_address, user_agent) VALUES ($1, $2, $3, $4)',
      [user.id, 'LOGIN', req.ip, req.get('User-Agent')]
    );

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      data: {
        user: userWithoutPassword,
        token
      },
      message: 'Login successful'
    });
  } catch (error) {
    next(error);
  }
});

// Logout
router.post('/logout', authenticateToken, async (req, res, next) => {
  try {
    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, ip_address, user_agent) VALUES ($1, $2, $3, $4)',
      [req.user.id, 'LOGOUT', req.ip, req.get('User-Agent')]
    );

    res.json({
      success: true,
      message: 'Logout successful'
    });
  } catch (error) {
    next(error);
  }
});

// Verify token
router.get('/verify', authenticateToken, async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: {
        user: req.user
      },
      message: 'Token is valid'
    });
  } catch (error) {
    next(error);
  }
});

// Register teacher (admin only)
router.post('/register-teacher', authenticateToken, async (req, res, next) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: {
          message: 'Only admin can register teachers'
        }
      });
    }

    const { username, email, password, full_name, assigned_classes } = req.body;

    // Validate required fields
    if (!username || !email || !password || !full_name) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'All fields are required'
        }
      });
    }

    // Check if username or email already exists
    const [existingUsers] = await query(
      'SELECT id FROM users WHERE username = $1 OR email = $2',
      [username, email]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          message: 'Username or email already exists'
        }
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create teacher user
    const [result] = await query(
      'INSERT INTO users (username, email, password, role, full_name) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [username, email, hashedPassword, 'teacher', full_name]
    );

    const teacherId = result[0].id;

    // Assign classes if provided
    if (assigned_classes && Array.isArray(assigned_classes)) {
      for (const classAssignment of assigned_classes) {
        await query(
          'INSERT INTO teacher_classes (user_id, class_name, subject, academic_year) VALUES ($1, $2, $3, $4)',
          [teacherId, classAssignment.class_name, classAssignment.subject, classAssignment.academic_year || '2024/2025']
        );
      }
    }

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id, new_data) VALUES ($1, $2, $3, $4, $5)',
      [req.user.id, 'CREATE_TEACHER', 'users', teacherId, JSON.stringify({ username, email, full_name, assigned_classes })]
    );

    res.status(201).json({
      success: true,
      data: {
        id: teacherId,
        username,
        email,
        full_name,
        role: 'teacher',
        assigned_classes
      },
      message: 'Teacher registered successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    const [users] = await query(
      'SELECT id, username, email, role, full_name, created_at FROM users WHERE id = $1',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'User not found'
        }
      });
    }

    const user = users[0];

    // If user is teacher, get assigned classes
    if (user.role === 'teacher') {
      const [classes] = await query(
        'SELECT class_name, subject, academic_year FROM teacher_classes WHERE user_id = $1 AND is_active = true',
        [user.id]
      );
      user.assigned_classes = classes;
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
});

// Get teacher's assigned classes
router.get('/my-classes', authenticateToken, async (req, res, next) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({
        success: false,
        error: {
          message: 'Only teachers can access this endpoint'
        }
      });
    }

    const [classes] = await query(
      'SELECT class_name, subject, academic_year FROM teacher_classes WHERE user_id = $1 AND is_active = true',
      [req.user.id]
    );

    res.json({
      success: true,
      data: classes
    });
  } catch (error) {
    next(error);
  }
});

// Update profile
router.put('/profile', authenticateToken, async (req, res, next) => {
  try {
    const { full_name, email } = req.body;
    const userId = req.user.id;

    // Check if email is already taken by another user
    if (email) {
      const [existingUsers] = await query(
        'SELECT id FROM users WHERE email = $1 AND id != $2',
        [email, userId]
      );

      if (existingUsers.length > 0) {
        return res.status(409).json({
          success: false,
          error: {
            message: 'Email already exists'
          }
        });
      }
    }

    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (full_name) {
      updateFields.push(`full_name = $${paramIndex++}`);
      updateValues.push(full_name);
    }

    if (email) {
      updateFields.push(`email = $${paramIndex++}`);
      updateValues.push(email);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'No fields to update'
        }
      });
    }

    updateValues.push(userId);

    await query(
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${paramIndex}`,
      updateValues
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id) VALUES ($1, $2, $3, $4)',
      [userId, 'UPDATE_PROFILE', 'users', userId]
    );

    // Get updated user data
    const [updatedUsers] = await query(
      'SELECT id, username, email, role, full_name FROM users WHERE id = $1',
      [userId]
    );

    res.json({
      success: true,
      data: updatedUsers[0],
      message: 'Profile updated successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Change password
router.put('/change-password', authenticateToken, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Current password and new password are required'
        }
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'New password must be at least 6 characters'
        }
      });
    }

    // Get current password hash
    const [users] = await query(
      'SELECT password FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'User not found'
        }
      });
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, users[0].password);
    if (!isValidPassword) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Current password is incorrect'
        }
      });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedNewPassword, userId]
    );

    // Log activity
    await query(
      'INSERT INTO activity_logs (user_id, action, table_name, record_id) VALUES (?, ?, ?, ?)',
      [userId, 'CHANGE_PASSWORD', 'users', userId]
    );

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
