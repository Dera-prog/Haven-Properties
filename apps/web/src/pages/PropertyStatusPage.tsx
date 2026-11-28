import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Home, Tag } from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { PropertyDetail } from "../lib/types";
import { naira, parseNairaToKobo, todayInput } from "../lib/format";
import { Skeleton, Spinner } from "../components/ui";

type Status = "available" | "rented" | "sold";

const choices: { value: Status; label: string; hint: string }[] = [
  { value: "available", label: "On the market", hint: "No deal closed — the property is still being let or sold." },
  { value: "rented", label: "Rented out", hint: "A tenant has taken the property." },
  { value: "sold", label: "Sold", hint: "The landlord has sold the property to a buyer." },
];

export function PropertyStatusPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["property", id],
    queryFn: () => api<PropertyDetail>(`/properties/${id}`),
    enabled: Boolean(id),
  });

  const [status, setStatus] = useState<Status>("available");
  const [partyName, setPartyName] = useState("");
  const [dealAmount, setDealAmount] = useState("");
  const [fee, setFee] = useState("");
  const [closedDate, setClosedDate] = useState(todayInput());
  const [landlordName, setLandlordName] = useState("");
  const [landlordPhone, setLandlordPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setStatus(data.property.listingStatus);
    setPartyName(data.property.partyName ?? "");
    setDealAmount(data.property.dealAmountKobo ? String(data.property.dealAmountKobo / 100) : "");
    setFee(data.property.agentFeeKobo ? String(data.property.agentFeeKobo / 100) : "");
    setClosedDate(data.property.closedAt ? data.property.closedAt.slice(0, 10) : todayInput());
    setLandlordName(data.property.landlordName ?? "");
    setLandlordPhone(data.property.landlordPhone ?? "");
  }, [data]);

  const save = useMutation({
    mutationFn: () =>
      api(`/properties/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          partyName: status === "available" ? undefined : partyName,
          agentFeeKobo: status === "available" ? 0 : parseNairaToKobo(fee),
          dealAmountKobo: status === "available" ? 0 : parseNairaToKobo(dealAmount),
          closedAt: status === "available" ? undefined : closedDate,
          landlordName,
          landlordPhone,
        }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries();
      navigate(`/app/properties/${id}`, { replace: true });
    },
    onError: (err: Error) => setError(err.message),
  });

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[720px] space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-[420px] w-full" />
      </div>
    );
  }
  if (!data) return <p className="text-[14px] text-muted">Property not found.</p>;

  const needsParty = status !== "available";
  const canSave = !save.isPending && (!needsParty || partyName.trim().length >= 2);

  return (
    <div className="mx-auto w-full max-w-[720px] space-y-4">
      <Link
        to={`/app/properties/${id}`}
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={14} /> Back to {data.property.name}
      </Link>

      <div className="card p-5 sm:p-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Close a deal</p>
        <h1 className="mt-1 font-display text-[22px] font-semibold text-ink">{data.property.name}</h1>
        <p className="mt-1 text-[13px] text-muted">
          Record when the property is rented out or sold, who took it, what it went for, and the agent fee the landlord paid you.
        </p>

        <div className="mt-6 grid gap-2 sm:grid-cols-3">
          {choices.map((choice) => (
            <button
              key={choice.value}
              type="button"
              onClick={() => setStatus(choice.value)}
              className={clsx(
                "rounded-xl border px-4 py-3 text-left transition",
                status === choice.value
                  ? "border-brand bg-brand/[0.04] ring-1 ring-brand/30"
                  : "border-line hover:border-brand/30 hover:bg-paper",
              )}
            >
              <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                {status === choice.value ? (
                  <CheckCircle2 size={15} className="text-brand" />
                ) : choice.value === "available" ? (
                  <Home size={15} className="text-muted" />
                ) : (
                  <Tag size={15} className="text-muted" />
                )}
                {choice.label}
              </span>
              <span className="mt-1 block text-[11px] leading-5 text-muted">{choice.hint}</span>
            </button>
          ))}
        </div>

        {needsParty ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label className="label" htmlFor="deal-party">
                {status === "sold" ? "Buyer's name" : "Tenant's name"}
              </label>
              <input
                id="deal-party"
                className="field"
                value={partyName}
                onChange={(event) => setPartyName(event.target.value)}
                placeholder={status === "sold" ? "e.g. Chiamaka Obi" : "e.g. Bola Adewale"}
              />
            </div>
            <div>
              <label className="label" htmlFor="deal-amount">
                {status === "sold" ? "Sale price (₦)" : "Annual rent (₦)"}
              </label>
              <input
                id="deal-amount"
                className="field"
                inputMode="numeric"
                value={dealAmount}
                onChange={(event) => setDealAmount(event.target.value)}
                placeholder={status === "sold" ? "13000000" : "1800000"}
              />
              {dealAmount ? (
                <p className="mt-1 text-[11px] text-muted">{naira(parseNairaToKobo(dealAmount))}</p>
              ) : null}
            </div>
            <div>
              <label className="label" htmlFor="deal-fee">
                Agent fee paid by landlord (₦)
              </label>
              <input
                id="deal-fee"
                className="field"
                inputMode="numeric"
                value={fee}
                onChange={(event) => setFee(event.target.value)}
                placeholder="150000"
              />
              {fee ? <p className="mt-1 text-[11px] text-muted">{naira(parseNairaToKobo(fee))}</p> : null}
            </div>
            <div>
              <label className="label" htmlFor="deal-date">
                Date closed
              </label>
              <input
                id="deal-date"
                type="date"
                className="field"
                value={closedDate}
                max={todayInput()}
                onChange={(event) => setClosedDate(event.target.value)}
              />
            </div>
          </div>
        ) : null}

        <div className="mt-6 rounded-xl border border-line/80 p-4">
          <p className="text-[12px] font-semibold text-ink">Landlord</p>
          <p className="mb-3 text-[12px] text-muted">Whose property is this? The name appears on the property card.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="deal-landlord">
                Landlord name
              </label>
              <input
                id="deal-landlord"
                className="field"
                value={landlordName}
                onChange={(event) => setLandlordName(event.target.value)}
                placeholder="e.g. Chief Adebayo Okonkwo"
              />
            </div>
            <div>
              <label className="label" htmlFor="deal-landlord-phone">
                Landlord phone (optional)
              </label>
              <input
                id="deal-landlord-phone"
                className="field"
                inputMode="tel"
                value={landlordPhone}
                onChange={(event) => setLandlordPhone(event.target.value)}
                placeholder="0803 000 0000"
              />
            </div>
          </div>
        </div>

        {error ? (
          <p className="mt-4 rounded-xl bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>
        ) : null}

        <div className="mt-6 flex justify-end gap-2 border-t border-line/70 pt-5">
          <Link to={`/app/properties/${id}`} className="btn-ghost">
            Cancel
          </Link>
          <button
            type="button"
            className="btn-primary"
            disabled={!canSave}
            onClick={() => {
              setError(null);
              save.mutate();
            }}
          >
            {save.isPending ? <Spinner /> : null}
            {status === "available" ? "Save" : status === "sold" ? "Record sale" : "Record rental"}
          </button>
        </div>
      </div>
    </div>
  );
}