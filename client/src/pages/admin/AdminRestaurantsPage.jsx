import { useCallback, useEffect, useState } from 'react';
import { FiSearch, FiEye } from 'react-icons/fi';
import api from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import Pagination from '../../components/Pagination';
import { formatCurrency, handleImgError } from '../../utils/formatters';

export default function AdminRestaurantsPage() {
  const { showToast } = useToast();

  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedRest, setSelectedRest] = useState(null);

  const debouncedSearch = useDebounce(search, 300);

  const fetchRestaurants = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/restaurants/admin/all', {
        params: {
          page,
          limit: 10,
          search: debouncedSearch || undefined,
          isActive: activeFilter || undefined,
        },
      });
      setRestaurants(res.data.data || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, activeFilter, showToast]);

  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  const handleToggleActive = async (rest) => {
    try {
      const res = await api.patch(`/restaurants/${rest._id}/status`, {
        isActive: !rest.isActive,
      });
      setRestaurants((prev) =>
        prev.map((r) => (r._id === rest._id ? { ...r, isActive: res.data.data.isActive } : r))
      );
      showToast(res.data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <h1>Manage Restaurants</h1>
      <p className="muted-text" style={{ marginBottom: '1.25rem' }}>
        Review partner restaurants and activate or deactivate listings
      </p>

      <div className="filter-panel" style={{ marginBottom: '1rem' }}>
        <div className="filter-controls">
          <div className="filter-search-wrap" style={{ flex: 1 }}>
            <FiSearch size={16} />
            <input
              type="text"
              placeholder="Search restaurant name, city, or cuisine..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Status</option>
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-box">Loading restaurants...</div>
      ) : restaurants.length === 0 ? (
        <div className="empty-box">No restaurants found.</div>
      ) : (
        <div className="table-responsive card-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Restaurant</th>
                <th>Owner</th>
                <th>City</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {restaurants.map((rest) => (
                <tr key={rest._id}>
                  <td>
                    <div className="table-dish-cell">
                      <img
                        src={rest.image}
                        alt={rest.name}
                        onError={handleImgError('restaurant')}
                      />
                      <div>
                        <strong>{rest.name}</strong>
                        <small className="muted-text" style={{ display: 'block' }}>
                          {rest.cuisineTypes?.join(', ')}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>{rest.owner?.name}</div>
                    <small className="muted-text">{rest.owner?.email}</small>
                  </td>
                  <td>{rest.city}</td>
                  <td>
                    ★ {rest.rating?.toFixed(1) || 'New'} ({rest.reviewCount || 0})
                  </td>
                  <td>
                    <span
                      className={`status-badge ${
                        rest.isActive ? 'status-delivered' : 'status-cancelled'
                      }`}
                    >
                      {rest.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setSelectedRest(rest)}
                      >
                        <FiEye size={14} /> Details
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          rest.isActive ? 'btn-danger' : 'btn-primary'
                        }`}
                        onClick={() => handleToggleActive(rest)}
                      >
                        {rest.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {selectedRest && (
        <div className="modal-backdrop" onClick={() => setSelectedRest(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedRest.name}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedRest(null)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <p>{selectedRest.description}</p>
              <hr className="divider" />
              <p>
                <strong>Address:</strong> {selectedRest.address}, {selectedRest.city},{' '}
                {selectedRest.state} – {selectedRest.postalCode}
              </p>
              <p>
                <strong>Contact:</strong> {selectedRest.phone} • {selectedRest.email}
              </p>
              <p>
                <strong>Delivery Fee:</strong> {formatCurrency(selectedRest.deliveryFee)} |{' '}
                <strong>Min Order:</strong> {formatCurrency(selectedRest.minimumOrder)} |{' '}
                <strong>Est Time:</strong> {selectedRest.estimatedDeliveryTime} mins
              </p>
              <p>
                <strong>Open Status:</strong>{' '}
                {selectedRest.isOpen ? 'Currently Open' : 'Closed'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
