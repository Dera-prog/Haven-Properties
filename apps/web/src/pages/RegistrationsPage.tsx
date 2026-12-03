import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import {
  BadgeCheck,
  BellRing,
  Check,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldX,
  UserRoundCheck,
  UserRoundX,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/session";
import type { AccessAccount, AccessRequest } from "../lib/types";
import { timeAgo } from "../lib/format";
import { Avatar, Spinner } from "../components/ui";

type PendingData = { pending: number; requests: AccessRequest[] };
type AccountsData = { approved: AccessAccount[]; revoked: AccessAccount[] };
type Tab = "waiting" | "approved" | "removed";

const roleLabel: Record<string, string> = {
  owner: "Landlord",
  agent: "Agent",
  tenant: "Tenant",
  caretaker: "Caretaker",
};

export function RegistrationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("waiting");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingQuery = useQuery({
    queryKey: ["admin-registrations"],
    queryFn: () => api<PendingData>("/admin/registrations"),
    enabled: Boolean(user?.isAdmin),
  });

  const accountsQuery = useQuery({
    queryKey: ["admin-accounts"],
    queryFn: () => api<AccountsData>("/admin/accounts"),
    enabled: Boolean(user?.isAdmin),
  });

  if (!user?.isAdmin) return <Navigate to="/app" replace />;

  async function afterChange() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-registrations"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-pending-count"] }),
    ]);
  }

  async function decide(id: string, action: "approve" | "deny") {
    setBusyId(id);
    setError(null);
    try {
      await api(`/admin/registrations/${id}/${action}`, { method: "POST" });
      await afterChange();
    } catch (err) {
      setError((err as Error).message);
      void pendingQuery.refetch();
    } finally {
      setBusyId(null);
    }
  }

  async function accountAction(id: string, action: "revoke" | "restore") {
    setBusyId(id);
    setError(null);
    try {
      await api(`/admin/accounts/${id}/${action}`, { method: "POST" });
      setConfirmId(null);
      await afterChange();
    } catch (err) {
      setError((err as Error).message);
      void accountsQuery.refetch();
    } finally {
      setBusyId(null);
    }
  }

  const requests = pendingQuery.data?.requests ?? [];
  const approved = accountsQuery.data?.approved ?? [];
  const revoked = accountsQuery.data?.revoked ?? [];
  const loading = tab === "waiting" ? pendingQuery.isLoading : accountsQuery.isLoading;
  const refreshing = pendingQuery.isFetching || accountsQuery.isFetching;

  const needle = search.trim().toLowerCase();
  const matches = (account: AccessAccount) =>
    !needle ||
    account.name.toLowerCase().includes(needle) ||
    account.email.toLowerCase().includes(needle) ||
    (account.workspaceName ?? "").toLowerCase().includes(needle);
  const visibleApproved = approved.filter(matches);
  const visibleRevoked = revoked.filter(matches);

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "waiting", label: "Waiting", count: requests.length },
    { key: "approved", label: "Approved", count: approved.length },
    { key: "removed", label: "Removed", count: revoked.length },
  ];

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
                Every sign-up waits here until you approve it. Approval is temporary — you can remove access at any
                time, and a removed account is blocked at sign-in and on its next request.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              void pendingQuery.refetch();
              void accountsQuery.refetch();
            }}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-ink transition hover:bg-paper"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : undefined} /> Refresh
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setSearch("");
                setConfirmId(null);
                setError(null);
              }}
              className={
                tab === item.key
                  ? "inline-flex h-9 items-center gap-2 rounded-xl bg-navy px-3.5 text-[12px] font-semibold text-white"
                  : "inline-flex h-9 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[12px] font-semibold text-muted transition hover:bg-paper hover:text-ink"
              }
            >
              {item.label}
              <span
                className={
                  tab === item.key
                    ? "rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-white"
                    : "rounded-full bg-paper px-1.5 py-0.5 text-[10px] font-bold text-muted"
                }
              >
                {item.count}
              </span>
            </button>
          ))}

          {tab !== "waiting" ? (
            <label className="relative ml-auto block w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email or workspace"
                className="h-9 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-[12px] text-ink outline-none transition focus:border-brand"
              />
            </label>
          ) : null}
        </div>

        {error ? <p className="mt-4 rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">{error}</p> : null}
      </section>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-muted">
          <Spinner className="h-3.5 w-3.5" /> Loading access list
        </div>
      ) : tab === "waiting" ? (
        requests.length === 0 ? (
          <EmptyState
            icon={<UserRoundCheck size={22} />}
            title="Everything is reviewed"
            body="New landlord, agent and tenant sign-ups will appear here the moment they register."
          />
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
        )
      ) : tab === "approved" ? (
        visibleApproved.length === 0 ? (
          <EmptyState
            icon={<UserRoundCheck size={22} />}
            title={search ? "No approved account matches" : "No approved accounts"}
            body={
              search
                ? "Clear the search or try another name, email or workspace."
                : "Approved sign-ups land here so you can remove access whenever you want."
            }
          />
        ) : (
          <section className="space-y-3">
            {visibleApproved.map((account) => (
              <AccountRow key={account.id} account={account} tone="active">
                {account.isAdmin || account.id === user.id ? (
                  <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#EAF2FB] px-3 text-[12px] font-semibold text-brand">
                    <BadgeCheck size={14} /> Platform owner
                  </span>
                ) : confirmId === account.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === account.id}
                      onClick={() => setConfirmId(null)}
                      className="inline-flex h-9 items-center rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-muted transition hover:bg-paper"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={busyId === account.id}
                      onClick={() => void accountAction(account.id, "revoke")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-danger px-3 text-[12px] font-semibold text-white transition hover:bg-[#9A1E14] disabled:opacity-50"
                    >
                      {busyId === account.id ? <Spinner className="h-3.5 w-3.5" /> : <ShieldX size={14} />} Remove
                      access
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === account.id}
                    onClick={() => setConfirmId(account.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-danger transition hover:bg-danger-soft disabled:opacity-50"
                  >
                    <UserRoundX size={14} /> Remove access
                  </button>
                )}
              </AccountRow>
            ))}
          </section>
        )
      ) : visibleRevoked.length === 0 ? (
        <EmptyState
          icon={<ShieldX size={22} />}
          title={search ? "No removed account matches" : "No removed accounts"}
          body={
            search
              ? "Clear the search or try another name, email or workspace."
              : "Accounts you remove keep their sign-in blocked until you restore them here."
          }
        />
      ) : (
        <section className="space-y-3">
          {visibleRevoked.map((account) => (
            <AccountRow key={account.id} account={account} tone="revoked">
              <button
                type="button"
                disabled={busyId === account.id}
                onClick={() => void accountAction(account.id, "restore")}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-forest transition hover:bg-[#E8F3ED] disabled:opacity-50"
              >
                {busyId === account.id ? <Spinner className="h-3.5 w-3.5" /> : <RotateCcw size={14} />} Restore access
              </button>
            </AccountRow>
          ))}
        </section>
      )}
    </div>
  );
}

function EmptyState({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <section className="rounded-2xl border border-dashed border-line bg-white/60 px-6 py-14 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-mint text-forest">{icon}</span>
      <p className="mt-3 font-display text-[16px] font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-[13px] leading-6 text-muted">{body}</p>
    </section>
  );
}

function AccountRow({
  account,
  tone,
  children,
}: {
  account: AccessAccount;
  tone: "active" | "revoked";
  children: ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-line bg-white p-4 shadow-[0_1px_0_rgba(16,45,80,0.04)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Avatar name={account.name} tone={tone === "revoked" ? "rose" : "navy"} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate font-display text-[15px] font-bold text-ink">{account.name}</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-muted">
                <BadgeCheck size={11} /> {roleLabel[account.role] ?? account.role}
              </span>
              {tone === "revoked" ? (
                <span className="inline-flex items-center rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-danger">
                  Access removed
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-[12px] text-muted">
              {account.email}
              {account.phone ? ` · ${account.phone}` : ""}
            </p>
            <p className="mt-1 text-[11px] text-faint">
              Joined {timeAgo(account.createdAt)}
              {account.workspaceName ? ` · ${account.workspaceName}` : ""}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      </div>
    </article>
  );
}
