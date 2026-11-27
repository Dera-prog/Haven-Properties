import { Link } from "react-router-dom";
import { usePageMeta } from "../lib/seo";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  CreditCard,
  Landmark,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Users,
  Wrench,
} from "lucide-react";

const sections = [
  {
    id: "board",
    icon: Building2,
    eyebrow: "Rent board",
    title: "The month, sorted by what needs you.",
    body: "Haven picks the live charge for every active lease and places it in one of three lanes: paid, due soon or overdue. Overdue units rise to the top with the number of days late, so a Monday morning check takes seconds.",
    points: [
      "One row per lease with tenant, property, unit and rent amount",
      "Days late, due-in-days and balance on partially paid charges",
      "Quick actions for reminders and recording a payment",
      "Counts for paid / due soon / overdue across the workspace",
    ],
  },
  {
    id: "collection",
    icon: Landmark,
    eyebrow: "Rent collection",
    title: "Dedicated accounts, so transfers match themselves.",
    body: "Each lease carries its own virtual account details. Tenants transfer like they always have, but the payment arrives already tagged to their lease and appears on the board with a receipt.",
    points: [
      "A virtual account number and bank on every lease",
      "Bank transfers confirmed automatically through Paystack",
      "Card payments from the tenant portal",
      "Cash and manual entries still supported for the field",
    ],
  },
  {
    id: "receipts",
    icon: ReceiptText,
    eyebrow: "Receipts & records",
    title: "Proof for every naira received.",
    body: "Every payment produces a receipt with a unique reference, the amount, the rent period, the tenant, the unit and the account it was paid into. Open it from the ledger, print it, or send the verification link.",
    points: [
      "Branded, printable receipts with a reference number",
      "Public verification link for each receipt",
      "Copy link or share straight to WhatsApp",
      "Recent payments with method and time on every dashboard",
    ],
  },
  {
    id: "portal",
    icon: Users,
    eyebrow: "Tenant portal",
    title: "Tenants stop guessing — and stop calling.",
    body: "When you create a lease, the tenant gets a portal login. They can see rent due, payments made and receipts, pay by card, and report a repair without needing you on the phone.",
    points: [
      "Rent due, paid and receipts in the tenant's own view",
      "Card payment from the portal when card billing is enabled",
      "Repair requests filed directly by the tenant",
      "No app store download — it runs in the browser",
    ],
  },
  {
    id: "repairs",
    icon: Wrench,
    eyebrow: "Repairs",
    title: "A request with an owner and a thread.",
    body: "Log what is broken, set urgency, and keep the conversation attached to the request. Caretakers see a focused task list; owners see the queue and how long items have been open.",
    points: [
      "Urgency levels so the burst pipe beats the squeaky door",
      "Message thread with everyone attached to the request",
      "Status from reported to resolved, with timestamps",
      "Caretaker task list with the tenant's contact details",
    ],
  },
  {
    id: "reporting",
    icon: BarChart3,
    eyebrow: "Reporting & history",
    title: "Statements that read like a report, not a guess.",
    body: "Each month, Haven builds an owner statement per property: rent collected, the agent fee line, and the net to the owner, with every underlying payment listed. The history view adds the long-term picture.",
    points: [
      "Monthly owner statements per property with payment detail",
      "Lifetime collected, months active and rent-settled percentage",
      "Twelve-month collected-versus-due chart",
      "Per-property collected, occupancy and arrears",
      "Records: first payment, latest payment, biggest month, biggest payment",
    ],
  },
  {
    id: "team",
    icon: ShieldCheck,
    eyebrow: "Team & access",
    title: "Roles that match how a rental business runs.",
    body: "Owners see the portfolio. Agents run the board. Caretakers only see repairs assigned to them. Tenants only see their own lease. Every request is scoped to your workspace.",
    points: [
      "Owner, agent, caretaker and tenant roles",
      "Workspace-scoped queries behind every endpoint",
      "Tenants are provisioned by the landlord, not self-signup",
      "Lease history protects records from accidental deletion",
    ],
  },
  {
    id: "mobile",
    icon: Smartphone,
    eyebrow: "On a phone",
    title: "Built for the phone in your pocket.",
    body: "Haven is a responsive web app that installs to your home screen. The board, receipts and repairs all work without a desktop, and the interface stays usable on a slow connection.",
    points: [
      "Installable progressive web app",
      "Bottom navigation and a mobile account menu",
      "Print-ready receipts from any device",
      "Search across tenants, units and properties",
    ],
  },
];

