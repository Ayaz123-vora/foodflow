import { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationContext';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

const NEXT_STATUS_MAP = {
  Placed: 'Confirmed',
  Confirmed: 'Preparing',
  Preparing: 'Ready',
  Ready: 'Out for Delivery',
  'Out for Delivery': 'Delivered',
};

export default function RestaurantOrdersPage() {
  const { showToast } = useToast();
  const { subscribeOrderEvents } = useNotifications();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/orders/restaurant', {
        params: { page, limit: 10, status: statusFilter || undefined },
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
      const incomingOrder = payload?.order;
      if (!incomingOrder) return;

      if (eventName === 'order:new') {
        if (page === 1 && (!statusFilter || statusFilter === 'Placed')) {
          setOrders((prev) => {
            if (prev.some((o) => o._id === incomingOrder._id)) return prev;
            return [incomingOrder, ...prev];
          });
        } else {
          fetchOrders();
        }
      } else if (eventName === 'order:statusUpdated') {
        setOrders((prev) =>
          prev.map((o) => (o._id === incomingOrder._id ? incomingOrder : o))
        );
      }
    });
  }, [subscribeOrderEvents, page, statusFilter, fetchOrders]);

  const handleAdvanceStatus = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await api.patch(`/orders/${orderId}/status`, {
        orderStatus: nextStatus,
      });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? res.data.data : o))
      );
      showToast(`Order updated to ${nextStatus}`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCancel = async (orderId) => {
    if (!window.confirm('Cancel this customer order?')) return;
    setUpdatingId(orderId);
    try {
      const res = await api.patch(`/orders/${orderId}/cancel`, {
        reason: 'Cancelled by restaurant',
      });
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId ? { ...o, ...res.data.data } : o
        )
      );
      showToast('Order cancelled', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1>Restaurant Orders</h1>
          <p className="muted-text">Manage incoming orders and kitchen workflow</p>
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
          {[
            'Placed',
            'Confirmed',
            'Preparing',
            'Ready',
            'Out for Delivery',
            'Delivered',
            'Cancelled',
          ].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="loading-box">Loading restaurant orders...</div>
      ) : error ? (
        <div className="error-box">{error}</div>
      ) : orders.length === 0 ? (
        <div className="empty-box">No orders found for this filter.</div>
      ) : (
        <>
          <div className="orders-list">
            {orders.map((order) => {
              const nextStatus = NEXT_STATUS_MAP[order.orderStatus];
              const canCancel = ['Placed', 'Confirmed', 'Preparing'].includes(
                order.orderStatus
              );

              return (
                <div key={order._id} className="order-history-card">
                  <div className="order-history-top">
                    <div>
                      <h3>
                        {order.orderNumber} — {order.customer?.name || 'Customer'}
                      </h3>
                      <span className="muted-text">
                        {formatDateTime(order.createdAt)} • {order.customer?.phone}
                      </span>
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
                        {item.quantity} × {item.name} ({formatCurrency(item.price * item.quantity)})
                      </span>
                    ))}
                  </div>

                  {order.customerNote && (
                    <p className="note-box">Customer note: {order.customerNote}</p>
                  )}

                  <div className="order-history-bottom">
                    <div>
                      <strong>Total: {formatCurrency(order.totalAmount)}</strong>
                      <span className="muted-text" style={{ marginLeft: '0.75rem' }}>
                        Deliver to: {order.deliveryAddress?.address}, {order.deliveryAddress?.city}
                      </span>
                    </div>

                    <div className="order-card-actions">
                      {nextStatus && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={updatingId === order._id}
                          onClick={() => handleAdvanceStatus(order._id, nextStatus)}
                        >
                          {nextStatus === 'Confirmed'
                            ? 'Approve & Confirm'
                            : `Move to ${nextStatus}`}
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={updatingId === order._id}
                          onClick={() => handleCancel(order._id)}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
