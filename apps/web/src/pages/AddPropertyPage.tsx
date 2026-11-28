import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ImagePlus } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/session";
import { Spinner } from "../components/ui";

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

export function AddPropertyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAgent = user?.role === "agent";
  const [form, setForm] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    landlordName: "",
    landlordPhone: "",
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
      return api<{ property: { id: string } }>("/properties", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          address: form.address,
          city: form.city,
          state: form.state,
          landlordName: form.landlordName || undefined,
          landlordPhone: form.landlordPhone || undefined,
          photo: form.photo || undefined,
          units,
        }),
      });
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries();
      navigate(`/app/properties/${data.property.id}`, { replace: true });
    },
    onError: (err: Error) => setError(err.message),
  });

  const canSave = !create.isPending && Boolean(form.name && form.address && form.city && form.state);

  return (
    <div className="mx-auto w-full max-w-[760px] space-y-4">
      <Link
        to="/app/properties"
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={14} /> All properties
      </Link>

      <div className="card p-5 sm:p-7">
        <h2 className="font-display text-[20px] font-semibold text-ink">Add a property</h2>
        <p className="mt-0.5 text-[13px] text-muted">Start with the basics. You can add more units anytime.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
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
          {isAgent ? (
            <div className="rounded-xl border border-line/80 p-4 sm:col-span-2">
              <p className="text-[12px] font-semibold text-ink">Landlord you are listing for</p>
              <p className="mb-3 text-[12px] text-muted">
                Haven shows this name on the property so it is clear whose building you manage.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="property-landlord">
                    Landlord name
                  </label>
                  <input
                    id="property-landlord"
                    className="field"
                    value={form.landlordName}
                    onChange={(event) => setForm({ ...form, landlordName: event.target.value })}
                    placeholder="e.g. Chief Adebayo Okonkwo"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="property-landlord-phone">
                    Landlord phone (optional)
                  </label>
                  <input
                    id="property-landlord-phone"
                    className="field"
                    inputMode="tel"
                    value={form.landlordPhone}
                    onChange={(event) => setForm({ ...form, landlordPhone: event.target.value })}
                    placeholder="0803 000 0000"
                  />
                </div>
              </div>
            </div>
          ) : null}
          <div className="mt-1 rounded-xl bg-paper p-4 sm:col-span-2">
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
          {error ? (
            <p className="rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger sm:col-span-2">{error}</p>
          ) : null}
        </div>

        <div className="mt-6 flex justify-end gap-2 border-t border-line/70 pt-5">
          <Link to="/app/properties" className="btn-ghost">
            Cancel
          </Link>
          <button
            type="button"
            className="btn-primary"
            disabled={!canSave}
            onClick={() => {
              setError(null);
              create.mutate();
            }}
          >
            {create.isPending ? <Spinner /> : null} Save property
          </button>
        </div>
      </div>
    </div>
  );
}
