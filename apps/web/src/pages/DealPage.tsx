import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  ChevronRight,
  FileSignature,
  MapPin,
  Printer,
  ReceiptText,
} from "lucide-react";
import { clsx } from "clsx";
import { api } from "../lib/api";
import type { DealRecord } from "../lib/types";
import { dateLabel, naira } from "../lib/format";
import { Logo, Skeleton } from "../components/ui";

const toneStyles: Record<"sold" | "rented", string> = {
  sold: "from-[#102D50] via-[#16406F] to-[#1B5DA6]",
  rented: "from-[#1D4C3E] via-[#265C4B] to-[#2F7259]",
};

function useDeal(id: string) {
  return useQuery({
    queryKey: ["deal", id],
    queryFn: () => api<DealRecord>(`/deals/${id}`),
    enabled: Boolean(id),
  });
}

function dealLocation(deal: DealRecord["deal"]) {
  return [deal.city, deal.state].filter(Boolean).join(", ");
}

function invoiceNumber(dealId: string) {
  return `HVN-${dealId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export function DealRecordPage() {
  const { id = "" } = useParams();
  const { data, isLoading, error } = useDeal(id);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-[280px] w-full" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="card px-6 py-10 text-center text-[14px] text-muted">
        {(error as Error)?.message ?? "Deal not found."}
      </div>
    );
  }

  const { deal, property, issuerName } = data;
  const sold = deal.listingStatus === "sold";
  const location = dealLocation(deal);
  const landlordName = property?.landlordName ?? null;

  return (
    <div className="space-y-5">
      <Link
        to="/app/history"
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={14} /> Back to history
      </Link>

      <section
        className={clsx(
          "relative overflow-hidden rounded-[1.5rem] bg-gradient-to-br p-6 text-white sm:p-7",
          toneStyles[deal.listingStatus],
        )}
      >
        <span className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">Deal record</p>
            <h1 className="mt-1 flex flex-wrap items-center gap-2.5 font-display text-[30px] font-bold tracking-[-0.02em]">
              {deal.propertyName}
              <span className="inline-flex rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-danger">
                {sold ? "Sold" : "Rented out"}
              </span>
            </h1>
            {location ? (
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-white/70">
                <MapPin size={14} /> {location}
              </p>
            ) : null}
            <p className="mt-1.5 text-[12px] text-white/70">
              {landlordName ? `Landlord · ${landlordName}` : "Landlord not on file"}
            </p>
          </div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12">
            <Building2 size={22} />
          </span>
        </div>

        <dl className="relative mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-5 sm:grid-cols-4">
          {[
            { label: sold ? "Sale price" : "Annual rent", value: naira(deal.amountKobo) },
            { label: "Commission earned", value: naira(deal.feeKobo) },
            { label: sold ? "Buyer" : "Tenant", value: deal.partyName ?? "—" },
            { label: "Closed", value: dateLabel(deal.closedAt) },
          ].map((item) => (
            <div key={item.label}>
              <dt className="text-[11px] uppercase tracking-[0.1em] text-white/50">{item.label}</dt>
              <dd className="mt-0.5 font-display text-[19px] font-semibold">{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="card p-5">
          <h2 className="font-display text-[17px] font-semibold text-ink">Deal information</h2>
          <p className="text-[12px] text-muted">Everything recorded when this deal was closed</p>

          <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {[
              { label: "Property", value: deal.propertyName },
              { label: "Location", value: location || "Not recorded" },
              { label: "Landlord", value: landlordName ?? "Not recorded" },
              {
                label: "Landlord phone",
                value: property?.landlordPhone ?? "Not recorded",
              },
              { label: sold ? "Buyer" : "Tenant", value: deal.partyName ?? "Not recorded" },
              { label: "Deal type", value: sold ? "Outright sale" : "Rental placement" },
              { label: sold ? "Sale price" : "Annual rent", value: naira(deal.amountKobo) },
              { label: "Agency commission", value: naira(deal.feeKobo) },
              { label: "Closed on", value: dateLabel(deal.closedAt) },
              { label: "Reference", value: invoiceNumber(deal.id) },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-paper px-3.5 py-2.5">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">{item.label}</dt>
                <dd className="mt-0.5 text-[13px] font-medium text-ink">{item.value}</dd>
              </div>
            ))}
          </dl>

          {property ? (
            <p className="mt-4 text-[11px] leading-5 text-muted">
              Property address: {property.address}, {property.city}, {property.state}.
            </p>
          ) : null}
        </section>

        <section className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">Documents</h2>
              <p className="text-[12px] text-muted">Signed copies and the agency invoice</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7F2EC] text-[#2F7D5F]">
              <FileSignature size={17} />
            </span>
          </div>

          <div className="mt-4 space-y-2">
            <Link
              to={`/app/deals/${deal.id}/document/agreement`}
              className="group flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 transition hover:border-brand/40 hover:bg-[#FBFCFA]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FB] text-brand">
                <FileSignature size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink group-hover:text-brand">
                  {sold ? "Sale agreement" : "Tenancy agreement"}
                </p>
                <p className="text-[11px] text-muted">
                  Signed by the landlord and the {sold ? "buyer" : "tenant"} · {dateLabel(deal.closedAt)}
                </p>
              </div>
              <ChevronRight size={15} className="shrink-0 text-faint" />
            </Link>

            <Link
              to={`/app/deals/${deal.id}/document/invoice`}
              className="group flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 transition hover:border-brand/40 hover:bg-[#FBFCFA]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBEFDD] text-[#A65F00]">
                <ReceiptText size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink group-hover:text-brand">Commission invoice</p>
                <p className="text-[11px] text-muted">
                  {naira(deal.feeKobo)} agency fee · billed to {landlordName ?? "the landlord"}
                </p>
              </div>
              <ChevronRight size={15} className="shrink-0 text-faint" />
            </Link>
          </div>

          <p className="mt-4 flex items-start gap-1.5 rounded-xl bg-paper px-3 py-2.5 text-[11px] leading-5 text-muted">
            <BadgeCheck size={14} className="mt-0.5 shrink-0 text-[#2F7D5F]" />
            Documents are generated from this deal record. Open one to print it or save it as a PDF.
          </p>

          <p className="mt-3 border-t border-line/70 pt-3 text-[11px] text-muted">
            Issued by {issuerName} on Haven.
          </p>
        </section>
      </div>
    </div>
  );
}

export function DealDocumentPage() {
  const { id = "", kind = "agreement" } = useParams();
  const { data, isLoading, error } = useDeal(id);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-3">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-[540px] w-full" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="card px-6 py-10 text-center text-[14px] text-muted">
        {(error as Error)?.message ?? "Deal not found."}
      </div>
    );
  }

  const { deal, property, issuerName } = data;
  const sold = deal.listingStatus === "sold";
  const isInvoice = kind === "invoice";
  const location = [property ? `${property.address}, ` : "", dealLocation(deal)].filter(Boolean).join("");
  const documentTitle = isInvoice
    ? "Commission invoice"
    : sold
      ? "Sale agreement"
      : "Tenancy agreement";
  const reference = invoiceNumber(deal.id);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link to={`/app/deals/${deal.id}`} className="btn-ghost">
          <ArrowLeft size={16} /> Back to deal
        </Link>
        <div className="flex items-center gap-2">
          <Link to={`/app/deals/${deal.id}/document/${isInvoice ? "agreement" : "invoice"}`} className="btn-ghost">
            {isInvoice ? "Open agreement" : "Open invoice"}
          </Link>
          <button type="button" className="btn-primary" onClick={() => window.print()}>
            <Printer size={16} /> Print / Save PDF
          </button>
        </div>
      </div>

      <div id="print-area">
        <article className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex items-start justify-between gap-4 bg-navy px-6 py-5 text-white">
            <Logo tone="dark" />
            <div className="text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">{documentTitle}</p>
              <p className="mt-0.5 font-display text-[15px] font-semibold">{reference}</p>
            </div>
          </div>

          <div className="space-y-6 px-6 py-6 sm:px-8 sm:py-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  {sold ? "Sale agreement" : "Tenancy agreement"}
                  {isInvoice ? " · Commission invoice" : ""}
                </p>
                <h1 className="mt-1 font-display text-[24px] font-bold tracking-[-0.01em] text-ink">
                  {deal.propertyName}
                </h1>
                <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted">
                  <MapPin size={13} /> {location || "Location not recorded"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F3ED] px-3 py-1 text-[11px] font-semibold text-[#226B4F]">
                <BadgeCheck size={13} /> {isInvoice ? "Paid" : "Signed"}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-line py-4 text-[12px] sm:grid-cols-4">
              {[
                { label: "Deal reference", value: reference },
                { label: "Date", value: dateLabel(deal.closedAt) },
                { label: "Landlord", value: property?.landlordName ?? "—" },
                { label: sold ? "Buyer" : "Tenant", value: deal.partyName ?? "—" },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">{item.label}</dt>
                  <dd className="mt-0.5 font-medium text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>

            {isInvoice ? (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Billed to</p>
                    <p className="mt-1 text-[13px] font-semibold text-ink">{property?.landlordName ?? "The landlord"}</p>
                    <p className="text-[12px] text-muted">Landlord · {deal.propertyName}</p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-faint">Issued by</p>
                    <p className="mt-1 text-[13px] font-semibold text-ink">{issuerName}</p>
                    <p className="text-[12px] text-muted">on Haven</p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-line">
                  <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3 border-b border-line bg-paper px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                    <span>Description</span>
                    <span className="text-right">Amount</span>
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3 px-4 py-3 text-[13px]">
                    <span className="text-ink">
                      Agency commission — {sold ? "sale" : "rental"} of {deal.propertyName}
                      <span className="mt-0.5 block text-[11px] text-muted">
                        {sold ? "Sale price" : "Annual rent"} {naira(deal.amountKobo)}
                      </span>
                    </span>
                    <span className="text-right font-semibold text-ink">{naira(deal.feeKobo)}</span>
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3 border-t border-line bg-paper px-4 py-3 text-[13px]">
                    <span className="font-semibold text-ink">Total due</span>
                    <span className="text-right font-display text-[16px] font-bold text-ink">{naira(deal.feeKobo)}</span>
                  </div>
                </div>

                <p className="text-[11px] leading-5 text-muted">
                  Settled by the landlord on completion ({dateLabel(deal.closedAt)}). This invoice was generated from
                  the deal record on Haven.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <p className="text-[13px] leading-6 text-ink">
                  This {sold ? "sale" : "tenancy"} agreement records that{" "}
                  <span className="font-semibold">{property?.landlordName ?? "the landlord"}</span> (the “Landlord”)
                  completed the {sold ? "sale" : "letting"} of{" "}
                  <span className="font-semibold">{deal.propertyName}</span>
                  {location ? `, ${location}` : ""} to{" "}
                  <span className="font-semibold">{deal.partyName ?? (sold ? "the buyer" : "the tenant")}</span> (the “
                  {sold ? "Buyer" : "Tenant"}”) on {dateLabel(deal.closedAt)}.
                </p>

                <ol className="space-y-3 text-[12px] leading-6 text-ink">
                  <li>
                    <span className="font-semibold">1. Property.</span> {deal.propertyName}
                    {location ? ` — ${location}` : ""}.
                  </li>
                  <li>
                    <span className="font-semibold">2. Consideration.</span> {sold ? "Sale price" : "Annual rent"} of{" "}
                    {naira(deal.amountKobo)}, payable by the {sold ? "Buyer" : "Tenant"} on the terms agreed with the
                    Landlord.
                  </li>
                  <li>
                    <span className="font-semibold">3. Agency.</span> {issuerName} acted as the agent for the Landlord
                    and earned a commission of {naira(deal.feeKobo)} on completion of this deal.
                  </li>
                  <li>
                    <span className="font-semibold">4. Completion.</span> The deal completed on {dateLabel(deal.closedAt)}.
                  </li>
                  <li>
                    <span className="font-semibold">5. Record.</span> This document is Haven’s record of the executed
                    agreement. The signed original is held by the Landlord.
                  </li>
                </ol>

                <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-3">
                  {["Landlord", sold ? "Buyer" : "Tenant", "Agent"].map((role) => {
                    const name =
                      role === "Landlord"
                        ? property?.landlordName
                        : role === "Agent"
                          ? issuerName
                          : deal.partyName;
                    return (
                      <div key={role}>
                        <div className="h-8 border-b border-ink/40" />
                        <p className="mt-1.5 text-[12px] font-semibold text-ink">{name ?? "—"}</p>
                        <p className="text-[10px] uppercase tracking-[0.1em] text-faint">{role}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="border-t border-line pt-4 text-[10px] text-faint">
              {reference} · {issuerName} on Haven · Generated from the deal record.
            </p>
          </div>
        </article>
      </div>
    </div>
  );
}