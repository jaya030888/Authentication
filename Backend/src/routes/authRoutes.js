import crypto from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import { sendPasswordResetEmail, sendVerificationEmail } from '../config/mailer.js';
import { protect, revokeToken } from '../middleware/authMiddleware.js';
import { User } from '../models/User.js';

const router = express.Router();

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isVerified: user.isVerified,
  createdAt: user.createdAt,
});

const signToken = (user) => {
  const expiresIn = process.env.JWT_EXPIRES_IN || '1h';
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn,
  });
};

const hashToken = (rawToken) => crypto.createHash('sha256').update(rawToken).digest('hex');

const getClientBaseUrl = () => {
  const firstOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0];
  return firstOrigin.trim().replace(/\/$/, '');
};

/**
 * POST /api/auth/register
 * Register a new user, hash password with bcrypt, and send a Nodemailer verification email.
 */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const assignedRole = role === 'admin' ? 'admin' : 'user';
    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: assignedRole,
      isVerified: false,
    });

    const rawVerificationToken = user.createVerificationToken();
    await user.save();

    const verificationUrl = `${getClientBaseUrl()}/verify-email?token=${rawVerificationToken}`;
    const mailResult = await sendVerificationEmail({
      to: user.email,
      name: user.name,
      verificationUrl,
    });

    return res.status(201).json({
      message: 'Account created! Please check your email to verify your account before logging in.',
      requiresVerification: true,
      emailPreviewUrl: mailResult.previewUrl,
      user: formatUser(user),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstMessage = Object.values(error.errors)[0]?.message || 'Invalid input.';
      return res.status(400).json({ message: firstMessage });
    }
    return res.status(500).json({ message: 'Server error during registration.' });
  }
});

/**
 * GET /api/auth/verify-email?token=...
 * Verify a user's email address using the token sent via Nodemailer.
 */
router.get('/verify-email', async (req, res) => {
  try {
    const { token } = req.query;
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ message: 'Verification token is required.' });
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      verificationTokenHash: tokenHash,
      verificationTokenExpires: { $gt: new Date() },
    }).select('+verificationTokenHash +verificationTokenExpires');

    if (!user) {
      return res.status(400).json({ message: 'Verification link is invalid or has expired.' });
    }

    user.isVerified = true;
    user.verificationTokenHash = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    return res.status(200).json({
      message: 'Email verified successfully! You can now log in.',
      user: formatUser(user),
    });
  } catch {
    return res.status(500).json({ message: 'Server error during email verification.' });
  }
});

/**
 * POST /api/auth/resend-verification
 * Resend the verification email via Nodemailer.
 */
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email address is required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(200).json({
        message: 'If an unverified account exists for that email, a verification link has been sent.',
      });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'This email is already verified. Please log in.' });
    }

    const rawVerificationToken = user.createVerificationToken();
    await user.save();

    const verificationUrl = `${getClientBaseUrl()}/verify-email?token=${rawVerificationToken}`;
    const mailResult = await sendVerificationEmail({
      to: user.email,
      name: user.name,
      verificationUrl,
    });

    return res.status(200).json({
      message: 'Verification email sent! Please check your inbox.',
      emailPreviewUrl: mailResult.previewUrl,
    });
  } catch {
    return res.status(500).json({ message: 'Failed to resend verification email.' });
  }
});

/**
 * POST /api/auth/login
 * Authenticate with email and password (requires verified email) and return a signed JWT.
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message: 'Please verify your email address before logging in.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    const token = signToken(user);
    const decoded = jwt.decode(token);

    return res.status(200).json({
      message: 'Logged in successfully.',
      token,
      expiresAt: decoded?.exp ? decoded.exp * 1000 : null,
      user: formatUser(user),
    });
  } catch {
    return res.status(500).json({ message: 'Server error during login.' });
  }
});

/**
 * POST /api/auth/forgot-password
 * Send a password reset link via Nodemailer.
 */
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email address is required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(200).json({
        message: 'If an account exists for that email, a password reset link has been sent.',
      });
    }

    const rawResetToken = user.createPasswordResetToken();
    await user.save();

    const resetUrl = `${getClientBaseUrl()}/reset-password?token=${rawResetToken}`;
    const mailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });

    return res.status(200).json({
      message: 'Password reset email sent! Check your inbox for the reset link.',
      emailPreviewUrl: mailResult.previewUrl,
    });
  } catch {
    return res.status(500).json({ message: 'Failed to send password reset email.' });
  }
});

/**
 * POST /api/auth/reset-password
 * Validate reset token and update user password (hashed via bcrypt pre-save hook).
 */
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ message: 'Reset token and new password are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordTokenHash +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'Password reset link is invalid or has expired.' });
    }

    user.password = password;
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordExpires = undefined;
    // If they reset via email, their email ownership is also confirmed
    user.isVerified = true;
    await user.save();

    return res.status(200).json({
      message: 'Password updated successfully! You can now log in with your new password.',
    });
  } catch {
    return res.status(500).json({ message: 'Failed to reset password.' });
  }
});

/**
 * POST /api/auth/logout
 * Revoke the current JWT so it cannot be reused.
 */
router.post('/logout', protect, (req, res) => {
  revokeToken(req.token, req.tokenPayload?.exp);
  return res.status(200).json({ message: 'Logged out successfully.' });
});

/**
 * GET /api/auth/me
 * Return the authenticated user's profile.
 */
router.get('/me', protect, (req, res) => {
  return res.status(200).json({
    user: formatUser(req.user),
    session: {
      issuedAt: req.tokenPayload?.iat ? req.tokenPayload.iat * 1000 : null,
      expiresAt: req.tokenPayload?.exp ? req.tokenPayload.exp * 1000 : null,
    },
  });
});

export default router;
