import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Landmark,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import { Logo } from "./ui";

function RoleLinks({ dark = false }: { dark?: boolean }) {
  const base = dark ? "text-white/70 hover:text-white" : "text-muted hover:text-ink";
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-medium ${base}`}>
      <Link to="/login?mode=signup&role=landlord" className="underline-offset-4 hover:underline">
        I'm a landlord
      </Link>
      <span aria-hidden className={dark ? "text-white/20" : "text-line"}>·</span>
      <Link to="/tenant/signup" className="underline-offset-4 hover:underline">
        I'm a tenant
      </Link>
      <span aria-hidden className={dark ? "text-white/20" : "text-line"}>·</span>
      <Link to="/login?mode=signup&role=agent" className="underline-offset-4 hover:underline">
        I'm an agent
      </Link>
    </div>
  );
}

function BoardRows() {
  const rows = [
    { initials: "YA", name: "Yemi Alade", unit: "Sunrise Court · 4A", amount: "₦170,000", state: "Paid" },
    { initials: "TB", name: "Tunde Balogun", unit: "Palm View · 2A", amount: "₦200,000", state: "Overdue" },
    { initials: "IN", name: "Ifeoma Nwosu", unit: "Ocean Crest · 3A", amount: "₦240,000", state: "Due soon" },
  ];

  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div key={row.name} className="flex items-center gap-2.5 rounded-xl border border-line/70 px-2.5 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E7EEF7] text-[9px] font-bold text-[#174F8F]">
            {row.initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold">{row.name}</p>
            <p className="truncate text-[9px] text-muted">{row.unit}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold">{row.amount}</p>
            <p
              className={
                row.state === "Paid"
                  ? "text-[9px] font-semibold text-forest"
                  : row.state === "Overdue"
                    ? "text-[9px] font-semibold text-danger"
                    : "text-[9px] font-semibold text-amber"
              }
            >
              {row.state}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function EstateBackdrop() {
  const windows: { x: number; y: number }[] = [];
  for (const row of [0, 1, 2]) {
    for (const col of [0, 1, 2, 3, 4, 5]) {
      windows.push({ x: 812 + col * 52, y: 172 + row * 78 });
    }
  }

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[420px] overflow-hidden sm:h-[520px]"
    >
      <svg
        viewBox="0 0 1440 460"
        preserveAspectRatio="xMidYMax slice"
        className="h-full w-full"
        fill="none"
      >
        <circle cx="1215" cy="96" r="54" fill="#B9DCFF" fillOpacity="0.55" />

        {/* left wing */}
        <rect x="332" y="262" width="308" height="168" rx="6" fill="#D2E0EF" />
        <rect x="322" y="250" width="328" height="16" rx="4" fill="#174F8F" fillOpacity="0.22" />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={`lw-${i}`} x={356 + i * 56} y={292} width={30} height={40} rx="4" fill="#FFFFFF" stroke="#174F8F" strokeOpacity="0.16" />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={`lw2-${i}`} x={356 + i * 56} y={358} width={30} height={40} rx="4" fill="#FFFFFF" stroke="#174F8F" strokeOpacity="0.16" />
        ))}

        {/* main block */}
        <rect x="800" y="158" width="344" height="272" rx="6" fill="#C3D5E9" />
        <rect x="790" y="144" width="364" height="18" rx="4" fill="#174F8F" fillOpacity="0.24" />
        <rect x="906" y="158" width="4" height="272" fill="#174F8F" fillOpacity="0.08" />
        <rect x="1038" y="158" width="4" height="272" fill="#174F8F" fillOpacity="0.08" />
        {windows.map((win) => (
          <rect
            key={`mw-${win.x}-${win.y}`}
            x={win.x}
            y={win.y}
            width={30}
            height={42}
            rx="4"
            fill="#FFFFFF"
            stroke="#174F8F"
            strokeOpacity="0.18"
          />
        ))}
        <rect x="930" y="366" width="44" height="64" rx="4" fill="#174F8F" fillOpacity="0.16" />

        {/* right wing */}
        <rect x="1156" y="300" width="196" height="130" rx="6" fill="#D2E0EF" />
        <rect x="1146" y="288" width="216" height="16" rx="4" fill="#174F8F" fillOpacity="0.22" />
        {[0, 1, 2].map((i) => (
          <rect key={`rw-${i}`} x={1180 + i * 54} y={328} width={30} height={38} rx="4" fill="#FFFFFF" stroke="#174F8F" strokeOpacity="0.16" />
        ))}

        {/* trees and ground */}
        <circle cx="262" cy="236" r="34" fill="#2F7D5F" fillOpacity="0.16" />
        <circle cx="296" cy="258" r="24" fill="#2F7D5F" fillOpacity="0.13" />
        <rect x="270" y="258" width="6" height="40" rx="3" fill="#174F8F" fillOpacity="0.18" />
        <circle cx="1380" cy="268" r="30" fill="#2F7D5F" fillOpacity="0.16" />
        <rect x="1376" y="292" width="6" height="34" rx="3" fill="#174F8F" fillOpacity="0.18" />
        <path d="M96 430H1356" stroke="#174F8F" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function HeroOptionA() {
  return (
    <section className="relative overflow-hidden bg-paper">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(65%_60%_at_50%_0%,#E7EEF7_0%,rgba(245,246,243,0)_72%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-40 h-64 w-64 rounded-full bg-mint/60 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 top-24 h-64 w-64 rounded-full bg-lime/50 blur-3xl"
      />

      <EstateBackdrop />

      <div className="relative mx-auto max-w-5xl px-5 pb-16 pt-12 text-center sm:pb-24 sm:pt-20">
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-[12px] font-semibold text-muted shadow-[0_1px_0_rgba(16,45,80,0.04)]">
          <span className="h-1.5 w-1.5 rounded-full bg-forest" aria-hidden />
          For landlords, tenants and agents
        </p>

        <h1 className="mx-auto mt-6 max-w-3xl font-display text-[42px] font-bold leading-[1.02] tracking-[-0.04em] text-ink sm:text-[68px]">
          Proof that rent
          <br className="hidden sm:block" /> was paid.
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-7 text-muted sm:text-[17px] sm:leading-8">
          Haven keeps one rent record for the landlord, the tenant and the agent — so the board, the
          receipt and the statement always agree.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/login?mode=signup" className="btn-primary h-12 px-6 text-[14px]">
            Create a free account <ArrowRight size={16} />
          </Link>
          <Link
            to="/features"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-white px-6 text-[14px] font-semibold text-ink transition hover:bg-paper"
          >
            See how it works
          </Link>
        </div>

        <div className="mt-5 flex justify-center">
          <RoleLinks />
        </div>

        <div className="relative mx-auto mt-12 w-full max-w-[420px] sm:mt-16">
          <div aria-hidden className="absolute inset-0 -rotate-2 rounded-[1.75rem] bg-mint" />
          <div aria-hidden className="absolute inset-0 rotate-1 rounded-[1.75rem] border border-line bg-white/60" />

          <div className="relative overflow-hidden rounded-[1.5rem] border border-line bg-white text-left shadow-[0_40px_90px_-50px_rgba(16,45,80,0.55)]">
            <div className="flex items-center justify-between bg-navy px-5 py-4 text-white">
              <Logo tone="dark" size="sm" />
              <div className="text-right">
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/50">Receipt</p>
                <p className="text-[11px] font-semibold">HVN-2026-TVC7RG</p>
              </div>
            </div>

            <div className="px-5 py-5">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8F3ED] px-2.5 py-1 text-[10px] font-semibold text-[#226B4F]">
                <CheckCircle2 size={12} /> Verified by Haven
              </span>
              <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Amount received
              </p>
              <p className="mt-0.5 font-display text-[34px] font-bold tracking-[-0.02em]">₦170,000</p>
              <p className="mt-1 text-[12px] text-muted">27 Nov 2026 · bank transfer · November rent</p>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-dashed border-line pt-4 text-[11px]">
                <div>
                  <dt className="uppercase tracking-[0.1em] text-muted">Tenant</dt>
                  <dd className="mt-0.5 font-medium">Yemi Alade</dd>
                </div>
                <div>
                  <dt className="uppercase tracking-[0.1em] text-muted">Unit</dt>
                  <dd className="mt-0.5 font-medium">Sunrise Court · 4A</dd>
                </div>
              </dl>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-paper px-3 py-2.5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">Public check</p>
                <p className="truncate text-[11px] font-semibold text-brand">haven.ng/r/HVN-2026-TVC7RG</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BuildingBackdrop() {
  const windows: { x: number; y: number; lit: boolean }[] = [];
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      windows.push({ x: 192 + col * 55, y: 156 + row * 62, lit: (row + col) % 4 === 0 });
    }
  }

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-1/2 w-[560px] max-w-none -translate-x-1/2 -translate-y-[52%] opacity-95 sm:w-[640px]"
    >
      <svg viewBox="0 0 640 620" fill="none" className="h-auto w-full">
        <defs>
          <linearGradient id="c-facade" x1="170" y1="120" x2="470" y2="570" gradientUnits="userSpaceOnUse">
            <stop stopColor="#EAF2FA" />
            <stop offset="1" stopColor="#C3D7EC" />
          </linearGradient>
          <linearGradient id="c-wing" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#D7E5F3" />
            <stop offset="1" stopColor="#B7CDE4" />
          </linearGradient>
          <radialGradient id="c-glow" cx="0.5" cy="0.45" r="0.5">
            <stop stopColor="#B9DCFF" stopOpacity="0.28" />
            <stop offset="1" stopColor="#B9DCFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="320" cy="300" r="290" fill="url(#c-glow)" />
        <ellipse cx="324" cy="586" rx="286" ry="24" fill="#04101F" fillOpacity="0.55" />

        {/* left wing */}
        <rect x="62" y="322" width="122" height="264" rx="7" fill="url(#c-wing)" />
        <rect x="52" y="308" width="142" height="16" rx="4" fill="#174F8F" fillOpacity="0.55" />
        {[0, 1, 2].flatMap((row) =>
          [0, 1].map((col) => (
            <rect
              key={`cw-${row}-${col}`}
              x={84 + col * 50}
              y={342 + row * 68}
              width={30}
              height={42}
              rx="3"
              fill="#F8FBFF"
              fillOpacity="0.9"
              stroke="#174F8F"
              strokeOpacity="0.3"
            />
          )),
        )}

        {/* right wing */}
        <rect x="456" y="392" width="122" height="194" rx="7" fill="url(#c-wing)" />
        <rect x="446" y="378" width="142" height="16" rx="4" fill="#174F8F" fillOpacity="0.55" />
        {[0, 1].flatMap((row) =>
          [0, 1].map((col) => (
            <rect
              key={`rw-${row}-${col}`}
              x={478 + col * 50}
              y={412 + row * 66}
              width={30}
              height={40}
              rx="3"
              fill="#F8FBFF"
              fillOpacity="0.9"
              stroke="#174F8F"
              strokeOpacity="0.3"
            />
          )),
        )}

        {/* rooftop penthouse */}
        <rect x="232" y="60" width="176" height="52" rx="6" fill="#CFE1F2" />
        <rect x="218" y="46" width="204" height="16" rx="4" fill="#174F8F" fillOpacity="0.6" />
        <rect x="286" y="76" width="68" height="20" rx="3" fill="#174F8F" fillOpacity="0.3" />
        <path d="M404 46V22" stroke="#B9DCFF" strokeWidth="3" strokeLinecap="round" />
        <circle cx="404" cy="18" r="5" fill="#B9DCFF" />

        {/* main tower */}
        <rect x="170" y="112" width="300" height="474" rx="8" fill="url(#c-facade)" />
        <rect x="156" y="92" width="328" height="22" rx="5" fill="#174F8F" fillOpacity="0.65" />
        <rect x="248" y="112" width="10" height="474" fill="#B9CEE6" fillOpacity="0.7" />
        <rect x="382" y="112" width="10" height="474" fill="#B9CEE6" fillOpacity="0.7" />

        {windows.map((win) => (
          <g key={`mw-${win.x}-${win.y}`}>
            <rect
              x={win.x}
              y={win.y}
              width={36}
              height={40}
              rx="3"
              fill={win.lit ? "#FFF7E2" : "#F8FBFF"}
              fillOpacity={win.lit ? 0.98 : 0.9}
              stroke="#174F8F"
              strokeOpacity="0.3"
            />
            <rect x={win.x} y={win.y + 24} width={36} height={16} rx="2" fill="#174F8F" fillOpacity="0.08" />
          </g>
        ))}

        {/* balcony ledges */}
        {[206, 330, 454].map((y) => (
          <g key={`bal-${y}`}>
            <rect x={176} y={y} width={288} height={7} rx="3" fill="#174F8F" fillOpacity="0.35" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect key={`rail-${y}-${i}`} x={188 + i * 35} y={y - 14} width={2.5} height={14} fill="#174F8F" fillOpacity="0.22" />
            ))}
          </g>
        ))}

        {/* entrance */}
        <rect x="286" y="488" width="68" height="98" rx="4" fill="#174F8F" fillOpacity="0.85" />
        <rect x="274" y="476" width="92" height="12" rx="3" fill="#2F7D5F" fillOpacity="0.9" />
        <rect x="318" y="514" width="4" height="46" fill="#B9DCFF" fillOpacity="0.7" />
        <rect x="270" y="586" width="100" height="8" rx="3" fill="#DCE8F5" fillOpacity="0.7" />
        <rect x="282" y="578" width="76" height="8" rx="3" fill="#DCE8F5" fillOpacity="0.5" />

        {/* landscaping */}
        <circle cx="112" cy="516" r="40" fill="#2F7D5F" fillOpacity="0.55" />
        <circle cx="146" cy="546" r="30" fill="#2F7D5F" fillOpacity="0.45" />
        <circle cx="536" cy="528" r="36" fill="#2F7D5F" fillOpacity="0.5" />
        <rect x="108" y="548" width="7" height="42" rx="3" fill="#174F8F" fillOpacity="0.5" />
        <rect x="532" y="556" width="7" height="34" rx="3" fill="#174F8F" fillOpacity="0.5" />
        {Array.from({ length: 9 }).map((_, i) => (
          <circle key={`hedge-${i}`} cx={198 + i * 30} cy={588} r={13} fill="#2F7D5F" fillOpacity="0.45" />
        ))}
      </svg>
    </div>
  );
}

function SplitHero({ withBuilding = false }: { withBuilding?: boolean }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#B9DCFF]/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 left-1/4 h-[360px] w-[360px] rounded-full bg-[#2F7D5F]/20 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-lime">
            <Users size={13} /> One workspace · Three views
          </p>

          <h1 className="mt-5 max-w-xl font-display text-[38px] font-bold leading-[1.03] tracking-[-0.03em] sm:text-[56px]">
            Every unit.
            <br />
            Every payment.
            <br />
            One board.
          </h1>

          <p className="mt-5 max-w-lg text-[15px] leading-7 text-white/65 sm:text-[16px]">
            Watch rent land, see what is late and close the month with a statement — without a notebook,
            a spreadsheet or a single phone call.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/login?mode=signup"
              className="btn-primary h-12 bg-white px-6 text-[14px] text-navy hover:bg-white/90"
            >
              Get started free <ArrowRight size={16} />
            </Link>
            <Link
              to="/#roles"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/25 px-6 text-[14px] font-semibold text-white transition hover:bg-white/10"
            >
              Pick your role
            </Link>
          </div>

          <div className="mt-6">
            <RoleLinks dark />
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-white/55">
            {[
              { icon: Smartphone, label: "Works on any phone" },
              { icon: ShieldCheck, label: "Naira-first" },
              { icon: ReceiptText, label: "Every receipt verifiable" },
            ].map((item) => (
              <li key={item.label} className="flex items-center gap-1.5">
                <item.icon size={13} className="text-lime" /> {item.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[320px]">
          {withBuilding ? <BuildingBackdrop /> : null}
          <div className="relative z-10 rounded-[2.4rem] border-[7px] border-[#0B1F38] bg-[#0B1F38] p-1 shadow-[0_50px_100px_-40px_rgba(3,12,24,0.9)]">
            <div className="overflow-hidden rounded-[2rem] bg-paper text-ink">
              <div className="bg-navy px-4 pb-5 pt-4 text-white">
                <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.16em] text-white/50">
                  <span>Rent board</span>
                  <span>Dec 2026</span>
                </div>
                <p className="mt-2 font-display text-[26px] font-bold">₦4,430,000</p>
                <p className="text-[10px] text-white/55">collected of ₦5,170,000 expected</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full w-[86%] rounded-full bg-lime" />
                </div>
              </div>

              <div className="px-3 pb-4 pt-3">
                <BoardRows />

                <div className="mt-2 flex items-center justify-between rounded-lg bg-[#E8F3ED] px-2.5 py-2 text-[9px] font-semibold text-[#226B4F]">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 size={10} /> Receipt ready
                  </span>
                  <span>HVN-2026-TVC7RG</span>
                </div>
              </div>

              <div className="flex items-center justify-around border-t border-line bg-white px-3 py-2.5 text-[9px] font-semibold text-muted">
                <span className="flex items-center gap-1 text-brand">
                  <Landmark size={11} /> Board
                </span>
                <span>Payments</span>
                <span>Repairs</span>
                <span>Reports</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


export function HeroOptionB() {
  return <SplitHero />;
}

export function HeroOptionC() {
  return <SplitHero withBuilding />;
}
