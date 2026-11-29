import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import { Spinner } from "../components/ui";

export function RepairComposePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    unitId: "",
    title: "",
    category: "plumbing" as "plumbing" | "electrical" | "security" | "other",
    description: "",
    urgency: "normal" as "normal" | "urgent",
  });
  const [error, setError] = useState<string | null>(null);

  const { data: directory } = useQuery({
    queryKey: ["directory"],
    queryFn: () => api<{ units: { id: string; label: string; propertyName: string }[] }>("/me/directory"),
  });

  const create = useMutation({
    mutationFn: async () =>
      api<{ repair: { id: string } }>("/repairs", {
        method: "POST",
        body: JSON.stringify({
          unitId: form.unitId || undefined,
          title: form.title,
          category: form.category,
          description: form.description,
          urgency: form.urgency,
        }),
      }),
    onSuccess: (data) => {
      void queryClient.invalidateQueries();
      navigate(`/app/repairs/${data.repair.id}`, { replace: true });
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <div className="mx-auto w-full max-w-[760px] space-y-4">
      <Link
        to="/app/repairs"
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={14} /> All complaints
      </Link>

      <div className="card p-5 sm:p-7">
        <h2 className="font-display text-[20px] font-semibold text-ink">Log a complaint</h2>
        <p className="mt-0.5 text-[13px] text-muted">
          Give it a clear title so the right person can act on it.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="repair-unit">
              Unit
            </label>
            <select
              id="repair-unit"
              className="field"
              value={form.unitId}
              onChange={(event) => setForm({ ...form, unitId: event.target.value })}
            >
              <option value="">Common area / not unit-specific</option>
              {(directory?.units ?? []).map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.propertyName} · {unit.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="repair-title">
              What is wrong?
            </label>
            <input
              id="repair-title"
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
            <label className="label" htmlFor="repair-description">
              Details
            </label>
            <textarea
              id="repair-description"
              className="field h-24 resize-none py-3"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Describe the problem, when it started and anything you have tried."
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

        <div className="mt-6 flex justify-end gap-2 border-t border-line/70 pt-5">
          <Link to="/app/repairs" className="btn-ghost">
            Cancel
          </Link>
          <button
            type="button"
            className="btn-primary"
            disabled={create.isPending || form.title.trim().length < 3}
            onClick={() => {
              setError(null);
              create.mutate();
            }}
          >
            {create.isPending ? <Spinner /> : null} Create complaint
          </button>
        </div>
      </div>
    </div>
  );
}
