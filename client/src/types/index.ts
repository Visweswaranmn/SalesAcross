// Hand-kept in sync with /server/src/types/index.ts

export type Role = "admin" | "sales_manager" | "sales_executive";

export interface UserSummary {
  _id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface TopProduct {
  productId: string;
  name: string;
  revenue: number;
  unitsSold: number;
}

export interface DashboardKpis {
  range: { from: string; to: string };
  totalRevenue: number;
  totalOrders: number;
  profit: number;
  totalCustomers: number;
  newCustomers: number;
  salesGrowth: number | null;
  monthlySales: number;
  topProducts: TopProduct[];
}

export type CustomerSegment = "New" | "Returning" | "VIP" | "At-risk";
export const CUSTOMER_SEGMENTS: CustomerSegment[] = ["New", "Returning", "VIP", "At-risk"];
export const REGIONS = ["North", "South", "East", "West", "Central"] as const;
export type Region = (typeof REGIONS)[number];

export interface Customer {
  _id: string;
  name: string;
  email: string;
  phone: string;
  segment: CustomerSegment;
  region: Region;
  ownerId: string;
  createdAt: string;
}

export type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "returned";
export const ORDER_STATUSES: OrderStatus[] = ["pending", "processing", "shipped", "delivered", "cancelled", "returned"];

export interface OrderItemView {
  productId: string | PopulatedRef;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  changedAt: string;
}

export interface OrderView {
  _id: string;
  customerId: string | { _id: string; name: string; email: string };
  userId: string | { _id: string; name: string };
  status: OrderStatus;
  orderDate: string;
  totalAmount: number;
  profit: number;
  items: OrderItemView[];
  statusHistory: StatusHistoryEntry[];
}

export type ReturnStatus = "requested" | "approved" | "rejected" | "refunded";

export interface ReturnView {
  _id: string;
  orderId: string | { _id: string; orderDate: string; totalAmount: number; userId: string };
  productId: string | PopulatedRef;
  reason: string;
  status: ReturnStatus;
  refundAmount: number;
  createdAt: string;
}

export interface Category {
  _id: string;
  name: string;
}

export interface Brand {
  _id: string;
  name: string;
}

export interface PopulatedRef {
  _id: string;
  name: string;
}

export interface Product {
  _id: string;
  name: string;
  sku: string;
  categoryId: PopulatedRef;
  brandId: PopulatedRef;
  costPrice: number;
  sellPrice: number;
  stockQuantity: number;
  reorderThreshold: number;
  isLowStock: boolean;
  createdAt: string;
}

export interface ProductPerformance {
  productId: string;
  name: string;
  sku: string;
  revenue: number;
  unitsSold: number;
  profit: number;
  profitMargin: number;
}

export interface MonthlySalesPoint {
  month: string;
  revenue: number;
}

export interface DailySalesPoint {
  date: string;
  revenue: number;
}

export interface CategorySales {
  categoryId: string;
  name: string;
  revenue: number;
}

export interface RegionSales {
  region: string;
  revenue: number;
}

export interface RevenueTrendPoint {
  date: string;
  revenue: number;
  movingAverage: number;
}

export interface ProfitTrendPoint {
  date: string;
  profit: number;
}

export interface TopCustomer {
  customerId: string;
  name: string;
  lifetimeValue: number;
}

export interface SalesReportRow {
  orderDate: string;
  customerName: string;
  repName: string;
  region: string;
  status: OrderStatus;
  totalAmount: number;
  profit: number;
}

export interface RevenueReportRow {
  date: string;
  revenue: number;
  profit: number;
  orderCount: number;
}

export interface CustomerReportRow {
  name: string;
  email: string;
  region: string;
  segment: CustomerSegment;
  ordersInPeriod: number;
  revenueInPeriod: number;
}

export interface RepTargetAchievement {
  userId: string;
  name: string;
  target: number;
  actual: number;
  achievementPct: number | null;
}

export interface KpiDashboard {
  range: { from: string; to: string };
  profitMargin: number;
  conversionRate: number | null;
  visits: number;
  averageOrderValue: number;
  customerRetention: number | null;
  customerAcquisition: number;
  targetAchievement: {
    perRep: RepTargetAchievement[];
    team: { target: number; actual: number; achievementPct: number | null };
  };
}

export interface SalesTarget {
  _id: string;
  userId: string | PopulatedRef;
  period: string;
  targetAmount: number;
}

export interface SiteVisit {
  _id: string;
  date: string;
  visits: number;
}

export interface NextMonthForecast {
  historicalMonths: MonthlySalesPoint[];
  forecast: { month: string; revenue: number };
  method: string;
  isEstimate: true;
}

export interface RevenueTrendForecast {
  historical: RevenueTrendPoint[];
  projected: { date: string; revenue: number }[];
  method: string;
  isEstimate: true;
  historicalWindow: { from: string; to: string };
}

export interface SeasonalMonth {
  monthNumber: number;
  monthName: string;
  average: number;
  indexVsOverall: number | null;
  yearsOfData: number;
}

export interface SeasonalPerformance {
  data: SeasonalMonth[];
  historicalMonthsUsed: number;
  isEstimate: true;
}

export type NotificationType = "low_sales" | "target_achieved" | "high_performing_product" | "low_inventory";

export interface NotificationView {
  _id: string;
  userId: string;
  type: NotificationType;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: Pagination;
}
