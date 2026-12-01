import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import QuantityControl from '../components/QuantityControl';
import { useCart } from '../context/CartContext';
import { euro, lineTotalCents } from '../data/backend';

export default function MyCart() {
  const cart = useCart();
  const [feedback, setFeedback] = useState(null);
  const selectAllInput = useRef(null);
  const eligibleCount = cart.items.filter(item => item.amount > 0).length;
  const allSelected = eligibleCount > 0 && cart.selectedItems.length === eligibleCount;
  useEffect(() => {
    if (selectAllInput.current) selectAllInput.current.indeterminate = cart.selectedItems.length > 0 && !allSelected;
  }, [cart.selectedItems.length, allSelected]);
  async function change(action, id) { setFeedback(null); setFeedback(await action(id)); }
  const disabled = cart.busy || cart.needsRefresh || cart.status !== 'ready';
  return <div className="profile-page cart-page">
    <header className="profile-page-heading d-flex flex-wrap align-items-end justify-content-between gap-3">
      <h1>My cart<span className="heading-dot">.</span></h1>
      <Link className="profile-back-link" to="/shoes">Continue browsing <span aria-hidden="true">↗</span></Link>
    </header>
    {!cart.ownerId ? <div className="alert alert-warning" role="alert">Your account response is missing a valid user ID. Cart access is unavailable.</div>
      : cart.status === 'loading' || cart.status === 'idle' ? <p role="status">Loading your cart…</p>
      : <>
        {cart.error && <div className="alert alert-warning" role="alert"><p>{cart.error}</p>
          {cart.needsRefresh && <p>Please refresh to check the saved cart before making another change.</p>}
          <button className="btn btn-outline-dark" disabled={cart.busy} onClick={() => { setFeedback(null); cart.refresh(); }}>Refresh cart</button>
        </div>}
        {feedback && !cart.error && <p className={`cart-feedback ${feedback.ok ? '' : 'has-error'}`} role={feedback.ok ? 'status' : 'alert'}>{feedback.message}</p>}
        {cart.status === 'ready' && (cart.items.length === 0 ? <section className="cart-empty" aria-labelledby="empty-cart-title">
          <h2 id="empty-cart-title">Your cart is empty</h2><p>Find a pair you like and add it here.</p>
          <Link className="btn hero-button" to="/shoes">Browse shoes</Link>
        </section> : <div className="cart-layout" aria-busy={cart.busy}>
          <section aria-labelledby="cart-items-title">
            <div className="cart-list-heading"><h2 id="cart-items-title">Your selection</h2>
              <label className="cart-select-all"><input ref={selectAllInput} className="form-check-input" type="checkbox" checked={allSelected} disabled={disabled || eligibleCount === 0}
                onChange={event => cart.selectAll(event.target.checked)} />Select all</label>
            </div>
            <div className="cart-item-list">{cart.items.map(item => <article className={`card cart-item cart-item-text ${cart.isSelected(item.id) ? 'is-selected' : ''}`} key={item.id} aria-label={item.shoeName}>
              <input className="form-check-input cart-item-select" type="checkbox" checked={item.amount > 0 && cart.isSelected(item.id)} disabled={disabled || item.amount === 0}
                aria-label={`Select ${item.shoeName}`} onChange={event => cart.selectItem(item.id, event.target.checked)} />
              <div className="cart-item-content"><h3>{item.shoeName}</h3><p className="cart-unit-price">{euro.format(item.shoePrice)} per pair</p>
                <div className="cart-item-actions"><QuantityControl name={item.shoeName} quantity={item.amount} min={1} disabled={disabled}
                  onChange={amount => change(amount > item.amount ? cart.increaseItem : cart.decreaseItem, item.id)} />
                  <button className="cart-remove" type="button" disabled={disabled} aria-label={`Remove ${item.shoeName}`} onClick={() => change(cart.removeItem, item.id)}>Remove</button>
                </div>
              </div><p className="cart-line-total"><span>Subtotal</span><strong>{euro.format(lineTotalCents(item) / 100)}</strong></p>
            </article>)}</div>
            <button className="clear-filters mt-3" disabled={cart.busy} onClick={() => { setFeedback(null); cart.refresh(); }}>Refresh cart</button>
          </section>
          <aside className="card cart-summary" aria-labelledby="cart-summary-title"><h2 id="cart-summary-title">Cart summary</h2>
            <dl className="cart-summary-details"><div><dt>Products selected</dt><dd>{cart.selectedItems.length}</dd></div>
              <div><dt>Quantity</dt><dd>{cart.selectedItemCount} {cart.selectedItemCount === 1 ? 'pair' : 'pairs'}</dd></div>
              <div className="cart-summary-total"><dt>Total</dt><dd>{euro.format(cart.selectedTotalCents / 100)}</dd></div>
            </dl><p className="text-secondary small mb-0">Pay processes every item in your cart.</p>
              {!allSelected && <p className="small">Select all items to pay for this cart.</p>}
              <button type="button" className="btn hero-button mt-3" disabled={disabled || !allSelected} onClick={() => change(cart.pay)}>{cart.busy ? 'Updating cart…' : 'Pay'}</button>
          </aside>
        </div>)}
      </>}
  </div>;
}
