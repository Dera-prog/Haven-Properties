import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, CreditCard, Info, Landmark, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { clsx } from "clsx";
import { useQuery } from "@tanstack/react-query";
import { Spinner, Logo } from "../components/ui";
import { planCatalogue, planById, type Plan } from "../components/MarketingPlans";
import { api } from "../lib/api";
import { naira } from "../lib/format";
import { useAuth } from "../lib/session";
import type { BillingSummary } from "../lib/types";

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })
    : null;

export function BillingShell({ children, bottomBar = false }: { children: React.ReactNode; bottomBar?: boolean }) {
  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-line/70 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-5">
          <Link to="/" aria-label="Haven home">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/pricing" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink">
              <ArrowLeft size={14} /> Back to pricing
            </Link>
            <span className="hidden items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 text-[11px] font-semibold text-forest sm:inline-flex">
              <Lock size={11} /> Secure checkout
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10 sm:py-14">{children}</main>
      <footer className={clsx("border-t border-line/70 bg-white", bottomBar && "pb-20 lg:pb-0")}>
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-[12px] text-muted">
          <p>Haven · Naira-first property management</p>
          <p>
            Billing questions?{" "}
            <a href="mailto:support@haven.ng" className="font-semibold text-brand hover:underline">
              support@haven.ng
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

function PlanOption({ plan, active, href }: { plan: Plan; active: boolean; href: string }) {
  return (
    <Link
      to={href}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "relative rounded-2xl border p-4 transition",
        active
          ? "border-brand bg-white shadow-[0_16px_36px_-28px_rgba(16,45,80,0.55)]"
          : "border-line bg-white/60 hover:border-brand/40 hover:bg-white",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-bold text-ink">{plan.name}</p>
        {active ? <CheckCircle2 size={15} className="text-brand" /> : null}
      </div>
      <p className="mt-1.5 font-display text-[20px] font-bold leading-none tracking-[-0.02em] text-ink">{plan.price}</p>
      <p className="mt-1 text-[11px] text-muted">{plan.cadence}</p>
    </Link>
  );
}

function Notice({
  tone,
  title,
  children,
}: {
  tone: "info" | "warn" | "success" | "danger";
  title: string;
  children: React.ReactNode;
}) {
  const styles = {
    info: "border-line bg-white text-ink",
    warn: "border-amber/25 bg-amber-soft text-amber",
    success: "border-forest/20 bg-mint text-forest",
    danger: "border-danger/20 bg-danger-soft text-danger",
  }[tone];
  const Icon = tone === "danger" || tone === "warn" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div className={clsx("rounded-2xl border p-4 text-[13px]", styles)}>
      <p className="flex items-center gap-2 font-semibold">
        <Icon size={15} /> {title}
      </p>
      <div className="mt-1.5 leading-6 opacity-90">{children}</div>
    </div>
  );
}

