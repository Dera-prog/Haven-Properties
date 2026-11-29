import { Link } from "react-router-dom";
import { Building2, ChevronRight, CreditCard, Home, Send, Tag, Wrench } from "lucide-react";
import { clsx } from "clsx";
import { naira, timeAgo } from "../lib/format";
import type { DashboardData } from "../lib/types";

type ActivityItem = DashboardData["activity"][number];
type DealMeta = NonNullable<ActivityItem["meta"]>;

function dateLabel(iso: string) {
  const age = Date.now() - new Date(iso).getTime();
  if (age < 7 * 86_400_000) return timeAgo(iso);
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function activityPath(type: string) {
  if (type === "repair") return "/app/repairs";
  if (type === "tenant") return "/app/properties";
  return "/app/payments";
}

function DealCard({ item, deal }: { item: ActivityItem; deal: DealMeta }) {
  const sold = deal.listingStatus === "sold";
  const amount = Number(deal.amountKobo ?? 0);
  const fee = Number(deal.feeKobo ?? 0);
  return (
    <Link
      to={`/app/deals/${item.id}`}
      className="group block rounded-xl border border-line/80 bg-paper/70 p-3 transition hover:border-brand/40 hover:bg-white hover:shadow-[0_16px_32px_-28px_rgba(16,45,80,0.5)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <div className="flex items-center gap-2">
        <span
          className={clsx(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
            sold ? "bg-danger-soft text-danger" : "bg-[#E8F3ED] text-[#226B4F]",
          )}
        >
          {sold ? <Tag size={15} /> : <Home size={15} />}
        </span>
        <p className="min-w-0 truncate text-[13px] font-semibold text-ink group-hover:text-brand">{item.title}</p>
        <span
          className={clsx(
            "ml-auto shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]",
            sold ? "bg-danger-soft text-danger" : "bg-[#E8F3ED] text-[#226B4F]",
          )}
        >
          {sold ? "Sold" : "Rented"}
        </span>
      </div>

      <p className="mt-2 truncate text-[13px] font-semibold text-ink">{deal.propertyName}</p>
      {deal.city || deal.state ? (
        <p className="truncate text-[11px] text-muted">
          {[deal.city, deal.state].filter(Boolean).join(", ")}
        </p>
      ) : null}
      <p className="mt-1 truncate text-[12px] text-muted">
        {sold ? "Buyer" : "Tenant"} · <span className="font-medium text-ink">{deal.partyName}</span>
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line/70 pt-2 text-[12px]">
        {amount > 0 ? (
          <span className="text-muted">
            {sold ? "Sold for" : "Annual rent"}{" "}
            <span className="font-semibold text-ink">{naira(amount)}</span>
          </span>
        ) : null}
        <span className="text-muted">
          Commission <span className="font-semibold text-ink">{naira(fee)}</span>
        </span>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-faint">{dateLabel(item.createdAt)}</span>
        <span className="inline-flex items-center gap-0.5 font-semibold text-brand">
          View deal <ChevronRight size={12} />
        </span>
      </div>
    </Link>
  );
}

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <ol className="mt-4 space-y-0">
      {items.map((item, index) => {
        if (item.meta?.kind === "deal") {
          return (
            <li key={item.id} className="pb-3">
              <DealCard item={item} deal={item.meta} />
            </li>
          );
        }
        return (
          <li key={item.id} className="relative flex gap-3 pb-4">
            {index < items.length - 1 ? (
              <span className="absolute left-[15px] top-8 h-[calc(100%-16px)] w-px bg-line" />
            ) : null}
            <Link
              to={activityPath(item.type)}
              className="group flex min-w-0 flex-1 items-start gap-3 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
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
                <p className="text-[13px] font-semibold text-ink group-hover:text-brand">{item.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[12px] leading-5 text-muted">{item.subtitle}</p>
                <p className="mt-0.5 text-[11px] text-faint">{dateLabel(item.createdAt)}</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}