import { Link, NavLink } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { itemCount } = useCart();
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
            <NavLink className="nav-link login-nav" to="/login">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg>
              <span>Login</span>
            </NavLink>
          </div>
        </div>
      </nav>
    </>
  );
}
