import type { SessionUser } from '../types/api';

export interface Capabilities {
  isCenterAdmin: boolean;
  isSuperAdmin: boolean;
  isBranchAdmin: boolean;
  canViewDashboard: boolean;
  canViewSubsidy: boolean;
  canManageSubsidy: boolean;
  /** Plan editing only exists on the branch router, so a pusat admin never gets it. */
  canManageBranchPlans: boolean;
  canViewMonitoring: boolean;
  canViewBranchAnalytics: boolean;
  canViewBranchAccounts: boolean;
  /** Payment gateway credentials are owned by super_admin only. */
  canManagePaymentGateway: boolean;
  /** True when the server answered the permission catalog request. */
  scopesKnown: boolean;
}

/**
 * Scopes for a branch admin cannot be read from `/admin/permissions`, because that whole router is
 * pusat-only. The branch defaults below mirror `BRANCH_ADMIN_DEFAULTS` in the backend; the server
 * still enforces every call, so this only decides which menu entries are worth showing.
 */
export const BRANCH_ADMIN_DEFAULTS = ['subsidy.view', 'subsidy.manage'] as const;

export function capabilitiesFor(
  user: Pick<SessionUser, 'role'> | null,
  effective: readonly string[] | null
): Capabilities {
  const role = user?.role ?? '';
  const isSuperAdmin = role === 'super_admin';
  const isCenterAdmin = role === 'admin' || isSuperAdmin;
  const isBranchAdmin = role === 'branch_admin';
  const scopesKnown = !isCenterAdmin || effective !== null;

  // While the catalog is still loading, a pusat admin is treated as holding every scope so the
  // shell does not flash. The server is the actual gate; a missing scope turns into a 403 panel.
  const centerHas = (permission: string): boolean =>
    isCenterAdmin && (effective === null || effective.includes(permission));

  const canViewSubsidy = isCenterAdmin ? centerHas('subsidy.view') : isBranchAdmin;
  const canManageSubsidy = isCenterAdmin ? centerHas('subsidy.manage') : isBranchAdmin;

  return {
    isCenterAdmin,
    isSuperAdmin,
    isBranchAdmin,
    canViewDashboard: centerHas('dashboard.view'),
    canViewSubsidy,
    canManageSubsidy,
    canManageBranchPlans: isBranchAdmin && canViewSubsidy,
    canViewMonitoring: isCenterAdmin && canViewSubsidy,
    canViewBranchAnalytics: centerHas('dashboard.view'),
    canViewBranchAccounts: centerHas('users.manage'),
    canManagePaymentGateway: isSuperAdmin,
    scopesKnown,
  };
}

export interface NavItem {
  to: string;
  label: string;
  hint: string;
  match: (pathname: string) => boolean;
}

/** Every entry here points at a route that exists. Nothing is listed as a placeholder. */
export function buildNavItems(capabilities: Capabilities): NavItem[] {
  const items: NavItem[] = [];

  if (capabilities.canViewDashboard) {
    items.push({
      to: '/dashboard',
      label: 'Dashboard',
      hint: 'Penjualan, tren, dan aktivitas terbaru',
      match: (pathname) => pathname === '/dashboard',
    });
  }

  if (capabilities.canViewBranchAnalytics) {
    items.push({
      to: '/branch-analytics',
      label: 'Analitik cabang',
      hint: 'Penjualan, refund, dan stok per cabang',
      match: (pathname) => pathname.startsWith('/branch-analytics'),
    });
  }

  // The plan endpoints live on the branch router and need a branch scope, which only a branch
  // admin has. A pusat admin reads the same data as aggregated monitoring instead.
  if (capabilities.canManageBranchPlans) {
    items.push({
      to: '/subsidy',
      label: 'Rencana ongkir',
      hint: 'Gratis ongkir dan penutup biayanya',
      match: (pathname) =>
        pathname === '/subsidy' ||
        (pathname.startsWith('/subsidy/') &&
          !pathname.startsWith('/subsidy/performance') &&
          !pathname.startsWith('/subsidy/monitoring')),
    });

    items.push({
      to: '/subsidy/performance',
      label: 'Performa cabang',
      hint: 'Ongkir yang diserap dan markup yang kembali',
      match: (pathname) => pathname.startsWith('/subsidy/performance'),
    });
  }

  if (capabilities.canViewMonitoring) {
    items.push({
      to: '/subsidy/monitoring',
      label: 'Monitoring pusat',
      hint: 'Laba rugi subsidi per cabang',
      match: (pathname) => pathname.startsWith('/subsidy/monitoring'),
    });
  }

  if (capabilities.canViewBranchAccounts) {
    items.push({
      to: '/branch-accounts',
      label: 'Akun cabang',
      hint: 'Kelola akun admin cabang',
      match: (pathname) => pathname.startsWith('/branch-accounts'),
    });
  }

  if (capabilities.canManagePaymentGateway) {
    items.push({
      to: '/payment-gateway',
      label: 'Payment gateway',
      hint: 'Koneksi Midtrans, Xendit, transfer bank',
      match: (pathname) => pathname.startsWith('/payment-gateway'),
    });
  }

  return items;
}

export function landingPath(capabilities: Capabilities): string {
  if (capabilities.canViewDashboard) return '/dashboard';
  if (capabilities.canManageBranchPlans) return '/subsidy';
  if (capabilities.canViewMonitoring) return '/subsidy/monitoring';
  return '/tanpa-akses';
}

export function roleLabel(role: string): string {
  if (role === 'super_admin') return 'Super admin';
  if (role === 'admin') return 'Admin pusat';
  if (role === 'branch_admin') return 'Admin cabang';
  if (role === 'customer') return 'Customer';
  return role || 'Tanpa role';
}
