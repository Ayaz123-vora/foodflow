import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiBell, FiCheckCircle } from 'react-icons/fi';
import { useNotifications } from '../context/NotificationContext';
import { formatDateTime } from '../utils/formatters';

export default function NotificationBell({ variant = 'light' }) {
  const {
    notifications,
    unreadCount,
    connected,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleOpenNotification = async (notif) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
    }
    setOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  return (
    <div className="notif-bell-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`notif-bell-btn ${variant === 'dark' ? 'dark' : ''}`}
        onClick={() => setOpen((o) => !o)}
        title={connected ? 'Live notifications active' : 'Notifications'}
        aria-label="Notifications"
      >
        <FiBell size={18} />
        <span
          className={`live-dot ${connected ? 'online' : ''}`}
          title={connected ? 'Live connected' : 'Connecting'}
        />
        {unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-dropdown-header">
            <div>
              <strong>Notifications</strong>
              <span className="notif-live-label">
                {connected ? 'Live' : 'Syncing'}
              </span>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notif-mark-all-btn"
                onClick={markAllAsRead}
              >
                <FiCheckCircle size={13} /> Mark all read
              </button>
            )}
          </div>

          <div className="notif-list">
            {notifications.length === 0 ? (
              <div className="notif-empty">
                No notifications yet. Order updates will appear here in real time.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  className={`notif-item ${!n.isRead ? 'unread' : ''}`}
                  onClick={() => handleOpenNotification(n)}
                >
                  <div className="notif-item-top">
                    <strong>{n.title}</strong>
                    {!n.isRead && <span className="notif-unread-dot" />}
                  </div>
                  <p>{n.message}</p>
                  <span className="notif-time">{formatDateTime(n.createdAt)}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
