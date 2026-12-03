import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, FileText, Printer, Share2 } from "lucide-react";
import { api, queryString } from "../lib/api";
import type { ReportsData } from "../lib/types";
import { useAuth } from "../lib/session";
import { copyLabel, useCopyFeedback } from "../lib/clipboard";
import { dateLabel, monthInputValue, naira } from "../lib/format";
import { EmptyState, Modal, Skeleton } from "../components/ui";

type Statement = ReportsData["statements"][number];

export function ReportsPage() {
  const { user } = useAuth();
  const isAgent = user?.role === "agent";
  const [month, setMonth] = useState(monthInputValue());
  const [openId, setOpenId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["reports", isAgent ? "agent-season" : month],
    queryFn: () => api<ReportsData>(`/reports${isAgent ? "" : queryString({ month })}`),
  });

  const statements = data?.statements ?? [];
  const openStatement = useMemo(
    () => statements.find((statement) => (statement.statementId ?? statement.propertyId) === openId) ?? null,
    [statements, openId],
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            {isAgent ? "Agent statements" : "Owner statements"}
          </p>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Reports</h1>
          <p className="mt-1 text-[14px] text-muted">
            {isAgent ? "Commission earned on rent collected, February to date." : "Income, fees and net payouts, ready to share."}
          </p>
        </div>
        {isAgent ? (
          <span className="inline-flex h-10 items-center rounded-lg border border-line bg-card px-3 text-[13px] font-semibold text-ink">
            {data?.periodLabel ?? "February to date"}
          </span>
        ) : (
          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value || monthInputValue())}
            className="field h-10 w-[150px] text-[13px]"
            aria-label="Statement month"
          />
        )}
      </header>

      {error ? (
        <div className="card p-8 text-center">
          <p className="text-[14px] font-semibold text-ink">Could not load statements</p>
          <p className="mt-1 text-[13px] text-muted">{(error as Error).message}</p>
          <button type="button" className="btn-soft mt-4" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      ) : (
        <>
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="card flex items-center justify-between bg-navy p-5 text-white">
          <div>
            <p className="text-[12px] text-white/60">{isAgent ? "Rent collected" : "Collected"}</p>
            <p className="mt-1 font-display text-[26px] font-bold">{naira(data?.totals.collectedKobo ?? 0)}</p>
            <p className="mt-1 text-[11px] text-white/50">
              {isAgent ? data?.periodLabel ?? "February to date" : data?.monthLabel ?? "This month"}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <FileText size={18} />
          </span>
        </div>
        <div className="card p-5">
          <p className="text-[12px] text-muted">{isAgent ? "Commission earned" : "Agent fees"}</p>
          <p className="mt-1 font-display text-[26px] font-bold text-ink">{naira(data?.totals.agentFeeKobo ?? 0)}</p>
          <p className="mt-1 text-[11px] text-muted">{Math.round((data?.agentFeeRate ?? 0.05) * 100)}% management fee</p>
        </div>
        <div className="card p-5">
          <p className="text-[12px] text-muted">{isAgent ? "Net to landlords" : "Net to owner"}</p>
          <p className="mt-1 font-display text-[26px] font-bold text-[#226B4F]">{naira(data?.totals.netToOwnerKobo ?? 0)}</p>
          <p className="mt-1 text-[11px] text-muted">
            {isAgent ? "Paid out to property owners" : "After fees and expenses"}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[17px] font-semibold text-ink">Statements</h2>
          <p className="text-[12px] text-muted">
            {isAgent
              ? `${data?.statementShown ?? statements.length} of ${data?.statementTotal ?? statements.length} statements · latest first`
              : `${statements.length} properties`}
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full" />
            ))}
          </div>
        ) : statements.length === 0 ? (
          <EmptyState
            title={isAgent ? "No statements yet" : "No properties yet"}
            description={
              isAgent
                ? "Record a rent payment and your agent statement will appear here."
                : "Add a property and record a payment to generate this month's statement."
            }
          />
        ) : (
          <div className="space-y-2.5">
            {statements.map((statement) => (
              <button
                key={statement.statementId ?? statement.propertyId}
                type="button"
                onClick={() => setOpenId(statement.statementId ?? statement.propertyId)}
                className="card flex w-full flex-col gap-3 p-4 text-left transition hover:border-brand/25 sm:flex-row sm:items-center"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                  <FileText size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[15px] font-semibold text-ink">{statement.propertyName}</p>
                  <p className="truncate text-[12px] text-muted">
                    {statement.propertyCity}, {statement.propertyState}
                    {isAgent && statement.monthLabel ? ` · ${statement.monthLabel}` : ""} · {statement.payments.length}{" "}
                    payment
                    {statement.payments.length === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-4 sm:w-[300px]">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Collected</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-ink">
                      {naira(statement.collectedKobo, { compact: true })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Fee</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-ink">
                      {naira(statement.agentFeeKobo, { compact: true })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Net</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-[#226B4F]">
                      {naira(statement.netToOwnerKobo, { compact: true })}
                    </p>
                  </div>
                </div>
                <ChevronRight size={17} className="hidden shrink-0 text-faint sm:block" />
              </button>
            ))}
          </div>
        )}
      </section>
        </>
      )}

      <StatementModal
        statement={openStatement}
        mode={isAgent ? "agent" : "owner"}
        monthLabel={isAgent ? openStatement?.monthLabel ?? data?.periodLabel ?? "" : data?.monthLabel ?? ""}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
}

