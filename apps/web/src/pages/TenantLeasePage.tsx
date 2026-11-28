import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Building2, CheckCircle2, KeyRound, LogOut, Mail, MapPin, Phone, UserRound } from "lucide-react";
import { api } from "../lib/api";
import type { ProfileData, SessionUser } from "../lib/types";
import { useAuth } from "../lib/session";
import { useTenantLease } from "../lib/tenant";
import { dateLabel, naira, phoneDigits, phoneForWhatsApp } from "../lib/format";
import { PasswordInput, Skeleton, Spinner } from "../components/ui";

type Message = { tone: "ok" | "err"; text: string } | null;

export function TenantLeasePage() {
  const navigate = useNavigate();
  const { logout, refresh } = useAuth();
  const { data: leaseData, isLoading: leaseLoading } = useTenantLease();
  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: () => api<ProfileData>("/profile"),
  });

  const [form, setForm] = useState({ name: "", phone: "", moveInDate: "", preferredUnit: "" });
  const [detailsMsg, setDetailsMsg] = useState<Message>(null);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [passwordMsg, setPasswordMsg] = useState<Message>(null);

  useEffect(() => {
    if (profile.data?.user) {
      setForm({
        name: profile.data.user.name,
        phone: phoneDigits(profile.data.user.phone ?? ""),
        moveInDate: profile.data.user.moveInDate ?? "",
        preferredUnit: profile.data.user.preferredUnit ?? "",
      });
    }
  }, [profile.data?.user]);

  const saveDetails = useMutation({
    mutationFn: async () =>
      api<{ user: SessionUser }>("/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          moveInDate: form.moveInDate || null,
          preferredUnit: form.preferredUnit.trim() || null,
        }),
      }),
    onSuccess: async () => {
      await refresh();
      setDetailsMsg({ tone: "ok", text: "Your details are saved." });
      void profile.refetch();
    },
    onError: (err: Error) => setDetailsMsg({ tone: "err", text: err.message }),
  });

  const savePassword = useMutation({
    mutationFn: async () =>
      api("/profile/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: passwords.current, newPassword: passwords.next }),
      }),
    onSuccess: () => {
      setPasswords({ current: "", next: "", confirm: "" });
      setPasswordMsg({ tone: "ok", text: "Password updated. Use it the next time you sign in." });
    },
    onError: (err: Error) => setPasswordMsg({ tone: "err", text: err.message }),
  });

  function submitDetails(event: React.FormEvent) {
    event.preventDefault();
    setDetailsMsg(null);
    if (form.phone.length !== 11) {
      setDetailsMsg({ tone: "err", text: "Enter an 11-digit phone number." });
      return;
    }
    saveDetails.mutate();
  }

  function submitPassword(event: React.FormEvent) {
    event.preventDefault();
    setPasswordMsg(null);
    if (passwords.next.length < 11) {
      setPasswordMsg({ tone: "err", text: "Use at least 11 characters for the new password." });
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordMsg({ tone: "err", text: "The new passwords do not match." });
      return;
    }
    savePassword.mutate();
  }

  function signOut() {
    logout();
    navigate("/tenant/login", { replace: true });
  }

  const lease = leaseData?.lease;
  const unit = leaseData?.unit;
  const property = leaseData?.property;
  const manager = leaseData?.manager;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Lease & account</p>
        <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink sm:text-[30px]">
          Your tenancy and sign-in details
        </h1>
        <p className="mt-1 text-[13px] text-muted">Keep your contact details current so your manager can reach you.</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <section className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Lease</h2>
                <p className="text-[12px] text-muted">
                  {property ? `${property.name}${unit ? ` · ${unit.label}` : ""}` : "No active lease"}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                <Building2 size={17} />
              </span>
            </div>

            {leaseLoading ? (
              <Skeleton className="mt-4 h-40 w-full" />
            ) : lease ? (
              <>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Rent</dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {naira(lease.rentKobo)} · {lease.frequency}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Installments</dt>
                    <dd className="mt-0.5 font-semibold text-ink">{lease.installments}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Lease start</dt>
                    <dd className="mt-0.5 text-ink">{dateLabel(lease.startDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Lease end</dt>
                    <dd className="mt-0.5 text-ink">{dateLabel(lease.endDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Paid into</dt>
                    <dd className="mt-0.5 text-ink">
                      {lease.virtualBank} · {lease.virtualAccountNumber}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">With Haven since</dt>
                    <dd className="mt-0.5 text-ink">{dateLabel(leaseData!.tenancy.since)}</dd>
                  </div>
                </dl>

                {property ? (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-paper px-4 py-3 text-[12px] leading-5 text-muted">
                    <MapPin size={15} className="mt-0.5 shrink-0 text-brand" />
                    <span>
                      {property.address}, {property.city}, {property.state}
                    </span>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-[13px] text-muted">
                No active lease is linked to this account. Your past payments stay in History.
              </p>
            )}
          </section>

          {manager ? (
            <section className="card p-5">
              <h2 className="font-display text-[17px] font-semibold text-ink">Property manager</h2>
              <p className="text-[12px] text-muted">{manager.workspaceName ?? "Your Haven workspace"}</p>
              <div className="mt-3 space-y-2 text-[13px]">
                <p className="flex items-center gap-2 text-ink">
                  <UserRound size={15} className="text-muted" /> {manager.name}
                </p>
                {manager.phone ? (
                  <p className="flex items-center gap-2 text-ink">
                    <Phone size={15} className="text-muted" /> {manager.phone}
                  </p>
                ) : null}
                {manager.email ? (
                  <p className="flex items-center gap-2 break-all text-ink">
                    <Mail size={15} className="text-muted" /> {manager.email}
                  </p>
                ) : null}
              </div>
              {manager.phone ? (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <a href={`tel:${manager.phone}`} className="btn-ghost">
                    <Phone size={15} /> Call
                  </a>
                  <a
                    href={`https://wa.me/${phoneForWhatsApp(manager.phone)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary"
                  >
                    WhatsApp
                  </a>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>

        <div className="space-y-4">
          <section className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Your details</h2>
                <p className="text-[12px] text-muted">These help your manager match you to your lease.</p>
              </div>
              <UserRound size={18} className="text-muted" />
            </div>

            {profile.isLoading ? (
              <Skeleton className="mt-4 h-40 w-full" />
            ) : (
              <form className="mt-4 space-y-3.5" onSubmit={submitDetails}>
                <div>
                  <label className="label" htmlFor="tenant-account-email">
                    Email
                  </label>
                  <input
                    id="tenant-account-email"
                    className="field bg-paper text-muted"
                    value={profile.data?.user.email ?? ""}
                    readOnly
                  />
                </div>
                <div>
                  <label className="label" htmlFor="tenant-account-name">
                    Full name
                  </label>
                  <input
                    id="tenant-account-name"
                    className="field"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label" htmlFor="tenant-account-phone">
                    Phone
                  </label>
                  <input
                    id="tenant-account-phone"
                    className="field"
                    inputMode="numeric"
                    maxLength={11}
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: phoneDigits(event.target.value) })}
                    placeholder="08030000000"
                    required
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="tenant-account-move-in">
                      Move-in date <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input
                      id="tenant-account-move-in"
                      type="date"
                      className="field"
                      value={form.moveInDate}
                      onChange={(event) => setForm({ ...form, moveInDate: event.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="tenant-account-unit">
                      Preferred unit <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input
                      id="tenant-account-unit"
                      className="field"
                      maxLength={60}
                      value={form.preferredUnit}
                      onChange={(event) => setForm({ ...form, preferredUnit: event.target.value })}
                      placeholder="Flat 1B or 2-bedroom"
                    />
                  </div>
                </div>

                {detailsMsg ? (
                  <p
                    className={
                      detailsMsg.tone === "ok"
                        ? "flex items-center gap-1.5 text-[12px] font-medium text-[#226B4F]"
                        : "text-[12px] font-medium text-danger"
                    }
                  >
                    {detailsMsg.tone === "ok" ? <CheckCircle2 size={14} /> : null}
                    {detailsMsg.text}
                  </p>
                ) : null}

                <button type="submit" className="btn-primary w-full" disabled={saveDetails.isPending}>
                  {saveDetails.isPending ? <Spinner /> : null} Save details
                </button>
              </form>
            )}
          </section>

          <section className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-semibold text-ink">Password</h2>
                <p className="text-[12px] text-muted">Use at least 11 characters.</p>
              </div>
              <KeyRound size={18} className="text-muted" />
            </div>

            <form className="mt-4 space-y-3.5" onSubmit={submitPassword}>
              <div>
                <label className="label" htmlFor="tenant-current-password">
                  Current password
                </label>
                <PasswordInput
                  id="tenant-current-password"
                  value={passwords.current}
                  onChange={(event) => setPasswords({ ...passwords, current: event.target.value })}
                  autoComplete="current-password"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="tenant-new-password">
                  New password
                </label>
                <PasswordInput
                  id="tenant-new-password"
                  value={passwords.next}
                  onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
                  placeholder="At least 11 characters"
                  minLength={11}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="tenant-confirm-password">
                  Confirm new password
                </label>
                <PasswordInput
                  id="tenant-confirm-password"
                  value={passwords.confirm}
                  onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })}
                  minLength={11}
                  autoComplete="new-password"
                  required
                />
              </div>

              {passwordMsg ? (
                <p
                  className={
                    passwordMsg.tone === "ok"
                      ? "flex items-center gap-1.5 text-[12px] font-medium text-[#226B4F]"
                      : "text-[12px] font-medium text-danger"
                  }
                >
                  {passwordMsg.tone === "ok" ? <CheckCircle2 size={14} /> : null}
                  {passwordMsg.text}
                </p>
              ) : null}

              <button
                type="submit"
                className="btn-ghost w-full"
                disabled={savePassword.isPending || !passwords.current || !passwords.next}
              >
                {savePassword.isPending ? <Spinner /> : <KeyRound size={15} />} Update password
              </button>
            </form>
          </section>

          <button type="button" className="btn-ghost w-full" onClick={signOut}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
