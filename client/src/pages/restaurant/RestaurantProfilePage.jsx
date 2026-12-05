import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const ALL_CUISINES = [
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

export default function RestaurantProfilePage() {
  const { showToast } = useToast();
  const [restaurantId, setRestaurantId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    cuisineTypes: ['Indian'],
    image: '',
    deliveryFee: 30,
    minimumOrder: 150,
    estimatedDeliveryTime: 30,
    openTime: '09:00',
    closeTime: '23:00',
    isOpen: true,
  });

  useEffect(() => {
    api
      .get('/restaurants/my')
      .then((res) => {
        const rest = res.data.data;
        if (rest) {
          setRestaurantId(rest._id);
          setForm({
            name: rest.name || '',
            description: rest.description || '',
            phone: rest.phone || '',
            email: rest.email || '',
            address: rest.address || '',
            city: rest.city || '',
            state: rest.state || '',
            postalCode: rest.postalCode || '',
            cuisineTypes: rest.cuisineTypes || [],
            image: rest.image || '',
            deliveryFee: rest.deliveryFee ?? 30,
            minimumOrder: rest.minimumOrder ?? 150,
            estimatedDeliveryTime: rest.estimatedDeliveryTime ?? 30,
            openTime: rest.operatingHours?.openTime || '09:00',
            closeTime: rest.operatingHours?.closeTime || '23:00',
            isOpen: rest.isOpen ?? true,
          });
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const toggleCuisine = (cuisine) => {
    setForm((prev) => {
      const exists = prev.cuisineTypes.includes(cuisine);
      return {
        ...prev,
        cuisineTypes: exists
          ? prev.cuisineTypes.filter((c) => c !== cuisine)
          : [...prev.cuisineTypes, cuisine],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.cuisineTypes.length === 0) {
      showToast('Select at least one cuisine type.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        phone: form.phone,
        email: form.email,
        address: form.address,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        cuisineTypes: form.cuisineTypes,
        image: form.image || undefined,
        deliveryFee: Number(form.deliveryFee),
        minimumOrder: Number(form.minimumOrder),
        estimatedDeliveryTime: Number(form.estimatedDeliveryTime),
        operatingHours: {
          openTime: form.openTime,
          closeTime: form.closeTime,
        },
        isOpen: form.isOpen,
      };

      if (restaurantId) {
        await api.patch(`/restaurants/${restaurantId}`, payload);
        showToast('Restaurant profile updated!', 'success');
      } else {
        const res = await api.post('/restaurants', payload);
        setRestaurantId(res.data.data._id);
        showToast('Restaurant profile created!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-box">Loading restaurant profile...</div>;

  return (
    <div>
      <h1>{restaurantId ? 'Manage Restaurant Profile' : 'Create Your Restaurant'}</h1>
      <p className="muted-text" style={{ marginBottom: '1.5rem' }}>
        Keep your kitchen hours, delivery fees, and contact details up to date.
      </p>

      <form onSubmit={handleSubmit} className="card-panel form-card-wide">
        <div className="form-grid-2">
          <div className="form-group">
            <label>Restaurant Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Contact Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Description *</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label>Phone *</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Cover Image URL</label>
            <input
              type="url"
              placeholder="https://images.unsplash.com/..."
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label>Street Address *</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />
        </div>

        <div className="form-grid-3">
          <div className="form-group">
            <label>City *</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>State *</label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Postal Code *</label>
            <input
              type="text"
              value={form.postalCode}
              onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Cuisine Types *</label>
          <div className="cuisine-checkboxes">
            {ALL_CUISINES.map((c) => (
              <label key={c} className="checkbox-pill">
                <input
                  type="checkbox"
                  checked={form.cuisineTypes.includes(c)}
                  onChange={() => toggleCuisine(c)}
                />
                <span>{c}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="form-grid-3">
          <div className="form-group">
            <label>Delivery Fee (₹)</label>
            <input
              type="number"
              min="0"
              value={form.deliveryFee}
              onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Minimum Order (₹)</label>
            <input
              type="number"
              min="0"
              value={form.minimumOrder}
              onChange={(e) => setForm({ ...form, minimumOrder: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Est. Delivery Time (mins)</label>
            <input
              type="number"
              min="10"
              value={form.estimatedDeliveryTime}
              onChange={(e) =>
                setForm({ ...form, estimatedDeliveryTime: e.target.value })
              }
              required
            />
          </div>
        </div>

        <div className="form-grid-3">
          <div className="form-group">
            <label>Opening Time</label>
            <input
              type="time"
              value={form.openTime}
              onChange={(e) => setForm({ ...form, openTime: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Closing Time</label>
            <input
              type="time"
              value={form.closeTime}
              onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
            <label className="checkbox-pill">
              <input
                type="checkbox"
                checked={form.isOpen}
                onChange={(e) => setForm({ ...form, isOpen: e.target.checked })}
              />
              <span>Currently Open for Orders</span>
            </label>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : restaurantId ? 'Save Changes' : 'Create Restaurant'}
        </button>
      </form>
    </div>
  );
}
