import { Link } from "react-router-dom";
import { ArrowRight, ReceiptText } from "lucide-react";
import { ApiError } from "../lib/api";
import { useTenantLease } from "../lib/tenant";
import { dateLabel, naira } from "../lib/format";
import { EmptyState, Skeleton } from "../components/ui";
import { TenantNoLease } from "../components/TenantNoLease";

export function TenantReceiptsPage() {
  const { data, isLoading, error, refetch } = useTenantLease();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (error instanceof ApiError && error.status === 404) {
    return (
      <TenantNoLease
        eyebrow="Receipts"
        title="Proof of every payment"
        description="Receipts appear here once your landlord links this account to a lease. Ask them to use the email and phone number you signed up with."
      />
    );
  }

  if (error || !data) {
    return (
      <div className="card flex flex-col items-center px-6 py-12 text-center">
        <p className="text-[14px] text-muted">Could not load your receipts right now.</p>
        <button type="button" className="btn-ghost mt-4" onClick={() => void refetch()}>
          Try again
        </button>
      </div>
    );
  }

  const total = data.receipts.reduce((sum, receipt) => sum + receipt.amountKobo, 0);
  const currentYear = new Date().getUTCFullYear();
  const thisYear = data.receipts
    .filter((receipt) => new Date(receipt.paidAt).getUTCFullYear() === currentYear)
    .reduce((sum, receipt) => sum + receipt.amountKobo, 0);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Receipts</p>
        <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink sm:text-[30px]">
          Proof of every payment
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          Open, print or share any receipt. Each one carries a link your landlord can verify.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3">
        <div className="card px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Total recorded</p>
          <p className="mt-0.5 font-display text-[20px] font-bold text-ink">{naira(total)}</p>
          <p className="text-[11px] text-muted">{data.receipts.length} receipt{data.receipts.length === 1 ? "" : "s"}</p>
        </div>
        <div className="card px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">This year</p>
          <p className="mt-0.5 font-display text-[20px] font-bold text-ink">{naira(thisYear)}</p>
          <p className="text-[11px] text-muted">{currentYear}</p>
        </div>
      </section>

      {data.receipts.length === 0 ? (
        <EmptyState
          title="No receipts yet"
          description="When a payment is recorded — by you or your landlord — its receipt appears here."
          action={
            data.lease ? (
              <Link to="/portal" className="btn-primary">
                Go to rent
              </Link>
            ) : undefined
          }
        />
      ) : (
        <section className="card overflow-hidden">
          <div className="divide-y divide-line/70">
            {data.receipts.map((receipt) => (
              <Link
                key={receipt.id}
                to={`/portal/receipts/${receipt.id}`}
                className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-[#FBFCFA]"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#226B4F]">
                    <ReceiptText size={17} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-ink">{naira(receipt.amountKobo)}</p>
                    <p className="truncate text-[11px] text-muted">
                      {dateLabel(receipt.paidAt)} · {receipt.method}
                      {receipt.chargeLabel ? ` · ${receipt.chargeLabel}` : ""}
                    </p>
                    <p className="truncate text-[11px] text-faint">{receipt.reference}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-brand">
                  View <ArrowRight size={14} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
