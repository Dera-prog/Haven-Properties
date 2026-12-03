import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { BadgeCheck, Printer } from "lucide-react";
import { api } from "../lib/api";
import type { Receipt } from "../lib/types";
import { ReceiptCard } from "../components/ReceiptView";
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

              <div id="print-area">
                <ReceiptCard receipt={data.receipt} publicView />
              </div>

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
