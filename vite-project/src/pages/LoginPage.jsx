import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login, resendVerification, sessionNotice, clearSessionNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendStatus, setResendStatus] = useState(null);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsVerification(false);
    setResendStatus(null);
    clearSessionNotice();

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        setNeedsVerification(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      const data = await resendVerification(email);
      setResendStatus({
        message: data.message,
        previewUrl: data.emailPreviewUrl,
      });
    } catch (err) {
      setError(err.message || 'Could not resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="brand-header">
          <div className="brand-icon">
            <ShieldCheck size={22} />
          </div>
          <span className="brand-title">AuthVault</span>
        </div>

        <h1 className="auth-heading">Welcome back</h1>
        <p className="auth-subtitle">Sign in with your verified email and password to access your dashboard.</p>

        {sessionNotice && (
          <div className="alert alert-warning" role="status">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{sessionNotice}</span>
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert" style={{ flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
            {needsVerification && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleResend}
                disabled={resending}
                style={{ width: '100%' }}
              >
                <Mail size={15} /> {resending ? 'Sending...' : 'Resend verification email'}
              </button>
            )}
          </div>
        )}

        {resendStatus && (
          <div className="alert alert-success" role="status" style={{ flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{resendStatus.message}</span>
            </div>
            {resendStatus.previewUrl && (
              <a href={resendStatus.previewUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.85rem' }}>
                <ExternalLink size={14} style={{ verticalAlign: 'middle' }} /> Open Test Email (Ethereal)
              </a>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <Link to="/forgot-password" style={{ fontSize: '0.82rem', marginBottom: 6 }}>
                Forgot password?
              </Link>
            </div>
            <div className="input-wrap">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? (
              <>
                <Lock size={17} /> Signing in...
              </>
            ) : (
              <>
                <LogIn size={17} /> Sign in
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          Don&apos;t have an account? <Link to="/signup">Create one</Link>
        </div>

        <div
          style={{
            marginTop: 20,
            padding: 14,
            borderRadius: 12,
            background: 'var(--surface-elevated)',
            border: '1px solid var(--border)',
            fontSize: '0.84rem',
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--primary-deep)' }}>
            Demo Accounts (Verified)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span>
                <strong>User:</strong> <code>demo@authvault.com</code> / <code>demo1234</code>
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setEmail('demo@authvault.com');
                  setPassword('demo1234');
                  setError('');
                }}
              >
                Use
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span>
                <strong>Admin:</strong> <code>admin@authvault.com</code> / <code>admin1234</code>
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setEmail('admin@authvault.com');
                  setPassword('admin1234');
                  setError('');
                }}
              >
                Use
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