function StatementModal({
  statement,
  mode,
  monthLabel,
  onClose,
}: {
  statement: Statement | null;
  mode: "owner" | "agent";
  monthLabel: string;
  onClose: () => void;
}) {
  const { status: copyStatus, copy } = useCopyFeedback();
  const isAgent = mode === "agent";

  async function share() {
    if (!statement) return;
    const summary = isAgent
      ? `${statement.propertyName} — ${monthLabel}\nRent collected ${naira(statement.collectedKobo)}\nCommission ${naira(
          statement.agentFeeKobo,
        )}\nNet to landlords ${naira(statement.netToOwnerKobo)}\n\nPrepared with Haven.`
      : `${statement.propertyName} — ${monthLabel}\nCollected ${naira(statement.collectedKobo)}\nAgent fee ${naira(
          statement.agentFeeKobo,
        )}\nNet to owner ${naira(statement.netToOwnerKobo)}\n\nPrepared with Haven.`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${statement.propertyName} statement`, text: summary });
        return;
      } catch {
        return;
      }
    }
    await copy(summary);
  }

  return (
    <Modal
      open={Boolean(statement)}
      onClose={onClose}
      title={statement ? `${statement.propertyName} statement` : "Statement"}
      subtitle={isAgent ? `Agent statement · ${monthLabel}` : monthLabel}
      size="md"
      printId="print-area"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={share}>
            <Share2 size={15} /> {copyLabel(copyStatus, "Share")}
          </button>
          <button type="button" className="btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print / save PDF
          </button>
        </div>
      }
    >
      {statement ? (
        <div className="space-y-5">
          <div className="rounded-2xl bg-navy px-5 py-5 text-white">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/60">
                  {isAgent ? "Agent statement" : "Owner statement"}
                </p>
                <h3 className="mt-1 font-display text-[22px] font-bold">{statement.propertyName}</h3>
                <p className="text-[12px] text-white/60">
                  {statement.propertyAddress}, {statement.propertyCity}, {statement.propertyState}
                </p>
              </div>
              <p className="text-[13px] font-semibold text-lime">{monthLabel}</p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(isAgent
              ? [
                  { label: "Rent collected", value: naira(statement.collectedKobo) },
                  { label: "Expenses", value: naira(statement.expensesKobo) },
                  { label: "Commission", value: naira(statement.agentFeeKobo) },
                  { label: "Net to landlords", value: naira(statement.netToOwnerKobo), accent: true },
                ]
              : [
                  { label: "Rent collected", value: naira(statement.collectedKobo) },
                  { label: "Expenses", value: naira(statement.expensesKobo) },
                  { label: "Agent fee", value: naira(statement.agentFeeKobo) },
                  { label: "Net to owner", value: naira(statement.netToOwnerKobo), accent: true },
                ]
            ).map((item) => (
              <div key={item.label} className="rounded-xl bg-paper px-3.5 py-3">
                <dt className="text-[10px] uppercase tracking-[0.1em] text-muted">{item.label}</dt>
                <dd className={`mt-1 text-[15px] font-semibold ${item.accent ? "text-[#226B4F]" : "text-ink"}`}>
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          <div>
            <p className="label">Payments in {monthLabel}</p>
            {statement.payments.length === 0 ? (
              <p className="rounded-xl bg-paper px-4 py-4 text-[13px] text-muted">
                No payments were recorded for this property in {monthLabel}.
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-line">
                <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-line bg-[#FBFCFA] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  <span>Tenant / unit</span>
                  <span>Amount</span>
                </div>
                {statement.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="grid grid-cols-[1fr_auto] gap-3 border-b border-line/70 px-3.5 py-2.5 last:border-b-0"
                  >
                    <div>
                      <p className="text-[13px] font-medium text-ink">
                        {payment.tenantName} · {payment.unitLabel}
                      </p>
                      <p className="text-[11px] text-muted">
                        {dateLabel(payment.paidAt)} · {payment.method} · {payment.reference}
                      </p>
                    </div>
                    <p className="self-center text-[13px] font-semibold text-ink">{naira(payment.amountKobo)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
