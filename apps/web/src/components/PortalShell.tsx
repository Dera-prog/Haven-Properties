import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../lib/session";
import { Avatar, Logo } from "./ui";

export function PortalShell({
  caption,
  children,
  footer,
}: {
  caption: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2.5">
            <div className="hidden text-right sm:block">
              <p className="text-[13px] font-semibold leading-4 text-ink">{user?.name}</p>
              <p className="text-[11px] text-muted">{caption}</p>
            </div>
            <Avatar name={user?.name ?? "Haven"} size="sm" tone="forest" />
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/login", { replace: true });
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-paper hover:text-ink"
              aria-label="Sign out"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-5 sm:px-6">{children}</main>

      {footer ? (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="mx-auto w-full max-w-3xl px-2 py-1.5">{footer}</div>
        </nav>
      ) : null}
    </div>
  );
}
