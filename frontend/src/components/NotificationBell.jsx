import { useEffect, useState } from "react";
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
} from "../services/notificationService";

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadUnreadCount = async () => {
      try {
        const data = await getUnreadCount();
        if (active) setUnreadCount(data.count);
      } catch (error) {
        console.error("Failed to load unread count", error);
      }
    };

    loadUnreadCount();

    const interval = setInterval(loadUnreadCount, 30000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const handleToggle = async () => {
    if (open) {
      setOpen(false);
      return;
    }

    setOpen(true);
    setLoading(true);
    setError("");

    try {
      const data = await getNotifications();
      setNotifications(data.notifications);
      setUnreadCount(
        data.notifications.filter((item) => !item.isRead).length
      );
    } catch {
      setError("Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notification) => {
    if (notification.isRead) return;

    try {
      await markAsRead(notification._id);

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === notification._id
            ? { ...item, isRead: true }
            : item
        )
      );

      const data = await getUnreadCount();
      setUnreadCount(data.count);
    } catch {
      setError("Failed to update notification.");
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={open}
        className="relative rounded-lg p-2 text-heading transition hover:bg-primary-soft"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1.5 py-0.5 text-xs font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(320px,85vw)] overflow-hidden rounded-xl border border-[#F5E8DC] bg-white shadow-lg">
          <div className="border-b p-4">
            <h3 className="font-bold text-heading">
              Notifications
            </h3>
            <p className="text-xs text-secondary">
              {unreadCount} unread
            </p>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && (
              <p className="p-4 text-sm text-secondary">
                Loading...
              </p>
            )}

            {error && (
              <p className="p-4 text-sm text-red-500">
                {error}
              </p>
            )}

            {!loading && !error && notifications.length === 0 && (
              <p className="p-6 text-center text-sm text-secondary">
                No notifications yet.
              </p>
            )}

            {!loading &&
              notifications.map((notification) => (
                <button
                  type="button"
                  key={notification._id}
                  onClick={() => handleMarkAsRead(notification)}
                  className={`block w-full border-b p-4 text-left transition hover:bg-gray-50 ${
                    notification.isRead
                      ? "bg-white"
                      : "bg-primary-soft"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-heading">
                      {notification.title}
                    </p>

                    {!notification.isRead && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                    )}
                  </div>

                  <p className="mt-1 text-sm text-secondary">
                    {notification.message}
                  </p>

                  <p className="mt-2 text-xs text-gray-400">
                    {new Date(
                      notification.createdAt
                    ).toLocaleString()}
                  </p>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}