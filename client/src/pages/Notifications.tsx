import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import api from "../api/api";
import { useToast } from "../context/ToastContext";
import { Pagination } from "../components/Pagination";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { PageHeader } from "../components/ui/PageHeader";
import { Skeleton } from "../components/ui/Skeleton";
import { extractErrorMessage } from "../utils/apiError";
import { NOTIFICATION_TYPE_ICONS, NOTIFICATION_TYPE_LABELS, NOTIFICATION_TYPE_TONE } from "../utils/notificationDisplay";
import type { NotificationView, PaginatedResponse } from "../types";

export function Notifications() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [data, setData] = useState<PaginatedResponse<NotificationView> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setError(null);
    setIsLoading(true);
    api
      .get<PaginatedResponse<NotificationView>>("/notifications", {
        params: { page, limit: 15, isRead: filter === "unread" ? "false" : undefined },
      })
      .then((res) => setData(res.data))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load notifications")))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filter]);

  async function handleMarkRead(id: string) {
    try {
      await api.patch(`/notifications/${id}/read`);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to mark as read"), "error");
    }
  }

  async function handleMarkAllRead() {
    try {
      await api.post("/notifications/mark-all-read");
      load();
      showToast("All notifications marked as read");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to mark all as read"), "error");
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        actions={
          <Button onClick={handleMarkAllRead} icon={<CheckCheck className="size-4" />}>
            Mark all as read
          </Button>
        }
      />

      <div className="mb-4">
        <select
          value={filter}
          onChange={(e) => {
            setPage(1);
            setFilter(e.target.value as "all" | "unread");
          }}
          aria-label="Filter notifications"
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
        >
          <option value="all">All notifications</option>
          <option value="unread">Unread only</option>
        </select>
      </div>

      <ErrorBanner message={error} className="mb-4" />

      {(data || isLoading) && (
        <Card>
          {isLoading && !data ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-2">
                  <Skeleton className="size-8 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : data && data.items.length === 0 ? (
            <EmptyState icon={<Bell className="size-6" />} title="No notifications found" />
          ) : (
            <ul className="divide-y divide-border">
              {data?.items.map((n) => {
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
          {data && data.items.length > 0 && (
            <div className="mt-3">
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
