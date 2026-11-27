import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Minus, Sparkles } from "lucide-react";
import { clsx } from "clsx";
import { usePageMeta } from "../lib/seo";

const plans = [
  {
    name: "Starter",
    price: "Free",
    cadence: "forever",
    description: "For a landlord testing the waters with one property.",
    cta: { label: "Create a workspace", to: "/login?mode=signup" },
    features: ["1 property", "Up to 5 units", "Rent board and ledger", "Receipts with verification links", "Tenant portal"],
    highlighted: false,
  },
  {
    name: "Growth",
    price: "₦10,000",
    cadence: "per month",
    description: "For a growing portfolio with an agent or two in the mix.",
    cta: { label: "Start free, upgrade later", to: "/login?mode=signup" },
    features: [
      "Up to 3 properties · 25 units",
      "Everything in Starter",
      "Automatic transfer confirmation",
      "Owner statements per property",
      "History dashboard and 12-month chart",
      "Agent role",
    ],
    highlighted: true,
  },
  {
    name: "Portfolio",
    price: "₦25,000",
    cadence: "per month",
    description: "For a rental business running several properties at once.",
    cta: { label: "Create a workspace", to: "/login?mode=signup" },
    features: [
      "Unlimited properties and units",
      "Everything in Growth",
      "Owner, agent and caretaker roles",
      "Priority support",
      "Early access to new features",
    ],
    highlighted: false,
  },
];

const comparison: { row: string; starter: string | boolean; growth: string | boolean; portfolio: string | boolean }[] = [
  { row: "Properties", starter: "1", growth: "3", portfolio: "Unlimited" },
  { row: "Units", starter: "5", growth: "25", portfolio: "Unlimited" },
  { row: "Rent board and ledger", starter: true, growth: true, portfolio: true },
  { row: "Receipts with verification links", starter: true, growth: true, portfolio: true },
  { row: "Tenant portal", starter: true, growth: true, portfolio: true },
  { row: "Repairs and caretaker tasks", starter: true, growth: true, portfolio: true },
  { row: "Automatic transfer confirmation", starter: false, growth: true, portfolio: true },
  { row: "Owner statements", starter: false, growth: true, portfolio: true },
  { row: "History dashboard", starter: false, growth: true, portfolio: true },
  { row: "Team roles (agent, caretaker)", starter: false, growth: "Agent", portfolio: true },
  { row: "Priority support", starter: false, growth: false, portfolio: true },
];

const billingFaq = [
  {
    q: "How does billing work?",
    a: "Plans are billed monthly in naira. You start on Starter for free; moving to a paid plan happens when your portfolio outgrows it. There is no setup fee and no annual lock-in.",
  },
  {
    q: "Are Paystack fees included?",
    a: "No. Payment processing fees charged by Paystack are separate and are set by Paystack, not Haven. Your owner statements show rent collected before those processor fees.",
  },
  {
    q: "Can I change plans later?",
    a: "Yes. Upgrades take effect immediately. If you are on a paid plan and downgrade, the change applies at the end of the current billing month.",
  },
  {
    q: "What happens if I stop paying?",
    a: "Your data stays in place. The workspace moves back to the Starter limits, and everything beyond that becomes read-only until you upgrade again — nothing is deleted.",
  },
  {
    q: "Do you offer something for agencies?",
    a: "Yes. If you manage 100+ units, or several owners' portfolios under one agency, email support@haven.ng with the size of your portfolio and we will put together a plan.",
  },
];

