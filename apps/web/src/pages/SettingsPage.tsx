import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Check, Megaphone, MessageCircle, Plug, Send, ShieldCheck, Users } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { NotificationSettings, SessionUser } from "../lib/types";
import { timeAgo } from "../lib/format";
import { Avatar, EmptyState, Skeleton, Spinner } from "../components/ui";

type SettingsResponse = {
  user: SessionUser;
  settings: NotificationSettings;
  integrations: { paystack: boolean; whatsapp: boolean; sms: boolean };
};

type TeamResponse = {
  workspace: { id: string; name: string } | null;
  members: { id: string; name: string; email: string; phone: string | null; role: string; initials: string }[];
  tenants: { id: string; name: string; phone: string; email: string | null; initials: string }[];
};

type AnnouncementsResponse = {
  announcements: { id: string; title: string; body: string; createdAt: string; authorName: string | null }[];
};

const roleTone: Record<string, string> = {
  owner: "bg-[#EAF2FB] text-[#1F5FA8]",
  agent: "bg-[#E7F2EC] text-[#2F7D5F]",
  caretaker: "bg-[#FBEFDD] text-[#A65F00]",
  tenant: "bg-[#EEF1EE] text-[#5C6B65]",
};

export function SettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["settings"],
    queryFn: () => api<SettingsResponse>("/settings"),
  });
  const { data: team } = useQuery({ queryKey: ["team"], queryFn: () => api<TeamResponse>("/team") });
  const { data: announcements } = useQuery({
    queryKey: ["announcements"],
    queryFn: () => api<AnnouncementsResponse>("/announcements"),
  });

  const [notifications, setNotifications] = useState<NotificationSettings>({
    whatsapp: true,
    sms: true,
    email: true,
    reminderDays: 3,
  });

  useEffect(() => {
    if (data?.settings) setNotifications(data.settings);
  }, [data?.settings]);

  const save = useMutation({
    mutationFn: async (input: NotificationSettings) =>
      api("/settings/notifications", { method: "PATCH", body: JSON.stringify(input) }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["settings"] }),
  });

  function update(patch: Partial<NotificationSettings>) {
    setNotifications((current) => ({ ...current, ...patch }));
    if (save.isSuccess || save.isError) save.reset();
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Workspace</p>
        <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Settings</h1>
        <p className="mt-1 text-[14px] text-muted">
          {team?.workspace?.name ?? "Your portfolio"} · signed in as {data?.user.name} ({data?.user.role})
        </p>
      </header>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Notifications</h2>
              <p className="text-[12px] text-muted">How you and your tenants hear from Haven.</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
              <BellRing size={17} />
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {(
              [
                { key: "whatsapp", label: "WhatsApp reminders", hint: "Primary channel in Nigeria" },
                { key: "sms", label: "SMS fallback", hint: "When WhatsApp is unavailable" },
                { key: "email", label: "Email receipts", hint: "Statements and documents" },
              ] as const
            ).map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3.5 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-ink">{item.label}</p>
                  <p className="text-[11px] text-muted">{item.hint}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifications[item.key]}
                  aria-label={item.label}
                  onClick={() => update({ [item.key]: !notifications[item.key] } as Partial<NotificationSettings>)}
                  className={clsx(
                    "relative h-6 w-11 shrink-0 rounded-full transition",
                    notifications[item.key] ? "bg-brand" : "bg-[#D7DCD6]",
                  )}
                >
                  <span
                    className={clsx(
                      "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
                      notifications[item.key] ? "left-[22px]" : "left-0.5",
                    )}
                  />
                </button>
              </div>
            ))}

            <div className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3.5 py-3">
              <div>
                <p className="text-[13px] font-semibold text-ink">Remind me before rent is due</p>
                <p className="text-[11px] text-muted">
                  Days ahead of the due date. Automatic WhatsApp reminders run every morning once connected.
                </p>
              </div>
              <select
                className="field h-9 w-[92px] text-[13px]"
                value={notifications.reminderDays}
                onChange={(event) => update({ reminderDays: Number(event.target.value) })}
                aria-label="Reminder days"
              >
                {[1, 2, 3, 5, 7, 10].map((days) => (
                  <option key={days} value={days}>
                    {days} days
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary mt-4 w-full"
            disabled={save.isPending}
            onClick={() => save.mutate(notifications)}
          >
            {save.isPending ? <Spinner /> : save.isSuccess ? <Check size={16} /> : null}
            {save.isSuccess ? "Saved" : "Save preferences"}
          </button>
          {save.isError ? (
            <p className="mt-2 text-[12px] text-danger">
              {(save.error as Error).message || "Could not save your preferences."}
            </p>
          ) : null}
        </section>

        <section className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Integrations</h2>
              <p className="text-[12px] text-muted">What is connected in this workspace right now.</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F2EC] text-[#2F7D5F]">
              <Plug size={17} />
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {[
              {
                label: "Paystack card checkout",
                desc: data?.integrations.paystack
                  ? "Card payments are live for tenants."
                  : "Not connected. Tenants still pay by transfer.",
                ok: Boolean(data?.integrations.paystack),
              },
              {
                label: "WhatsApp Business API",
                desc: data?.integrations.whatsapp
                  ? "Reminders are sent from Haven's WhatsApp number with delivery tracking."
                  : "Not connected. Reminders open a pre-filled WhatsApp chat on your phone.",
                ok: Boolean(data?.integrations.whatsapp),
              },
              {
                label: "SMS provider",
                desc: "Fallback alerts are queued for when a provider is connected.",
                ok: false,
              },
              {
                label: "NDPA 2023",
                desc: "Tenant data stays in your workspace. Access is role-scoped.",
                ok: true,
              },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-3 rounded-xl border border-line/70 px-3.5 py-3">
                <span
                  className={clsx(
                    "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                    item.ok ? "bg-[#E8F3ED] text-[#226B4F]" : "bg-[#EEF1EE] text-muted",
                  )}
                >
                  {item.ok ? <Check size={13} strokeWidth={3} /> : <Plug size={12} />}
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-ink">{item.label}</p>
                  <p className="text-[11px] leading-5 text-muted">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Team</h2>
              <p className="text-[12px] text-muted">{team?.members.length ?? 0} people can sign in to this workspace.</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
              <Users size={17} />
            </span>
          </div>
          <div className="mt-4 divide-y divide-line/70">
            {(team?.members ?? []).map((member) => (
              <div key={member.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={member.name} size="sm" tone={member.role === "owner" ? "navy" : "forest"} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{member.name}</p>
                  <p className="truncate text-[11px] text-muted">{member.email}</p>
                </div>
                <span className={clsx("chip capitalize", roleTone[member.role] ?? roleTone.tenant)}>{member.role}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-paper px-3.5 py-3">
            <p className="text-[12px] text-muted">Tenants on portal</p>
            <p className="text-[13px] font-semibold text-ink">{team?.tenants.length ?? 0}</p>
          </div>
        </section>

        <AnnouncementsCard
          announcements={announcements?.announcements ?? []}
          onPosted={() => void queryClient.invalidateQueries({ queryKey: ["announcements"] })}
        />
      </div>
    </div>
  );
}

function AnnouncementsCard({
  announcements,
  onPosted,
}: {
  announcements: AnnouncementsResponse["announcements"];
  onPosted: () => void;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  const post = useMutation({
    mutationFn: async () => api("/announcements", { method: "POST", body: JSON.stringify({ title, body }) }),
    onSuccess: () => {
      setTitle("");
      setBody("");
      onPosted();
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <section className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-[17px] font-semibold text-ink">Announcements</h2>
          <p className="text-[12px] text-muted">Notes that reach every tenant in the portal.</p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
          <Megaphone size={17} />
        </span>
      </div>

      <div className="mt-4 space-y-2">
        <input
          className="field"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Title, e.g. Water maintenance on Saturday"
          aria-label="Announcement title"
        />
        <div className="flex gap-2">
          <textarea
            className="field h-20 resize-none py-2.5"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Short message for tenants"
            aria-label="Announcement body"
          />
          <button
            type="button"
            className="btn-primary h-auto w-[52px] shrink-0"
            disabled={post.isPending || title.trim().length < 3 || body.trim().length < 3}
            onClick={() => {
              setError(null);
              post.mutate();
            }}
            aria-label="Post announcement"
          >
            {post.isPending ? <Spinner /> : <Send size={16} />}
          </button>
        </div>
        {error ? <p className="text-[12px] text-danger">{error}</p> : null}
      </div>

      <div className="mt-4 space-y-2">
        {announcements.length === 0 ? (
          <EmptyState title="No announcements yet" description="Post one and it appears instantly in the tenant portal." />
        ) : (
          announcements.slice(0, 6).map((item) => (
            <div key={item.id} className="rounded-xl border border-line/70 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-ink">{item.title}</p>
                <span className="text-[10px] text-faint">{timeAgo(item.createdAt)}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-muted">{item.body}</p>
              <p className="mt-1 flex items-center gap-1 text-[10px] text-faint">
                <ShieldCheck size={11} /> {item.authorName ?? "Haven"}
              </p>
            </div>
          ))
        )}
      </div>
      <CardIconNote />
    </section>
  );
}

function CardIconNote() {
  return (
    <p className="flex items-center gap-1.5 pt-1 text-[11px] text-faint">
      <MessageCircle size={12} /> Tenants see announcements under Updates in their portal.
    </p>
  );
}
