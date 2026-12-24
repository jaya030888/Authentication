import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ExternalLink, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await forgotPassword(email);
      setResult({
        message: data.message,
        previewUrl: data.emailPreviewUrl,
      });
    } catch (err) {
      setError(err.message || 'Could not send reset email.');
    } finally {
      setSubmitting(false);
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

        <h1 className="auth-heading">Forgot password</h1>
        <p className="auth-subtitle">
          Enter your account email and we&apos;ll send you a password reset link via Nodemailer.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="alert alert-success" role="status" style={{ flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{result.message}</span>
            </div>
            {result.previewUrl && (
              <a href={result.previewUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.85rem' }}>
                <ExternalLink size={14} style={{ verticalAlign: 'middle' }} /> Open Test Email (Ethereal)
              </a>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="forgot-email">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <Mail size={17} /> {submitting ? 'Sending link...' : 'Send reset link'}
          </button>
        </form>

        <div className="auth-footer">
          Remembered your password? <Link to="/login">Back to Sign In</Link>
        </div>
      </div>
    </div>
  );
}
