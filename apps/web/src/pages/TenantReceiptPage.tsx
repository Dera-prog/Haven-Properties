import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { api } from "../lib/api";
import type { Receipt } from "../lib/types";
import { ReceiptActions, ReceiptCard } from "../components/ReceiptView";
import { Skeleton } from "../components/ui";

export function TenantReceiptPage() {
  const { id } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["receipt", id],
    queryFn: () => api<{ receipt: Receipt }>(`/payments/${id}`),
    enabled: Boolean(id),
  });

  const receipt = data?.receipt;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/portal/receipts" className="btn-ghost">
          <ArrowLeft size={16} /> Back to receipts
        </Link>
        <p className="text-[12px] text-muted">Print it, save it or send it on WhatsApp.</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : error ? (
        <p className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-danger">{(error as Error).message}</p>
      ) : receipt ? (
        <>
          <div id="print-area">
            <ReceiptCard receipt={receipt} />
          </div>
          <ReceiptActions receipt={receipt} />
        </>
      ) : null}
    </div>
  );
}
