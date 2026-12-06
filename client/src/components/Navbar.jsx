import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  FiMapPin,
  FiShoppingBag,
  FiUser,
  FiLogOut,
  FiMenu,
  FiX,
} from 'react-icons/fi';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import NotificationBell from './NotificationBell';

const CITIES = ['All Cities', 'Ahmedabad', 'Mumbai', 'Bengaluru', 'Pune', 'Delhi'];

export default function Navbar() {
  const { user, logout, deliveryCity, updateDeliveryCity } = useAuth();
  const { totalItemsCount, setIsDrawerOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="navbar-left">
          <Link to="/" className="brand-logo" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark">FF</span>
            <span className="brand-text">FoodFlow</span>
          </Link>

          <div className="location-picker" title="Select delivery city">
            <FiMapPin size={15} className="location-icon" />
            <select
              value={deliveryCity}
              onChange={(e) => updateDeliveryCity(e.target.value)}
              aria-label="Delivery city"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <FiX size={22} /> : <FiMenu size={22} />}
        </button>

        <nav className={`navbar-links ${mobileOpen ? 'open' : ''}`}>
          <NavLink to="/" end onClick={() => setMobileOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/restaurants" onClick={() => setMobileOpen(false)}>
            Restaurants
          </NavLink>

          {user?.role === 'customer' && (
            <>
              <NavLink to="/orders" onClick={() => setMobileOpen(false)}>
                Orders
              </NavLink>
              <NavLink to="/profile" onClick={() => setMobileOpen(false)}>
                Profile
              </NavLink>
            </>
          )}

          {user?.role === 'restaurant' && (
            <NavLink to="/restaurant/dashboard" onClick={() => setMobileOpen(false)}>
              Restaurant Portal
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin/dashboard" onClick={() => setMobileOpen(false)}>
              Admin Dashboard
            </NavLink>
          )}

          <div className="navbar-actions">
            {(!user || user.role === 'customer' || user.role === 'admin') && (
              <button
                type="button"
                className="cart-pill-btn"
                onClick={() => {
                  setMobileOpen(false);
                  setIsDrawerOpen(true);
                }}
              >
                <FiShoppingBag size={16} />
                <span>Cart</span>
                {totalItemsCount > 0 && (
                  <span className="cart-count-badge">{totalItemsCount}</span>
                )}
              </button>
            )}

            {user ? (
              <div className="user-chip-group">
                <NotificationBell />
                <Link
                  to={
                    user.role === 'restaurant'
                      ? '/restaurant/profile'
                      : user.role === 'admin'
                      ? '/admin/dashboard'
                      : '/profile'
                  }
                  className="user-chip"
                  onClick={() => setMobileOpen(false)}
                >
                  <FiUser size={15} />
                  <span>{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleLogout}
                  title="Logout"
                >
                  <FiLogOut size={15} />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="auth-nav-btns">
                <Link
                  to="/login"
                  className="btn btn-outline btn-sm"
                  onClick={() => setMobileOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary btn-sm"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
