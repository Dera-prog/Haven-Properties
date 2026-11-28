import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, MapPin, Plus, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import { useAuth } from "../lib/session";
import type { PropertySummary } from "../lib/types";
import { naira } from "../lib/format";
import { HavenMark, ListingChip, ListingOverlay, Modal, Skeleton, Spinner } from "../components/ui";

const toneStyles: Record<string, string> = {
  forest: "from-[#1D4C3E] via-[#265C4B] to-[#2F7259]",
  navy: "from-[#102D50] via-[#16406F] to-[#1B5DA6]",
  amber: "from-[#8A4B12] via-[#A96118] to-[#C07A2B]",
};

export function PropertiesPage() {
  const [deleteTarget, setDeleteTarget] = useState<PropertySummary | null>(null);
  const { user } = useAuth();
  const isAgent = user?.role === "agent";
  const { data, isLoading } = useQuery({
    queryKey: ["properties"],
    queryFn: () => api<{ properties: PropertySummary[]; totals: { propertyCount: number; unitCount: number; monthlyIncomeKobo: number; arrearsKobo: number } }>(
      "/properties",
    ),
  });

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            {data ? `${data.totals.propertyCount} properties · ${data.totals.unitCount} units` : "Portfolio"}
          </p>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Your properties</h1>
          <p className="mt-1 text-[14px] text-muted">Manage units, occupancy, leases and rent schedules.</p>
        </div>
        <Link to="/app/properties/new" className="btn-primary">
          <Plus size={16} /> Add property
        </Link>
      </header>

      {data ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {(isAgent
            ? [
                { label: "Monthly income", value: naira(data.totals.monthlyIncomeKobo) },
                { label: "Units", value: String(data.totals.unitCount) },
                { label: "Occupied", value: String(data.properties.reduce((s, p) => s + p.occupied, 0)) },
                {
                  label: "Landlords",
                  value: String(
                    new Set(data.properties.map((p) => p.landlordName).filter((name): name is string => Boolean(name)))
                      .size,
                  ),
                },
              ]
            : [
                { label: "Monthly income", value: naira(data.totals.monthlyIncomeKobo) },
                { label: "Arrears", value: naira(data.totals.arrearsKobo) },
                { label: "Units", value: String(data.totals.unitCount) },
                { label: "Occupied", value: String(data.properties.reduce((s, p) => s + p.occupied, 0)) },
              ]
          ).map((item) => (
            <div key={item.label} className="card px-4 py-3.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">{item.label}</p>
              <p className="mt-1 font-display text-[20px] font-bold text-ink">{item.value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-[320px] w-full" />
          ))}
        </div>
      ) : data && data.properties.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <HavenMark className="h-14 w-14" />
          <h2 className="mt-4 font-display text-[18px] font-semibold text-ink">No properties yet</h2>
          <p className="mt-1 max-w-sm text-[13px] leading-6 text-muted">
            Add your first property to track units, tenants and rent in one place.
          </p>
          <Link to="/app/properties/new" className="btn-primary mt-5">
            <Plus size={16} /> Add your first property
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data?.properties.map((property, index) => {
            const closed = property.listingStatus !== "available";
            return (
            <article
              key={property.id}
              className={clsx(
                "card group relative overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-30px_rgba(16,45,80,0.5)]",
              )}
            >
              <Link
                to={`/app/properties/${property.id}`}
                aria-label={`Open ${property.name}`}
                className="absolute inset-0 z-0"
              />
              <div className="pointer-events-none relative">
                <div
                  className={clsx(
                    "relative flex h-[132px] flex-col justify-between bg-gradient-to-br p-5 text-white",
                    toneStyles[property.tone] ?? toneStyles.forest,
                  )}
                >
                  {property.photo ? (
                    <>
                      <img
                        src={property.photo}
                        alt={`Front of ${property.name}`}
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-black/10"
                        aria-hidden="true"
                      />
                    </>
                  ) : null}
                  <ListingOverlay status={property.listingStatus} />
                  <div className="relative flex items-start justify-between">
                    <span className="text-[12px] font-semibold text-white/60">{String(index + 1).padStart(2, "0")}</span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/12 text-white/80">
                      <Building2 size={18} />
                    </span>
                  </div>
                  <div className="relative flex items-center gap-1.5 text-[12px] text-white/70">
                    <MapPin size={13} /> {property.city}, {property.state}
                  </div>
                </div>

                <div className={clsx("p-5", closed && "opacity-70")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-[18px] font-semibold text-ink">{property.name}</h2>
                      <p className="mt-0.5 truncate text-[12px] text-muted">
                        {isAgent
                          ? property.landlordName
                            ? `Landlord · ${property.landlordName}`
                            : "Landlord not set"
                          : `${property.occupied} occupied · ${property.vacant} vacant`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <ListingChip status={property.listingStatus} />
                      {!isAgent && !closed && (property.overdueCount > 0 ? (
                        <span className="chip bg-danger-soft text-danger">{property.overdueCount} overdue</span>
                      ) : (
                        <span className="chip bg-[#E8F3ED] text-[#226B4F]">On track</span>
                      ))}
                      <button
                        type="button"
                        aria-label={`Delete ${property.name}`}
                        title="Delete property"
                        className="pointer-events-auto relative z-10 rounded-lg p-2.5 text-muted transition hover:bg-danger-soft hover:text-danger"
                        onClick={() => setDeleteTarget(property)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {closed ? (
                    <p className="mt-3 rounded-lg bg-danger-soft/60 px-3 py-2 text-[12px] font-semibold text-danger">
                      {property.listingStatus === "sold" ? "Sold to" : "Rented to"} {property.partyName} · fee{" "}
                      {naira(property.agentFeeKobo)}
                    </p>
                  ) : null}

                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line/80 pt-4">
                    <div>
                      <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Monthly income</dt>
                      <dd className="mt-0.5 font-display text-[15px] font-semibold text-ink">
                        {naira(property.monthlyIncomeKobo, { compact: true })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">
                        {isAgent ? "Occupied" : "Arrears"}
                      </dt>
                      <dd
                        className={clsx(
                          "mt-0.5 font-display text-[15px] font-semibold",
                          !isAgent && property.arrearsKobo > 0 ? "text-danger" : "text-ink",
                        )}
                      >
                        {isAgent
                          ? `${property.occupied}/${property.unitCount}`
                          : naira(property.arrearsKobo, { compact: true })}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-center justify-between text-[12px] font-semibold text-brand">
                    {isAgent && closed ? "View deal record" : `View ${property.unitCount} units`}
                    <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
                  </div>
                </div>
              </div>
            </article>
            );
          })}
        </div>
      )}

      <DeletePropertyModal property={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </div>
  );
}

function DeletePropertyModal({ property, onClose }: { property: PropertySummary | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: () => api(`/properties/${property?.id}`, { method: "DELETE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries();
      onClose();
    },
    onError: (err: Error) => setError(err.message),
  });

  function close() {
    setError(null);
    onClose();
  }

  return (
    <Modal
      open={Boolean(property)}
      onClose={close}
      title="Delete property"
      subtitle={property?.name}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={close}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            disabled={remove.isPending}
            onClick={() => {
              setError(null);
              remove.mutate();
            }}
          >
            {remove.isPending ? <Spinner /> : null} Delete property
          </button>
        </div>
      }
    >
      <div className="space-y-2 text-[13px] text-muted">
        <p>
          This removes <span className="font-semibold text-ink">{property?.name}</span>
          {property && property.unitCount > 0
            ? ` and its ${property.unitCount} unit${property.unitCount === 1 ? "" : "s"}`
            : ""}
          . Use this if the property was added by mistake.
        </p>
        <p>This cannot be undone.</p>
        {error ? <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p> : null}
      </div>
    </Modal>
  );
}
