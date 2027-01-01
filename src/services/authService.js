'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { AppError } = require('../middleware/errorHandler');

function isValidEmail(email) {
  if (typeof email !== 'string' || email.length < 5 || email.length > 160) {
    return false;
  }
  const atIndex = email.indexOf('@');
  if (atIndex <= 0 || atIndex !== email.lastIndexOf('@')) {
    return false;
  }
  const domain = email.slice(atIndex + 1);
  return domain.includes('.') && !domain.startsWith('.') && !domain.endsWith('.') && !email.includes(' ');
}

function isStrongPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) {
    return false;
  }
  return /[a-zA-Z]/.test(pw) && /[0-9]/.test(pw);
}

function createAuthService(pool, config) {
  function signToken(user) {
    return jwt.sign(
      { sub: user.id, email: user.email, name: user.name, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );
  }

  async function register({ name, email, password }) {
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (cleanName.length < 2 || cleanName.length > 120) {
      throw new AppError(400, 'Name must be between 2 and 120 characters', 'VALIDATION_ERROR');
    }
    if (!isValidEmail(cleanEmail)) {
      throw new AppError(400, 'A valid email address is required', 'VALIDATION_ERROR');
    }
    if (Buffer.byteLength(rawPassword, 'utf8') > 72) {
      throw new AppError(400, 'Password must not exceed 72 bytes', 'VALIDATION_ERROR');
    }
    if (!isStrongPassword(rawPassword)) {
      throw new AppError(
        400,
        'Password must be at least 8 characters long and include both letters and numbers',
        'VALIDATION_ERROR'
      );
    }

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [cleanEmail]);
    if (existing.rowCount > 0) {
      throw new AppError(409, 'Email is already registered', 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(rawPassword, 10);
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'customer')
       RETURNING id, name, email, role, created_at`,
      [cleanName, cleanEmail, passwordHash]
    );
    const user = result.rows[0];
    return { user, token: signToken(user) };
  }

  async function login({ email, password }) {
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!isValidEmail(cleanEmail) || !rawPassword) {
      throw new AppError(400, 'Email and password are required', 'VALIDATION_ERROR');
    }

    const result = await pool.query(
      'SELECT id, name, email, role, password_hash, created_at FROM users WHERE email = $1',
      [cleanEmail]
    );
    if (result.rowCount === 0) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const record = result.rows[0];
    const matches = await bcrypt.compare(rawPassword, record.password_hash);
    if (!matches) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const user = {
      id: record.id,
      name: record.name,
      email: record.email,
      role: record.role,
      created_at: record.created_at,
    };
    return { user, token: signToken(user) };
  }

  async function getProfile(userId) {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [userId]
    );
    if (result.rowCount === 0) {
      throw new AppError(404, 'User not found', 'NOT_FOUND');
    }
    return result.rows[0];
  }

  return { register, login, getProfile, signToken };
}

module.exports = { createAuthService, isValidEmail, isStrongPassword };
