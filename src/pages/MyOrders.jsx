import { Link } from 'react-router-dom';
export default function MyOrders() {
  return <div className="profile-page orders-page">
    <header className="profile-page-heading d-flex flex-wrap align-items-end justify-content-between gap-3">
      <h1>My orders<span className="heading-dot">.</span></h1><Link className="profile-back-link" to="/account">← Back to account</Link>
    </header><section className="cart-empty"><h2>Orders are not available yet</h2><p>Order history will appear here when ordering is available.</p>
      <Link className="btn hero-button" to="/shoes">Browse shoes</Link></section>
  </div>;
}
