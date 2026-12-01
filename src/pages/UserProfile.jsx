import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { authApi } from '../api/auth';
import { usersApi } from '../api/users';
import { accountName, readUser, userIdOf } from '../data/backend';

export default function UserProfile() {
  const { user, clearSession } = useAuth();
  const ownerId = userIdOf(user);
  const [details, setDetails] = useState({ status: 'loading', user: null, error: '' });
  const [reload, setReload] = useState(0);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const loggingOut = useRef(false);
  const navigate = useNavigate();
  useEffect(() => {
    if (!ownerId) return;
    const controller = new AbortController();
    setDetails({ status: 'loading', user: null, error: '' });
    usersApi.get(ownerId, { signal: controller.signal, protectedRequest: true }).then(data => readUser(data, ownerId)).then(data => {
      if (!controller.signal.aborted) setDetails({ status: 'ready', user: data, error: '' });
    }).catch(error => {
      if (!controller.signal.aborted) setDetails({ status: 'error', user: null, error: error.message });
    });
    return () => controller.abort();
  }, [ownerId, reload]);
  async function logout() {
    if (loggingOut.current) return;
    loggingOut.current = true; setLogoutBusy(true); setLogoutError('');
    try {
      await authApi.logout({ protectedRequest: true });
      clearSession(); navigate('/login', { replace: true });
    } catch (error) { setLogoutError(`Logout failed. ${error.message}`); }
    finally { loggingOut.current = false; setLogoutBusy(false); }
  }
  const name = accountName(details.user || user);
  return <div className="profile-page">
    <header className="profile-page-heading d-flex flex-wrap align-items-end justify-content-between gap-3">
      <h1>My account<span className="heading-dot">.</span></h1>
      <div className="d-flex flex-wrap align-items-center gap-3"><Link className="profile-back-link" to="/shoes">Continue browsing ↗</Link>
        <button className="btn profile-discard-button" disabled={logoutBusy} onClick={logout}>{logoutBusy ? 'Logging out…' : 'Logout'}</button>
      </div>
    </header>
    {logoutError && <p className="alert alert-danger" role="alert">{logoutError}</p>}
    <div className="profile-layout">
      <aside className="profile-sidebar" aria-label="Profile summary"><div className="profile-summary card">
        <div className="profile-avatar" aria-hidden="true"><span>{name.trim().split(/ +/).slice(0, 2).map(word => [...word][0]).join('').toUpperCase()}</span></div>
        <h2>{name}</h2><p>{user.email}</p>
      </div></aside>
      <div className="profile-main">
        <Link className="card profile-orders-link" to="/account/orders"><div className="profile-section-heading"><h2>My orders</h2></div><span className="profile-orders-arrow" aria-hidden="true">→</span></Link>
        <section className="card profile-details-card" aria-labelledby="personal-details-title"><div className="profile-section-heading"><h2 id="personal-details-title">Personal details</h2></div>
          {!ownerId ? <p role="alert">Your account response is missing a valid user ID.</p> : details.status === 'loading' ? <p role="status">Loading account details…</p>
            : details.status === 'error' ? <div role="alert"><p>{details.error}</p><button className="btn btn-outline-dark" onClick={() => setReload(value => value + 1)}>Retry</button></div>
            : <dl className="profile-account-details"><div><dt>Name</dt><dd>{details.user.name}</dd></div><div><dt>Email</dt><dd>{details.user.email}</dd></div>
              <div><dt>Postcode</dt><dd>{user.postcode || '—'}</dd></div><div><dt>House number</dt><dd>{user.house_number || '—'}</dd></div></dl>}
          <p className="profile-input-help mb-0">Profile editing is not available yet.</p>
        </section>
      </div>
    </div>
  </div>;
}
