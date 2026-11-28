import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Copy,
  CreditCard,
  Landmark,
  LifeBuoy,
  Link2,
  Megaphone,
  Phone,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { ApiError, api } from "../lib/api";
import { useTenantLease } from "../lib/tenant";
import { useAuth } from "../lib/session";
import { copyText } from "../lib/clipboard";
import { dateLabel, naira, phoneForWhatsApp } from "../lib/format";
import { EmptyState, Skeleton, Spinner, StatusBadge } from "../components/ui";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function TenantOverviewPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data, isLoading, isFetching, error, refetch } = useTenantLease();
  const [notice, setNotice] = useState<string | null>(null);
  const [paidNotice, setPaidNotice] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedDetails, setCopiedDetails] = useState(false);
  const [welcome] = useState(() => {
    const flagged = sessionStorage.getItem("haven.welcome") === "1";
    if (flagged) sessionStorage.removeItem("haven.welcome");
    return flagged || new URLSearchParams(window.location.search).has("welcome");
  });

  useEffect(() => {
    if (!welcome) return;
    window.history.replaceState({}, "", window.location.pathname);
  }, [welcome]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-48 w-full" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[92px] w-full" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    const noLease = error instanceof ApiError && error.status === 404;
    if (noLease) {
      const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
      const details = [
        user?.email,
        user?.phone,
        user?.moveInDate ? `Move-in ${user.moveInDate}` : null,
        user?.preferredUnit ? `Unit ${user.preferredUnit}` : null,
      ]
        .filter(Boolean)
        .join(" · ");
      const copyDetails = async () => {
        if (!(await copyText(details))) return;
        setCopiedDetails(true);
        setTimeout(() => setCopiedDetails(false), 1800);
      };
      const hasDetails = Boolean(user?.moveInDate || user?.preferredUnit);
      const doneCount = 1 + (hasDetails ? 1 : 0);
      type ChecklistItem = {
        icon: typeof CheckCircle2;
        title: string;
        body: string;
        done: boolean;
        action: { label: string; to: string } | null;
        check?: boolean;
      };
      const checklist: ChecklistItem[] = [
        {
          icon: CheckCircle2,
          title: "Account created",
          body: "Your Haven login is ready to use.",
          done: true,
          action: null,
        },
        {
          icon: CalendarDays,
          title: "Add your move-in details",
          body: hasDetails
            ? [
                user?.moveInDate ? `Move-in ${dateLabel(user.moveInDate)}` : null,
                user?.preferredUnit ? `Unit: ${user.preferredUnit}` : null,
              ]
                .filter(Boolean)
                .join(" · ")
            : "Tell your landlord when you plan to move and which unit you are after.",
          done: hasDetails,
          action: { label: hasDetails ? "Edit details" : "Add details", to: "/portal/lease" },
        },
        {
          icon: Link2,
          title: "Get linked to your lease",
          body: "Your landlord adds you with this email and phone. This page updates automatically.",
          done: false,
          action: null,
          check: true,
        },
      ];
      const previews = [
        { icon: CreditCard, title: "Rent and payments", body: "See what is due and pay from your phone." },
        { icon: ReceiptText, title: "Receipts", body: "A shareable proof for every payment." },
        { icon: Wrench, title: "Repairs", body: "Report a problem and follow it to resolved." },
        { icon: Megaphone, title: "Updates", body: "Notices from your landlord in one place." },
      ];
      return (
        <div className="animate-rise space-y-5">
          {welcome ? (
            <div className="flex items-start gap-2 rounded-xl border border-[#BFE3D0] bg-[#E8F3ED] px-4 py-3 text-[13px] font-medium text-[#1C5B41]">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> Account created — welcome to Haven.
            </div>
          ) : null}

          <section className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-5 py-6 text-white shadow-[0_24px_60px_-32px_rgba(16,45,80,0.65)] sm:px-7">
            <span className="pointer-events-none absolute -right-12 -top-14 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <span className="pointer-events-none absolute -bottom-20 left-8 h-44 w-44 rounded-full bg-lime/15 blur-3xl" />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div className="max-w-xl">
                <p className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-lime">
                  <Sparkles size={13} /> Tenant portal
                </p>
                <h1 className="mt-3 font-display text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-[34px]">
                  Welcome, {firstName}.
                </h1>
                <p className="mt-2 text-[14px] leading-6 text-white/70">
                  Your account is ready. Rent, receipts and repairs appear here as soon as your landlord links your
                  lease — usually within a minute of them adding you.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row md:min-w-[220px] md:flex-col">
                <button
                  type="button"
                  onClick={() => void refetch()}
                  disabled={isFetching}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-[14px] font-semibold text-navy transition hover:bg-lime disabled:opacity-50"
                >
                  {isFetching ? <Spinner /> : <CheckCircle2 size={16} />}
                  {isFetching ? "Checking…" : "Check for my lease"}
                </button>
                <Link
                  to="/portal/lease"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-[14px] font-semibold text-white transition hover:border-white/40 hover:bg-white/15"
                >
                  View my account <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <section className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-ink">Getting set up</h2>
                  <p className="text-[12px] text-muted">
                    The last step is on your landlord — this page updates by itself.
                  </p>
                </div>
                <span className="chip bg-[#EAF2FB] text-brand">{doneCount} of 3 done</span>
              </div>
              <ol className="mt-4 space-y-2">
                {checklist.map((step) => (
                  <li
                    key={step.title}
                    className={
                      step.done
                        ? "rounded-xl border border-[#BFE3D0] bg-[#F4FAF7] px-3.5 py-3"
                        : "rounded-xl border border-line/70 px-3.5 py-3"
                    }
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={
                          step.done
                            ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#226B4F]"
                            : "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand"
                        }
                      >
                        {step.done ? <CheckCircle2 size={16} /> : <step.icon size={16} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-ink">
                          {step.title}
                          {step.done ? (
                            <span className="rounded-full bg-[#E8F3ED] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#226B4F]">
                              Done
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-[12px] leading-5 text-muted">{step.body}</p>
                        {step.action ? (
                          <Link
                            to={step.action.to}
                            className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-brand"
                          >
                            {step.action.label} <ArrowRight size={13} />
                          </Link>
                        ) : null}
                        {step.check ? (
                          <button
                            type="button"
                            onClick={() => void refetch()}
                            disabled={isFetching}
                            className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-brand disabled:opacity-50"
                          >
                            {isFetching ? "Checking…" : "Check for my lease"} <ArrowRight size={13} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="card p-5">
              <h2 className="font-display text-[17px] font-semibold text-ink">Share these with your landlord</h2>
              <p className="mt-1 text-[12px] text-muted">They must match exactly for your lease to link automatically.</p>
              <div className="mt-3 space-y-2 rounded-xl bg-paper px-4 py-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Email</p>
                  <p className="break-all text-[13px] font-semibold text-ink">{user?.email ?? "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Phone</p>
                  <p className="text-[13px] font-semibold text-ink">{user?.phone ?? "—"}</p>
                </div>
                {user?.moveInDate ? (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Move-in date</p>
                    <p className="text-[13px] font-semibold text-ink">{dateLabel(user.moveInDate)}</p>
                  </div>
                ) : null}
                {user?.preferredUnit ? (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Preferred unit</p>
                    <p className="text-[13px] font-semibold text-ink">{user.preferredUnit}</p>
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => void copyDetails()}
                className="btn-ghost mt-3 w-full"
                disabled={!user?.email}
              >
                <Copy size={15} /> {copiedDetails ? "Copied" : "Copy my details"}
              </button>
            </section>
          </div>

          <section>
            <div className="mb-2 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">What appears once you are linked</h2>
                <p className="text-[12px] text-muted">Everything below unlocks automatically.</p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {previews.map((item) => (
                <div key={item.title} className="card px-4 py-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                    <item.icon size={17} />
                  </span>
                  <p className="mt-3 text-[13px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[12px] leading-5 text-muted">{item.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="card flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#226B4F]">
                <LifeBuoy size={18} />
              </span>
              <div>
                <h2 className="font-display text-[15px] font-semibold text-ink">Something not right?</h2>
                <p className="mt-0.5 text-[12px] text-muted">
                  If your landlord has already added you and this page still looks empty, reach out and we will sort it.
                </p>
              </div>
            </div>
            <a href="mailto:support@haven.ng" className="btn-ghost shrink-0">
              Contact support
            </a>
          </section>
        </div>
      );
    }
    return (
      <div className="space-y-5">
        <header>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Tenant portal</p>
          <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink">Your home base</h1>
        </header>
        <EmptyState
          title="Could not load your portal"
          description="Check your connection and try again. If it persists, contact your property manager."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className="btn-ghost" onClick={() => void refetch()}>
                Check again
              </button>
              <Link to="/portal/lease" className="btn-primary">
                View account
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const { currentCharge, lease, unit, property, manager, tenancy, history } = data;
  const firstName = data.tenant.name.split(" ")[0];
  const dueLabel = currentCharge ? `Due ${dateLabel(currentCharge.dueDate)}` : "No rent is due right now";
  const paidPct = currentCharge
    ? Math.min(100, Math.round((currentCharge.paidKobo / Math.max(currentCharge.amountKobo, 1)) * 100))
    : 0;

  async function copyAccount() {
    if (!lease) return;
    if (!(await copyText(lease.virtualAccountNumber))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            {property ? `${property.name}${unit ? ` · ${unit.label}` : ""}` : "Tenant portal"}
          </p>
          <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink sm:text-[30px]">
            {greeting()}, {firstName}.
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            {lease ? "Here is where your rent and home stand today." : "Your past rent record is below."}
          </p>
        </div>
        <Link to="/portal/receipts" className="btn-soft">
          <ReceiptText size={15} /> My receipts
        </Link>
      </header>

      {paidNotice ? (
        <div className="flex items-start gap-2 rounded-xl border border-[#BFE3D0] bg-[#E8F3ED] px-4 py-3 text-[13px] font-medium text-[#1C5B41]">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> {paidNotice}
        </div>
      ) : null}

      {lease ? (
        <section className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-5 py-6 text-white shadow-[0_24px_60px_-32px_rgba(16,45,80,0.65)] sm:px-7">
          <span className="pointer-events-none absolute -right-12 -top-14 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
                {currentCharge?.label ?? "Rent"}
              </p>
              <p className="mt-2 font-display text-[38px] font-bold tracking-[-0.02em]">
                {naira(currentCharge?.balanceKobo ?? 0)}
              </p>
              <p className="mt-1 text-[12px] text-white/65">
                {currentCharge
                  ? currentCharge.balanceKobo > 0
                    ? `${naira(currentCharge.paidKobo)} of ${naira(currentCharge.amountKobo)} paid · ${dueLabel}`
                    : `Settled for ${currentCharge.label}`
                  : dueLabel}
              </p>
              {currentCharge && currentCharge.amountKobo > 0 ? (
                <div className="mt-3 h-1.5 w-full max-w-[280px] overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-lime" style={{ width: `${paidPct}%` }} />
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-2 md:min-w-[220px]">
              {currentCharge?.status ? (
                <div className="self-start md:self-end">
                  <StatusBadge status={currentCharge.status} />
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => lease && pay.mutate(lease.id)}
                disabled={pay.isPending || !currentCharge || currentCharge.balanceKobo <= 0}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-[14px] font-semibold text-navy transition hover:bg-lime disabled:opacity-50"
              >
                {pay.isPending ? <Spinner /> : <CreditCard size={16} />}
                {currentCharge && currentCharge.balanceKobo > 0
                  ? `Pay ${naira(currentCharge.balanceKobo)}`
                  : "Nothing due"}
              </button>
            </div>
          </div>
          {notice ? (
            <p className="relative mt-3 rounded-lg bg-white/10 px-3 py-2 text-[12px] leading-5 text-white/85">{notice}</p>
          ) : null}
        </section>
      ) : (
        <section className="card flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-ink">No active lease</h2>
            <p className="mt-1 text-[13px] text-muted">
              Your rent history is still here. Ask your manager to add you to a unit when you move in.
            </p>
          </div>
          <Link to="/portal/history" className="btn-ghost shrink-0">
            See history <ArrowRight size={15} />
          </Link>
        </section>
      )}

      {data.pendingPayment ? (
        <section className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-ink">Transfer in progress</h2>
              <p className="text-[12px] text-muted">
                Paystack is waiting for {naira(data.pendingPayment.amountKobo)}. Transfers usually land within a few
                minutes.
              </p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
              <ShieldCheck size={17} />
            </span>
          </div>
          <button
            type="button"
            onClick={() => data.pendingPayment && void checkPayment(data.pendingPayment.reference)}
            disabled={verifying}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-brand/30 bg-brand/5 text-[14px] font-semibold text-brand transition hover:bg-brand/10 disabled:opacity-50"
          >
            {verifying ? <Spinner /> : <ShieldCheck size={16} />}
            {verifying ? "Checking with Paystack…" : "I’ve sent the money"}
          </button>
          <p className="mt-2 text-center text-[11px] text-muted">Reference {data.pendingPayment.reference}</p>
        </section>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Paid on Haven", value: naira(history.lifetimePaidKobo, { compact: true }), icon: Landmark },
          { label: "Payments", value: String(history.paymentCount), icon: ReceiptText },
          { label: "On-time", value: history.onTimePct === null ? "—" : `${history.onTimePct}%`, icon: TrendingUp },
          {
            label: "With Haven",
            value: `${tenancy.monthsActive} mo${tenancy.monthsActive === 1 ? "" : "s"}`,
            icon: CalendarDays,
          },
        ].map((item) => (
          <div key={item.label} className="card flex items-center gap-3 px-4 py-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <item.icon size={17} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{item.label}</p>
              <p className="truncate font-display text-[19px] font-bold text-ink">{item.value}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {lease ? (
            <section className="card overflow-hidden">
              <div className="flex items-start justify-between gap-3 px-5 pt-5">
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-ink">Your lease</h2>
                  <p className="text-[12px] text-muted">
                    {unit?.label} · {property?.name}
                  </p>
                </div>
                <Sparkles size={18} className="text-brand" />
              </div>

              {tenancy.progressPct !== null ? (
                <div className="px-5 pt-4">
                  <div className="h-2 overflow-hidden rounded-full bg-[#EEF1EE]">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${tenancy.progressPct}%` }} />
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted">
                    {tenancy.daysLeft !== null
                      ? `${tenancy.daysLeft} day${tenancy.daysLeft === 1 ? "" : "s"} left on this term`
                      : ""}
                  </p>
                </div>
              ) : null}

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 px-5 text-[13px]">
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Rent</dt>
                  <dd className="mt-0.5 font-semibold text-ink">
                    {naira(lease.rentKobo)} · {lease.frequency}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Installments</dt>
                  <dd className="mt-0.5 font-semibold text-ink">{lease.installments}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Start</dt>
                  <dd className="mt-0.5 text-ink">{dateLabel(lease.startDate)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">End</dt>
                  <dd className="mt-0.5 text-ink">{dateLabel(lease.endDate)}</dd>
                </div>
              </dl>

              <div className="mx-5 mb-5 mt-4 rounded-xl bg-paper px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Paid into</p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <p className="text-[13px] font-semibold text-ink">
                    {lease.virtualBank} · {lease.virtualAccountNumber}
                  </p>
                  <button
                    type="button"
                    onClick={copyAccount}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-brand transition hover:bg-brand/5"
                  >
                    <Copy size={13} /> {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <div className="border-t border-line/70 px-5 py-3">
                <Link to="/portal/lease" className="flex items-center justify-between text-[12px] font-semibold text-brand">
                  Lease details and account <ArrowRight size={14} />
                </Link>
              </div>
            </section>
          ) : null}

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-5">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Recent payments</h2>
                <p className="text-[12px] text-muted">Every receipt is recorded and verifiable.</p>
              </div>
              <Link to="/portal/receipts" className="text-[12px] font-semibold text-brand hover:underline">
                All
              </Link>
            </div>
            {data.receipts.length === 0 ? (
              <div className="p-5">
                <EmptyState title="No payments yet" description="Your receipts will appear here after your first payment." />
              </div>
            ) : (
              <div className="mt-3 divide-y divide-line/70">
                {data.receipts.slice(0, 4).map((receipt) => (
                  <Link
                    key={receipt.id}
                    to={`/portal/receipts/${receipt.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-[#FBFCFA]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#226B4F]">
                        <ReceiptText size={16} />
                      </span>
                      <div>
                        <p className="text-[13px] font-semibold text-ink">{naira(receipt.amountKobo)}</p>
                        <p className="text-[11px] text-muted">
                          {dateLabel(receipt.paidAt)} · {receipt.method}
                          {receipt.chargeLabel ? ` · ${receipt.chargeLabel}` : ""}
                        </p>
                      </div>
                    </div>
                    <ArrowRight size={15} className="text-muted" />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <section className="card p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Repairs</h2>
                <p className="text-[12px] text-muted">
                  {data.repairs.length === 0
                    ? "Nothing reported yet."
                    : `${data.repairs.filter((r) => r.status !== "resolved").length} open · ${data.repairs.length} total`}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                <Wrench size={17} />
              </span>
            </div>
            {data.repairs.slice(0, 2).map((repair) => (
              <div key={repair.id} className="mt-3 rounded-xl border border-line/70 px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13px] font-medium text-ink">{repair.title}</p>
                  <StatusBadge status={repair.status} />
                </div>
                <p className="mt-0.5 text-[11px] text-muted">
                  {repair.urgency === "urgent" ? "Urgent · " : ""}
                  {dateLabel(repair.createdAt)}
                </p>
              </div>
            ))}
            <Link to="/portal/repairs" className="btn-ghost mt-3 w-full">
              <Wrench size={15} /> Report or follow up
            </Link>
          </section>

          {manager ? (
            <section className="card p-5">
              <h2 className="font-display text-[17px] font-semibold text-ink">Your property manager</h2>
              <p className="mt-1 text-[12px] text-muted">{manager.workspaceName ?? "Haven"}</p>
              <div className="mt-3 flex items-center gap-3 rounded-xl bg-paper px-3.5 py-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy text-[13px] font-semibold text-white">
                  {manager.name
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase())
                    .join("")}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink">{manager.name}</p>
                  <p className="truncate text-[11px] text-muted">{manager.phone ?? manager.email ?? "Contact on Haven"}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {manager.phone ? (
                  <>
                    <a href={`tel:${manager.phone}`} className="btn-ghost">
                      <Phone size={15} /> Call
                    </a>
                    <a
                      href={`https://wa.me/${phoneForWhatsApp(manager.phone)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary"
                    >
                      WhatsApp
                    </a>
                  </>
                ) : (
                  <p className="col-span-2 text-[12px] text-muted">No phone number on file yet.</p>
                )}
              </div>
            </section>
          ) : null}

          <Link
            to="/portal/history"
            className="card flex items-center justify-between gap-3 p-5 transition hover:border-brand/30"
          >
            <div>
              <p className="font-display text-[16px] font-semibold text-ink">Your track record</p>
              <p className="mt-0.5 text-[12px] text-muted">
                {history.paymentCount} payment{history.paymentCount === 1 ? "" : "s"} since {dateLabel(history.since)}
              </p>
            </div>
            <TrendingUp size={18} className="text-brand" />
          </Link>
        </div>
      </div>
    </div>
  );
}
