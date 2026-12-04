import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  FiStar,
  FiClock,
  FiMapPin,
  FiPhone,
  FiHeart,
  FiSearch,
} from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import MenuCategory from '../components/MenuCategory';
import CustomizationModal from '../components/CustomizationModal';
import { formatCurrency, formatDate, handleImgError } from '../utils/formatters';

export default function RestaurantDetailsPage() {
  const { id } = useParams();
  const { user, toggleFavorite } = useAuth();
  const { cartItems, addItem, increaseQuantity, decreaseQuantity } = useCart();
  const { showToast } = useToast();

  const [restaurant, setRestaurant] = useState(null);
  const [foods, setFoods] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [menuSearch, setMenuSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [customizingFood, setCustomizingFood] = useState(null);

  useEffect(() => {
    let ignore = false;
    async function loadRestaurant() {
      setLoading(true);
      setError('');
      try {
        const [restRes, foodsRes, reviewsRes] = await Promise.all([
          api.get(`/restaurants/${id}`),
          api.get('/foods', { params: { restaurant: id, limit: 100 } }),
          api.get(`/restaurants/${id}/reviews`),
        ]);
        if (ignore) return;
        setRestaurant(restRes.data.data);
        setFoods(foodsRes.data.data || []);
        setReviews(reviewsRes.data.data || []);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    loadRestaurant();
    return () => {
      ignore = true;
    };
  }, [id]);

  const groupedMenu = useMemo(() => {
    const filtered = foods.filter((item) => {
      if (vegOnly && !item.isVegetarian) return false;
      if (
        menuSearch.trim() &&
        !item.name.toLowerCase().includes(menuSearch.trim().toLowerCase()) &&
        !item.description?.toLowerCase().includes(menuSearch.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    const groups = {};
    filtered.forEach((item) => {
      const catName = item.category?.name || 'Specials';
      if (!groups[catName]) groups[catName] = [];
      groups[catName].push(item);
    });
    return groups;
  }, [foods, vegOnly, menuSearch]);

  const isFavorite = user?.favorites?.some(
    (fav) => fav === restaurant?._id || fav?._id === restaurant?._id
  );

  const handleToggleFav = async () => {
    if (!user) {
      showToast('Please log in to save favorites.', 'info');
      return;
    }
    try {
      const added = await toggleFavorite(restaurant._id);
      showToast(added ? 'Added to favorites' : 'Removed from favorites', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRequestAdd = (foodItem) => {
    if (foodItem.customizations && foodItem.customizations.length > 0) {
      setCustomizingFood(foodItem);
      return;
    }
    addItem(foodItem, restaurant, [], 1, '');
  };

  if (loading) {
    return (
      <div className="container page-container">
        <div className="loading-box">Loading restaurant menu...</div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="container page-container">
        <div className="error-box">{error || 'Restaurant not found.'}</div>
      </div>
    );
  }

  const categoryNames = Object.keys(groupedMenu);

  return (
    <div className="container page-container">
      {/* Restaurant Hero Banner */}
      <div className="rest-detail-header">
        <div className="rest-detail-img">
          <img
            src={restaurant.image}
            alt={restaurant.name}
            onError={handleImgError('restaurant')}
          />
        </div>

        <div className="rest-detail-info">
          <div className="rest-detail-title-row">
            <div>
              <div className="rest-status-row">
                <span
                  className={`open-pill inline ${
                    restaurant.isOpen ? 'is-open' : 'is-closed'
                  }`}
                >
                  {restaurant.isOpen ? 'Open Now' : 'Currently Closed'}
                </span>
                {!restaurant.isActive && (
                  <span className="status-badge status-cancelled">Inactive</span>
                )}
              </div>
              <h1>{restaurant.name}</h1>
              <p className="rest-cuisines-lg">
                {restaurant.cuisineTypes?.join(', ')}
              </p>
            </div>

            {user?.role === 'customer' && (
              <button
                type="button"
                className={`btn btn-outline btn-sm ${isFavorite ? 'fav-active-btn' : ''}`}
                onClick={handleToggleFav}
              >
                {isFavorite ? <FaHeart color="#e23744" /> : <FiHeart />}
                <span>{isFavorite ? 'Saved' : 'Save'}</span>
              </button>
            )}
          </div>

          <p className="rest-description">{restaurant.description}</p>

          <div className="rest-stats-strip">
            <div className="rest-stat-item">
              <strong>
                <FiStar size={14} /> {restaurant.rating ? restaurant.rating.toFixed(1) : 'New'}
              </strong>
              <span>{restaurant.reviewCount || 0} reviews</span>
            </div>
            <div className="rest-stat-item">
              <strong>
                <FiClock size={14} /> {restaurant.estimatedDeliveryTime} mins
              </strong>
              <span>Delivery Time</span>
            </div>
            <div className="rest-stat-item">
              <strong>{formatCurrency(restaurant.deliveryFee)}</strong>
              <span>Delivery Fee</span>
            </div>
            <div className="rest-stat-item">
              <strong>{formatCurrency(restaurant.minimumOrder)}</strong>
              <span>Minimum Order</span>
            </div>
          </div>

          <div className="rest-contact-line">
            <span>
              <FiMapPin size={14} /> {restaurant.address}, {restaurant.city},{' '}
              {restaurant.state}
            </span>
            <span>
              <FiPhone size={14} /> {restaurant.phone}
            </span>
            {restaurant.operatingHours && (
              <span>
                Hours: {restaurant.operatingHours.openTime} –{' '}
                {restaurant.operatingHours.closeTime}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Menu Filter Bar */}
      <div className="menu-controls-bar">
        <div className="menu-search-input">
          <FiSearch size={16} />
          <input
            type="text"
            placeholder="Search in menu..."
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
          />
        </div>

        <label className="checkbox-pill">
          <input
            type="checkbox"
            checked={vegOnly}
            onChange={(e) => setVegOnly(e.target.checked)}
          />
          <span>Veg Only</span>
        </label>
      </div>

      {/* Menu Grouped by Category */}
      {categoryNames.length === 0 ? (
        <div className="empty-box">
          No menu items match your current filter.
        </div>
      ) : (
        <div className="menu-sections-list">
          {categoryNames.map((catName) => (
            <MenuCategory
              key={catName}
              categoryName={catName}
              items={groupedMenu[catName]}
              restaurant={restaurant}
              cartItems={cartItems}
              onRequestAdd={handleRequestAdd}
              onIncrease={increaseQuantity}
              onDecrease={decreaseQuantity}
            />
          ))}
        </div>
      )}

      {/* Customer Reviews */}
      <section className="reviews-section">
        <h2>Customer Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="muted-text">
            No reviews yet. Order and share your experience!
          </p>
        ) : (
          <div className="reviews-grid">
            {reviews.map((rev) => (
              <div key={rev._id} className="review-card">
                <div className="review-card-top">
                  <strong>{rev.customer?.name || 'Customer'}</strong>
                  <span className="rating-badge">
                    <FiStar size={12} /> {rev.rating}.0
                  </span>
                </div>
                <p className="review-comment">{rev.comment}</p>
                <span className="muted-text">{formatDate(rev.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <CustomizationModal
        foodItem={customizingFood}
        onClose={() => setCustomizingFood(null)}
        onConfirm={(selectedCustomizations, quantity, specialInstructions) => {
          addItem(
            customizingFood,
            restaurant,
            selectedCustomizations,
            quantity,
            specialInstructions
          );
          setCustomizingFood(null);
        }}
      />
    </div>
  );
}
