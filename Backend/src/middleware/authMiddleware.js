import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

// In-memory store for explicitly logged-out tokens until they naturally expire.
const revokedTokens = new Map();

/**
 * Revoke a JWT until its expiration timestamp so logged-out tokens cannot be reused.
 */
export const revokeToken = (token, expSeconds) => {
  const now = Math.floor(Date.now() / 1000);
  // Prune already-expired entries to keep memory bounded
  for (const [storedToken, exp] of revokedTokens.entries()) {
    if (exp <= now) {
      revokedTokens.delete(storedToken);
    }
  }
  revokedTokens.set(token, expSeconds || now + 3600);
};

/**
 * Middleware to protect routes by verifying the Bearer JWT.
 */
export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Authentication required. Please log in.',
      code: 'NO_TOKEN',
    });
  }

  const token = authHeader.split(' ')[1];
  if (revokedTokens.has(token)) {
    return res.status(401).json({
      message: 'Session has been logged out. Please log in again.',
      code: 'TOKEN_REVOKED',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        message: 'User belonging to this token no longer exists.',
        code: 'USER_NOT_FOUND',
      });
    }

    req.user = user;
    req.token = token;
    req.tokenPayload = decoded;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Your session has expired. Please log in again.',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      message: 'Invalid authentication token.',
      code: 'INVALID_TOKEN',
    });
  }
};

/**
 * Role-based authorization middleware.
 * Must be used after `protect`.
 */
export const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      code: 'FORBIDDEN',
    });
  }
  return next();
};
