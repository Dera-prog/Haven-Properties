import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Banknote, Check, ChevronRight, CircleDashed, Clock, Printer, RotateCcw, Share2, Wallet } from "lucide-react";
import { clsx } from "clsx";
import { api, queryString } from "../lib/api";
import type { LandlordSettlement, SettlementsData } from "../lib/types";
import { useAuth } from "../lib/session";
import { copyLabel, useCopyFeedback } from "../lib/clipboard";
import { dateLabel, monthInputValue, naira } from "../lib/format";
import { Avatar, EmptyState, Modal, Skeleton } from "../components/ui";

const avatarTones = ["navy", "forest", "amber", "rose"];

function statusOf(landlord: LandlordSettlement): { tone: "paid" | "partial" | "pending" | "carryover"; label: string } {
  if (landlord.payout && landlord.balanceKobo === 0) return { tone: "paid", label: "Paid" };
  if (landlord.payout && landlord.balanceKobo > 0) return { tone: "partial", label: "Part paid" };
  if (landlord.netKobo > 0) return { tone: "pending", label: "Pending" };
  return { tone: "carryover", label: "Owed earlier" };
}

const statusStyles: Record<"paid" | "partial" | "pending" | "carryover", { className: string; icon: ReactNode }> = {
  paid: { className: "bg-[#E8F3ED] text-[#226B4F]", icon: <Check size={13} strokeWidth={2.6} /> },
  partial: { className: "bg-[#EAF2FB] text-[#1F5FA8]", icon: <CircleDashed size={13} strokeWidth={2.4} /> },
  pending: { className: "bg-[#FDF3E3] text-[#A65F00]", icon: <Clock size={13} strokeWidth={2.4} /> },
  carryover: { className: "bg-[#FEECEA] text-[#B42318]", icon: <AlertTriangle size={13} strokeWidth={2.4} /> },
};

function SettlementStatus({ landlord }: { landlord: LandlordSettlement }) {
  const status = statusOf(landlord);
  const style = statusStyles[status.tone];
  return (
    <span className={clsx("chip", style.className)}>
      {style.icon}
      {status.label}
    </span>
  );
}

