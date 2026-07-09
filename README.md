# SalesAcross

B2B sales analytics platform. Two-folder structure: `/client` (React + TypeScript + Vite + Tailwind) and `/server` (Express + TypeScript + MongoDB/Mongoose).

## Status

- **Phase 1 (Authentication): implemented.** JWT access token (15m) + httpOnly refresh cookie (7d), RBAC middleware, AuthContext + ProtectedRoute + Axios refresh-on-401 on the client. **Public self-registration** (`POST /api/auth/register`, no auth required) — see [Authentication](#authentication) below for the full model. No hardcoded/demo accounts exist anywhere in the codebase.
- **Phase 2 (Dashboard): implemented.** Category/Brand/Product/Customer/Order models, `GET /api/dashboard/kpis` (revenue, orders, profit, customers, sales growth, monthly sales, top products — all via aggregation pipelines, role-scoped for sales_executive), date-range selector (this month/last month/this quarter/custom) + KPI cards on the client.
- **Phase 3 (Customer Management): implemented.** Full customer CRUD (`/api/customers`) with RBAC (sales_executive: create + view own only; admin/sales_manager: full), shared pagination/sort/filter utility, isolated segmentation service (New/Returning/VIP/At-risk, based on lifetime value + delivered-order recency), paginated purchase history, and a customers list/detail/create/edit UI.
- **Phase 4 (Product Management): implemented.** Category/Brand CRUD, Product CRUD (`/api/products`, view: all roles, write: admin/sales_manager) with a computed `isLowStock` flag and `lowStock=true` filter, and `GET /api/products/performance` (revenue/units sold/profit/profit margin per product over a date range, sortable + paginated via aggregation). Products list/detail/create/edit UI plus a sortable performance table.
- **Phase 5 (Sales Management / Orders): implemented.** Order creation with server-computed totals/profit (reusing the Phase 2 `calculateOrderTotals` utility — client-submitted unit price/discount per line are legitimate editable inputs, but totals are never trusted from the client), an isolated `isValidStatusTransition` workflow (pending→processing→shipped→delivered, cancel pre-delivery only) with a status-change audit trail, item edits restricted to `pending` orders, and a Returns/refunds flow (request → approve/reject → finalize refund, which flips the order to `returned`). RBAC: sales_executive can create/update their own orders only; admin/sales_manager have full access. Orders list/detail/create + status workflow buttons, Returns list with approve/reject/refund actions.
- **Phase 6 (Analytics Dashboard): implemented.** A single flexible `GET /api/analytics?metric=X&from=&to=` endpoint covers Monthly Sales (fixed 12-month window), Daily Sales (fixed 30-day window), Sales by Category, Sales by Region, Revenue Trend (with a 7-day trailing moving average), Profit Trend, and Top Customers (fixed all-time lifetime value); Top Products reuses the Phase 4 `/api/products/performance` endpoint rather than duplicating that aggregation. 8 Recharts visualizations (bar/line/donut/horizontal bar) with a shared date-range control for the 5 range-scoped charts, fixed palette series order, and loading/empty states via a reusable `ChartCard`.
- **Phase 7 (Reports): implemented.** Sales/Revenue/Customer/Product reports (`/api/reports/*`), each filterable/paginated with a date range and relevant dimension filters (region, sales rep, segment, category/brand as applicable), and exportable as CSV, Excel, or PDF via a shared `format` query param. Exports stream directly to the response (ExcelJS's `WorkbookWriter` streaming mode, PDFKit's natural pipe, and manual CSV writes) instead of buffering the whole file in memory — the Sales Report specifically uses a true Mongo aggregation cursor since order volume is the one raw-document count that can reach the ~50k scale mentioned in scope. PDF exports include a header (report name, date range, generated-by, generated-at). Added a minimal `GET /api/users` (admin/sales_manager only) purely to populate the sales-rep filter dropdown, since no user-listing endpoint existed yet.
- **Phase 8 (KPI Dashboard): implemented.** New `SalesTarget` (userId, period "YYYY-MM", targetAmount) and `SiteVisit` (date, visits — a manual-entry stub since no lead/visit-tracking system exists) models. `GET /api/kpis?from=&to=` computes profit margin, conversion rate (orders/visits, `null` if no visits recorded), average order value, customer retention (% of prior-period customers who also ordered this period), customer acquisition (first-ever-order-in-period count), and sales target achievement (per-rep + team rollup, matched against whichever months the range touches). RBAC: sales_executive sees only their own scoped metrics and their own target row (no visibility into other reps' targets). Admin/sales_manager get inline forms to record site visits and set targets. Caught and fixed a real bug during verification: matching `SalesTarget.period` against a date range crossed a UTC month boundary for any positive-offset timezone (e.g. IST), silently double-counting the adjacent month's target — fixed with a 12-hour timezone-nudge in `monthKeysInRange`.
- **Phase 9 (Forecasting): implemented.** An isolated `server/src/services/forecasting.ts` module — plain ordinary-least-squares linear regression, no ML dependency — powers `GET /api/forecasting?metric=X`: Next Month Sales (regression over the trailing 12 months), Revenue Trend Forecast (a dashed projected segment appended to the existing daily Revenue Trend chart, reusing the Phase 6 series rather than recomputing it), and Seasonal Performance (historical monthly totals grouped by calendar month across all available years, showing which months over/under-index vs. the overall average). All forecast output is explicitly labeled "Estimate" in the UI alongside the historical window it was computed from, per spec.
- **Phase 10 (Notifications): implemented.** A `Notification` model (userId, type, message, isRead, plus a `dedupeKey` unique index so the scheduled job is idempotent regardless of how often it runs) backs a `node-cron` job (`server/src/jobs/notificationChecks.ts`, default every 15 minutes, configurable) evaluating 4 rules: Low Sales Alert (rolling revenue drop vs. the prior period, configurable threshold/window), Sales Target Achieved (per-rep, once per period), High-Performing Products (entering the top-N by revenue this month), and Low Inventory (stock at or below `reorderThreshold`). Company-wide alerts notify all admin/sales_manager users; target-achieved notifies only the rep it belongs to. `GET /api/notifications` (own only, paginated) + `/unread-count` (for a 30s-polling badge) + mark-read/mark-all-read, plus an admin-only manual trigger for on-demand testing. Frontend: a header notification bell with unread badge and dropdown, plus a full notifications page.

**All 10 phases are now implemented.**

## Setup

### Server

```
cd server
npm install
cp .env.example .env   # then fill in MONGODB_URI (see below) and review the rest
npm run seed             # creates demo sales reps (data placeholders only, not loginable), ~500 orders, sales targets, and site-visit demo data
npm run dev              # http://localhost:5000
```

### Client

```
cd client
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

### MongoDB

`MONGODB_URI` in `server/.env` must point at a MongoDB instance (e.g. an Atlas connection string:
`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/salesacross?retryWrites=true&w=majority`).

## Authentication

There are no hardcoded or demo login accounts anywhere in the code. To get access:

1. Open the app and go to **Register** (`/register`), or `POST /api/auth/register` directly with `{ name, email, password }`.
2. **The very first account ever created becomes `admin` automatically.** Every account registered after that defaults to `sales_executive` (the lowest-privilege role) — the client never gets to choose its own role.
3. An existing admin can change any user's role afterward via `PATCH /api/users/:id/role` (`{ "role": "sales_manager" }`, see the Postman collection) — this is how you create sales managers once demo accounts are gone. The last remaining admin can't be demoted, to avoid locking yourself out.
4. Registration validates a real email format and a password of at least 8 characters, hashes it with bcrypt, and immediately logs you in (returns an access token + sets the refresh cookie), redirecting straight to the dashboard.

The seed script's demo sales reps exist only so seeded orders/customers have someone to reference for realistic charts — they're created with random, discarded passwords and are intentionally not loginable. All real access goes through registration.

## Notifications

The notification rule checks run automatically every 15 minutes (`NOTIFICATION_CRON_SCHEDULE` in `server/.env`). To trigger them on demand instead of waiting, log in as an admin and call `POST /api/notifications/run-checks` (see the Postman collection).

## Testing

```
cd server
npm test          # RBAC middleware, order total/profit calc, and order status transition tests (Node's built-in test runner)
```

## API testing

Import `postman/SalesAcross.postman_collection.json` and `postman/SalesAcross.postman_environment.json` into Postman. The collection is organized by build phase.
