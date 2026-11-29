import { useQuery } from "@tanstack/react-query";
import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  ChevronRight,
  FileText,
  Home,
  Plus,
  ShieldCheck,
  Tag,
  TrendingUp,
} from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { DashboardData, HistoryData } from "../lib/types";
import { naira } from "../lib/format";
import { useAuth } from "../lib/session";
import { ListingOverlay, Skeleton } from "../components/ui";
import { MonthlyRentChart } from "../components/MonthlyRentChart";
import { ActivityFeed } from "../components/ActivityFeed";
import { EmptyDashboard } from "./DashboardPage";
import type { ShellActions } from "../components/AppShell";

const toneStyles: Record<string, string> = {
  forest: "from-[#1D4C3E] via-[#265C4B] to-[#2F7259]",
  navy: "from-[#102D50] via-[#16406F] to-[#1B5DA6]",
  amber: "from-[#8A4B12] via-[#A96118] to-[#C07A2B]",
};

const statTileClass =
  "card group block p-5 transition hover:border-brand/40 hover:shadow-[0_18px_40px_-28px_rgba(16,45,80,0.45)]";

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
  const leaseCount = board.paid.length + board.dueSoon.length + board.overdue.length;
  const commissionMonthly = data.commission.monthly.map((entry) => ({
    month: entry.month,
    label: entry.label,
    collectedKobo: entry.feeKobo,
    chargedKobo: 0,
    paymentCount: entry.dealCount,
  }));
  const commissionAvg = data.commission.totalKobo / Math.max(data.commission.monthly.length, 1);
  const availableCount = history
    ? history.properties.filter((property) => property.listingStatus === "available").length
    : null;
  const previewProperties = history
    ? [...history.properties]
        .sort((a, b) => {
          const rank = (property: HistoryData["properties"][number]) =>
            property.listingStatus === "available" ? 0 : 1;
          return (
            rank(a) - rank(b) ||
            (b.closedAt ? Date.parse(b.closedAt) : 0) - (a.closedAt ? Date.parse(a.closedAt) : 0)
          );
        })
        .slice(0, 3)
    : [];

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
            <FileText size={15} /> Agent reports
          </Link>
          <Link to="/app/properties" className="btn-soft">
            <Building2 size={15} /> Properties
          </Link>
          <button type="button" className="btn-primary lg:hidden" onClick={() => actions.openRecord()}>
            <Plus size={16} /> Record payment
          </button>
        </div>
      </section>

      <section className="grid gap-4">
        <article className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-5 py-6 text-white shadow-[0_24px_60px_-32px_rgba(16,45,80,0.7)] sm:px-7">
          <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex h-full flex-col">
            <p className="inline-flex items-center gap-1.5 self-start rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-lime">
              <TrendingUp size={13} /> Commission since February
            </p>
            <p className="mt-3 font-display text-[38px] font-bold tracking-[-0.02em] sm:text-[44px]">
              {naira(data.commission.totalKobo)}
            </p>
            <p className="mt-1 text-[13px] text-white/70">
              {data.commission.dealCount} deals closed · {data.commission.soldCount} sold ·{" "}
              {data.commission.rentedCount} rented for your landlords
            </p>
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
                The fee each landlord pays you when a property is rented out or sold.
              </p>
              <Link
                to="/app/reports"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 -my-1 -mr-2 text-[12px] font-semibold text-lime transition hover:bg-white/10"
              >
                Agent reports <ChevronRight size={13} />
              </Link>
            </div>
          </div>
        </article>

      </section>

      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Link to="/app/properties" className={statTileClass}>
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Available properties</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <Home size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">
            {availableCount === null ? "—" : availableCount}
          </p>
          <p className="mt-1 text-[12px] text-muted">Not yet sold or rented</p>
          <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand group-hover:underline">
            View properties <ChevronRight size={13} />
          </span>
        </Link>

        <Link to="/app/properties" className={statTileClass}>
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
        </Link>

        <Link to="/app/payments" className={statTileClass}>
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
          <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand group-hover:underline">
            View payments <ChevronRight size={13} />
          </span>
        </Link>

        <Link to="/app/history" className={statTileClass}>
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Deals closed</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#226B4F]">
              <Tag size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">
            {data.commission.dealCount}
          </p>
          <p className="mt-1 text-[12px] text-muted">
            {data.commission.soldCount} sold · {data.commission.rentedCount} rented since February
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand group-hover:underline">
            Deal history <ChevronRight size={13} />
          </span>
        </Link>
      </section>

      {history && history.properties.length > 0 ? (
        <section className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Properties you manage</h2>
              <p className="text-[12px] text-muted">Occupancy, availability and the fee you earn per property.</p>
            </div>
            <Link
              to="/app/properties"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
            >
              All properties <ChevronRight size={14} />
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {previewProperties.map((property) => {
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
                      ) : (
                        <span className="chip shrink-0 bg-[#EAF2FB] text-brand">Available</span>
                      )}
                      <p className="shrink-0 text-right">
                        <span className="block font-display text-[15px] font-bold text-ink">
                          {closed
                            ? naira(property.dealAmountKobo, { compact: true })
                            : `${property.unitCount - property.occupied} vacant`}
                        </span>
                        <span className="block text-[10px] text-muted">
                          {closed ? "deal value" : `of ${property.unitCount} units`}
                        </span>
                      </p>
                    </div>

                    {closed ? (
                      <p className="mt-2.5 text-[11px] text-muted">
                        Closed{" "}
                        {property.closedAt
                          ? new Date(property.closedAt).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}{" "}
                        · {property.city}, {property.state}
                      </p>
                    ) : (
                      <>
                        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-paper">
                          <div className="h-full rounded-full bg-[#4E8E70]" style={{ width: `${occupiedPct}%` }} />
                        </div>
                        <p className="mt-1.5 text-[11px] text-muted">
                          {property.occupied}/{property.unitCount} occupied ·{" "}
                          {naira(property.monthlyIncomeKobo, { compact: true })}/mo
                        </p>
                      </>
                    )}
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

          <article className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Commission trend</h2>
                <p className="text-[12px] text-muted">
                  Agent fees earned on closed deals
                  {data.commission.since
                    ? ` · since ${new Date(data.commission.since).toLocaleDateString("en-GB", {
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
              <MonthlyRentChart monthly={commissionMonthly} variant="commission" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line/70 pt-4 sm:grid-cols-4">
              {[
                { label: "Commission earned", value: naira(data.commission.totalKobo, { compact: true }) },
                { label: "Avg / month", value: naira(commissionAvg, { compact: true }) },
                { label: "Deals closed", value: String(data.commission.dealCount) },
                { label: "Sold / rented", value: `${data.commission.soldCount} / ${data.commission.rentedCount}` },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-paper px-3 py-2.5">
                  <p className="font-display text-[17px] font-bold text-ink">{item.value}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{item.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-muted">
              {naira(data.commission.totalKobo)} earned since February ·{" "}
              <Link to="/app/reports" className="font-semibold text-brand hover:underline">
                Agent statements
              </Link>
            </p>
          </article>
        </div>

        <div className="space-y-4">
          <article className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Agent reports</h2>
                <p className="text-[12px] text-muted">Your commission statements from February.</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                <FileText size={17} />
              </span>
            </div>
            <p className="mt-3 text-[12px] leading-5 text-muted">
              Rent collected, your commission and the net paid to each landlord — one statement per property, per month.
            </p>
            <Link
              to="/app/reports"
              className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
            >
              Open agent reports <ChevronRight size={13} />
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

            <div className="-mr-1 max-h-[560px] overflow-y-auto pr-1">
              <ActivityFeed items={data.activity.filter((item) => item.type !== "repair")} />
            </div>
          </article>
        </div>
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

function AgentSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-16 w-64" />
      <div className="grid gap-4">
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