import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiStar } from 'react-icons/fi';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../context/NotificationContext';
import OrderStepper from '../components/OrderStepper';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function OrderTrackingPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { subscribeOrderEvents } = useNotifications();

  const [order, setOrder] = useState(null);
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [orderRes, reviewRes] = await Promise.all([
        api.get(`/orders/${id}`),
        api.get(`/reviews/order/${id}`).catch(() => ({ data: { data: null } })),
      ]);
      setOrder(orderRes.data.data);
      if (reviewRes.data.data) {
        setReview(reviewRes.data.data);
        setRating(reviewRes.data.data.rating);
        setComment(reviewRes.data.data.comment);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    return subscribeOrderEvents((eventName, payload) => {
      const updatedOrder = payload?.order;
      if (
        eventName === 'order:statusUpdated' &&
        updatedOrder &&
        updatedOrder._id === id
      ) {
        setOrder((prev) => (prev ? { ...prev, ...updatedOrder } : updatedOrder));
      }
    });
  }, [subscribeOrderEvents, id]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    try {
      const res = await api.patch(`/orders/${id}/cancel`, {
        reason: 'Cancelled by customer',
      });
      setOrder((prev) => ({ ...prev, ...res.data.data }));
      showToast('Order cancelled.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      showToast('Please write a brief review comment.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      if (review) {
        const res = await api.patch(`/reviews/${review._id}`, { rating, comment });
        setReview(res.data.data);
        showToast('Review updated!', 'success');
      } else {
        const res = await api.post('/reviews', {
          orderId: order._id,
          rating,
          comment,
        });
        setReview(res.data.data);
        showToast('Thank you for reviewing your order!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-container">
        <div className="loading-box">Loading order details...</div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container page-container">
        <div className="error-box">{error || 'Order not found.'}</div>
      </div>
    );
  }

  const canCancel =
    user?.role === 'customer' &&
    ['Placed', 'Confirmed'].includes(order.orderStatus);

  return (
    <div className="container page-container">
      <Link to="/orders" className="back-link">
        <FiArrowLeft size={16} /> Back to My Orders
      </Link>

      <div className="order-detail-header">
        <div>
          <h1>Order {order.orderNumber}</h1>
          <p className="muted-text">
            Placed on {formatDateTime(order.createdAt)} •{' '}
            <Link to={`/restaurants/${order.restaurant?._id}`}>
              <strong>{order.restaurant?.name}</strong>
            </Link>
          </p>
        </div>

        <div className="order-header-actions">
          <StatusBadge status={order.orderStatus} />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchOrder}
          >
            Refresh Status
          </button>
          {canCancel && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={cancelling}
              onClick={handleCancelOrder}
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      {/* Visual Stepper */}
      <div className="card-panel" style={{ marginBottom: '1.5rem' }}>
        <h3>Order Progress</h3>
        <OrderStepper
          currentStatus={order.orderStatus}
          cancellationReason={order.cancellationReason}
        />
      </div>

      <div className="order-detail-grid">
        <div className="card-panel">
          <h3>Ordered Items</h3>
          <div className="ordered-items-table">
            {order.items.map((item, idx) => (
              <div key={idx} className="ordered-item-row">
                <div>
                  <strong>
                    {item.quantity} × {item.name}
                  </strong>
                  {item.selectedCustomizations?.length > 0 && (
                    <p className="muted-text">
                      {item.selectedCustomizations
                        .map((c) => `${c.groupName}: ${c.optionName}`)
                        .join(', ')}
                    </p>
                  )}
                  {item.specialInstructions && (
                    <p className="muted-text">Note: {item.specialInstructions}</p>
                  )}
                </div>
                <div className="ordered-item-price">
                  <span>{formatCurrency(item.price)} each</span>
                  <strong>{formatCurrency(item.price * item.quantity)}</strong>
                </div>
              </div>
            ))}
          </div>

          <div className="summary-lines" style={{ marginTop: '1rem' }}>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Delivery Fee</span>
              <span>{formatCurrency(order.deliveryFee)}</span>
            </div>
            {order.discount > 0 && (
              <div className="summary-row discount-row">
                <span>Discount ({order.couponCode || 'Promo'})</span>
                <span>−{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="summary-row total-row">
              <span>Total Paid / Payable</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        <div className="order-side-col">
          <div className="card-panel">
            <h3>Delivery Details</h3>
            <p>
              <strong>{order.deliveryAddress?.fullName}</strong>
            </p>
            <p>{order.deliveryAddress?.phone}</p>
            <p className="muted-text">
              {order.deliveryAddress?.address}, {order.deliveryAddress?.city},{' '}
              {order.deliveryAddress?.state} – {order.deliveryAddress?.postalCode}
            </p>
            {order.customerNote && (
              <p className="note-box">Note: {order.customerNote}</p>
            )}

            <hr className="divider" />
            <h4>Payment</h4>
            <p>
              Method: <strong>{order.paymentMethod}</strong>
            </p>
            <p>
              Status: <StatusBadge status={order.paymentStatus} />
            </p>
          </div>

          {order.orderStatus === 'Delivered' && user?.role === 'customer' && (
            <div className="card-panel">
              <h3>
                <FiStar size={17} /> {review ? 'Your Review' : 'Rate Your Order'}
              </h3>
              <form onSubmit={handleReviewSubmit} className="review-form">
                <div className="form-group">
                  <label>Rating</label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                  >
                    <option value={5}>5 ★ — Excellent</option>
                    <option value={4}>4 ★ — Very Good</option>
                    <option value={3}>3 ★ — Average</option>
                    <option value={2}>2 ★ — Below Average</option>
                    <option value={1}>1 ★ — Poor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Comment</label>
                  <textarea
                    rows={3}
                    placeholder="How was the food quality and delivery?"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={submittingReview}
                >
                  {submittingReview
                    ? 'Saving...'
                    : review
                    ? 'Update Review'
                    : 'Submit Review'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