export function BillingPage() {
  const [searchParams] = useSearchParams();
  const plan = planById(searchParams.get("plan"));
  const roleParam = searchParams.get("role");
  const { user, loading } = useAuth();
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const isOwner = user?.role === "owner";
  const { data, isLoading } = useQuery({
    queryKey: ["billing", user?.id],
    queryFn: () => api<BillingSummary>("/billing"),
    enabled: isOwner,
  });

  const selfUrl = `/billing?plan=${plan.id}${roleParam ? `&role=${roleParam}` : ""}`;
  const signInUrl = `/login?redirect=${encodeURIComponent(selfUrl)}`;
  const signUpUrl = `/login?mode=signup&role=${roleParam ?? "landlord"}&redirect=${encodeURIComponent(selfUrl)}`;

  async function pay() {
    if (paying) return;
    if (!user) return;
    setPaying(true);
    setPayError(null);
    try {
      const result = await api<{ authorizationUrl: string }>("/billing/checkout", {
        method: "POST",
        body: JSON.stringify({ plan: plan.id }),
      });
      window.location.assign(result.authorizationUrl);
    } catch (err) {
      setPayError((err as Error).message);
      setPaying(false);
    }
  }

  const activePlan = data?.activePlanKey ?? "starter";
  const renewsOn = formatDate(data?.periodEnd);
  const summaryReady = Boolean(data) && !isLoading;
  const canPayOnline = data?.paystack === true;

  const primaryAction = (compact = false) =>
    plan.id === "starter" ? (
      user ? (
        <Link to="/app" className="btn-primary w-full">
          Go to your workspace <ArrowRight size={15} />
        </Link>
      ) : (
        <Link to={`/login?mode=signup&role=${roleParam ?? "landlord"}`} className="btn-primary w-full">
          {compact ? "Create workspace" : "Create a workspace"} <ArrowRight size={15} />
        </Link>
      )
    ) : !user ? (
      <Link to={signInUrl} className="btn-primary w-full">
        Sign in to pay <ArrowRight size={15} />
      </Link>
    ) : !isOwner ? (
      <Link to={signUpUrl} className="btn-ghost w-full">
        {compact ? "Create workspace" : "Create a landlord workspace"}
      </Link>
    ) : !summaryReady ? (
      <button type="button" className="btn-primary w-full" disabled>
        <Spinner className="h-3.5 w-3.5" /> {compact ? "Loading" : "Loading billing"}
      </button>
    ) : canPayOnline ? (
      <button type="button" className="btn-primary w-full" onClick={pay} disabled={paying}>
        {paying ? (
          <>
            <Spinner className="h-3.5 w-3.5" /> Opening Paystack
          </>
        ) : (
          <>
            Pay {plan.price}
            {compact ? null : " with Paystack"} <ArrowRight size={15} />
          </>
        )}
      </button>
    ) : (
      <button type="button" className="btn-primary w-full" disabled>
        {compact ? "Checkout unavailable" : "Online payment not switched on"}
      </button>
    );

  return (
    <BillingShell bottomBar>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="min-w-0 space-y-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Billing</p>
            <h1 className="mt-2 font-display text-[30px] font-bold leading-tight tracking-[-0.03em] sm:text-[38px]">
              {plan.id === "starter" ? "Start free — no card needed." : `Set up ${plan.name} for your workspace.`}
            </h1>
            <p className="mt-3 max-w-xl text-[14px] leading-7 text-muted">
              {plan.id === "starter"
                ? "Starter is free forever for one property and up to five units. You can move to a paid plan whenever your portfolio grows."
                : `One month at a time, paid in naira. You pay for ${plan.name} today, the workspace switches immediately, and nothing auto-charges when the month ends.`}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {planCatalogue.map((option) => (
              <PlanOption
                key={option.id}
                plan={option}
                active={option.id === plan.id}
                href={`/billing?plan=${option.id}${roleParam ? `&role=${roleParam}` : ""}`}
              />
            ))}
          </div>

          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Your account</p>
                {loading ? (
                  <p className="mt-2 flex items-center gap-2 text-[13px] text-muted">
                    <Spinner className="h-3.5 w-3.5" /> Checking your session
                  </p>
                ) : !user ? (
                  <>
                    <p className="mt-2 text-[15px] font-semibold text-ink">You are not signed in</p>
                    <p className="mt-1 max-w-md text-[13px] leading-6 text-muted">
                      A plan belongs to a workspace. Sign in, or create a landlord workspace first — we bring you
                      straight back to this page with {plan.name} selected.
                    </p>
                  </>
                ) : isOwner ? (
                  <>
                    <p className="mt-2 text-[15px] font-semibold text-ink">{data?.workspaceName ?? user.workspaceName ?? "Your workspace"}</p>
                    <p className="mt-1 text-[13px] text-muted">{user.email}</p>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-[15px] font-semibold text-ink">{user.name}</p>
                    <p className="mt-1 max-w-md text-[13px] leading-6 text-muted">
                      This is a {user.role} account. Workspace subscriptions are paid by the workspace owner — ask
                      them to sign in and pay, or create your own landlord workspace.
                    </p>
                  </>
                )}
              </div>
              {isOwner && summaryReady ? (
                <div className="text-right">
                  <span className="chip bg-paper text-muted">
                    Current plan · <strong className="text-ink">{data?.activePlan}</strong>
                  </span>
                  {renewsOn ? <p className="mt-1.5 text-[12px] text-muted">Paid until {renewsOn}</p> : null}
                </div>
              ) : null}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-[18px] font-bold tracking-[-0.01em]">What is included in {plan.name}</h2>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-[13px] text-ink">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-forest" />
                  {feature}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em]">How billing works</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                {
                  icon: Landmark,
                  title: "Pay with Paystack",
                  body: "Card or bank transfer, in naira. Paystack processes the charge; Haven never sees your card number.",
                },
                {
                  icon: Sparkles,
                  title: "Plan switches instantly",
                  body: `The workspace moves to ${plan.name} as soon as the payment is confirmed and stays active for 30 days.`,
                },
                {
                  icon: CreditCard,
                  title: "Renew when you are ready",
                  body: "There is no automatic debit. When the month ends you will see the renewal date here and can pay again.",
                },
              ].map((step) => (
                <li key={step.title} className="rounded-2xl border border-line bg-white p-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-paper text-brand">
                    <step.icon size={15} />
                  </span>
                  <p className="mt-3 text-[13px] font-semibold text-ink">{step.title}</p>
                  <p className="mt-1 text-[12px] leading-6 text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </section>

          {isOwner && data && data.payments.length > 0 ? (
            <section className="card overflow-hidden">
              <div className="border-b border-line/70 px-5 py-4">
                <h2 className="font-display text-[18px] font-bold tracking-[-0.01em]">Subscription payments</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-[13px]">
                  <thead className="text-[11px] uppercase tracking-[0.1em] text-muted">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Plan</th>
                      <th className="px-5 py-3 font-semibold">Paid</th>
                      <th className="px-5 py-3 font-semibold">Amount</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.map((payment) => (
                      <tr key={payment.reference} className="border-t border-line/70">
                        <td className="px-5 py-3 font-medium text-ink">{payment.planLabel}</td>
                        <td className="px-5 py-3 text-muted">{formatDate(payment.paidAt ?? payment.createdAt)}</td>
                        <td className="px-5 py-3 text-ink">{naira(payment.amountKobo)}</td>
                        <td className="px-5 py-3">
                          <span
                            className={clsx(
                              "chip",
                              payment.status === "paid"
                                ? "bg-mint text-forest"
                                : payment.status === "failed"
                                  ? "bg-danger-soft text-danger"
                                  : "bg-amber-soft text-amber",
                            )}
                          >
                            {payment.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          <section>
            <h2 className="font-display text-[20px] font-bold tracking-[-0.02em]">Billing questions</h2>
            <div className="mt-4 space-y-3">
              {[
                {
                  q: "When does my plan change?",
                  a: "The moment Paystack confirms the payment. The billing page then shows the plan and the date it is paid until.",
                },
                {
                  q: "Can I cancel?",
                  a: "There is nothing to cancel — plans do not auto-renew. At the end of the 30 days the workspace returns to Starter limits and your data stays where it is.",
                },
                {
                  q: "Do you keep my card details?",
                  a: "No. Paystack handles the payment and stores the card details; Haven only receives the confirmation.",
                },
                {
                  q: "Are there extra fees?",
                  a: "No setup fee and no hidden line items. Paystack's own processing fees are set by Paystack, not Haven.",
                },
              ].map((faq) => (
                <details key={faq.q} className="group rounded-2xl border border-line bg-white px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-semibold">
                    {faq.q}
                    <span className="text-muted transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-[13px] leading-6 text-muted">{faq.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <div className="card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Order summary</p>
            <dl className="mt-4 space-y-3 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Plan</dt>
                <dd className="font-semibold text-ink">{plan.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Billing period</dt>
                <dd className="text-ink">{plan.id === "starter" ? "Free forever" : "1 month (30 days)"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Method</dt>
                <dd className="text-ink">{plan.id === "starter" ? "None needed" : "Card or bank transfer"}</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-end justify-between gap-3 border-t border-line/70 pt-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-muted">Due today</p>
              <p className="font-display text-[28px] font-bold leading-none tracking-[-0.03em] text-ink">
                {plan.id === "starter" ? "₦0" : plan.price}
              </p>
            </div>

            <div className="mt-5 space-y-2">
              {primaryAction()}
              {plan.id === "starter" && !user ? (
                <p className="text-center text-[12px] text-muted">
                  Already have an account?{" "}
                  <Link to={signInUrl} className="font-semibold text-brand hover:underline">
                    Sign in
                  </Link>
                </p>
              ) : null}
              {plan.id !== "starter" && !user ? (
                <Link to={signUpUrl} className="btn-ghost w-full">
                  Create an account
                </Link>
              ) : null}
            </div>

            {isOwner && activePlan !== "starter" ? (
              <p className="mt-3 rounded-xl bg-paper px-3 py-2 text-[12px] leading-5 text-muted">
                Your workspace is on <strong className="text-ink">{data?.activePlan}</strong>
                {renewsOn ? ` until ${renewsOn}` : ""}. Paying again adds another 30 days from the payment date.
              </p>
            ) : null}

            {plan.id !== "starter" && isOwner && summaryReady && !canPayOnline ? (
              <div className="mt-3">
                <Notice tone="warn" title="Online checkout is not switched on yet">
                  Card and transfer billing is being connected. Email{" "}
                  <a href="mailto:support@haven.ng" className="font-semibold underline">
                    support@haven.ng
                  </a>{" "}
                  and we will send transfer details for your workspace.
                </Notice>
              </div>
            ) : null}

            {payError ? (
              <div className="mt-3">
                <Notice tone="danger" title="We could not start the payment">
                  {payError}
                </Notice>
              </div>
            ) : null}

            {plan.id !== "starter" ? (
              <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-faint">
                <ShieldCheck size={13} className="mt-0.5 shrink-0" />
                Payments are handled by Paystack. No automatic renewal, no stored card on Haven.
              </p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-line bg-white p-4 text-[12px] leading-6 text-muted">
            Need a plan for 100+ units or several owners?{" "}
            <a href="mailto:support@haven.ng" className="font-semibold text-brand hover:underline">
              Talk to us
            </a>
            .
          </div>
        </aside>
      </div>
      <div className="h-20 lg:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Due today</p>
            <p className="font-display text-[18px] font-bold leading-tight text-ink">
              {plan.id === "starter" ? "₦0" : plan.price}
            </p>
          </div>
          <div className="w-[58%] max-w-[260px]">{primaryAction(true)}</div>
        </div>
      </div>
    </BillingShell>
  );
}

type VerifyState = "idle" | "checking" | "paid" | "pending" | "failed";

export function BillingReturnPage() {
  const [searchParams] = useSearchParams();
  const reference = searchParams.get("reference") ?? searchParams.get("trxref");
  const { user, loading } = useAuth();
  const [state, setState] = useState<VerifyState>("idle");
  const [result, setResult] = useState<{ plan?: string; periodEnd?: string | null }>({});
  const [message, setMessage] = useState<string | null>(null);

  const check = useCallback(async () => {
    if (!reference) return;
    setState("checking");
    setMessage(null);
    try {
      const payload = await api<{ status: string; plan?: string; periodEnd?: string | null }>(
        `/billing/verify?reference=${encodeURIComponent(reference)}`,
      );
      if (payload.status === "paid") {
        setResult({ plan: payload.plan, periodEnd: payload.periodEnd });
        setState("paid");
      } else if (payload.status === "failed") {
        setState("failed");
      } else {
        setState("pending");
      }
    } catch (err) {
      setState("failed");
      setMessage((err as Error).message);
    }
  }, [reference]);

  useEffect(() => {
    if (loading || !reference || user?.role !== "owner") return;
    void check();
  }, [loading, reference, user?.role, check]);

  const periodEnd = formatDate(result.periodEnd);
  const selfUrl = `/billing/return?reference=${encodeURIComponent(reference ?? "")}`;

  return (
    <BillingShell>
      <div className="mx-auto max-w-xl">
        <div className="card p-6 sm:p-8">
          {loading ? (
            <p className="flex items-center gap-2 text-[13px] text-muted">
              <Spinner className="h-3.5 w-3.5" /> Checking your session
            </p>
          ) : !reference ? (
            <>
              <h1 className="font-display text-[24px] font-bold tracking-[-0.02em]">No payment reference</h1>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                This page needs the reference Paystack returns after checkout. Start again from the billing page.
              </p>
              <Link to="/billing?plan=growth" className="btn-primary mt-5 w-full">
                Go to billing <ArrowRight size={15} />
              </Link>
            </>
          ) : !user ? (
            <>
              <h1 className="font-display text-[24px] font-bold tracking-[-0.02em]">Sign in to see this payment</h1>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                Payments are attached to a workspace. Sign in and we will confirm this payment and show your plan.
              </p>
              <Link to={`/login?redirect=${encodeURIComponent(selfUrl)}`} className="btn-primary mt-5 w-full">
                Sign in <ArrowRight size={15} />
              </Link>
            </>
          ) : user.role !== "owner" ? (
            <>
              <h1 className="font-display text-[24px] font-bold tracking-[-0.02em]">Ask the workspace owner</h1>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                Subscription payments belong to the workspace owner. Sign in with that account to see the plan.
              </p>
              <Link to="/app" className="btn-ghost mt-5 w-full">
                Back to your workspace
              </Link>
            </>
          ) : state === "checking" || state === "idle" ? (
            <div className="py-6 text-center">
              <Spinner className="mx-auto h-5 w-5 text-brand" />
              <h1 className="mt-4 font-display text-[22px] font-bold tracking-[-0.02em]">Confirming your payment</h1>
              <p className="mt-2 text-[13px] text-muted">Checking with Paystack — this usually takes a few seconds.</p>
            </div>
          ) : state === "paid" ? (
            <div className="py-2 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-mint text-forest">
                <CheckCircle2 size={24} />
              </span>
              <h1 className="mt-4 font-display text-[24px] font-bold tracking-[-0.02em]">Payment received</h1>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                {result.plan ?? "Your plan"} is active on your workspace
                {periodEnd ? <> until <strong className="text-ink">{periodEnd}</strong></> : null}.
              </p>
              <div className="mt-6 grid gap-2">
                <Link to="/app" className="btn-primary w-full">
                  Open dashboard <ArrowRight size={15} />
                </Link>
                <Link to="/billing?plan=growth" className="btn-ghost w-full">
                  View billing
                </Link>
              </div>
            </div>
          ) : state === "pending" ? (
            <>
              <h1 className="font-display text-[24px] font-bold tracking-[-0.02em]">Paystack has not confirmed yet</h1>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                If you completed the payment it will confirm shortly — this page checks again when you retry. If you
                cancelled checkout, nothing was charged.
              </p>
              <button type="button" className="btn-primary mt-5 w-full" onClick={() => void check()}>
                Check again <ArrowRight size={15} />
              </button>
              <Link to="/billing?plan=growth" className="btn-ghost mt-2 w-full">
                Back to billing
              </Link>
            </>
          ) : (
            <>
              <h1 className="font-display text-[24px] font-bold tracking-[-0.02em]">Payment not completed</h1>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                {message ?? "We could not confirm this payment. Nothing was charged unless Paystack shows a successful charge."}
              </p>
              <Link to="/billing?plan=growth" className="btn-primary mt-5 w-full">
                Try again <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>
        <p className="mt-4 text-center text-[12px] text-muted">
          Reference <span className="font-mono text-[11px] text-ink">{reference ?? "—"}</span>
        </p>
      </div>
    </BillingShell>
  );
}