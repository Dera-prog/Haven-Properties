import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BellRing,
  Building2,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  Play,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  Wrench,
} from "lucide-react";
import { usePageMeta } from "../lib/seo";

const steps = [
  {
    key: "collect",
    number: "01",
    title: "Collect rent",
    copy: "Tenants pay by bank transfer. Haven confirms it, issues a verified receipt and marks the unit paid — no “I sent it” calls, no notebook.",
    bullets: ["Bank-transfer confirmation", "Receipt with a verification link", "Cash and card records too"],
  },
  {
    key: "settle",
    number: "02",
    title: "See every naira",
    copy: "One live board shows what came in, the 5% management fee and exactly what each landlord is owed — including balances carried from earlier months.",
    bullets: ["Collected, fee and net per landlord", "Mark payouts paid, undo mistakes", "Carry-over never goes missing"],
  },
  {
    key: "portal",
    number: "03",
    title: "Keep everyone close",
    copy: "Tenants get their own portal: rent history, receipts, repairs and the manager’s line. Owners get statements they can print or share.",
    bullets: ["Tenant rent history and receipts", "Repairs that stay tracked", "Shareable owner statements"],
  },
] as const;

const faqs = [
  {
    q: "Does Haven confirm bank transfers automatically?",
    a: "Connect Paystack and transfers that match a tenant’s rent are confirmed and receipted automatically. You can always record a cash or transfer payment by hand.",
  },
  {
    q: "Can tenants see their own rent history?",
    a: "Yes. Every tenant gets a portal with their lease, rent history, verified receipts, repairs and a direct line to the property manager.",
  },
  {
    q: "How do landlords know what they are owed?",
    a: "Settlements groups collected rent by landlord, subtracts the 5% management fee and shows net payable, what has been paid and any carry-over from earlier months.",
  },
  {
    q: "What makes a Haven receipt trustworthy?",
    a: "Each receipt is tied to one recorded payment and carries a reference that anyone can check against the live app — including tenants and landlords.",
  },
  {
    q: "Does it work on a phone?",
    a: "Haven is built mobile-first and installs as a PWA, so landlords, agents and tenants can run the whole rent cycle from a phone.",
  },
];

