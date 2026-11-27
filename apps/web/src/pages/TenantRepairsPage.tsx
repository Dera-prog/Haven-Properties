import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles, Wrench } from "lucide-react";
import { clsx } from "clsx";
import { ApiError, api } from "../lib/api";
import type { RepairsData } from "../lib/types";
import { useTenantLease } from "../lib/tenant";
import { dateLabel, todayInput } from "../lib/format";
import { EmptyState, Modal, Skeleton, Spinner, StatusBadge, UrgencyBadge } from "../components/ui";
import { TenantNoLease } from "../components/TenantNoLease";

export function TenantRepairsPage() {
  const [repairOpen, setRepairOpen] = useState(false);
  const { data: leaseData, error: leaseError } = useTenantLease();
  const repairs = useQuery({
    queryKey: ["my-repairs"],
    queryFn: () => api<RepairsData>("/me/repairs"),
  });

  if (leaseError instanceof ApiError && leaseError.status === 404) {
    return (
      <TenantNoLease
        eyebrow="Repairs"
        title="Report and follow up"
        description="Repair requests need a unit. Once your landlord links this account to your lease, you can report problems here."
      />
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Repairs</p>
          <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink sm:text-[30px]">
            Report and follow up
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            Something leaking or broken? Your caretaker is alerted as soon as you send it.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setRepairOpen(true)}>
          <Sparkles size={15} /> Report a problem
        </button>
      </header>

      {repairs.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : repairs.error ? (
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <p className="text-[14px] text-muted">Could not load your repair requests.</p>
          <button type="button" className="btn-ghost mt-4" onClick={() => void repairs.refetch()}>
            Try again
          </button>
        </div>
      ) : (repairs.data?.repairs.length ?? 0) === 0 ? (
        <EmptyState
          title="No requests yet"
          description="Report a leak, a power fault or a security concern. You will see the status change as it is fixed."
        />
      ) : (
        <div className="space-y-3">
          {repairs.data!.repairs.map((repair) => (
            <article key={repair.id} className="card p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                    <Wrench size={17} />
                  </span>
                  <div>
                    <p className="text-[14px] font-semibold text-ink">{repair.title}</p>
                    <p className="text-[11px] capitalize text-muted">
                      {repair.category} · {dateLabel(repair.createdAt)}
                      {repair.assigneeName ? ` · ${repair.assigneeName}` : ""}
                    </p>
                  </div>
                </div>
                <StatusBadge status={repair.status} />
              </div>
              {repair.description ? (
                <p className="mt-2 text-[13px] leading-6 text-muted">{repair.description}</p>
              ) : null}
              <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3">
                <UrgencyBadge urgency={repair.urgency} />
                <span className="text-[11px] text-muted">
                  {repair.propertyName ? `${repair.propertyName} · ` : ""}
                  {repair.unitLabel ?? leaseData?.unit?.label ?? ""}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <ReportModal open={repairOpen} onClose={() => setRepairOpen(false)} />
    </div>
  );
}

function ReportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    title: "",
    category: "plumbing" as "plumbing" | "electrical" | "security" | "other",
    description: "",
    urgency: "normal" as "normal" | "urgent",
  });
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () =>
      api("/repairs", {
        method: "POST",
        body: JSON.stringify({
          title: form.title,
          category: form.category,
          description: form.description,
          urgency: form.urgency,
        }),
      }),
    onSuccess: () => {
      setForm({ title: "", category: "plumbing", description: "", urgency: "normal" });
      void queryClient.invalidateQueries({ queryKey: ["my-repairs"] });
      void queryClient.invalidateQueries({ queryKey: ["my-lease"] });
      onClose();
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Report a problem"
      subtitle={`Today is ${dateLabel(todayInput())} — we will alert your caretaker.`}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={create.isPending || form.title.trim().length < 3}
            onClick={() => {
              setError(null);
              create.mutate();
            }}
          >
            {create.isPending ? <Spinner /> : null} Submit request
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="tenant-repair-title">
            What is wrong?
          </label>
          <input
            id="tenant-repair-title"
            className="field"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="Leaking kitchen tap"
          />
        </div>
        <div>
          <p className="label">Category</p>
          <div className="flex flex-wrap gap-2">
            {(["plumbing", "electrical", "security", "other"] as const).map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setForm({ ...form, category })}
                className={clsx(
                  "rounded-full border px-3.5 py-2 text-[13px] font-semibold capitalize transition",
                  form.category === category
                    ? "border-brand bg-brand/5 text-brand"
                    : "border-line text-muted hover:text-ink",
                )}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="tenant-repair-description">
            Details
          </label>
          <textarea
            id="tenant-repair-description"
            className="field h-24 resize-none py-3"
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="Describe the problem and how long it has been happening."
          />
        </div>
        <div>
          <p className="label">Urgency</p>
          <div className="flex gap-2">
            {(["normal", "urgent"] as const).map((urgency) => (
              <button
                key={urgency}
                type="button"
                onClick={() => setForm({ ...form, urgency })}
                className={clsx(
                  "flex-1 rounded-xl border px-3 py-2.5 text-[13px] font-semibold capitalize transition",
                  form.urgency === urgency
                    ? urgency === "urgent"
                      ? "border-danger bg-danger-soft text-danger"
                      : "border-brand bg-brand/5 text-brand"
                    : "border-line text-muted hover:text-ink",
                )}
              >
                {urgency}
              </button>
            ))}
          </div>
        </div>
        {error ? <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p> : null}
      </div>
    </Modal>
  );
}
