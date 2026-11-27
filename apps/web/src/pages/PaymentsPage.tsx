import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useOutletContext } from "react-router-dom";
import { ArrowDownLeft, Banknote, CreditCard, Plus, Receipt as ReceiptIcon, Search } from "lucide-react";
import { clsx } from "clsx";
import { api, queryString } from "../lib/api";
import type { Receipt } from "../lib/types";
import { dateLabel, monthInputValue, naira } from "../lib/format";
import { Avatar, EmptyState, Skeleton } from "../components/ui";
import type { ShellActions } from "../components/AppShell";

type PaymentsResponse = {
  payments: Receipt[];
  totals: { count: number; amountKobo: number; transferKobo: number; cashKobo: number; cardKobo: number };
};

export function PaymentsPage() {
  const actions = useOutletContext<ShellActions>();
  const [month, setMonth] = useState(monthInputValue());
  const [filter, setFilter] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["payments", month],
    queryFn: () => api<PaymentsResponse>(`/payments${queryString({ month })}`),
  });

  const rows = (data?.payments ?? []).filter((payment) =>
    `${payment.tenantName} ${payment.propertyName} ${payment.unitLabel} ${payment.reference}`
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Ledger</p>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Payments</h1>
          <p className="mt-1 text-[14px] text-muted">Every receipt, transfer and cash payment in one place.</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value || monthInputValue())}
            className="field h-10 w-[150px] text-[13px]"
            aria-label="Month"
          />
          <button type="button" className="btn-primary" onClick={() => actions.openRecord()}>
            <Plus size={16} /> Record
          </button>
        </div>
      </header>

      {error ? (
        <div className="card p-8 text-center">
          <p className="text-[14px] font-semibold text-ink">Could not load payments</p>
          <p className="mt-1 text-[13px] text-muted">{(error as Error).message}</p>
          <button type="button" className="btn-soft mt-4" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      ) : (
        <>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card col-span-2 flex items-center justify-between bg-navy p-5 text-white lg:col-span-1">
          <div>
            <p className="text-[12px] text-white/60">Collected</p>
            <p className="mt-1 font-display text-[24px] font-bold">{naira(data?.totals.amountKobo ?? 0)}</p>
            <p className="mt-1 text-[11px] text-white/50">{data?.totals.count ?? 0} payments</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <ArrowDownLeft size={18} />
          </span>
        </div>
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Transfer</p>
          <p className="mt-1 font-display text-[19px] font-bold text-ink">{naira(data?.totals.transferKobo ?? 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Cash</p>
          <p className="mt-1 font-display text-[19px] font-bold text-ink">{naira(data?.totals.cashKobo ?? 0)}</p>
        </div>
        <div className="card p-4">
          <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Card</p>
          <p className="mt-1 font-display text-[19px] font-bold text-ink">{naira(data?.totals.cardKobo ?? 0)}</p>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-ink">Receipts</h2>
            <p className="text-[12px] text-muted">Tap a receipt to view, print or share it.</p>
          </div>
          <div className="flex h-10 w-full items-center gap-2 rounded-xl border border-line px-3 sm:w-64">
            <Search size={15} className="text-muted" />
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Search tenant or reference"
              className="h-full flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No payments in this month"
              description="Record a transfer or cash payment and a receipt will appear here instantly."
              action={
                <button type="button" className="btn-primary" onClick={() => actions.openRecord()}>
                  <Plus size={15} /> Record payment
                </button>
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[1fr_1.2fr_0.7fr_0.8fr_auto] gap-4 border-b border-line/70 px-5 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted lg:grid">
              <span>Tenant</span>
              <span>Unit</span>
              <span>Date</span>
              <span className="text-right">Amount</span>
              <span className="w-[92px]" />
            </div>
            <div className="divide-y divide-line/70">
              {rows.map((payment) => (
                <div
                  key={payment.id}
                  className="grid gap-2 px-5 py-3.5 transition hover:bg-[#FBFCFA] lg:grid-cols-[1fr_1.2fr_0.7fr_0.8fr_auto] lg:items-center lg:gap-4"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar name={payment.tenantName} size="sm" tone="navy" />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ink">{payment.tenantName}</p>
                      <p className="truncate text-[11px] text-muted lg:hidden">
                        {payment.propertyName} · {payment.unitLabel}
                      </p>
                    </div>
                  </div>
                  <p className="hidden truncate text-[12px] text-muted lg:block">
                    {payment.propertyName} · {payment.unitLabel}
                  </p>
                  <p className="text-[12px] text-muted">{dateLabel(payment.paidAt)}</p>
                  <div className="flex items-center justify-between gap-2 lg:justify-end">
                    <span
                      className={clsx(
                        "chip lg:hidden",
                        payment.method === "cash"
                          ? "bg-[#FDF3E3] text-[#A65F00]"
                          : payment.method === "card"
                            ? "bg-[#EAF2FB] text-[#1F5FA8]"
                            : "bg-[#E8F3ED] text-[#226B4F]",
                      )}
                    >
                      {payment.method === "cash" ? <Banknote size={12} /> : <CreditCard size={12} />}
                      {payment.method}
                    </span>
                    <p className="font-display text-[14px] font-semibold text-ink">{naira(payment.amountKobo)}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-soft w-full justify-center lg:w-auto"
                    onClick={() => actions.openReceipt(payment.id)}
                  >
                    <ReceiptIcon size={13} /> Receipt
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
        </>
      )}
    </div>
  );
}
