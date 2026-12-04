import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div className="brand-logo footer-brand">
            <span className="brand-mark">FF</span>
            <span className="brand-text">FoodFlow</span>
          </div>
          <p className="footer-desc">
            Connecting hungry customers with local restaurants through fast ordering,
            live status tracking, and modern kitchen management.
          </p>
        </div>

        <div>
          <h4>Explore</h4>
          <ul>
            <li>
              <Link to="/restaurants">All Restaurants</Link>
            </li>
            <li>
              <Link to="/restaurants?sort=topRated">Top Rated</Link>
            </li>
            <li>
              <Link to="/restaurants?sort=fastest">Fastest Delivery</Link>
            </li>
            <li>
              <Link to="/cart">Your Cart</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4>Partners & Portals</h4>
          <ul>
            <li>
              <Link to="/register">Partner with FoodFlow</Link>
            </li>
            <li>
              <Link to="/login">Restaurant Login</Link>
            </li>
            <li>
              <Link to="/orders">Track My Order</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">
          <span>© {new Date().getFullYear()} FoodFlow Platform. Built with MERN Stack.</span>
        </div>
      </div>
    </footer>
  );
}
