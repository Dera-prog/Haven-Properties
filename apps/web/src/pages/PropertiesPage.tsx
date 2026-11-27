import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Building2, ImagePlus, MapPin, Plus, Trash2, X } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { PropertySummary } from "../lib/types";
import { naira } from "../lib/format";
import { HavenMark, Modal, Skeleton, Spinner } from "../components/ui";

const toneStyles: Record<string, string> = {
  forest: "from-[#1D4C3E] via-[#265C4B] to-[#2F7259]",
  navy: "from-[#102D50] via-[#16406F] to-[#1B5DA6]",
  amber: "from-[#8A4B12] via-[#A96118] to-[#C07A2B]",
};

async function compressPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image processing is unavailable");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function PropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [addOpen, setAddOpen] = useState(() => searchParams.get("new") === "1");
  const [deleteTarget, setDeleteTarget] = useState<PropertySummary | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["properties"],
    queryFn: () => api<{ properties: PropertySummary[]; totals: { propertyCount: number; unitCount: number; monthlyIncomeKobo: number; arrearsKobo: number } }>(
      "/properties",
    ),
  });

  function closeAdd() {
    setAddOpen(false);
    if (searchParams.has("new")) {
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      setSearchParams(next, { replace: true });
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          {data ? `${data.totals.propertyCount} properties · ${data.totals.unitCount} units` : "Portfolio"}
        </p>
        <h1 className="mt-1 font-display text-[28px] font-bold tracking-[-0.02em] text-ink">Your properties</h1>
        <p className="mt-1 text-[14px] text-muted">Manage units, occupancy, leases and rent schedules.</p>
      </header>

      {data ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Monthly income", value: naira(data.totals.monthlyIncomeKobo) },
            { label: "Arrears", value: naira(data.totals.arrearsKobo) },
            { label: "Units", value: String(data.totals.unitCount) },
            { label: "Occupied", value: String(data.properties.reduce((s, p) => s + p.occupied, 0)) },
          ].map((item) => (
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
        <div className="card px-5 py-7 sm:px-8 sm:py-8">
          <div className="flex items-center gap-3">
            <HavenMark className="h-11 w-11 shrink-0" />
            <div>
              <h2 className="font-display text-[18px] font-semibold text-ink">Add your first property</h2>
              <p className="mt-0.5 text-[13px] text-muted">
                Set up the property, a front photo and its first unit in one place.
              </p>
            </div>
          </div>
          <div className="mt-6">
            <PropertyForm />
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data?.properties.map((property, index) => (
            <article
              key={property.id}
              className="card group relative overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-30px_rgba(16,45,80,0.5)]"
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

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-[18px] font-semibold text-ink">{property.name}</h2>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {property.occupied} occupied · {property.vacant} vacant
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {property.overdueCount > 0 ? (
                        <span className="chip bg-danger-soft text-danger">{property.overdueCount} overdue</span>
                      ) : (
                        <span className="chip bg-[#E8F3ED] text-[#226B4F]">On track</span>
                      )}
                      <button
                        type="button"
                        aria-label={`Delete ${property.name}`}
                        title="Delete property"
                        className="pointer-events-auto relative z-10 rounded-lg p-2 text-muted transition hover:bg-danger-soft hover:text-danger"
                        onClick={() => setDeleteTarget(property)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line/80 pt-4">
                    <div>
                      <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Monthly income</dt>
                      <dd className="mt-0.5 font-display text-[15px] font-semibold text-ink">
                        {naira(property.monthlyIncomeKobo, { compact: true })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] uppercase tracking-[0.1em] text-muted">Arrears</dt>
                      <dd
                        className={clsx(
                          "mt-0.5 font-display text-[15px] font-semibold",
                          property.arrearsKobo > 0 ? "text-danger" : "text-ink",
                        )}
                      >
                        {naira(property.arrearsKobo, { compact: true })}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-center justify-between text-[12px] font-semibold text-brand">
                    View {property.unitCount} units
                    <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
                  </div>
                </div>
              </div>
            </article>
          ))}

          {addOpen ? (
            <div className="md:col-span-2 xl:col-span-3">
              <div className="card p-5 sm:p-6">
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-[18px] font-semibold text-ink">Add a property</h2>
                    <p className="mt-0.5 text-[13px] text-muted">Start with the basics. You can add more units anytime.</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close add property form"
                    className="rounded-lg p-2 text-muted transition hover:bg-paper hover:text-ink"
                    onClick={closeAdd}
                  >
                    <X size={17} />
                  </button>
                </div>
                <PropertyForm onCancel={closeAdd} />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-[1.25rem] border-2 border-dashed border-line bg-white/60 text-muted transition hover:border-brand/40 hover:bg-white hover:text-brand"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-paper">
                <Plus size={20} />
              </span>
              <span className="text-[13px] font-semibold">Add property</span>
            </button>
          )}
        </div>
      )}

      <DeletePropertyModal property={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </div>
  );
}

function PropertyForm({ onCancel }: { onCancel?: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    unitLabel: "Flat 1A",
    rent: "",
    frequency: "monthly" as "monthly" | "quarterly" | "biannual" | "annual",
    photo: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const photo = await compressPhoto(file);
      setForm((current) => ({ ...current, photo }));
    } catch {
      setPhotoError("That file could not be read. Choose a JPG or PNG photo.");
    } finally {
      setPhotoBusy(false);
    }
  }

  const create = useMutation({
    mutationFn: async () => {
      const rentValue = Number(form.rent.replace(/[^0-9.]/g, ""));
      const units =
        form.rent && rentValue > 0
          ? [
              {
                label: form.unitLabel.trim() || "Unit 1",
                rentKobo: Math.round(rentValue * 100),
                frequency: form.frequency,
                bedrooms: 1,
              },
            ]
          : undefined;
      return api("/properties", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          address: form.address,
          city: form.city,
          state: form.state,
          photo: form.photo || undefined,
          units,
        }),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries();
      setForm({
        name: "",
        address: "",
        city: "",
        state: "",
        unitLabel: "Flat 1A",
        rent: "",
        frequency: "monthly",
        photo: "",
      });
      onCancel?.();
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="property-name">
          Property name
        </label>
        <input
          id="property-name"
          className="field"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          placeholder="e.g. Sunrise Court"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="property-photo">
          Front of the property photo (optional)
        </label>
        {form.photo ? (
          <div className="relative overflow-hidden rounded-xl border border-line">
            <img src={form.photo} alt="Front of the property" className="h-40 w-full object-cover" />
            <button
              type="button"
              onClick={() => setForm((current) => ({ ...current, photo: "" }))}
              className="absolute right-2 top-2 rounded-lg bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur"
            >
              Remove photo
            </button>
            <label
              htmlFor="property-photo"
              className="absolute bottom-2 right-2 cursor-pointer rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink"
            >
              Replace photo
            </label>
          </div>
        ) : (
          <label
            htmlFor="property-photo"
            className="flex h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line bg-paper text-center transition hover:border-brand/40 hover:bg-brand/[0.03]"
          >
            <ImagePlus size={20} className="text-brand" />
            <span className="text-[12px] font-semibold text-ink">
              {photoBusy ? "Preparing photo…" : "Upload a photo"}
            </span>
            <span className="text-[11px] text-muted">A clear picture of the front of the building</span>
          </label>
        )}
        <input
          id="property-photo"
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void pickPhoto(file);
          }}
        />
        {photoError ? <p className="mt-1.5 text-[12px] text-danger">{photoError}</p> : null}
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="property-address">
          Street address
        </label>
        <input
          id="property-address"
          className="field"
          value={form.address}
          onChange={(event) => setForm({ ...form, address: event.target.value })}
          placeholder="12 Bodija Road"
        />
      </div>
      <div>
        <label className="label" htmlFor="property-city">
          City
        </label>
        <input
          id="property-city"
          className="field"
          value={form.city}
          onChange={(event) => setForm({ ...form, city: event.target.value })}
          placeholder="Ibadan"
        />
      </div>
      <div>
        <label className="label" htmlFor="property-state">
          State
        </label>
        <input
          id="property-state"
          className="field"
          value={form.state}
          onChange={(event) => setForm({ ...form, state: event.target.value })}
          placeholder="Oyo"
        />
      </div>
      <div className="sm:col-span-2 mt-1 rounded-xl bg-paper p-4">
        <p className="text-[12px] font-semibold text-ink">First unit (optional)</p>
        <p className="mb-3 text-[12px] text-muted">Add a unit now, or set it up from the property page.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            className="field"
            value={form.unitLabel}
            onChange={(event) => setForm({ ...form, unitLabel: event.target.value })}
            placeholder="Flat 1A"
            aria-label="Unit label"
          />
          <input
            className="field"
            inputMode="numeric"
            value={form.rent}
            onChange={(event) => setForm({ ...form, rent: event.target.value })}
            placeholder="Rent (₦)"
            aria-label="Monthly rent"
          />
          <select
            className="field"
            value={form.frequency}
            onChange={(event) => setForm({ ...form, frequency: event.target.value as typeof form.frequency })}
            aria-label="Payment frequency"
          >
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="biannual">Every 6 months</option>
            <option value="annual">Annual</option>
          </select>
        </div>
      </div>
      {error ? <p className="sm:col-span-2 rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p> : null}
      <div className="sm:col-span-2 flex justify-end gap-2">
        {onCancel ? (
          <button type="button" className="btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
        <button
          type="button"
          className="btn-primary"
          disabled={create.isPending || !form.name || !form.address || !form.city || !form.state}
          onClick={() => {
            setError(null);
            create.mutate();
          }}
        >
          {create.isPending ? <Spinner /> : null} Save property
        </button>
      </div>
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
