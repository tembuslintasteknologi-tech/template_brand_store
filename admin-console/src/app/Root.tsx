import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthProvider';
import { RequireAuth } from '../auth/RequireAuth';
import { RequireCapability } from '../auth/RequireCapability';
import { AppShell } from '../components/AppShell';
import { LoadingBlock } from '../components/ui/States';
import { useCapabilities } from '../features/permissions/api';
import { landingPath } from '../lib/permissions';
import { BranchAccountsPage } from '../pages/BranchAccountsPage';
import { BranchAnalyticsPage } from '../pages/BranchAnalyticsPage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { PaymentGatewayPage } from '../pages/PaymentGatewayPage';
import { NoAccessPage } from '../pages/NoAccessPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { SubsidyMonitoringPage } from '../pages/SubsidyMonitoringPage';
import { SubsidyPerformancePage } from '../pages/SubsidyPerformancePage';
import { SubsidyPlanEditorPage } from '../pages/SubsidyPlanEditorPage';
import { SubsidyPlansPage } from '../pages/SubsidyPlansPage';

/**
 * `/` has no page of its own: which page a person lands on depends on the scope the server grants.
 * The redirect waits for the catalog, so a pusat admin without `dashboard.view` is never sent to a
 * dashboard that will refuse them two seconds later.
 */
function LandingRedirect() {
  const { capabilities, isLoading } = useCapabilities();

  if (isLoading) {
    return (
      <div className="py-10">
        <LoadingBlock label="Menentukan halaman awal" />
      </div>
    );
  }

  return <Navigate to={landingPath(capabilities)} replace />;
}

export function Root() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route index element={<LandingRedirect />} />
          <Route
            path="dashboard"
            element={
              <RequireCapability allow={(capabilities) => capabilities.canViewDashboard} what="dashboard">
                <DashboardPage />
              </RequireCapability>
            }
          />
          <Route
            path="branch-analytics"
            element={
              <RequireCapability allow={(capabilities) => capabilities.canViewBranchAnalytics} what="analitik cabang">
                <BranchAnalyticsPage />
              </RequireCapability>
            }
          />
          <Route
            path="branch-accounts"
            element={
              <RequireCapability allow={(capabilities) => capabilities.canViewBranchAccounts} what="akun admin cabang">
                <BranchAccountsPage />
              </RequireCapability>
            }
          />
          <Route
            path="payment-gateway"
            element={
              <RequireCapability allow={(capabilities) => capabilities.canManagePaymentGateway} what="payment gateway">
                <PaymentGatewayPage />
              </RequireCapability>
            }
          />
          <Route
            path="subsidy"
            element={
              <RequireCapability allow={(capabilities) => capabilities.canManageBranchPlans} what="rencana ongkir">
                <SubsidyPlansPage />
              </RequireCapability>
            }
          />
          <Route
            path="subsidy/new"
            element={
              <RequireCapability allow={(capabilities) => capabilities.canManageBranchPlans} what="rencana ongkir">
                <SubsidyPlanEditorPage />
              </RequireCapability>
            }
          />
          <Route
            path="subsidy/performance"
            element={
              <RequireCapability allow={(capabilities) => capabilities.canManageBranchPlans} what="performa cabang">
                <SubsidyPerformancePage />
              </RequireCapability>
            }
          />
          <Route
            path="subsidy/monitoring"
            element={
              <RequireCapability allow={(capabilities) => capabilities.canViewMonitoring} what="monitoring pusat">
                <SubsidyMonitoringPage />
              </RequireCapability>
            }
          />
          <Route
            path="subsidy/:planId"
            element={
              <RequireCapability allow={(capabilities) => capabilities.canManageBranchPlans} what="rencana ongkir">
                <SubsidyPlanEditorPage />
              </RequireCapability>
            }
          />
          <Route path="tanpa-akses" element={<NoAccessPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
