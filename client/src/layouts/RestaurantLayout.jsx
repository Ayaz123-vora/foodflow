import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FiHome,
  FiGrid,
  FiBookOpen,
  FiClipboard,
  FiSettings,
  FiLogOut,
  FiExternalLink,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/NotificationBell';

export default function RestaurantLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <div className="sidebar-brand">
          <Link to="/" className="brand-logo">
            <span className="brand-mark">FF</span>
            <span className="brand-text">FoodFlow</span>
          </Link>
          <span className="role-pill">Restaurant Partner</span>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/restaurant/dashboard">
            <FiGrid size={17} /> Dashboard
          </NavLink>
          <NavLink to="/restaurant/orders">
            <FiClipboard size={17} /> Orders
          </NavLink>
          <NavLink to="/restaurant/menu">
            <FiBookOpen size={17} /> Menu Items
          </NavLink>
          <NavLink to="/restaurant/profile">
            <FiSettings size={17} /> Restaurant Profile
          </NavLink>
          <NavLink to="/" end>
            <FiExternalLink size={17} /> Browse Storefront
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
          <button type="button" className="btn btn-outline btn-sm btn-full" onClick={handleLogout}>
            <FiLogOut size={15} /> Logout
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar always-visible">
          <div className="topbar-mobile-brand">
            <FiHome size={16} />
            <span>Restaurant Kitchen Portal</span>
          </div>
          <div className="topbar-right-group">
            <div className="topbar-links-mobile">
              <NavLink to="/restaurant/dashboard">Dashboard</NavLink>
              <NavLink to="/restaurant/orders">Orders</NavLink>
              <NavLink to="/restaurant/menu">Menu</NavLink>
              <NavLink to="/restaurant/profile">Profile</NavLink>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </div>
            <NotificationBell />
          </div>
        </header>
        <div className="dashboard-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
