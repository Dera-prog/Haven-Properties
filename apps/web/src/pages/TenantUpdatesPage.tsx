import { useQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { api } from "../lib/api";
import { dateLabel } from "../lib/format";
import { EmptyState, Skeleton } from "../components/ui";

type Announcements = {
  announcements: { id: string; title: string; body: string; createdAt: string }[];
};

export function TenantUpdatesPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["my-announcements"],
    queryFn: () => api<Announcements>("/me/announcements"),
  });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Updates</p>
        <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink sm:text-[30px]">
          From your property manager
        </h1>
        <p className="mt-1 text-[13px] text-muted">Notices about the building, water, security and scheduled works.</p>
      </header>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : error ? (
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <p className="text-[14px] text-muted">Could not load updates right now.</p>
          <button type="button" className="btn-ghost mt-4" onClick={() => void refetch()}>
            Try again
          </button>
        </div>
      ) : (data?.announcements.length ?? 0) === 0 ? (
        <EmptyState
          title="No updates yet"
          description="Announcements from your property manager will show here — no group chats needed."
        />
      ) : (
        <div className="space-y-3">
          {data!.announcements.map((item) => (
            <article key={item.id} className="card p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
                  <Megaphone size={17} />
                </span>
                <div>
                  <p className="text-[15px] font-semibold text-ink">{item.title}</p>
                  <p className="text-[11px] text-muted">{dateLabel(item.createdAt)}</p>
                  <p className="mt-2 text-[13px] leading-6 text-muted">{item.body}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
