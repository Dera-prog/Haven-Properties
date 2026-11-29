import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Building2, ChevronRight, DoorOpen, Mail, MapPin, Phone, UserRound, Users } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { HousesData, HouseSummary, HouseUnit } from "../lib/types";
import { naira, timeAgo } from "../lib/format";
import { Avatar, ComplaintBadge, EmptyState, Skeleton, StatusBadge, UrgencyBadge } from "../components/ui";

const toneStyles: Record<string, string> = {
  forest: "from-[#1D4C3E] via-[#265C4B] to-[#2F7259]",
  navy: "from-[#102D50] via-[#16406F] to-[#1B5DA6]",
  amber: "from-[#8A4B12] via-[#A96118] to-[#C07A2B]",
};

function useHousesData() {
  return useQuery({ queryKey: ["houses"], queryFn: () => api<HousesData>("/houses") });
}

function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-ink"
    >
      <ArrowLeft size={14} /> {children}
    </Link>
  );
}

function Missing({ message }: { message: string }) {
  return (
    <div className="space-y-4">
      <BackLink to="/app/repairs">All houses</BackLink>
      <EmptyState title="Not found" description={message} />
    </div>
  );
}

function HouseHeader({ house }: { house: HouseSummary }) {
  return (
    <section
      className={clsx(
        "relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br p-5 text-white sm:p-6",
        toneStyles[house.tone] ?? toneStyles.forest,
      )}
    >
      {house.photo ? (
        <>
          <img
            src={house.photo}
            alt={`Front of ${house.name}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/25 to-black/15"
            aria-hidden="true"
          />
        </>
      ) : null}

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">House</p>
          <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] sm:text-[30px]">{house.name}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-white/75">
            <MapPin size={14} /> {house.address}, {house.city}, {house.state}
          </p>
          <p className="mt-1 text-[12px] text-white/65">
            {house.landlordName ? `Landlord · ${house.landlordName}` : "Landlord not set"}
          </p>
        </div>
        <ComplaintBadge count={house.openComplaints} className="bg-[#1F8A57] shadow-none" />
      </div>

      <dl className="relative mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 sm:grid-cols-4">
        {[
          { label: "Tenants", value: String(house.tenantCount) },
          { label: "Apartments", value: String(house.unitCount) },
          { label: "Vacant", value: String(house.vacantCount) },
          { label: "Open complaints", value: String(house.openComplaints) },
        ].map((item) => (
          <div key={item.label}>
            <dt className="text-[10px] uppercase tracking-[0.1em] text-white/55">{item.label}</dt>
            <dd className="mt-0.5 font-display text-[18px] font-semibold">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function HouseApartmentsPage() {
  const { houseId = "" } = useParams();
  const { data, isLoading } = useHousesData();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const house = data?.houses.find((item) => item.id === houseId);
  if (!house) return <Missing message="This house is not in your portfolio any more." />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <BackLink to="/app/repairs">All houses</BackLink>
        <Link
          to={`/app/properties/${house.id}`}
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
        >
          Open full house record <ArrowUpRight size={13} />
        </Link>
      </div>

      <HouseHeader house={house} />

      <div>
        <h2 className="font-display text-[17px] font-semibold text-ink">Apartments</h2>
        <p className="text-[12px] text-muted">
          Choose an apartment to see who lives there and open that tenant&rsquo;s complaints.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {house.units.map((unit) => (
          <ApartmentCard key={unit.id} houseId={house.id} unit={unit} />
        ))}
      </div>
    </div>
  );
}

function ApartmentCard({ houseId, unit }: { houseId: string; unit: HouseUnit }) {
  const unitUrl = `/app/repairs/house/${houseId}/unit/${unit.id}`;
  return (
    <article className="card group relative block p-4 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_16px_36px_-26px_rgba(16,45,80,0.55)]">
      <Link
        to={unitUrl}
        aria-label={`Open ${unit.label}`}
        className="absolute inset-0 rounded-[inherit] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      />
      {unit.tenant ? (
        <ComplaintBadge
          count={unit.tenant.openCount}
          to={`${unitUrl}/tenant/${unit.tenant.id}`}
          className="absolute right-3 top-3 z-10"
        />
      ) : null}

      <div className="pointer-events-none relative">
        <div className="flex items-start gap-3 pr-24">
          <span
            className={clsx(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              unit.tenant ? "bg-[#EAF2FB] text-brand" : "bg-paper text-muted",
            )}
          >
            <DoorOpen size={17} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-display text-[15px] font-semibold text-ink">{unit.label}</h3>
            <p className="text-[11px] text-muted">
              {unit.bedrooms} bed · {naira(unit.rentKobo)}/mo
            </p>
          </div>
        </div>

        {unit.tenant ? (
          <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-paper px-3 py-2.5">
            <Avatar name={unit.tenant.name} size="sm" tone="navy" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-ink">{unit.tenant.name}</p>
              <p className="truncate text-[11px] text-muted">{unit.tenant.phone}</p>
            </div>
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-line px-3 py-3 text-center">
            <p className="text-[12px] text-muted">Vacant — no tenant</p>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3">
          <StatusBadge status={unit.tenant ? "occupied" : "vacant"} />
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand group-hover:underline">
            {unit.tenant ? "View tenant" : "Open apartment"} <ChevronRight size={13} />
          </span>
        </div>
      </div>
    </article>
  );
}

export function UnitTenantsPage() {
  const { houseId = "", unitId = "" } = useParams();
  const { data, isLoading } = useHousesData();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  const house = data?.houses.find((item) => item.id === houseId);
  const unit = house?.units.find((item) => item.id === unitId);
  if (!house || !unit) return <Missing message="This apartment is not part of that house any more." />;

  return (
    <div className="space-y-4">
      <BackLink to={`/app/repairs/house/${house.id}`}>{house.name}</BackLink>

      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Apartment</p>
            <h1 className="mt-1 font-display text-[24px] font-bold tracking-[-0.02em] text-ink">{unit.label}</h1>
            <p className="mt-1 text-[12px] text-muted">
              {house.name} · {house.address}, {house.city}
            </p>
          </div>
          <StatusBadge status={unit.tenant ? "occupied" : "vacant"} />
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line/70 pt-4">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Tenant</dt>
            <dd className="mt-0.5 text-[13px] font-semibold text-ink">{unit.tenant ? 1 : 0}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Rent</dt>
            <dd className="mt-0.5 text-[13px] font-semibold text-ink">{naira(unit.rentKobo)}/mo</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Bedrooms</dt>
            <dd className="mt-0.5 text-[13px] font-semibold text-ink">{unit.bedrooms}</dd>
          </div>
        </dl>
      </section>

      {unit.tenant ? (
        <>
          <div>
            <h2 className="font-display text-[17px] font-semibold text-ink">Tenant</h2>
            <p className="text-[12px] text-muted">Open a tenant to read every complaint they have raised.</p>
          </div>

          <Link
            to={`/app/repairs/house/${house.id}/unit/${unit.id}/tenant/${unit.tenant.id}`}
            className="card group relative block p-5 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_16px_36px_-26px_rgba(16,45,80,0.55)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ComplaintBadge count={unit.tenant.openCount} className="absolute right-4 top-4" />
            <div className="flex items-center gap-3 pr-28">
              <Avatar name={unit.tenant.name} size="lg" tone={unit.tenant.openCount > 0 ? "amber" : "navy"} />
              <div className="min-w-0">
                <h3 className="truncate font-display text-[17px] font-semibold text-ink group-hover:text-brand">
                  {unit.tenant.name}
                </h3>
                <p className="truncate text-[12px] text-muted">
                  {unit.tenant.phone}
                  {unit.tenant.email ? ` · ${unit.tenant.email}` : ""}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-paper px-3 py-2.5 text-center">
              <div>
                <p className="font-display text-[16px] font-bold text-ink">{unit.tenant.complaints.length}</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">Total</p>
              </div>
              <div>
                <p className="font-display text-[16px] font-bold text-[#1F8A57]">{unit.tenant.openCount}</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">Open</p>
              </div>
              <div>
                <p className="font-display text-[16px] font-bold text-ink">
                  {unit.tenant.complaints.length - unit.tenant.openCount}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">Resolved</p>
              </div>
            </div>

            {unit.tenant.complaints.length > 0 ? (
              <ul className="mt-3 space-y-1.5">
                {unit.tenant.complaints.slice(0, 2).map((complaint) => (
                  <li key={complaint.id} className="flex items-center justify-between gap-3 text-[12px]">
                    <span className="truncate text-ink">{complaint.title}</span>
                    <span className="shrink-0 text-muted">{timeAgo(complaint.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[12px] text-muted">No complaints from this tenant.</p>
            )}

            <span className="mt-3 inline-flex items-center gap-1 border-t border-line/70 pt-3 text-[12px] font-semibold text-brand group-hover:underline">
              View all complaints <ChevronRight size={13} />
            </span>
          </Link>
        </>
      ) : (
        <EmptyState
          title="Vacant apartment"
          description="No tenant is attached to this apartment, so there are no tenant complaints to show."
          action={
            <Link to={`/app/properties/${house.id}`} className="btn-soft">
              <Building2 size={15} /> Open house record
            </Link>
          }
        />
      )}
    </div>
  );
}

export function TenantComplaintsPage() {
  const { houseId = "", unitId = "", tenantId = "" } = useParams();
  const { data, isLoading } = useHousesData();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  const house = data?.houses.find((item) => item.id === houseId);
  const unit = house?.units.find((item) => item.id === unitId);
  const tenant = house?.tenants.find((item) => item.id === tenantId);
  if (!house || !unit || !tenant) return <Missing message="This tenant is not attached to that apartment any more." />;

  return (
    <div className="space-y-4">
      <BackLink to={`/app/repairs/house/${house.id}/unit/${unit.id}`}>{unit.label}</BackLink>

      <section className="card relative p-5">
        <ComplaintBadge count={tenant.openCount} className="absolute right-4 top-4" />
        <div className="flex items-center gap-3 pr-28">
          <Avatar name={tenant.name} size="lg" tone={tenant.openCount > 0 ? "amber" : "navy"} />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Tenant complaints</p>
            <h1 className="mt-0.5 truncate font-display text-[23px] font-bold tracking-[-0.02em] text-ink">
              {tenant.name}
            </h1>
            <p className="truncate text-[12px] text-muted">
              {house.name} · {unit.label}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line/70 pt-3 text-[12px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Phone size={13} /> {tenant.phone}
          </span>
          {tenant.email ? (
            <span className="inline-flex items-center gap-1.5">
              <Mail size={13} /> {tenant.email}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <Users size={13} /> {tenant.complaints.length} complaint{tenant.complaints.length === 1 ? "" : "s"} ·{" "}
            {tenant.openCount} open
          </span>
        </div>
      </section>

      {tenant.complaints.length === 0 ? (
        <EmptyState
          title="No complaints"
          description={`${tenant.name} has not raised any complaints from ${unit.label}.`}
          action={
            <Link to={`/app/repairs/house/${house.id}/unit/${unit.id}`} className="btn-soft">
              <UserRound size={15} /> Back to {unit.label}
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {tenant.complaints.map((complaint) => (
            <Link
              key={complaint.id}
              to={`/app/repairs/${complaint.id}`}
              className="card group block p-4 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_16px_36px_-26px_rgba(16,45,80,0.55)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-[15px] font-semibold text-ink group-hover:text-brand">
                    {complaint.title}
                  </h2>
                  <p className="text-[11px] capitalize text-muted">
                    {complaint.category} · raised {timeAgo(complaint.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <UrgencyBadge urgency={complaint.urgency} />
                  <StatusBadge status={complaint.status} />
                </div>
              </div>
              {complaint.description ? (
                <p className="mt-2 line-clamp-2 text-[13px] leading-5 text-muted">{complaint.description}</p>
              ) : null}
              <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3 text-[12px]">
                <span className="text-muted">
                  {house.name} · {unit.label}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-brand">
                  Open thread <ChevronRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}