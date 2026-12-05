import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';

export default function CheckoutPage() {
  const { user } = useAuth();
  const {
    cartItems,
    restaurant,
    subtotal,
    deliveryFee,
    discount,
    appliedCoupon,
    totalAmount,
    clearCart,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    address: user?.address?.street || '',
    city: user?.address?.city || restaurant?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
    customerNote: '',
  });

  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (cartItems.length === 0) {
    return (
      <div className="container page-container">
        <div className="empty-box">
          <h2>No items to checkout</h2>
          <p>Add food items to your cart before checking out.</p>
          <Link to="/restaurants" className="btn btn-primary">
            Browse Restaurants
          </Link>
        </div>
      </div>
    );
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (
      !form.fullName.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.postalCode.trim()
    ) {
      setError('Please fill in all delivery address fields.');
      return;
    }

    if (paymentMethod === 'Demo Card') {
      if (cardNumber.replace(/\s+/g, '').length < 12 || !cardExpiry || !cardCvv) {
        setError('Please enter valid demo card details.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        restaurantId: restaurant._id,
        items: cartItems.map((item) => ({
          foodItem: item.foodItem,
          quantity: item.quantity,
          selectedCustomizations: item.selectedCustomizations || [],
          specialInstructions: item.specialInstructions || '',
        })),
        deliveryAddress: {
          fullName: form.fullName,
          phone: form.phone,
          address: form.address,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
        },
        paymentMethod,
        couponCode: appliedCoupon?.code || '',
        customerNote: form.customerNote,
      };

      const res = await api.post('/orders', payload);
      clearCart();
      showToast('Order placed successfully!', 'success');
      navigate(`/orders/${res.data.data._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-container">
      <h1>Checkout</h1>
      <p className="muted-text" style={{ marginBottom: '1.5rem' }}>
        Complete your delivery details and confirm your order from{' '}
        <strong>{restaurant?.name}</strong>
      </p>

      {error && <div className="error-box" style={{ marginBottom: '1rem' }}>{error}</div>}

      <div className="checkout-grid">
        <form onSubmit={handleSubmit} className="checkout-form-card">
          <h3>Delivery Information</h3>
          <div className="form-grid-2">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Phone Number *</label>
              <input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Street Address / Flat / Landmark *</label>
            <input
              type="text"
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Flat 204, Lakeview Apartments"
              required
            />
          </div>

          <div className="form-grid-3">
            <div className="form-group">
              <label>City *</label>
              <input
                type="text"
                name="city"
                value={form.city}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>State *</label>
              <input
                type="text"
                name="state"
                value={form.state}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Postal Code *</label>
              <input
                type="text"
                name="postalCode"
                value={form.postalCode}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Delivery Instructions (optional)</label>
            <input
              type="text"
              name="customerNote"
              value={form.customerNote}
              onChange={handleChange}
              placeholder="Leave at door, call on arrival, etc."
            />
          </div>

          <h3 style={{ marginTop: '1.5rem' }}>Payment Method (Simulated)</h3>
          <div className="payment-methods-list">
            {['Cash on Delivery', 'Demo Card', 'Test Payment'].map((method) => (
              <label
                key={method}
                className={`payment-option ${
                  paymentMethod === method ? 'selected' : ''
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={method}
                  checked={paymentMethod === method}
                  onChange={() => setPaymentMethod(method)}
                />
                <div>
                  <strong>{method}</strong>
                  <p className="muted-text">
                    {method === 'Cash on Delivery'
                      ? 'Pay in cash or UPI upon delivery'
                      : method === 'Demo Card'
                      ? 'Instant simulated card authorization'
                      : 'One-click test sandbox payment'}
                  </p>
                </div>
              </label>
            ))}
          </div>

          {paymentMethod === 'Demo Card' && (
            <div className="demo-card-box">
              <div className="form-group">
                <label>Demo Card Number</label>
                <input
                  type="text"
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                />
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label>Expiry (MM/YY)</label>
                  <input
                    type="text"
                    placeholder="12/28"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>CVV</label>
                  <input
                    type="password"
                    placeholder="123"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            style={{ marginTop: '1.25rem' }}
            disabled={submitting}
          >
            {submitting
              ? 'Placing Order...'
              : `Confirm Order • ${formatCurrency(totalAmount)}`}
          </button>
        </form>

        <aside className="cart-summary-card">
          <h3>Order Summary</h3>
          <p className="muted-text" style={{ marginBottom: '0.75rem' }}>
            {restaurant?.name}
          </p>

          <div className="checkout-items-list">
            {cartItems.map((item) => (
              <div key={item.key} className="checkout-item-row">
                <div>
                  <span>
                    {item.quantity} × {item.name}
                  </span>
                  {item.selectedCustomizations?.length > 0 && (
                    <small className="muted-text" style={{ display: 'block' }}>
                      {item.selectedCustomizations
                        .map((c) => c.optionName)
                        .join(', ')}
                    </small>
                  )}
                </div>
                <span>{formatCurrency(item.unitPrice * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="summary-lines">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Delivery Fee</span>
              <span>{formatCurrency(deliveryFee)}</span>
            </div>
            {discount > 0 && (
              <div className="summary-row discount-row">
                <span>Discount ({appliedCoupon?.code})</span>
                <span>−{formatCurrency(discount)}</span>
              </div>
            )}
            <div className="summary-row total-row">
              <span>Total</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
