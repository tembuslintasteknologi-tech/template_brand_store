export type UserRole = 'super_admin' | 'admin' | 'branch_admin' | 'customer';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole | string;
  branchId: string | null;
}

export interface Session {
  token: string;
  user: SessionUser;
}

export interface PageMeta {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

export interface ApiResult<T> {
  data: T;
  page?: PageMeta;
}

export interface LoginReady {
  token: string;
  refreshToken?: string;
  expiresIn?: number;
  refreshExpiresIn?: number;
  user: SessionUser;
  mustChangePassword?: boolean;
}

export interface LoginChallenge {
  requires2fa: true;
  challengeToken: string;
  expiresIn: number;
  mustChangePassword?: boolean;
}

export type LoginPayload = LoginReady | LoginChallenge;

export interface TwoFactorPayload {
  token: string;
  refreshToken?: string;
  expiresIn?: number;
  refreshExpiresIn?: number;
  user: SessionUser;
  mustChangePassword?: boolean;
  usedRecoveryCode: boolean;
  recoveryCodesRemaining: number;
}

export interface DailyPoint {
  date: string;
  orders: number;
  revenue: number;
}

export interface ChartSeries {
  days: number;
  from: string;
  to: string;
  revenue: DailyPoint[];
  totals: {
    orders: number;
    revenue: number;
    averageOrderValue: number;
  };
}

export interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: string | number;
  shippingAmount?: string | number;
  createdAt: string;
  fulfillmentSource?: string;
}

export interface DashboardPayload {
  kpi: {
    totalRevenue: string | number;
    totalOrders: number;
    totalProducts: number;
    totalCustomers: number;
  };
  recentOrders: OrderRow[];
}

export interface AdminAlert {
  type: 'new_order' | 'payment_failed' | 'low_stock';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  referenceId: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface PermissionCatalogEntry {
  permission: string;
  description: string;
}

export interface PermissionPayload {
  catalog: PermissionCatalogEntry[];
  roles: Record<string, string[]>;
  me: {
    role: string;
    overrides: Array<{ permission: string; effect: 'grant' | 'revoke' }>;
    effective: string[];
  };
}

export interface ProductSummary {
  id: string;
  title: string;
  basePrice: string | number;
  compareAtPrice?: string | number | null;
  slug?: string;
  status?: string;
}
