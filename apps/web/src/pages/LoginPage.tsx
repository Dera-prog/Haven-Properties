import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Building2, CheckCircle2, ReceiptText, Sparkles, Wrench } from "lucide-react";
import { clsx } from "clsx";
import { useAuth, landingFor } from "../lib/session";
import { Logo, Spinner } from "../components/ui";

const demoAccounts = [
  { name: "Ngozi", role: "Landlord", email: "ngozi@haven.ng" },
  { name: "Tunde", role: "Agent", email: "tunde@haven.ng" },
  { name: "Amaka", role: "Tenant", email: "amaka@haven.ng" },
  { name: "Musa", role: "Caretaker", email: "musa@haven.ng" },
];

export function LoginPage() {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    workspaceName: "",
    email: "",
    phone: "",
    password: "",
  });

  async function signIn(email: string, password: string) {
    setBusy(true);
    setError(null);
    try {
      const user = await login(email, password);
      navigate(landingFor(user.role), { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (mode === "signin") {
      await signIn(form.email.trim(), form.password);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        workspaceName: form.workspaceName.trim() || undefined,
      });
      navigate(landingFor(user.role), { replace: true });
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
            <Sparkles size={13} /> Built for Nigerian landlords
          </p>
          <h1 className="font-display text-[42px] font-bold leading-[1.08] tracking-[-0.03em] xl:text-[52px]">
            Rent, repairs and receipts in one clear place.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-white/65">
            Know who has paid at a glance, send polite reminders without chasing, and give every repair request an owner.
          </p>

          <ul className="mt-8 space-y-3.5">
            {[
              { icon: ReceiptText, text: "Every payment has a receipt and a ledger line" },
              { icon: Building2, text: "One board for paid, due soon and overdue units" },
              { icon: Wrench, text: "Repairs tracked from report to resolved" },
            ].map((item) => (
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
          <CheckCircle2 size={14} className="text-lime" /> Lagos · Abuja · Ibadan · Port Harcourt
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>

          <div className="mb-6">
            <h2 className="font-display text-[26px] font-bold tracking-[-0.02em] text-ink">
              {mode === "signin" ? "Welcome back" : "Create your workspace"}
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              {mode === "signin"
                ? "Sign in to your portfolio, tenant portal or task list."
                : "Start with a property. Haven sets up rent schedules for you."}
            </p>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
            {(["signin", "signup"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setMode(item);
                  setError(null);
                }}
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
                  <label className="label" htmlFor="signup-name">
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    className="field"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    placeholder="Ngozi Adeyemi"
                    autoComplete="name"
                    required
                  />
                </div>
                <div>
                  <label className="label" htmlFor="signup-workspace">
                    Workspace name
                  </label>
                  <input
                    id="signup-workspace"
                    className="field"
                    value={form.workspaceName}
                    onChange={(event) => setForm({ ...form, workspaceName: event.target.value })}
                    placeholder="Adeyemi Properties"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="signup-phone">
                    Phone
                  </label>
                  <input
                    id="signup-phone"
                    className="field"
                    inputMode="tel"
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    placeholder="0803 000 0000"
                    autoComplete="tel"
                    required
                  />
                </div>
              </>
            ) : null}

            <div>
              <label className="label" htmlFor="login-email">
                Email
              </label>
              <input
                id="login-email"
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
              <label className="label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className="field"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
              />
            </div>

            {error ? <p className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">{error}</p> : null}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? <Spinner /> : null}
              {mode === "signin" ? "Sign in" : "Create workspace"}
              {!busy ? <ArrowRight size={16} /> : null}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-faint">Try a demo</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            {demoAccounts.map((account) => (
              <button
                key={account.email}
                type="button"
                disabled={busy}
                onClick={() => signIn(account.email, "haven2026")}
                className="group flex items-center justify-between rounded-xl border border-line bg-white px-3.5 py-3 text-left transition hover:border-brand/30 hover:bg-[#FBFCFA] disabled:opacity-60"
              >
                <span>
                  <span className="block text-[13px] font-semibold text-ink">{account.name}</span>
                  <span className="block text-[11px] text-muted">{account.role}</span>
                </span>
                <ArrowRight size={15} className="text-faint transition group-hover:text-brand" />
              </button>
            ))}
          </div>
          <p className="mt-3 text-center text-[11px] text-faint">
            Demo accounts use the password <span className="font-semibold text-muted">haven2026</span>
          </p>
        </div>
      </main>
    </div>
  );
}
