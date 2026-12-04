import FoodItemCard from './FoodItemCard';

export default function MenuCategory({
  categoryName,
  items,
  restaurant,
  cartItems,
  onRequestAdd,
  onIncrease,
  onDecrease,
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className="menu-category-section">
      <div className="menu-category-header">
        <h3>{categoryName}</h3>
        <span className="category-count">{items.length} items</span>
      </div>
      <div className="food-items-grid">
        {items.map((item) => (
          <FoodItemCard
            key={item._id}
            foodItem={item}
            restaurant={restaurant}
            cartItems={cartItems}
            onRequestAdd={onRequestAdd}
            onIncrease={onIncrease}
            onDecrease={onDecrease}
          />
        ))}
      </div>
    </section>
  );
}
