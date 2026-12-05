import { useEffect, useState } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import { formatCurrency } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/admin')
      .then((res) => setStats(res.data.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-box">Loading platform analytics...</div>;
  if (error) return <div className="error-box">{error}</div>;
  if (!stats) return null;

  const maxDailySales = Math.max(
    1,
    ...(stats.dailyPerformance || []).map((d) => d.sales || 0)
  );

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1>Platform Overview</h1>
          <p className="muted-text">Real-time FoodFlow metrics computed from MongoDB aggregations</p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total Customers</span>
          <strong className="kpi-value">{stats.totalCustomers}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Restaurants</span>
          <strong className="kpi-value">
            {stats.totalRestaurants}{' '}
            <small className="muted-text">({stats.activeRestaurants} active)</small>
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Food Items</span>
          <strong className="kpi-value">{stats.totalFoodItems}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Total Orders</span>
          <strong className="kpi-value">{stats.totalOrders}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Today's Orders</span>
          <strong className="kpi-value">{stats.todayOrders}</strong>
        </div>
        <div className="kpi-card highlight">
          <span className="kpi-label">Total Platform Sales</span>
          <strong className="kpi-value">{formatCurrency(stats.totalSales)}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Pending / Active Orders</span>
          <strong className="kpi-value">{stats.pendingOrders}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Cancelled Orders</span>
          <strong className="kpi-value">{stats.cancelledOrders}</strong>
        </div>
      </div>

      <div className="dashboard-two-col">
        <div className="card-panel">
          <h3>Daily Orders & Sales (Last 7 Days)</h3>
          {stats.dailyPerformance?.length === 0 ? (
            <p className="muted-text">No recent order data.</p>
          ) : (
            <div className="bar-chart-list">
              {stats.dailyPerformance.map((day) => (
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
                    {formatCurrency(day.sales)} ({day.orders} orders)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card-panel">
          <h3>Order Status Distribution</h3>
          <div className="status-dist-grid">
            {(stats.statusDistribution || []).map((item) => (
              <div key={item._id} className="status-dist-row">
                <StatusBadge status={item._id} />
                <strong>{item.count}</strong>
              </div>
            ))}
          </div>

          <h4 style={{ marginTop: '1.25rem', marginBottom: '0.5rem' }}>
            Customer Signups (Last 7 Days)
          </h4>
          {stats.customerGrowth?.length === 0 ? (
            <p className="muted-text">No recent customer signups.</p>
          ) : (
            <div className="growth-chips">
              {stats.customerGrowth.map((g) => (
                <span key={g._id} className="order-item-chip">
                  {g._id}: +{g.newCustomers}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="dashboard-two-col" style={{ marginTop: '1.5rem' }}>
        <div className="card-panel">
          <h3>Top Restaurants by Sales</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Restaurant</th>
                <th>City</th>
                <th>Orders</th>
                <th>Total Sales</th>
              </tr>
            </thead>
            <tbody>
              {stats.topRestaurants?.map((r) => (
                <tr key={r._id}>
                  <td>
                    <strong>{r.name}</strong>
                  </td>
                  <td>{r.city}</td>
                  <td>{r.orderCount}</td>
                  <td>{formatCurrency(r.totalSales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card-panel">
          <h3>Top Selling Food Items</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Food Item</th>
                <th>Qty Ordered</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {stats.topFoodItems?.map((f) => (
                <tr key={f._id}>
                  <td>
                    <strong>{f.name}</strong>
                  </td>
                  <td>{f.totalQuantity}</td>
                  <td>{formatCurrency(f.totalRevenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
