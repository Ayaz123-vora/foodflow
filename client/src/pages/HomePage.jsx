import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiSearch, FiArrowRight, FiTag, FiStar } from 'react-icons/fi';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import RestaurantCard from '../components/RestaurantCard';
import CustomizationModal from '../components/CustomizationModal';
import { formatCurrency, handleImgError } from '../utils/formatters';

export default function HomePage() {
  const { deliveryCity } = useAuth();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState('');
  const [categories, setCategories] = useState([]);
  const [featuredRestaurants, setFeaturedRestaurants] = useState([]);
  const [popularFoods, setPopularFoods] = useState([]);
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [customizingFood, setCustomizingFood] = useState(null);

  useEffect(() => {
    let ignore = false;
    async function loadHomeData() {
      setLoading(true);
      setError('');
      try {
        const cityParam =
          deliveryCity && deliveryCity !== 'All Cities' ? deliveryCity : undefined;

        const [catRes, restRes, foodRes, couponRes] = await Promise.all([
          api.get('/categories'),
          api.get('/restaurants', {
            params: { featured: 'true', limit: 6, city: cityParam },
          }),
          api.get('/foods', {
            params: { popular: 'true', availableOnly: 'true', limit: 8 },
          }),
          api.get('/coupons/active'),
        ]);

        if (ignore) return;
        setCategories(catRes.data.data || []);
        setFeaturedRestaurants(restRes.data.data || []);
        setPopularFoods(foodRes.data.data || []);
        setActiveCoupons(couponRes.data.data || []);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      ignore = true;
    };
  }, [deliveryCity]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/restaurants?search=${encodeURIComponent(q)}` : '/restaurants');
  };

  const handleQuickAddFood = (food) => {
    if (!food.restaurant?.isOpen || !food.restaurant?.isActive) {
      showToast('This restaurant is currently closed.', 'info');
      return;
    }
    if (food.customizations?.length > 0) {
      setCustomizingFood(food);
      return;
    }
    addItem(food, food.restaurant, [], 1, '');
  };

  const handleCopyCode = (code) => {
    navigator.clipboard?.writeText(code);
    showToast(`Promo code ${code} copied!`, 'success');
  };

  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="container hero-inner">
          <div className="hero-content">
            <span className="hero-eyebrow">
              Delivering across {deliveryCity === 'All Cities' ? '5 major cities' : deliveryCity}
            </span>
            <h1>Craving something fresh? Order from the best kitchens near you.</h1>
            <p>
              Discover curated local restaurants, customize dishes your way, and track
              every step from kitchen to doorstep.
            </p>
            <form className="hero-search-form" onSubmit={handleSearchSubmit}>
              <div className="hero-search-input-wrap">
                <FiSearch size={18} />
                <input
                  type="text"
                  placeholder="Search for Biryani, Pizza, Paneer Tikka, or restaurants..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Find Food
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="container home-sections">
        {/* Categories */}
        <section className="page-section">
          <div className="section-head">
            <div>
              <h2>Browse by Category</h2>
              <p className="muted-text">Explore dishes across your favorite food categories</p>
            </div>
            <Link to="/restaurants" className="link-arrow">
              All Restaurants <FiArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="loading-box">Loading categories...</div>
          ) : error ? (
            <div className="error-box">{error}</div>
          ) : (
            <div className="categories-strip">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/restaurants?search=${encodeURIComponent(cat.name)}`}
                  className="category-chip-card"
                >
                  <img
                    src={cat.image}
                    alt={cat.name}
                    onError={handleImgError('food')}
                  />
                  <span>{cat.name}</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Active Promotions */}
        {activeCoupons.length > 0 && (
          <section className="page-section">
            <div className="promo-banner-grid">
              {activeCoupons.slice(0, 3).map((coupon) => (
                <div key={coupon._id} className="promo-card">
                  <div className="promo-card-top">
                    <span className="promo-tag">
                      <FiTag size={13} /> OFFER
                    </span>
                    <button
                      type="button"
                      className="promo-code-btn"
                      onClick={() => handleCopyCode(coupon.code)}
                      title="Copy promo code"
                    >
                      {coupon.code}
                    </button>
                  </div>
                  <p className="promo-desc">{coupon.description}</p>
                  <span className="promo-scope">
                    {coupon.restaurant?.name
                      ? `Valid at ${coupon.restaurant.name}`
                      : 'Valid across all restaurants'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Featured Restaurants */}
        <section className="page-section">
          <div className="section-head">
            <div>
              <h2>Featured Restaurants</h2>
              <p className="muted-text">Top-rated kitchens handpicked for quality and speed</p>
            </div>
            <Link to="/restaurants" className="link-arrow">
              View All <FiArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="loading-box">Loading featured restaurants...</div>
          ) : error ? (
            <div className="error-box">Unable to load restaurants. {error}</div>
          ) : featuredRestaurants.length === 0 ? (
            <div className="empty-box">
              No featured restaurants found in {deliveryCity}.{' '}
              <Link to="/restaurants">Browse all cities</Link>
            </div>
          ) : (
            <div className="restaurants-grid">
              {featuredRestaurants.map((rest) => (
                <RestaurantCard key={rest._id} restaurant={rest} />
              ))}
            </div>
          )}
        </section>

        {/* Popular Food Items */}
        <section className="page-section">
          <div className="section-head">
            <div>
              <h2>Popular Dishes</h2>
              <p className="muted-text">Most ordered dishes on FoodFlow right now</p>
            </div>
          </div>

          {loading ? (
            <div className="loading-box">Loading popular dishes...</div>
          ) : popularFoods.length === 0 ? (
            <div className="empty-box">No popular dishes available right now.</div>
          ) : (
            <div className="popular-foods-grid">
              {popularFoods.map((food) => (
                <div key={food._id} className="popular-food-card">
                  <Link to={`/restaurants/${food.restaurant?._id}`} className="popular-food-img">
                    <img
                      src={food.image}
                      alt={food.name}
                      onError={handleImgError('food')}
                      loading="lazy"
                    />
                  </Link>
                  <div className="popular-food-body">
                    <div className="popular-food-top">
                      <span
                        className={`veg-indicator ${
                          food.isVegetarian ? 'veg' : 'non-veg'
                        }`}
                      >
                        <span className="veg-dot" />
                      </span>
                      <span className="rating-mini">
                        <FiStar size={12} /> {food.rating?.toFixed(1) || '4.2'}
                      </span>
                    </div>
                    <h4>{food.name}</h4>
                    <Link
                      to={`/restaurants/${food.restaurant?._id}`}
                      className="popular-rest-link"
                    >
                      {food.restaurant?.name}
                    </Link>
                    <div className="popular-food-bottom">
                      <strong>{formatCurrency(food.price)}</strong>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleQuickAddFood(food)}
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <CustomizationModal
        foodItem={customizingFood}
        onClose={() => setCustomizingFood(null)}
        onConfirm={(selectedCustomizations, quantity, specialInstructions) => {
          addItem(
            customizingFood,
            customizingFood.restaurant,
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
