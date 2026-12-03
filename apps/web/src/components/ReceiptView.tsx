import { BadgeCheck, CheckCircle2, Copy, ExternalLink, Printer, Share2, ShieldCheck } from "lucide-react";
import type { Receipt } from "../lib/types";
import { copyLabel, useCopyFeedback } from "../lib/clipboard";
import { dateLabel, naira, phoneForWhatsApp } from "../lib/format";
import { Logo } from "./ui";

export function receiptVerifyUrl(receipt: Receipt | undefined) {
  return receipt ? `${window.location.origin}/r/${receipt.reference}` : "";
}

function Field({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className={mono ? "mt-0.5 break-all font-mono text-[12px] font-semibold text-ink" : "mt-0.5 text-[13px] font-medium text-ink"}>
        {value}
      </dd>
    </div>
  );
}

const methodLabels: Record<string, string> = {
  transfer: "Bank transfer",
  cash: "Cash",
  card: "Card",
};

export function ReceiptCard({ receipt, publicView = false }: { receipt: Receipt; publicView?: boolean }) {
  const verifyUrl = receiptVerifyUrl(receipt);
  const paidOn = `${dateLabel(receipt.paidAt)} · ${new Date(receipt.paidAt).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  })}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_0_rgba(16,45,80,0.05)]">
      <div className="relative overflow-hidden bg-navy px-5 py-5 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#B9DCFF]/15 blur-2xl"
        />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <Logo tone="dark" />
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
              Haven Properties
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">Payment receipt</p>
            <p className="mt-1 font-mono text-[12px] font-semibold tracking-[0.02em] text-white">{receipt.reference}</p>
          </div>
        </div>

        <div className="relative mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50">Amount paid</p>
            <p className="mt-1 font-display text-[34px] font-bold leading-none tracking-[-0.02em]">
              {naira(receipt.amountKobo)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#0B2A4A]">
            <CheckCircle2 size={13} /> Paid
          </span>
        </div>
      </div>

      <div className="space-y-5 px-5 py-5">
        <div className="flex items-center gap-2 rounded-xl bg-[#E8F3ED] px-3 py-2 text-[12px] font-semibold text-[#226B4F]">
          <BadgeCheck size={15} /> Payment recorded on Haven · verified receipt
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
          <Field label="Tenant" value={receipt.tenantName} />
          <Field label="Payment status" value="Paid" />
          <Field label="Payment date" value={paidOn} />
          <Field label="Method" value={methodLabels[receipt.method] ?? receipt.method} />
          <Field label="Property" value={receipt.propertyName} />
          <Field label="Unit" value={receipt.unitLabel} />
          <Field label="Rent period" value={receipt.chargeLabel ?? "Rent"} />
          <Field label="Paid into" value={`${receipt.virtualBank} · ${receipt.virtualAccountNumber}`} />
          <div className="col-span-2">
            <Field label="Property address" value={`${receipt.propertyAddress}, ${receipt.propertyCity}, ${receipt.propertyState}`} />
          </div>
          <div className="col-span-2">
            <Field label="Receipt reference" value={receipt.reference} mono />
          </div>
        </dl>

        <div className="rounded-xl border border-line bg-paper px-4 py-3.5">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-brand">
            <ShieldCheck size={15} /> Authenticity check
          </div>
          <p className="mt-1.5 text-[12px] leading-5 text-muted">
            {publicView
              ? "You are viewing the official verification record for this reference. The details above are read directly from Haven's payment record."
              : "Every Haven receipt is tied to one recorded payment. Open the link below to confirm this reference is genuine."}
          </p>
          {publicView ? (
            <p className="mt-2 break-all font-mono text-[11px] font-semibold text-ink">
              Verified · {receipt.reference}
            </p>
          ) : (
            <a
              href={verifyUrl}
              target="_blank"
              rel="noreferrer"
              className="no-print mt-2 flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 text-[11px] font-medium text-muted transition hover:text-brand"
            >
              <span className="truncate">{verifyUrl}</span>
              <ExternalLink size={13} className="shrink-0" />
            </a>
          )}
        </div>

        <p className="border-t border-dashed border-line pt-3 text-center text-[10px] leading-4 text-faint">
          Haven Properties · This receipt is valid without a signature. Keep the reference for your records.
        </p>
      </div>
    </div>
  );
}

export function ReceiptActions({ receipt }: { receipt: Receipt }) {
  const { status, copy } = useCopyFeedback();
  const verifyUrl = receiptVerifyUrl(receipt);

  async function copyLink() {
    await copy(verifyUrl);
  }

  function shareWhatsApp() {
    const text = `Haven receipt ${receipt.reference}\n${naira(receipt.amountKobo)} received for ${receipt.propertyName} · ${receipt.unitLabel}.\nVerify: ${verifyUrl}`;
    window.open(`https://wa.me/${phoneForWhatsApp(receipt.tenantPhone)}?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <div className="no-print flex flex-wrap gap-2">
      <button type="button" className="btn-ghost flex-1 whitespace-nowrap" onClick={() => window.print()}>
        <Printer size={16} /> Print
      </button>
      <button type="button" className="btn-ghost flex-1 whitespace-nowrap" onClick={copyLink}>
        <Copy size={16} /> {copyLabel(status, "Copy")}
      </button>
      <button type="button" className="btn-primary flex-1 whitespace-nowrap" onClick={shareWhatsApp}>
        <Share2 size={16} /> WhatsApp
      </button>
    </div>
  );
}
