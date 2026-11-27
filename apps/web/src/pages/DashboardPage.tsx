import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronRight,
  Clock,
  CreditCard,
  Plus,
  Send,
  Wrench,
} from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { DashboardData } from "../lib/types";
import { naira, timeAgo } from "../lib/format";
import { Avatar, Skeleton, StatusBadge } from "../components/ui";
import type { ShellActions } from "../components/AppShell";

export function DashboardPage() {
  const actions = useOutletContext<ShellActions>();
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<DashboardData>("/dashboard"),
  });
  const [tab, setTab] = useState<"paid" | "dueSoon" | "overdue">("overdue");

  if (isLoading) return <DashboardSkeleton />;
  if (error || !data)
    return (
      <div className="card p-8 text-center">
        <p className="text-[14px] text-muted">Could not load your dashboard. Refresh the page to try again.</p>
      </div>
    );

  const { stats, board } = data;
  const rows = board[tab];
  const tabs = [
    { key: "paid" as const, label: "Paid", count: board.paid.length },
    { key: "dueSoon" as const, label: "Due soon", count: board.dueSoon.length },
    { key: "overdue" as const, label: "Overdue", count: board.overdue.length },
  ];
  const statusCounts = [board.paid.length, board.dueSoon.length, board.overdue.length];

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{data.monthLabel}</p>
          <h1 className="mt-1 font-display text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            Good {greeting()}, {data.greetingName}.
          </h1>
          <p className="mt-1 text-[14px] text-muted">Here is what is happening with your properties today.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[13px] font-medium text-muted sm:inline-flex">
            <Clock size={14} /> This month
          </span>
          <button type="button" className="btn-primary lg:hidden" onClick={() => actions.openRecord()}>
            <Plus size={16} /> Record payment
          </button>
        </div>
      </section>

      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <article className="relative overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-[#1B5DA6] to-[#102D50] p-5 text-white shadow-[0_18px_40px_-24px_rgba(16,45,80,0.8)]">
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-white/70">Rent collected</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/12">
              <CreditCard size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-[-0.02em]">{naira(stats.collectedKobo)}</p>
          <p className="mt-1 text-[12px] text-lime">
            {stats.trendPct === null
              ? "First collection cycle"
              : `${stats.trendPct >= 0 ? "+" : ""}${stats.trendPct}% from last month`}
          </p>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-lime transition-all" style={{ width: `${stats.collectedPct}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-white/60">
            {stats.collectedPct}% of {naira(stats.expectedKobo, { compact: true })} expected
          </p>
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Outstanding</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEECEA] text-danger">
              <Clock size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-[-0.02em] text-ink">
            {naira(stats.outstandingKobo)}
          </p>
          <p className="mt-1 text-[12px] font-medium text-danger">
            {stats.overdueCount} overdue across {board.paid.length + board.dueSoon.length + board.overdue.length} units
          </p>
          <div className="mt-4 flex items-end gap-1.5">
            {statusCounts.map((count, index) => (
              <div
                key={index}
                className={clsx(
                  "w-full rounded-t-md",
                  index === 0 && "bg-[#BFD9C9]",
                  index === 1 && "bg-[#EAD6B4]",
                  index === 2 && "bg-[#E7B4AD]",
                )}
                style={{ height: `${12 + Math.min(count * 7, 44)}px` }}
              />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">Paid · Due soon · Overdue</p>
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Occupancy</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <Building2 size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-[-0.02em] text-ink">
            {stats.occupancyPct}%
          </p>
          <p className="mt-1 text-[12px] text-muted">
            {stats.occupied} occupied of {stats.totalUnits} units
          </p>
          <div className="mt-4 grid grid-cols-9 gap-1">
            {Array.from({ length: stats.totalUnits }).map((_, index) => (
              <span
                key={index}
                className={clsx(
                  "h-2.5 rounded-[3px]",
                  index < stats.occupied ? "bg-[#4E8E70]" : "bg-[#E4E8E2]",
                )}
              />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">{stats.totalUnits - stats.occupied} units vacant</p>
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between">
            <p className="text-[13px] font-medium text-muted">Open repairs</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <Wrench size={17} />
            </span>
          </div>
          <p className="mt-3 font-display text-[30px] font-bold tracking-[-0.02em] text-ink">{stats.openRepairs}</p>
          <p className="mt-1 text-[12px] text-muted">
            {stats.urgentRepairs > 0 ? `${stats.urgentRepairs} urgent needs attention` : "Nothing urgent right now"}
          </p>
          <Link
            to="/app/repairs"
            className="mt-5 inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
          >
            View repair queue <ChevronRight size={14} />
          </Link>
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <article className="card overflow-hidden">
          <div className="flex items-start justify-between px-5 pt-5">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Rent board</h2>
              <p className="text-[12px] text-muted">Track payment status across all units</p>
            </div>
            <Link
              to="/app/payments"
              className="hidden items-center gap-1 text-[12px] font-semibold text-brand hover:underline sm:inline-flex"
            >
              All payments <ChevronRight size={14} />
            </Link>
          </div>

          <div className="mt-3 flex gap-5 border-b border-line/80 px-5">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={clsx(
                  "relative flex items-center gap-1.5 pb-3 text-[13px] font-semibold transition",
                  tab === item.key ? "text-ink" : "text-muted hover:text-ink",
                )}
              >
                {item.label}
                <span
                  className={clsx(
                    "rounded-md px-1.5 py-0.5 text-[11px]",
                    tab === item.key ? "bg-paper text-ink" : "bg-paper/70 text-muted",
                  )}
                >
                  {item.count}
                </span>
                {tab === item.key ? (
                  <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-brand" />
                ) : null}
              </button>
            ))}
          </div>

          <div className="divide-y divide-line/70">
            {rows.length === 0 ? (
              <div className="px-5 py-10 text-center text-[13px] text-muted">
                Nothing in this column right now.
              </div>
            ) : (
              rows.map((entry) => (
                <div
                  key={entry.leaseId}
                  className="flex flex-col gap-3 px-5 py-3.5 transition hover:bg-[#FBFCFA] sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={entry.tenantName} tone={entry.status === "overdue" ? "rose" : "navy"} />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-ink">{entry.tenantName}</p>
                      <p className="truncate text-[12px] text-muted">
                        {entry.propertyName} · {entry.unitLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <StatusBadge status={entry.status} />
                    <div className="min-w-[104px] text-right sm:min-w-[118px]">
                      <p className="font-display text-[14px] font-semibold text-ink">{naira(entry.amountKobo)}</p>
                      <p className={clsx("text-[11px]", entry.status === "overdue" ? "text-danger" : "text-muted")}>
                        {entry.status === "overdue"
                          ? `${entry.daysLate} day${entry.daysLate === 1 ? "" : "s"} late`
                          : entry.status === "paid"
                            ? "Recorded"
                            : `Due in ${entry.dueInDays} day${entry.dueInDays === 1 ? "" : "s"}`}
                      </p>
                    </div>
                    {entry.status !== "paid" ? (
                      <button type="button" className="btn-soft" onClick={() => actions.openRemind(entry)}>
                        <Send size={14} /> Remind
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-soft"
                        onClick={() => actions.openRecord(entry.leaseId)}
                        aria-label={`Record payment for ${entry.tenantName}`}
                      >
                        <Check size={14} /> Paid
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-between border-t border-line/70 px-5 py-3">
            <p className="text-[11px] text-muted">
              {board.paid.length + board.dueSoon.length + board.overdue.length} active leases
            </p>
            <button
              type="button"
              onClick={() => actions.openRecord()}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
            >
              Record a payment <ArrowUpRight size={13} />
            </button>
          </div>
        </article>

        <article className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Recent activity</h2>
              <p className="text-[12px] text-muted">Updates from your portfolio</p>
            </div>
            <Link to="/app/payments" className="text-muted hover:text-ink" aria-label="Open payments">
              <ArrowRight size={16} />
            </Link>
          </div>

          <ol className="mt-4 space-y-0">
            {data.activity.map((item, index) => (
              <li key={item.id} className="relative flex gap-3 pb-4">
                {index < data.activity.length - 1 ? (
                  <span className="absolute left-[15px] top-8 h-[calc(100%-16px)] w-px bg-line" />
                ) : null}
                <span
                  className={clsx(
                    "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    item.type === "payment" && "bg-[#E8F3ED] text-[#226B4F]",
                    item.type === "repair" && "bg-[#FDF3E3] text-[#A65F00]",
                    item.type === "reminder" && "bg-[#EAF2FB] text-brand",
                    item.type === "tenant" && "bg-[#EEF1EE] text-[#5C6B65]",
                  )}
                >
                  {item.type === "payment" ? (
                    <CreditCard size={14} />
                  ) : item.type === "repair" ? (
                    <Wrench size={14} />
                  ) : item.type === "reminder" ? (
                    <Send size={14} />
                  ) : (
                    <Building2 size={14} />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[12px] leading-5 text-muted">{item.subtitle}</p>
                  <p className="mt-0.5 text-[11px] text-faint">{timeAgo(item.createdAt)}</p>
                </div>
              </li>
            ))}
          </ol>

          <Link
            to="/app/payments"
            className="flex items-center justify-center gap-1 border-t border-line/70 pt-3 text-[12px] font-semibold text-brand hover:underline"
          >
            See all payments <ChevronRight size={13} />
          </Link>
        </article>
      </section>
    </div>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-16 w-64" />
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-[196px] w-full" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[420px] w-full" />
        <Skeleton className="h-[420px] w-full" />
      </div>
    </div>
  );
}
