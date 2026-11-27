import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Home,
  IdCard,
  LogOut,
  Megaphone,
  ReceiptText,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { clsx } from "clsx";
import { useAuth } from "../lib/session";
import { useTenantLease } from "../lib/tenant";
import { Avatar, Logo } from "./ui";

const navItems = [
  { to: "/portal", label: "Overview", icon: Home, end: true },
  { to: "/portal/history", label: "History", icon: TrendingUp },
  { to: "/portal/receipts", label: "Receipts", icon: ReceiptText },
  { to: "/portal/repairs", label: "Repairs", icon: Wrench },
  { to: "/portal/updates", label: "Updates", icon: Megaphone },
  { to: "/portal/lease", label: "Lease & account", icon: IdCard },
];

const mobileItems = navItems.slice(0, 5);

export function TenantShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data } = useTenantLease();

  const caption = data?.property && data?.unit ? `${data.property.name} · ${data.unit.label}` : "Tenant portal";

  function signOut() {
    logout();
    navigate("/tenant/login", { replace: true });
  }

  return (
    <div className="min-h-dvh bg-paper">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line/70 bg-white lg:flex">
        <div className="flex h-20 items-center px-5">
          <Link to="/portal" aria-label="Haven tenant portal">
            <Logo />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-3" aria-label="Tenant portal">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  "flex h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition",
                  isActive ? "bg-brand/8 text-brand" : "text-muted hover:bg-paper hover:text-ink",
                )
              }
            >
              <item.icon size={17} strokeWidth={1.9} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-line/70 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <Avatar name={user?.name ?? "Tenant"} size="sm" tone="forest" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink">{user?.name}</p>
              <p className="truncate text-[11px] text-muted">{caption}</p>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-paper hover:text-ink"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line/70 bg-white/90 backdrop-blur lg:hidden">
        <div className="flex h-16 items-center justify-between px-4">
          <Logo />
          <div className="flex items-center gap-1">
            <Link
              to="/portal/lease"
              className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 transition hover:bg-paper"
              aria-label="Lease and account"
            >
              <Avatar name={user?.name ?? "Tenant"} size="sm" tone="forest" />
              <span className="hidden max-w-[150px] truncate text-[12px] font-semibold text-ink sm:block">
                {data?.unit?.label ?? "Account"}
              </span>
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-paper hover:text-ink"
              aria-label="Sign out"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 sm:px-6 lg:pl-[calc(16rem+1.5rem)] lg:pr-8 lg:pb-12">
        <Outlet />
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Tenant portal"
      >
        <div className="mx-auto grid w-full max-w-3xl grid-cols-5 px-1.5 py-1.5">
          {mobileItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  "flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition",
                  isActive ? "text-brand" : "text-muted",
                )
              }
            >
              <item.icon size={20} strokeWidth={1.9} />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
