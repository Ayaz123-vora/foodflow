export default function QuantitySelector({ quantity, onIncrease, onDecrease }) {
  return (
    <div className="qty-selector">
      <button
        type="button"
        className="qty-btn"
        onClick={onDecrease}
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span className="qty-value">{quantity}</span>
      <button
        type="button"
        className="qty-btn"
        onClick={onIncrease}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}
