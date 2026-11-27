import { Link } from "react-router-dom";
import { ArrowRight, Award, CalendarDays, ReceiptText, TrendingUp } from "lucide-react";
import { clsx } from "clsx";
import { ApiError } from "../lib/api";
import { useTenantLease } from "../lib/tenant";
import { dateLabel, naira } from "../lib/format";
import { EmptyState, Skeleton, StatusBadge } from "../components/ui";
import { MonthlyRentChart } from "../components/MonthlyRentChart";
import { TenantNoLease } from "../components/TenantNoLease";

export function TenantHistoryPage() {
  const { data, isLoading, error, refetch } = useTenantLease();

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-56" />
        <Skeleton className="h-[190px] w-full" />
        <Skeleton className="h-[240px] w-full" />
        <Skeleton className="h-[280px] w-full" />
      </div>
    );
  }

  if (error instanceof ApiError && error.status === 404) {
    return (
      <TenantNoLease
        eyebrow="Track record"
        title="Your rent history"
        description="Your payment history starts once your landlord links this account to a lease. Ask them to use the email and phone number you signed up with."
      />
    );
  }

  if (error || !data) {
    return (
      <div className="card flex flex-col items-center px-6 py-12 text-center">
        <p className="text-[14px] text-muted">Could not load your rent history right now.</p>
        <button type="button" className="btn-ghost mt-4" onClick={() => void refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const { history, ledger, lease, tenancy } = data;
  const hasHistory = history.paymentCount > 0 || ledger.length > 0;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Track record</p>
        <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink sm:text-[30px]">
          Your rent history
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          {`Everything since ${dateLabel(history.since)} — ${tenancy.monthsActive} month${
            tenancy.monthsActive === 1 ? "" : "s"
          } with Haven.`}
        </p>
      </header>

      {!hasHistory ? (
        <EmptyState
          title="No payments recorded yet"
          description="Once your landlord records rent or you pay through Haven, your history builds here — receipts included."
          action={
            lease ? (
              <Link to="/portal" className="btn-primary">
                Go to rent
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <section className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-5 py-6 text-white shadow-[0_24px_60px_-32px_rgba(16,45,80,0.7)] sm:px-7">
            <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-lime">
                  <TrendingUp size={13} /> Lifetime rent paid
                </p>
                <p className="mt-3 font-display text-[36px] font-bold tracking-[-0.02em] sm:text-[42px]">
                  {naira(history.lifetimePaidKobo)}
                </p>
                <p className="mt-1 text-[13px] text-white/70">
                  Across {history.paymentCount} payment{history.paymentCount === 1 ? "" : "s"} ·{" "}
                  {tenancy.leaseCount} lease{tenancy.leaseCount === 1 ? "" : "s"} · {tenancy.monthsActive} month
                  {tenancy.monthsActive === 1 ? "" : "s"} on Haven
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 lg:min-w-[360px]">
                {[
                  { label: "On time", value: history.onTimePct === null ? "—" : `${history.onTimePct}%` },
                  { label: "Rent settled", value: `${history.settledPct}%` },
                  {
                    label: "Since",
                    value: new Date(`${history.since}T00:00:00Z`).toLocaleDateString("en-US", {
                      month: "short",
                      year: "numeric",
                      timeZone: "UTC",
                    }),
                  },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-white/10 px-2 py-3 text-center">
                    <p className="font-display text-[18px] font-bold">{item.value}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/60">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="card p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Last 12 months</h2>
                <p className="text-[12px] text-muted">What you paid against what was due.</p>
              </div>
              <CalendarDays size={18} className="text-muted" />
            </div>
            <div className="mt-4">
              <MonthlyRentChart monthly={history.monthly} heightClass="h-40" />
            </div>
          </section>

          {history.biggestPayment ? (
            <section className="card flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
                <Award size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Largest payment</p>
                <p className="font-display text-[18px] font-bold text-ink">
                  {naira(history.biggestPayment.amountKobo)}
                </p>
                <p className="text-[11px] text-muted">
                  {dateLabel(history.biggestPayment.paidAt)} · reference {history.biggestPayment.reference}
                </p>
              </div>
            </section>
          ) : null}

          {lease ? (
            <section className="card overflow-hidden">
              <div className="px-5 pt-5">
                <h2 className="font-display text-[17px] font-semibold text-ink">Rent ledger</h2>
                <p className="text-[12px] text-muted">Every charge and payment on this lease.</p>
              </div>
              <div className="mt-3 divide-y divide-line/70">
                {ledger.length === 0 ? (
                  <p className="px-5 py-6 text-[13px] text-muted">No charges on this lease yet.</p>
                ) : (
                  ledger.map((row) => (
                    <div key={row.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div>
                        <p className="text-[13px] font-medium text-ink">{row.label}</p>
                        <p className="text-[11px] text-muted">Due {dateLabel(row.dueDate)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-[13px] font-semibold text-ink">{naira(row.amountKobo)}</p>
                          <p className={clsx("text-[11px]", row.balanceKobo > 0 ? "text-danger" : "text-[#226B4F]")}>
                            {row.balanceKobo > 0 ? `${naira(row.balanceKobo)} left` : "Paid"}
                          </p>
                        </div>
                        <StatusBadge status={row.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          ) : null}

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-5">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Payments</h2>
                <p className="text-[12px] text-muted">Newest first. Open any payment for its receipt.</p>
              </div>
              <Link to="/portal/receipts" className="text-[12px] font-semibold text-brand hover:underline">
                Receipts
              </Link>
            </div>
            <div className="mt-3 divide-y divide-line/70">
              {data.receipts.length === 0 ? (
                <p className="px-5 py-6 text-[13px] text-muted">No payments recorded yet.</p>
              ) : (
                data.receipts.map((receipt) => (
                  <Link
                    key={receipt.id}
                    to={`/portal/receipts/${receipt.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-[#FBFCFA]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#226B4F]">
                        <ReceiptText size={16} />
                      </span>
                      <div>
                        <p className="text-[13px] font-semibold text-ink">{naira(receipt.amountKobo)}</p>
                        <p className="text-[11px] text-muted">
                          {dateLabel(receipt.paidAt)} · {receipt.method}
                          {receipt.chargeLabel ? ` · ${receipt.chargeLabel}` : ""}
                        </p>
                      </div>
                    </div>
                    <ArrowRight size={15} className="text-muted" />
                  </Link>
                ))
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
