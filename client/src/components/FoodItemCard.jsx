import { formatCurrency, handleImgError } from '../utils/formatters';
import AddToCartButton from './AddToCartButton';

export default function FoodItemCard({
  foodItem,
  restaurant,
  cartItems,
  onRequestAdd,
  onIncrease,
  onDecrease,
}) {
  const matchingCartItems = cartItems.filter(
    (c) => c.foodItem === foodItem._id
  );
  const totalQty = matchingCartItems.reduce((sum, i) => sum + i.quantity, 0);
  const simpleCartItem =
    matchingCartItems.length === 1 &&
    (!foodItem.customizations || foodItem.customizations.length === 0)
      ? matchingCartItems[0]
      : null;

  return (
    <div className={`food-card ${!foodItem.isAvailable ? 'food-unavailable' : ''}`}>
      <div className="food-card-info">
        <div className="food-badges-row">
          <span
            className={`veg-indicator ${foodItem.isVegetarian ? 'veg' : 'non-veg'}`}
            title={foodItem.isVegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
          >
            <span className="veg-dot" />
          </span>
          {foodItem.isVegan && <span className="mini-tag vegan-tag">Vegan</span>}
          {foodItem.spiceLevel && foodItem.spiceLevel !== 'None' && (
            <span className="mini-tag spice-tag">{foodItem.spiceLevel}</span>
          )}
          {foodItem.customizations?.length > 0 && (
            <span className="mini-tag custom-tag">Customizable</span>
          )}
        </div>

        <h4 className="food-title">{foodItem.name}</h4>
        <p className="food-price">{formatCurrency(foodItem.price)}</p>
        {foodItem.description && (
          <p className="food-desc">{foodItem.description}</p>
        )}
        <span className="prep-time">Prep time: ~{foodItem.preparationTime} mins</span>
      </div>

      <div className="food-card-media">
        <img
          src={foodItem.image}
          alt={foodItem.name}
          onError={handleImgError('food')}
          loading="lazy"
        />
        <div className="food-card-action">
          <AddToCartButton
            foodItem={foodItem}
            cartQuantity={totalQty}
            disabled={!restaurant.isOpen || !restaurant.isActive}
            onAdd={() => onRequestAdd(foodItem)}
            onIncrease={() => simpleCartItem && onIncrease(simpleCartItem.key)}
            onDecrease={() => simpleCartItem && onDecrease(simpleCartItem.key)}
          />
        </div>
      </div>
    </div>
  );
}
