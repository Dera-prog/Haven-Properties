import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, MapPin, Play, Wrench } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import { timeAgo } from "../lib/format";
import { EmptyState, Skeleton, Spinner, StatusBadge, UrgencyBadge } from "../components/ui";
import { PortalShell } from "../components/PortalShell";

type TasksResponse = {
  tasks: {
    id: string;
    title: string;
    description: string;
    urgency: string;
    status: string;
    createdAt: string;
    unitLabel: string | null;
    propertyName: string | null;
    reporterName: string | null;
  }[];
  openCount: number;
};

export function CaretakerPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["my-tasks"],
    queryFn: () => api<TasksResponse>("/me/tasks"),
  });

  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api(`/repairs/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["my-tasks"] }),
  });

  const tasks = data?.tasks ?? [];
  const open = tasks.filter((task) => task.status !== "resolved");
  const done = tasks.filter((task) => task.status === "resolved");

  return (
    <PortalShell caption="Caretaker tasks">
      <div className="space-y-5">
        <section>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Today</p>
          <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink">
            {open.length === 0 ? "All caught up" : `${open.length} task${open.length === 1 ? "" : "s"} to do`}
          </h1>
          <p className="mt-1 text-[13px] text-muted">Tap start when you begin, then mark it done so the tenant knows.</p>
        </section>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            title="No tasks assigned"
            description="When your property manager assigns you a repair, it appears here with the tenant's details."
          />
        ) : (
          <>
            <section className="space-y-2.5">
              <h2 className="font-display text-[16px] font-semibold text-ink">Open</h2>
              {open.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line bg-white/60 px-4 py-6 text-center text-[13px] text-muted">
                  Nothing open right now.
                </p>
              ) : (
                open.map((task) => (
                  <article key={task.id} className="card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span
                          className={clsx(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                            task.urgency === "urgent" ? "bg-[#FEECEA] text-danger" : "bg-[#EAF2FB] text-brand",
                          )}
                        >
                          <Wrench size={17} />
                        </span>
                        <div>
                          <h3 className="text-[15px] font-semibold text-ink">{task.title}</h3>
                          <p className="flex items-center gap-1 text-[11px] text-muted">
                            <MapPin size={11} /> {task.propertyName ?? "Portfolio"} · {task.unitLabel ?? "Common area"}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={task.status} />
                    </div>

                    {task.description ? (
                      <p className="mt-2.5 rounded-xl bg-paper px-3 py-2 text-[12px] leading-5 text-ink">
                        {task.description}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <UrgencyBadge urgency={task.urgency} />
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                          <Clock size={11} /> {timeAgo(task.createdAt)} · reported by {task.reporterName ?? "tenant"}
                        </span>
                      </div>
                      <div className="flex gap-1.5">
                        {task.status === "new" || task.status === "assigned" ? (
                          <button
                            type="button"
                            className="btn-soft"
                            disabled={update.isPending}
                            onClick={() => update.mutate({ id: task.id, status: "in_progress" })}
                          >
                            <Play size={13} /> Start
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="btn-soft border-[#BFD9C9] text-[#226B4F] hover:border-[#226B4F]"
                          disabled={update.isPending}
                          onClick={() => update.mutate({ id: task.id, status: "resolved" })}
                        >
                          {update.isPending ? <Spinner /> : <CheckCircle2 size={13} />} Done
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </section>

            {done.length > 0 ? (
              <section className="space-y-2">
                <h2 className="font-display text-[16px] font-semibold text-ink">Resolved</h2>
                {done.map((task) => (
                  <div key={task.id} className="card flex items-center justify-between gap-3 p-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ink">{task.title}</p>
                      <p className="truncate text-[11px] text-muted">
                        {task.propertyName ?? "Portfolio"} · {task.unitLabel ?? "Common area"} · {timeAgo(task.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status="resolved" />
                  </div>
                ))}
              </section>
            ) : null}
          </>
        )}
      </div>
    </PortalShell>
  );
}
