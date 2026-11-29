import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Minus, Sparkles } from "lucide-react";
import { clsx } from "clsx";

export type MarketingRole = "landlord" | "tenant" | "agent";
export type PlanId = "starter" | "growth" | "portfolio";

export type Plan = {
  id: PlanId;
  name: string;
  price: string;
  priceKobo: number;
  cadence: string;
  description: string;
  cta: string;
  features: string[];
  highlighted: boolean;
};

export const planCatalogue: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    price: "Free",
    priceKobo: 0,
    cadence: "forever",
    description: "For a landlord testing the waters with one property.",
    cta: "Get started",
    features: ["1 property", "Up to 5 units", "Rent board and ledger", "Receipts with verification links", "Tenant portal"],
    highlighted: false,
  },
  {
    id: "growth",
    name: "Growth",
    price: "₦10,000",
    priceKobo: 1_000_000,
    cadence: "per month",
    description: "For a growing portfolio with an agent or two in the mix.",
    cta: "Start with Growth",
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
    id: "portfolio",
    name: "Portfolio",
    price: "₦25,000",
    priceKobo: 2_500_000,
    cadence: "per month",
    description: "For a rental business running several properties at once.",
    cta: "Get started",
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

export const planById = (id: string | null | undefined): Plan =>
  planCatalogue.find((plan) => plan.id === id) ?? planCatalogue[1];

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

export function PlanComparison({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left text-[13px]">
          <thead>
            <tr className="bg-paper/60 text-[11px] uppercase tracking-[0.12em] text-muted">
              <th className="px-4 py-3 font-semibold">Feature</th>
              <th className="px-4 py-3 text-center font-semibold">Starter</th>
              <th className="px-4 py-3 text-center font-semibold text-brand">Growth</th>
              <th className="px-4 py-3 text-center font-semibold">Portfolio</th>
            </tr>
          </thead>
          <tbody>
            {comparison.map((row) => (
              <tr key={row.row}>
                <td className="border-t border-line/70 px-4 py-2.5 font-medium">{row.row}</td>
                {[row.starter, row.growth, row.portfolio].map((value, index) => (
                  <td key={index} className="border-t border-line/70 px-4 py-2.5 text-center">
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
      <p className="mt-2 text-[11px] text-faint sm:hidden">Swipe the table sideways to compare all three plans.</p>
    </div>
  );
}

export function PlanGrid({ role }: { role?: MarketingRole }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {planCatalogue.map((plan) => (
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
            to={`/billing?plan=${plan.id}${role ? `&role=${role}` : ""}`}
            className={clsx(
              "mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-xl text-[13px] font-semibold transition",
              plan.highlighted
                ? "bg-white text-navy hover:bg-white/90"
                : "bg-brand text-white hover:bg-brand-600",
            )}
          >
            {plan.cta} <ArrowRight size={15} />
          </Link>
        </article>
      ))}
    </div>
  );
}