import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiTrash2, FiTag, FiShoppingBag } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import QuantitySelector from '../components/QuantitySelector';
import { formatCurrency, handleImgError } from '../utils/formatters';

export default function CartPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const {
    cartItems,
    restaurant,
    subtotal,
    deliveryFee,
    discount,
    appliedCoupon,
    totalAmount,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    if (!user) {
      showToast('Please log in to apply promo codes.', 'info');
      navigate('/login', { state: { from: '/cart' } });
      return;
    }
    setCouponLoading(true);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCouponLoading(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="container page-container">
        <div className="empty-box large-empty">
          <FiShoppingBag size={48} />
          <h2>Your FoodFlow cart is empty</h2>
          <p>Explore restaurants near you and add your favorite dishes.</p>
          <Link to="/restaurants" className="btn btn-primary">
            Explore Restaurants
          </Link>
        </div>
      </div>
    );
  }

  const belowMinimum = restaurant && subtotal < restaurant.minimumOrder;

  return (
    <div className="container page-container">
      <div className="page-header-row">
        <div>
          <h1>Your Shopping Cart</h1>
          <p className="muted-text">
            Ordering from{' '}
            <Link to={`/restaurants/${restaurant?._id}`}>
              <strong>{restaurant?.name}</strong>
            </Link>
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={clearCart}>
          Clear Cart
        </button>
      </div>

      <div className="cart-page-grid">
        <div className="cart-items-panel">
          {cartItems.map((item) => (
            <div key={item.key} className="cart-row-card">
              <img
                src={item.image}
                alt={item.name}
                onError={handleImgError('food')}
              />
              <div className="cart-row-info">
                <div className="cart-row-title">
                  <span
                    className={`veg-indicator ${
                      item.isVegetarian ? 'veg' : 'non-veg'
                    }`}
                  >
                    <span className="veg-dot" />
                  </span>
                  <h4>{item.name}</h4>
                </div>
                {item.selectedCustomizations?.length > 0 && (
                  <p className="cart-custom-line">
                    {item.selectedCustomizations
                      .map((c) => `${c.groupName}: ${c.optionName}`)
                      .join(' • ')}
                  </p>
                )}
                {item.specialInstructions && (
                  <p className="muted-text">Note: {item.specialInstructions}</p>
                )}
                <p className="cart-unit-price">
                  {formatCurrency(item.unitPrice)} each
                </p>
              </div>

              <div className="cart-row-actions">
                <QuantitySelector
                  quantity={item.quantity}
                  onIncrease={() => increaseQuantity(item.key)}
                  onDecrease={() => decreaseQuantity(item.key)}
                />
                <strong className="cart-line-total">
                  {formatCurrency(item.unitPrice * item.quantity)}
                </strong>
                <button
                  type="button"
                  className="icon-danger-btn"
                  onClick={() => removeItem(item.key)}
                  title="Remove item"
                >
                  <FiTrash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="cart-summary-card">
          <h3>Order Summary</h3>

          {/* Promo Code */}
          {appliedCoupon ? (
            <div className="applied-coupon-box">
              <div>
                <strong>
                  <FiTag size={14} /> {appliedCoupon.code}
                </strong>
                <p className="muted-text">{appliedCoupon.description}</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={removeCoupon}
              >
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleApplyCoupon} className="coupon-form">
              <input
                type="text"
                placeholder="Promo code (e.g. WELCOME20)"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-outline btn-sm"
                disabled={couponLoading}
              >
                {couponLoading ? '...' : 'Apply'}
              </button>
            </form>
          )}

          <div className="summary-lines">
            <div className="summary-row">
              <span>Item Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Delivery Fee</span>
              <span>{formatCurrency(deliveryFee)}</span>
            </div>
            {discount > 0 && (
              <div className="summary-row discount-row">
                <span>Promo Discount</span>
                <span>−{formatCurrency(discount)}</span>
              </div>
            )}
            <div className="summary-row total-row">
              <span>Total Amount</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          {belowMinimum && (
            <div className="min-order-warning">
              Minimum order for {restaurant.name} is{' '}
              {formatCurrency(restaurant.minimumOrder)}. Add{' '}
              {formatCurrency(restaurant.minimumOrder - subtotal)} more to proceed.
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-full"
            disabled={belowMinimum}
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout
          </button>
        </aside>
      </div>
    </div>
  );
}
