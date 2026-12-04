import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSearch, FiFilter, FiX } from 'react-icons/fi';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import RestaurantCard from '../components/RestaurantCard';
import Pagination from '../components/Pagination';

const CUISINES = [
  'Indian',
  'South Indian',
  'Biryani',
  'Italian',
  'Pizza',
  'Chinese',
  'Burgers',
  'Fast Food',
  'Mexican',
  'Bakery',
  'Desserts',
];

export default function RestaurantsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, deliveryCity } = useAuth();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [cuisine, setCuisine] = useState(searchParams.get('cuisine') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [maxDeliveryFee, setMaxDeliveryFee] = useState(
    searchParams.get('maxDeliveryFee') || ''
  );
  const [maxDeliveryTime, setMaxDeliveryTime] = useState(
    searchParams.get('maxDeliveryTime') || ''
  );
  const [isOpen, setIsOpen] = useState(searchParams.get('isOpen') === 'true');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState(searchParams.get('sort') || 'topRated');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const debouncedSearch = useDebounce(search, 350);

  const [restaurants, setRestaurants] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRestaurants = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        limit: 9,
        sort,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (cuisine) params.cuisine = cuisine;
      if (minRating) params.minRating = minRating;
      if (maxDeliveryFee) params.maxDeliveryFee = maxDeliveryFee;
      if (maxDeliveryTime) params.maxDeliveryTime = maxDeliveryTime;
      if (isOpen) params.isOpen = 'true';
      if (deliveryCity && deliveryCity !== 'All Cities') params.city = deliveryCity;

      const res = await api.get('/restaurants', { params });
      let list = res.data.data || [];

      if (favoritesOnly && user?.favorites) {
        const favIds = new Set(user.favorites.map((f) => f.toString()));
        list = list.filter((r) => favIds.has(r._id));
      }

      setRestaurants(list);
      setTotal(res.data.total || list.length);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      setError(err.message || 'Unable to load restaurants. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [
    page,
    sort,
    debouncedSearch,
    cuisine,
    minRating,
    maxDeliveryFee,
    maxDeliveryTime,
    isOpen,
    deliveryCity,
    favoritesOnly,
    user?.favorites,
  ]);

  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  const handleResetFilters = () => {
    setSearch('');
    setCuisine('');
    setMinRating('');
    setMaxDeliveryFee('');
    setMaxDeliveryTime('');
    setIsOpen(false);
    setFavoritesOnly(false);
    setSort('topRated');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="container page-container">
      <div className="page-header-row">
        <div>
          <h1>Discover Restaurants</h1>
          <p className="muted-text">
            {deliveryCity === 'All Cities'
              ? 'Showing restaurants across all cities'
              : `Delivering in ${deliveryCity}`}
            {total > 0 && ` • ${total} results`}
          </p>
        </div>

        <div className="sort-box">
          <label htmlFor="sort-select">Sort by:</label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="topRated">Top Rated</option>
            <option value="fastest">Fastest Delivery</option>
            <option value="lowestFee">Lowest Delivery Fee</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="filter-panel">
        <div className="filter-search-wrap">
          <FiSearch size={17} />
          <input
            type="text"
            placeholder="Search restaurants, dishes, or cuisines (e.g., Pizza, Biryani)..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button
              type="button"
              className="clear-input-btn"
              onClick={() => setSearch('')}
            >
              <FiX size={15} />
            </button>
          )}
        </div>

        <div className="filter-controls">
          <select
            value={cuisine}
            onChange={(e) => {
              setCuisine(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by cuisine"
          >
            <option value="">All Cuisines</option>
            {CUISINES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={minRating}
            onChange={(e) => {
              setMinRating(e.target.value);
              setPage(1);
            }}
            aria-label="Minimum rating"
          >
            <option value="">Any Rating</option>
            <option value="4.5">4.5★ & above</option>
            <option value="4">4.0★ & above</option>
            <option value="3.5">3.5★ & above</option>
          </select>

          <select
            value={maxDeliveryFee}
            onChange={(e) => {
              setMaxDeliveryFee(e.target.value);
              setPage(1);
            }}
            aria-label="Maximum delivery fee"
          >
            <option value="">Any Delivery Fee</option>
            <option value="20">Up to ₹20</option>
            <option value="30">Up to ₹30</option>
            <option value="40">Up to ₹40</option>
          </select>

          <select
            value={maxDeliveryTime}
            onChange={(e) => {
              setMaxDeliveryTime(e.target.value);
              setPage(1);
            }}
            aria-label="Maximum delivery time"
          >
            <option value="">Any Delivery Time</option>
            <option value="25">Under 25 mins</option>
            <option value="35">Under 35 mins</option>
            <option value="45">Under 45 mins</option>
          </select>

          <label className="checkbox-pill">
            <input
              type="checkbox"
              checked={isOpen}
              onChange={(e) => {
                setIsOpen(e.target.checked);
                setPage(1);
              }}
            />
            <span>Open Now</span>
          </label>

          {user?.role === 'customer' && (
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={favoritesOnly}
                onChange={(e) => setFavoritesOnly(e.target.checked)}
              />
              <span>Favorites</span>
            </label>
          )}

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleResetFilters}
          >
            <FiFilter size={14} /> Reset
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-box">Loading restaurants...</div>
      ) : error ? (
        <div className="error-box">
          <p>{error}</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={fetchRestaurants}>
            Retry
          </button>
        </div>
      ) : restaurants.length === 0 ? (
        <div className="empty-box">
          <h3>No restaurants found</h3>
          <p>Try adjusting your filters or clearing the search term.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleResetFilters}>
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <div className="restaurants-grid">
            {restaurants.map((rest) => (
              <RestaurantCard key={rest._id} restaurant={rest} />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
