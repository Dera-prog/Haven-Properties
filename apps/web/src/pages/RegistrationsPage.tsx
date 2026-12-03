import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { BadgeCheck, BellRing, Check, RefreshCw, UserRoundCheck, X } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/session";
import type { AccessRequest } from "../lib/types";
import { timeAgo } from "../lib/format";
import { Avatar, Spinner } from "../components/ui";

type PendingData = { pending: number; requests: AccessRequest[] };

const roleLabel: Record<string, string> = {
  owner: "Landlord",
  agent: "Agent",
  tenant: "Tenant",
  caretaker: "Caretaker",
};

export function RegistrationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["admin-registrations"],
    queryFn: () => api<PendingData>("/admin/registrations"),
    enabled: Boolean(user?.isAdmin),
  });

  if (!user?.isAdmin) return <Navigate to="/app" replace />;

  async function decide(id: string, action: "approve" | "deny") {
    setBusyId(id);
    setError(null);
    try {
      await api(`/admin/registrations/${id}/${action}`, { method: "POST" });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-registrations"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-pending-count"] }),
      ]);
    } catch (err) {
      setError((err as Error).message);
      void refetch();
    } finally {
      setBusyId(null);
    }
  }

  const requests = data?.requests ?? [];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-line bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <BellRing size={18} />
            </span>
            <div>
              <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-ink">
                {requests.length === 0
                  ? "No one is waiting"
                  : `${requests.length} ${requests.length === 1 ? "person is" : "people are"} waiting to get in`}
              </h2>
              <p className="mt-1 max-w-xl text-[13px] leading-6 text-muted">
                Every sign-up waits here until you approve it. Approved accounts can sign in immediately; denied
                accounts are turned away at sign-in.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-ink transition hover:bg-paper"
          >
            <RefreshCw size={14} className={isFetching ? "animate-spin" : undefined} /> Refresh
          </button>
        </div>

        {error ? <p className="mt-4 rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">{error}</p> : null}
      </section>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-muted">
          <Spinner className="h-3.5 w-3.5" /> Loading requests
        </div>
      ) : requests.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-white/60 px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-mint text-forest">
            <UserRoundCheck size={22} />
          </span>
          <p className="mt-3 font-display text-[16px] font-semibold text-ink">Everything is reviewed</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] leading-6 text-muted">
            New landlord, agent and tenant sign-ups will appear here the moment they register.
          </p>
        </section>
      ) : (
        <section className="space-y-3">
          {requests.map((request) => (
            <article
              key={request.id}
              className="rounded-2xl border border-line bg-white p-4 shadow-[0_1px_0_rgba(16,45,80,0.04)] sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar name={request.name} tone={request.role === "tenant" ? "navy" : "amber"} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-display text-[15px] font-bold text-ink">{request.name}</h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
                        <BadgeCheck size={11} /> {roleLabel[request.role] ?? request.role}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-muted">
                      {request.email}
                      {request.phone ? ` · ${request.phone}` : ""}
                    </p>
                    <p className="mt-1 text-[11px] text-faint">
                      Requested {timeAgo(request.createdAt)}
                      {request.workspaceName ? ` · ${request.workspaceName}` : ""}
                    </p>
                    {request.role === "tenant" && (request.preferredUnit || request.moveInDate) ? (
                      <p className="mt-1 text-[11px] text-faint">
                        {request.preferredUnit ? `Prefers ${request.preferredUnit}` : ""}
                        {request.preferredUnit && request.moveInDate ? " · " : ""}
                        {request.moveInDate ? `Moving in ${request.moveInDate}` : ""}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === request.id}
                    onClick={() => void decide(request.id, "deny")}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-danger transition hover:bg-danger-soft disabled:opacity-50"
                  >
                    <X size={14} /> Deny
                  </button>
                  <button
                    type="button"
                    disabled={busyId === request.id}
                    onClick={() => void decide(request.id, "approve")}
                    className="btn-primary h-9 px-3.5 text-[12px]"
                  >
                    {busyId === request.id ? <Spinner className="h-3.5 w-3.5" /> : <Check size={14} />} Approve
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
