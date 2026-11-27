import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Copy, ExternalLink, Printer, Share2 } from "lucide-react";
import { api } from "../lib/api";
import type { Receipt } from "../lib/types";
import { dateTimeLabel, naira, phoneForWhatsApp } from "../lib/format";
import { Logo, Modal, Skeleton } from "./ui";

export function ReceiptModal({
  receiptId,
  onClose,
}: {
  receiptId: string | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["receipt", receiptId],
    queryFn: () => api<{ receipt: Receipt }>(`/payments/${receiptId}`),
    enabled: Boolean(receiptId),
  });

  const receipt = data?.receipt;
  const verifyUrl = receipt ? `${window.location.origin}/r/${receipt.reference}` : "";

  async function copyLink() {
    if (!verifyUrl) return;
    await navigator.clipboard.writeText(verifyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function shareWhatsApp() {
    if (!receipt) return;
    const text = `Haven receipt ${receipt.reference}\n${naira(receipt.amountKobo)} received for ${receipt.propertyName} · ${receipt.unitLabel}.\nVerify: ${verifyUrl}`;
    window.open(`https://wa.me/${phoneForWhatsApp(receipt.tenantPhone)}?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <Modal
      open={Boolean(receiptId)}
      onClose={onClose}
      title="Payment receipt"
      subtitle="Share it with the tenant or keep it on file."
      size="sm"
      printId="print-area"
      footer={
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost flex-1" onClick={() => window.print()}>
            <Printer size={16} /> Print
          </button>
          <button type="button" className="btn-ghost flex-1" onClick={copyLink}>
            <Copy size={16} /> {copied ? "Copied" : "Copy link"}
          </button>
          <button type="button" className="btn-primary flex-1" onClick={shareWhatsApp}>
            <Share2 size={16} /> WhatsApp
          </button>
        </div>
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : error ? (
        <p className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-danger">{(error as Error).message}</p>
      ) : receipt ? (
        <div className="overflow-hidden rounded-2xl border border-line">
          <div className="flex items-start justify-between gap-4 bg-navy px-5 py-5 text-white">
            <Logo tone="dark" />
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">Receipt</p>
              <p className="mt-0.5 font-display text-[15px] font-semibold">{receipt.reference}</p>
            </div>
          </div>

          <div className="space-y-5 bg-white px-5 py-5">
            <div className="flex items-center gap-2 rounded-xl bg-[#E8F3ED] px-3 py-2 text-[12px] font-semibold text-[#226B4F]">
              <CheckCircle2 size={15} /> Verified payment recorded on Haven
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Amount received</p>
              <p className="mt-1 font-display text-[32px] font-bold tracking-tight text-ink">
                {naira(receipt.amountKobo)}
              </p>
              <p className="mt-0.5 text-[12px] text-muted">
                {dateTimeLabel(receipt.paidAt)} · paid by {receipt.method}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 text-[13px]">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Tenant</dt>
                <dd className="mt-0.5 font-medium text-ink">{receipt.tenantName}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Property</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {receipt.propertyName} · {receipt.unitLabel}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Address</dt>
                <dd className="mt-0.5 text-ink">
                  {receipt.propertyAddress}, {receipt.propertyCity}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Rent period</dt>
                <dd className="mt-0.5 text-ink">{receipt.chargeLabel ?? "Rent"}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Paid into</dt>
                <dd className="mt-0.5 text-ink">
                  {receipt.virtualBank} · {receipt.virtualAccountNumber}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Reference</dt>
                <dd className="mt-0.5 font-medium text-ink">{receipt.reference}</dd>
              </div>
            </dl>

            <a
              href={verifyUrl}
              target="_blank"
              rel="noreferrer"
              className="no-print flex items-center justify-between rounded-xl bg-paper px-3.5 py-3 text-[12px] font-medium text-muted transition hover:text-brand"
            >
              <span className="truncate">{verifyUrl}</span>
              <ExternalLink size={14} className="shrink-0" />
            </a>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
