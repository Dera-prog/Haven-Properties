import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Building2, ChevronRight, DoorOpen, ImageIcon, Plus, Users, Wrench } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { HousesData, RepairsData } from "../lib/types";
import { timeAgo } from "../lib/format";
import { useAuth } from "../lib/session";
import { Avatar, ComplaintBadge, EmptyState, Skeleton, StatusBadge, UrgencyBadge } from "../components/ui";

const filters = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "active", label: "Active" },
  { key: "resolved", label: "Resolved" },
] as const;

type FilterKey = (typeof filters)[number]["key"];

export function RepairsPage() {
  const { user } = useAuth();
  return user?.role === "owner" ? <OwnerRepairsHub /> : <RepairRequestsPage />;
}

function OwnerRepairsHub() {
  const [view, setView] = useState<"houses" | "requests">("houses");
  const { data, isLoading } = useQuery({
    queryKey: ["houses"],
    queryFn: () => api<HousesData>("/houses"),
  });

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Maintenance</p>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Complaints</h1>
          <p className="mt-1 text-[14px] text-muted">
            Every house, its tenants and the complaints raised in each apartment.
          </p>
        </div>
        <Link to="/app/repairs/new" className="btn-primary">
          <Plus size={16} /> New complaint
        </Link>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-line bg-white p-1">
          {[
            { key: "houses" as const, label: "By house" },
            { key: "requests" as const, label: "All complaints" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setView(item.key)}
              aria-pressed={view === item.key}
              className={clsx(
                "rounded-full px-4 py-1.5 text-[12px] font-semibold transition",
                view === item.key ? "bg-navy text-white" : "text-muted hover:text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {data ? (
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
            <span className="chip bg-white text-muted">
              <Building2 size={12} /> {data.totals.houses} houses
            </span>
            <span className="chip bg-white text-muted">
              <Users size={12} /> {data.totals.tenants} tenants
            </span>
            <span className="chip bg-[#E8F3ED] text-[#226B4F]">
              <DoorOpen size={12} /> {data.totals.openComplaints} open complaints
            </span>
          </div>
        ) : null}
      </div>

      {view === "requests" ? (
        <RepairRequestsPage />
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-[260px] w-full" />
          ))}
        </div>
      ) : (data?.houses.length ?? 0) === 0 ? (
        <EmptyState
          title="No houses yet"
          description="Add a house to your portfolio and every tenant complaint will be grouped under it here."
          action={
            <Link to="/app/properties/new" className="btn-primary">
              <Building2 size={15} /> Add a house
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {data!.houses.map((house) => (
            <article key={house.id} className="card relative flex min-w-0 flex-col p-4">
              <ComplaintBadge
                count={house.openComplaints}
                to={`/app/repairs/house/${house.id}`}
                className="absolute right-4 top-4"
              />

              <div className="flex items-start gap-3 pr-28">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                  <Building2 size={17} />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-[16px] font-semibold text-ink">{house.name}</h2>
                  <p className="truncate text-[12px] text-muted">
                    {house.city}, {house.state} · {house.address}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="chip bg-paper text-muted">
                  <Users size={12} /> {house.tenantCount} tenant{house.tenantCount === 1 ? "" : "s"}
                </span>
                <span className="chip bg-paper text-muted">
                  <DoorOpen size={12} /> {house.unitCount} apartment{house.unitCount === 1 ? "" : "s"}
                </span>
                {house.vacantCount > 0 ? (
                  <span className="chip bg-paper text-muted">{house.vacantCount} vacant</span>
                ) : null}
              </div>

              <ul className="mt-3 space-y-1.5">
                {house.tenants.length === 0 ? (
                  <li className="rounded-lg bg-paper/70 px-2.5 py-2 text-[12px] text-muted">
                    No tenants in this house yet.
                  </li>
                ) : (
                  house.tenants.map((tenant) => (
                    <li key={tenant.id}>
                      <Link
                        to={`/app/repairs/house/${house.id}/unit/${tenant.unitId}/tenant/${tenant.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-paper/70 px-2.5 py-1.5 transition hover:bg-[#EDF2F8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Avatar name={tenant.name} size="sm" tone={tenant.openCount > 0 ? "amber" : "navy"} />
                          <span className="truncate text-[12px] font-semibold text-ink">{tenant.name}</span>
                          <span className="shrink-0 text-[10px] text-muted">{tenant.unitLabel}</span>
                        </span>
                        {tenant.openCount > 0 ? (
                          <ComplaintBadge count={tenant.openCount} className="shrink-0" />
                        ) : (
                          <span className="shrink-0 text-[10px] text-muted">No complaints</span>
                        )}
                      </Link>
                    </li>
                  ))
                )}
              </ul>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/70 pt-3">
                <Link
                  to={`/app/properties/${house.id}`}
                  className="text-[11px] font-semibold text-muted transition hover:text-ink"
                >
                  House record
                </Link>
                <Link
                  to={`/app/repairs/house/${house.id}`}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                >
                  View apartments <ChevronRight size={13} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function RepairRequestsPage() {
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
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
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
              <Plus size={15} /> Log a complaint
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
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