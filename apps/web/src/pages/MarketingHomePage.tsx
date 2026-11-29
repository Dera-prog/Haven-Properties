import { useState } from "react";
import { Link } from "react-router-dom";
import { usePageMeta } from "../lib/seo";
import { Logo } from "../components/ui";
import { PlanComparison, PlanGrid, type MarketingRole } from "../components/MarketingPlans";
import { clsx } from "clsx";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Landmark,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

type RoleContent = {
  key: MarketingRole;
  tab: string;
  icon: LucideIcon;
  title: string;
  body: string;
  cta: string;
  note: string;
  ctaTitle: string;
  ctaBody: string;
  features: { icon: LucideIcon; title: string; body: string }[];
};

const roleContent: RoleContent[] = [
  {
    key: "landlord",
    tab: "I'm a landlord",
    icon: Landmark,
    title: "You own the property. You want the money visible.",
    body: "One board for every unit, a receipt the moment rent lands, and a statement you can send without rebuilding a spreadsheet.",
    cta: "Create your landlord account",
    note: "Free for one property · No card required",
    ctaTitle: "Put your first property on Haven tonight.",
    ctaBody: "Create a workspace, add your units and see this month's rent board before you sleep.",
    features: [
      {
        icon: BarChart3,
        title: "A rent board you can read in five seconds",
        body: "Paid, due soon and overdue across every unit, sorted by how late they are.",
      },
      {
        icon: Landmark,
        title: "Transfers that confirm themselves",
        body: "Each lease gets a dedicated virtual account, so a tenant transfer lands on the board with a receipt already made.",
      },
      {
        icon: ReceiptText,
        title: "Statements without the Sunday night",
        body: "Monthly owner statements per property, with the management fee line already calculated.",
      },
      {
        icon: TrendingUp,
        title: "Your portfolio in years, not just this month",
        body: "Lifetime collected, occupancy, arrears and a February-to-date trend for every property you own.",
      },
    ],
  },
  {
    key: "tenant",
    tab: "I'm a tenant",
    icon: Users,
    title: "You rent the place. You want proof you paid.",
    body: "See what is due, pay to an account that carries your name, and keep every receipt in one place — no app store, no paperwork.",
    cta: "Create your tenant account",
    note: "Free for tenants · Links to your lease by email and phone",
    ctaTitle: "Start your rent record tonight.",
    ctaBody:
      "Create a free tenant account with the same email and phone your landlord has on file, and your lease links automatically.",
    features: [
      {
        icon: ReceiptText,
        title: "A receipt for every payment",
        body: "Numbered, verifiable and ready to print or send on WhatsApp the moment rent lands.",
      },
      {
        icon: CreditCard,
        title: "Know what is due, and when",
        body: "Your balance, due date and payment history on one screen — without calling the landlord to ask.",
      },
      {
        icon: Wrench,
        title: "Report a repair without chasing",
        body: "Log the issue with photos and urgency, then follow the thread until someone marks it resolved.",
      },
      {
        icon: Smartphone,
        title: "Nothing to download",
        body: "Runs in the browser on any phone, and installs to your home screen if you want it there.",
      },
    ],
  },
  {
    key: "agent",
    tab: "I'm an agent",
    icon: Building2,
    title: "You close the deals. You want the commission on record.",
    body: "List other people's properties, record every sale and rental, and keep the fee, documents and statements in one place.",
    cta: "Create your agent account",
    note: "Free to start · Add caretakers to your agency later",
    ctaTitle: "Put your first listing on Haven tonight.",
    ctaBody: "Create an agency workspace, add a landlord's property and record your next deal with its fee.",
    features: [
      {
        icon: Building2,
        title: "A portfolio for every landlord you list for",
        body: "Each property carries its landlord, units, rent and status — available, rented or sold.",
      },
      {
        icon: TrendingUp,
        title: "Deals and commission, not guesswork",
        body: "Record the sale price and fee; commission totals, the monthly trend and deal documents follow automatically.",
      },
      {
        icon: ReceiptText,
        title: "Rent that confirms itself",
        body: "Managed leases get virtual accounts, so tenant transfers land on the board with receipts attached.",
      },
      {
        icon: BarChart3,
        title: "Agent statements from February",
        body: "Commission statements per property and month, ready to hand back to the owner who earned them.",
      },
    ],
  },
];

