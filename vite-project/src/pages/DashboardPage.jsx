import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  Shield,
  ShieldCheck,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

function formatCountdown(ms) {
  if (!ms || ms <= 0) return 'Expired';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

export default function DashboardPage() {
  const { user, expiresAt, issuedAt, logout, apiRequest } = useAuth();
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [remainingMs, setRemainingMs] = useState(() => (expiresAt ? expiresAt - Date.now() : 0));

  const [adminStats, setAdminStats] = useState(null);
  const [adminError, setAdminError] = useState('');
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      try {
        const data = await apiRequest('/api/dashboard');
        if (active) {
          setDashboardData(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load dashboard.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [apiRequest]);

  useEffect(() => {
    if (!expiresAt) return undefined;
    const interval = setInterval(() => {
      setRemainingMs(expiresAt - Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleFetchAdminStats = async () => {
    setAdminError('');
    setLoadingAdmin(true);
    try {
      const data = await apiRequest('/api/admin/stats');
      setAdminStats(data);
    } catch (err) {
      setAdminStats(null);
      setAdminError(err.message || 'Access denied.');
    } finally {
      setLoadingAdmin(false);
    }
  };

  const profile = dashboardData?.user || user;
  const sessionInfo = dashboardData?.session || { issuedAt, expiresAt };
  const permissions = dashboardData?.permissions || [];

  return (
    <div className="dashboard-shell">
      <header className="topbar">
        <div className="brand-header" style={{ marginBottom: 0 }}>
          <div className="brand-icon">
            <ShieldCheck size={20} />
          </div>
          <span className="brand-title">AuthVault Dashboard</span>
        </div>

        <div className="topbar-right">
          <span className={`badge ${profile?.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
            {profile?.role || 'user'}
          </span>
          <button type="button" className="btn btn-danger" onClick={handleLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="welcome-banner">
          <h1>{dashboardData?.message || `Welcome back, ${profile?.name || 'User'}!`}</h1>
          <p>This route is protected by JWT authentication middleware on Express.</p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="card">Loading your protected dashboard...</div>
        ) : (
          <>
            <div className="cards-grid">
              <section className="card">
                <div className="card-header">
                  <h2 className="card-title">
                    <UserIcon size={18} /> User Information
                  </h2>
                  <span className={`badge ${profile?.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                    {profile?.role}
                  </span>
                </div>

                <div className="info-list">
                  <div className="info-row">
                    <span className="info-label">Full Name</span>
                    <span className="info-value">{profile?.name}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Email</span>
                    <span className="info-value">{profile?.email}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Email Status</span>
                    <span className="info-value" style={{ color: '#6ee7b7' }}>
                      <CheckCircle2 size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {profile?.isVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">User ID</span>
                    <span className="info-value mono">{profile?.id}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Member Since</span>
                    <span className="info-value">
                      {profile?.createdAt ? new Date(profile.createdAt).toLocaleString() : '—'}
                    </span>
                  </div>
                </div>
              </section>

              <section className="card">
                <div className="card-header">
                  <h2 className="card-title">
                    <KeyRound size={18} /> JWT Session &amp; Expiration
                  </h2>
                  <span className="badge badge-active">
                    <Clock size={12} /> {formatCountdown(remainingMs)}
                  </span>
                </div>

                <div className="info-list">
                  <div className="info-row">
                    <span className="info-label">Token Status</span>
                    <span className="info-value" style={{ color: '#6ee7b7' }}>
                      Verified &amp; Active
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Issued At</span>
                    <span className="info-value">
                      {sessionInfo?.issuedAt ? new Date(sessionInfo.issuedAt).toLocaleString() : '—'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Expires At</span>
                    <span className="info-value">
                      {sessionInfo?.expiresAt ? new Date(sessionInfo.expiresAt).toLocaleString() : '—'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Time Remaining</span>
                    <span className="info-value mono">{formatCountdown(remainingMs)}</span>
                  </div>
                </div>
              </section>
            </div>

            <section className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Shield size={18} /> Role-Based Authorization
                </h2>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleFetchAdminStats}
                  disabled={loadingAdmin}
                >
                  <Users size={16} /> {loadingAdmin ? 'Checking...' : 'Test Admin Endpoint (/api/admin/stats)'}
                </button>
              </div>

              <div className="pill-list">
                {permissions.map((perm) => (
                  <span key={perm} className="pill mono">
                    {perm}
                  </span>
                ))}
              </div>

              {adminError && (
                <div className="alert alert-error" role="alert" style={{ marginBottom: 0 }}>
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    <strong>403 Forbidden:</strong> {adminError}
                  </span>
                </div>
              )}

              {adminStats && (
                <div>
                  <div className="alert alert-success">
                    <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>
                      Admin authorization verified. Total registered users: <strong>{adminStats.totalUsers}</strong>
                    </span>
                  </div>

                  <table className="users-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminStats.recentUsers.map((u) => (
                        <tr key={u.id}>
                          <td>{u.name}</td>
                          <td>{u.email}</td>
                          <td>
                            <span className={`badge ${u.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                              {u.role}
                            </span>
                          </td>
                          <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
