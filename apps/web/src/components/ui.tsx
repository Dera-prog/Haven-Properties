import { useEffect, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { AlertTriangle, BellRing, Check, CircleDashed, Clock, Eye, EyeOff, X } from "lucide-react";
import { clsx } from "clsx";

export function HavenMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 36 36" className={clsx("shrink-0", className)} aria-hidden="true">
      <rect width="36" height="36" rx="11" fill="#174F8F" />
      <g transform="translate(1.75 0.55)">
        <path
          d="M6.3 14.5 L10.45 9.2 L14.6 14.5"
          fill="none"
          stroke="#B9DCFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="miter"
          strokeMiterlimit="4"
        />
        <rect x="8.2" y="16" width="4.5" height="11.8" rx="1.4" fill="#FFFFFF" />
        <rect x="8.2" y="20" width="12.8" height="4.5" rx="1.4" fill="#FFFFFF" />
        <rect x="16.5" y="12.6" width="4.5" height="15.2" rx="1.4" fill="#FFFFFF" />
        <path d="M21 12.6 H23.3 A4.6 4.6 0 0 1 23.3 21.8 H21 Z" fill="#FFFFFF" />
        <path d="M21 15 H23.3 A2.2 2.2 0 0 1 23.3 19.4 H21 Z" fill="#174F8F" />
      </g>
    </svg>
  );
}

export function PasswordInput({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={clsx("field pr-11", className)} />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-paper hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

const listingLabels: Record<string, string> = { rented: "Rented out", sold: "Sold" };

export function ListingOverlay({ status }: { status: string }) {
  if (status !== "rented" && status !== "sold") return null;
  return (
    <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
      <span className="rounded-md bg-black/30 px-3 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[#FF5347] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {listingLabels[status]}
      </span>
    </span>
  );
}

export function ListingChip({ status }: { status: string }) {
  if (status !== "rented" && status !== "sold") return null;
  return <span className="chip bg-danger-soft text-danger">{listingLabels[status]}</span>;
}

export function Logo({
  tone = "light",
  className,
  markOnly = false,
  size = "md",
}: {
  tone?: "light" | "dark";
  className?: string;
  markOnly?: boolean;
  size?: "sm" | "md";
}) {
  return (
    <div className={clsx("flex items-center gap-2.5", className)}>
      <HavenMark className={size === "sm" ? "h-7 w-7" : "h-9 w-9"} />
      {markOnly ? null : (
        <span
          className={clsx(
            "font-display font-bold tracking-[-0.02em]",
            size === "sm" ? "text-[17px]" : "text-[22px]",
            tone === "dark" ? "text-white" : "text-navy",
          )}
        >
          Haven
        </span>
      )}
    </div>
  );
}

const tones: Record<string, string> = {
  navy: "bg-[#E7EEF7] text-[#174F8F]",
  forest: "bg-[#E7F2EC] text-[#2F7D5F]",
  amber: "bg-[#FBEFDD] text-[#A65F00]",
  rose: "bg-[#FBE9E7] text-[#B42318]",
};

export function Avatar({
  name,
  tone = "navy",
  size = "md",
  className,
}: {
  name: string;
  tone?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const label = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        tones[tone] ?? tones.navy,
        size === "sm" && "h-8 w-8 text-[11px]",
        size === "md" && "h-10 w-10 text-[13px]",
        size === "lg" && "h-12 w-12 text-[15px]",
        className,
      )}
      aria-hidden="true"
    >
      {label}
    </span>
  );
}

