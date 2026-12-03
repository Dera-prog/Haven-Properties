import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, CreditCard, ReceiptText, Wrench } from "lucide-react";
import { clsx } from "clsx";
import { landingFor, useAuth } from "../lib/session";
import { phoneDigits } from "../lib/format";
import { Logo, PasswordInput, Spinner } from "../components/ui";

const tenantPoints = [
  { icon: CreditCard, text: "See what you owe and pay from your phone" },
  { icon: ReceiptText, text: "Every payment comes with a shareable receipt" },
  { icon: Wrench, text: "Report a repair and follow it to resolved" },
];

export function TenantAuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const mode = location.pathname.endsWith("/signup") ? "signup" : "signin";
  const { login, registerTenant } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requested, setRequested] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    moveInDate: "",
    preferredUnit: "",
  });

  function switchMode(next: "signin" | "signup") {
    setError(null);
    navigate(next === "signup" ? "/tenant/signup" : "/tenant/login", { replace: true });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "signin") {
        const user = await login(form.email.trim(), form.password);
        navigate(landingFor(user.role), { replace: true });
        return;
      }
      await registerTenant({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        moveInDate: form.moveInDate || undefined,
        preferredUnit: form.preferredUnit.trim() || undefined,
      });
      setBusy(false);
      setRequested(true);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy p-10 text-white lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#1B5DA6]/40 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-[#2F7D5F]/25 blur-3xl"
          aria-hidden="true"
        />

        <Logo tone="dark" className="relative" />

        <div className="relative max-w-lg">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-semibold text-lime">
            <ReceiptText size={13} /> Tenant portal
          </p>
          <h1 className="font-display text-[42px] font-bold leading-[1.08] tracking-[-0.03em] xl:text-[50px]">
            Your rent, receipts and repairs — in one place.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-white/65">
            No more guessing what is left to pay or digging through chats for a receipt. Your lease, ledger and requests
            live here.
          </p>

          <ul className="mt-8 space-y-3.5">
            {tenantPoints.map((item) => (
              <li key={item.text} className="flex items-center gap-3 text-[14px] text-white/80">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <item.icon size={17} />
                </span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[12px] text-white/40">
          <CheckCircle2 size={14} className="text-lime" /> Provided by your landlord or property manager
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px]">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink"
          >
            ← Back to Haven
          </Link>
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>

          {requested ? (
            <div className="rounded-2xl border border-line bg-white p-6 text-center shadow-[0_30px_70px_-50px_rgba(16,45,80,0.45)]">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-mint text-forest">
                <CheckCircle2 size={24} />
              </span>
              <h2 className="mt-4 font-display text-[22px] font-bold tracking-[-0.02em] text-ink">
                Request received
              </h2>
              <p className="mt-2 text-[13px] leading-6 text-muted">
                Thanks{form.name.trim() ? `, ${form.name.trim().split(" ")[0]}` : ""}. Every new Haven account is
                reviewed before it can sign in, so tenant records stay clean.
              </p>
              <p className="mt-3 rounded-xl bg-paper px-3.5 py-3 text-[12px] leading-5 text-ink">
                Once you are approved, sign in with <span className="font-semibold">{form.email.trim()}</span> and
                the password you just chose.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRequested(false);
                  setError(null);
                  setBusy(false);
                  switchMode("signin");
                }}
                className="btn-primary mt-5 w-full"
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <>
          <div className="mb-6">
            <h2 className="font-display text-[26px] font-bold tracking-[-0.02em] text-ink">
              {mode === "signin" ? "Welcome back" : "Create your tenant account"}
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              {mode === "signin"
                ? "Sign in to see your rent, receipts and repair requests."
                : "Use the details your landlord has on file so your lease links automatically."}
            </p>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
            {(["signin", "signup"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => switchMode(item)}
                className={clsx(
                  "h-9 rounded-lg text-[13px] font-semibold transition",
                  mode === item ? "bg-navy text-white" : "text-muted hover:text-ink",
                )}
              >
                {item === "signin" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-3.5">
            {mode === "signup" ? (
              <>
                <div>
                  <label className="label" htmlFor="tenant-name">
                    Full name
                  </label>
                  <input
                    id="tenant-name"
                    className="field"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    placeholder="Emeka Obi"
                    autoComplete="name"
                    required
                  />
                </div>
                <div>
                  <label className="label" htmlFor="tenant-phone">
                    Phone
                  </label>
                  <input
                    id="tenant-phone"
                    className="field"
                    inputMode="numeric"
                    maxLength={11}
                    pattern="[0-9]{11}"
                    title="Enter an 11-digit phone number"
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: phoneDigits(event.target.value) })}
                    placeholder="08030000000"
                    autoComplete="tel"
                    required
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="tenant-move-in">
                      Move-in date <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input
                      id="tenant-move-in"
                      type="date"
                      className="field"
                      value={form.moveInDate}
                      onChange={(event) => setForm({ ...form, moveInDate: event.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="tenant-unit">
                      Preferred unit <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input
                      id="tenant-unit"
                      className="field"
                      maxLength={60}
                      value={form.preferredUnit}
                      onChange={(event) => setForm({ ...form, preferredUnit: event.target.value })}
                      placeholder="Flat 1B or 2-bedroom"
                    />
                  </div>
                </div>
              </>
            ) : null}

            <div>
              <label className="label" htmlFor="tenant-email">
                Email
              </label>
              <input
                id="tenant-email"
                type="email"
                className="field"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="tenant-password">
                Password
              </label>
              <PasswordInput
                id="tenant-password"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                placeholder={mode === "signup" ? "At least 11 characters" : "Your password"}
                minLength={mode === "signup" ? 11 : undefined}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
              />
            </div>

            {mode === "signup" ? (
              <p className="rounded-xl bg-[#EAF2FB] px-3.5 py-2.5 text-[12px] leading-5 text-brand">
                Use the same email and phone number your landlord has on file. Once they add you to a unit, your lease
                and payment history appear here.
              </p>
            ) : null}

            {error ? <p className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">{error}</p> : null}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? <Spinner /> : null}
              {mode === "signin" ? "Sign in" : "Create account"}
              {!busy ? <ArrowRight size={16} /> : null}
            </button>
          </form>

          <p className="mt-6 text-center text-[12px] text-muted">
            Landlord or agent?{" "}
            <Link to="/login" className="font-semibold text-brand hover:underline">
              Go to Haven
            </Link>
          </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
