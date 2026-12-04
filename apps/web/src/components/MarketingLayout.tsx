import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { clsx } from "clsx";
import { isPagesMirror } from "../lib/pagesMirror";
import { Logo } from "./ui";

const navItems = [
  { to: "/tour", label: "Tour" },
  { to: "/features", label: "Features" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function MarketingLayout() {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname]);

  return (
    <div className="min-h-dvh bg-paper">
      {isPagesMirror ? (
        <div className="bg-navy px-4 py-2 text-center text-[12px] leading-5 text-white/70">
          Static preview of the Haven marketing site — sign-in and the app run on{" "}
          <a
            href="https://haven-properties-sable.vercel.app"
            className="font-semibold text-white underline underline-offset-4"
          >
            the live site
          </a>
          .
        </div>
      ) : null}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:h-[72px]">
          <Link to="/" aria-label="Haven home">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  clsx(
                    "rounded-lg px-3.5 py-2 text-[14px] font-medium transition",
                    isActive ? "bg-white text-ink shadow-[0_1px_0_rgba(16,45,80,0.06)]" : "text-muted hover:text-ink",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Link to="/login" className="btn-ghost h-10 px-3.5 text-[13px]">
              Sign in
            </Link>
            <Link to="/login?mode=signup" className="btn-primary h-10 px-4 text-[13px]">
              Get started <ArrowRight size={15} />
            </Link>
          </div>

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink md:hidden"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {open ? (
          <div className="border-t border-line/70 bg-white px-5 py-4 md:hidden">
            <nav className="grid gap-1" aria-label="Mobile">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-ink hover:bg-paper"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-3 grid gap-2 border-t border-line/70 pt-3">
              <Link to="/login" className="btn-ghost w-full">
                Sign in
              </Link>
              <Link to="/login?mode=signup" className="btn-primary w-full">
                Get started <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="bg-navy text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo tone="dark" />
            <p className="mt-4 max-w-xs text-[13px] leading-6 text-white/55">
              Rent, repairs and receipts in one clear place. Built for Nigerian landlords, agents and the
              tenants they serve.
            </p>
            <p className="mt-5 text-[12px] text-white/40">Lagos · Abuja · Ibadan · Port Harcourt</p>
          </div>

          <FooterColumn
            title="Product"
            links={[
              { to: "/tour", label: "Product tour" },
              { to: "/features", label: "Features" },
              { to: "/pricing", label: "Pricing" },
              { to: "/features#receipts", label: "Receipts & records" },
              { to: "/features#repairs", label: "Repairs" },
            ]}
          />
          <FooterColumn
            title="Company"
            links={[
              { to: "/about", label: "About Haven" },
              { to: "/contact", label: "Contact" },
              { to: "/pricing#billing-faq", label: "Billing FAQ" },
            ]}
          />
          <FooterColumn
            title="Get started"
            links={[
              { to: "/login?mode=signup", label: "Create a workspace" },
              { to: "/tenant/signup", label: "Create a tenant account" },
              { to: "/login", label: "Sign in" },
              { to: "/tenant/login", label: "Tenant sign in" },
              { to: "/tasks", label: "Caretaker tasks" },
            ]}
          />
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-[12px] text-white/40">
            <p>© {new Date().getFullYear()} Haven. Naira-first property management, built in Nigeria.</p>
            <p>
              Need help?{" "}
              <a href="mailto:support@haven.ng" className="text-white/70 underline-offset-4 hover:text-white hover:underline">
                support@haven.ng
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FooterColumn({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={`${link.to}-${link.label}`}>
            <Link to={link.to} className="text-[13px] text-white/70 transition hover:text-white">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
