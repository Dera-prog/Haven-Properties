import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  Landmark,
  Megaphone,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Wallet,
  Wrench,
} from "lucide-react";
import { clsx } from "clsx";
import { ApiError, api } from "../lib/api";
import type { TenantLease } from "../lib/types";
import { dateLabel, naira, todayInput } from "../lib/format";
import { EmptyState, Modal, Skeleton, Spinner, StatusBadge, UrgencyBadge } from "../components/ui";
import { PortalShell } from "../components/PortalShell";
import { ReceiptModal } from "../components/ReceiptModal";

type Tab = "rent" | "receipts" | "repairs" | "updates";

type MyRepairs = {
  repairs: {
    id: string;
    title: string;
    category: string;
    description: string;
    urgency: string;
    status: string;
    createdAt: string;
    unitLabel: string | null;
    propertyName: string | null;
    assigneeName: string | null;
  }[];
};

type Announcements = {
  announcements: { id: string; title: string; body: string; createdAt: string }[];
};

const tabs: { key: Tab; label: string; icon: typeof Wallet }[] = [
  { key: "rent", label: "Rent", icon: Wallet },
  { key: "receipts", label: "Receipts", icon: ReceiptText },
  { key: "repairs", label: "Repairs", icon: Wrench },
  { key: "updates", label: "Updates", icon: Megaphone },
];

