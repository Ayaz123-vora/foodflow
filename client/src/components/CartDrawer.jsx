import { Link, useNavigate } from 'react-router-dom';
import { FiTrash2, FiShoppingBag, FiX } from 'react-icons/fi';
import { useCart } from '../context/CartContext';
import { formatCurrency, handleImgError } from '../utils/formatters';
import QuantitySelector from './QuantitySelector';

export default function CartDrawer() {
  const {
    cartItems,
    restaurant,
    subtotal,
    deliveryFee,
    discount,
    totalAmount,
    isDrawerOpen,
    setIsDrawerOpen,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  const handleCheckout = () => {
    setIsDrawerOpen(false);
    navigate('/checkout');
  };

  return (
    <div className="drawer-backdrop" onClick={() => setIsDrawerOpen(false)}>
      <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title">
            <FiShoppingBag size={20} />
            <h3>Your Cart</h3>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setIsDrawerOpen(false)}
          >
            <FiX size={20} />
          </button>
        </div>

        {cartItems.length === 0 ? (
          <div className="drawer-empty">
            <FiShoppingBag size={42} />
            <h4>Your cart is empty</h4>
            <p>Browse restaurants and add delicious dishes to get started.</p>
            <Link
              to="/restaurants"
              className="btn btn-primary"
              onClick={() => setIsDrawerOpen(false)}
            >
              Browse Restaurants
            </Link>
          </div>
        ) : (
          <>
            <div className="drawer-rest-banner">
              <div>
                <span className="muted-text">Ordering from</span>
                <h4>{restaurant?.name}</h4>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearCart}
              >
                Clear
              </button>
            </div>

            <div className="drawer-items">
              {cartItems.map((item) => (
                <div key={item.key} className="drawer-item">
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={handleImgError('food')}
                  />
                  <div className="drawer-item-info">
                    <h5>{item.name}</h5>
                    {item.selectedCustomizations?.length > 0 && (
                      <p className="cart-custom-line">
                        {item.selectedCustomizations
                          .map((c) => c.optionName)
                          .join(', ')}
                      </p>
                    )}
                    <p className="drawer-item-price">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </p>
                  </div>
                  <div className="drawer-item-controls">
                    <QuantitySelector
                      quantity={item.quantity}
                      onIncrease={() => increaseQuantity(item.key)}
                      onDecrease={() => decreaseQuantity(item.key)}
                    />
                    <button
                      type="button"
                      className="icon-danger-btn"
                      onClick={() => removeItem(item.key)}
                      title="Remove item"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="drawer-footer">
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
                  <span>Discount</span>
                  <span>−{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="summary-row total-row">
                <span>Total</span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>

              {restaurant?.minimumOrder > subtotal && (
                <p className="min-order-warning">
                  Add {formatCurrency(restaurant.minimumOrder - subtotal)} more to
                  meet the minimum order of {formatCurrency(restaurant.minimumOrder)}.
                </p>
              )}

              <div className="drawer-footer-actions">
                <Link
                  to="/cart"
                  className="btn btn-outline"
                  onClick={() => setIsDrawerOpen(false)}
                >
                  View Cart
                </Link>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleCheckout}
                >
                  Checkout
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
