import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import * as usersRepo from '../db/users.js';
import { AppError } from '../middleware/errorHandler.js';
import { getConfig } from '../config/index.js';

const generateToken = (userId) => {
  const { jwtSecret, jwtExpire } = getConfig();
  return jwt.sign({ id: userId }, jwtSecret, { expiresIn: jwtExpire || '30d' });
};

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role });

// @desc    One-time first-admin setup. Self-disables once any user exists,
// so it can't be used as an attack surface after initial setup.
// @route   POST /api/auth/bootstrap
// @access  Public, only while no users exist
export const bootstrap = async (req, res, next) => {
  try {
    if (usersRepo.count() > 0) {
      throw new AppError('Setup already completed', 403);
    }

    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      throw new AppError('Please provide email, password, and name', 400);
    }
    if (password.length < 8) {
      throw new AppError('Password must be at least 8 characters', 400);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = usersRepo.create({ email, passwordHash, name, role: 'admin' });
    const token = generateToken(user.id);

    res.status(201).json({ success: true, data: { user: publicUser(user), token } });
  } catch (error) {
    next(error);
  }
};

// @desc    Whether first-run setup is still needed
// @route   GET /api/auth/setup-status
// @access  Public
export const getSetupStatus = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: { needsSetup: usersRepo.count() === 0 } });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError('Please provide email and password', 400);
    }

    const user = usersRepo.getByEmail(email);
    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }
    if (!user.is_active) {
      throw new AppError('Account is deactivated', 403);
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      throw new AppError('Invalid credentials', 401);
    }

    const token = generateToken(user.id);
    res.status(200).json({ success: true, data: { user: publicUser(user), token } });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = usersRepo.getById(req.user.id);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    res.status(200).json({ success: true, data: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
export const logout = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};
