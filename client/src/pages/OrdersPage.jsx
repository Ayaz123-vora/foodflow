import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiRefreshCw, FiEye } from 'react-icons/fi';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import { formatCurrency, formatDateTime, handleImgError } from '../utils/formatters';

const STATUS_FILTERS = [
  '',
  'Placed',
  'Confirmed',
  'Preparing',
  'Ready',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export default function OrdersPage() {
  const { loadReorderItems, setIsDrawerOpen } = useCart();
  const { showToast } = useToast();
  const { subscribeOrderEvents } = useNotifications();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reorderingId, setReorderingId] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/orders/my', {
        params: { page, limit: 8, status: statusFilter || undefined },
      });
      setOrders(res.data.data || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    return subscribeOrderEvents((eventName, payload) => {
      const updatedOrder = payload?.order;
      if (eventName === 'order:statusUpdated' && updatedOrder) {
        setOrders((prev) =>
          prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o))
        );
      }
    });
  }, [subscribeOrderEvents]);

  const handleReorder = async (orderId) => {
    setReorderingId(orderId);
    try {
      const res = await api.post(`/orders/${orderId}/reorder`);
      const { restaurant, items, unavailableItems } = res.data;
      loadReorderItems(restaurant, items);

      if (unavailableItems?.length > 0) {
        showToast(
          `Loaded available items with current prices. Skipped unavailable: ${unavailableItems.join(', ')}`,
          'info'
        );
      } else {
        showToast('Previous order items loaded into cart with current prices!', 'success');
      }
      setIsDrawerOpen(true);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setReorderingId(null);
    }
  };

  return (
    <div className="container page-container">
      <div className="page-header-row">
        <div>
          <h1>My Orders</h1>
          <p className="muted-text">Track active deliveries or reorder past favorites</p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="filter-select"
        >
          <option value="">All Statuses</option>
          {STATUS_FILTERS.filter(Boolean).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="loading-box">Loading your orders...</div>
      ) : error ? (
        <div className="error-box">
          <p>{error}</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={fetchOrders}>
            Retry
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-box">
          <h3>No orders found</h3>
          <p>You haven't placed any orders matching this filter yet.</p>
          <Link to="/restaurants" className="btn btn-primary btn-sm">
            Discover Restaurants
          </Link>
        </div>
      ) : (
        <>
          <div className="orders-list">
            {orders.map((order) => (
              <div key={order._id} className="order-history-card">
                <div className="order-history-top">
                  <div className="order-rest-info">
                    <img
                      src={order.restaurant?.image}
                      alt={order.restaurant?.name}
                      onError={handleImgError('restaurant')}
                    />
                    <div>
                      <h3>{order.restaurant?.name || 'Restaurant'}</h3>
                      <span className="muted-text">
                        {order.orderNumber} • {formatDateTime(order.createdAt)}
                      </span>
                    </div>
                  </div>
                  <div className="order-badges-col">
                    <StatusBadge status={order.orderStatus} />
                    <span className="payment-tag">
                      {order.paymentMethod} ({order.paymentStatus})
                    </span>
                  </div>
                </div>

                <div className="order-items-preview">
                  {order.items.map((item, idx) => (
                    <span key={idx} className="order-item-chip">
                      {item.quantity} × {item.name}
                    </span>
                  ))}
                </div>

                <div className="order-history-bottom">
                  <strong className="order-total-text">
                    Total: {formatCurrency(order.totalAmount)}
                  </strong>
                  <div className="order-card-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={reorderingId === order._id}
                      onClick={() => handleReorder(order._id)}
                    >
                      <FiRefreshCw size={14} />{' '}
                      {reorderingId === order._id ? 'Checking...' : 'Reorder'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => navigate(`/orders/${order._id}`)}
                    >
                      <FiEye size={14} /> View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
