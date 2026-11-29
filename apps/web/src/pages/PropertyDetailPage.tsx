import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useOutletContext, useParams } from "react-router-dom";
import { ArrowLeft, Building2, ChevronRight, MapPin, Plus, Receipt, Tag, Trash2, UserPlus, Wallet } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import { useAuth } from "../lib/session";
import type { PropertyDetail, UnitDetail } from "../lib/types";
import { copyLabel, useCopyFeedback } from "../lib/clipboard";
import { dateLabel, naira, parseNairaToKobo, phoneDigits, todayInput } from "../lib/format";
import { Avatar, ComplaintBadge, Modal, Skeleton, Spinner, StatusBadge } from "../components/ui";
import type { ShellActions } from "../components/AppShell";

const toneStyles: Record<string, string> = {
  forest: "from-[#1D4C3E] via-[#265C4B] to-[#2F7259]",
  navy: "from-[#102D50] via-[#16406F] to-[#1B5DA6]",
  amber: "from-[#8A4B12] via-[#A96118] to-[#C07A2B]",
};

export function PropertyDetailPage() {
  const { id = "" } = useParams();
  const actions = useOutletContext<ShellActions>();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [unitOpen, setUnitOpen] = useState<string | null>(null);
  const [tenantUnit, setTenantUnit] = useState<string | null>(null);
  const [addUnitOpen, setAddUnitOpen] = useState(false);
  const [deleteUnit, setDeleteUnit] = useState<{ id: string; label: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["property", id],
    queryFn: () => api<PropertyDetail>(`/properties/${id}`),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-[360px] w-full" />
      </div>
    );
  }
  if (!data) return <p className="text-[14px] text-muted">Property not found.</p>;

  if (user?.role === "agent" && data.property.listingStatus !== "available") {
    if (data.dealId) return <Navigate to={`/app/deals/${data.dealId}`} replace />;
    return <ClosedDealSummary property={data.property} />;
  }

  return (
    <div className="space-y-5">
      <Link to="/app/properties" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted hover:text-ink">
        <ArrowLeft size={14} /> All properties
      </Link>

      <section
        className={clsx(
          "relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br p-6 text-white sm:p-7",
          toneStyles[data.property.tone] ?? toneStyles.forest,
        )}
      >
        {data.property.photo ? (
          <>
            <img
              src={data.property.photo}
              alt={`Front of ${data.property.name}`}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-black/15"
              aria-hidden="true"
            />
          </>
        ) : null}
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">Property</p>
            <h1 className="mt-1 font-display text-[30px] font-bold tracking-[-0.02em]">{data.property.name}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-white/70">
              <MapPin size={14} /> {data.property.address}, {data.property.city}, {data.property.state}
            </p>
            <p className="mt-1.5 text-[12px] text-white/70">
              {data.property.landlordName ? `Landlord · ${data.property.landlordName}` : "Landlord not set"}
              {data.property.listingStatus !== "available" ? (
                <span className="ml-2 inline-flex rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-danger">
                  {data.property.listingStatus === "sold" ? "Sold" : "Rented out"}
                </span>
              ) : null}
            </p>
          </div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12">
            <Building2 size={22} />
          </span>
        </div>

        <dl className="relative mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-5 sm:grid-cols-4">
          {[
            { label: "Tenants", value: String(data.totals.tenantCount) },
            { label: "Vacant", value: String(data.totals.vacant) },
            { label: "Monthly income", value: naira(data.totals.monthlyIncomeKobo, { compact: true }) },
            { label: "Arrears", value: naira(data.totals.arrearsKobo, { compact: true }) },
          ].map((item) => (
            <div key={item.label}>
              <dt className="text-[11px] uppercase tracking-[0.1em] text-white/50">{item.label}</dt>
              <dd className="mt-0.5 font-display text-[19px] font-semibold">{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {data.property.listingStatus !== "available" ? (
        <section className="card flex flex-wrap items-center justify-between gap-3 border-danger/20 bg-danger-soft/60 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-danger">
              {data.property.listingStatus === "sold" ? "Sold to" : "Rented to"} {data.property.partyName}
            </p>
            <p className="text-[12px] text-muted">
              {data.property.closedAt ? `Closed ${dateLabel(data.property.closedAt)} · ` : ""}
              {data.property.listingStatus === "sold" ? "Sold for" : "Annual rent"}{" "}
              {naira(data.property.dealAmountKobo)} · Agent fee {naira(data.property.agentFeeKobo)}
              {data.property.landlordName ? ` · paid by ${data.property.landlordName}` : ""}
            </p>
          </div>
          <Link to={`/app/properties/${id}/status`} className="btn-ghost h-9">
            Update deal
          </Link>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[18px] font-semibold text-ink">Units</h2>
          <p className="text-[12px] text-muted">
            Rent status, tenants and balances · {data.totals.openComplaints} open complaint
            {data.totals.openComplaints === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/app/properties/${id}/status`} className="btn-ghost h-10">
            <Tag size={15} /> {data.property.listingStatus === "available" ? "Mark rented or sold" : "Deal details"}
          </Link>
          <button type="button" className="btn-ghost h-10" onClick={() => setAddUnitOpen(true)}>
            <Plus size={15} /> Add unit
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data.units.map((unit) => (
          <article key={unit.id} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-[15px] font-semibold text-ink">{unit.label}</h3>
                <p className="text-[11px] text-muted">
                  {unit.bedrooms} bed · {naira(unit.rentKobo)}/{unit.frequency === "monthly" ? "mo" : unit.frequency}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {unit.tenant ? (
                  <ComplaintBadge
                    count={unit.openComplaints}
                    to={`/app/repairs/house/${data.property.id}/unit/${unit.id}/tenant/${unit.tenant.id}`}
                  />
                ) : null}
                {!unit.tenant ? (
                  <button
                    type="button"
                    aria-label={`Delete ${unit.label}`}
                    title="Delete unit"
                    className="rounded-lg p-2 text-muted transition hover:bg-danger-soft hover:text-danger"
                    onClick={() => setDeleteUnit({ id: unit.id, label: unit.label })}
                  >
                    <Trash2 size={16} />
                  </button>
                ) : null}
                <StatusBadge status={unit.status} />
              </div>
            </div>

            {unit.tenant ? (
              <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-paper px-3 py-2.5">
                <Avatar name={unit.tenant.name} size="sm" tone={unit.status === "overdue" ? "rose" : "navy"} />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink">{unit.tenant.name}</p>
                  <p className="truncate text-[11px] text-muted">{unit.tenant.phone}</p>
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-line px-3 py-3 text-center">
                <p className="text-[12px] text-muted">Vacant — ready for a tenant</p>
              </div>
            )}

            {unit.tenant ? (
              <Link
                to={`/app/repairs/house/${data.property.id}/unit/${unit.id}/tenant/${unit.tenant.id}`}
                className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-paper px-3 py-2 text-[11px] transition hover:bg-[#F0F4F9]"
              >
                <span className="text-muted">
                  {unit.complaints.length === 0
                    ? "No complaints from this tenant"
                    : `${unit.complaints.length} complaint${unit.complaints.length === 1 ? "" : "s"} · ${unit.openComplaints} open`}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand">
                  Complaints <ChevronRight size={12} />
                </span>
              </Link>
            ) : null}

            <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3 text-[12px]">
              <div>
                <p className="text-muted">{unit.dueDate ? `Due ${dateLabel(unit.dueDate)}` : "No rent schedule"}</p>
                <p className={clsx("font-semibold", unit.balanceKobo > 0 ? "text-danger" : "text-ink")}>
                  {unit.balanceKobo > 0 ? `${naira(unit.balanceKobo)} outstanding` : "No balance"}
                </p>
              </div>
              <div className="flex gap-1.5">
                {unit.tenant ? (
                  <>
                    <button
                      type="button"
                      className="btn-soft"
                      onClick={() => (unit.leaseId ? actions.openRecord(unit.leaseId) : undefined)}
                    >
                      <Wallet size={13} /> Record
                    </button>
                    <button type="button" className="btn-soft" onClick={() => setUnitOpen(unit.id)}>
                      Details
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn-soft" onClick={() => setTenantUnit(unit.id)}>
                    <UserPlus size={13} /> Add tenant
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      <UnitModal unitId={unitOpen} onClose={() => setUnitOpen(null)} />
      <AddTenantModal
        unitId={tenantUnit}
        propertyName={data.property.name}
        onClose={() => setTenantUnit(null)}
        onSaved={() => void queryClient.invalidateQueries()}
      />
      <AddUnitModal
        open={addUnitOpen}
        propertyId={id}
        onClose={() => setAddUnitOpen(false)}
        onSaved={() => void queryClient.invalidateQueries()}
      />
      <DeleteUnitModal
        target={deleteUnit}
        propertyName={data.property.name}
        onClose={() => setDeleteUnit(null)}
      />
    </div>
  );
}

function ClosedDealSummary({ property }: { property: PropertyDetail["property"] }) {
  const sold = property.listingStatus === "sold";
  return (
    <div className="space-y-5">
      <Link to="/app/properties" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted hover:text-ink">
        <ArrowLeft size={14} /> All properties
      </Link>

      <section className="card p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Deal record</p>
        <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-ink">{property.name}</h1>
        <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
          <MapPin size={14} /> {property.address}, {property.city}, {property.state}
        </p>
        <span className="chip mt-3 inline-flex bg-danger-soft text-danger">
          {sold ? "Sold" : "Rented out"}
        </span>

        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-3">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">
              {sold ? "Sale price" : "Annual rent"}
            </dt>
            <dd className="mt-0.5 font-display text-[17px] font-semibold text-ink">{naira(property.dealAmountKobo)}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Agency fee</dt>
            <dd className="mt-0.5 font-display text-[17px] font-semibold text-ink">{naira(property.agentFeeKobo)}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Closed</dt>
            <dd className="mt-0.5 font-display text-[17px] font-semibold text-ink">
              {property.closedAt ? dateLabel(property.closedAt) : "—"}
            </dd>
          </div>
        </dl>

        <p className="mt-4 text-[13px] text-ink">
          {sold ? "Sold to" : "Rented to"} <span className="font-semibold">{property.partyName}</span>
          {property.landlordName ? <span className="text-muted"> · landlord {property.landlordName}</span> : null}
        </p>
        <p className="mt-3 rounded-xl bg-paper px-3.5 py-2.5 text-[12px] text-muted">
          The signed agreement and commission invoice for this deal weren’t found in your deal records.
        </p>
      </section>
    </div>
  );
}

function DeleteUnitModal({
  target,
  propertyName,
  onClose,
}: {
  target: { id: string; label: string } | null;
  propertyName: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: () => api(`/units/${target?.id}`, { method: "DELETE" }),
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
      open={Boolean(target)}
      onClose={close}
      title="Delete unit"
      subtitle={target ? `${propertyName} · ${target.label}` : undefined}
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
            {remove.isPending ? <Spinner /> : null} Delete unit
          </button>
        </div>
      }
    >
      <div className="space-y-2 text-[13px] text-muted">
        <p>
          This removes <span className="font-semibold text-ink">{target?.label}</span> from {propertyName}. Use this
          if the unit was added by mistake.
        </p>
        <p>This cannot be undone.</p>
        {error ? <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p> : null}
      </div>
    </Modal>
  );
}

function UnitModal({ unitId, onClose }: { unitId: string | null; onClose: () => void }) {
  const actions = useOutletContext<ShellActions>();
  const { status: copyStatus, copy } = useCopyFeedback(1600);
  const { data, isLoading } = useQuery({
    queryKey: ["unit", unitId],
    queryFn: () => api<UnitDetail>(`/units/${unitId}`),
    enabled: Boolean(unitId),
  });

  async function copyAccount() {
    if (!data?.lease) return;
    await copy(data.lease.virtualAccountNumber);
  }

  return (
    <Modal
      open={Boolean(unitId)}
      onClose={onClose}
      title={data ? `${data.property.name} · ${data.unit.label}` : "Unit"}
      subtitle={data?.lease ? `${data.lease.tenant.name} · ${naira(data.lease.rentKobo)}/${data.lease.frequency}` : "Vacant unit"}
      size="md"
    >
      {isLoading || !data ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="space-y-5">
          {data.lease ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-paper px-4 py-3">
                  <p className="label mb-1">Lease</p>
                  <p className="text-[13px] font-medium text-ink">
                    {dateLabel(data.lease.startDate)} — {dateLabel(data.lease.endDate)}
                  </p>
                  <p className="mt-1 text-[12px] text-muted">
                    {data.lease.installments} installment{data.lease.installments === 1 ? "" : "s"} ·{" "}
                    {naira(data.lease.rentKobo)}
                  </p>
                </div>
                <div className="rounded-xl bg-paper px-4 py-3">
                  <div className="flex items-center justify-between">
                    <p className="label mb-1">Virtual account</p>
                    <button type="button" onClick={copyAccount} className="text-[11px] font-semibold text-brand">
                      {copyLabel(copyStatus, "Copy")}
                    </button>
                  </div>
                  <p className="text-[14px] font-semibold tracking-wide text-ink">{data.lease.virtualAccountNumber}</p>
                  <p className="mt-0.5 text-[12px] text-muted">
                    {data.lease.virtualBank} · {data.lease.tenant.name}
                  </p>
                </div>
              </div>

              <div>
                <p className="label">Rent ledger</p>
                <div className="overflow-hidden rounded-xl border border-line">
                  {data.charges.map((charge) => {
                    const paid = data.payments
                      .filter((payment) => payment.chargeId === charge.id)
                      .reduce((sum, payment) => sum + payment.amountKobo, 0);
                    const balance = charge.amountKobo - paid;
                    return (
                      <div
                        key={charge.id}
                        className="flex items-center justify-between gap-3 border-b border-line/70 px-3.5 py-2.5 last:border-b-0"
                      >
                        <div>
                          <p className="text-[13px] font-medium text-ink">{charge.label}</p>
                          <p className="text-[11px] text-muted">Due {dateLabel(charge.dueDate)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[13px] font-semibold text-ink">{naira(charge.amountKobo)}</p>
                          <p className={clsx("text-[11px]", balance > 0 ? "text-danger" : "text-[#226B4F]")}>
                            {balance > 0 ? `${naira(balance)} left` : "Settled"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="label">Receipts</p>
                {data.payments.length === 0 ? (
                  <p className="rounded-xl bg-paper px-3.5 py-3 text-[12px] text-muted">No payments recorded yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {data.payments.slice(0, 5).map((payment) => (
                      <div key={payment.id} className="flex items-center justify-between rounded-lg px-1 py-1 text-[12px]">
                        <span className="flex items-center gap-1.5 text-muted">
                          <Receipt size={13} /> {dateLabel(payment.paidAt)} · {payment.method}
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="font-semibold text-ink">{naira(payment.amountKobo)}</span>
                          <button
                            type="button"
                            className="text-[11px] font-semibold text-brand hover:underline"
                            onClick={() => actions.openReceipt(payment.id)}
                          >
                            Receipt
                          </button>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-xl bg-paper px-4 py-6 text-center text-[13px] text-muted">
              This unit has no active tenant. Add a tenant to create a rent schedule and virtual account.
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function AddTenantModal({
  unitId,
  propertyName,
  onClose,
  onSaved,
}: {
  unitId: string | null;
  propertyName: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const today = todayInput();
  const nextYear = new Date();
  nextYear.setUTCFullYear(nextYear.getUTCFullYear() + 1);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    rent: "",
    frequency: "monthly" as "monthly" | "quarterly" | "biannual" | "annual",
    startDate: today,
    endDate: nextYear.toISOString().slice(0, 10),
    installments: "1",
  });
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ loginEmail: string | null; temporaryPassword: string | null } | null>(null);

  const create = useMutation({
    mutationFn: async () =>
      api<{ loginEmail: string | null; temporaryPassword: string | null }>(`/units/${unitId}/tenant`, {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          email: form.email || undefined,
          rentKobo: parseNairaToKobo(form.rent),
          frequency: form.frequency,
          startDate: form.startDate,
          endDate: form.endDate,
          installments: Number(form.installments),
        }),
      }),
    onSuccess: (data) => {
      setResult(data);
      onSaved();
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <Modal
      open={Boolean(unitId)}
      onClose={() => {
        setResult(null);
        onClose();
      }}
      title="Add a tenant"
      subtitle={`${propertyName} · create the lease, schedule and virtual account`}
      footer={
        result ? (
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => {
              setResult(null);
              onClose();
            }}
          >
            Done
          </button>
        ) : (
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={
                create.isPending ||
                !form.name ||
                form.phone.length !== 11 ||
                parseNairaToKobo(form.rent) <= 0 ||
                form.endDate <= form.startDate
              }
              onClick={() => {
                setError(null);
                create.mutate();
              }}
            >
              {create.isPending ? <Spinner /> : null} Save tenant
            </button>
          </div>
        )
      }
    >
      {result ? (
        <div className="space-y-3">
          <div className="rounded-xl bg-[#E8F3ED] px-4 py-3 text-[13px] text-[#226B4F]">
            Tenant added. A rent schedule and virtual account were created.
          </div>
          {result.loginEmail ? (
            <div className="rounded-xl border border-line px-4 py-3 text-[13px] text-ink">
              <p className="font-semibold">Tenant sign-in</p>
              <p className="mt-1 text-muted">Email: {result.loginEmail}</p>
              <p className="text-muted">Temporary password: {result.temporaryPassword}</p>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="tenant-name">
              Full name
            </label>
            <input
              id="tenant-name"
              className="field"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Amaka Okafor"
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
              placeholder="08050000000"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="tenant-email">
              Email (for portal sign-in)
            </label>
            <input
              id="tenant-email"
              type="email"
              className="field"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="amaka@example.com"
            />
          </div>
          <div>
            <label className="label" htmlFor="tenant-rent">
              Rent (₦)
            </label>
            <input
              id="tenant-rent"
              className="field"
              inputMode="numeric"
              value={form.rent}
              onChange={(event) => setForm({ ...form, rent: event.target.value })}
              placeholder="150000"
            />
          </div>
          <div>
            <label className="label" htmlFor="tenant-frequency">
              Frequency
            </label>
            <select
              id="tenant-frequency"
              className="field"
              value={form.frequency}
              onChange={(event) => setForm({ ...form, frequency: event.target.value as typeof form.frequency })}
            >
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="biannual">Every 6 months</option>
              <option value="annual">Annual</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="tenant-start">
              Lease start
            </label>
            <input
              id="tenant-start"
              type="date"
              className="field"
              value={form.startDate}
              onChange={(event) => setForm({ ...form, startDate: event.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="tenant-end">
              Lease end
            </label>
            <input
              id="tenant-end"
              type="date"
              className="field"
              value={form.endDate}
              onChange={(event) => setForm({ ...form, endDate: event.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="tenant-installments">
              Installments per cycle
            </label>
            <input
              id="tenant-installments"
              type="number"
              min={1}
              max={12}
              className="field"
              value={form.installments}
              onChange={(event) => setForm({ ...form, installments: event.target.value })}
            />
          </div>
          {error ? (
            <p className="sm:col-span-2 rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>
          ) : null}
        </div>
      )}
    </Modal>
  );
}

function AddUnitModal({
  open,
  propertyId,
  onClose,
  onSaved,
}: {
  open: boolean;
  propertyId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({ label: "", rent: "", frequency: "monthly" });
  const [error, setError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () =>
      api(`/properties/${propertyId}/units`, {
        method: "POST",
        body: JSON.stringify({
          label: form.label,
          rentKobo: parseNairaToKobo(form.rent),
          frequency: form.frequency,
          bedrooms: 1,
        }),
      }),
    onSuccess: () => {
      onSaved();
      onClose();
      setForm({ label: "", rent: "", frequency: "monthly" });
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a unit"
      subtitle="Create the unit now, then add a tenant."
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={create.isPending || !form.label || parseNairaToKobo(form.rent) <= 0}
            onClick={() => {
              setError(null);
              create.mutate();
            }}
          >
            {create.isPending ? <Spinner /> : null} Save unit
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="unit-label">
            Unit label
          </label>
          <input
            id="unit-label"
            className="field"
            value={form.label}
            onChange={(event) => setForm({ ...form, label: event.target.value })}
            placeholder="Flat 5A"
          />
        </div>
        <div>
          <label className="label" htmlFor="unit-rent">
            Rent (₦)
          </label>
          <input
            id="unit-rent"
            className="field"
            inputMode="numeric"
            value={form.rent}
            onChange={(event) => setForm({ ...form, rent: event.target.value })}
            placeholder="150000"
          />
        </div>
        <div>
          <label className="label" htmlFor="unit-frequency">
            Frequency
          </label>
          <select
            id="unit-frequency"
            className="field"
            value={form.frequency}
            onChange={(event) => setForm({ ...form, frequency: event.target.value })}
          >
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="biannual">Every 6 months</option>
            <option value="annual">Annual</option>
          </select>
        </div>
        {error ? <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p> : null}
      </div>
    </Modal>
  );
}
