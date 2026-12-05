import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FiGrid,
  FiUsers,
  FiShoppingBag,
  FiTag,
  FiLayers,
  FiLogOut,
  FiExternalLink,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar admin-sidebar">
        <div className="sidebar-brand">
          <Link to="/" className="brand-logo">
            <span className="brand-mark">FF</span>
            <span className="brand-text">FoodFlow</span>
          </Link>
          <span className="role-pill admin-pill">Platform Admin</span>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/admin/dashboard">
            <FiGrid size={17} /> Dashboard
          </NavLink>
          <NavLink to="/admin/restaurants">
            <FiLayers size={17} /> Restaurants
          </NavLink>
          <NavLink to="/admin/users">
            <FiUsers size={17} /> Users
          </NavLink>
          <NavLink to="/admin/orders">
            <FiShoppingBag size={17} /> Orders
          </NavLink>
          <NavLink to="/admin/catalog">
            <FiTag size={17} /> Categories & Promos
          </NavLink>
          <NavLink to="/" end>
            <FiExternalLink size={17} /> Storefront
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
        <header className="dashboard-topbar">
          <div className="topbar-mobile-brand">
            <span>Admin Control Center</span>
          </div>
          <div className="topbar-links-mobile">
            <NavLink to="/admin/dashboard">Dashboard</NavLink>
            <NavLink to="/admin/restaurants">Restaurants</NavLink>
            <NavLink to="/admin/users">Users</NavLink>
            <NavLink to="/admin/orders">Orders</NavLink>
            <NavLink to="/admin/catalog">Catalog</NavLink>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>
        <div className="dashboard-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