export function MarketingFeaturesPage() {
  usePageMeta({
    title: "Features — Haven",
    description:
      "Rent board, dedicated virtual accounts, verifiable receipts, tenant portal, repairs, owner statements and portfolio history — everything between rent due and rent received.",
    path: "/features",
  });

  return (
    <>
      <section className="border-b border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:py-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Features</p>
          <h1 className="mt-2 max-w-2xl font-display text-[34px] font-bold leading-tight tracking-[-0.03em] sm:text-[44px]">
            Everything between rent due and rent received.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted">
            Haven is not another listing site. It is the operating system for a small rental portfolio: leases, rent
            collection, receipts, repairs, reports and the history that ties them together.
          </p>
          <div className="mt-8 flex flex-wrap gap-2">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="chip border border-line bg-paper text-ink transition hover:border-brand/30 hover:text-brand"
              >
                {section.eyebrow}
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-16 px-5 py-16 sm:space-y-20 sm:py-20">
        {sections.map((section, index) => (
          <section key={section.id} id={section.id} className="scroll-mt-24 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div className={index % 2 === 1 ? "lg:order-2" : undefined}>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E7EEF7] text-[#174F8F]">
                <section.icon size={19} />
              </span>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{section.eyebrow}</p>
              <h2 className="mt-2 font-display text-[26px] font-bold leading-tight tracking-[-0.02em] sm:text-[30px]">
                {section.title}
              </h2>
              <p className="mt-3 max-w-lg text-[14px] leading-7 text-muted">{section.body}</p>
            </div>
            <div className={index % 2 === 1 ? "lg:order-1" : undefined}>
              <ul className="grid gap-3 rounded-2xl border border-line/80 bg-white p-6 sm:grid-cols-2">
                {section.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[13px] leading-6 text-ink">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-forest" /> {point}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>

      <section className="border-y border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Side by side</p>
            <h2 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[34px]">
              The spreadsheet works — until it does not.
            </h2>
          </div>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left text-[13px]">
              <thead>
                <tr className="text-[11px] uppercase tracking-[0.12em] text-muted">
                  <th className="pb-3 pr-4 font-semibold">Job to be done</th>
                  <th className="pb-3 pr-4 font-semibold">Spreadsheet + WhatsApp</th>
                  <th className="pb-3 font-semibold text-brand">Haven</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["See who is overdue today", "Rebuild the sheet from alerts", "One board, sorted by days late"],
                  ["Confirm a transfer", "Check the bank app, then update", "Matches to the lease automatically"],
                  ["Issue a receipt", "Write one by hand", "Generated with a reference"],
                  ["Let a tenant check their balance", "Answer the call", "Portal shows rent due and receipts"],
                  ["Track a repair", "Search the chat", "A request with urgency and a thread"],
                  ["Close the month for the owner", "Copy cells into a template", "A statement per property"],
                ].map(([job, old, haven]) => (
                  <tr key={job} className="border-t border-line/70">
                    <td className="border-t border-line/70 py-3 pr-4 font-medium">{job}</td>
                    <td className="border-t border-line/70 py-3 pr-4 text-muted">{old}</td>
                    <td className="border-t border-line/70 py-3 font-medium text-ink">{haven}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-6 py-10 text-white sm:px-10">
          <div>
            <h2 className="font-display text-[24px] font-bold tracking-[-0.02em] sm:text-[30px]">
              See it with your own portfolio.
            </h2>
            <p className="mt-2 max-w-xl text-[13px] leading-6 text-white/60">
              Create a workspace, add one property and the rent board is ready for this month. No card required.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/login?mode=signup" className="btn-primary h-11 bg-white px-5 text-[13px] text-navy hover:bg-white/90">
              Get started free <ArrowRight size={15} />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-white/25 px-5 text-[13px] font-semibold text-white transition hover:bg-white/10"
            >
              View pricing
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: CreditCard, title: "Naira-first", body: "Amounts, receipts and statements in naira from day one." },
            { icon: ShieldCheck, title: "Scoped by workspace", body: "Every query is limited to the workspace you belong to." },
            { icon: ReceiptText, title: "Proof built in", body: "A verification link on every receipt, forever." },
          ].map((item) => (
            <div key={item.title} className="card p-5">
              <item.icon size={18} className="text-brand" />
              <p className="mt-3 font-display text-[14px] font-semibold">{item.title}</p>
              <p className="mt-1 text-[12px] leading-5 text-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}