import { useEffect, useState } from 'react';
import { formatCurrency } from '../utils/formatters';

export default function CustomizationModal({ foodItem, onClose, onConfirm }) {
  const [selected, setSelected] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState('');

  useEffect(() => {
    if (!foodItem) return;
    const initial = {};
    (foodItem.customizations || []).forEach((group) => {
      if (group.required && group.options?.length > 0) {
        initial[group.groupName] = [group.options[0]];
      } else {
        initial[group.groupName] = [];
      }
    });
    setSelected(initial);
    setQuantity(1);
    setSpecialInstructions('');
  }, [foodItem]);

  if (!foodItem) return null;

  const handleToggleOption = (group, option) => {
    setSelected((prev) => {
      const current = prev[group.groupName] || [];
      if (group.multiSelect) {
        const exists = current.some((o) => o.name === option.name);
        return {
          ...prev,
          [group.groupName]: exists
            ? current.filter((o) => o.name !== option.name)
            : [...current, option],
        };
      }
      return {
        ...prev,
        [group.groupName]: [option],
      };
    });
  };

  const flattenedCustomizations = Object.entries(selected).flatMap(
    ([groupName, options]) =>
      options.map((opt) => ({
        groupName,
        optionName: opt.name,
        extraPrice: opt.extraPrice,
      }))
  );

  const extraSum = flattenedCustomizations.reduce(
    (sum, c) => sum + Number(c.extraPrice || 0),
    0
  );
  const itemTotal = (Number(foodItem.price) + extraSum) * quantity;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(flattenedCustomizations, quantity, specialInstructions);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>Customize {foodItem.name}</h3>
            <p className="muted-text">Base price: {formatCurrency(foodItem.price)}</p>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {(foodItem.customizations || []).map((group) => {
            const current = selected[group.groupName] || [];
            return (
              <div key={group.groupName} className="custom-group">
                <div className="custom-group-title">
                  <strong>{group.groupName}</strong>
                  <span className="muted-text">
                    {group.required ? 'Required' : 'Optional'} •{' '}
                    {group.multiSelect ? 'Select multiple' : 'Choose one'}
                  </span>
                </div>
                <div className="custom-options-list">
                  {group.options.map((opt) => {
                    const isChecked = current.some((o) => o.name === opt.name);
                    return (
                      <label key={opt.name} className="custom-option-row">
                        <span className="custom-option-left">
                          <input
                            type={group.multiSelect ? 'checkbox' : 'radio'}
                            name={group.groupName}
                            checked={isChecked}
                            onChange={() => handleToggleOption(group, opt)}
                          />
                          <span>{opt.name}</span>
                        </span>
                        <span>
                          {opt.extraPrice > 0
                            ? `+${formatCurrency(opt.extraPrice)}`
                            : 'Included'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="form-group">
            <label>Special Instructions (optional)</label>
            <input
              type="text"
              placeholder="e.g., Extra crispy, no onions"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
            />
          </div>

          <div className="modal-footer-bar">
            <div className="qty-selector">
              <button
                type="button"
                className="qty-btn"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span className="qty-value">{quantity}</span>
              <button
                type="button"
                className="qty-btn"
                onClick={() => setQuantity((q) => q + 1)}
              >
                +
              </button>
            </div>
            <button type="submit" className="btn btn-primary">
              Add Item • {formatCurrency(itemTotal)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