export function TenantPortal() {
  const [tab, setTab] = useState<Tab>("rent");
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [repairOpen, setRepairOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [paidNotice, setPaidNotice] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["my-lease"],
    queryFn: () => api<TenantLease>("/me/lease"),
    retry: false,
  });

  const repairs = useQuery({
    queryKey: ["my-repairs"],
    queryFn: () => api<MyRepairs>("/me/repairs"),
    enabled: Boolean(data),
  });

  const announcements = useQuery({
    queryKey: ["my-announcements"],
    queryFn: () => api<Announcements>("/me/announcements"),
    enabled: Boolean(data),
  });

  const checkPayment = async (reference: string) => {
    setVerifying(true);
    setNotice(null);
    try {
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const result = await api<{ status: "paid" | "pending" | "failed" }>(
          `/checkout/verify?reference=${encodeURIComponent(reference)}`,
        );
        if (result.status === "paid") {
          setPaidNotice("Payment confirmed. Your receipt is ready for both you and your landlord.");
          await queryClient.invalidateQueries({ queryKey: ["my-lease"] });
          return;
        }
        if (result.status === "failed") {
          setNotice("We could not confirm this payment. If money left your account, contact your manager.");
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 4000));
      }
      setNotice("Still waiting for the transfer. It can take a few minutes — tap “I’ve sent the money” again shortly.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Could not check the payment");
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") ?? params.get("trxref");
    if (!reference) return;
    window.history.replaceState({}, "", window.location.pathname);
    void checkPayment(reference);
  }, []);

  const pay = useMutation({
    mutationFn: async (leaseId: string) =>
      api<{ enabled: boolean; reason?: string; authorizationUrl?: string }>("/checkout", {
        method: "POST",
        body: JSON.stringify({ leaseId }),
      }),
    onSuccess: (result) => {
      if (result.enabled && result.authorizationUrl) {
        window.location.href = result.authorizationUrl;
        return;
      }
      setNotice(result.reason ?? "Online payment is not available right now.");
    },
    onError: (err: Error) => setNotice(err.message),
  });

  const footer = (
    <div className="grid grid-cols-4">
      {tabs.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => setTab(item.key)}
          className={clsx(
            "flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-semibold transition",
            tab === item.key ? "text-brand" : "text-muted",
          )}
        >
          <item.icon size={20} strokeWidth={1.9} />
          {item.label}
        </button>
      ))}
    </div>
  );

  if (isLoading) {
    return (
      <PortalShell caption="Tenant portal" footer={footer}>
        <div className="space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </PortalShell>
    );
  }

  if (error || !data) {
    const noLease = error instanceof ApiError && error.status === 404;
    return (
      <PortalShell caption="Tenant portal">
        <EmptyState
          title={noLease ? "No lease linked yet" : "Could not load your portal"}
          description={
            noLease
              ? "Ask your landlord or agent to add you to a unit. Once they do, your rent, receipts and repairs appear here."
              : "Check your connection and refresh. If it persists, contact your property manager."
          }
        />
      </PortalShell>
    );
  }

  const charge = data.currentCharge;

  return (
    <PortalShell caption={`${data.property.name} · ${data.unit.label}`} footer={footer}>
      <div className="space-y-4">
        {tab === "rent" ? (
          <>
            {paidNotice ? (
              <div className="rounded-xl border border-[#BFE3D0] bg-[#E8F3ED] px-4 py-3 text-[13px] font-medium text-[#1C5B41]">
                {paidNotice}
              </div>
            ) : null}
            <section className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] to-[#102D50] p-5 text-white sm:p-6">
              <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
                    {charge?.label ?? "Rent"}
                  </p>
                  <p className="mt-2 font-display text-[34px] font-bold tracking-[-0.02em]">
                    {naira(charge?.balanceKobo ?? 0)}
                  </p>
                  <p className="mt-1 text-[12px] text-white/65">
                    {charge
                      ? charge.balanceKobo > 0
                        ? `Balance for ${charge.label} · ${charge.paidKobo > 0 ? `${naira(charge.paidKobo)} of ${naira(charge.amountKobo)} paid` : `Due ${dateLabel(charge.dueDate)}`}`
                        : `Settled for ${charge.label}`
                      : "No rent is due right now"}
                  </p>
                </div>
                {charge ? <StatusBadge status={charge.status} /> : null}
              </div>
              <button
                type="button"
                onClick={() => pay.mutate(data.lease.id)}
                disabled={pay.isPending || !charge || charge.balanceKobo <= 0}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white text-[14px] font-semibold text-navy transition hover:bg-lime disabled:opacity-50"
              >
                {pay.isPending ? <Spinner /> : <CreditCard size={16} />}
                {charge && charge.balanceKobo > 0 ? `Pay ${naira(charge.balanceKobo)}` : "Nothing due"}
              </button>
              {notice ? (
                <p className="mt-2.5 rounded-lg bg-white/10 px-3 py-2 text-[12px] leading-5 text-white/85">{notice}</p>
              ) : null}
            </section>

            {data.pendingPayment ? (
              <section className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[16px] font-semibold text-ink">Transfer in progress</h2>
                    <p className="text-[12px] text-muted">
                      Paystack is waiting for {naira(data.pendingPayment.amountKobo)}. Transfers usually land within a
                      few minutes.
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
                    <ShieldCheck size={17} />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void checkPayment(data.pendingPayment!.reference)}
                  disabled={verifying}
                  className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand/30 bg-brand/5 text-[14px] font-semibold text-brand transition hover:bg-brand/10 disabled:opacity-50"
                >
                  {verifying ? <Spinner /> : <ShieldCheck size={16} />}
                  {verifying ? "Checking with Paystack…" : "I’ve sent the money"}
                </button>
                <p className="mt-2 text-center text-[11px] text-muted">Reference {data.pendingPayment.reference}</p>
              </section>
            ) : null}

            <section className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-display text-[16px] font-semibold text-ink">Pay rent online</h2>
                  <p className="text-[12px] text-muted">
                    Bank transfer through Paystack. Haven records the payment the moment your money lands.
                  </p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                  <Landmark size={17} />
                </span>
              </div>
              <ol className="mt-4 space-y-2.5">
                {[
                  "Tap Pay and continue on Paystack’s secure page.",
                  "Copy the one-time account number — it stays valid for 15 minutes.",
                  "Send the exact amount from your bank, then tap “I’ve sent the money”.",
                ].map((step, index) => (
                  <li key={step} className="flex gap-2.5 text-[13px] leading-5 text-muted">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EAF2FB] text-[11px] font-semibold text-brand">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-[12px]">
                <span className="text-muted">
                  {naira(data.lease.rentKobo)} · {data.lease.frequency} · {data.lease.installments} installment
                  {data.lease.installments === 1 ? "" : "s"}
                </span>
                <span className="text-muted">
                  {dateLabel(data.lease.startDate)} — {dateLabel(data.lease.endDate)}
                </span>
              </div>
            </section>

            <section className="card overflow-hidden">
              <div className="px-5 pt-5">
                <h2 className="font-display text-[16px] font-semibold text-ink">Rent ledger</h2>
                <p className="text-[12px] text-muted">Every charge and payment on this lease.</p>
              </div>
              <div className="mt-3 divide-y divide-line/70">
                {data.ledger.map((row) => (
                  <div key={row.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <p className="text-[13px] font-medium text-ink">{row.label}</p>
                      <p className="text-[11px] text-muted">Due {dateLabel(row.dueDate)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-[13px] font-semibold text-ink">{naira(row.amountKobo)}</p>
                        <p className={clsx("text-[11px]", row.balanceKobo > 0 ? "text-danger" : "text-[#226B4F]")}>
                          {row.balanceKobo > 0 ? `${naira(row.balanceKobo)} left` : "Paid"}
                        </p>
                      </div>
                      <StatusBadge status={row.status} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : null}

        {tab === "receipts" ? (
          <section className="card overflow-hidden">
            <div className="px-5 pt-5">
              <h2 className="font-display text-[17px] font-semibold text-ink">Receipts</h2>
              <p className="text-[12px] text-muted">Proof of every payment, ready to share.</p>
            </div>
            {data.receipts.length === 0 ? (
              <div className="p-5">
                <EmptyState title="No receipts yet" description="When a payment is recorded, its receipt appears here." />
              </div>
            ) : (
              <div className="mt-3 divide-y divide-line/70">
                {data.receipts.map((receipt) => (
                  <button
                    key={receipt.id}
                    type="button"
                    onClick={() => setReceiptId(receipt.id)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition hover:bg-[#FBFCFA]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#226B4F]">
                        <ReceiptText size={16} />
                      </span>
                      <div>
                        <p className="text-[13px] font-semibold text-ink">{naira(receipt.amountKobo)}</p>
                        <p className="text-[11px] text-muted">
                          {dateLabel(receipt.paidAt)} · {receipt.method} · {receipt.reference}
                        </p>
                      </div>
                    </div>
                    <span className="text-[12px] font-semibold text-brand">View</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {tab === "repairs" ? (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-ink">Repairs</h2>
                <p className="text-[12px] text-muted">Report a problem and follow it to resolved.</p>
              </div>
              <button type="button" className="btn-primary" onClick={() => setRepairOpen(true)}>
                <Sparkles size={15} /> Report a problem
              </button>
            </div>
            {repairs.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (repairs.data?.repairs.length ?? 0) === 0 ? (
              <EmptyState
                title="No requests yet"
                description="Something leaking or broken? Report it here and your caretaker will see it instantly."
              />
            ) : (
              <div className="space-y-2.5">
                {repairs.data!.repairs.map((repair) => (
                  <article key={repair.id} className="card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                          <Wrench size={16} />
                        </span>
                        <div>
                          <p className="text-[14px] font-semibold text-ink">{repair.title}</p>
                          <p className="text-[11px] text-muted capitalize">
                            {repair.category} · {dateLabel(repair.createdAt)}
                            {repair.assigneeName ? ` · ${repair.assigneeName}` : ""}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={repair.status} />
                    </div>
                    {repair.description ? (
                      <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-muted">{repair.description}</p>
                    ) : null}
                    <div className="mt-2.5 flex items-center justify-between border-t border-line/70 pt-2.5">
                      <UrgencyBadge urgency={repair.urgency} />
                      <span className="text-[11px] text-muted">{repair.unitLabel ?? data.unit.label}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : null}

        {tab === "updates" ? (
          <section className="space-y-3">
            <div>
              <h2 className="font-display text-[18px] font-semibold text-ink">Updates</h2>
              <p className="text-[12px] text-muted">Announcements from {data.property.name}.</p>
            </div>
            {announcements.isLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : (announcements.data?.announcements.length ?? 0) === 0 ? (
              <EmptyState title="No updates yet" description="Announcements from your property manager will show here." />
            ) : (
              announcements.data!.announcements.map((item) => (
                <article key={item.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
                      <Megaphone size={16} />
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold text-ink">{item.title}</p>
                      <p className="text-[11px] text-muted">{dateLabel(item.createdAt)}</p>
                      <p className="mt-1.5 text-[13px] leading-6 text-muted">{item.body}</p>
                    </div>
                  </div>
                </article>
              ))
            )}
          </section>
        ) : null}
      </div>

      <ReceiptModal receiptId={receiptId} onClose={() => setReceiptId(null)} />
      <ReportModal open={repairOpen} onClose={() => setRepairOpen(false)} />
    </PortalShell>
  );
}

function ReportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    title: "",
    category: "plumbing" as "plumbing" | "electrical" | "security" | "other",
    description: "",
    urgency: "normal" as "normal" | "urgent",
  });
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () =>
      api("/repairs", {
        method: "POST",
        body: JSON.stringify({
          title: form.title,
          category: form.category,
          description: form.description,
          urgency: form.urgency,
        }),
      }),
    onSuccess: () => {
      setForm({ title: "", category: "plumbing", description: "", urgency: "normal" });
      void queryClient.invalidateQueries({ queryKey: ["my-repairs"] });
      void queryClient.invalidateQueries({ queryKey: ["my-lease"] });
      onClose();
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Report a problem"
      subtitle={`Today is ${dateLabel(todayInput())} — we will alert your caretaker.`}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={create.isPending || form.title.trim().length < 3}
            onClick={() => {
              setError(null);
              create.mutate();
            }}
          >
            {create.isPending ? <Spinner /> : null} Submit request
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="tenant-repair-title">
            What is wrong?
          </label>
          <input
            id="tenant-repair-title"
            className="field"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="Leaking kitchen tap"
          />
        </div>
        <div>
          <p className="label">Category</p>
          <div className="flex flex-wrap gap-2">
            {(["plumbing", "electrical", "security", "other"] as const).map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setForm({ ...form, category })}
                className={clsx(
                  "rounded-full border px-3.5 py-2 text-[13px] font-semibold capitalize transition",
                  form.category === category
                    ? "border-brand bg-brand/5 text-brand"
                    : "border-line text-muted hover:text-ink",
                )}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="tenant-repair-description">
            Details
          </label>
          <textarea
            id="tenant-repair-description"
            className="field h-24 resize-none py-3"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="Describe the problem and how long it has been happening."
          />
        </div>
        <div>
          <p className="label">Urgency</p>
          <div className="flex gap-2">
            {(["normal", "urgent"] as const).map((urgency) => (
              <button
                key={urgency}
                type="button"
                onClick={() => setForm({ ...form, urgency })}
                className={clsx(
                  "flex-1 rounded-xl border px-3 py-2.5 text-[13px] font-semibold capitalize transition",
                  form.urgency === urgency
                    ? urgency === "urgent"
                      ? "border-danger bg-danger-soft text-danger"
                      : "border-brand bg-brand/5 text-brand"
                    : "border-line text-muted hover:text-ink",
                )}
              >
                {urgency}
              </button>
            ))}
          </div>
        </div>
        {error ? <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p> : null}
      </div>
    </Modal>
  );
}
