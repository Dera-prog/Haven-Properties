import { Link } from "react-router-dom";
import { ArrowRight, Building2, CheckCircle2, HeartHandshake, MapPin, ReceiptText, ShieldCheck } from "lucide-react";
import { usePageMeta } from "../lib/seo";

const principles = [
  {
    icon: ReceiptText,
    title: "Proof over promises",
    body: "Every payment produces a receipt with a reference anyone can verify. Records outlive tenancies, agents and even the landlord's memory.",
  },
  {
    icon: Building2,
    title: "One place, not seven",
    body: "Bank app, chat group, notebook, spreadsheet, receipt book — Haven folds the daily jobs into one workspace so nothing depends on who remembers what.",
  },
  {
    icon: ShieldCheck,
    title: "Access follows the role",
    body: "An owner should not need the caretaker's task list, and a tenant should never see another tenant's balance. Roles are the default, not an afterthought.",
  },
  {
    icon: HeartHandshake,
    title: "Designed for how rent actually works here",
    body: "Bank transfers, cash in hand, agents collecting on behalf of owners, repairs arranged by phone. Haven starts from those realities instead of asking them to change.",
  },
];

export function MarketingAboutPage() {
  usePageMeta({
    title: "About — Haven",
    description:
      "Haven is built in Nigeria for the people who keep rental properties running: owners, agents and caretakers. Naira-first, mobile-first, with proof built into every payment.",
    path: "/about",
  });

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] text-white">
        <div
          className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-[#B9DCFF]/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-lime">About Haven</p>
          <h1 className="mt-3 max-w-3xl font-display text-[34px] font-bold leading-tight tracking-[-0.03em] sm:text-[46px]">
            Rental income should not live in someone's memory.
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-7 text-white/65">
            Haven is a workspace for the people who keep Nigerian rental properties running: owners, agents and
            caretakers. It exists because rent, receipts and repairs are usually spread across phone calls, bank
            alerts and a group chat — and the person left holding the thread is almost always the landlord.
          </p>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-[12px] text-white/50">
            <span className="flex items-center gap-2">
              <MapPin size={14} className="text-lime" /> Built in Nigeria, for naira rent
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-lime" /> Lagos · Abuja · Ibadan · Port Harcourt
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Why we built it</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              The work is small. The cost of losing track is not.
            </h2>
          </div>
          <div className="space-y-4 text-[14px] leading-7 text-muted">
            <p>
              A missed transfer, a receipt written twice, a plumber who says he was never called — none of these is
              dramatic on its own. Together they turn into hours of chasing every month, and into arguments that are
              impossible to settle because nobody kept a record.
            </p>
            <p>
              Haven was built around a simple belief: if rent collection leaves a clean trail, the rest of the job gets
              lighter. Receipts become proof. The board answers “who has paid?” without a single phone call. Repairs
              have an owner from the moment they are reported.
            </p>
            <p>
              The product is deliberately narrow. It does not list properties, manage viewings or try to be a bank. It
              handles the money side of an existing tenancy with as little ceremony as possible.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Principles</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              Four rules we keep coming back to.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {principles.map((item) => (
              <article key={item.title} className="rounded-2xl border border-line/80 p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7EEF7] text-[#174F8F]">
                  <item.icon size={18} />
                </span>
                <h3 className="mt-4 font-display text-[16px] font-semibold">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">How it is built</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              A small product, kept honest.
            </h2>
            <p className="mt-4 max-w-lg text-[14px] leading-7 text-muted">
              Haven is built by a small team in Nigeria. That means the roadmap is short and the defaults are
              intentional: naira everywhere, mobile first, and no feature shipped until the record it produces is
              reliable.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Your workspace data is isolated from every other workspace",
                "Tenants are provisioned by the landlord, not opened to public signup",
                "Rent records tied to a lease cannot be silently deleted",
                "Receipt verification does not require a Haven account",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[13px] text-ink">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-forest" /> {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-[1.5rem] bg-navy p-8 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">Where we are</p>
            <div className="mt-5 space-y-4">
              {[
                { city: "Lagos", note: "Where most of our conversations start" },
                { city: "Abuja", note: "Agents and service-charge-heavy estates" },
                { city: "Ibadan", note: "Family portfolios and inherited tenancies" },
                { city: "Port Harcourt", note: "Short-let and corporate housing" },
              ].map((place) => (
                <div key={place.city} className="flex items-start gap-3 border-b border-white/10 pb-4 last:border-0 last:pb-0">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-lime" />
                  <div>
                    <p className="text-[14px] font-semibold">{place.city}</p>
                    <p className="text-[12px] text-white/55">{place.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[1.5rem] border border-line bg-white px-6 py-8 sm:px-10">
          <div>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.02em] sm:text-[26px]">
              Ready to see your own board?
            </h2>
            <p className="mt-1 text-[13px] text-muted">Create a workspace and add your first property tonight.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/login?mode=signup" className="btn-primary h-11 px-5 text-[13px]">
              Get started free <ArrowRight size={15} />
            </Link>
            <Link to="/contact" className="btn-ghost h-11 px-5 text-[13px]">
              Talk to us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}