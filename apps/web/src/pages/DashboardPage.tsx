import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  IdCard,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { DashboardData, HistoryData, HousesData } from "../lib/types";
import { naira } from "../lib/format";
import { useAuth } from "../lib/session";
import { Avatar, ComplaintBadge, HavenMark, Skeleton, StatusBadge } from "../components/ui";
import { MonthlyRentChart } from "../components/MonthlyRentChart";
import { ActivityFeed } from "../components/ActivityFeed";
import type { ShellActions } from "../components/AppShell";

const statTileClass =
  "card group block p-5 transition hover:border-brand/40 hover:shadow-[0_18px_40px_-28px_rgba(16,45,80,0.45)]";

export function DashboardPage() {
  const actions = useOutletContext<ShellActions>();
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<DashboardData>("/dashboard"),
  });
  const { data: history } = useQuery({
    queryKey: ["history"],
    queryFn: () => api<HistoryData>("/history"),
  });
  const { data: houses } = useQuery({
    queryKey: ["houses"],
    queryFn: () => api<HousesData>("/houses"),
  });
  const [tab, setTab] = useState<"paid" | "dueSoon" | "overdue">("overdue");

  if (isLoading) return <DashboardSkeleton />;
  if (error || !data)
    return (
      <div className="card p-8 text-center">
        <p className="text-[14px] text-muted">Could not load your dashboard. Refresh the page to try again.</p>
      </div>
    );

  if (data.propertyCount === 0) {
    return <EmptyDashboard greetingName={data.greetingName} workspaceName={user?.workspaceName ?? null} />;
  }

  const { stats, board } = data;
  const rows = board[tab];
  const tabs = [
    { key: "paid" as const, label: "Paid", count: board.paid.length },
    { key: "dueSoon" as const, label: "Due soon", count: board.dueSoon.length },
    { key: "overdue" as const, label: "Overdue", count: board.overdue.length },
  ];
  const statusCounts = [board.paid.length, board.dueSoon.length, board.overdue.length];

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{data.monthLabel}</p>
          <h1 className="mt-1 font-display text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            Good {greeting()}, {data.greetingName}.
          </h1>
          <p className="mt-1 text-[14px] text-muted">Here is what is happening with your properties today.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/app/history" className="btn-soft">
            <TrendingUp size={15} /> History
          </Link>
          <Link to="/app/account" className="btn-soft">
            <IdCard size={15} /> Account
          </Link>
          <span className="hidden h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[13px] font-medium text-muted sm:inline-flex">
            <Clock size={14} /> This month
          </span>
          <button type="button" className="btn-primary lg:hidden" onClick={() => actions.openRecord()}>
            <Plus size={16} /> Record payment
          </button>
        </div>
      </section>

      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          to="/app/payments"
          className="group relative block overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-[#1B5DA6] to-[#102D50] p-5 text-white shadow-[0_18px_40px_-24px_rgba(16,45,80,0.8)] transition hover:shadow-[0_24px_48px_-24px_rgba(16,45,80,0.95)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-white/70">Rent collected</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/12">
              <CreditCard size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-[-0.02em]">{naira(stats.collectedKobo)}</p>
          <p className="mt-1 text-[12px] text-lime">
            {stats.trendPct === null
              ? "First collection cycle"
              : `${stats.trendPct >= 0 ? "+" : ""}${stats.trendPct}% from last month`}
          </p>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-lime transition-all" style={{ width: `${stats.collectedPct}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-white/60">
            {stats.collectedPct}% of {naira(stats.expectedKobo)} expected
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-lime group-hover:underline">
            View payments <ChevronRight size={13} />
          </span>
        </Link>

        <Link to="/app/payments" className={statTileClass}>
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Outstanding</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEECEA] text-danger">
              <Clock size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-[-0.02em] text-ink">
            {naira(stats.outstandingKobo)}
          </p>
          <p className="mt-1 text-[12px] font-medium text-danger">
            {stats.overdueCount} overdue across {board.paid.length + board.dueSoon.length + board.overdue.length} units
          </p>
          <div className="mt-4 flex items-end gap-1.5">
            {statusCounts.map((count, index) => (
              <div
                key={index}
                className={clsx(
                  "w-full rounded-t-md",
                  index === 0 && "bg-[#BFD9C9]",
                  index === 1 && "bg-[#EAD6B4]",
                  index === 2 && "bg-[#E7B4AD]",
                )}
                style={{ height: `${12 + Math.min(count * 7, 44)}px` }}
              />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">Paid · Due soon · Overdue</p>
          <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand group-hover:underline">
            Review rent board <ChevronRight size={13} />
          </span>
        </Link>

        <Link to="/app/properties" className={statTileClass}>
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Occupancy</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <Building2 size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-[-0.02em] text-ink">
            {stats.occupancyPct}%
          </p>
          <p className="mt-1 text-[12px] text-muted">
            {stats.occupied} occupied of {stats.totalUnits} units
          </p>
          <div className="mt-4 grid grid-cols-9 gap-1">
            {Array.from({ length: stats.totalUnits }).map((_, index) => (
              <span
                key={index}
                className={clsx(
                  "h-2.5 rounded-[3px]",
                  index < stats.occupied ? "bg-[#4E8E70]" : "bg-[#E4E8E2]",
                )}
              />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">{stats.totalUnits - stats.occupied} units vacant</p>
          <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand group-hover:underline">
            View properties <ChevronRight size={13} />
          </span>
        </Link>

        <Link to="/app/repairs" className={statTileClass}>
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Open repairs</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <Wrench size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-[-0.02em] text-ink">{stats.openRepairs}</p>
          <p className="mt-1 text-[12px] text-muted">
            {stats.urgentRepairs > 0 ? `${stats.urgentRepairs} urgent needs attention` : "Nothing urgent right now"}
          </p>
          <span className="mt-5 inline-flex items-center gap-1 text-[12px] font-semibold text-brand group-hover:underline">
            View repair queue <ChevronRight size={14} />
          </span>
        </Link>
      </section>

      {houses && houses.houses.length > 0 ? (
        <section className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Your houses</h2>
              <p className="text-[12px] text-muted">
                {houses.totals.houses} houses · {houses.totals.tenants} tenants ·{" "}
                {houses.totals.openComplaints} open complaint{houses.totals.openComplaints === 1 ? "" : "s"}
              </p>
            </div>
            <Link
              to="/app/repairs"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
            >
              Complaints by house <ChevronRight size={14} />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {houses.houses.map((house) => (
              <Link
                key={house.id}
                to={`/app/properties/${house.id}`}
                className="group flex flex-col rounded-xl border border-line bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_14px_30px_-24px_rgba(16,45,80,0.55)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF2FB] text-brand">
                    <Building2 size={15} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ink group-hover:text-brand">
                      {house.name}
                    </p>
                    <p className="truncate text-[11px] text-muted">
                      {house.city}, {house.state}
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                  <p className="text-[11px] font-medium text-muted">
                    {house.tenantCount} tenant{house.tenantCount === 1 ? "" : "s"} · {house.unitCount} apartment
                    {house.unitCount === 1 ? "" : "s"}
                  </p>
                  <ComplaintBadge count={house.openComplaints} />
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-muted">
                  {house.tenants.length ? house.tenants.map((tenant) => tenant.name).join(", ") : "No tenants yet"}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand">
                  Open house <ChevronRight size={12} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {history ? (
        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <article className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Your track record</h2>
                <p className="text-[12px] text-muted">
                  {history.since
                    ? `Since ${new Date(history.since).toLocaleDateString("en-GB", {
                        month: "short",
                        year: "numeric",
                      })} · ${history.monthsActive} month${history.monthsActive === 1 ? "" : "s"} of rent history`
                    : "Long-term view of your portfolio"}
                </p>
              </div>
              <Link
                to="/app/history"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
              >
                Full history <ChevronRight size={14} />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                {
                  label: "Lifetime collected",
                  value: naira(history.lifetime.collectedKobo, { compact: true }),
                },
                {
                  label: "Avg / month",
                  value: naira(history.lifetime.collectedKobo / Math.max(history.monthsActive, 1), {
                    compact: true,
                  }),
                },
                { label: "Rent settled", value: `${history.lifetime.rentSettledPct}%` },
                { label: "Payments", value: String(history.lifetime.paymentCount) },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-paper px-3 py-2.5">
                  <p className="font-display text-[17px] font-bold text-ink">{item.value}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{item.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-line/70 pt-4">
              <MonthlyRentChart monthly={history.monthly} />
            </div>
          </article>

          <article className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Portfolio performance</h2>
                <p className="text-[12px] text-muted">Lifetime collected by property</p>
              </div>
              <Link to="/app/properties" className="text-muted hover:text-ink" aria-label="All properties">
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {history.properties.map((property) => {
                const share = history.lifetime.collectedKobo
                  ? Math.round((property.collectedKobo / history.lifetime.collectedKobo) * 100)
                  : 0;
                const sold = property.listingStatus === "sold";
                const rented = property.listingStatus === "rented";
                return (
                  <Link
                    key={property.id}
                    to={`/app/properties/${property.id}`}
                    className="group block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[13px] font-semibold text-ink group-hover:text-brand">
                        {property.name}
                      </p>
                      <p className="shrink-0 font-display text-[13px] font-semibold text-ink">
                        {naira(property.collectedKobo, { compact: true })}
                      </p>
                    </div>
                    <p className="truncate text-[11px] text-muted">
                      {sold
                        ? `Sold to ${property.partyName ?? "—"} · ${naira(property.dealAmountKobo, { compact: true })}${
                            property.closedAt
                              ? ` · closed ${new Date(property.closedAt).toLocaleDateString("en-GB", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}`
                              : ""
                          }`
                        : `${rented ? `Rented to ${property.partyName ?? "—"} · ` : `${property.city}, ${property.state} · `}${
                            property.occupied
                          }/${property.unitCount} occupied${
                            property.arrearsKobo > 0
                              ? ` · ${naira(property.arrearsKobo, { compact: true })} arrears`
                              : ""
                          }`}
                    </p>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-paper">
                      <div className="h-full rounded-full bg-brand/70" style={{ width: `${share}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>

            <Link
              to="/app/history"
              className="mt-4 flex items-center justify-center gap-1 border-t border-line/70 pt-3 text-[12px] font-semibold text-brand hover:underline"
            >
              See the full record <ChevronRight size={13} />
            </Link>
          </article>
        </section>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <article className="card overflow-hidden">
          <div className="flex items-start justify-between px-5 pt-5">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Rent board</h2>
              <p className="text-[12px] text-muted">Track payment status across all units</p>
            </div>
            <Link
              to="/app/payments"
              className="hidden items-center gap-1 text-[12px] font-semibold text-brand hover:underline sm:inline-flex"
            >
              All payments <ChevronRight size={14} />
            </Link>
          </div>

          <div className="mt-3 flex gap-5 border-b border-line/80 px-5">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={clsx(
                  "relative flex items-center gap-1.5 pb-3 text-[13px] font-semibold transition",
                  tab === item.key ? "text-ink" : "text-muted hover:text-ink",
                )}
              >
                {item.label}
                <span
                  className={clsx(
                    "rounded-md px-1.5 py-0.5 text-[11px]",
                    tab === item.key ? "bg-paper text-ink" : "bg-paper/70 text-muted",
                  )}
                >
                  {item.count}
                </span>
                {tab === item.key ? (
                  <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-brand" />
                ) : null}
              </button>
            ))}
          </div>

          <div className="divide-y divide-line/70">
            {rows.length === 0 ? (
              <div className="px-5 py-10 text-center text-[13px] text-muted">
                Nothing in this column right now.
              </div>
            ) : (
              rows.map((entry) => (
                <div
                  key={entry.leaseId}
                  className="flex flex-col gap-3 px-5 py-3.5 transition hover:bg-[#FBFCFA] sm:flex-row sm:items-center"
                >
                  <Link
                    to={`/app/properties/${entry.propertyId}`}
                    className="group flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <Avatar name={entry.tenantName} tone={entry.status === "overdue" ? "rose" : "navy"} />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-ink group-hover:text-brand">
                        {entry.tenantName}
                      </p>
                      <p className="truncate text-[12px] text-muted">
                        {entry.propertyName} · {entry.unitLabel}
                      </p>
                    </div>
                    <ChevronRight
                      size={15}
                      className="ml-auto shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-brand"
                    />
                  </Link>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <StatusBadge status={entry.status} />
                    <div className="min-w-[104px] text-right sm:min-w-[118px]">
                      <p className="font-display text-[14px] font-semibold text-ink">{naira(entry.amountKobo)}</p>
                      <p className={clsx("text-[11px]", entry.status === "overdue" ? "text-danger" : "text-muted")}>
                        {entry.status === "overdue"
                          ? `${entry.daysLate} day${entry.daysLate === 1 ? "" : "s"} late`
                          : entry.status === "paid"
                            ? "Recorded"
                            : `Due in ${entry.dueInDays} day${entry.dueInDays === 1 ? "" : "s"}`}
                      </p>
                    </div>
                    {entry.status !== "paid" ? (
                      <button type="button" className="btn-soft" onClick={() => actions.openRemind(entry)}>
                        <Send size={14} /> Remind
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-soft"
                        onClick={() => actions.openRecord(entry.leaseId)}
                        aria-label={`Record payment for ${entry.tenantName}`}
                      >
                        <Check size={14} /> Paid
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-between border-t border-line/70 px-5 py-3">
            <p className="text-[11px] text-muted">
              {board.paid.length + board.dueSoon.length + board.overdue.length} active leases
            </p>
            <button
              type="button"
              onClick={() => actions.openRecord()}
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2 -my-1.5 -mr-2 text-[12px] font-semibold text-brand transition hover:bg-brand/8"
            >
              Record a payment <ArrowUpRight size={13} />
            </button>
          </div>
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Recent activity</h2>
              <p className="text-[12px] text-muted">Updates from your portfolio</p>
            </div>
            <Link to="/app/payments" className="flex h-9 w-9 items-center justify-center rounded-lg text-muted -mr-1.5 transition hover:bg-paper hover:text-ink" aria-label="Open payments">
              <ArrowRight size={16} />
            </Link>
          </div>

          <ActivityFeed items={data.activity} />

          <Link
            to="/app/payments"
            className="flex items-center justify-center gap-1 border-t border-line/70 pt-3 text-[12px] font-semibold text-brand hover:underline"
          >
            See all payments <ChevronRight size={13} />
          </Link>
        </article>
      </section>
    </div>
  );
}

export function EmptyDashboard({
  greetingName,
  workspaceName,
  variant = "owner",
}: {
  greetingName: string;
  workspaceName: string | null;
  variant?: "owner" | "agent";
}) {
  const isAgent = variant === "agent";
  const workspace = workspaceName ?? (isAgent ? "your agency" : "your portfolio");
  const steps = [
    {
      icon: Building2,
      title: "Add your first property",
      body: "Property name, address and the first unit — takes under a minute.",
      to: "/app/properties/new",
    },
    {
      icon: Users,
      title: "Add units and tenants",
      body: "Create rent schedules and give every tenant a portal login.",
      to: "/app/properties",
    },
    {
      icon: UserRound,
      title: "Complete your profile",
      body: isAgent
        ? "Add your phone number and set a new password so owners can always reach you."
        : "Add your phone number, set a new password and check your workspace.",
      to: "/app/profile",
    },
  ];
  const preview = [
    { label: "Rent collected", hint: "Updates with every payment you record" },
    { label: "Occupancy", hint: "Occupied and vacant units at a glance" },
    { label: "Open repairs", hint: "Tracked from report to resolved" },
  ];

  return (
    <div className="animate-rise space-y-5">
      <section className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-5 py-7 text-white shadow-[0_24px_60px_-32px_rgba(16,45,80,0.7)] sm:px-8 sm:py-9">
        <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <span className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-lime/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-lime">
              <Sparkles size={13} /> New workspace
            </p>
            <h1 className="mt-3 font-display text-[26px] font-bold leading-tight tracking-[-0.02em] sm:text-[32px]">
              Welcome, {greetingName}. Let&apos;s get {workspace} set up.
            </h1>
            <p className="mt-2 max-w-xl text-[14px] leading-6 text-white/70">
              Add your first property and Haven builds rent schedules, receipts and owner statements around it.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Link to="/app/properties/new" className="btn-primary bg-white text-navy hover:bg-white/90">
                <Plus size={16} /> Add your first property
              </Link>
              <Link
                to="/app/profile"
                className="btn-ghost border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/15"
              >
                Set up your profile <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <HavenMark className="hidden h-24 w-24 shrink-0 drop-shadow-[0_18px_30px_rgba(0,0,0,0.35)] sm:block lg:h-28 lg:w-28" />
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <article className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Get started in 3 steps</h2>
              <p className="text-[12px] text-muted">Each step takes about a minute.</p>
            </div>
            <span className="chip bg-[#EAF2FB] text-brand">0 of 3 done</span>
          </div>

          <ol className="mt-4 space-y-2">
            {steps.map((step, index) => (
              <li key={step.title}>
                <Link
                  to={step.to}
                  className="group flex items-center gap-3 rounded-xl border border-line/70 p-3 transition hover:border-brand/30 hover:bg-paper sm:p-3.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                    <step.icon size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-faint">
                      Step {index + 1}
                    </span>
                    <span className="mt-0.5 block text-[14px] font-semibold text-ink">{step.title}</span>
                    <span className="mt-0.5 block text-[12px] leading-5 text-muted">{step.body}</span>
                  </span>
                  <ChevronRight
                    size={17}
                    className="shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-brand"
                  />
                </Link>
              </li>
            ))}
          </ol>
        </article>

        <article className="card p-5">
          <h2 className="font-display text-[17px] font-semibold text-ink">What you&apos;ll see here</h2>
          <p className="text-[12px] text-muted">Your dashboard fills in as soon as you add a property.</p>

          <div className="mt-4 space-y-2">
            {preview.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3.5 py-3"
              >
                <div>
                  <p className="text-[13px] font-semibold text-ink">{item.label}</p>
                  <p className="text-[11px] text-muted">{item.hint}</p>
                </div>
                <span className="font-display text-[18px] font-bold text-faint">—</span>
              </div>
            ))}
          </div>

          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-faint">
            <ShieldCheck size={13} className="mt-0.5 shrink-0" />
            Only people in {workspace} can see this data.
          </p>
        </article>
      </section>
    </div>
  );
}


function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-16 w-64" />
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[196px] w-full" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[420px] w-full" />
        <Skeleton className="h-[420px] w-full" />
      </div>
    </div>
  );
}
