import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { BadgeCheck, Printer } from "lucide-react";
import { api } from "../lib/api";
import type { Receipt } from "../lib/types";
import { dateLabel, naira } from "../lib/format";
import { Logo, Skeleton } from "../components/ui";

export function PublicReceiptPage() {
  const { reference = "" } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["public-receipt", reference],
    queryFn: () => api<{ receipt: Receipt; verified: boolean }>(`/public/receipts/${reference}`),
    enabled: Boolean(reference),
    retry: false,
  });

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="flex items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link to="/login" className="text-[12px] font-semibold text-brand hover:underline">
          Open Haven
        </Link>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-2 sm:pt-6">
        <div className="w-full max-w-[460px]">
          {isLoading ? (
            <Skeleton className="h-[520px] w-full" />
          ) : error || !data ? (
            <div className="card p-8 text-center">
              <h1 className="font-display text-[20px] font-bold text-ink">Receipt not found</h1>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                This reference does not match any payment. Check the link or ask your property manager for the receipt.
              </p>
              <Link to="/login" className="btn-primary mt-5 inline-flex">
                Go to Haven
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-center gap-1.5 text-[12px] font-semibold text-[#226B4F]">
                <BadgeCheck size={15} /> Verified payment receipt
              </div>

              <article id="print-area" className="card overflow-hidden">
                <div className="bg-navy px-5 py-5 text-white">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">Receipt</p>
                      <p className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em]">
                        {naira(data.receipt.amountKobo)}
                      </p>
                      <p className="mt-0.5 text-[12px] text-white/60">{data.receipt.chargeLabel ?? "Rent payment"}</p>
                    </div>
                    <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold capitalize text-white/80">
                      {data.receipt.method}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 px-5 py-5">
                  <dl className="space-y-3 text-[13px]">
                    {[
                      { label: "Tenant", value: data.receipt.tenantName },
                      { label: "Property", value: data.receipt.propertyName },
                      { label: "Unit", value: data.receipt.unitLabel },
                      { label: "Paid on", value: dateLabel(data.receipt.paidAt) },
                      { label: "Reference", value: data.receipt.reference },
                    ].map((item) => (
                      <div key={item.label} className="flex items-start justify-between gap-4">
                        <dt className="text-muted">{item.label}</dt>
                        <dd className="text-right font-semibold text-ink">{item.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="rounded-xl bg-paper px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Property address</p>
                    <p className="mt-1 text-[12px] leading-5 text-ink">
                      {data.receipt.propertyAddress}, {data.receipt.propertyCity}, {data.receipt.propertyState}
                    </p>
                  </div>

                  {data.receipt.note ? (
                    <p className="text-[12px] leading-5 text-muted">Note: {data.receipt.note}</p>
                  ) : null}

                  <p className="border-t border-dashed border-line pt-3 text-center text-[11px] text-faint">
                    Confirmed by Haven · This receipt is valid without a signature.
                  </p>
                </div>
              </article>

              <div className="no-print mt-4 flex gap-2">
                <button type="button" className="btn-ghost flex-1" onClick={() => window.print()}>
                  <Printer size={15} /> Print
                </button>
                <Link to="/login" className="btn-primary flex-1">
                  Open Haven
                </Link>
              </div>
            </>
          )}
        </div>
      </main>

      <footer className="pb-6 text-center text-[11px] text-faint">
        Haven · Property management for Nigeria
      </footer>
    </div>
  );
}
