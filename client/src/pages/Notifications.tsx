import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import api from "../api/api";
import { Pagination } from "../components/Pagination";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { NOTIFICATION_TYPE_ICONS, NOTIFICATION_TYPE_LABELS, NOTIFICATION_TYPE_TONE } from "../utils/notificationDisplay";
import type { NotificationView, PaginatedResponse } from "../types";

export function Notifications() {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [data, setData] = useState<PaginatedResponse<NotificationView> | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setError(null);
    api
      .get<PaginatedResponse<NotificationView>>("/notifications", {
        params: { page, limit: 15, isRead: filter === "unread" ? "false" : undefined },
      })
      .then((res) => setData(res.data))
      .catch(() => setError("Failed to load notifications"));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filter]);

  async function handleMarkRead(id: string) {
    await api.patch(`/notifications/${id}/read`);
    load();
  }

  async function handleMarkAllRead() {
    await api.post("/notifications/mark-all-read");
    load();
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Notifications</h2>
        <Button onClick={handleMarkAllRead} icon={<CheckCheck className="size-4" />}>
          Mark all as read
        </Button>
      </div>

      <div className="mb-4">
        <select
          value={filter}
          onChange={(e) => {
            setPage(1);
            setFilter(e.target.value as "all" | "unread");
          }}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
        >
          <option value="all">All notifications</option>
          <option value="unread">Unread only</option>
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {error}
        </div>
      )}

      {data && (
        <Card>
          {data.items.length === 0 ? (
            <EmptyState icon={<Bell className="size-6" />} title="No notifications found" />
          ) : (
            <ul className="divide-y divide-border">
              {data.items.map((n) => {
                const Icon = NOTIFICATION_TYPE_ICONS[n.type] ?? Bell;
                return (
                  <li
                    key={n._id}
                    className={`flex items-start justify-between gap-3 rounded-xl px-2 py-3 ${
                      n.isRead ? "" : "bg-primary-50 dark:bg-primary-500/10"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-hover text-ink-muted">
                        <Icon className="size-4" />
                      </span>
                      <div>
                        <Badge tone={NOTIFICATION_TYPE_TONE[n.type] ?? "primary"}>{NOTIFICATION_TYPE_LABELS[n.type] ?? n.type}</Badge>
                        <p className="mt-1.5 text-sm text-ink">{n.message}</p>
                        <p className="mt-1 text-xs text-ink-subtle">{new Date(n.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                    {!n.isRead && (
                      <Button size="sm" variant="outline" onClick={() => handleMarkRead(n._id)} className="shrink-0">
                        Mark read
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {data.items.length > 0 && (
            <div className="mt-3">
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
