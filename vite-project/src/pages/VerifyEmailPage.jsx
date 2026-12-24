import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, MailCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function VerifyEmailPage() {
  const { verifyEmail } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState(token ? 'verifying' : 'error');
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Missing verification token in URL.'
  );

  useEffect(() => {
    if (!token) return undefined;
    let active = true;

    async function runVerification() {
      try {
        const data = await verifyEmail(token);
        if (active) {
          setStatus('success');
          setMessage(data.message || 'Email verified successfully!');
        }
      } catch (err) {
        if (active) {
          setStatus('error');
          setMessage(err.message || 'Verification link is invalid or has expired.');
        }
      }
    }

    runVerification();
    return () => {
      active = false;
    };
  }, [token, verifyEmail]);

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="brand-header">
          <div className="brand-icon">
            {status === 'success' ? <MailCheck size={22} /> : <ShieldCheck size={22} />}
          </div>
          <span className="brand-title">Email Verification</span>
        </div>

        {status === 'verifying' && <p className="auth-subtitle">{message}</p>}

        {status === 'success' && (
          <div className="alert alert-success" role="status">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{message}</span>
          </div>
        )}

        {status === 'error' && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{message}</span>
          </div>
        )}

        <Link to="/login" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          Go to Sign In
        </Link>
      </div>
    </div>
  );
}
