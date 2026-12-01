import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function ProtectedRoute() {
  const { status, error, checkSession } = useAuth();
  const location = useLocation();
  const loginLink = <Link className="btn hero-button" to="/login" state={{ from: {
    pathname: location.pathname, search: location.search, hash: location.hash, state: location.state,
  } }}>Go to login</Link>;
  if (status === 'loading') return <p role="status">Checking your session…</p>;
  if (status === 'error') return (
    <div className="alert alert-warning">
      <h1 className="h3">Login required</h1>
      <p>We could not verify your session. Please log in to continue.</p>
      <p role="alert">{error}</p>
      <button className="btn btn-outline-dark" onClick={checkSession}>Retry session check</button>
      <div className="mt-3">{loginLink}</div>
    </div>
  );
  if (status !== 'authenticated') return (
    <section className="cart-empty" aria-labelledby="account-login-required-title">
      <h1 id="account-login-required-title" className="h3">Login required</h1>
      <p>You need to log in to view this page.</p>
      {loginLink}
    </section>
  );
  return <Outlet />;
}
