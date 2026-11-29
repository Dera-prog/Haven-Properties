import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Clock, MapPin, Play, Send, UserRound } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { RepairDetailData } from "../lib/types";
import { dateTimeLabel, timeAgo } from "../lib/format";
import { Avatar, Skeleton, Spinner, StatusBadge, UrgencyBadge } from "../components/ui";

const roleLabel: Record<string, string> = {
  owner: "Landlord",
  agent: "Agent",
  caretaker: "Caretaker",
  tenant: "Tenant",
};

export function RepairDetailPage() {
  const { id = "" } = useParams();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["repair", id],
    queryFn: () => api<RepairDetailData>(`/repairs/${id}`),
    enabled: Boolean(id),
    refetchInterval: 20_000,
  });

  const send = useMutation({
    mutationFn: async () =>
      api(`/repairs/${id}/messages`, { method: "POST", body: JSON.stringify({ body: draft }) }),
    onSuccess: () => {
      setDraft("");
      void queryClient.invalidateQueries({ queryKey: ["repair", id] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const patch = useMutation({
    mutationFn: async (input: { status?: string; assigneeId?: string | null }) =>
      api(`/repairs/${id}`, { method: "PATCH", body: JSON.stringify(input) }),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ["repair", id] });
      void queryClient.invalidateQueries({ queryKey: ["repairs"] });
    },
    onError: (err: Error) => setError(err.message),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-32" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="h-[480px] w-full" />
          <Skeleton className="h-[320px] w-full" />
        </div>
      </div>
    );
  }

  if (!data) return <p className="text-[14px] text-muted">Request not found.</p>;

  const { repair, messages, team } = data;

  return (
    <div className="space-y-5">
      <Link
        to="/app/repairs"
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={14} /> All complaints
      </Link>

      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={repair.status} />
              <UrgencyBadge urgency={repair.urgency} />
              <span className="chip bg-paper text-muted capitalize">{repair.category}</span>
            </div>
            <h1 className="mt-2.5 font-display text-[26px] font-bold tracking-[-0.02em] text-ink">{repair.title}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={13} /> {repair.propertyName ?? "Portfolio"} · {repair.unitLabel ?? "Common area"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} /> Reported {timeAgo(repair.createdAt)}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            {repair.status !== "resolved" ? (
              <>
                {repair.status === "new" ? (
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={patch.isPending}
                    onClick={() => patch.mutate({ status: "in_progress" })}
                  >
                    <Play size={15} /> Start work
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn-primary"
                  disabled={patch.isPending}
                  onClick={() => patch.mutate({ status: "resolved" })}
                >
                  {patch.isPending ? <Spinner /> : <CheckCircle2 size={16} />} Mark resolved
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-ghost"
                disabled={patch.isPending}
                onClick={() => patch.mutate({ status: "assigned" })}
              >
                Reopen
              </button>
            )}
          </div>
        </div>
        {repair.description ? (
          <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-[13px] leading-6 text-ink">{repair.description}</p>
        ) : null}
        {repair.photos.length > 0 ? (
          <div className="mt-3 flex gap-2">
            {repair.photos.map((photo, index) => (
              <img
                key={`${photo}-${index}`}
                src={photo}
                alt={`Repair attachment ${index + 1}`}
                className="h-20 w-24 rounded-xl border border-line object-cover"
              />
            ))}
          </div>
        ) : null}
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="card flex min-h-[420px] flex-col overflow-hidden">
          <div className="border-b border-line/70 px-5 py-4">
            <h2 className="font-display text-[16px] font-semibold text-ink">Thread</h2>
            <p className="text-[12px] text-muted">Updates across landlord, agent, caretaker and tenant.</p>
          </div>

          <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {messages.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-muted">No messages yet. Start the conversation below.</p>
            ) : (
              messages.map((message) => {
                const mine = message.authorRole === "owner" || message.authorRole === "agent";
                return (
                  <div key={message.id} className={clsx("flex gap-2.5", mine && "flex-row-reverse")}>
                    <Avatar name={message.authorName ?? "Haven"} size="sm" tone={mine ? "navy" : "forest"} />
                    <div className={clsx("max-w-[78%]", mine && "text-right")}>
                      <p className="text-[11px] font-semibold text-muted">
                        {message.authorName ?? "Haven"} · {roleLabel[message.authorRole ?? ""] ?? "Team"}
                      </p>
                      <div
                        className={clsx(
                          "mt-1 rounded-2xl px-3.5 py-2.5 text-[13px] leading-5",
                          mine ? "rounded-tr-sm bg-navy text-white" : "rounded-tl-sm bg-paper text-ink",
                        )}
                      >
                        {message.body}
                      </div>
                      <p className="mt-1 text-[10px] text-faint">{dateTimeLabel(message.createdAt)}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            className="flex items-center gap-2 border-t border-line/70 px-4 py-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.trim()) send.mutate();
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Write an update…"
              className="field h-11 flex-1"
              aria-label="Message"
            />
            <button type="submit" className="btn-primary px-3.5" disabled={send.isPending || !draft.trim()}>
              {send.isPending ? <Spinner /> : <Send size={16} />}
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
          {error ? <p className="px-4 pb-3 text-[12px] text-danger">{error}</p> : null}
        </section>

        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="font-display text-[15px] font-semibold text-ink">Assignment</h2>
            <p className="mt-0.5 text-[12px] text-muted">Who owns this request right now.</p>
            <div className="mt-3 flex items-center gap-2.5">
              {repair.assigneeName ? (
                <>
                  <Avatar name={repair.assigneeName} tone="amber" />
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{repair.assigneeName}</p>
                    <p className="text-[11px] text-muted">{repair.assigneePhone ?? "Team member"}</p>
                  </div>
                </>
              ) : (
                <>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-muted">
                    <UserRound size={17} />
                  </span>
                  <p className="text-[13px] text-muted">Not assigned yet</p>
                </>
              )}
            </div>
            <label className="label mt-4" htmlFor="assignee">
              Assign to
            </label>
            <select
              id="assignee"
              className="field h-10"
              value={repair.assigneeId ?? ""}
              disabled={patch.isPending}
              onChange={(event) => patch.mutate({ assigneeId: event.target.value || null })}
            >
              <option value="">Unassigned</option>
              {team
                .filter((member) => member.role !== "tenant")
                .map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} · {roleLabel[member.role] ?? member.role}
                  </option>
                ))}
            </select>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-[15px] font-semibold text-ink">Details</h2>
            <dl className="mt-3 space-y-3 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Reported by</dt>
                <dd className="font-semibold text-ink">{repair.reporterName ?? "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Category</dt>
                <dd className="font-semibold capitalize text-ink">{repair.category}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Opened</dt>
                <dd className="font-semibold text-ink">{dateTimeLabel(repair.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Resolved</dt>
                <dd className="font-semibold text-ink">
                  {repair.resolvedAt ? dateTimeLabel(repair.resolvedAt) : "Still open"}
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
