import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bell,
  Building2,
  CreditCard,
  Home,
  IdCard,
  LifeBuoy,
  LogOut,
  MessageSquareWarning,
  Plus,
  Search,
  Settings,
  UserRound,
  UserRoundCheck,
  TrendingUp,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import { useAuth } from "../lib/session";
import type { BoardEntry, DashboardData } from "../lib/types";
import { naira, timeAgo } from "../lib/format";
import { Avatar, Logo, Modal } from "./ui";
import { RecordPaymentModal } from "./RecordPaymentModal";
import { RemindModal } from "./RemindModal";

export type ShellActions = {
  openRecord: (leaseId?: string) => void;
  openReceipt: (receiptId: string) => void;
  openRemind: (entry: BoardEntry) => void;
};

const ShellContext = createContext<ShellActions | null>(null);

export function useShellActions() {
  const context = useContext(ShellContext);
  if (!context) throw new Error("useShellActions must be used inside AppShell");
  return context;
}

const baseNavItems = [
  { to: "/app", label: "Dashboard", icon: Home, end: true },
  { to: "/app/history", label: "History", icon: TrendingUp },
  { to: "/app/properties", label: "Properties", icon: Building2 },
  { to: "/app/repairs", label: "Complaints", icon: MessageSquareWarning },
  { to: "/app/payments", label: "Payments", icon: CreditCard },
  { to: "/app/settlements", label: "Settlements", icon: Wallet },
  { to: "/app/reports", label: "Reports", icon: BarChart3 },
  { to: "/app/account", label: "Account", icon: IdCard },
  { to: "/app/profile", label: "Profile", icon: UserRound },
];

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
const searchShortcut = isMac ? "⌘ K" : "Ctrl K";