const steps = [
  {
    title: "Add your first property",
    body: "Name it, add its units and set rent and frequency. Haven builds the rent schedule for you.",
  },
  {
    title: "Bring your tenants in",
    body: "Create a lease for each tenant. They get a portal login — no app store, no forms to chase.",
  },
  {
    title: "Work from the board",
    body: "Watch payments confirm, acknowledge receipts, log repairs and close the month with a statement.",
  },
];

const faqs = [
  {
    q: "I'm a tenant — what does Haven cost me?",
    a: "Nothing. Tenant accounts are free. Sign up with the same email and phone number your landlord or agent has on file and your lease links automatically.",
  },
  {
    q: "Do my tenants need to download anything?",
    a: "No. The tenant portal runs in the browser on any phone. Tenants sign in with the details you create for them and can add it to their home screen if they want.",
  },
  {
    q: "How do bank transfer payments confirm automatically?",
    a: "Each lease is assigned a dedicated virtual account. When a tenant transfers to that account, the payment is matched to the lease and appears on the rent board with a receipt already generated.",
  },
  {
    q: "I'm an agent — can I manage properties for different landlords?",
    a: "Yes. Every property carries its own landlord record, and each sale or rental you close logs its fee, so commission statements stay accurate across owners.",
  },
  {
    q: "What happens to rent history if I remove a tenant?",
    a: "Leases with payment history are protected. The app will not let you delete a unit or property that still carries live leases and rent records, so your ledger stays complete.",
  },
  {
    q: "Is it built for naira?",
    a: "Yes. Amounts, receipts, statements and the fee line are all in naira from the start. No currency conversion or dollar-first pricing.",
  },
  {
    q: "Does it work on a phone?",
    a: "Haven is a responsive web app and installs to your home screen. The rent board, receipts and repairs all work on a normal Nigerian mobile connection.",
  },
];

function signupHref(role: MarketingRole) {
  return `/login?mode=signup&role=${role}`;
}

