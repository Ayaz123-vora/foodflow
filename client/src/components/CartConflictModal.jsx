import { useCart } from '../context/CartContext';

export default function CartConflictModal() {
  const {
    pendingConflict,
    restaurant,
    resolveConflictReplace,
    cancelConflict,
  } = useCart();

  if (!pendingConflict) return null;

  return (
    <div className="modal-backdrop">
      <div className="modal-card modal-sm">
        <div className="modal-header">
          <h3>Replace items in cart?</h3>
          <button
            type="button"
            className="modal-close-btn"
            onClick={cancelConflict}
          >
            ×
          </button>
        </div>
        <div className="modal-body">
          <p>
            Your cart contains items from <strong>{restaurant?.name}</strong>.
          </p>
          <p className="muted-text" style={{ marginTop: '0.5rem' }}>
            Would you like to clear your current cart and add{' '}
            <strong>{pendingConflict.foodItem.name}</strong> from{' '}
            <strong>{pendingConflict.restaurantInfo.name}</strong>?
          </p>
        </div>
        <div className="conflict-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={cancelConflict}
          >
            Keep Current Cart
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={resolveConflictReplace}
          >
            Clear Cart & Add New Item
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={cancelConflict}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
