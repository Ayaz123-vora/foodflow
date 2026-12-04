import QuantitySelector from './QuantitySelector';

export default function AddToCartButton({
  foodItem,
  cartQuantity,
  onAdd,
  onIncrease,
  onDecrease,
  disabled,
}) {
  if (!foodItem.isAvailable) {
    return (
      <span className="unavailable-tag">Currently Unavailable</span>
    );
  }

  if (disabled) {
    return (
      <span className="unavailable-tag">Restaurant Closed</span>
    );
  }

  if (cartQuantity > 0 && (!foodItem.customizations || foodItem.customizations.length === 0)) {
    return (
      <QuantitySelector
        quantity={cartQuantity}
        onIncrease={onIncrease}
        onDecrease={onDecrease}
      />
    );
  }

  return (
    <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
      + Add {foodItem.customizations?.length > 0 ? 'Options' : ''}
    </button>
  );
}
