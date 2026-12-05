import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import RestaurantCard from '../components/RestaurantCard';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    postalCode: user?.address?.postalCode || '',
  });
  const [saving, setSaving] = useState(false);
  const [favoriteRestaurants, setFavoriteRestaurants] = useState([]);

  useEffect(() => {
    if (!user?.favorites?.length) {
      setFavoriteRestaurants([]);
      return;
    }
    let ignore = false;
    api
      .get('/restaurants', { params: { limit: 50 } })
      .then((res) => {
        if (ignore) return;
        const favSet = new Set(user.favorites.map((id) => id.toString()));
        setFavoriteRestaurants(
          (res.data.data || []).filter((r) => favSet.has(r._id))
        );
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [user?.favorites]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        name: form.name,
        phone: form.phone,
        address: {
          street: form.street,
          city: form.city,
          state: form.state,
          postalCode: form.postalCode,
        },
      });
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container page-container">
      <h1>My Profile</h1>
      <p className="muted-text" style={{ marginBottom: '1.5rem' }}>
        Manage your account details and saved favorite restaurants
      </p>

      <div className="profile-grid">
        <form onSubmit={handleSubmit} className="card-panel">
          <h3>Personal & Delivery Info</h3>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={user?.email || ''} disabled />
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label>Street Address</label>
            <input
              type="text"
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
            />
          </div>
          <div className="form-grid-3">
            <div className="form-group">
              <label>City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Postal Code</label>
              <input
                type="text"
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <div>
          <h3 style={{ marginBottom: '1rem' }}>
            Saved Favorite Restaurants ({favoriteRestaurants.length})
          </h3>
          {favoriteRestaurants.length === 0 ? (
            <div className="empty-box">
              Tap the heart icon on any restaurant card to save it here.
            </div>
          ) : (
            <div className="restaurants-grid-2">
              {favoriteRestaurants.map((rest) => (
                <RestaurantCard key={rest._id} restaurant={rest} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
