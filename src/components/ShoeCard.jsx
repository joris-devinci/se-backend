import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import QuantityControl from './QuantityControl';
import { useCart } from '../context/CartContext';
import { euro } from '../data/backend';

export default function ShoeCard({ shoe, selection = {}, onSelectionChange }) {
  const cart = useCart();
  const location = useLocation();
  const [feedback, setFeedback] = useState(null);
  const [adding, setAdding] = useState(false);
  const quantity = Math.min(selection.quantity ?? 0, shoe.stock, 2147483647);
  const canAdd = cart.status === 'ready' && !cart.busy && !cart.needsRefresh;
  async function add() {
    if (adding || !canAdd || quantity < 1) return;
    setAdding(true);
    setFeedback(null);
    const result = await cart.addItem(shoe.id, quantity);
    setFeedback(result);
    if (result.ok) onSelectionChange({ quantity: 0 });
    setAdding(false);
  }
  return <article className="card shoe-card h-100" aria-labelledby={`shoe-${shoe.id}`}>
    <div className="card-body d-flex flex-column">
      <p className="shoe-brand">{shoe.brand}{shoe.category ? ` / ${shoe.category}` : ''}</p>
      <div className="d-flex justify-content-between align-items-start gap-2">
        <h2 id={`shoe-${shoe.id}`} className="card-title"><Link to={`/shoes/${shoe.id}`}>{shoe.name}</Link></h2><p className="shoe-price">{euro.format(shoe.price)}</p>
      </div>
      <p className="stock-status">{shoe.stock > 0 ? `${shoe.stock} in stock` : 'Out of stock'}</p>
      <div className="shoe-options mt-auto">
        <div><span className="shoe-option-label">Available colors</span><p className="shoe-colors">{shoe.colors.join(', ') || 'Not specified'}</p></div>
        <div><span className="shoe-option-label" id={`shoe-quantity-label-${shoe.id}`}>Quantity</span>
          <QuantityControl name={shoe.name} quantity={quantity} labelId={`shoe-quantity-label-${shoe.id}`} max={Math.min(shoe.stock, 2147483647)} disabled={adding}
            onChange={value => { setFeedback(null); onSelectionChange({ quantity: value }); }} />
        </div>
      </div>
      {quantity >= 1 && (cart.authStatus !== 'authenticated'
        ? <Link className="btn hero-button shoe-add-to-cart" to="/login" state={{ from: { pathname: location.pathname, search: location.search } }}>Log in to add to cart</Link>
        : <button type="button" className="btn hero-button shoe-add-to-cart" disabled={!canAdd || adding} onClick={add}>
          {adding ? 'Adding…' : 'Add to cart'}<span className="visually-hidden"> for {shoe.name}</span>
        </button>)}
      {cart.authStatus === 'authenticated' && quantity > 0 && !canAdd && !adding && <p className="shoe-cart-feedback">
        {cart.status === 'loading' ? 'Loading your cart…' : <>Your cart needs attention. <Link to="/cart">Open cart</Link></>}
      </p>}
      {feedback && <p className={`shoe-cart-feedback ${feedback.ok ? '' : 'has-error'}`} role={feedback.ok ? 'status' : 'alert'}>
        {feedback.message}{feedback.ok && <> <Link to="/cart">View cart</Link></>}
      </p>}
    </div>
  </article>;
}