export function SettlementsPage() {
  const { user } = useAuth();
  const canManage = user?.role === "owner";
  const [month, setMonth] = useState(monthInputValue());
  const [openKey, setOpenKey] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["settlements", month],
    queryFn: () => api<SettlementsData>(`/settlements${queryString({ month })}`),
  });

  const landlords = data?.landlords ?? [];
  const selected = useMemo(() => landlords.find((landlord) => landlord.key === openKey) ?? null, [landlords, openKey]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Payouts</p>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Settlements</h1>
          <p className="mt-1 text-[14px] text-muted">
            Rent collected for each landlord, less our {Math.round((data?.agentFeeRate ?? 0.05) * 100)}% fee — and what
            has been paid out.
          </p>
        </div>
        <input
          type="month"
          value={month}
          onChange={(event) => setMonth(event.target.value || monthInputValue())}
          className="field h-10 w-[150px] text-[13px]"
          aria-label="Settlement month"
        />
      </header>

      {error ? (
        <div className="card p-8 text-center">
          <p className="text-[14px] font-semibold text-ink">Could not load settlements</p>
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
                <p className="mt-1 font-display text-[24px] font-bold">{naira(data?.totals.collectedKobo ?? 0)}</p>
                <p className="mt-1 text-[11px] text-white/50">{data?.monthLabel ?? "This month"}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                <Wallet size={18} />
              </span>
            </div>
            <div className="card p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Management fee</p>
              <p className="mt-1 font-display text-[19px] font-bold text-ink">{naira(data?.totals.feeKobo ?? 0)}</p>
            </div>
            <div className="card p-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Paid out</p>
              <p className="mt-1 font-display text-[19px] font-bold text-[#226B4F]">{naira(data?.totals.paidKobo ?? 0)}</p>
            </div>
            <div className="card col-span-2 p-4 lg:col-span-1">
              <p className="text-[11px] uppercase tracking-[0.1em] text-muted">Still to pay</p>
              <p className="mt-1 font-display text-[19px] font-bold text-[#A65F00]">{naira(data?.totals.pendingKobo ?? 0)}</p>
              {(data?.totals.carryoverKobo ?? 0) > 0 ? (
                <p className="mt-1 text-[11px] text-[#B42318]">
                  + {naira(data?.totals.carryoverKobo ?? 0)} from earlier months
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-muted">Net rent payable</p>
              )}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[17px] font-semibold text-ink">Landlords</h2>
              <p className="text-[12px] text-muted">
                {landlords.length} landlord{landlords.length === 1 ? "" : "s"}
              </p>
            </div>

            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-24 w-full" />
                ))}
              </div>
            ) : landlords.length === 0 ? (
              <EmptyState
                title="Nothing to settle yet"
                description={`No rent was collected in ${data?.monthLabel ?? "this month"}, and no earlier balance is outstanding.`}
              />
            ) : (
              <div className="space-y-2.5">
                {landlords.map((landlord, index) => (
                  <button
                    key={landlord.key}
                    type="button"
                    onClick={() => setOpenKey(landlord.key)}
                    className="card flex w-full flex-col gap-3 p-4 text-left transition hover:border-brand/25 sm:flex-row sm:items-center"
                  >
                    <Avatar name={landlord.name} tone={avatarTones[index % avatarTones.length]} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-display text-[15px] font-semibold text-ink">{landlord.name}</p>
                        <SettlementStatus landlord={landlord} />
                      </div>
                      <p className="truncate text-[12px] text-muted">
                        {landlord.phone ?? "No phone on file"} ·{" "}
                        {landlord.properties.length === 0
                          ? "no rent this month"
                          : `${landlord.properties.length} propert${landlord.properties.length === 1 ? "y" : "ies"}`}
                        {landlord.carryoverKobo > 0
                          ? ` · ${naira(landlord.carryoverKobo)} still owed from earlier`
                          : ""}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 sm:w-[300px]">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Collected</p>
                        <p className="mt-0.5 text-[13px] font-semibold text-ink">
                          {naira(landlord.collectedKobo, { compact: true })}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Fee</p>
                        <p className="mt-0.5 text-[13px] font-semibold text-ink">
                          {naira(landlord.feeKobo, { compact: true })}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Net</p>
                        <p className="mt-0.5 text-[13px] font-semibold text-[#226B4F]">
                          {naira(landlord.netKobo, { compact: true })}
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

      <SettlementModal
        landlord={selected}
        month={month}
        monthLabel={data?.monthLabel ?? ""}
        feeRate={data?.agentFeeRate ?? 0.05}
        canManage={Boolean(canManage)}
        onClose={() => setOpenKey(null)}
      />
    </div>
  );
}

function SettlementModal({
  landlord,
  month,
  monthLabel,
  feeRate,
  canManage,
  onClose,
}: {
  landlord: LandlordSettlement | null;
  month: string;
  monthLabel: string;
  feeRate: number;
  canManage: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { status: copyStatus, copy } = useCopyFeedback();
  const [method, setMethod] = useState("transfer");
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const recordPayout = useMutation({
    mutationFn: (input: LandlordSettlement) =>
      api(`/settlements/payouts`, {
        method: "POST",
        body: JSON.stringify({
          month,
          landlordKey: input.key,
          amountKobo: input.netKobo,
          method,
        }),
      }),
    onSuccess: () => {
      setActionError(null);
      setConfirmUndo(false);
      void queryClient.invalidateQueries({ queryKey: ["settlements"] });
    },
    onError: (error) => setActionError((error as Error).message),
  });

  const undoPayout = useMutation({
    mutationFn: (payoutId: string) => api(`/settlements/payouts/${payoutId}`, { method: "DELETE" }),
    onSuccess: () => {
      setActionError(null);
      setConfirmUndo(false);
      void queryClient.invalidateQueries({ queryKey: ["settlements"] });
    },
    onError: (error) => setActionError((error as Error).message),
  });

  async function share() {
    if (!landlord) return;
    const status =
      landlord.payout && landlord.balanceKobo === 0
        ? `Paid on ${dateLabel(landlord.payout.paidAt)}`
        : landlord.payout
          ? `Part paid — ${naira(landlord.balanceKobo)} still due`
          : "Pending";
    const carryover = landlord.carryoverKobo > 0 ? `\nOwed from earlier months ${naira(landlord.carryoverKobo)}` : "";
    const summary = `${landlord.name} — ${monthLabel}\nRent collected ${naira(landlord.collectedKobo)}\nHaven management fee (${Math.round(
      feeRate * 100,
    )}%) ${naira(landlord.feeKobo)}\nNet payable ${naira(landlord.netKobo)}\n${status}${carryover}\n\nPrepared with Haven.`;
    await copy(summary);
  }

  return (
    <Modal
      open={Boolean(landlord)}
      onClose={onClose}
      title={landlord ? `${landlord.name} settlement` : "Settlement"}
      subtitle={monthLabel}
      printId="print-area"
      footer={
        landlord ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={share}>
              <Share2 size={15} /> {copyLabel(copyStatus, "Share")}
            </button>
            <button type="button" className="btn-ghost" onClick={() => window.print()}>
              <Printer size={15} /> Print
            </button>
            {canManage && landlord.balanceKobo > 0 ? (
              <>
                <select
                  value={method}
                  onChange={(event) => setMethod(event.target.value)}
                  className="field h-10 w-[118px] text-[13px] capitalize"
                  aria-label="Payout method"
                >
                  <option value="transfer">Transfer</option>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                </select>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={recordPayout.isPending}
                  onClick={() => {
                    setActionError(null);
                    recordPayout.mutate(landlord);
                  }}
                >
                  <Banknote size={15} />
                  {recordPayout.isPending
                    ? "Recording…"
                    : landlord.payout
                      ? `Record balance ${naira(landlord.balanceKobo, { compact: true })}`
                      : `Mark ${naira(landlord.netKobo, { compact: true })} paid`}
                </button>
              </>
            ) : null}
            {canManage && landlord.payout ? (
              confirmUndo ? (
                <>
                  <button type="button" className="btn-ghost" onClick={() => setConfirmUndo(false)}>
                    Keep payout
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={undoPayout.isPending}
                    onClick={() => {
                      setActionError(null);
                      undoPayout.mutate(landlord.payout!.id);
                    }}
                  >
                    <RotateCcw size={15} /> {undoPayout.isPending ? "Undoing…" : "Yes, undo payout"}
                  </button>
                </>
              ) : (
                <button type="button" className="btn-ghost" onClick={() => setConfirmUndo(true)}>
                  <RotateCcw size={15} /> Undo payout
                </button>
              )
            ) : null}
          </div>
        ) : null
      }
    >
      {landlord ? (
        <div className="space-y-5">
          {actionError ? (
            <p className="rounded-xl bg-[#FEECEA] px-4 py-3 text-[13px] text-[#B42318]">{actionError}</p>
          ) : null}

          <div className="rounded-2xl bg-navy px-5 py-5 text-white">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/60">Landlord settlement</p>
                <h3 className="mt-1 font-display text-[22px] font-bold">{landlord.name}</h3>
                <p className="text-[12px] text-white/60">{landlord.phone ?? "No phone on file"}</p>
              </div>
              <p className="text-[13px] font-semibold text-lime">{monthLabel}</p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Rent collected", value: naira(landlord.collectedKobo) },
              { label: `Management fee (${Math.round(feeRate * 100)}%)`, value: naira(landlord.feeKobo) },
              { label: "Net payable", value: naira(landlord.netKobo), accent: true },
              {
                label: "Still owed",
                value: naira(landlord.balanceKobo + landlord.carryoverKobo),
                warn: landlord.balanceKobo + landlord.carryoverKobo > 0,
              },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-paper px-3.5 py-3">
                <dt className="text-[10px] uppercase tracking-[0.1em] text-muted">{item.label}</dt>
                <dd
                  className={clsx(
                    "mt-1 text-[15px] font-semibold",
                    item.accent ? "text-[#226B4F]" : item.warn ? "text-[#A65F00]" : "text-ink",
                  )}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          {landlord.carryoverKobo > 0 ? (
            <p className="rounded-xl bg-[#FDF3E3] px-4 py-3 text-[12px] text-[#A65F00]">
              {naira(landlord.carryoverKobo)} from earlier months is still unpaid to this landlord.
            </p>
          ) : null}

          <div>
            <p className="label">Properties in {monthLabel}</p>
            {landlord.properties.length === 0 ? (
              <p className="rounded-xl bg-paper px-4 py-4 text-[13px] text-muted">
                No rent was collected from this landlord in {monthLabel}. The balance above is from earlier months.
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-line">
                <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-line bg-[#FBFCFA] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  <span>Property</span>
                  <span>Collected</span>
                </div>
                {landlord.properties.map((property) => (
                  <div
                    key={property.id}
                    className="grid grid-cols-[1fr_auto] gap-3 border-b border-line/70 px-3.5 py-2.5 last:border-b-0"
                  >
                    <div>
                      <p className="text-[13px] font-medium text-ink">{property.name}</p>
                      <p className="text-[11px] text-muted">{property.city}</p>
                    </div>
                    <p className="self-center text-[13px] font-semibold text-ink">{naira(property.collectedKobo)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-line px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Payout record</p>
            {landlord.payout ? (
              <div className="mt-1.5 space-y-1 text-[13px] text-ink">
                <p>
                  <span className="font-semibold">{naira(landlord.payout.amountKobo)}</span> paid by{" "}
                  <span className="capitalize">{landlord.payout.method}</span> on {dateLabel(landlord.payout.paidAt)}
                  {landlord.payout.reference ? ` · ${landlord.payout.reference}` : ""}
                </p>
                {landlord.balanceKobo > 0 ? (
                  <p className="text-[12px] text-[#A65F00]">
                    {naira(landlord.balanceKobo)} arrived after the payout was recorded. Record the balance to settle it.
                  </p>
                ) : (
                  <p className="text-[12px] text-[#226B4F]">This landlord is settled for {monthLabel}.</p>
                )}
              </div>
            ) : (
              <p className="mt-1.5 text-[13px] text-muted">
                No payout recorded yet. Marking it paid logs the settlement here — move the money separately.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
