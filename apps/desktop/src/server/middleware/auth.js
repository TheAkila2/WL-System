import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';
import * as usersRepo from '../db/users.js';
import { getConfig } from '../config/index.js';

export const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw new AppError('Not authorized to access this route', 401);
    }

    try {
      const decoded = jwt.verify(token, getConfig().jwtSecret);
      const user = usersRepo.getById(decoded.id);

      if (!user) {
        throw new AppError('User not found', 404);
      }
      if (!user.is_active) {
        throw new AppError('User account is deactivated', 403);
      }

      req.user = user;
      next();
    } catch (err) {
      if (err.name === 'JsonWebTokenError') {
        throw new AppError('Invalid token', 401);
      }
      if (err.name === 'TokenExpiredError') {
        throw new AppError('Token expired', 401);
      }
      throw err;
    }
  } catch (error) {
    next(error);
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Not authenticated', 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(`User role '${req.user.role}' is not authorized to access this route`, 403));
    }
    next();
  };
};
