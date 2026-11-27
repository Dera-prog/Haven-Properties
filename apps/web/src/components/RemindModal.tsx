import { useMemo, useState } from "react";
import { Copy, MessageCircle, Send } from "lucide-react";
import { api } from "../lib/api";
import type { BoardEntry } from "../lib/types";
import { dateLabel, naira, phoneForWhatsApp } from "../lib/format";
import { Modal, Spinner } from "./ui";

export function RemindModal({ entry, onClose }: { entry: BoardEntry | null; onClose: () => void }) {
  const [logged, setLogged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const message = useMemo(() => {
    if (!entry) return "";
    const firstName = entry.tenantName.split(" ")[0];
    return `Hello ${firstName}, this is a friendly reminder from Haven. Rent for ${entry.unitLabel}, ${entry.propertyName} (${naira(entry.amountKobo)}) was due on ${dateLabel(entry.dueDate)}. Please send payment to ${entry.virtualBank} ${entry.virtualAccountNumber}. Thank you.`;
  }, [entry]);

  async function logReminder() {
    if (!entry) return;
    setBusy(true);
    try {
      await api("/reminders", { method: "POST", body: JSON.stringify({ leaseId: entry.leaseId }) });
      setLogged(true);
    } catch {
      setLogged(false);
    } finally {
      setBusy(false);
    }
  }

  async function copyMessage() {
    await navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function openWhatsApp() {
    if (!entry) return;
    void logReminder();
    window.open(
      `https://wa.me/${phoneForWhatsApp(entry.tenantPhone)}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  }

  return (
    <Modal
      open={Boolean(entry)}
      onClose={onClose}
      title="Send a rent reminder"
      subtitle={entry ? `${entry.tenantName} · ${entry.propertyName} · ${entry.unitLabel}` : undefined}
      size="sm"
      footer={
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" className="btn-ghost flex-1" onClick={copyMessage}>
            <Copy size={16} /> {copied ? "Copied" : "Copy message"}
          </button>
          <button type="button" className="btn-primary flex-1" onClick={openWhatsApp} disabled={busy}>
            {busy ? <Spinner /> : <MessageCircle size={16} />} Open WhatsApp
          </button>
        </div>
      }
    >
      {entry ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-paper px-4 py-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-muted">Outstanding</p>
              <p className="font-display text-[20px] font-semibold text-ink">{naira(entry.balanceKobo)}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-[0.12em] text-muted">
                {entry.daysLate > 0 ? "Days late" : "Due in"}
              </p>
              <p className="font-display text-[20px] font-semibold text-ink">
                {entry.daysLate > 0 ? entry.daysLate : entry.dueInDays}
              </p>
            </div>
          </div>

          <div>
            <p className="label">Message preview</p>
            <textarea
              readOnly
              value={message}
              rows={5}
              className="w-full resize-none rounded-xl border border-line bg-[#FBFCFA] px-3.5 py-3 text-[13px] leading-6 text-ink outline-none"
            />
          </div>

          <p className="flex items-start gap-2 text-[12px] leading-5 text-muted">
            <Send size={14} className="mt-0.5 shrink-0" />
            WhatsApp opens with this message ready. Haven logs the reminder so the activity feed stays accurate.
            {logged ? " Logged." : ""}
          </p>
        </div>
      ) : null}
    </Modal>
  );
}
