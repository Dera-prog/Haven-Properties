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
  FileText,
  Home,
  Plus,
  Send,
  ShieldCheck,
  Tag,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { DashboardData, HistoryData } from "../lib/types";
import { naira, timeAgo } from "../lib/format";
import { useAuth } from "../lib/session";
import { Avatar, ListingOverlay, Skeleton, StatusBadge } from "../components/ui";
import { MonthlyRentChart } from "../components/MonthlyRentChart";
import { EmptyDashboard } from "./DashboardPage";
import type { ShellActions } from "../components/AppShell";

const toneStyles: Record<string, string> = {
  forest: "from-[#1D4C3E] via-[#265C4B] to-[#2F7259]",
  navy: "from-[#102D50] via-[#16406F] to-[#1B5DA6]",
  amber: "from-[#8A4B12] via-[#A96118] to-[#C07A2B]",
};

export function AgentDashboardPage() {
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
  const [tab, setTab] = useState<"paid" | "dueSoon" | "overdue">("overdue");

  if (isLoading) return <AgentSkeleton />;
  if (error || !data)
    return (
      <div className="card p-8 text-center">
        <p className="text-[14px] text-muted">Could not load your dashboard. Refresh the page to try again.</p>
      </div>
    );

  if (data.propertyCount === 0) {
    return (
      <EmptyDashboard greetingName={data.greetingName} workspaceName={user?.workspaceName ?? null} variant="agent" />
    );
  }

  const { stats, board } = data;
  const rows = board[tab];
  const tabs = [
    { key: "paid" as const, label: "Paid", count: board.paid.length },
    { key: "dueSoon" as const, label: "Due soon", count: board.dueSoon.length },
    { key: "overdue" as const, label: "Overdue", count: board.overdue.length },
  ];
  const chase = [...board.overdue, ...board.dueSoon].slice(0, 4);
  const leaseCount = board.paid.length + board.dueSoon.length + board.overdue.length;

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Agency desk{user?.workspaceName ? ` · ${user.workspaceName}` : ""}
          </p>
          <h1 className="mt-1 font-display text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            Good {greeting()}, {data.greetingName}.
          </h1>
          <p className="mt-1 text-[14px] text-muted">Here is how the properties you manage are running today.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/app/reports" className="btn-soft">
            <FileText size={15} /> Owner reports
          </Link>
          <Link to="/app/properties" className="btn-soft">
            <Building2 size={15} /> Properties
          </Link>
          <button type="button" className="btn-primary lg:hidden" onClick={() => actions.openRecord()}>
            <Plus size={16} /> Record payment
          </button>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <article className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-5 py-6 text-white shadow-[0_24px_60px_-32px_rgba(16,45,80,0.7)] sm:px-7">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex h-full flex-col">
            <p className="inline-flex items-center gap-1.5 self-start rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-lime">
              <TrendingUp size={13} /> {data.monthLabel} collections
            </p>
            <p className="mt-3 font-display text-[38px] font-bold tracking-[-0.02em] sm:text-[44px]">
              {naira(stats.collectedKobo)}
            </p>
            <p className="mt-1 text-[13px] text-white/70">
              {stats.collectedPct}% of {naira(stats.expectedKobo)} expected ·{" "}
              {stats.trendPct === null
                ? "first collection cycle"
                : `${stats.trendPct >= 0 ? "+" : ""}${stats.trendPct}% on last month`}
            </p>
            <div className="mt-4 h-1.5 w-full max-w-[320px] overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-lime" style={{ width: `${stats.collectedPct}%` }} />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 sm:max-w-[420px]">
              {[
                { label: "Units managed", value: String(stats.totalUnits) },
                { label: "Active leases", value: String(leaseCount) },
                { label: "Occupied", value: `${stats.occupancyPct}%` },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-white/10 px-2 py-3 text-center">
                  <p className="font-display text-[18px] font-bold">{item.value}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/60">{item.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
              <p className="text-[12px] text-white/70">
                {board.overdue.length > 0
                  ? `${board.overdue.length} overdue · ${naira(stats.outstandingKobo)} still to collect`
                  : "No arrears right now — every lease is settled"}
              </p>
              <Link
                to="/app/payments"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 -my-1 -mr-2 text-[12px] font-semibold text-lime transition hover:bg-white/10"
              >
                Open chase list <ChevronRight size={13} />
              </Link>
            </div>
          </div>
        </article>

        <article className="card overflow-hidden">
          <div className="flex items-start justify-between px-5 pt-5">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Chase list</h2>
              <p className="text-[12px] text-muted">
                {board.overdue.length > 0
                  ? `${board.overdue.length} overdue · ${board.dueSoon.length} due soon`
                  : "Nothing overdue right now"}
              </p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEECEA] text-danger">
              <Clock size={17} />
            </span>
          </div>

          <div className="mt-3 divide-y divide-line/70">
            {chase.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-muted">
                Every unit is settled. New arrears will show up here.
              </p>
            ) : (
              chase.map((entry) => (
                <div key={entry.leaseId} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={entry.tenantName} tone={entry.status === "overdue" ? "rose" : "navy"} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink">{entry.tenantName}</p>
                    <p className="truncate text-[11px] text-muted">
                      {entry.propertyName} · {entry.unitLabel} ·{" "}
                      {entry.status === "overdue"
                        ? `${entry.daysLate} day${entry.daysLate === 1 ? "" : "s"} late`
                        : `due in ${entry.dueInDays} day${entry.dueInDays === 1 ? "" : "s"}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-[13px] font-semibold text-ink">{naira(entry.balanceKobo)}</p>
                    <button
                      type="button"
                      className="mt-1 inline-flex h-8 items-center gap-1 rounded-lg px-2 -mr-2 text-[11px] font-semibold text-brand transition hover:bg-brand/8"
                      onClick={() => actions.openRemind(entry)}
                    >
                      <Send size={11} /> Remind
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <Link
            to="/app/payments"
            className="flex items-center justify-center gap-1 border-t border-line/70 px-5 py-3 text-[12px] font-semibold text-brand hover:underline"
          >
            Open the rent board <ChevronRight size={13} />
          </Link>
        </article>
      </section>

      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <article className="card p-5">
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Outstanding</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEECEA] text-danger">
              <Clock size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">
            {naira(stats.outstandingKobo)}
          </p>
          <p className="mt-1 text-[12px] font-medium text-danger">
            {stats.overdueCount} overdue of {leaseCount} active leases
          </p>
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Occupancy</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <Building2 size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">{stats.occupancyPct}%</p>
          <p className="mt-1 text-[12px] text-muted">
            {stats.occupied} occupied of {stats.totalUnits} units
          </p>
          <div className="mt-3 grid grid-cols-9 gap-1">
            {Array.from({ length: stats.totalUnits }).map((_, index) => (
              <span
                key={index}
                className={clsx("h-2 rounded-[3px]", index < stats.occupied ? "bg-[#4E8E70]" : "bg-[#E4E8E2]")}
              />
            ))}
          </div>
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Rent settled</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#226B4F]">
              <ShieldCheck size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">
            {history ? `${history.lifetime.rentSettledPct}%` : "—"}
          </p>
          <p className="mt-1 text-[12px] text-muted">
            {history
              ? `${history.lifetime.paymentCount} payments · ${history.monthsActive} month${
                  history.monthsActive === 1 ? "" : "s"
                }`
              : "Lifetime collection rate"}
          </p>
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Open repairs</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <Wrench size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">{stats.openRepairs}</p>
          <p className="mt-1 text-[12px] text-muted">
            {stats.urgentRepairs > 0 ? `${stats.urgentRepairs} urgent needs attention` : "Nothing urgent right now"}
          </p>
          <Link
            to="/app/repairs"
            className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
          >
            Repair queue <ChevronRight size={13} />
          </Link>
        </article>
      </section>

      {history && history.properties.length > 0 ? (
        <section className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Properties you manage</h2>
              <p className="text-[12px] text-muted">Occupancy, collections and arrears per property.</p>
            </div>
            <Link
              to="/app/properties"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
            >
              All properties <ChevronRight size={14} />
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {history.properties.map((property) => {
              const occupiedPct = property.unitCount
                ? Math.round((property.occupied / property.unitCount) * 100)
                : 0;
              const closed = property.listingStatus !== "available";
              return (
                <Link
                  key={property.id}
                  to={`/app/properties/${property.id}`}
                  className={clsx(
                    "group overflow-hidden rounded-xl border border-line/70 transition hover:border-brand/30",
                    closed ? "" : "hover:bg-paper",
                  )}
                >
                  <div
                    className={clsx(
                      "relative flex h-28 items-end bg-gradient-to-br p-3 text-white",
                      toneStyles[property.tone] ?? toneStyles.forest,
                    )}
                  >
                    {property.photo ? (
                      <>
                        <img
                          src={property.photo}
                          alt={`Front of ${property.name}`}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10"
                          aria-hidden="true"
                        />
                      </>
                    ) : null}
                    <ListingOverlay status={property.listingStatus} />
                    <span className="absolute left-3 top-3 max-w-[85%] truncate rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-ink">
                      {property.landlordName ? `Landlord · ${property.landlordName}` : "Landlord not set"}
                    </span>
                    <div className="relative min-w-0">
                      <p className="truncate text-[14px] font-semibold">{property.name}</p>
                      <p className="truncate text-[11px] text-white/75">
                        {property.city}, {property.state}
                      </p>
                    </div>
                  </div>

                  <div className={clsx("p-4", closed && "opacity-70")}>
                    <div className="flex items-start justify-between gap-2">
                      {closed ? (
                        <p className="min-w-0 text-[12px] font-semibold text-danger">
                          <span className="block truncate">
                            {property.listingStatus === "sold" ? "Sold to" : "Rented to"} {property.partyName}
                          </span>
                          <span className="mt-0.5 block text-[11px] font-medium text-muted">
                            Fee {naira(property.agentFeeKobo)}
                          </span>
                        </p>
                      ) : property.arrearsKobo > 0 ? (
                        <span className="chip shrink-0 bg-danger-soft text-danger">
                          {naira(property.arrearsKobo, { compact: true })} owed
                        </span>
                      ) : (
                        <span className="chip shrink-0 bg-[#E8F3ED] text-[#226B4F]">Settled</span>
                      )}
                      <p className="shrink-0 text-right">
                        <span className="block font-display text-[15px] font-bold text-ink">
                          {naira(property.collectedKobo, { compact: true })}
                        </span>
                        <span className="block text-[10px] text-muted">collected</span>
                      </p>
                    </div>

                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-paper">
                      <div className="h-full rounded-full bg-[#4E8E70]" style={{ width: `${occupiedPct}%` }} />
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted">
                      {property.occupied}/{property.unitCount} occupied ·{" "}
                      {naira(property.monthlyIncomeKobo, { compact: true })}/mo
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {data.deals.length > 0 ? (
        <section className="card p-5 lg:hidden">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Property history</h2>
              <p className="text-[12px] text-muted">Deals closed for landlords, with the fee you earned.</p>
            </div>
            <Link to="/app/history" className="text-[12px] font-semibold text-brand hover:underline">
              View all
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-line/70">
            {data.deals.map((deal) => (
              <li key={deal.propertyId}>
                <Link
                  to={`/app/properties/${deal.propertyId}`}
                  className="flex items-center gap-3 py-3 transition hover:opacity-80"
                >
                  <span
                    className={clsx(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                      deal.listingStatus === "sold" ? "bg-danger-soft text-danger" : "bg-[#E8F3ED] text-[#226B4F]",
                    )}
                  >
                    {deal.listingStatus === "sold" ? <Tag size={15} /> : <Home size={15} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{deal.propertyName}</span>
                    <span className="block truncate text-[11px] text-muted">
                      {deal.listingStatus === "sold" ? "Sold to" : "Rented to"} {deal.partyName}
                      {deal.landlordName ? ` · landlord ${deal.landlordName}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-[12px] font-semibold text-ink">{naira(deal.agentFeeKobo)}</span>
                    <span className="block text-[10px] text-muted">agent fee</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <article className="card overflow-hidden">
          <div className="flex items-start justify-between px-5 pt-5">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Rent board</h2>
              <p className="text-[12px] text-muted">Chase, record and remind from one place</p>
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
            <p className="text-[11px] text-muted">{leaseCount} active leases</p>
            <button
              type="button"
              onClick={() => actions.openRecord()}
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2 -my-1.5 -mr-2 text-[12px] font-semibold text-brand transition hover:bg-brand/8"
            >
              Record a payment <ArrowUpRight size={13} />
            </button>
          </div>
          </article>

          {history ? (
            <article className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-ink">Collection trend</h2>
                  <p className="text-[12px] text-muted">
                    Collected against what was due, last 12 months
                    {history.since
                      ? ` · since ${new Date(history.since).toLocaleDateString("en-GB", {
                          month: "short",
                          year: "numeric",
                        })}`
                      : ""}
                  </p>
                </div>
                <Link to="/app/history" className="btn-soft">
                  <TrendingUp size={15} /> Full history
                </Link>
              </div>
              <div className="mt-4">
                <MonthlyRentChart monthly={history.monthly} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line/70 pt-4 sm:grid-cols-4">
                {[
                  { label: "Lifetime collected", value: naira(history.lifetime.collectedKobo, { compact: true }) },
                  {
                    label: "Avg / month",
                    value: naira(history.lifetime.collectedKobo / Math.max(history.monthsActive, 1), {
                      compact: true,
                    }),
                  },
                  { label: "Tenants", value: String(history.lifetime.tenantCount) },
                  { label: "Payments", value: String(history.lifetime.paymentCount) },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-paper px-3 py-2.5">
                    <p className="font-display text-[17px] font-bold text-ink">{item.value}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{item.label}</p>
                  </div>
                ))}
              </div>
            </article>
          ) : null}
        </div>

        <div className="space-y-4">
          <article className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Owner reports</h2>
                <p className="text-[12px] text-muted">Statements for every property you manage.</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                <FileText size={17} />
              </span>
            </div>
            <p className="mt-3 text-[12px] leading-5 text-muted">
              Collections, arrears and repairs per property — ready to share with the owner at month end.
            </p>
            <Link
              to="/app/reports"
              className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
            >
              Open reports <ChevronRight size={13} />
            </Link>
          </article>

          <article className="card p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Recent activity</h2>
                <p className="text-[12px] text-muted">Updates from your properties</p>
              </div>
              <Link to="/app/payments" className="flex h-9 w-9 items-center justify-center rounded-lg text-muted -mr-1.5 transition hover:bg-paper hover:text-ink" aria-label="Open payments">
                <ArrowRight size={16} />
              </Link>
            </div>

            <ol className="mt-4 space-y-0">
              {data.activity.map((item, index) => (
                <li key={item.id} className="relative flex gap-3 pb-4">
                  {index < data.activity.length - 1 ? (
                    <span className="absolute left-[15px] top-8 h-[calc(100%-16px)] w-px bg-line" />
                  ) : null}
                  <Link
                    to={activityPath(item.type)}
                    className="group flex min-w-0 flex-1 items-start gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <span
                      className={clsx(
                        "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        item.type === "payment" && "bg-[#E8F3ED] text-[#226B4F]",
                        item.type === "repair" && "bg-[#FDF3E3] text-[#A65F00]",
                        item.type === "reminder" && "bg-[#EAF2FB] text-brand",
                        item.type === "tenant" && "bg-[#EEF1EE] text-[#5C6B65]",
                      )}
                    >
                      {item.type === "payment" ? (
                        <CreditCard size={14} />
                      ) : item.type === "repair" ? (
                        <Wrench size={14} />
                      ) : item.type === "reminder" ? (
                        <Send size={14} />
                      ) : (
                        <Building2 size={14} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-ink group-hover:text-brand">{item.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[12px] leading-5 text-muted">{item.subtitle}</p>
                      <p className="mt-0.5 text-[11px] text-faint">{timeAgo(item.createdAt)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </article>
        </div>
      </section>
    </div>
  );
}

function activityPath(type: string) {
  if (type === "repair") return "/app/repairs";
  if (type === "tenant") return "/app/properties";
  return "/app/payments";
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

function AgentSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-16 w-64" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Skeleton className="h-[248px] w-full" />
        <Skeleton className="h-[248px] w-full" />
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[168px] w-full" />
        ))}
      </div>
      <Skeleton className="h-[260px] w-full" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[420px] w-full" />
        <Skeleton className="h-[420px] w-full" />
      </div>
    </div>
  );
}