export function MarketingHomePage() {
  const [role, setRole] = useState<MarketingRole>("landlord");
  const activeRole = roleContent.find((item) => item.key === role) ?? roleContent[0];

  usePageMeta({
    title: "Haven — Rent, receipts and repairs for landlords, tenants and agents",
    description:
      "Haven is a naira-first property workspace for Nigerian landlords, tenants and agents: a live rent board, automatic transfer confirmation, verifiable receipts, repairs and commission records.",
    path: "/",
  });

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] text-white">
        <div
          className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#B9DCFF]/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-40 left-1/4 h-[360px] w-[360px] rounded-full bg-[#2F7D5F]/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="mx-auto grid max-w-6xl gap-14 px-5 py-16 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="relative">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-lime">
              <BellRing size={13} /> Built for landlords, tenants and agents
            </p>
            <h1 className="mt-5 max-w-xl font-display text-[38px] font-bold leading-[1.06] tracking-[-0.03em] sm:text-[52px]">
              Rent, receipts and repairs — without the phone calls.
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-7 text-white/65 sm:text-[16px]">
              Haven gives landlords a live rent board, tenants proof they paid, and agents a clean record of every
              deal. All in naira, all on one phone.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login?mode=signup" className="btn-primary h-12 bg-white px-6 text-[14px] text-navy hover:bg-white/90">
                Get started <ArrowRight size={16} />
              </Link>
              <Link
                to="/#roles"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/25 px-6 text-[14px] font-semibold text-white transition hover:bg-white/10"
              >
                Pick your role
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-white/55">
              {["No card required", "Naira-first", "Works on any phone"].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-lime" /> {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div className="rounded-[1.5rem] bg-white p-4 text-ink shadow-[0_40px_80px_-40px_rgba(6,22,40,0.9)] sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Rent board</p>
                  <p className="font-display text-[17px] font-bold">November 2026</p>
                </div>
                <span className="chip bg-mint text-forest">12 paid</span>
              </div>

              <div className="mt-4 space-y-2">
                {[
                  { initials: "YA", name: "Yemi Alade", unit: "Sunrise Court · Flat 4A", amount: "₦170,000", state: "Paid" },
                  { initials: "TB", name: "Tunde Balogun", unit: "Palm View Estate · Flat 2A", amount: "₦200,000", state: "Overdue" },
                  { initials: "IN", name: "Ifeoma Nwosu", unit: "Ocean Crest · Flat 3A", amount: "₦240,000", state: "Due soon" },
                ].map((row) => (
                  <div key={row.name} className="flex items-center gap-3 rounded-xl border border-line/70 px-3 py-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E7EEF7] text-[10px] font-bold text-[#174F8F]">
                      {row.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold">{row.name}</p>
                      <p className="truncate text-[10px] text-muted">{row.unit}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[12px] font-semibold">{row.amount}</p>
                      <p
                        className={
                          row.state === "Paid"
                            ? "text-[10px] font-semibold text-forest"
                            : row.state === "Overdue"
                              ? "text-[10px] font-semibold text-danger"
                              : "text-[10px] font-semibold text-amber"
                        }
                      >
                        {row.state}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-paper px-3 py-2.5">
                <p className="text-[11px] font-medium text-muted">Collected this month</p>
                <p className="font-display text-[14px] font-bold">
                  ₦2,040,000 <span className="text-[10px] font-semibold text-muted">of ₦2.8M</span>
                </p>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-4 hidden rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-xl sm:block">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">Receipt</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                <CheckCircle2 size={13} className="text-forest" /> HVN-2026-TVC7RG verified
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="roles" className="scroll-mt-24 border-b border-line/70">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                Built for your side of the tenancy
              </p>
              <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
                Pick your role — Haven shows you what matters.
              </h2>
              <p className="mt-3 max-w-xl text-[14px] leading-7 text-muted">
                One workspace, three different views. Choose the one that sounds like you.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Choose your role"
              className="flex w-full max-w-xl shrink-0 rounded-2xl border border-line bg-white p-1.5 shadow-[0_1px_0_rgba(16,45,80,0.04)] lg:w-auto"
            >
              {roleContent.map((item) => {
                const selected = item.key === role;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    id={`role-tab-${item.key}`}
                    aria-selected={selected}
                    aria-controls={`role-panel-${item.key}`}
                    onClick={() => setRole(item.key)}
                    className={clsx(
                      "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-[12px] font-semibold transition sm:text-[13px] lg:px-4",
                      selected
                        ? "bg-navy text-white shadow-sm"
                        : "text-muted hover:bg-paper hover:text-ink",
                    )}
                  >
                    <item.icon size={14} className="hidden sm:block" />
                    {item.tab}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            key={activeRole.key}
            role="tabpanel"
            id={`role-panel-${activeRole.key}`}
            aria-labelledby={`role-tab-${activeRole.key}`}
            className="mt-10"
          >
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
              <div>
                <h3 className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em] sm:text-[30px]">
                  {activeRole.title}
                </h3>
                <p className="mt-3 max-w-md text-[14px] leading-7 text-muted">{activeRole.body}</p>
                <div className="mt-6">
                  <Link to={signupHref(activeRole.key)} className="btn-primary h-12 px-6 text-[14px]">
                    {activeRole.cta} <ArrowRight size={16} />
                  </Link>
                  <p className="mt-3 text-[12px] text-muted">{activeRole.note}</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {activeRole.features.map((feature) => (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-line/80 bg-white p-5 transition hover:border-brand/25 sm:p-6"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7EEF7] text-[#174F8F]">
                      <feature.icon size={18} />
                    </span>
                    <h4 className="mt-4 font-display text-[15px] font-semibold">{feature.title}</h4>
                    <p className="mt-2 text-[13px] leading-6 text-muted">{feature.body}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">How it works</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              Set up in an afternoon, not a quarter.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <article key={step.title} className="card relative p-6">
                <span className="font-display text-[34px] font-bold leading-none text-[#DCE6F2]">0{index + 1}</span>
                <h3 className="mt-3 font-display text-[16px] font-semibold">{step.title}</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted">{step.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-line/70">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:py-20 lg:grid-cols-2 lg:items-center">
          <div className="order-2 lg:order-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Receipts & records</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              Every payment has a paper trail.
            </h2>
            <p className="mt-4 max-w-lg text-[14px] leading-7 text-muted">
              When money lands, Haven records it against the lease and issues a numbered receipt. Print it for the
              file, send it to the tenant on WhatsApp, or share a verification link that anyone can check.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Receipts with a unique reference and the virtual account details",
                "A public verification link for each receipt",
                "A ledger that survives tenant and unit changes",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[13px] text-ink">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-forest" /> {item}
                </li>
              ))}
            </ul>
            <Link to="/features#receipts" className="mt-6 inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">
              More on receipts <ChevronRight size={15} />
            </Link>
          </div>

          <div className="order-1 lg:order-2">
            <div className="mx-auto max-w-sm overflow-hidden rounded-2xl border border-line shadow-[0_30px_60px_-40px_rgba(16,45,80,0.5)]">
              <div className="flex items-start justify-between bg-navy px-5 py-4 text-white">
                <Logo tone="dark" size="sm" />
                <div className="text-right">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/50">Receipt</p>
                  <p className="text-[11px] font-semibold">HVN-2026-TVC7RG</p>
                </div>
              </div>
              <div className="bg-white px-5 py-4">
                <div className="flex items-center gap-2 rounded-lg bg-[#E8F3ED] px-3 py-2 text-[11px] font-semibold text-[#226B4F]">
                  <CheckCircle2 size={13} /> Verified payment recorded on Haven
                </div>
                <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Amount received</p>
                <p className="mt-0.5 font-display text-[26px] font-bold">₦170,000</p>
                <p className="text-[11px] text-muted">27 Nov 2026 · paid by bank transfer</p>
                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3 text-[11px]">
                  <div>
                    <dt className="uppercase tracking-[0.1em] text-muted">Tenant</dt>
                    <dd className="mt-0.5 font-medium">Yemi Alade</dd>
                  </div>
                  <div>
                    <dt className="uppercase tracking-[0.1em] text-muted">Unit</dt>
                    <dd className="mt-0.5 font-medium">Sunrise Court · 4A</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="uppercase tracking-[0.1em] text-muted">Rent period</dt>
                    <dd className="mt-0.5 font-medium">November 2026 rent</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="scroll-mt-24 border-b border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Pricing</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              Same Haven, same price — whoever you are.
            </h2>
            <p className="mt-3 max-w-xl text-[14px] leading-7 text-muted">
              Tenant accounts are free. Landlords and agents start free on Starter, and pay only when the portfolio
              outgrows it. Billed in naira, no setup fee.
            </p>
          </div>

          <div className="mt-10">
            <PlanGrid role={role} />
          </div>

          <div className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Compare</p>
                <h3 className="mt-1.5 font-display text-[22px] font-bold tracking-[-0.02em] sm:text-[26px]">
                  What is in each plan
                </h3>
              </div>
              <p className="text-[12px] text-muted">Managing 100+ units? Email support@haven.ng for an agency plan.</p>
            </div>
            <PlanComparison className="mt-5" />
          </div>

          <p className="mt-8 text-[13px] text-muted">
            Questions about limits or billing?{" "}
            <Link to="/pricing#billing-faq" className="font-semibold text-brand hover:underline">
              Read the billing FAQ
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="border-b border-line/70 bg-white" id="faq">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Questions</p>
              <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
                The things people ask first.
              </h2>
              <p className="mt-4 max-w-sm text-[13px] leading-6 text-muted">
                Still unsure? Email <a className="font-semibold text-brand" href="mailto:support@haven.ng">support@haven.ng</a>{" "}
                and a person will answer.
              </p>
            </div>
            <div className="space-y-3">
              {faqs.map((faq) => (
                <details key={faq.q} className="group rounded-2xl border border-line bg-paper px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-semibold">
                    {faq.q}
                    <ChevronRight size={16} className="shrink-0 text-muted transition group-open:rotate-90" />
                  </summary>
                  <p className="mt-3 text-[13px] leading-6 text-muted">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-6 py-12 text-white sm:px-12 sm:py-16">
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#B9DCFF]/15 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-xl">
              <p className="flex items-center gap-2 text-[12px] font-semibold text-lime">
                <CreditCard size={14} /> No card required to start
              </p>
              <h2 className="mt-3 font-display text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-[36px]">
                {activeRole.ctaTitle}
              </h2>
              <p className="mt-3 text-[14px] leading-7 text-white/65">{activeRole.ctaBody}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to={signupHref(activeRole.key)}
                className="btn-primary h-12 bg-white px-6 text-[14px] text-navy hover:bg-white/90"
              >
                Get started <ArrowRight size={16} />
              </Link>
              <Link
                to="/#pricing"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-white/25 px-6 text-[14px] font-semibold text-white transition hover:bg-white/10"
              >
                See pricing
              </Link>
            </div>
          </div>
          <div className="relative mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-[12px] text-white/50">
            <span className="flex items-center gap-2">
              <Smartphone size={14} className="text-lime" /> Installs to your home screen
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-lime" /> Workspace-scoped data
            </span>
            <span className="flex items-center gap-2">
              <ReceiptText size={14} className="text-lime" /> Every receipt verifiable
            </span>
          </div>
        </div>
      </section>
    </>
  );
}