function useReveal() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach((node) => node.classList.add("is-in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
}

function useWalkthroughProgress() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const element = trackRef.current;
    if (!element) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      const value = distance > 0 ? -rect.top / distance : 0;
      setProgress(Math.min(1, Math.max(0, value)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return { trackRef, progress };
}

function useParallax(speed = 0.08, max = 120) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const element = ref.current;
    if (!element) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const offset = Math.min(max, Math.max(0, window.scrollY * speed));
      element.style.transform = `translate3d(0, ${offset}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [speed, max]);
  return ref;
}

function CountUp({
  to,
  prefix = "",
  suffix = "",
  decimals = 0,
}: {
  to: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(to);
      return;
    }
    let frame = 0;
    let started = false;
    const run = () => {
      const start = performance.now();
      const duration = 1300;
      const tick = (now: number) => {
        const ratio = Math.min(1, (now - start) / duration);
        setValue(to * (1 - Math.pow(1 - ratio, 3)));
        if (ratio < 1) frame = window.requestAnimationFrame(tick);
      };
      frame = window.requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !started) {
          started = true;
          observer.disconnect();
          run();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [to]);

  return (
    <span ref={ref}>
      {prefix}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}

function PhoneFrame({ active = 0, compact = false }: { active?: number; compact?: boolean }) {
  return (
    <div
      className={`tour-float-slow relative mx-auto rounded-[2.6rem] border border-[#0d1b2a]/10 bg-[#0d1b2a] p-2.5 shadow-[0_40px_90px_-40px_rgba(16,45,80,0.65)] ${
        compact ? "w-[268px]" : "w-[300px]"
      }`}
    >
      <div className="absolute left-1/2 top-[18px] z-20 h-[22px] w-[92px] -translate-x-1/2 rounded-full bg-[#0d1b2a]" />
      <div className={`relative overflow-hidden rounded-[2.1rem] bg-white ${compact ? "h-[520px]" : "h-[588px]"}`}>
        <div className="flex items-center justify-between px-5 pb-1 pt-3 text-[10px] font-semibold text-ink">
          <span>9:41</span>
          <span className="flex items-center gap-1 text-ink/70">
            <span className="inline-block h-2 w-3 rounded-[2px] border border-current" />
            <span className="inline-block h-2 w-2 rounded-full bg-current" />
          </span>
        </div>
        <div className="relative h-[calc(100%-28px)]">
          <div className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${active === 0 ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-8 scale-[0.97] opacity-0"}`}>
            <CollectScreen key={active === 0 ? "on" : "off"} />
          </div>
          <div className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${active === 1 ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-8 scale-[0.97] opacity-0"}`}>
            <OwnerScreen key={active === 1 ? "on" : "off"} />
          </div>
          <div className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${active === 2 ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-8 scale-[0.97] opacity-0"}`}>
            <TenantScreen key={active === 2 ? "on" : "off"} />
          </div>
        </div>
      </div>
    </div>
  );
}

function CollectScreen() {
  return (
    <div className="flex h-full flex-col px-5 pb-5 pt-2">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Sunrise Court · Flat 1B</p>
      <h3 className="mt-1 font-display text-[19px] font-bold text-ink">December rent</h3>
      <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#1B5DA6] to-[#102D50] p-4 text-white">
        <p className="text-[10px] uppercase tracking-[0.14em] text-white/60">Amount due</p>
        <p className="mt-1 font-display text-[30px] font-bold">₦150,000</p>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-white/10 px-3 py-2">
          <span className="text-[11px] text-white/70">Rent period</span>
          <span className="text-[11px] font-semibold">Dec 2026</span>
        </div>
      </div>
      <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">How are you paying?</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {["Transfer", "Card", "Cash"].map((method, index) => (
          <span
            key={method}
            className={`rounded-lg py-2 text-center text-[10px] font-semibold ${
              index === 0 ? "bg-[#EAF2FB] text-brand ring-1 ring-brand/30" : "bg-paper text-muted"
            }`}
          >
            {method}
          </span>
        ))}
      </div>
      <div className="mt-4 space-y-2.5">
        {[
          { label: "Transfer sent", done: true },
          { label: "Confirmed by Haven", done: true },
          { label: "Receipt issued", done: false },
        ].map((row, index) => (
          <div
            key={row.label}
            className="tour-row flex items-center gap-2.5"
            style={{ animationDelay: `${index * 130 + 120}ms` }}
          >
            {row.done ? (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#DCEFE5] text-forest">
                <CheckCircle2 size={12} />
              </span>
            ) : (
              <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-[#EAF2FB] text-brand">
                <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-3 w-3 rounded-full bg-brand/30" />
                <CheckCircle2 size={12} className="relative" />
              </span>
            )}
            <span className="text-[11px] font-medium text-ink">{row.label}</span>
          </div>
        ))}
      </div>
      <button
        type="button"
        tabIndex={-1}
        className="relative mt-auto flex h-10 items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-brand text-[12px] font-semibold text-white"
      >
        <span className="tour-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/25 blur-md" aria-hidden="true" />
        Pay ₦150,000 <ArrowRight size={13} />
      </button>
      <p className="mt-2 text-center text-[9px] text-muted">Payments are confirmed and receipted automatically</p>
    </div>
  );
}