export function MarketingPricingPage() {
  usePageMeta({
    title: "Pricing — Haven",
    description:
      "Start free with one property and five units. Growth is ₦10,000 per month, Portfolio ₦25,000 per month. Billed in naira, no setup fee, no lock-in.",
    path: "/pricing",
  });

  return (
    <>
      <section className="border-b border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-14 text-center sm:py-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Pricing</p>
          <h1 className="mx-auto mt-2 max-w-2xl font-display text-[34px] font-bold leading-tight tracking-[-0.03em] sm:text-[44px]">
            Start free. Pay when the portfolio grows.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-7 text-muted">
            Every plan includes the rent board, receipts with verification links, the tenant portal and repairs. No
            setup fees, no lock-in, billed in naira.
          </p>
        </div>
      </section>

      <section className="mx-auto -mt-2 grid max-w-6xl gap-4 px-5 py-14 sm:py-16 lg:grid-cols-3">
        {plans.map((plan) => (
          <article
            key={plan.name}
            className={clsx(
              "relative flex flex-col rounded-[1.5rem] border p-6",
              plan.highlighted
                ? "border-navy bg-navy text-white shadow-[0_30px_60px_-35px_rgba(16,45,80,0.8)]"
                : "border-line bg-white",
            )}
          >
            {plan.highlighted ? (
              <span className="absolute -top-3 left-6 inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-[11px] font-bold text-navy">
                <Sparkles size={12} /> Most popular
              </span>
            ) : null}
            <p className={clsx("font-display text-[16px] font-bold", plan.highlighted ? "text-white" : "text-ink")}>
              {plan.name}
            </p>
            <p className={clsx("mt-1 text-[12px]", plan.highlighted ? "text-white/60" : "text-muted")}>
              {plan.description}
            </p>
            <div className="mt-5 flex items-end gap-2">
              <span className="font-display text-[36px] font-bold leading-none tracking-[-0.03em]">{plan.price}</span>
              <span className={clsx("pb-1 text-[12px]", plan.highlighted ? "text-white/60" : "text-muted")}>
                {plan.cadence}
              </span>
            </div>

            <ul className="mt-6 flex-1 space-y-2.5">
              {plan.features.map((feature) => (
                <li
                  key={feature}
                  className={clsx("flex items-start gap-2.5 text-[13px]", plan.highlighted ? "text-white/85" : "text-ink")}
                >
                  <CheckCircle2
                    size={15}
                    className={clsx("mt-0.5 shrink-0", plan.highlighted ? "text-lime" : "text-forest")}
                  />
                  {feature}
                </li>
              ))}
            </ul>

            <Link
              to={plan.cta.to}
              className={clsx(
                "mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-xl text-[13px] font-semibold transition",
                plan.highlighted
                  ? "bg-white text-navy hover:bg-white/90"
                  : "bg-brand text-white hover:bg-brand-600",
              )}
            >
              {plan.cta.label} <ArrowRight size={15} />
            </Link>
          </article>
        ))}
      </section>

      <section className="border-y border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Compare</p>
              <h2 className="mt-2 font-display text-[26px] font-bold tracking-[-0.02em] sm:text-[30px]">
                What is in each plan
              </h2>
            </div>
            <p className="text-[12px] text-muted">Managing 100+ units? Email support@haven.ng for an agency plan.</p>
          </div>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-[13px]">
              <thead>
                <tr className="text-[11px] uppercase tracking-[0.12em] text-muted">
                  <th className="pb-3 pr-4 font-semibold">Feature</th>
                  <th className="pb-3 pr-4 text-center font-semibold">Starter</th>
                  <th className="pb-3 pr-4 text-center font-semibold text-brand">Growth</th>
                  <th className="pb-3 text-center font-semibold">Portfolio</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr key={row.row}>
                    <td className="border-t border-line/70 py-3 pr-4 font-medium">{row.row}</td>
                    {[row.starter, row.growth, row.portfolio].map((value, index) => (
                      <td key={index} className="border-t border-line/70 py-3 pr-4 text-center">
                        {typeof value === "boolean" ? (
                          value ? (
                            <CheckCircle2 size={16} className="mx-auto text-forest" aria-label="Included" />
                          ) : (
                            <Minus size={16} className="mx-auto text-faint" aria-label="Not included" />
                          )
                        ) : (
                          <span className="text-muted">{value}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-16 sm:py-20" id="billing-faq">
        <h2 className="font-display text-[26px] font-bold tracking-[-0.02em] sm:text-[32px]">Billing questions</h2>
        <div className="mt-6 space-y-3">
          {billingFaq.map((faq) => (
            <details key={faq.q} className="group rounded-2xl border border-line bg-white px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-semibold">
                {faq.q}
                <span className="text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-[13px] leading-6 text-muted">{faq.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 rounded-2xl bg-paper px-5 py-5 text-center">
          <p className="text-[13px] text-muted">
            Something not covered?{" "}
            <a href="mailto:support@haven.ng" className="font-semibold text-brand hover:underline">
              support@haven.ng
            </a>
          </p>
        </div>
      </section>
    </>
  );
}