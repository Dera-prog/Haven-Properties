import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  Bell,
  Building2,
  CalendarDays,
  ChevronRight,
  CreditCard,
  IdCard,
  Mail,
  Pencil,
  Phone,
  Send,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import {
  dateLabel,
  dateTimeLabel,
  monthInputValue,
  naira,
  timeAgo,
} from "../lib/format";
import type { DashboardData, ProfileData, PropertySummary, Receipt, RepairsData } from "../lib/types";
import { useAuth } from "../lib/session";
import { Avatar, Skeleton, Spinner, StatusBadge, UrgencyBadge } from "../components/ui";

type PropertiesResponse = {
  properties: PropertySummary[];
  totals: { propertyCount: number; unitCount: number; monthlyIncomeKobo: number; arrearsKobo: number };
};
type PaymentsResponse = {
  payments: Receipt[];
  totals: { count: number; amountKobo: number; transferKobo: number; cashKobo: number; cardKobo: number };
};
type TeamResponse = {
  workspace: { id: string; name: string } | null;
  members: { id: string; name: string; email: string; phone: string | null; role: string; initials: string }[];
};

const roleTone: Record<string, string> = {
  owner: "bg-[#EAF2FB] text-[#1F5FA8]",
  agent: "bg-[#E7F2EC] text-[#2F7D5F]",
  caretaker: "bg-[#FBEFDD] text-[#A65F00]",
  tenant: "bg-[#EEF1EE] text-[#5C6B65]",
};

