import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Award,
  Banknote,
  Building2,
  CalendarDays,
  ChevronRight,
  CreditCard,
  Home,
  Tag,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import { dateLabel, naira, timeAgo } from "../lib/format";
import { useAuth } from "../lib/session";
import type { HistoryData } from "../lib/types";
import { EmptyState, Skeleton } from "../components/ui";
import { MonthlyRentChart } from "../components/MonthlyRentChart";

const methodLabels: Record<string, string> = {
  transfer: "Bank transfer",
  cash: "Cash",
  card: "Card",
};

export function HistoryPage() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["history"],
    queryFn: () => api<HistoryData>("/history"),
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-64" />
        <Skeleton className="h-[190px] w-full" />
        <div
          className={clsx(
            "grid grid-cols-2 gap-3.5",
            user?.role === "agent" ? "md:grid-cols-3 xl:grid-cols-5" : "xl:grid-cols-4",
          )}
        >
          {Array.from({ length: user?.role === "agent" ? 5 : 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[110px] w-full" />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Skeleton className="h-[360px] w-full" />
          <Skeleton className="h-[360px] w-full" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card flex flex-col items-center px-6 py-10 text-center">
        <p className="text-[14px] text-muted">Could not load your history right now.</p>
        <button type="button" className="btn-ghost mt-4" onClick={() => void refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const { lifetime, records } = data;
  const isAgent = user?.role === "agent";
  const commission = data.commission;
  const avgMonthly = lifetime.collectedKobo / Math.max(data.monthsActive, 1);
  const commissionAvg = commission.totalKobo / Math.max(data.monthsActive, 1);
  const availableCount = data.properties.filter((property) => property.listingStatus === "available").length;
  const commissionMonthly = commission.monthly.map((entry) => ({
    month: entry.month,
    label: entry.label,
    collectedKobo: entry.feeKobo,
    chargedKobo: 0,
    paymentCount: entry.dealCount,
  }));
  const deals = data.properties
    .filter((property) => property.listingStatus !== "available")
    .sort((a, b) => (b.closedAt ?? "").localeCompare(a.closedAt ?? ""));

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Track record</p>
        <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Portfolio history</h1>
        <p className="mt-1 text-[14px] text-muted">
          {isAgent
            ? `Commission from ${dateLabel(commission.since)} — ${data.monthsActive} month${data.monthsActive === 1 ? "" : "s"} on Haven.`
            : data.since
              ? `Everything collected since ${dateLabel(data.since)} — ${data.monthsActive} month${data.monthsActive === 1 ? "" : "s"} on Haven.`
              : "Your long-term record fills in as payments are recorded."}
        </p>
      </header>

      {lifetime.paymentCount === 0 && lifetime.propertyCount === 0 ? (
        <EmptyState
          title="No history yet"
          description="Add a property and record the first rent payment — your track record builds from there."
          action={
            <Link to="/app/properties/new" className="btn-primary">
              Add your first property
            </Link>
          }
        />
      ) : (
        <>
          <section className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-5 py-6 text-white shadow-[0_24px_60px_-32px_rgba(16,45,80,0.7)] sm:px-7">
            <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-lime">
                  <TrendingUp size={13} /> {isAgent ? "Lifetime commission earned" : "Lifetime rent collected"}
                </p>
                <p className="mt-3 font-display text-[36px] font-bold tracking-[-0.02em] sm:text-[42px]">
                  {naira(isAgent ? commission.totalKobo : lifetime.collectedKobo)}
                </p>
                <p className="mt-1 text-[13px] text-white/70">
                  {isAgent ? (
                    <>
                      Across {commission.dealCount} deals · {commission.soldCount} sold ·{" "}
                      {commission.rentedCount} rented since {dateLabel(commission.since)}
                    </>
                  ) : (
                    <>
                      Across {lifetime.paymentCount} payment{lifetime.paymentCount === 1 ? "" : "s"} ·{" "}
                      {lifetime.propertyCount} propert{lifetime.propertyCount === 1 ? "y" : "ies"} ·{" "}
                      {lifetime.tenantCount} tenant{lifetime.tenantCount === 1 ? "" : "s"}
                    </>
                  )}
                </p>
              </div>
              <div
                className={clsx(
                  "grid gap-2",
                  isAgent ? "grid-cols-2 sm:grid-cols-4 lg:min-w-[460px]" : "grid-cols-3 lg:min-w-[360px]",
                )}
              >
                {(isAgent
                  ? [
                      { label: "This year", value: naira(commission.totalKobo, { compact: true }) },
                      { label: "Avg / month", value: naira(commissionAvg, { compact: true }) },
                      { label: "Deals closed", value: String(commission.dealCount) },
                      { label: "Available", value: String(availableCount) },
                    ]
                  : [
                      { label: "This year", value: naira(lifetime.thisYearKobo, { compact: true }) },
                      { label: "Avg / month", value: naira(avgMonthly, { compact: true }) },
                      { label: "Rent settled", value: `${lifetime.rentSettledPct}%` },
                    ]
                ).map((item) => (
                  <div key={item.label} className="rounded-xl bg-white/10 px-2 py-3 text-center">
                    <p className="font-display text-[18px] font-bold">{item.value}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/60">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section
            className={clsx(
              "grid grid-cols-2 gap-3.5",
              isAgent ? "md:grid-cols-3 xl:grid-cols-5" : "xl:grid-cols-4",
            )}
          >
            {isAgent ? (
              <>
                <StatCard
                  label="Sold"
                  value={String(commission.soldCount)}
                  hint="Sales closed for landlords"
                  icon={Tag}
                  tone="rose"
                />
                <StatCard
                  label="Rented out"
                  value={String(commission.rentedCount)}
                  hint="Tenancies placed"
                  icon={Home}
                  tone="amber"
                />
                <StatCard
                  label="Available properties"
                  value={String(availableCount)}
                  hint="Not yet sold or rented"
                  icon={Building2}
                  tone="navy"
                />
                <StatCard
                  label="Commission earned"
                  value={naira(commission.totalKobo, { compact: true })}
                  hint={`${commission.dealCount} deals since February`}
                  icon={Banknote}
                  tone="green"
                />
                <StatCard
                  label="Avg / month"
                  value={naira(commissionAvg, { compact: true })}
                  hint={`Across ${data.monthsActive} month${data.monthsActive === 1 ? "" : "s"}`}
                  icon={CalendarDays}
                  tone="navy"
                />
              </>
            ) : (
              <>
                <StatCard
                  label="Expected to date"
                  value={naira(lifetime.expectedKobo, { compact: true })}
                  hint={`${lifetime.rentSettledPct}% of due rent settled`}
                  icon={CalendarDays}
                  tone="navy"
                />
                <StatCard
                  label="Outstanding"
                  value={naira(lifetime.arrearsKobo, { compact: true })}
                  hint={lifetime.arrearsKobo > 0 ? "Unpaid rent on past due charges" : "No arrears on record"}
                  icon={Banknote}
                  tone={lifetime.arrearsKobo > 0 ? "rose" : "green"}
                />
                <StatCard
                  label="Portfolio"
                  value={`${lifetime.occupied}/${lifetime.unitCount}`}
                  hint={`${lifetime.propertyCount} properties · ${lifetime.tenantCount} tenants`}
                  icon={Building2}
                  tone="amber"
                />
                <StatCard
                  label="Complaints"
                  value={`${lifetime.resolvedRepairs}/${lifetime.repairs}`}
                  hint={
                    lifetime.avgResolutionDays === null
                      ? "None resolved yet"
                      : `Avg ${lifetime.avgResolutionDays} day${lifetime.avgResolutionDays === 1 ? "" : "s"} to fix`
                  }
                  icon={Wrench}
                  tone="green"
                />
              </>
            )}
          </section>

          <section className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-4">
              <section className="card p-5">
                <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">
                      Since {isAgent ? "February" : "January"}
                    </h2>
                    <p className="text-[12px] text-muted">
                      {isAgent ? "Commission earned on deals you closed" : "Rent collected against rent that fell due"}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <MonthlyRentChart
                    monthly={isAgent ? commissionMonthly : data.monthly}
                    variant={isAgent ? "commission" : "rent"}
                    heightClass="h-44"
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                  <p className="text-[12px] text-muted">
                    {naira(
                      isAgent
                        ? commission.totalKobo
                        : data.monthly.reduce((sum, entry) => sum + entry.collectedKobo, 0),
                    )}{" "}
                    {isAgent ? "earned since February" : "collected since January"}
                  </p>
                  <Link
                    to="/app/reports"
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                  >
                    {user?.role === "agent" ? "Agent statements" : "Owner statements"}{" "}
                    <ChevronRight size={14} />
                  </Link>
                </div>
              </section>

              {isAgent ? (
                <section className="card overflow-hidden">
                  <div className="flex items-center justify-between px-5 pt-5">
                    <div>
                      <h2 className="font-display text-[17px] font-semibold text-ink">Deal performance</h2>
                      <p className="text-[12px] text-muted">
                        Properties you sold or rented out for the landlords you manage
                      </p>
                    </div>
                    <Link
                      to="/app/properties"
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                    >
                      Properties <ChevronRight size={14} />
                    </Link>
                  </div>

                  <div className="mt-3 hidden grid-cols-[minmax(0,1fr)_84px_110px_96px_14px] gap-3 border-b border-line/70 px-5 pb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-faint sm:grid">
                    <span>Property</span>
                    <span>Deal</span>
                    <span className="text-right">Fee earned</span>
                    <span className="text-right">Closed</span>
                    <span />
                  </div>

                  <div className="divide-y divide-line/70">
                    {commission.deals.length === 0 ? (
                      <p className="px-5 py-8 text-center text-[13px] text-muted">
                        No deals closed yet. Mark a property rented out or sold from its page and it will appear here.
                      </p>
                    ) : (
                      commission.deals.map((deal, index) => (
                        <Link
                          key={`${deal.propertyName}-${deal.closedAt}-${index}`}
                          to={`/app/deals/${deal.id}`}
                          className="group flex flex-col gap-2 px-5 py-3.5 transition hover:bg-[#FBFCFA] sm:grid sm:grid-cols-[minmax(0,1fr)_84px_110px_96px_14px] sm:items-center sm:gap-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-ink group-hover:text-brand">
                              {deal.propertyName}
                            </p>
                            <p className="truncate text-[11px] text-muted">
                              {deal.listingStatus === "sold" ? "Sold to" : "Rented to"}{" "}
                              {deal.partyName ?? (deal.listingStatus === "sold" ? "a buyer" : "a tenant")}
                              {deal.city ? ` · ${deal.city}${deal.state ? `, ${deal.state}` : ""}` : ""}
                            </p>
                          </div>
                          <span
                            className={clsx(
                              "chip w-fit",
                              deal.listingStatus === "sold"
                                ? "bg-danger-soft text-danger"
                                : "bg-[#E8F3ED] text-[#226B4F]",
                            )}
                          >
                            {deal.listingStatus === "sold" ? "Sold" : "Rented"}
                          </span>
                          <p className="text-[12px] font-semibold text-ink sm:text-right">
                            {naira(deal.feeKobo, { compact: true })}
                            <span className="ml-1 text-[10px] font-normal text-muted sm:hidden">fee earned</span>
                          </p>
                          <p className="text-[12px] font-medium text-muted sm:text-right">
                            {dateLabel(deal.closedAt)}
                          </p>
                          <ChevronRight size={14} className="hidden shrink-0 text-faint sm:block" />
                        </Link>
                      ))
                    )}
                  </div>

                  {commission.deals.length > 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 px-5 py-3 text-[12px]">
                      <span className="text-muted">
                        {commission.dealCount} deal{commission.dealCount === 1 ? "" : "s"} closed ·{" "}
                        {commission.soldCount} sold · {commission.rentedCount} rented
                      </span>
                      <span className="font-semibold text-ink">
                        {naira(commission.totalKobo)} commission earned
                      </span>
                    </div>
                  ) : null}
                </section>
              ) : (
              <section className="card overflow-hidden">
                <div className="flex items-center justify-between px-5 pt-5">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Property performance</h2>
                    <p className="text-[12px] text-muted">Lifetime collected, occupancy and arrears</p>
                  </div>
                  <Link
                    to="/app/properties"
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                  >
                    Portfolio <ChevronRight size={14} />
                  </Link>
                </div>

                <div className="mt-3 hidden grid-cols-[minmax(0,1fr)_64px_104px_104px] gap-3 border-b border-line/70 px-5 pb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-faint sm:grid">
                  <span>Property</span>
                  <span className="text-right">Occupied</span>
                  <span className="text-right">Per month</span>
                  <span className="text-right">Collected</span>
                </div>

                <div className="divide-y divide-line/70">
                  {data.properties.length === 0 ? (
                    <p className="px-5 py-8 text-center text-[13px] text-muted">No properties yet.</p>
                  ) : (
                    data.properties.map((property) => {
                      const share = lifetime.collectedKobo
                        ? Math.round((property.collectedKobo / lifetime.collectedKobo) * 100)
                        : 0;
                      return (
                        <Link
                          key={property.id}
                          to={`/app/properties/${property.id}`}
                          className="group flex flex-col gap-2 px-5 py-3.5 transition hover:bg-[#FBFCFA] sm:grid sm:grid-cols-[minmax(0,1fr)_64px_104px_104px] sm:items-center sm:gap-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-ink group-hover:text-brand">
                              {property.name}
                            </p>
                            <p className="truncate text-[11px] text-muted">
                              {property.city}, {property.state} · {property.unitCount} units ·{" "}
                              {property.paymentCount} payment{property.paymentCount === 1 ? "" : "s"}
                              {property.arrearsKobo > 0 ? ` · ${naira(property.arrearsKobo)} arrears` : ""}
                            </p>
                            <div className="mt-1.5 h-1 w-full max-w-[220px] overflow-hidden rounded-full bg-paper">
                              <div className="h-full rounded-full bg-brand/70" style={{ width: `${share}%` }} />
                            </div>
                          </div>
                          <p className="text-[12px] font-medium text-ink sm:text-right">
                            {property.occupied}/{property.unitCount}
                            <span className="ml-1 text-[10px] text-muted sm:hidden">occupied</span>
                          </p>
                          <p className="text-[12px] font-medium text-ink sm:text-right">
                            {naira(property.monthlyIncomeKobo, { compact: true })}
                            <span className="ml-1 text-[10px] text-muted sm:hidden">per month</span>
                          </p>
                          <p className="text-[12px] font-semibold text-ink sm:text-right">
                            {naira(property.collectedKobo, { compact: true })}
                            <span className="ml-1 text-[10px] font-normal text-faint sm:hidden">
                              collected · {share}% of total
                            </span>
                          </p>
                        </Link>
                      );
                    })
                  )}
                </div>
              </section>
              )}
            </div>

            <div className="space-y-4">
              <section className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Records</h2>
                    <p className="text-[12px] text-muted">High-water marks for this account</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
                    <Award size={17} />
                  </span>
                </div>

                <dl className="mt-4 space-y-2">
                  <RecordRow
                    label="First payment"
                    value={records.firstPaymentAt ? dateLabel(records.firstPaymentAt) : "—"}
                  />
                  <RecordRow
                    label="Latest payment"
                    value={records.latestPaymentAt ? timeAgo(records.latestPaymentAt) : "—"}
                  />
                  <RecordRow
                    label="Biggest month"
                    value={records.biggestMonth ? naira(records.biggestMonth.collectedKobo) : "—"}
                    hint={records.biggestMonth?.label}
                  />
                  <RecordRow
                    label="Biggest payment"
                    value={records.biggestPayment ? naira(records.biggestPayment.amountKobo) : "—"}
                    hint={
                      records.biggestPayment
                        ? `${records.biggestPayment.tenantName} · ${records.biggestPayment.propertyName}`
                        : undefined
                    }
                  />
                </dl>
              </section>

              <section className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Payment mix</h2>
                    <p className="text-[12px] text-muted">How rent arrives, all time</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                    <CreditCard size={17} />
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {data.methods.length === 0 ? (
                    <p className="text-[12px] text-muted">No payments recorded yet.</p>
                  ) : (
                    data.methods.map((entry) => {
                      const pct = lifetime.collectedKobo
                        ? Math.round((entry.amountKobo / lifetime.collectedKobo) * 100)
                        : 0;
                      return (
                        <div key={entry.method}>
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="font-medium text-ink">
                              {methodLabels[entry.method] ?? entry.method}
                            </span>
                            <span className="text-muted">
                              {naira(entry.amountKobo, { compact: true })} · {entry.count}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper">
                            <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                          </div>
                          <p className="mt-1 text-[10px] text-faint">{pct}% of lifetime rent</p>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {!isAgent ? (
                <section className="card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[17px] font-semibold text-ink">Complaints</h2>
                    <p className="text-[12px] text-muted">Complaints raised since day one</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F2EC] text-[#2F7D5F]">
                    <Wrench size={17} />
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { label: "Resolved", value: lifetime.resolvedRepairs },
                    { label: "Open", value: lifetime.openRepairs },
                    { label: "Urgent", value: lifetime.urgentRepairs },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl bg-paper px-2 py-3 text-center">
                      <p className="font-display text-[20px] font-bold text-ink">{item.value}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-[11px] leading-5 text-muted">
                  {lifetime.avgResolutionDays === null
                    ? "Resolution time appears after the first complaint is closed."
                    : `Complaints are closed in ${lifetime.avgResolutionDays} day${
                        lifetime.avgResolutionDays === 1 ? "" : "s"
                      } on average.`}
                </p>

                <Link
                  to="/app/repairs"
                  className="mt-3 flex items-center justify-center gap-1 border-t border-line/70 pt-3 text-[12px] font-semibold text-brand hover:underline"
                >
                  Open the complaints queue <ChevronRight size={13} />
                </Link>
                </section>
              ) : null}
            </div>
          </section>

          {!isAgent ? (
          <section className="card overflow-hidden" id="property-history">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Property history</h2>
                <p className="text-[12px] text-muted">
                  Properties rented out or sold for landlords, with the fee earned.
                </p>
              </div>
              <span className="chip bg-paper text-muted">{deals.length} closed</span>
            </div>

            {deals.length === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-muted">
                No deals closed yet. Mark a property rented out or sold from its page and it will appear here.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line/70">
                {deals.map((deal) => (
                  <li key={deal.id}>
                    <Link
                      to={`/app/properties/${deal.id}`}
                      className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition hover:bg-[#FBFCFA]"
                    >
                      <span
                        className={clsx(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                          deal.listingStatus === "sold"
                            ? "bg-danger-soft text-danger"
                            : "bg-[#E8F3ED] text-[#226B4F]",
                        )}
                      >
                        <Building2 size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-ink">{deal.name}</p>
                        <p className="truncate text-[11px] text-muted">
                          {deal.listingStatus === "sold" ? "Sold to" : "Rented to"} {deal.partyName}
                          {deal.landlordName ? ` · landlord ${deal.landlordName}` : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[12px] font-semibold text-ink">{naira(deal.agentFeeKobo)}</p>
                        <p className="text-[10px] text-muted">
                          {deal.listingStatus === "sold" ? "sale fee" : "rental fee"}
                          {deal.closedAt ? ` · ${dateLabel(deal.closedAt)}` : ""}
                        </p>
                      </div>
                      <ChevronRight size={14} className="shrink-0 text-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: typeof CalendarDays;
  tone: "navy" | "green" | "rose" | "amber";
}) {
  const toneClass = {
    navy: "bg-[#EAF2FB] text-brand",
    green: "bg-[#E7F2EC] text-[#2F7D5F]",
    rose: "bg-[#FEECEA] text-danger",
    amber: "bg-[#FBEFDD] text-[#A65F00]",
  }[tone];

  return (
    <div className="card px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">{label}</p>
        <span className={clsx("flex h-7 w-7 items-center justify-center rounded-lg", toneClass)}>
          <Icon size={14} />
        </span>
      </div>
      <p className="mt-1 font-display text-[20px] font-bold text-ink">{value}</p>
      <p className="text-[11px] text-faint">{hint}</p>
    </div>
  );
}

function RecordRow({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl bg-paper px-3 py-2.5">
      <div className="min-w-0">
        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">{label}</dt>
        {hint ? <dd className="truncate text-[11px] text-muted">{hint}</dd> : null}
      </div>
      <dd className="shrink-0 text-right text-[13px] font-semibold text-ink">{value}</dd>
    </div>
  );
}
