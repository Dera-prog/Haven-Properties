import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Check, CheckCheck, Clock, Copy, MessageCircle, Send } from "lucide-react";
import { api } from "../lib/api";
import type { BoardEntry, ReminderResult, ReminderStatus } from "../lib/types";
import { copyLabel, useCopyFeedback } from "../lib/clipboard";
import { dateLabel, naira } from "../lib/format";
import { Modal, Spinner } from "./ui";

const STATUS_META: Record<string, { className: string; label: string; icon: ReactNode }> = {
  queued: {
    className: "bg-[#EAF2FB] text-[#1F5FA8]",
    label: "Sending",
    icon: <Clock size={13} strokeWidth={2.4} />,
  },
  sent: {
    className: "bg-[#EAF2FB] text-[#1F5FA8]",
    label: "Sent",
    icon: <Check size={13} strokeWidth={2.6} />,
  },
  delivered: {
    className: "bg-[#E8F3ED] text-[#226B4F]",
    label: "Delivered",
    icon: <CheckCheck size={13} strokeWidth={2.4} />,
  },
  read: {
    className: "bg-[#E8F3ED] text-[#226B4F]",
    label: "Read",
    icon: <CheckCheck size={13} strokeWidth={2.4} />,
  },
  failed: {
    className: "bg-[#FEECEA] text-[#B42318]",
    label: "Not delivered",
    icon: <AlertTriangle size={13} strokeWidth={2.4} />,
  },
  manual: {
    className: "bg-[#FDF3E3] text-[#A65F00]",
    label: "Ready to send",
    icon: <MessageCircle size={13} strokeWidth={2.4} />,
  },
};

function StatusChip({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? STATUS_META.queued;
  return (
    <span className={`chip ${meta.className}`}>
      {meta.icon}
      {meta.label}
    </span>
  );
}

export function RemindModal({ entry, onClose }: { entry: BoardEntry | null; onClose: () => void }) {
  const [result, setResult] = useState<ReminderResult | null>(null);
  const [busy, setBusy] = useState(false);
  const { status: copyStatus, copy } = useCopyFeedback(1600);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setResult(null);
    setBusy(false);
    setError(null);
  }, [entry?.leaseId]);

  const message = useMemo(() => {
    if (!entry) return "";
    const firstName = entry.tenantName.split(" ")[0];
    return `Hello ${firstName}, this is a friendly reminder from Haven. Rent for ${entry.unitLabel}, ${entry.propertyName} (${naira(entry.amountKobo)}) was due on ${dateLabel(entry.dueDate)}. Please send payment to ${entry.virtualBank} ${entry.virtualAccountNumber}. Thank you.`;
  }, [entry]);

  const { data: live } = useQuery({
    queryKey: ["reminder", result?.reminderId],
    queryFn: () => api<ReminderStatus>(`/reminders/${result!.reminderId}`),
    enabled: result?.mode === "auto" && result.status !== "failed",
    refetchInterval: (query) => {
      const current = query.state.data?.status;
      return current === "delivered" || current === "read" || current === "failed" ? false : 5000;
    },
  });

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => api<{ integrations: { whatsapp: boolean } }>("/settings"),
    enabled: Boolean(entry),
  });
  const whatsappConnected = Boolean(settings?.integrations.whatsapp);

  const status = live?.status ?? result?.status ?? null;
  const failureText = live?.error ?? result?.error ?? null;

  async function sendReminder() {
    if (!entry) return;
    setBusy(true);
    setError(null);
    try {
      const response = await api<ReminderResult>("/reminders", {
        method: "POST",
        body: JSON.stringify({ leaseId: entry.leaseId }),
      });
      setResult(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copyMessage() {
    await copy(result?.body ?? message);
  }

  const canOpenWhatsApp = Boolean(result && (result.mode === "manual" || result.status === "failed"));

  return (
    <Modal
      open={Boolean(entry)}
      onClose={onClose}
      title="Send a rent reminder"
      subtitle={entry ? `${entry.tenantName} · ${entry.propertyName} · ${entry.unitLabel}` : undefined}
      size="sm"
      footer={
        canOpenWhatsApp ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" className="btn-ghost flex-1" onClick={copyMessage}>
              <Copy size={16} /> {copyLabel(copyStatus, "Copy message")}
            </button>
            <a href={result!.waLink} target="_blank" rel="noreferrer" className="btn-primary flex-1">
              <MessageCircle size={16} /> Open WhatsApp
            </a>
          </div>
        ) : result ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" className="btn-ghost flex-1" onClick={copyMessage}>
              <Copy size={16} /> {copyLabel(copyStatus, "Copy message")}
            </button>
            <button type="button" className="btn-primary flex-1" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" className="btn-ghost flex-1" onClick={copyMessage}>
              <Copy size={16} /> {copyLabel(copyStatus, "Copy message")}
            </button>
            <button type="button" className="btn-primary flex-1" onClick={sendReminder} disabled={busy}>
              {busy ? <Spinner /> : <Send size={16} />} Send reminder
            </button>
          </div>
        )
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

          {status ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Status</span>
              <StatusChip status={status} />
            </div>
          ) : null}

          <div>
            <p className="label">Message preview</p>
            <textarea
              readOnly
              value={result?.body ?? message}
              rows={5}
              className="w-full resize-none rounded-xl border border-line bg-[#FBFCFA] px-3.5 py-3 text-[13px] leading-6 text-ink outline-none"
            />
          </div>

          {error ? (
            <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>
          ) : failureText ? (
            <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">
              WhatsApp could not deliver it automatically. Open WhatsApp below to send it yourself.
            </p>
          ) : null}

          <p className="flex items-start gap-2 text-[12px] leading-5 text-muted">
            <Send size={14} className="mt-0.5 shrink-0" />
            {!result
              ? whatsappConnected
                ? "Haven sends this from its own WhatsApp number and tracks delivery as it happens."
                : "Automatic sending is not connected yet. You'll get the message ready to send in WhatsApp, and Haven still logs the reminder."
              : result.mode === "manual"
                ? "Automatic sending is not connected yet, so WhatsApp opens with the message ready. Haven still logs the reminder."
                : result.status === "failed"
                  ? "The reminder is logged as not delivered, so your records stay accurate."
                  : "Sent from Haven's WhatsApp number. Delivery updates appear here automatically."}
          </p>
        </div>
      ) : null}
    </Modal>
  );
}
