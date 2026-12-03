import type { ReactNode } from "react";
import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { MarketingLayout } from "./components/MarketingLayout";
import { TenantShell } from "./components/TenantShell";
import { Logo, Spinner } from "./components/ui";
import { landingFor, useAuth } from "./lib/session";
import type { Role } from "./lib/types";
import { AccountPage } from "./pages/AccountPage";
import { AddPropertyPage } from "./pages/AddPropertyPage";
import { AgentDashboardPage } from "./pages/AgentDashboardPage";
import { BillingPage, BillingReturnPage } from "./pages/BillingPage";
import { CaretakerPage } from "./pages/CaretakerPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DealDocumentPage, DealRecordPage } from "./pages/DealPage";
import { HeroLabPage } from "./pages/HeroLabPage";
import { HistoryPage } from "./pages/HistoryPage";
import {
  HouseApartmentsPage,
  TenantComplaintsPage,
  UnitTenantsPage,
} from "./pages/HouseRepairsPages";
import { LoginPage } from "./pages/LoginPage";
import { MarketingAboutPage } from "./pages/MarketingAboutPage";
import { MarketingContactPage } from "./pages/MarketingContactPage";
import { MarketingFeaturesPage } from "./pages/MarketingFeaturesPage";
import { MarketingHomePage } from "./pages/MarketingHomePage";
import { MarketingTourPage } from "./pages/MarketingTourPage";
import { MarketingPricingPage } from "./pages/MarketingPricingPage";
import { PaymentsPage } from "./pages/PaymentsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { PropertiesPage } from "./pages/PropertiesPage";
import { PropertyDetailPage } from "./pages/PropertyDetailPage";
import { PropertyStatusPage } from "./pages/PropertyStatusPage";
import { PublicReceiptPage } from "./pages/PublicReceiptPage";
import { ReceiptPage } from "./pages/ReceiptPage";
import { RegistrationsPage } from "./pages/RegistrationsPage";
import { RepairDetailPage } from "./pages/RepairDetailPage";
import { RepairComposePage } from "./pages/RepairComposePage";
import { RepairsPage } from "./pages/RepairsPage";
import { ReportsPage } from "./pages/ReportsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SettlementsPage } from "./pages/SettlementsPage";
import { TenantAuthPage } from "./pages/TenantAuthPage";
import { TenantHistoryPage } from "./pages/TenantHistoryPage";
import { TenantLeasePage } from "./pages/TenantLeasePage";
import { TenantOverviewPage } from "./pages/TenantOverviewPage";
import { TenantReceiptPage } from "./pages/TenantReceiptPage";
import { TenantReceiptsPage } from "./pages/TenantReceiptsPage";
import { TenantRepairsPage } from "./pages/TenantRepairsPage";
import { TenantUpdatesPage } from "./pages/TenantUpdatesPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function Protected({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-paper">
        <Logo />
        <p className="flex items-center gap-2 text-[13px] text-muted">
          <Spinner className="h-3.5 w-3.5" /> Loading your workspace
        </p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={landingFor(user.role)} replace />;
  return <>{children}</>;
}

function DashboardRoute() {
  const { user } = useAuth();
  return user?.role === "agent" ? <AgentDashboardPage /> : <DashboardPage />;
}

function LoginRoute() {
  const { loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper">
        <Logo />
      </div>
    );
  }
  return <LoginPage />;
}

function TenantAuthRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper">
        <Logo />
      </div>
    );
  }
  if (user) return <Navigate to={landingFor(user.role)} replace />;
  return <TenantAuthPage />;
}

export function App() {
  const { user } = useAuth();

  return (
    <>
      <ScrollToTop />
      <Routes>
      <Route element={<MarketingLayout />}>
        <Route path="/" element={<MarketingHomePage />} />
        <Route path="/tour" element={<MarketingTourPage />} />
        <Route path="/features" element={<MarketingFeaturesPage />} />
        <Route path="/pricing" element={<MarketingPricingPage />} />
        <Route path="/about" element={<MarketingAboutPage />} />
        <Route path="/contact" element={<MarketingContactPage />} />
      </Route>

      <Route path="/hero-lab" element={<HeroLabPage />} />
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/billing" element={<BillingPage />} />
      <Route path="/billing/return" element={<BillingReturnPage />} />
      <Route path="/tenant/login" element={<TenantAuthRoute />} />
      <Route path="/tenant/signup" element={<TenantAuthRoute />} />

      <Route
        path="/app"
        element={
          <Protected roles={["owner", "agent"]}>
            <AppShell />
          </Protected>
        }
      >
        <Route index element={<DashboardRoute />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="deals/:id" element={<DealRecordPage />} />
        <Route path="deals/:id/document/:kind" element={<DealDocumentPage />} />
        <Route path="properties" element={<PropertiesPage />} />
        <Route path="properties/new" element={<AddPropertyPage />} />
        <Route path="properties/:id" element={<PropertyDetailPage />} />
          <Route path="properties/:id/status" element={<PropertyStatusPage />} />
        <Route path="repairs" element={<RepairsPage />} />
        <Route path="repairs/new" element={<RepairComposePage />} />
        <Route path="repairs/house/:houseId" element={<HouseApartmentsPage />} />
        <Route path="repairs/house/:houseId/unit/:unitId" element={<UnitTenantsPage />} />
        <Route
          path="repairs/house/:houseId/unit/:unitId/tenant/:tenantId"
          element={<TenantComplaintsPage />}
        />
        <Route path="repairs/:id" element={<RepairDetailPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="settlements" element={<SettlementsPage />} />
        <Route path="receipts/:id" element={<ReceiptPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="registrations" element={<RegistrationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route
        path="/portal"
        element={
          <Protected roles={["tenant"]}>
            <TenantShell />
          </Protected>
        }
      >
        <Route index element={<TenantOverviewPage />} />
        <Route path="history" element={<TenantHistoryPage />} />
        <Route path="receipts" element={<TenantReceiptsPage />} />
        <Route path="receipts/:id" element={<TenantReceiptPage />} />
        <Route path="repairs" element={<TenantRepairsPage />} />
        <Route path="updates" element={<TenantUpdatesPage />} />
        <Route path="lease" element={<TenantLeasePage />} />
      </Route>

      <Route
        path="/tasks"
        element={
          <Protected roles={["caretaker"]}>
            <CaretakerPage />
          </Protected>
        }
      />

      <Route path="/r/:reference" element={<PublicReceiptPage />} />

      <Route path="*" element={<Navigate to={user ? landingFor(user.role) : "/"} replace />} />
    </Routes>
    </>
  );
}
