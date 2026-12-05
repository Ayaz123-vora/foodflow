import { useCallback, useEffect, useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiSearch } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, handleImgError } from '../../utils/formatters';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  category: '',
  image: '',
  isVegetarian: true,
  isVegan: false,
  spiceLevel: 'Medium',
  preparationTime: 20,
  isAvailable: true,
};

export default function RestaurantMenuPage() {
  const { showToast } = useToast();

  const [restaurant, setRestaurant] = useState(null);
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [restRes, catRes] = await Promise.all([
        api.get('/restaurants/my'),
        api.get('/categories'),
      ]);
      const myRest = restRes.data.data;
      setRestaurant(myRest);
      setCategories(catRes.data.data || []);

      if (myRest) {
        const foodsRes = await api.get('/foods', {
          params: { restaurant: myRest._id, limit: 100 },
        });
        setFoods(foodsRes.data.data || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?._id || '',
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item._id);
    setForm({
      name: item.name || '',
      description: item.description || '',
      price: item.price || '',
      category: item.category?._id || item.category || '',
      image: item.image || '',
      isVegetarian: Boolean(item.isVegetarian),
      isVegan: Boolean(item.isVegan),
      spiceLevel: item.spiceLevel || 'Medium',
      preparationTime: item.preparationTime || 20,
      isAvailable: Boolean(item.isAvailable),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || Number(form.price) <= 0 || !form.category) {
      showToast('Food name, valid price, and category are required.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        preparationTime: Number(form.preparationTime),
        image: form.image.trim() || undefined,
      };

      if (editingId) {
        const res = await api.patch(`/foods/${editingId}`, payload);
        setFoods((prev) =>
          prev.map((f) => (f._id === editingId ? res.data.data : f))
        );
        showToast('Food item updated!', 'success');
      } else {
        const res = await api.post('/foods', payload);
        setFoods((prev) => [res.data.data, ...prev]);
        showToast('Food item added to menu!', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      const res = await api.patch(`/foods/${item._id}`, {
        isAvailable: !item.isAvailable,
      });
      setFoods((prev) =>
        prev.map((f) => (f._id === item._id ? res.data.data : f))
      );
      showToast(
        `${item.name} marked ${res.data.data.isAvailable ? 'Available' : 'Unavailable'}`,
        'success'
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from your menu?`)) return;
    try {
      await api.delete(`/foods/${item._id}`);
      setFoods((prev) => prev.filter((f) => f._id !== item._id));
      showToast('Food item deleted.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <div className="loading-box">Loading menu items...</div>;
  if (error) return <div className="error-box">{error}</div>;

  if (!restaurant) {
    return (
      <div className="empty-box">
        Please create your restaurant profile before managing your menu.
      </div>
    );
  }

  const filteredFoods = foods.filter((f) =>
    f.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1>Menu Management</h1>
          <p className="muted-text">
            {restaurant.name} • {foods.length} items on menu
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <FiPlus size={16} /> Add Food Item
        </button>
      </div>

      <div className="filter-panel" style={{ marginBottom: '1rem' }}>
        <div className="filter-search-wrap">
          <FiSearch size={16} />
          <input
            type="text"
            placeholder="Search menu items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filteredFoods.length === 0 ? (
        <div className="empty-box">No menu items found.</div>
      ) : (
        <div className="table-responsive card-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Dish</th>
                <th>Category</th>
                <th>Price</th>
                <th>Diet / Spice</th>
                <th>Availability</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredFoods.map((item) => (
                <tr key={item._id}>
                  <td>
                    <div className="table-dish-cell">
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={handleImgError('food')}
                      />
                      <div>
                        <strong>{item.name}</strong>
                        <small className="muted-text" style={{ display: 'block' }}>
                          ~{item.preparationTime} mins
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>{item.category?.name || 'Uncategorized'}</td>
                  <td>
                    <strong>{formatCurrency(item.price)}</strong>
                  </td>
                  <td>
                    <span
                      className={`veg-indicator ${
                        item.isVegetarian ? 'veg' : 'non-veg'
                      }`}
                    >
                      <span className="veg-dot" />
                    </span>{' '}
                    {item.spiceLevel}
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`status-badge clickable ${
                        item.isAvailable ? 'status-delivered' : 'status-cancelled'
                      }`}
                      onClick={() => handleToggleAvailability(item)}
                      title="Click to toggle availability"
                    >
                      {item.isAvailable ? 'Available' : 'Unavailable'}
                    </button>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEditModal(item)}
                      >
                        <FiEdit2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(item)}
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingId ? 'Edit Food Item' : 'Add New Food Item'}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSave} className="modal-body">
              <div className="form-group">
                <label>Food Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label>Price (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    required
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label>Spice Level</label>
                  <select
                    value={form.spiceLevel}
                    onChange={(e) =>
                      setForm({ ...form, spiceLevel: e.target.value })
                    }
                  >
                    {['None', 'Mild', 'Medium', 'Hot', 'Extra Hot'].map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Prep Time (mins)</label>
                  <input
                    type="number"
                    min="5"
                    max="120"
                    value={form.preparationTime}
                    onChange={(e) =>
                      setForm({ ...form, preparationTime: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Image URL</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                />
              </div>

              <div className="checkbox-row">
                <label className="checkbox-pill">
                  <input
                    type="checkbox"
                    checked={form.isVegetarian}
                    onChange={(e) =>
                      setForm({ ...form, isVegetarian: e.target.checked })
                    }
                  />
                  <span>Vegetarian</span>
                </label>
                <label className="checkbox-pill">
                  <input
                    type="checkbox"
                    checked={form.isVegan}
                    onChange={(e) => setForm({ ...form, isVegan: e.target.checked })}
                  />
                  <span>Vegan</span>
                </label>
                <label className="checkbox-pill">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) =>
                      setForm({ ...form, isAvailable: e.target.checked })
                    }
                  />
                  <span>Available</span>
                </label>
              </div>

              <div className="modal-footer-bar">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Update Item' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
