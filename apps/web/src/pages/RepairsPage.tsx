import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ChevronRight, ImageIcon, Plus, Wrench } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { RepairsData } from "../lib/types";
import { timeAgo } from "../lib/format";
import { Avatar, EmptyState, Skeleton, StatusBadge, UrgencyBadge } from "../components/ui";

const filters = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "active", label: "Active" },
  { key: "resolved", label: "Resolved" },
] as const;

type FilterKey = (typeof filters)[number]["key"];

export function RepairsPage() {
  const [filter, setFilter] = useState<FilterKey>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["repairs"],
    queryFn: () => api<RepairsData>("/repairs"),
  });

  const repairs = data?.repairs ?? [];
  const rows = repairs.filter((repair) => {
    if (filter === "all") return true;
    if (filter === "new") return repair.status === "new";
    if (filter === "active") return repair.status === "assigned" || repair.status === "in_progress";
    return repair.status === "resolved";
  });

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Maintenance</p>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Repairs</h1>
          <p className="mt-1 text-[14px] text-muted">Every request has an owner, a status and a thread.</p>
        </div>
        <Link to="/app/repairs/new" className="btn-primary">
          <Plus size={16} /> New request
        </Link>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {filters.map((item) => {
          const count =
            item.key === "all"
              ? data?.counts.all ?? 0
              : item.key === "active"
                ? data?.counts.in_progress ?? 0
                : data?.counts[item.key] ?? 0;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={clsx(
                "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition",
                filter === item.key
                  ? "border-navy bg-navy text-white"
                  : "border-line bg-white text-muted hover:border-navy/20 hover:text-ink",
              )}
            >
              {item.label}
              <span
                className={clsx(
                  "rounded-full px-1.5 text-[11px]",
                  filter === item.key ? "bg-white/15 text-white" : "bg-paper text-muted",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[132px] w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="Nothing here"
          description="When a tenant reports a problem it lands in this queue with a status you can track."
          action={
            <Link to="/app/repairs/new" className="btn-primary">
              <Plus size={15} /> Log a request
            </Link>
          }
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {rows.map((repair) => (
            <Link
              key={repair.id}
              to={`/app/repairs/${repair.id}`}
              className="card group flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-26px_rgba(16,45,80,0.55)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className={clsx(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                      repair.urgency === "urgent" ? "bg-[#FEECEA] text-danger" : "bg-[#EAF2FB] text-brand",
                    )}
                  >
                    <Wrench size={17} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-[15px] font-semibold text-ink">{repair.title}</h3>
                    <p className="truncate text-[12px] text-muted">
                      {repair.propertyName ?? "Portfolio"} · {repair.unitLabel ?? "Common area"}
                    </p>
                  </div>
                </div>
                <StatusBadge status={repair.status} />
              </div>

              <p className="line-clamp-2 text-[13px] leading-5 text-muted">{repair.description}</p>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                <div className="flex items-center gap-2">
                  <Avatar name={repair.reporterName ?? "Haven"} size="sm" tone="navy" />
                  <div className="text-[11px] leading-4">
                    <p className="font-semibold text-ink">{repair.reporterName ?? "Unknown reporter"}</p>
                    <p className="text-muted">
                      {repair.assigneeName ? `Assigned to ${repair.assigneeName}` : "Unassigned"} · {timeAgo(repair.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <UrgencyBadge urgency={repair.urgency} />
                  {repair.photos.length > 0 ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                      <ImageIcon size={13} /> {repair.photos.length}
                    </span>
                  ) : null}
                  <ChevronRight size={16} className="text-faint transition group-hover:text-brand" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
