import { useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import api from "../api/api";
import { useToast } from "../context/ToastContext";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { EmptyState } from "./ui/EmptyState";
import { Skeleton } from "./ui/Skeleton";
import { Tooltip } from "./ui/Tooltip";

interface TaxonomyItem {
  _id: string;
  name: string;
}

interface TaxonomyManagerProps {
  title: string;
  apiPath: string;
  itemLabel: string;
  icon: React.ReactNode;
}

function extractErrorMessage(err: unknown, fallback: string): string {
  return isAxiosError(err) && err.response?.data?.error ? err.response.data.error : fallback;
}

export function TaxonomyManager({ title, apiPath, itemLabel, icon }: TaxonomyManagerProps) {
  const { showToast } = useToast();
  const [items, setItems] = useState<TaxonomyItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<TaxonomyItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  function load() {
    api.get<{ items: TaxonomyItem[] }>(apiPath).then((res) => setItems(res.data.items));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiPath]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (newName.trim().length < 2) {
      setError(`${itemLabel} name must be at least 2 characters`);
      return;
    }
    setIsAdding(true);
    try {
      await api.post(apiPath, { name: newName.trim() });
      setNewName("");
      load();
      showToast(`${itemLabel[0].toUpperCase()}${itemLabel.slice(1)} added`);
    } catch (err) {
      setError(extractErrorMessage(err, `Failed to add ${itemLabel}`));
    } finally {
      setIsAdding(false);
    }
  }

  function startEdit(item: TaxonomyItem) {
    setError(null);
    setEditingId(item._id);
    setEditName(item.name);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
  }

  async function handleSaveEdit(id: string) {
    setError(null);
    if (editName.trim().length < 2) {
      setError(`${itemLabel} name must be at least 2 characters`);
      return;
    }
    setIsSavingEdit(true);
    try {
      await api.put(`${apiPath}/${id}`, { name: editName.trim() });
      setEditingId(null);
      load();
      showToast(`${itemLabel[0].toUpperCase()}${itemLabel.slice(1)} updated`);
    } catch (err) {
      setError(extractErrorMessage(err, `Failed to update ${itemLabel}`));
    } finally {
      setIsSavingEdit(false);
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    setError(null);
    setIsDeleting(true);
    try {
      await api.delete(`${apiPath}/${pendingDelete._id}`);
      load();
      showToast(`${itemLabel[0].toUpperCase()}${itemLabel.slice(1)} deleted`);
    } catch (err) {
      setError(extractErrorMessage(err, `Failed to delete ${itemLabel}`));
    } finally {
      setIsDeleting(false);
      setPendingDelete(null);
    }
  }

  return (
    <Card>
      <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink">
        {icon}
        {title}
      </h3>

      {error && (
        <div className="mb-3 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {error}
        </div>
      )}

      <form onSubmit={handleAdd} className="mb-4 flex gap-2">
        <input
          type="text"
          placeholder={`New ${itemLabel} name...`}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="flex-1 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
        />
        <Button type="submit" size="sm" isLoading={isAdding} icon={<Plus className="size-3.5" />}>
          Add
        </Button>
      </form>

      {!items ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={icon} title={`No ${itemLabel}s yet`} description={`Add your first ${itemLabel} above.`} />
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item._id} className="flex items-center gap-2 py-2.5">
              {editingId === item._id ? (
                <>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    autoFocus
                    className="flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                  <Tooltip content="Save">
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(item._id)}
                      disabled={isSavingEdit}
                      className="rounded-lg p-1.5 text-primary-600 hover:bg-primary-50 disabled:opacity-50 dark:text-primary-400 dark:hover:bg-primary-500/10"
                      aria-label="Save"
                    >
                      <Check className="size-4" />
                    </button>
                  </Tooltip>
                  <Tooltip content="Cancel">
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded-lg p-1.5 text-ink-subtle hover:bg-surface-hover"
                      aria-label="Cancel"
                    >
                      <X className="size-4" />
                    </button>
                  </Tooltip>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm font-medium text-ink">{item.name}</span>
                  <Tooltip content={`Rename ${itemLabel}`}>
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded-lg p-1.5 text-ink-subtle hover:bg-surface-hover hover:text-ink"
                      aria-label="Edit"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                  </Tooltip>
                  <Tooltip content={`Delete ${itemLabel}`}>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      className="rounded-lg p-1.5 text-ink-subtle hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-500/10"
                      aria-label="Delete"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </Tooltip>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        title={`Delete ${itemLabel}`}
        description={`Delete "${pendingDelete?.name}"? This cannot be undone.`}
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </Card>
  );
}