const pageMeta: { match: RegExp; title: string; subtitle: string }[] = [
  { match: /^\/app$/, title: "Dashboard", subtitle: "Your portfolio at a glance" },
  { match: /^\/app\/history$/, title: "History", subtitle: "Your long-term track record" },
  { match: /^\/app\/deals\/[^/]+\/document\/[^/]+$/, title: "Deal document", subtitle: "Signed copy and invoice on file" },
  { match: /^\/app\/deals\/[^/]+$/, title: "Deal record", subtitle: "What was sold or rented, and the fee earned" },
  { match: /^\/app\/properties\/new$/, title: "Add property", subtitle: "Set up the basics and its first unit" },
  { match: /^\/app\/properties\/[^/]+\/status$/, title: "Close a deal", subtitle: "Rented out or sold — buyer, price and the landlord's fee" },
  { match: /^\/app\/properties\/[^/]+$/, title: "Property", subtitle: "Units, tenants and rent records" },
  { match: /^\/app\/properties$/, title: "Properties", subtitle: "Units, occupancy and rent" },
  { match: /^\/app\/payments$/, title: "Payments", subtitle: "Every naira in one ledger" },
  { match: /^\/app\/settlements$/, title: "Settlements", subtitle: "Rent owed to each landlord, and what has been paid out" },
  { match: /^\/app\/receipts\/[^/]+$/, title: "Receipt", subtitle: "Recorded payment, ready to share" },
  { match: /^\/app\/repairs\/new$/, title: "Log a complaint", subtitle: "Report what needs fixing" },
  { match: /^\/app\/repairs\/house\/[^/]+\/unit\/[^/]+\/tenant\/[^/]+$/, title: "Tenant complaints", subtitle: "Every complaint from this tenant" },
  { match: /^\/app\/repairs\/house\/[^/]+\/unit\/[^/]+$/, title: "Apartment", subtitle: "Tenant and their complaints" },
  { match: /^\/app\/repairs\/house\/[^/]+$/, title: "House", subtitle: "Apartments, tenants and complaints" },
  { match: /^\/app\/repairs\/[^/]+$/, title: "Complaint", subtitle: "Thread, status and next step" },
  { match: /^\/app\/repairs$/, title: "Complaints", subtitle: "Every complaint has an owner" },
  { match: /^\/app\/reports$/, title: "Reports", subtitle: "Owner statements, ready to share" },
  { match: /^\/app\/registrations$/, title: "Access requests", subtitle: "Approve — or remove — who can use Haven" },
  { match: /^\/app\/account$/, title: "Account", subtitle: "Your identity, portfolio and history" },
  { match: /^\/app\/settings$/, title: "Settings", subtitle: "Workspace, notifications and team" },
  { match: /^\/app\/profile$/, title: "Profile", subtitle: "Your account and how you appear" },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordLease, setRecordLease] = useState<string | undefined>(undefined);
  const [remindEntry, setRemindEntry] = useState<BoardEntry | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const meta = pageMeta.find((item) => item.match.test(location.pathname)) ?? {
    title: "Haven",
    subtitle: "Property management",
  };
  const subtitle =
    user?.role === "agent" && location.pathname === "/app"
      ? "Your agency at a glance"
      : user?.role === "agent" && location.pathname === "/app/reports"
        ? "Commission statements from February"
        : meta.subtitle;

  const { data: dashboard } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<DashboardData>("/dashboard"),
    enabled: Boolean(user),
  });

  const { data: pendingAccess } = useQuery({
    queryKey: ["admin-pending-count"],
    queryFn: () => api<{ pending: number }>("/admin/registrations/count"),
    enabled: Boolean(user?.isAdmin),
    refetchInterval: 60_000,
  });
  const pendingCount = pendingAccess?.pending ?? 0;

  const actions = useMemo<ShellActions>(
    () => ({
      openRecord: (leaseId) => {
        setRecordLease(leaseId);
        setRecordOpen(true);
      },
      openReceipt: (id) => {
        if (id) navigate(`/app/receipts/${id}`);
      },
      openRemind: (entry) => setRemindEntry(entry),
    }),
    [navigate],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const initials = user?.name ?? "Haven";
  const roleNavItems =
    user?.role === "agent" ? baseNavItems.filter((item) => item.to !== "/app/repairs") : baseNavItems;
  const navItems = user?.isAdmin
    ? [
        roleNavItems[0],
        { to: "/app/registrations", label: "Access requests", icon: UserRoundCheck },
        ...roleNavItems.slice(1),
      ]
    : roleNavItems;

  return (
    <ShellContext.Provider value={actions}>
      <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col bg-navy px-4 pb-5 pt-6 text-white lg:flex">
          <Link to="/app" className="px-2">
            <Logo tone="dark" />
          </Link>

          <div className="mt-6 flex min-h-0 flex-1 flex-col overflow-y-auto">
            <nav className="space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => clsx("nav-item", isActive && "nav-item-active")}
                >
                  <item.icon size={18} strokeWidth={1.9} />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.label === "Complaints" && dashboard?.stats.openRepairs ? (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-navy">
                      {dashboard.stats.openRepairs}
                    </span>
                  ) : null}
                  {item.label === "Access requests" && pendingCount > 0 ? (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-lime px-1.5 text-[11px] font-bold text-navy">
                      {pendingCount}
                    </span>
                  ) : null}
                </NavLink>
              ))}
            </nav>

            {user?.role === "agent" ? <AgentDealHistory deals={dashboard?.deals ?? []} /> : null}
          </div>

          <div className="space-y-3 pt-4">
            <div className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
              <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                <LifeBuoy size={17} />
              </span>
              <p className="font-display text-[14px] font-semibold text-white">Need a hand?</p>
              <p className="mt-1 text-[12px] leading-5 text-white/60">
                Reach the Haven team for onboarding or payment questions.
              </p>
              <a
                href="mailto:support@haven.ng"
                className="mt-3 inline-flex text-[12px] font-semibold text-lime underline-offset-4 hover:underline"
              >
                Email support
              </a>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-white/[0.06]"
                aria-expanded={menuOpen}
              >
                <Avatar name={initials} tone="amber" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-white">{user?.name}</span>
                  <span className="block truncate text-[11px] capitalize text-white/50">{user?.role}</span>
                </span>
                <span className="text-white/40">⋯</span>
              </button>
              {menuOpen ? (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-30 cursor-default"
                    aria-label="Close menu"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute bottom-full left-0 z-40 mb-2 w-full rounded-xl border border-white/10 bg-navy-700 p-1.5 shadow-xl">
                    <Link
                      to="/app/account"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-white/80 hover:bg-white/10"
                    >
                      <IdCard size={15} /> Account
                    </Link>
                    <Link
                      to="/app/profile"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-white/80 hover:bg-white/10"
                    >
                      <UserRound size={15} /> Profile
                    </Link>
                    <Link
                      to="/app/settings"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-white/80 hover:bg-white/10"
                    >
                      <Settings size={15} /> Settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        navigate("/login");
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-white/80 hover:bg-white/10"
                    >
                      <LogOut size={15} /> Sign out
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-30 hidden h-[76px] items-center justify-between gap-6 border-b border-line/80 bg-white/85 px-8 backdrop-blur lg:flex">
            <div>
              <h1 className="font-display text-[21px] font-bold tracking-[-0.02em] text-ink">{meta.title}</h1>
              <p className="text-[12px] text-muted">{subtitle}</p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex h-10 w-[248px] items-center gap-2.5 rounded-xl border border-line bg-white px-3 text-left text-[13px] text-faint transition hover:border-navy/20"
              >
                <Search size={15} />
                <span className="flex-1">Search anything</span>
                <span className="rounded-md border border-line px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                  {searchShortcut}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBellOpen(true)}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-muted transition hover:text-ink"
                aria-label="Notifications"
              >
                <Bell size={17} />
                {dashboard?.activity?.length || pendingCount > 0 ? (
                  <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-danger ring-2 ring-white" />
                ) : null}
              </button>
              <button type="button" className="btn-primary" onClick={() => actions.openRecord()}>
                <Plus size={16} /> Record payment
              </button>
            </div>
          </header>

          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line/70 bg-paper/95 px-4 py-3 backdrop-blur lg:hidden">
            <Link to="/app">
              <Logo />
            </Link>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-muted"
                aria-label="Search"
              >
                <Search size={18} />
              </button>
              <button
                type="button"
                onClick={() => setBellOpen(true)}
                className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {dashboard?.activity?.length || pendingCount > 0 ? (
                  <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-danger" />
                ) : null}
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((value) => !value)}
                  aria-label="Account menu"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FBEFDD] text-[11px] font-bold text-[#A65F00]"
                >
                  {(user?.name ?? "H")
                    .split(" ")
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join("")}
                </button>
                {menuOpen ? (
                  <>
                    <button
                      type="button"
                      className="fixed inset-0 z-40 cursor-default"
                      aria-label="Close menu"
                      onClick={() => setMenuOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-line bg-white p-1.5 shadow-xl">
                      <p className="px-3 py-2 text-[12px] text-muted">
                        Signed in as <span className="font-semibold text-ink">{user?.name}</span>
                      </p>
                      <Link
                        to="/app/account"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-ink hover:bg-paper"
                      >
                        <IdCard size={15} /> Account
                      </Link>
                      <Link
                        to="/app/history"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-ink hover:bg-paper"
                      >
                        <TrendingUp size={15} /> History
                      </Link>
                      <Link
                        to="/app/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-ink hover:bg-paper"
                      >
                        <UserRound size={15} /> Profile
                      </Link>
                      <Link
                        to="/app/settlements"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-ink hover:bg-paper"
                      >
                        <Wallet size={15} /> Settlements
                      </Link>
                      <Link
                        to="/app/reports"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-ink hover:bg-paper"
                      >
                        <BarChart3 size={15} /> Reports
                      </Link>
                      {user?.isAdmin ? (
                        <Link
                          to="/app/registrations"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-ink hover:bg-paper"
                        >
                          <UserRoundCheck size={15} /> Access requests
                          {pendingCount > 0 ? (
                            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-danger-soft px-1.5 text-[10px] font-bold text-danger">
                              {pendingCount}
                            </span>
                          ) : null}
                        </Link>
                      ) : null}
                      <Link
                        to="/app/settings"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-ink hover:bg-paper"
                      >
                        <Settings size={15} /> Settings
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          navigate("/login");
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-danger hover:bg-danger-soft"
                      >
                        <LogOut size={15} /> Sign out
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1320px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-6">
            <Outlet context={actions} />
          </main>

          <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
            <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
              {[
                { to: "/app", label: "Home", icon: Home, end: true },
                { to: "/app/properties", label: "Properties", icon: Building2 },
                { to: "/app/payments", label: "Payments", icon: CreditCard },
                user?.role === "agent"
                  ? { to: "/app/reports", label: "Reports", icon: BarChart3 }
                  : { to: "/app/repairs", label: "Complaints", icon: MessageSquareWarning },
              ].map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    clsx(
                      "flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold transition",
                      isActive ? "text-brand" : "text-muted",
                    )
                  }
                >
                  <span className="relative">
                    <item.icon size={20} strokeWidth={1.9} />
                    {item.label === "Complaints" && dashboard?.stats.openRepairs ? (
                      <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[9px] font-bold text-white">
                        {dashboard.stats.openRepairs}
                      </span>
                    ) : null}
                  </span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        </div>
      </div>

      <RecordPaymentModal
        open={recordOpen}
        initialLeaseId={recordLease}
        onClose={() => {
          setRecordOpen(false);
          setRecordLease(undefined);
        }}
        onPaid={(id) => {
          setRecordOpen(false);
          setRecordLease(undefined);
          void queryClient.invalidateQueries();
          navigate(`/app/receipts/${id}`);
        }}
      />
      <RemindModal entry={remindEntry} onClose={() => setRemindEntry(null)} />
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} board={dashboard?.board} />
      <NotificationsModal
        open={bellOpen}
        onClose={() => setBellOpen(false)}
        pendingCount={pendingCount}
        activity={(user?.role === "agent"
          ? (dashboard?.activity ?? []).filter((item) => item.type !== "repair")
          : dashboard?.activity ?? [])}
        subtitle={user?.role === "agent" ? "Updates from your agency." : "Updates from your portfolio."}
      />
    </ShellContext.Provider>
  );
}

function AgentDealHistory({ deals }: { deals: DashboardData["deals"] }) {
  return (
    <div className="mt-6 border-t border-white/10 pt-4">
      <div className="flex items-center justify-between px-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">Property history</p>
        <Link to="/app/history" className="text-[10px] font-semibold text-lime hover:underline">
          View all
        </Link>
      </div>
      {deals.length === 0 ? (
        <p className="mt-2 px-2 text-[11px] leading-5 text-white/40">
          Rented and sold properties will appear here with the buyer or tenant and the fee you earned.
        </p>
      ) : (
        <ul className="mt-2 space-y-1">
          {deals.slice(0, 3).map((deal) => (
            <li key={deal.propertyId}>
              <Link
                to={`/app/properties/${deal.propertyId}`}
                className="flex items-start gap-2.5 rounded-xl px-2 py-2 transition hover:bg-white/[0.06]"
              >
                <span
                  className={clsx(
                    "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                    deal.listingStatus === "sold" ? "bg-[#F97066]" : "bg-lime",
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-semibold text-white">{deal.propertyName}</span>
                  <span className="block truncate text-[10px] text-white/45">
                    {deal.listingStatus === "sold" ? "Sold to" : "Rented to"} {deal.partyName}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[11px] font-semibold text-lime">{naira(deal.agentFeeKobo, { compact: true })}</span>
                  <span className="block text-[9px] uppercase tracking-[0.08em] text-white/35">fee</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SearchPalette({
  open,
  onClose,
  board,
}: {
  open: boolean;
  onClose: () => void;
  board?: DashboardData["board"];
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const entries = board ? [...board.overdue, ...board.dueSoon, ...board.paid] : [];
  const filteredNav = (user?.role === "agent"
    ? baseNavItems.filter((item) => item.to !== "/app/repairs")
    : baseNavItems
  ).filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));
  const filteredEntries = entries.filter((entry) =>
    `${entry.tenantName} ${entry.propertyName} ${entry.unitLabel}`.toLowerCase().includes(query.toLowerCase()),
  );

  function go(path: string) {
    onClose();
    navigate(path);
  }

  return (
    <Modal open={open} onClose={onClose} title="Search Haven" subtitle="Jump to a page or find a tenant." size="sm">
      <div className="space-y-4">
        <div className="flex items-center gap-2 rounded-xl border border-line px-3">
          <Search size={16} className="text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tenants, units, pages"
            className="h-11 flex-1 bg-transparent text-[14px] outline-none placeholder:text-faint"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                if (filteredEntries[0]) go(`/app/properties/${filteredEntries[0].propertyId}`);
                else if (filteredNav[0]) go(filteredNav[0].to);
              }
            }}
          />
          <button type="button" onClick={onClose} aria-label="Close search">
            <X size={15} className="text-muted" />
          </button>
        </div>

        {filteredNav.length > 0 ? (
          <div>
            <p className="label">Pages</p>
            <div className="space-y-1">
              {filteredNav.map((item) => (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => go(item.to)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-[13px] text-ink hover:bg-paper"
                >
                  <item.icon size={15} className="text-muted" /> {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {filteredEntries.length > 0 ? (
          <div>
            <p className="label">Tenants</p>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {filteredEntries.slice(0, 8).map((entry) => (
                <button
                  key={entry.leaseId}
                  type="button"
                  onClick={() => go(`/app/properties/${entry.propertyId}`)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-paper"
                >
                  <Avatar name={entry.tenantName} size="sm" tone="navy" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{entry.tenantName}</span>
                    <span className="block truncate text-[11px] text-muted">
                      {entry.propertyName} · {entry.unitLabel} · {naira(entry.balanceKobo)} due
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {filteredNav.length === 0 && filteredEntries.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-muted">No matches for “{query}”.</p>
        ) : null}
      </div>
    </Modal>
  );
}

function NotificationsModal({
  open,
  onClose,
  activity,
  subtitle,
  pendingCount,
}: {
  open: boolean;
  onClose: () => void;
  activity: DashboardData["activity"];
  subtitle: string;
  pendingCount: number;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Notifications" subtitle={subtitle} size="sm">
      <div className="space-y-3">
        {pendingCount > 0 ? (
          <Link
            to="/app/registrations"
            onClick={onClose}
            className="flex items-start gap-3 rounded-xl border border-[#F0DCB4] bg-[#FDF6E7] px-3 py-3 transition hover:bg-[#FBEFD7]"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FBE7C4] text-[#A65F00]">
              <UserRoundCheck size={15} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold text-ink">
                {pendingCount} access {pendingCount === 1 ? "request" : "requests"} waiting
              </span>
              <span className="block text-[12px] text-muted">
                Review and approve who can sign in to Haven.
              </span>
            </span>
          </Link>
        ) : null}
        {activity.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-muted">No activity yet.</p>
        ) : (
          activity.map((item) => (
            <div key={item.id} className="flex gap-3 rounded-xl border border-line/70 px-3 py-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper text-brand">
                {item.type === "payment" ? (
                  <CreditCard size={15} />
                ) : item.type === "repair" ? (
                  <Wrench size={15} />
                ) : item.type === "reminder" ? (
                  <Bell size={15} />
                ) : (
                  <Building2 size={15} />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">{item.title}</p>
                <p className="truncate text-[12px] text-muted">{item.subtitle}</p>
                <p className="mt-0.5 text-[11px] text-faint">{timeAgo(item.createdAt)}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
}
