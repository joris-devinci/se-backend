import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Account from './pages/Account';
import ProtectedRoute from './components/ProtectedRoute';
import BrowseShoes from './pages/BrowseShoes';
import ShoeDetails from './pages/ShoeDetails';
import MyOrders from './pages/MyOrders';
import MyCart from './pages/MyCart';
import Checkout from './pages/Checkout';
import { CartProvider } from './context/CartContext';

export default function App() {
  return (
    <CartProvider>
      <Navbar />
      <main id="main-content" className="container page-container">
        <Routes>
          <Route path="/" element={<Navigate to="/shoes" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/account" element={<Account />} />
            <Route path="/account/orders" element={<MyOrders />} />
            <Route path="/cart" element={<MyCart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/profile" element={<Navigate to="/account" replace />} />
            <Route path="/profile/orders" element={<Navigate to="/account/orders" replace />} />
          </Route>
          <Route path="/shoes" element={<BrowseShoes />} />
          <Route path="/shoes/:id" element={<ShoeDetails />} />
          <Route path="*" element={<Navigate to="/shoes" replace />} />
        </Routes>
      </main>
      <footer className="store-footer">
        <div className="container d-flex flex-wrap justify-content-between gap-2">
          <span>Shoe Store / A good day starts here.</span>
        </div>
      </footer>
    </CartProvider>
  );
}