const statusStyles: Record<string, { className: string; icon: ReactNode; label: string }> = {
  paid: {
    className: "bg-[#E8F3ED] text-[#226B4F]",
    icon: <Check size={13} strokeWidth={2.6} />,
    label: "Paid",
  },
  partial: {
    className: "bg-[#EAF2FB] text-[#1F5FA8]",
    icon: <CircleDashed size={13} strokeWidth={2.4} />,
    label: "Part paid",
  },
  due: {
    className: "bg-[#FDF3E3] text-[#A65F00]",
    icon: <Clock size={13} strokeWidth={2.4} />,
    label: "Due soon",
  },
  overdue: {
    className: "bg-[#FEECEA] text-[#B42318]",
    icon: <AlertTriangle size={13} strokeWidth={2.4} />,
    label: "Overdue",
  },
  vacant: {
    className: "bg-[#EEF1EE] text-[#5C6B65]",
    icon: <CircleDashed size={13} strokeWidth={2.2} />,
    label: "Vacant",
  },
  occupied: {
    className: "bg-[#E8F3ED] text-[#226B4F]",
    icon: <Check size={13} strokeWidth={2.6} />,
    label: "Occupied",
  },
  new: {
    className: "bg-[#EAF2FB] text-[#1F5FA8]",
    icon: <CircleDashed size={13} strokeWidth={2.4} />,
    label: "New",
  },
  assigned: {
    className: "bg-[#FDF3E3] text-[#A65F00]",
    icon: <Clock size={13} strokeWidth={2.4} />,
    label: "Assigned",
  },
  in_progress: {
    className: "bg-[#FDF3E3] text-[#A65F00]",
    icon: <Clock size={13} strokeWidth={2.4} />,
    label: "In progress",
  },
  resolved: {
    className: "bg-[#E8F3ED] text-[#226B4F]",
    icon: <Check size={13} strokeWidth={2.6} />,
    label: "Resolved",
  },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style = statusStyles[status] ?? statusStyles.vacant;
  return (
    <span className={clsx("chip", style.className, className)}>
      {style.icon}
      {style.label}
    </span>
  );
}

export function UrgencyBadge({ urgency }: { urgency: string }) {
  if (urgency === "urgent") {
    return (
      <span className="chip bg-[#FEECEA] text-[#B42318]">
        <AlertTriangle size={13} strokeWidth={2.4} />
        Urgent
      </span>
    );
  }
  return <span className="chip bg-[#EEF1EE] text-[#5C6B65]">Normal</span>;
}

export function ComplaintBadge({
  count,
  to,
  className,
}: {
  count: number;
  to?: string;
  className?: string;
}) {
  if (count <= 0) return null;
  const label = `${count} complaint${count === 1 ? "" : "s"}`;
  const classes = clsx(
    "inline-flex items-center gap-1 rounded-full bg-[#1F8A57] px-2 py-0.5 text-[10px] font-bold text-white shadow-[0_2px_8px_rgba(31,138,87,0.4)]",
    to &&
      "transition hover:bg-[#186B44] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F8A57]",
    className,
  );
  const content = (
    <>
      <BellRing size={10} strokeWidth={2.6} />
      {label}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={classes} title={`Open ${label}`} aria-label={`Open ${label}`}>
        {content}
      </Link>
    );
  }
  return (
    <span className={classes} title={`${count} open complaint${count === 1 ? "" : "s"}`}>
      {content}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
  printId,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  printId?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!(open && printId)) return;
    document.body.classList.add("printing-sheet");
    return () => document.body.classList.remove("printing-sheet");
  }, [open, printId]);

  if (!open) return null;

  const printSheet =
    printId && typeof document !== "undefined"
      ? createPortal(
          <div id={printId} className="hidden">
            {children}
          </div>,
          document.body,
        )
      : null;

  return (
    <>
    {printSheet}
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0A1F36]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={clsx(
          "animate-sheet flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl sm:rounded-[1.5rem]",
          size === "sm" && "sm:max-w-md",
          size === "md" && "sm:max-w-2xl",
          size === "lg" && "sm:max-w-4xl",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 pb-4 pt-5 sm:px-6">
          <div>
            <h2 className="text-[19px] font-semibold text-ink">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print -mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-paper hover:text-ink"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="scrollbar-thin overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>
        {footer ? (
          <div className="no-print border-t border-line/70 bg-[#FBFCFA] px-5 py-4 sm:px-6">{footer}</div>
        ) : null}
      </div>
    </div>
    </>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-paper text-muted">
        <CircleDashed size={20} />
      </div>
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-6 text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={clsx(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className,
      )}
      aria-label="Loading"
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-xl bg-[#102D50]/8", className)} />;
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{children}</p>;
}

export function Divider() {
  return <div className="h-px w-full bg-line/80" />;
}
