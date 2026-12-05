import { useEffect, useState } from 'react';
import { FiTrash2, FiPlus } from 'react-icons/fi';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function AdminCatalogPage() {
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  const [catForm, setCatForm] = useState({ name: '', description: '' });
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 15,
    minOrderAmount: 200,
    maxDiscount: 100,
    expiresAt: '',
  });

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/coupons')])
      .then(([catRes, couponRes]) => {
        setCategories(catRes.data.data || []);
        setCoupons(couponRes.data.data || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/categories', catForm);
      setCategories((prev) => [...prev, res.data.data]);
      setCatForm({ name: '', description: '' });
      showToast('Category added!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/categories/${id}`);
      setCategories((prev) => prev.filter((c) => c._id !== id));
      showToast('Category deleted', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddCoupon = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...couponForm,
        discountValue: Number(couponForm.discountValue),
        minOrderAmount: Number(couponForm.minOrderAmount),
        maxDiscount: couponForm.maxDiscount ? Number(couponForm.maxDiscount) : null,
      };
      const res = await api.post('/coupons', payload);
      setCoupons((prev) => [res.data.data, ...prev]);
      setCouponForm({
        code: '',
        description: '',
        discountType: 'percentage',
        discountValue: 15,
        minOrderAmount: 200,
        maxDiscount: 100,
        expiresAt: '',
      });
      showToast('Promo coupon created!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCoupon = async (id) => {
    if (!window.confirm('Delete this coupon?')) return;
    try {
      await api.delete(`/coupons/${id}`);
      setCoupons((prev) => prev.filter((c) => c._id !== id));
      showToast('Coupon deleted', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <div className="loading-box">Loading catalog...</div>;

  return (
    <div>
      <h1>Categories & Promo Coupons</h1>
      <p className="muted-text" style={{ marginBottom: '1.5rem' }}>
        Manage platform food categories and active discount coupons
      </p>

      <div className="dashboard-two-col">
        {/* Categories */}
        <div className="card-panel">
          <h3>Food Categories ({categories.length})</h3>
          <form onSubmit={handleAddCategory} className="inline-add-form">
            <input
              type="text"
              placeholder="Category name"
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Short description"
              value={catForm.description}
              onChange={(e) =>
                setCatForm({ ...catForm, description: e.target.value })
              }
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <FiPlus size={14} /> Add
            </button>
          </form>

          <table className="data-table" style={{ marginTop: '1rem' }}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat._id}>
                  <td>
                    <strong>{cat.name}</strong>
                  </td>
                  <td className="muted-text">{cat.description}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-danger-btn"
                      onClick={() => handleDeleteCategory(cat._id)}
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Coupons */}
        <div className="card-panel">
          <h3>Promo Coupons ({coupons.length})</h3>
          <form onSubmit={handleAddCoupon} className="coupon-admin-form">
            <div className="form-grid-2">
              <div className="form-group">
                <label>Code *</label>
                <input
                  type="text"
                  placeholder="SAVE25"
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, code: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select
                  value={couponForm.discountType}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, discountType: e.target.value })
                  }
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Description *</label>
              <input
                type="text"
                placeholder="15% off on orders above ₹200"
                value={couponForm.description}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, description: e.target.value })
                }
                required
              />
            </div>
            <div className="form-grid-3">
              <div className="form-group">
                <label>Value *</label>
                <input
                  type="number"
                  min="1"
                  value={couponForm.discountValue}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, discountValue: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label>Min Order</label>
                <input
                  type="number"
                  min="0"
                  value={couponForm.minOrderAmount}
                  onChange={(e) =>
                    setCouponForm({
                      ...couponForm,
                      minOrderAmount: e.target.value,
                    })
                  }
                />
              </div>
              <div className="form-group">
                <label>Expires *</label>
                <input
                  type="date"
                  value={couponForm.expiresAt}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, expiresAt: e.target.value })
                  }
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              <FiPlus size={14} /> Create Coupon
            </button>
          </form>

          <table className="data-table" style={{ marginTop: '1rem' }}>
            <thead>
              <tr>
                <th>Code</th>
                <th>Offer</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c._id}>
                  <td>
                    <strong>{c.code}</strong>
                  </td>
                  <td>{c.description}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-danger-btn"
                      onClick={() => handleDeleteCoupon(c._id)}
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
