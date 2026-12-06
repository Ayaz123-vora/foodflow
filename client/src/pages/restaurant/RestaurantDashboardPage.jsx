import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationContext';
import { formatCurrency } from '../../utils/formatters';

export default function RestaurantDashboardPage() {
  const { showToast } = useToast();
  const { subscribeOrderEvents } = useNotifications();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/restaurant');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    return subscribeOrderEvents(() => {
      loadDashboard();
    });
  }, [subscribeOrderEvents]);

  const handleToggleOpen = async () => {
    if (!data?.data?.restaurant) return;
    const rest = data.data.restaurant;
    setToggling(true);
    try {
      const res = await api.patch(`/restaurants/${rest._id}`, {
        isOpen: !rest.isOpen,
      });
      setData((prev) => ({
        ...prev,
        data: { ...prev.data, restaurant: res.data.data },
      }));
      showToast(
        `Restaurant is now ${res.data.data.isOpen ? 'Open' : 'Closed'}`,
        'success'
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <div className="loading-box">Loading restaurant dashboard...</div>;
  if (error) return <div className="error-box">{error}</div>;

  if (!data?.hasRestaurant || !data?.data) {
    return (
      <div className="empty-box large-empty">
        <h2>Welcome to FoodFlow Partner Portal</h2>
        <p>You haven't set up your restaurant profile yet. Create one to start receiving orders.</p>
        <Link to="/restaurant/profile" className="btn btn-primary">
          Create Restaurant Profile
        </Link>
      </div>
    );
  }

  const stats = data.data;
  const rest = stats.restaurant;
  const maxDailySales = Math.max(
    1,
    ...(stats.dailySales || []).map((d) => d.sales || 0)
  );

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1>{rest.name}</h1>
          <p className="muted-text">
            {rest.cuisineTypes?.join(' • ')} • {rest.city}
          </p>
        </div>
        <div className="dash-header-actions">
          <span
            className={`open-pill inline ${rest.isOpen ? 'is-open' : 'is-closed'}`}
          >
            {rest.isOpen ? 'Accepting Orders' : 'Closed'}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={toggling}
            onClick={handleToggleOpen}
          >
            {rest.isOpen ? 'Close Kitchen' : 'Open Kitchen'}
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Today's Orders</span>
          <strong className="kpi-value">{stats.todayOrders}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Pending Orders</span>
          <strong className="kpi-value">{stats.pendingOrders}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">In Preparation / Delivery</span>
          <strong className="kpi-value">{stats.preparingOrders}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Completed Orders</span>
          <strong className="kpi-value">{stats.completedOrders}</strong>
        </div>
        <div className="kpi-card highlight">
          <span className="kpi-label">Total Sales</span>
          <strong className="kpi-value">{formatCurrency(stats.totalSales)}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Avg Order Value</span>
          <strong className="kpi-value">
            {formatCurrency(stats.averageOrderValue)}
          </strong>
        </div>
      </div>

      <div className="dashboard-two-col">
        <div className="card-panel">
          <h3>Last 7 Days Sales</h3>
          {stats.dailySales?.length === 0 ? (
            <p className="muted-text">No sales recorded in the last 7 days.</p>
          ) : (
            <div className="bar-chart-list">
              {stats.dailySales.map((day) => (
                <div key={day._id} className="bar-chart-row">
                  <span className="bar-label">{day._id}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.max(8, (day.sales / maxDailySales) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="bar-value">
                    {formatCurrency(day.sales)} ({day.orders})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-panel">
          <div className="section-head-sm">
            <h3>Popular Food Items</h3>
            <Link to="/restaurant/menu" className="link-arrow">
              Manage Menu
            </Link>
          </div>
          {stats.topFoodItems?.length === 0 ? (
            <p className="muted-text">No item sales yet.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dish</th>
                  <th>Qty Sold</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {stats.topFoodItems.map((item) => (
                  <tr key={item._id}>
                    <td>{item.name}</td>
                    <td>{item.totalQuantity}</td>
                    <td>{formatCurrency(item.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
