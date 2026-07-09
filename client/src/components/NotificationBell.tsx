import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Check, CheckCheck } from "lucide-react";
import api from "../api/api";
import { NOTIFICATION_TYPE_ICONS, NOTIFICATION_TYPE_LABELS, NOTIFICATION_TYPE_TONE } from "../utils/notificationDisplay";
import { Badge } from "./ui/Badge";
import { EmptyState } from "./ui/EmptyState";
import { Skeleton } from "./ui/Skeleton";
import { Tooltip } from "./ui/Tooltip";
import type { NotificationView, PaginatedResponse } from "../types";

const POLL_INTERVAL_MS = 30000;

export function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [recent, setRecent] = useState<NotificationView[] | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  function loadUnreadCount() {
    api
      .get<{ count: number }>("/notifications/unread-count")
      .then((res) => setUnreadCount(res.data.count))
      .catch(() => {});
  }

  function loadRecent() {
    api
      .get<PaginatedResponse<NotificationView>>("/notifications", { params: { limit: 5 } })
      .then((res) => setRecent(res.data.items));
  }

  useEffect(() => {
    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleToggle() {
    const next = !isOpen;
    setIsOpen(next);
    if (next) loadRecent();
  }

  async function handleMarkRead(id: string) {
    try {
      await api.patch(`/notifications/${id}/read`);
      setRecent((prev) => prev?.map((n) => (n._id === id ? { ...n, isRead: true } : n)) ?? null);
      loadUnreadCount();
    } catch {
      // Non-critical: the bell will reconcile on its next poll.
    }
  }

  async function handleMarkAllRead() {
    try {
      await api.post("/notifications/mark-all-read");
      setRecent((prev) => prev?.map((n) => ({ ...n, isRead: true })) ?? null);
      loadUnreadCount();
    } catch {
      // Non-critical: the bell will reconcile on its next poll.
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <Tooltip content="Notifications" side="bottom">
        <button
          type="button"
          onClick={handleToggle}
          aria-label="Notifications"
          aria-haspopup="true"
          aria-expanded={isOpen}
          className="relative rounded-xl p-2 text-ink-muted hover:bg-surface-hover hover:text-ink"
        >
          <Bell className="size-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5">
              <Badge tone="danger-solid" size="xs">
                {unreadCount > 99 ? "99+" : unreadCount}
              </Badge>
            </span>
          )}
        </button>
      </Tooltip>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-20 mt-2 w-96 overflow-hidden rounded-2xl border border-border bg-surface shadow-card-hover"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h3 className="text-sm font-semibold text-ink">Notifications</h3>
              {!!recent?.some((n) => !n.isRead) && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
                >
                  <CheckCheck className="size-3.5" /> Mark all read
                </button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto p-2">
              {!recent ? (
                <div className="space-y-2 p-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full" />
                  ))}
                </div>
              ) : recent.length === 0 ? (
                <EmptyState icon={<Bell className="size-5" />} title="No notifications yet" />
              ) : (
                <ul className="space-y-1">
                  {recent.map((n) => {
                    const Icon = NOTIFICATION_TYPE_ICONS[n.type] ?? Bell;
                    return (
                      <li
                        key={n._id}
                        className={`flex items-start gap-3 rounded-xl p-3 ${n.isRead ? "" : "bg-primary-50 dark:bg-primary-500/10"}`}
                      >
                        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-hover text-ink-muted">
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <Badge tone={NOTIFICATION_TYPE_TONE[n.type] ?? "primary"}>{NOTIFICATION_TYPE_LABELS[n.type] ?? n.type}</Badge>
                          <p className="mt-1.5 text-sm text-ink">{n.message}</p>
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <span className="text-xs text-ink-subtle">{new Date(n.createdAt).toLocaleString()}</span>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={() => handleMarkRead(n._id)}
                                className="flex shrink-0 items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
                              >
                                <Check className="size-3" /> Mark read
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <Link
              to="/notifications"
              onClick={() => setIsOpen(false)}
              className="block border-t border-border px-4 py-2.5 text-center text-sm font-semibold text-primary-600 hover:bg-surface-hover dark:text-primary-400"
            >
              View all
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
