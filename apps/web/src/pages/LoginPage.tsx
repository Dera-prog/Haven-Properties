import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Building2, CheckCircle2, ChevronDown, ReceiptText, Sparkles, Wrench } from "lucide-react";
import { clsx } from "clsx";
import { useAuth, landingFor } from "../lib/session";
import { phoneDigits } from "../lib/format";
import { Logo, PasswordInput, Spinner } from "../components/ui";

type AccountType = "landlord" | "tenant" | "agent";

const accountCopy: Record<AccountType, { hint: string; title: string; subtitle: string; cta: string }> = {
  landlord: {
    hint: "You'll manage your own properties.",
    title: "Create your workspace",
    subtitle: "Start with a property. Haven sets up rent schedules for you.",
    cta: "Create workspace",
  },
  tenant: {
    hint: "Free account — links to your lease by email and phone.",
    title: "Create your tenant account",
    subtitle: "Free for tenants. Use the same email and phone your landlord has on file so your lease links automatically.",
    cta: "Create tenant account",
  },
  agent: {
    hint: "You'll manage properties for owners.",
    title: "Create your agent account",
    subtitle: "Run properties for owners. Haven keeps rent, receipts and repairs in one place.",
    cta: "Create agent account",
  },
};

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const redirectTo =
    redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//") ? redirectParam : null;
  const { login, register, registerTenant } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">(
    searchParams.get("mode") === "signup" ? "signup" : "signin",
  );
  const [account, setAccount] = useState<AccountType>(() => {
    const requested = searchParams.get("role");
    return requested === "tenant" || requested === "agent" ? requested : "landlord";
  });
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

  async function signIn(email: string, password: string) {
    setBusy(true);
    setError(null);
    try {
      const user = await login(email, password);
      navigate(redirectTo ?? landingFor(user.role), { replace: true });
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
      if (account === "tenant") {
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
        return;
      }
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role: account === "agent" ? "agent" : "owner",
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
                reviewed before it can sign in — that keeps the rent records clean.
              </p>
              <p className="mt-3 rounded-xl bg-paper px-3.5 py-3 text-[12px] leading-5 text-ink">
                Once you are approved, sign in with <span className="font-semibold">{form.email.trim()}</span> and
                the password you just chose.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRequested(false);
                  setMode("signin");
                  setError(null);
                  setBusy(false);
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
              {mode === "signin" ? "Welcome back" : accountCopy[account].title}
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              {mode === "signin"
                ? "Sign in to your portfolio, tenant portal or task list."
                : accountCopy[account].subtitle}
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

          {mode === "signup" ? (
            <div className="mb-5">
              <label className="label" htmlFor="signup-account">
                I am signing up as
              </label>
              <div className="relative">
                <select
                  id="signup-account"
                  className="field appearance-none pr-10"
                  value={account}
                  onChange={(event) => {
                    setAccount(event.target.value as AccountType);
                    setError(null);
                  }}
                >
                  <option value="landlord">Landlord</option>
                  <option value="tenant">Tenant</option>
                  <option value="agent">Agent</option>
                </select>
                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
              </div>
              <p className="mt-1.5 text-[12px] text-muted">{accountCopy[account].hint}</p>
            </div>
          ) : null}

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
                    placeholder={account === "tenant" ? "Emeka Obi" : "Ngozi Adeyemi"}
                    autoComplete="name"
                    required
                  />
                </div>
                <div>
                  <label className="label" htmlFor="signup-phone">
                    Phone
                  </label>
                  <input
                    id="signup-phone"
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
                {account === "tenant" ? (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="label" htmlFor="signup-move-in">
                          Move-in date <span className="font-normal text-muted">(optional)</span>
                        </label>
                        <input
                          id="signup-move-in"
                          type="date"
                          className="field"
                          value={form.moveInDate}
                          onChange={(event) => setForm({ ...form, moveInDate: event.target.value })}
                        />
                      </div>
                      <div>
                        <label className="label" htmlFor="signup-unit">
                          Preferred unit <span className="font-normal text-muted">(optional)</span>
                        </label>
                        <input
                          id="signup-unit"
                          className="field"
                          maxLength={60}
                          value={form.preferredUnit}
                          onChange={(event) => setForm({ ...form, preferredUnit: event.target.value })}
                          placeholder="Flat 1B or 2-bedroom"
                        />
                      </div>
                    </div>
                    <p className="rounded-xl bg-[#EAF2FB] px-3.5 py-2.5 text-[12px] leading-5 text-brand">
                      Tenant accounts are free. Use the same email and phone your landlord has on file — your rent,
                      receipts and repairs appear as soon as they link your lease.
                    </p>
                  </>
                ) : null}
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
              <PasswordInput
                id="login-password"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                placeholder={mode === "signup" ? "At least 11 characters" : "Your password"}
                minLength={mode === "signup" ? 11 : undefined}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                required
              />
            </div>

            {error ? <p className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">{error}</p> : null}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? <Spinner /> : null}
              {mode === "signin" ? "Sign in" : accountCopy[account].cta}
              {!busy ? <ArrowRight size={16} /> : null}
            </button>
          </form>

          <p className="mt-6 text-center text-[12px] text-muted">
            Tenant paying rent?{" "}
            <Link to="/tenant/login" className="font-semibold text-brand hover:underline">
              Open your tenant portal
            </Link>
          </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
