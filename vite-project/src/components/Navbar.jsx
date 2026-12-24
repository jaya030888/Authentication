import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, LogOut, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="topbar">
      <Link to={isAuthenticated ? '/dashboard' : '/login'} className="brand-header" style={{ marginBottom: 0, textDecoration: 'none' }}>
        <div className="brand-icon">
          <ShieldCheck size={20} />
        </div>
        <span className="brand-title">AuthVault</span>
      </Link>

      <nav className="topbar-right" aria-label="Primary navigation">
        {isAuthenticated ? (
          <>
            {user && (
              <span className={`badge ${user.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                {user.role}
              </span>
            )}
            <button
              type="button"
              className="btn btn-logout btn-sm"
              onClick={handleLogout}
              title="Log out of your account"
            >
              <LogOut size={15} /> Log Out
            </button>
          </>
        ) : (
          <>
            <Link
              to="/signup"
              className={`btn btn-outline btn-sm ${location.pathname === '/signup' ? 'btn-active-nav' : ''}`}
              style={{ textDecoration: 'none' }}
            >
              <UserPlus size={15} /> Sign Up
            </Link>
            <Link
              to="/login"
              className={`btn btn-aqua btn-sm ${location.pathname === '/login' ? 'btn-active-nav' : ''}`}
              style={{ textDecoration: 'none' }}
            >
              <LogIn size={15} /> Log In
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
