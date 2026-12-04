import { Link } from 'react-router-dom';
import { FiStar, FiClock, FiHeart } from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';
import { formatCurrency, handleImgError } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RestaurantCard({ restaurant }) {
  const { user, toggleFavorite } = useAuth();
  const { showToast } = useToast();

  const isFavorite = user?.favorites?.some(
    (id) => id === restaurant._id || id?._id === restaurant._id
  );

  const handleFavoriteClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast('Please log in to save favorite restaurants.', 'info');
      return;
    }
    try {
      const added = await toggleFavorite(restaurant._id);
      showToast(
        added ? `Saved ${restaurant.name} to favorites` : `Removed from favorites`,
        'success'
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className={`restaurant-card ${!restaurant.isOpen ? 'closed-card' : ''}`}>
      <div className="restaurant-card-img-wrap">
        <img
          src={restaurant.image}
          alt={restaurant.name}
          onError={handleImgError('restaurant')}
          loading="lazy"
        />
        <span
          className={`open-pill ${restaurant.isOpen ? 'is-open' : 'is-closed'}`}
        >
          {restaurant.isOpen ? 'Open Now' : 'Closed'}
        </span>
        {user?.role === 'customer' && (
          <button
            type="button"
            className={`fav-icon-btn ${isFavorite ? 'active' : ''}`}
            onClick={handleFavoriteClick}
            title={isFavorite ? 'Remove from favorites' : 'Save restaurant'}
          >
            {isFavorite ? <FaHeart size={15} /> : <FiHeart size={15} />}
          </button>
        )}
      </div>

      <div className="restaurant-card-body">
        <div className="restaurant-card-top">
          <h3 className="restaurant-name">{restaurant.name}</h3>
          <span className="rating-badge">
            <FiStar size={12} /> {restaurant.rating ? restaurant.rating.toFixed(1) : 'New'}
          </span>
        </div>

        <p className="restaurant-cuisines">
          {restaurant.cuisineTypes?.join(' • ')} • {restaurant.city}
        </p>

        <div className="restaurant-meta-row">
          <span>
            <FiClock size={13} /> {restaurant.estimatedDeliveryTime} mins
          </span>
          <span>Delivery: {formatCurrency(restaurant.deliveryFee)}</span>
          <span>Min: {formatCurrency(restaurant.minimumOrder)}</span>
        </div>

        <Link to={`/restaurants/${restaurant._id}`} className="btn btn-outline btn-full">
          View Menu
        </Link>
      </div>
    </div>
  );
}
