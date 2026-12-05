import { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function AdminOrdersPage() {
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [filters, setFilters] = useState({
    restaurant: '',
    customer: '',
    orderStatus: '',
    paymentStatus: '',
    startDate: '',
    endDate: '',
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const debouncedCustomer = useDebounce(filters.customer, 350);

  useEffect(() => {
    api
      .get('/restaurants/admin/all', { params: { limit: 50 } })
      .then((res) => setRestaurants(res.data.data || []))
      .catch(() => {});
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/orders/admin', {
        params: {
          page,
          limit: 12,
          restaurant: filters.restaurant || undefined,
          customer: debouncedCustomer || undefined,
          orderStatus: filters.orderStatus || undefined,
          paymentStatus: filters.paymentStatus || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        },
      });
      setOrders(res.data.data || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [
    page,
    filters.restaurant,
    debouncedCustomer,
    filters.orderStatus,
    filters.paymentStatus,
    filters.startDate,
    filters.endDate,
    showToast,
  ]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const updateFilter = (key, val) => {
    setFilters((prev) => ({ ...prev, [key]: val }));
    setPage(1);
  };

  return (
    <div>
      <h1>Platform Orders</h1>
      <p className="muted-text" style={{ marginBottom: '1.25rem' }}>
        Monitor all orders across restaurants with date, payment, and customer filters
      </p>

      <div className="filter-panel" style={{ marginBottom: '1rem' }}>
        <div className="filter-controls">
          <select
            value={filters.restaurant}
            onChange={(e) => updateFilter('restaurant', e.target.value)}
          >
            <option value="">All Restaurants</option>
            {restaurants.map((r) => (
              <option key={r._id} value={r._id}>
                {r.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Customer name or email..."
            value={filters.customer}
            onChange={(e) => updateFilter('customer', e.target.value)}
          />

          <select
            value={filters.orderStatus}
            onChange={(e) => updateFilter('orderStatus', e.target.value)}
          >
            <option value="">All Order Statuses</option>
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

          <select
            value={filters.paymentStatus}
            onChange={(e) => updateFilter('paymentStatus', e.target.value)}
          >
            <option value="">All Payment Statuses</option>
            {['Pending', 'Paid', 'Failed', 'Refunded'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => updateFilter('startDate', e.target.value)}
            title="Start Date"
          />
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => updateFilter('endDate', e.target.value)}
            title="End Date"
          />
        </div>
      </div>

      {loading ? (
        <div className="loading-box">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="empty-box">No orders match the selected filters.</div>
      ) : (
        <div className="table-responsive card-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Restaurant</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr key={ord._id}>
                  <td>
                    <strong>{ord.orderNumber}</strong>
                  </td>
                  <td>
                    <div>{ord.customer?.name}</div>
                    <small className="muted-text">{ord.customer?.email}</small>
                  </td>
                  <td>{ord.restaurant?.name}</td>
                  <td>
                    <strong>{formatCurrency(ord.totalAmount)}</strong>
                  </td>
                  <td>
                    <div>{ord.paymentMethod}</div>
                    <StatusBadge status={ord.paymentStatus} />
                  </td>
                  <td>
                    <StatusBadge status={ord.orderStatus} />
                  </td>
                  <td>{formatDateTime(ord.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setSelectedOrder(ord)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Order {selectedOrder.orderNumber}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedOrder(null)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p>
                <strong>Customer:</strong> {selectedOrder.customer?.name} (
                {selectedOrder.customer?.phone})
              </p>
              <p>
                <strong>Restaurant:</strong> {selectedOrder.restaurant?.name}
              </p>
              <p>
                <strong>Delivery Address:</strong>{' '}
                {selectedOrder.deliveryAddress?.address},{' '}
                {selectedOrder.deliveryAddress?.city}
              </p>
              <hr className="divider" />
              <h4>Items</h4>
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="summary-row">
                  <span>
                    {item.quantity} × {item.name}
                  </span>
                  <span>{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
              <hr className="divider" />
              <div className="summary-row total-row">
                <span>Total</span>
                <span>{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
