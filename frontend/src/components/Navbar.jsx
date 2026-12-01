import { useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../auth/AuthContext';
import { authApi } from '../api/auth';

export default function Navbar() {
  const { itemCount } = useCart();
  const { status, clearSession } = useAuth();
  const navigate = useNavigate();
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const loggingOut = useRef(false);

  async function logout() {
    if (loggingOut.current) return;
    loggingOut.current = true;
    setLogoutBusy(true);
    setLogoutError('');
    try {
      await authApi.logout({ protectedRequest: true });
      clearSession();
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(`Logout failed. ${error.message}`);
    } finally {
      loggingOut.current = false;
      setLogoutBusy(false);
    }
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <nav className="navbar store-navbar" aria-label="Main navigation">
        <div className="container gap-3">
          <Link className="navbar-brand d-flex align-items-center gap-2" to="/shoes">
            <span className="brand-mark" aria-hidden="true">s.</span>Shoe Store
          </Link>
          <div className="navbar-nav flex-row align-items-center gap-4">
            <NavLink className="nav-link browse-nav" to="/shoes">Browse shoes</NavLink>
            <NavLink className="nav-link browse-nav cart-nav" to="/cart">
              My cart{itemCount > 0 && <span className="cart-nav-count" aria-label={`${itemCount} ${itemCount === 1 ? 'pair' : 'pairs'} in cart`}>{itemCount}</span>}
            </NavLink>
            <NavLink className="nav-link browse-nav" to="/account">Account</NavLink>
            {status === 'authenticated' ? (
              <button type="button" className="nav-link login-nav border-0 bg-transparent"
                disabled={logoutBusy} onClick={logout}>
                {logoutBusy ? 'Logging out…' : 'Logout'}
              </button>
            ) : status === 'loading' ? (
              <span className="nav-link" role="status">Checking session…</span>
            ) : (
            <NavLink className="nav-link login-nav" to="/login">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg>
              <span>Login</span>
            </NavLink>
            )}
          </div>
        </div>
      </nav>
      {logoutError && <p className="container alert alert-danger mt-3" role="alert">{logoutError}</p>}
    </>
  );
}
