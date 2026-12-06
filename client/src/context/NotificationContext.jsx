import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { io } from 'socket.io-client';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const NotificationContext = createContext(null);

function playNotificationTone() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.setValueAtTime(880, now + 0.1); // A5

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  } catch {
    // Ignore audio context restrictions before user interaction
  }
}

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState(false);

  const listenersRef = useRef(new Set());

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.data || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Ignore transient fetch errors
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!user) {
      setConnected(false);
      return;
    }

    const token = localStorage.getItem('foodflow_token');
    if (!token) return;

    const socketUrl = import.meta.env.DEV
      ? '/'
      : (import.meta.env.VITE_API_URL || 'http://localhost:5005/api').replace(/\/api$/, '');

    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    const dispatchToSubscribers = (eventName, payload) => {
      listenersRef.current.forEach((cb) => {
        try {
          cb(eventName, payload);
        } catch {
          // ignore listener errors
        }
      });
    };

    const pushNotification = (notif) => {
      if (!notif) return;
      setNotifications((prev) => {
        if (prev.some((n) => n._id === notif._id)) return prev;
        return [notif, ...prev].slice(0, 25);
      });
      setUnreadCount((c) => c + 1);
      playNotificationTone();

      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(notif.title, { body: notif.message });
        } catch {
          // ignore browser notification errors
        }
      }
    };

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('order:new', (payload) => {
      if (payload?.notification) {
        pushNotification(payload.notification);
        showToast(`${payload.notification.title}: ${payload.notification.message}`, 'info');
      } else if (payload?.order) {
        showToast(`New order ${payload.order.orderNumber} received!`, 'info');
      }
      dispatchToSubscribers('order:new', payload);
    });

    socket.on('order:statusUpdated', (payload) => {
      if (payload?.notification) {
        pushNotification(payload.notification);
        showToast(`${payload.notification.title} — ${payload.notification.message}`, 'success');
      }
      dispatchToSubscribers('order:statusUpdated', payload);
    });

    return () => {
      socket.disconnect();
      setConnected(false);
    };
  }, [user, showToast]);

  const subscribeOrderEvents = useCallback((callback) => {
    listenersRef.current.add(callback);
    return () => {
      listenersRef.current.delete(callback);
    };
  }, []);

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        connected,
        markAsRead,
        markAllAsRead,
        refreshNotifications: fetchNotifications,
        subscribeOrderEvents,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return ctx;
}