function OwnerScreen() {
  const bars = [42, 55, 48, 66, 58, 72, 64, 80, 70, 86, 62, 38];
  return (
    <div className="flex h-full flex-col px-4 pb-4 pt-2">
      <p className="text-[10px] text-muted">Good evening, Ngozi.</p>
      <div className="mt-3 rounded-2xl bg-gradient-to-br from-[#1B5DA6] to-[#102D50] p-4 text-white">
        <p className="text-[10px] uppercase tracking-[0.14em] text-white/60">December · rent collected</p>
        <p className="mt-1 font-display text-[24px] font-bold">₦1,640,000</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
          <div className="tour-fill h-full w-[32%] rounded-full bg-[#B9DCFF]" />
        </div>
        <p className="mt-1.5 text-[9px] text-white/60">32% of ₦5,170,000 expected</p>
      </div>
      <div className="mt-4 flex h-[74px] items-end gap-1.5">
        {bars.map((height, index) => (
          <span
            key={index}
            className={`tour-bar-live flex-1 rounded-t-[3px] ${index === 11 ? "bg-[#B9DCFF]" : "bg-brand/70"}`}
            style={{ height: `${height}%`, animationDelay: `${index * 40}ms, ${index * 40}ms` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[8px] text-muted">
        <span>FEB</span>
        <span>DEC</span>
      </div>
      <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Landlord settlements</p>
      <div className="mt-2 space-y-2">
        {[
          { name: "Mrs. Folake Ajayi", amount: "₦446,500", state: "Pending", tone: "bg-amber-soft text-amber" },
          { name: "Chief Adebayo Okonkwo", amount: "₦1.03M", state: "Paid", tone: "bg-mint text-forest" },
        ].map((row) => (
          <div key={row.name} className="flex items-center justify-between rounded-xl border border-line/80 px-2.5 py-2">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold text-ink">{row.name}</p>
              <p className="text-[9px] text-muted">Net payable</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-semibold text-ink">{row.amount}</p>
              <span className={`mt-0.5 inline-flex rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${row.tone}`}>
                {row.state}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-auto flex items-center gap-1.5 rounded-lg bg-[#FDF3E3] px-2.5 py-2 text-[9px] font-medium text-amber">
        <Banknote size={11} /> ₦864,500 carry-over from November is tracked
      </div>
    </div>
  );
}

function TenantScreen() {
  return (
    <div className="flex h-full flex-col px-4 pb-4 pt-2">
      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">Sunrise Court · Flat 1B</p>
      <p className="mt-1 font-display text-[17px] font-bold text-ink">Good evening, Emeka.</p>
      <div className="mt-3 rounded-2xl bg-gradient-to-br from-[#1B5DA6] to-[#102D50] p-4 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[9px] uppercase tracking-[0.14em] text-white/60">December rent</p>
            <p className="mt-1 font-display text-[24px] font-bold">₦0 due</p>
          </div>
          <span className="tour-pop inline-flex items-center gap-1 rounded-full bg-[#B9DCFF] px-2 py-1 text-[9px] font-bold text-navy">
            <CheckCircle2 size={10} /> Paid
          </span>
        </div>
        <p className="mt-2 text-[9px] text-white/60">Settled for December 2026 rent</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {[
          { label: "Paid on Haven", value: "₦1.6M" },
          { label: "On-time", value: "91%" },
        ].map((tile) => (
          <div key={tile.label} className="rounded-xl border border-line/80 px-2.5 py-2">
            <p className="text-[8px] uppercase tracking-[0.12em] text-muted">{tile.label}</p>
            <p className="mt-0.5 text-[13px] font-bold text-ink">{tile.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Recent receipts</p>
      <div className="mt-2 space-y-1.5">
        {[
          { amount: "₦150,000", date: "03 Dec · December rent" },
          { amount: "₦150,000", date: "05 Nov · November rent" },
          { amount: "₦150,000", date: "05 Oct · October rent" },
        ].map((row, index) => (
          <div
            key={row.date}
            className="tour-row flex items-center gap-2 rounded-xl border border-line/70 px-2.5 py-2"
            style={{ animationDelay: `${index * 140 + 150}ms` }}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-mint text-forest">
              <ReceiptText size={11} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold text-ink">{row.amount}</p>
              <p className="truncate text-[8px] text-muted">{row.date}</p>
            </div>
            <ArrowUpRight size={11} className="text-faint" />
          </div>
        ))}
      </div>
      <div className="mt-auto flex items-center justify-between rounded-xl bg-paper px-2.5 py-2.5">
        <div>
          <p className="text-[10px] font-semibold text-ink">Repairs</p>
          <p className="text-[8px] text-muted">Nothing reported yet</p>
        </div>
        <span className="rounded-lg bg-white px-2 py-1 text-[9px] font-semibold text-brand ring-1 ring-line">Report</span>
      </div>
    </div>
  );
}

function HeroMockup() {
  const bars = [46, 60, 52, 70, 62, 76, 68, 84, 74, 90, 66, 40];
  return (
    <div className="relative mx-auto w-full max-w-[620px]">
      <div className="tour-rise overflow-hidden rounded-[1.6rem] border border-white/60 bg-white/95 shadow-[0_50px_100px_-40px_rgba(16,45,80,0.55)] backdrop-blur">
        <div className="flex items-center gap-2 border-b border-line/70 px-4 py-2.5">
          <span className="h-2 w-2 rounded-full bg-[#FF6B6B]" />
          <span className="h-2 w-2 rounded-full bg-[#F7C948]" />
          <span className="h-2 w-2 rounded-full bg-[#4CC38A]" />
          <span className="ml-2 flex-1 truncate rounded-md bg-paper px-2.5 py-1 text-[9px] text-muted">
            haven.ng/app/dashboard
          </span>
          <span className="chip inline-flex items-center gap-1.5 bg-mint text-forest">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-forest/70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-forest" />
            </span>
            Live
          </span>
        </div>
        <div className="p-4 text-ink sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">December 2026</p>
              <p className="mt-0.5 font-display text-[17px] font-bold sm:text-[19px]">Good evening, Ngozi.</p>
            </div>
            <span className="hidden rounded-lg border border-line px-2 py-1 text-[9px] font-semibold text-muted sm:inline">
              This month
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="col-span-3 rounded-xl bg-gradient-to-br from-[#1B5DA6] to-[#102D50] px-3.5 py-3 text-white sm:col-span-1">
              <p className="text-[9px] uppercase tracking-[0.12em] text-white/60">Rent collected</p>
              <p className="mt-1 font-display text-[20px] font-bold">₦1.64M</p>
            </div>
            <div className="rounded-xl border border-line/80 px-3 py-2.5">
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted">Still to pay</p>
              <p className="mt-1 font-display text-[17px] font-bold">₦1.56M</p>
            </div>
            <div className="rounded-xl border border-line/80 px-3 py-2.5">
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted">Occupancy</p>
              <p className="mt-1 font-display text-[17px] font-bold">91%</p>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-line/80 p-3">
            <div className="flex items-center justify-between">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">Collection trend</p>
              <p className="text-[9px] text-muted">Feb — Dec</p>
            </div>
            <div className="mt-2 flex h-[62px] items-end gap-1 sm:gap-1.5">
              {bars.map((height, index) => (
                <span
                  key={index}
                  className={`tour-bar-live flex-1 rounded-t-[3px] ${index === 11 ? "bg-[#B9DCFF]" : "bg-brand/75"}`}
                  style={{ height: `${height}%`, animationDelay: `${index * 50}ms, ${index * 50}ms` }}
                />
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-paper px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-[0.12em] text-muted">Settlements · December</p>
              <p className="truncate text-[11px] font-semibold">7 landlords · ₦1.56M still to pay</p>
            </div>
            <span className="flex shrink-0 items-center gap-1 rounded-lg bg-brand px-2.5 py-1.5 text-[9px] font-semibold text-white">
              <Wallet size={10} /> Open
            </span>
          </div>
        </div>
      </div>

      <div className="tour-float absolute -bottom-10 left-8 hidden rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-xl sm:block">
        <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-muted">Receipt</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-ink">
          <ShieldCheck size={12} className="text-forest" /> HVN-2026-NJEBZ5 verified
        </p>
      </div>
      <div
        className="tour-float absolute -top-12 right-8 hidden rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-xl sm:block"
        style={{ animationDelay: "1.2s" }}
      >
        <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-muted">Payout recorded</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-ink">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-forest/70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-forest" />
          </span>
          ₦10.3M · Chief Adebayo
        </p>
      </div>
    </div>
  );
}

export function MarketingTourPage() {
  usePageMeta({
    title: "Haven product tour — rent, receipts and payouts in motion",
    description:
      "A 30-second look at Haven: tenants pay and get verified receipts, landlords see collected rent and settlements, and agents keep every statement in one place.",
    path: "/tour",
  });
  useReveal();
  const { trackRef, progress } = useWalkthroughProgress();
  const parallaxRef = useParallax(0.07, 110);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const anchor = window.innerHeight * 0.45;
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      stepRefs.current.forEach((element, index) => {
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const distance = Math.abs((rect.top + rect.bottom) / 2 - anchor);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = index;
        }
      });
      setActiveStep(best);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="overflow-x-clip">
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,#E8F2FC_0%,#F5F6F3_58%,#EAF3ED_100%)]">
        <div className="tour-drift pointer-events-none absolute -left-24 top-10 h-[420px] w-[420px] rounded-full bg-[#174F8F]/10 blur-3xl" aria-hidden="true" />
        <div className="tour-drift-slow pointer-events-none absolute -right-28 top-40 h-[460px] w-[460px] rounded-full bg-[#B9DCFF]/60 blur-3xl" aria-hidden="true" />
        <div className="tour-drift pointer-events-none absolute bottom-0 left-1/3 h-[300px] w-[300px] rounded-full bg-[#DCEFE5]/80 blur-3xl" aria-hidden="true" style={{ animationDelay: "-6s" }} />
        <div className="pointer-events-none absolute right-[12%] top-[46%] hidden h-[440px] w-[440px] rounded-full border border-brand/10 sm:block [mask-image:radial-gradient(circle,transparent_55%,black_65%)]" aria-hidden="true">
          <div className="tour-spin-slow h-full w-full rounded-full border-t-2 border-brand/25" />
        </div>

        <div className="relative mx-auto max-w-6xl px-5 pb-0 pt-14 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="tour-rise inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/80 px-3.5 py-1.5 text-[11px] font-semibold text-brand shadow-sm backdrop-blur">
              <Sparkles size={13} /> Haven product tour
            </p>
            <h1 className="tour-rise mt-5 font-display text-[40px] font-bold leading-[1.04] tracking-[-0.035em] text-navy sm:text-[62px]" style={{ animationDelay: "80ms" }}>
              Rent Has A Story.
              <br />
              It’s Time To{" "}
              <span className="relative inline-block px-2">
                <span className="tour-marker absolute inset-0 -rotate-[1.5deg] overflow-hidden rounded-lg bg-brand" aria-hidden="true">
                  <span className="tour-sheen absolute inset-y-0 left-0 w-1/3 bg-white/20 blur-md" />
                </span>
                <span className="relative text-white">See It.</span>
              </span>
            </h1>
            <p className="tour-rise mx-auto mt-5 max-w-xl text-[15px] leading-7 text-muted sm:text-[16px]" style={{ animationDelay: "160ms" }}>
              Haven turns rent collection, agent fees and landlord payouts into one clear picture — so landlords, agents
              and tenants finally see the same numbers.
            </p>
            <div className="tour-rise mt-7 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: "240ms" }}>
              <a
                href="#walkthrough"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-[14px] font-semibold text-white shadow-[0_16px_40px_-18px_rgba(23,79,143,0.8)] transition hover:bg-brand-600"
              >
                <Play size={15} /> Watch it in motion
              </a>
              <Link
                to="/login?mode=signup"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-navy/15 bg-white/70 px-6 text-[14px] font-semibold text-navy backdrop-blur transition hover:bg-white"
              >
                Start free <ArrowRight size={15} />
              </Link>
            </div>
            <ul className="tour-rise mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-muted" style={{ animationDelay: "320ms" }}>
              {["Naira-first", "No card required", "Works on any phone"].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 size={12} className="text-forest" /> {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="tour-rise relative mx-auto mt-12 max-w-[820px] px-2 sm:mt-14" style={{ animationDelay: "380ms" }}>
            <div ref={parallaxRef} className="will-change-transform">
              <HeroMockup />
            </div>
          </div>
          <div className="flex justify-center pb-10 pt-8 text-muted" aria-hidden="true">
            <span className="tour-bob inline-flex h-10 w-6 items-start justify-center rounded-full border border-muted/30 p-1.5">
              <span className="h-2 w-1 rounded-full bg-muted/60" />
            </span>
          </div>
        </div>
      </section>

      <section aria-label="What Haven handles" className="relative overflow-hidden bg-[#102D50] py-3.5">
        <div className="tour-marquee-wrap flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_7%,black_93%,transparent)]">
          <div className="tour-marquee flex w-max shrink-0 items-center gap-9 pr-9">
            {[...Array(2)].flatMap((_, copy) =>
              [
                "Bank transfer confirmed",
                "Verified receipt issued",
                "₦10.3M payout recorded",
                "WhatsApp reminder delivered",
                "Owner statement printed",
                "Repair routed to the caretaker",
                "Carry-over tracked to the naira",
              ].map((phrase) => (
                <span key={`${copy}-${phrase}`} className="flex items-center gap-9 text-[12px] font-medium tracking-wide text-white/65">
                  <span className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B9DCFF]" />
                    {phrase}
                  </span>
                </span>
              )),
            )}
          </div>
        </div>
      </section>

      <section id="walkthrough" className="scroll-mt-20 bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:py-20">
          <div className="max-w-2xl" data-reveal>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">How Haven works</p>
            <h2 className="mt-2 font-display text-[30px] font-bold tracking-[-0.02em] text-navy sm:text-[40px]">
              From a tenant’s transfer to a landlord’s payout.
            </h2>
            <p className="mt-3 max-w-xl text-[14px] leading-7 text-muted">
              Scroll through the rent cycle. Each step is a screen your team actually uses.
            </p>
          </div>

          <div ref={trackRef} className="mt-10 grid gap-6 lg:mt-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12">
            <div className="hidden lg:block">
              <div className="sticky top-24 flex flex-col items-center gap-5 rounded-[2rem] border border-line/70 bg-white px-6 py-8 shadow-[0_30px_60px_-40px_rgba(16,45,80,0.4)]">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                  <Smartphone size={13} /> Step {steps[activeStep].number} / 03
                </div>
                <PhoneFrame active={activeStep} />
                <div className="w-[240px]">
                  <div className="h-1 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-brand transition-[width] duration-300"
                      style={{ width: `${Math.max(8, progress * 100)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-center text-[11px] text-muted">{steps[activeStep].title}</p>
                </div>
              </div>
            </div>

            <div className="lg:pb-[42vh]">
              {steps.map((step, index) => (
                <div
                  key={step.key}
                  ref={(node) => {
                    stepRefs.current[index] = node;
                  }}
                  data-step={index}
                  className="flex min-h-0 flex-col justify-center border-b border-line/70 py-10 last:border-b-0 lg:min-h-[62vh] lg:py-8"
                >
                  <div
                    className={`transition-opacity duration-500 ${
                      index === activeStep ? "lg:opacity-100" : "lg:opacity-55"
                    }`}
                  >
                    <div className="flex items-center gap-3" data-reveal>
                      <span
                        key={`${index}-${index === activeStep}`}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl font-display text-[13px] font-bold transition-colors ${
                          index === activeStep ? "tour-pop bg-brand text-white" : "bg-[#EAF2FB] text-brand"
                        }`}
                      >
                        {step.number}
                      </span>
                      <h3 className="font-display text-[24px] font-bold tracking-[-0.02em] text-navy sm:text-[28px]">
                        {step.title}
                      </h3>
                    </div>
                    <p className="mt-4 max-w-lg text-[14px] leading-7 text-muted" data-reveal>
                      {step.copy}
                    </p>
                    <ul className="mt-5 space-y-2" data-reveal>
                      {step.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-center gap-2 text-[13px] font-medium text-ink">
                          <CheckCircle2 size={14} className="shrink-0 text-forest" /> {bullet}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-6 lg:hidden">
                      <PhoneFrame active={index} compact />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] text-white">
        <div className="tour-drift-slow pointer-events-none absolute -left-24 top-0 h-[380px] w-[380px] rounded-full bg-[#B9DCFF]/10 blur-3xl" aria-hidden="true" />
        <div className="tour-sheen pointer-events-none absolute -inset-y-10 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between" data-reveal>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">Proof, not promises</p>
              <h2 className="mt-2 max-w-xl font-display text-[28px] font-bold tracking-[-0.02em] sm:text-[36px]">
                Real numbers from the Haven demo workspace.
              </h2>
            </div>
            <p className="text-[12px] text-white/50">Feb — Dec 2026 · 7 landlords · 29 tenancies</p>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: "Lifetime rent collected", value: 52.8, prefix: "₦", suffix: "M", decimals: 1 },
              { label: "Rent settled", value: 99, suffix: "%" },
              { label: "Months of records", value: 11 },
              { label: "Portfolios on the board", value: 7 },
            ].map((stat, index) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-white/[0.07] px-5 py-5 ring-1 ring-white/10"
                data-reveal
                style={{ transitionDelay: `${index * 90}ms` }}
              >
                <dd className="font-display text-[32px] font-bold tracking-[-0.03em] text-[#B9DCFF]">
                  <CountUp to={stat.value} prefix={stat.prefix} suffix={stat.suffix} decimals={stat.decimals} />
                </dd>
                <dt className="mt-1 text-[12px] text-white/55">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="max-w-2xl" data-reveal>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Everything in one workspace</p>
            <h2 className="mt-2 font-display text-[30px] font-bold tracking-[-0.02em] text-navy sm:text-[40px]">
              Built for the whole rent cycle.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "Receipts that verify",
                copy: "Every receipt carries a reference anyone can check against the live app.",
              },
              {
                icon: Wallet,
                title: "Settlements per landlord",
                copy: "Collected, 5% fee, net payable and carry-over — marked paid and undoable.",
              },
              {
                icon: FileCheck2,
                title: "Statements ready to share",
                copy: "Owner and agent statements print to a clean page or save as PDF.",
              },
              {
                icon: Wrench,
                title: "Repairs that stay tracked",
                copy: "Tenant complaints route to the caretaker with a visible status.",
              },
              {
                icon: BellRing,
                title: "Reminders that go out",
                copy: "Rent reminders over WhatsApp, SMS and email, with a delivery record.",
              },
              {
                icon: Building2,
                title: "Every house, every unit",
                copy: "Drill from portfolio to house to apartment to tenant without losing your place.",
              },
            ].map((feature, index) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-line/70 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-brand/25 hover:shadow-[0_24px_40px_-30px_rgba(16,45,80,0.45)]"
                data-reveal
                style={{ transitionDelay: `${index * 40}ms` }}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand transition duration-300 group-hover:-rotate-6 group-hover:scale-110 group-hover:bg-brand group-hover:text-white">
                  <feature.icon size={19} />
                </span>
                <h3 className="mt-4 font-display text-[17px] font-bold text-ink">{feature.title}</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted">{feature.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line/70 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:py-20 lg:grid-cols-[0.8fr_1.2fr]">
          <div data-reveal>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Questions, answered</p>
            <h2 className="mt-2 font-display text-[30px] font-bold tracking-[-0.02em] text-navy sm:text-[36px]">
              The things landlords ask first.
            </h2>
            <p className="mt-3 max-w-sm text-[14px] leading-7 text-muted">
              Still curious? <Link to="/contact" className="font-semibold text-brand hover:underline">Talk to the Haven team</Link>.
            </p>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-2xl border border-line/80 bg-paper/60 px-5 py-4 transition open:bg-white open:shadow-[0_18px_40px_-30px_rgba(16,45,80,0.35)]"
                data-reveal
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <ChevronDown size={17} className="shrink-0 text-muted transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-[13px] leading-6 text-muted">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-6 py-12 text-white sm:px-12 sm:py-16" data-reveal>
            <div className="tour-drift pointer-events-none absolute -right-20 -top-24 h-[320px] w-[320px] rounded-full bg-[#B9DCFF]/20 blur-3xl" aria-hidden="true" />
            <div className="tour-sheen pointer-events-none absolute -inset-y-10 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent" aria-hidden="true" />
            <div className="relative max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">Your next rent cycle</p>
              <h2 className="mt-3 font-display text-[30px] font-bold leading-tight tracking-[-0.02em] sm:text-[40px]">
                Run it once on Haven. Then never chase a receipt again.
              </h2>
              <p className="mt-4 text-[14px] leading-7 text-white/65">
                Set up your workspace in minutes. Record your first payment, hand the tenant their portal and watch the
                settlements line up.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/login?mode=signup" className="relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-xl bg-white px-6 text-[14px] font-semibold text-navy transition hover:bg-white/90">
                  <span className="tour-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-brand/10 blur-md" aria-hidden="true" />
                  Create a workspace <ArrowRight size={15} />
                </Link>
                <Link to="/pricing" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/25 px-6 text-[14px] font-semibold text-white transition hover:bg-white/10">
                  See pricing
                </Link>
              </div>
            </div>
            <div className="pointer-events-none absolute -bottom-24 right-2 hidden w-[260px] rotate-6 sm:block lg:right-10" aria-hidden="true">
              <div className="tour-float rounded-[2rem] border border-white/20 bg-white/10 p-3 backdrop-blur" style={{ animationDelay: "0.8s" }}>
                <div className="rounded-[1.4rem] bg-white p-4 text-ink shadow-2xl">
                  <p className="text-[9px] uppercase tracking-[0.12em] text-muted">Settlement</p>
                  <p className="mt-1 text-[11px] font-semibold">Mrs. Folake Ajayi</p>
                  <p className="mt-3 text-[10px] uppercase tracking-[0.1em] text-muted">Net payable</p>
                  <p className="font-display text-[20px] font-bold">₦446,500</p>
                  <span className="mt-2 inline-flex rounded-full bg-mint px-2 py-1 text-[9px] font-semibold text-forest">
                    Paid · 03 Dec
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
