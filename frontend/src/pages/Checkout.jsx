import { Link } from 'react-router-dom';
export default function Checkout() {
  return <section className="cart-empty"><h1 className="h3">Checkout is not available yet</h1>
    <p>You can continue managing your cart.</p><Link className="btn hero-button" to="/cart">Back to cart</Link></section>;
}
