import { Link } from "react-router-dom";
import { EmptyState } from "./ui";

export function TenantNoLease({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{eyebrow}</p>
        <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink sm:text-[30px]">
          {title}
        </h1>
      </header>
      <EmptyState
        title="No lease linked yet"
        description={
          description ??
          "Ask your landlord or property manager to add you using the email and phone number on this account. Once they do, everything appears here."
        }
        action={
          <Link to="/portal/lease" className="btn-primary">
            View account
          </Link>
        }
      />
    </div>
  );
}
