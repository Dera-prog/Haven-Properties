import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { api } from "../lib/api";
import type { DashboardData, BoardEntry } from "../lib/types";
import { amountInput, naira, todayInput } from "../lib/format";
import { Modal, Spinner } from "./ui";

export function RecordPaymentModal({
  open,
  onClose,
  initialLeaseId,
  onPaid,
}: {
  open: boolean;
  onClose: () => void;
  initialLeaseId?: string;
  onPaid: (paymentId: string) => void;
}) {
  const { data } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<DashboardData>("/dashboard"),
    enabled: open,
  });

  const entries = useMemo(() => {
    if (!data) return [] as BoardEntry[];
    const all = [...data.board.overdue, ...data.board.dueSoon, ...data.board.paid];
    return all.sort((a, b) => a.tenantName.localeCompare(b.tenantName));
  }, [data]);

  const [leaseId, setLeaseId] = useState(initialLeaseId ?? "");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("transfer");
  const [paidDate, setPaidDate] = useState(todayInput());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = entries.find((e) => e.leaseId === leaseId) ?? entries.find((e) => e.leaseId === initialLeaseId);

  function pick(id: string) {
    setLeaseId(id);
    const entry = entries.find((e) => e.leaseId === id);
    if (entry) setAmount(amountInput(entry.balanceKobo > 0 ? entry.balanceKobo : entry.amountKobo));
  }

  useEffect(() => {
    if (open && initialLeaseId && entries.length > 0 && !leaseId) {
      pick(initialLeaseId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialLeaseId, entries.length]);

  async function submit() {
    if (!leaseId || !amount) {
      setError("Choose a tenant and enter the amount received.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await api<{ payments: { id: string }[] }>("/payments", {
        method: "POST",
        body: JSON.stringify({
          leaseId,
          amountKobo: Math.round(Number(amount.replace(/[^0-9.]/g, "")) * 100),
          method,
          paidAt: new Date(`${paidDate}T12:00:00Z`).toISOString(),
          note: note || undefined,
        }),
      });
      onPaid(result.payments[0]?.id ?? "");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const empty = Boolean(data) && entries.length === 0;

  if (empty) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="Record a payment"
        subtitle="Log cash or a bank transfer and issue a receipt instantly."
        footer={
          <div className="flex justify-end">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Close
            </button>
          </div>
        }
      >
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-paper/60 px-6 py-10 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand">
            <Plus size={20} />
          </span>
          <h3 className="mt-3 text-[15px] font-semibold text-ink">No tenants to record for yet</h3>
          <p className="mt-1 max-w-sm text-[13px] leading-6 text-muted">
            Add a property and a tenant first. Payments and receipts appear here as soon as a lease is active.
          </p>
          <Link to="/app/properties?new=1" onClick={onClose} className="btn-primary mt-4">
            <Plus size={16} /> Add a property
          </Link>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record a payment"
      subtitle="Log cash or a bank transfer and issue a receipt instantly."
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] text-muted">
            A receipt is generated automatically with a verification link.
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn-primary flex-1 sm:flex-none" onClick={submit} disabled={saving}>
              {saving ? <Spinner /> : null}
              Save and send receipt
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="payment-tenant">
            Tenant
          </label>
          <select id="payment-tenant" className="field" value={leaseId} onChange={(e) => pick(e.target.value)}>
            <option value="">Choose a tenant</option>
            {entries.map((entry) => (
              <option key={entry.leaseId} value={entry.leaseId}>
                {entry.tenantName} · {entry.propertyName} · {entry.unitLabel}
              </option>
            ))}
          </select>
        </div>

        {selected ? (
          <div className="flex items-center justify-between rounded-xl bg-paper px-4 py-3 text-[13px]">
            <div>
              <p className="font-semibold text-ink">
                {selected.tenantName} · {selected.unitLabel}
              </p>
              <p className="text-muted">
                {selected.status === "paid" ? "Fully paid this month" : `${naira(selected.balanceKobo)} outstanding`}
              </p>
            </div>
            <span className="font-display text-[15px] font-semibold text-ink">{naira(selected.rentKobo)}/mo</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="payment-amount">
              Amount received (₦)
            </label>
            <input
              id="payment-amount"
              className="field"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="150000"
            />
          </div>
          <div>
            <label className="label" htmlFor="payment-date">
              Date received
            </label>
            <input
              id="payment-date"
              type="date"
              className="field"
              value={paidDate}
              onChange={(e) => setPaidDate(e.target.value)}
            />
          </div>
        </div>

        <div>
          <span className="label">Method</span>
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: "transfer", label: "Transfer" },
              { value: "cash", label: "Cash" },
              { value: "card", label: "Card" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setMethod(option.value)}
                className={
                  method === option.value
                    ? "h-11 rounded-xl border border-brand bg-brand/5 text-[14px] font-semibold text-brand"
                    : "h-11 rounded-xl border border-line bg-white text-[14px] font-medium text-muted transition hover:border-brand/30"
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="payment-note">
            Note (optional)
          </label>
          <input
            id="payment-note"
            className="field"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. balance for November rent"
          />
        </div>

        {error ? <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p> : null}
      </div>
    </Modal>
  );
}
