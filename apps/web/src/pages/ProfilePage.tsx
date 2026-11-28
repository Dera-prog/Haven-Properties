import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import { phoneDigits } from "../lib/format";
import type { ProfileData, SessionUser } from "../lib/types";
import { useAuth } from "../lib/session";
import { PasswordInput, Skeleton, Spinner } from "../components/ui";

const roleTone: Record<string, string> = {
  owner: "bg-[#EAF2FB] text-[#1F5FA8]",
  agent: "bg-[#E7F2EC] text-[#2F7D5F]",
  caretaker: "bg-[#FBEFDD] text-[#A65F00]",
  tenant: "bg-[#EEF1EE] text-[#5C6B65]",
};

type Message = { tone: "ok" | "err"; text: string } | null;

export function ProfilePage() {
  const { user, refresh, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["profile"],
    queryFn: () => api<ProfileData>("/profile"),
  });

  const [form, setForm] = useState({ name: "", phone: "" });
  const [detailsMsg, setDetailsMsg] = useState<Message>(null);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [passwordMsg, setPasswordMsg] = useState<Message>(null);

  useEffect(() => {
    if (data?.user) setForm({ name: data.user.name, phone: phoneDigits(data.user.phone ?? "") });
  }, [data?.user]);

  const saveDetails = useMutation({
    mutationFn: async () =>
      api<{ user: SessionUser }>("/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: form.name.trim(), phone: form.phone.trim() }),
      }),
    onSuccess: async () => {
      await refresh();
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      setDetailsMsg({ tone: "ok", text: "Profile updated." });
    },
    onError: (err: Error) => setDetailsMsg({ tone: "err", text: err.message }),
  });

  const changePassword = useMutation({
    mutationFn: async () =>
      api("/profile/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: passwords.current, newPassword: passwords.next }),
      }),
    onSuccess: () => {
      setPasswords({ current: "", next: "", confirm: "" });
      setPasswordMsg({ tone: "ok", text: "Password changed. Use it the next time you sign in." });
    },
    onError: (err: Error) => setPasswordMsg({ tone: "err", text: err.message }),
  });

  const current = data?.user ?? user;
  const memberSince = data?.user.createdAt
    ? new Date(data.user.createdAt).toLocaleDateString("en-NG", { month: "long", year: "numeric" })
    : "—";
  const mismatch = Boolean(passwords.confirm) && passwords.next !== passwords.confirm;
  const passwordReady =
    passwords.current.length > 0 && passwords.next.length >= 11 && passwords.next === passwords.confirm;
  const detailsReady = form.name.trim().length >= 2 && form.phone.length === 11;

  const isAgent = current?.role === "agent";
  const quickLinks = [
    { to: "/app/properties", label: "Current Properties", icon: Building2 },
    { to: "/app/reports", label: isAgent ? "Agent reports" : "Owner reports", icon: BarChart3 },
    { to: "/app/settings", label: "Workspace settings", icon: Settings },
  ];

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Account</p>
        <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Your profile</h1>
        <p className="mt-1 text-[14px] text-muted">How you appear in Haven, and how your account stays secure.</p>
      </header>

      {isLoading ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <Skeleton className="h-[360px] w-full" />
          <div className="space-y-4">
            <Skeleton className="h-[220px] w-full" />
            <Skeleton className="h-[260px] w-full" />
          </div>
        </div>
      ) : error || !data || !current ? (
        <div className="card flex flex-col items-center px-6 py-10 text-center">
          <p className="text-[14px] text-muted">Could not load your profile right now.</p>
          <button type="button" className="btn-ghost mt-4" onClick={() => void refetch()}>
            Try again
          </button>
        </div>
      ) : (
        <section className="grid items-start gap-4 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <div className="space-y-4">
            <section className="card overflow-hidden">
              <div className="h-24 bg-gradient-to-br from-[#1B5DA6] via-[#174F8F] to-[#102D50]" />
              <div className="px-5 pb-5">
                <span className="-mt-10 flex h-20 w-20 items-center justify-center rounded-full bg-white text-[26px] font-bold text-brand shadow-md ring-4 ring-white">
                  {initials(current.name)}
                </span>
                <h2 className="mt-3 font-display text-[20px] font-bold tracking-[-0.01em] text-ink">{current.name}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className={clsx("chip capitalize", roleTone[current.role] ?? roleTone.tenant)}>{current.role}</span>
                  {data.workspace ? <span className="chip bg-paper text-muted">{data.workspace.name}</span> : null}
                </div>

                <dl className="mt-4 space-y-2.5 border-t border-line/70 pt-4">
                  <InfoRow icon={Mail} label="Email" value={current.email} />
                  <InfoRow
                    icon={Phone}
                    label="Phone"
                    value={current.phone || "Not added yet"}
                    muted={!current.phone}
                  />
                  <InfoRow icon={CalendarDays} label="Member since" value={memberSince} />
                </dl>
              </div>
            </section>

            <section className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-ink">Workspace</h2>
                  <p className="text-[12px] text-muted">{data.workspace?.name ?? "Not linked to a workspace"}</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                  <Building2 size={17} />
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                {[
                  { label: "Current Properties", value: data.counts.properties },
                  { label: "Sold", value: data.counts.sold },
                  { label: "Rented", value: data.counts.rented },
                  { label: "Team", value: data.counts.team },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-paper px-2 py-3 text-center">
                    <p className="font-display text-[20px] font-bold text-ink">{item.value}</p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{item.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 space-y-1">
                {quickLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="group flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold text-brand transition hover:bg-paper"
                  >
                    <link.icon size={15} />
                    <span className="flex-1">{link.label}</span>
                    <ChevronRight
                      size={15}
                      className="text-faint transition group-hover:translate-x-0.5 group-hover:text-brand"
                    />
                  </Link>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-4">
            <section className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-ink">Personal details</h2>
                  <p className="text-[12px] text-muted">This is the name your team and tenants see.</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                  <UserRound size={17} />
                </span>
              </div>

              <form
                className="mt-4 grid gap-4 sm:grid-cols-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  setDetailsMsg(null);
                  saveDetails.mutate();
                }}
              >
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="profile-name">
                    Full name
                  </label>
                  <input
                    id="profile-name"
                    className="field"
                    value={form.name}
                    onChange={(event) => {
                      setForm({ ...form, name: event.target.value });
                      setDetailsMsg(null);
                    }}
                    placeholder="Ngozi Adeyemi"
                    autoComplete="name"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="profile-phone">
                    Phone
                  </label>
                  <input
                    id="profile-phone"
                    className="field"
                    inputMode="numeric"
                    maxLength={11}
                    pattern="[0-9]{11}"
                    title="Enter an 11-digit phone number"
                    value={form.phone}
                    onChange={(event) => {
                      setForm({ ...form, phone: phoneDigits(event.target.value) });
                      setDetailsMsg(null);
                    }}
                    placeholder="08030000000"
                    autoComplete="tel"
                  />
                  {form.phone.length > 0 && form.phone.length < 11 ? (
                    <p className="mt-1 text-[11px] text-faint">Phone numbers are 11 digits.</p>
                  ) : null}
                </div>
                <div>
                  <label className="label" htmlFor="profile-email">
                    Email
                  </label>
                  <input
                    id="profile-email"
                    className="field bg-paper text-muted"
                    value={current.email}
                    readOnly
                    disabled
                  />
                </div>
                <div className="sm:col-span-2">
                  <p className="text-[11px] leading-5 text-faint">
                    Email is used to sign in, so it cannot be changed here. Ask support if it needs to move.
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                  <SaveMessage message={detailsMsg} />
                  <button
                    type="submit"
                    className="btn-primary w-full sm:w-auto"
                    disabled={saveDetails.isPending || !detailsReady}
                  >
                    {saveDetails.isPending ? <Spinner /> : <Check size={16} />} Save changes
                  </button>
                </div>
              </form>
            </section>

            <section className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-ink">Password</h2>
                  <p className="text-[12px] text-muted">Use at least 11 characters. A phrase works well.</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F2EC] text-[#2F7D5F]">
                  <KeyRound size={17} />
                </span>
              </div>

              <form
                className="mt-4 grid gap-4 sm:grid-cols-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  setPasswordMsg(null);
                  changePassword.mutate();
                }}
              >
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="profile-current-password">
                    Current password
                  </label>
                  <PasswordInput
                    id="profile-current-password"
                    value={passwords.current}
                    onChange={(event) => {
                      setPasswords({ ...passwords, current: event.target.value });
                      setPasswordMsg(null);
                    }}
                    autoComplete="current-password"
                    placeholder="Your current password"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="profile-new-password">
                    New password
                  </label>
                  <PasswordInput
                    id="profile-new-password"
                    value={passwords.next}
                    onChange={(event) => {
                      setPasswords({ ...passwords, next: event.target.value });
                      setPasswordMsg(null);
                    }}
                    autoComplete="new-password"
                    placeholder="At least 11 characters"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="profile-confirm-password">
                    Confirm new password
                  </label>
                  <PasswordInput
                    id="profile-confirm-password"
                    className={mismatch ? "border-danger/60 focus:border-danger" : undefined}
                    value={passwords.confirm}
                    onChange={(event) => {
                      setPasswords({ ...passwords, confirm: event.target.value });
                      setPasswordMsg(null);
                    }}
                    autoComplete="new-password"
                    placeholder="Repeat new password"
                    aria-invalid={mismatch}
                  />
                  {mismatch ? <p className="mt-1 text-[11px] text-danger">Passwords do not match.</p> : null}
                </div>
                <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                  <SaveMessage message={passwordMsg} />
                  <button
                    type="submit"
                    className="btn-primary w-full sm:w-auto"
                    disabled={changePassword.isPending || !passwordReady}
                  >
                    {changePassword.isPending ? <Spinner /> : <ShieldCheck size={16} />} Update password
                  </button>
                </div>
              </form>
            </section>

            <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Sign out</h2>
                <p className="mt-0.5 text-[12px] text-muted">End this session on this device. You can sign back in anytime.</p>
              </div>
              <button
                type="button"
                className="btn-ghost w-full text-danger hover:border-danger/30 hover:bg-danger-soft sm:w-auto"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
              >
                <LogOut size={16} /> Sign out
              </button>
            </section>
          </div>
        </section>
      )}
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  muted = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper text-muted">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">{label}</dt>
        <dd className={clsx("truncate text-[13px] font-medium", muted ? "text-faint" : "text-ink")}>{value}</dd>
      </div>
    </div>
  );
}

function SaveMessage({ message }: { message: Message }) {
  if (!message) return <span className="hidden sm:block" />;
  return (
    <p
      className={clsx(
        "rounded-lg px-3 py-2 text-[12px] font-medium",
        message.tone === "ok" ? "bg-[#E8F3ED] text-[#226B4F]" : "bg-danger-soft text-danger",
      )}
    >
      {message.text}
    </p>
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