export function AccountPage() {
  const { logout, refresh, user } = useAuth();
  const isAgent = user?.role === "agent";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const month = monthInputValue();

  const profileQuery = useQuery({ queryKey: ["profile"], queryFn: () => api<ProfileData>("/profile") });
  const dashboardQuery = useQuery({ queryKey: ["dashboard"], queryFn: () => api<DashboardData>("/dashboard") });
  const propertiesQuery = useQuery({ queryKey: ["properties"], queryFn: () => api<PropertiesResponse>("/properties") });
  const paymentsQuery = useQuery({
    queryKey: ["payments", month],
    queryFn: () => api<PaymentsResponse>(`/payments?month=${month}`),
  });
  const repairsQuery = useQuery({ queryKey: ["repairs"], queryFn: () => api<RepairsData>("/repairs") });
  const teamQuery = useQuery({ queryKey: ["team"], queryFn: () => api<TeamResponse>("/team") });

  const [renamingWorkspace, setRenamingWorkspace] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceMsg, setWorkspaceMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const renameWorkspace = useMutation({
    mutationFn: async () =>
      api<{ workspace: { id: string; name: string } }>("/workspace", {
        method: "PATCH",
        body: JSON.stringify({ name: workspaceName.trim() }),
      }),
    onSuccess: async () => {
      setRenamingWorkspace(false);
      setWorkspaceMsg({ tone: "ok", text: "Workspace name updated." });
      await refresh();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["profile"] }),
        queryClient.invalidateQueries({ queryKey: ["team"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    },
    onError: (err: Error) => setWorkspaceMsg({ tone: "err", text: err.message }),
  });

  const profile = profileQuery.data;
  const dashboard = dashboardQuery.data;
  const properties = propertiesQuery.data;
  const payments = paymentsQuery.data;
  const repairs = repairsQuery.data;
  const team = teamQuery.data;

  const stats = dashboard?.stats;
  const recentPayments = payments?.payments.slice(0, 5) ?? [];
  const recentRepairs = repairs?.repairs.slice(0, 4) ?? [];
  const accountActivity = (dashboard?.activity ?? []).filter((item) => !isAgent || item.type !== "repair");
  const board = dashboard?.board;
  const boardTotal = board ? board.paid.length + board.dueSoon.length + board.overdue.length : 0;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Account</p>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">
            {profile?.user.name ?? "Your account"}
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            Your identity, portfolio and every record attached to this account.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/profile" className="btn-ghost">
            <UserRound size={16} /> Edit profile
          </Link>
          <Link to="/app/settings" className="btn-soft">
            <Settings size={15} /> Settings
          </Link>
        </div>
      </header>

      {profileQuery.isLoading ? (
        <Skeleton className="h-[188px] w-full" />
      ) : profileQuery.error || !profile ? (
        <div className="card flex flex-col items-center px-6 py-10 text-center">
          <p className="text-[14px] text-muted">Could not load this account right now.</p>
          <button type="button" className="btn-ghost mt-4" onClick={() => void profileQuery.refetch()}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50] px-5 py-6 text-white shadow-[0_24px_60px_-32px_rgba(16,45,80,0.7)] sm:px-7">
            <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/12 text-[22px] font-bold ring-1 ring-white/25">
                  {initials(profile.user.name)}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-[22px] font-bold tracking-[-0.01em]">{profile.user.name}</h2>
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-lime">
                      {profile.user.role}
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-white/70">
                    {profile.workspace?.name ?? "No workspace linked"} · Member since{" "}
                    {profile.user.createdAt
                      ? new Date(profile.user.createdAt).toLocaleDateString("en-NG", {
                          month: "long",
                          year: "numeric",
                        })
                      : "—"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-[12px] text-white/80">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1">
                      <Mail size={13} /> {profile.user.email}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1">
                      <Phone size={13} /> {profile.user.phone || "No phone added"}
                    </span>
                    {profile.user.role === "owner" ? (
                      <Link
                        to="/billing?plan=growth"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 transition hover:bg-white/20"
                      >
                        <CreditCard size={13} /> Plan & billing
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 lg:min-w-[320px]">
                {[
                  { label: "Properties", value: profile.counts.properties },
                  { label: "Tenants", value: profile.counts.tenants },
                  { label: "Team", value: profile.counts.team },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-white/10 px-2 py-3 text-center">
                    <p className="font-display text-[20px] font-bold">{item.value}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-white/60">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
            <StatCard
              label="Expected this month"
              value={stats ? naira(stats.expectedKobo) : "—"}
              hint={dashboard?.monthLabel ?? "This month"}
              icon={CalendarDays}
              tone="navy"
            />
            <StatCard
              label="Collected"
              value={stats ? naira(stats.collectedKobo) : "—"}
              hint={stats ? `${stats.collectedPct}% of expected rent` : "No data yet"}
              icon={CreditCard}
              tone="green"
            />
            <StatCard
              label="Outstanding"
              value={stats ? naira(stats.outstandingKobo) : "—"}
              hint={stats ? `${stats.overdueCount} overdue` : "No data yet"}
              icon={Banknote}
              tone="rose"
            />
            <StatCard
              label="Occupancy"
              value={stats ? `${stats.occupancyPct}%` : "—"}
              hint={stats ? `${stats.occupied} of ${stats.totalUnits} units` : "No units yet"}
              icon={Building2}
              tone="amber"
            />
          </section>

          <section className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-4">
              <section className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Rent this month</h2>
                    <p className="text-[12px] text-muted">{dashboard?.monthLabel ?? "Current billing month"}</p>
                  </div>
                  <Link
                    to="/app/payments"
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                  >
                    Payment ledger <ChevronRight size={14} />
                  </Link>
                </div>

                <p className="mt-3 font-display text-[30px] font-bold tracking-[-0.02em] text-ink">
                  {stats ? naira(stats.collectedKobo) : "—"}
                </p>
                <p className="text-[12px] text-muted">
                  {stats
                    ? `${stats.collectedPct}% of ${naira(stats.expectedKobo)} expected across ${boardTotal} active leases`
                    : "Waiting for rent data"}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper">
                  <div
                    className="h-full rounded-full bg-brand transition-all"
                    style={{ width: `${stats?.collectedPct ?? 0}%` }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { label: "Paid", value: board?.paid.length ?? 0, tone: "text-[#226B4F]" },
                    { label: "Due soon", value: board?.dueSoon.length ?? 0, tone: "text-[#A65F00]" },
                    { label: "Overdue", value: board?.overdue.length ?? 0, tone: "text-danger" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl bg-paper px-3 py-2.5">
                      <p className={clsx("font-display text-[18px] font-bold", item.tone)}>{item.value}</p>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card overflow-hidden">
                <div className="flex items-center justify-between px-5 pt-5">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Recent payments</h2>
                    <p className="text-[12px] text-muted">
                      {payments ? `${payments.totals.count} payments · ${naira(payments.totals.amountKobo)} this month` : "This month"}
                    </p>
                  </div>
                  <Link
                    to="/app/payments"
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                  >
                    All <ArrowRight size={13} />
                  </Link>
                </div>

                <div className="mt-3 divide-y divide-line/70">
                  {paymentsQuery.isLoading ? (
                    <div className="space-y-2 p-5">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ) : recentPayments.length === 0 ? (
                    <p className="px-5 py-8 text-center text-[13px] text-muted">
                      No payments recorded this month yet.
                    </p>
                  ) : (
                    recentPayments.map((payment) => (
                      <Link
                        key={payment.id}
                        to={`/r/${payment.reference}`}
                        className="group flex items-center gap-3 px-5 py-3 transition hover:bg-[#FBFCFA]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8F3ED] text-[#226B4F]">
                          {payment.method === "cash" ? <Banknote size={15} /> : <CreditCard size={15} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink group-hover:text-brand">
                            {payment.tenantName}
                          </span>
                          <span className="block truncate text-[11px] text-muted">
                            {payment.propertyName} · {payment.unitLabel} · {dateTimeLabel(payment.paidAt)}
                          </span>
                        </span>
                        <span className="text-right">
                          <span className="block font-display text-[13px] font-semibold text-ink">
                            {naira(payment.amountKobo)}
                          </span>
                          <span className="block text-[10px] uppercase tracking-[0.08em] text-faint">
                            {payment.method}
                          </span>
                        </span>
                        <ChevronRight size={15} className="text-faint group-hover:text-brand" />
                      </Link>
                    ))
                  )}
                </div>
              </section>

              {!isAgent ? (
              <section className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Complaints</h2>
                    <p className="text-[12px] text-muted">Complaints raised across your properties</p>
                  </div>
                  <Link
                    to="/app/repairs"
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                  >
                    Complaints <ChevronRight size={14} />
                  </Link>
                </div>

                {repairs ? (
                  <div className="mt-3 flex flex-wrap gap-2 px-5">
                    {[
                      { label: "New", value: repairs.counts.new, tone: "bg-[#EAF2FB] text-[#1F5FA8]" },
                      { label: "In progress", value: repairs.counts.in_progress, tone: "bg-[#FBEFDD] text-[#A65F00]" },
                      { label: "Resolved", value: repairs.counts.resolved, tone: "bg-[#E7F2EC] text-[#2F7D5F]" },
                    ].map((item) => (
                      <span key={item.label} className={clsx("chip", item.tone)}>
                        {item.value} {item.label}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="mt-3 divide-y divide-line/70">
                  {recentRepairs.length === 0 ? (
                    <p className="px-5 py-8 text-center text-[13px] text-muted">No complaints yet.</p>
                  ) : (
                    recentRepairs.map((repair) => (
                      <Link
                        key={repair.id}
                        to={`/app/repairs/${repair.id}`}
                        className="group flex items-center gap-3 px-5 py-3 transition hover:bg-[#FBFCFA]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FDF3E3] text-[#A65F00]">
                          <Wrench size={15} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink group-hover:text-brand">
                            {repair.title}
                          </span>
                          <span className="block truncate text-[11px] text-muted">
                            {repair.propertyName ?? "Unassigned"} · {repair.unitLabel ?? "No unit"} ·{" "}
                            {timeAgo(repair.createdAt)}
                          </span>
                        </span>
                        <UrgencyBadge urgency={repair.urgency} />
                        <StatusBadge status={repair.status} />
                      </Link>
                    ))
                  )}
                </div>
              </section>
            ) : null}

              <section className="card overflow-hidden">
                <div className="flex items-center justify-between px-5 pt-5">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Properties</h2>
                    <p className="text-[12px] text-muted">
                      {properties
                        ? `${properties.totals.propertyCount} properties · ${properties.totals.unitCount} units`
                        : "Your portfolio"}
                    </p>
                  </div>
                  <Link
                    to="/app/properties"
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                  >
                    Portfolio <ChevronRight size={14} />
                  </Link>
                </div>

                <div className="mt-3 divide-y divide-line/70">
                  {propertiesQuery.isLoading ? (
                    <div className="space-y-2 p-5">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ) : (properties?.properties.length ?? 0) === 0 ? (
                    <p className="px-5 py-8 text-center text-[13px] text-muted">
                      No properties yet — add one to start tracking rent.
                    </p>
                  ) : (
                    properties?.properties.map((property) => (
                      <Link
                        key={property.id}
                        to={`/app/properties/${property.id}`}
                        className="group flex items-center gap-3 px-5 py-3 transition hover:bg-[#FBFCFA]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF2FB] text-brand">
                          <Building2 size={15} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink group-hover:text-brand">
                            {property.name}
                          </span>
                          <span className="block truncate text-[11px] text-muted">
                            {property.city}, {property.state} · {property.unitCount} units · {property.occupied} occupied
                          </span>
                        </span>
                        <span className="text-right">
                          <span className="block font-display text-[13px] font-semibold text-ink">
                            {naira(property.monthlyIncomeKobo, { compact: true })}
                          </span>
                          <span className="block text-[10px] uppercase tracking-[0.08em] text-faint">per month</span>
                        </span>
                        <ChevronRight size={15} className="text-faint group-hover:text-brand" />
                      </Link>
                    ))
                  )}
                </div>
              </section>
            </div>

            <div className="space-y-4">
              <section className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Account details</h2>
                    <p className="text-[12px] text-muted">How you sign in and who you are in Haven</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                    <IdCard size={17} />
                  </span>
                </div>

                <dl className="mt-4 space-y-2.5">
                  <DetailRow icon={Mail} label="Sign-in email" value={profile.user.email} />
                  <DetailRow icon={Phone} label="Phone" value={profile.user.phone || "Not added yet"} muted={!profile.user.phone} />
                  <DetailRow icon={ShieldCheck} label="Role" value={profile.user.role} capitalize />
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper text-muted">
                      <Building2 size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Workspace</dt>
                      {renamingWorkspace ? (
                        <dd className="mt-1.5">
                          <form
                            onSubmit={(event) => {
                              event.preventDefault();
                              if (workspaceName.trim().length < 2) return;
                              setWorkspaceMsg(null);
                              renameWorkspace.mutate();
                            }}
                          >
                          <label className="sr-only" htmlFor="account-workspace-name">
                            Workspace name
                          </label>
                          <input
                            id="account-workspace-name"
                            className="field h-9 text-[13px]"
                            value={workspaceName}
                            onChange={(event) => setWorkspaceName(event.target.value)}
                            minLength={2}
                            maxLength={60}
                            autoFocus
                            required
                          />
                          <div className="mt-1.5 flex gap-1.5">
                            <button
                              type="submit"
                              className="btn-primary h-8 px-3 text-[12px]"
                              disabled={renameWorkspace.isPending || workspaceName.trim().length < 2}
                            >
                              {renameWorkspace.isPending ? <Spinner /> : null} Save
                            </button>
                            <button
                              type="button"
                              className="btn-ghost h-8 px-3 text-[12px]"
                              onClick={() => {
                                setRenamingWorkspace(false);
                                setWorkspaceMsg(null);
                              }}
                              disabled={renameWorkspace.isPending}
                            >
                              Cancel
                            </button>
                          </div>
                          </form>
                        </dd>
                      ) : (
                        <dd className="truncate text-[13px] font-medium text-ink">
                          {profile.workspace?.name ?? "Not linked"}
                        </dd>
                      )}
                    </div>
                    {profile.workspace && !renamingWorkspace ? (
                      <button
                        type="button"
                        className="btn-soft h-8 shrink-0 gap-1 px-2.5 text-[11px]"
                        onClick={() => {
                          setWorkspaceName(profile.workspace?.name ?? "");
                          setWorkspaceMsg(null);
                          setRenamingWorkspace(true);
                        }}
                      >
                        <Pencil size={12} /> Rename
                      </button>
                    ) : null}
                  </div>
                  <DetailRow
                    icon={CalendarDays}
                    label="Member since"
                    value={profile.user.createdAt ? dateLabel(profile.user.createdAt) : "—"}
                  />
                </dl>

                {workspaceMsg ? (
                  <p
                    className={clsx(
                      "mt-2 rounded-lg px-3 py-2 text-[12px] font-medium",
                      workspaceMsg.tone === "ok" ? "bg-[#E8F3ED] text-[#226B4F]" : "bg-danger-soft text-danger",
                    )}
                  >
                    {workspaceMsg.text}
                  </p>
                ) : null}

                <Link
                  to="/app/profile"
                  className="mt-4 flex items-center justify-center gap-1 border-t border-line/70 pt-3 text-[12px] font-semibold text-brand hover:underline"
                >
                  Manage name, phone and password <ChevronRight size={13} />
                </Link>
              </section>

              <section className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Team</h2>
                    <p className="text-[12px] text-muted">
                      {team ? `${team.members.length} people in ${team.workspace?.name ?? "this workspace"}` : "People with access"}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F2EC] text-[#2F7D5F]">
                    <Users size={17} />
                  </span>
                </div>

                <div className="mt-4 space-y-2">
                  {teamQuery.isLoading ? (
                    <>
                      <Skeleton className="h-11 w-full" />
                      <Skeleton className="h-11 w-full" />
                    </>
                  ) : (team?.members.length ?? 0) === 0 ? (
                    <p className="text-[12px] text-muted">No team members yet.</p>
                  ) : (
                    team?.members.map((member) => (
                      <div key={member.id} className="flex items-center gap-2.5">
                        <Avatar name={member.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-ink">{member.name}</p>
                          <p className="truncate text-[11px] text-muted">{member.email}</p>
                        </div>
                        <span className={clsx("chip capitalize", roleTone[member.role] ?? roleTone.tenant)}>
                          {member.role}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <Link
                  to="/app/settings"
                  className="mt-4 flex items-center justify-center gap-1 border-t border-line/70 pt-3 text-[12px] font-semibold text-brand hover:underline"
                >
                  Manage team in settings <ChevronRight size={13} />
                </Link>
              </section>

              {!isAgent ? (
              <section className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Notifications</h2>
                    <p className="text-[12px] text-muted">Where rent reminders reach your tenants</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
                    <Bell size={17} />
                  </span>
                </div>

                <div className="mt-4 space-y-2">
                  {[
                    { key: "whatsapp", label: "WhatsApp", on: profile.settings.whatsapp },
                    { key: "sms", label: "SMS", on: profile.settings.sms },
                    { key: "email", label: "Email", on: profile.settings.email },
                  ].map((channel) => (
                    <div key={channel.key} className="flex items-center justify-between rounded-xl bg-paper px-3 py-2.5">
                      <span className="text-[13px] font-medium text-ink">{channel.label}</span>
                      <span
                        className={clsx(
                          "chip",
                          channel.on ? "bg-[#E8F3ED] text-[#226B4F]" : "bg-[#EEF1EE] text-[#5C6B65]",
                        )}
                      >
                        {channel.on ? "On" : "Off"}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-muted">
                  <Send size={12} className="mt-0.5 shrink-0" />
                  Reminders go out {profile.settings.reminderDays} day
                  {profile.settings.reminderDays === 1 ? "" : "s"} before rent is due.
                </p>

                <Link
                  to="/app/settings"
                  className="mt-3 flex items-center justify-center gap-1 border-t border-line/70 pt-3 text-[12px] font-semibold text-brand hover:underline"
                >
                  Change notification settings <ChevronRight size={13} />
                </Link>
              </section>
            ) : null}

              <section className="card p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Recent activity</h2>
                    <p className="text-[12px] text-muted">Everything that moved in your account</p>
                  </div>
                  <Link to="/app/payments" className="text-muted hover:text-ink" aria-label="Open payments">
                    <ArrowRight size={16} />
                  </Link>
                </div>

                <ol className="mt-4 space-y-0">
                  {(accountActivity ?? []).slice(0, 6).map((item, index) => (
                    <li key={item.id} className="relative flex gap-3 pb-4">
                      {index < Math.min(accountActivity.length, 6) - 1 ? (
                        <span className="absolute left-[15px] top-8 h-[calc(100%-16px)] w-px bg-line" />
                      ) : null}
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
                        <p className="text-[13px] font-semibold text-ink">{item.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-[12px] leading-5 text-muted">{item.subtitle}</p>
                        <p className="mt-0.5 text-[11px] text-faint">{timeAgo(item.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                {!dashboardQuery.isLoading && accountActivity.length === 0 ? (
                  <p className="text-[12px] text-muted">Nothing has happened yet.</p>
                ) : null}
              </section>

              <section className="card p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-ink">Session</h2>
                    <p className="mt-0.5 text-[12px] text-muted">End this session on this device.</p>
                  </div>
                  <button
                    type="button"
                    className="btn-ghost text-danger hover:border-danger/30 hover:bg-danger-soft"
                    onClick={() => {
                      logout();
                      navigate("/login");
                    }}
                  >
                    Sign out
                  </button>
                </div>
              </section>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: typeof CalendarDays;
  tone: "navy" | "green" | "rose" | "amber";
}) {
  const toneClass = {
    navy: "bg-[#EAF2FB] text-brand",
    green: "bg-[#E7F2EC] text-[#2F7D5F]",
    rose: "bg-[#FEECEA] text-danger",
    amber: "bg-[#FBEFDD] text-[#A65F00]",
  }[tone];

  return (
    <div className="card px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">{label}</p>
        <span className={clsx("flex h-7 w-7 items-center justify-center rounded-lg", toneClass)}>
          <Icon size={14} />
        </span>
      </div>
      <p className="mt-1 font-display text-[20px] font-bold text-ink">{value}</p>
      <p className="text-[11px] text-faint">{hint}</p>
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
  muted = false,
  capitalize = false,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
  muted?: boolean;
  capitalize?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper text-muted">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">{label}</dt>
        <dd
          className={clsx(
            "truncate text-[13px] font-medium",
            muted ? "text-faint" : "text-ink",
            capitalize && "capitalize",
          )}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
