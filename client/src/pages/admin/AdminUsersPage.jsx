import { useCallback, useEffect, useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import api from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import Pagination from '../../components/Pagination';
import { formatDate } from '../../utils/formatters';

export default function AdminUsersPage() {
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const debouncedSearch = useDebounce(search, 300);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users', {
        params: {
          page,
          limit: 12,
          search: debouncedSearch || undefined,
          role: roleFilter || undefined,
        },
      });
      setUsers(res.data.data || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, showToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleUser = async (userItem) => {
    try {
      const res = await api.patch(`/users/${userItem._id}/status`, {
        isActive: !userItem.isActive,
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === userItem._id ? res.data.data : u))
      );
      showToast(res.data.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <h1>User Management</h1>
      <p className="muted-text" style={{ marginBottom: '1.25rem' }}>
        Monitor customers, restaurant owners, and account statuses
      </p>

      <div className="filter-panel" style={{ marginBottom: '1rem' }}>
        <div className="filter-controls">
          <div className="filter-search-wrap" style={{ flex: 1 }}>
            <FiSearch size={16} />
            <input
              type="text"
              placeholder="Search by name, email, or phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            <option value="customer">Customers</option>
            <option value="restaurant">Restaurant Users</option>
            <option value="admin">Admins</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-box">Loading users...</div>
      ) : users.length === 0 ? (
        <div className="empty-box">No users found.</div>
      ) : (
        <div className="table-responsive card-panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <strong>{u.name}</strong>
                  </td>
                  <td>{u.email}</td>
                  <td>{u.phone}</td>
                  <td>
                    <span className="mini-tag">{u.role}</span>
                  </td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td>
                    <span
                      className={`status-badge ${
                        u.isActive ? 'status-delivered' : 'status-cancelled'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          u.isActive ? 'btn-danger' : 'btn-primary'
                        }`}
                        onClick={() => handleToggleUser(u)}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}
