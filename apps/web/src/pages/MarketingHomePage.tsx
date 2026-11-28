import { Link } from "react-router-dom";
import { usePageMeta } from "../lib/seo";
import { Logo } from "../components/ui";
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
} from "lucide-react";

const features = [
  {
    icon: Building2,
    title: "A rent board you can read in five seconds",
    body: "Paid, due soon and overdue, sorted by how late they are. Every unit, every month, on one screen.",
  },
  {
    icon: Landmark,
    title: "Transfers that confirm themselves",
    body: "Each lease gets its own virtual account. When the tenant transfers, the payment lands on the board without you checking a banking app.",
  },
  {
    icon: ReceiptText,
    title: "A receipt for every naira",
    body: "Every payment produces a numbered receipt with a verification link you can print, share or keep on file.",
  },
  {
    icon: Users,
    title: "A tenant portal that answers the usual questions",
    body: "Tenants see what they owe, what they have paid and can log a repair themselves — instead of calling you.",
  },
  {
    icon: Wrench,
    title: "Repairs with an owner, not a group chat",
    body: "Log a request, set urgency, follow the thread and mark it resolved. Caretakers get their own task list.",
  },
  {
    icon: BarChart3,
    title: "Owner statements without the Sunday night",
    body: "Monthly statements per property, rent settled against rent due, and a management fee line already calculated.",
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
    q: "Do my tenants need to download anything?",
    a: "No. The tenant portal runs in the browser on any phone. Tenants sign in with the details you create for them and can add it to their home screen if they want.",
  },
  {
    q: "How do bank transfer payments confirm automatically?",
    a: "Each lease is assigned a dedicated virtual account. When a tenant transfers to that account, the payment is matched to the lease and appears on your rent board with a receipt already generated.",
  },
  {
    q: "Can I manage more than one property?",
    a: "Yes. A workspace holds all your properties, units, leases, tenants and records. Owners and agents see the whole portfolio; caretakers see only their task list.",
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

export function MarketingHomePage() {
  usePageMeta({
    title: "Haven — Rent, receipts and repairs for Nigerian landlords",
    description:
      "Haven is a naira-first workspace for Nigerian landlords and agents: a live rent board, automatic transfer confirmation, verifiable receipts, repairs and owner statements.",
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
              <BellRing size={13} /> Built for Nigerian landlords
            </p>
            <h1 className="mt-5 max-w-xl font-display text-[38px] font-bold leading-[1.06] tracking-[-0.03em] sm:text-[52px]">
              Know who has paid — before you pick up the phone.
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-7 text-white/65 sm:text-[16px]">
              Haven puts rent, receipts and repairs in one clear place. Watch payments confirm, send a receipt
              the moment money lands, and close the month with a statement instead of a spreadsheet.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login?mode=signup" className="btn-primary h-12 bg-white px-6 text-[14px] text-navy hover:bg-white/90">
                Get started free <ArrowRight size={16} />
              </Link>
              <Link
                to="/features"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/25 px-6 text-[14px] font-semibold text-white transition hover:bg-white/10"
              >
                See what it does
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

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">The problem</p>
          <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
            Managing rent from memory costs more than it saves.
          </h2>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Transfers scattered across phones",
              body: "One payment in a bank alert, another in a chat screenshot, another in cash. Nobody can say what is actually outstanding.",
            },
            {
              title: "Receipts made by hand",
              body: "Writing receipts twice, losing the carbon copy, and arguing months later about whether rent was paid.",
            },
            {
              title: "Repairs that vanish",
              body: "The plumber was called, the tenant says nobody came, and there is no record of who promised what.",
            },
          ].map((item) => (
            <article key={item.title} className="card p-6">
              <h3 className="font-display text-[16px] font-semibold">{item.title}</h3>
              <p className="mt-2 text-[13px] leading-6 text-muted">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">What you get</p>
              <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
                One workspace for the whole rent cycle.
              </h2>
            </div>
            <Link to="/features" className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">
              Full feature tour <ChevronRight size={15} />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.title} className="rounded-2xl border border-line/80 bg-paper/60 p-6 transition hover:border-brand/25 hover:bg-white">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7EEF7] text-[#174F8F]">
                  <feature.icon size={18} />
                </span>
                <h3 className="mt-4 font-display text-[16px] font-semibold">{feature.title}</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted">{feature.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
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
      </section>

      <section className="border-y border-line/70 bg-white">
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

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">History</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              Your portfolio, in years — not just this month.
            </h2>
            <p className="mt-4 max-w-lg text-[14px] leading-7 text-muted">
              The dashboard opens with your track record: lifetime rent collected, months on Haven, the share of rent
              settled on time, and how each property is performing against its arrears.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Twelve-month collected-versus-due chart",
                "Per-property collected, occupancy and arrears",
                "Records like first payment, biggest month and payment mix",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[13px] text-ink">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-forest" /> {item}
                </li>
              ))}
            </ul>
            <Link to="/features#reporting" className="mt-6 inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">
              More on reporting <ChevronRight size={15} />
            </Link>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display text-[15px] font-semibold">Your track record</p>
                <p className="text-[11px] text-muted">Since Sept 2026 · 3 months of rent history</p>
              </div>
              <span className="chip bg-[#E7EEF7] text-[#174F8F]">
                <TrendingUp size={12} /> Lifetime
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: "Collected", value: "₦7.6M" },
                { label: "Avg / month", value: "₦2.5M" },
                { label: "Rent settled", value: "93%" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-paper px-3 py-2.5">
                  <p className="font-display text-[16px] font-bold">{item.value}</p>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">{item.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex h-28 items-end gap-1.5 border-t border-line/70 pt-4">
              {[34, 52, 28, 64, 48, 72, 58, 80, 66, 88, 74, 92].map((height, index) => (
                <div key={index} className="flex-1">
                  <div className="mx-auto w-full rounded-t-sm bg-[#DCE4DA]" style={{ height: `${height}%` }}>
                    <div
                      className={index === 11 ? "h-full rounded-t-sm bg-brand" : "h-full rounded-t-sm bg-brand/75"}
                      style={{ height: `${index === 11 ? 100 : 78}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-muted">Rent collected against rent that fell due · last 12 months</p>
          </div>
        </div>
      </section>

      <section className="border-y border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Built for the whole team</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              Everyone sees only what they should.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                role: "Owner",
                body: "Portfolio value, occupancy, arrears, owner statements and the full rent history.",
              },
              {
                icon: Building2,
                role: "Agent",
                body: "The day-to-day board: confirm payments, record cash, send reminders and manage leases.",
              },
              {
                icon: Wrench,
                role: "Caretaker",
                body: "A focused task list of repairs with urgency and the tenant's details — nothing else.",
              },
              {
                icon: Users,
                role: "Tenant",
                body: "Rent due, payment history, receipts and a way to report a repair without a phone call.",
              },
            ].map((item) => (
              <article key={item.role} className="rounded-2xl border border-line/80 p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-paper text-ink">
                  <item.icon size={18} />
                </span>
                <h3 className="mt-4 font-display text-[16px] font-semibold">{item.role}</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20" id="faq">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Questions</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              The things landlords ask first.
            </h2>
            <p className="mt-4 max-w-sm text-[13px] leading-6 text-muted">
              Still unsure? Email <a className="font-semibold text-brand" href="mailto:support@haven.ng">support@haven.ng</a>{" "}
              and a person will answer.
            </p>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details key={faq.q} className="group rounded-2xl border border-line bg-white px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-semibold">
                  {faq.q}
                  <ChevronRight size={16} className="shrink-0 text-muted transition group-open:rotate-90" />
                </summary>
                <p className="mt-3 text-[13px] leading-6 text-muted">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16 sm:pb-24">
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
                Put your first property on Haven tonight.
              </h2>
              <p className="mt-3 text-[14px] leading-7 text-white/65">
                Create a workspace, add your units and see the rent board for this month. You can invite tenants when
                you are ready.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/login?mode=signup" className="btn-primary h-12 bg-white px-6 text-[14px] text-navy hover:bg-white/90">
                Create your workspace <ArrowRight size={16} />
              </Link>
              <Link
                to="/pricing"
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