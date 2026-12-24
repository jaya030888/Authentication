import express from 'express';
import { User } from '../models/User.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * GET /api/dashboard
 * Protected route returning authenticated user details and session metadata.
 */
router.get('/dashboard', protect, (req, res) => {
  return res.status(200).json({
    message: `Welcome back, ${req.user.name}!`,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      isVerified: req.user.isVerified,
      createdAt: req.user.createdAt,
    },
    session: {
      issuedAt: req.tokenPayload?.iat ? req.tokenPayload.iat * 1000 : null,
      expiresAt: req.tokenPayload?.exp ? req.tokenPayload.exp * 1000 : null,
    },
    permissions:
      req.user.role === 'admin'
        ? ['view:dashboard', 'view:profile', 'view:admin_stats', 'manage:users']
        : ['view:dashboard', 'view:profile'],
  });
});

/**
 * GET /api/admin/stats
 * Role-protected route demonstrating authorization (admin only).
 */
router.get('/admin/stats', protect, authorize('admin'), async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const recentUsers = await User.find()
      .select('name email role isVerified createdAt')
      .sort({ createdAt: -1 })
      .limit(10);

    return res.status(200).json({
      totalUsers,
      recentUsers: recentUsers.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        isVerified: u.isVerified,
        createdAt: u.createdAt,
      })),
    });
  } catch {
    return res.status(500).json({ message: 'Failed to load admin statistics.' });
  }
});

export default router;
