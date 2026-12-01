import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { productsApi } from '../api/products';
import { readProducts, euro } from '../data/backend';
import { useCart } from '../context/CartContext';

export default function ShoeDetails() {
  const { id } = useParams();
  const location = useLocation();
  const cart = useCart();
  const [shoe, setShoe] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setShoe(null);
    setError('');
    setSelectedColor('');
    setQuantity(1);
    setFeedback(null);
    productsApi.list({ signal: controller.signal }).then(readProducts).then(shoes => {
      if (controller.signal.aborted) return;
      const found = shoes.find(item => String(item.id) === id);
      setShoe(found ?? null);
      setStatus(found ? 'ready' : 'missing');
    }).catch(err => {
      if (!controller.signal.aborted) { setError(err.message); setStatus('error'); }
    });
    return () => controller.abort();
  }, [id]);

  async function add() {
    if (!shoe || adding || cart.status !== 'ready' || cart.busy || cart.needsRefresh || !selectedColor
      || !Number.isInteger(quantity) || quantity < 1 || quantity > shoe.stock) return;
    setAdding(true);
    setFeedback(null);
    try { setFeedback(await cart.addItem(shoe.id, quantity)); }
    catch (err) { setFeedback({ ok: false, message: err.message }); }
    finally { setAdding(false); }
  }

  return <section className="container">
    <Link to="/shoes" className="btn btn-outline-secondary mb-4">Back to shopping</Link>
    {status === 'loading' && <p role="status">Loading shoe…</p>}
    {status === 'error' && <p className="text-danger" role="alert">{error}</p>}
    {status === 'missing' && <p>Shoe not found.</p>}
    {status === 'ready' && <>
      <h1>{shoe.name}</h1>
      <h2 className="text-primary">{euro.format(shoe.price)}</h2>
      <hr />
      <p><strong>Brand:</strong> {shoe.brand}</p>
      <p><strong>Category:</strong> {shoe.category}</p>
      <p><strong>Available colors:</strong> {shoe.colors.join(', ') || 'Not specified'}</p>
      <p><strong>Availability:</strong> {shoe.stock > 0 ? `${shoe.stock} in stock` : 'Out of stock'}</p>
      <div className="mb-3">
        <label htmlFor="shoe-color" className="form-label">Choose color</label>
        <select id="shoe-color" className="form-select" value={selectedColor}
          onChange={event => setSelectedColor(event.target.value)} disabled={shoe.stock <= 0}>
          <option value="">Select a color</option>
          {shoe.colors.map(color => <option key={color} value={color}>{color}</option>)}
        </select>
      </div>
      <div className="mb-3">
        <label htmlFor="shoe-quantity" className="form-label">Quantity</label>
        <input id="shoe-quantity" type="number" className="form-control" min="1" max={shoe.stock} step="1"
          value={quantity} disabled={shoe.stock <= 0}
          onChange={event => setQuantity(Number(event.target.value))} />
      </div>
      {cart.authStatus !== 'authenticated'
        ? <Link className="btn btn-primary mt-3" to="/login" state={{ from: { pathname: location.pathname } }}>Log in to add to cart</Link>
        : <button type="button" className="btn btn-primary mt-3" onClick={add}
          disabled={!selectedColor || !Number.isInteger(quantity) || quantity < 1 || quantity > shoe.stock || adding || cart.status !== 'ready' || cart.busy || cart.needsRefresh}>
          {adding ? 'Adding…' : 'Add to cart'}
        </button>}
      {feedback && <p role={feedback.ok ? 'status' : 'alert'}>{feedback.message}{feedback.ok && <> <Link to="/cart">View cart</Link></>}</p>}
    </>}
  </section>;
}
