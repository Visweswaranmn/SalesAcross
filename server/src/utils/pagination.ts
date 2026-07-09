export type SortOrder = "asc" | "desc";

export interface PaginationResult {
  page: number;
  limit: number;
  skip: number;
  sortBy: string;
  order: SortOrder;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export function parsePagination(
  query: Record<string, unknown>,
  allowedSortFields: string[],
  defaultSort: string
): { ok: true; value: PaginationResult } | { ok: false; error: string } {
  let page = DEFAULT_PAGE;
  if (query.page !== undefined) {
    page = Number(query.page);
    if (!Number.isInteger(page) || page < 1) {
      return { ok: false, error: "page must be a positive integer" };
    }
  }

  let limit = DEFAULT_LIMIT;
  if (query.limit !== undefined) {
    limit = Number(query.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      return { ok: false, error: `limit must be a positive integer up to ${MAX_LIMIT}` };
    }
  }

  let sortBy = defaultSort;
  if (query.sortBy !== undefined) {
    if (typeof query.sortBy !== "string" || !allowedSortFields.includes(query.sortBy)) {
      return { ok: false, error: `sortBy must be one of: ${allowedSortFields.join(", ")}` };
    }
    sortBy = query.sortBy;
  }

  let order: SortOrder = "desc";
  if (query.order !== undefined) {
    if (query.order !== "asc" && query.order !== "desc") {
      return { ok: false, error: "order must be 'asc' or 'desc'" };
    }
    order = query.order;
  }

  return { ok: true, value: { page, limit, skip: (page - 1) * limit, sortBy, order } };
}

export function paginatedResponse<T>(items: T[], total: number, pagination: PaginationResult) {
  return {
    items,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
  };
}
