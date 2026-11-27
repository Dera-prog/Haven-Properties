import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import type { Receipt } from "../lib/types";
import { Modal, Skeleton } from "./ui";
import { ReceiptActions, ReceiptCard } from "./ReceiptView";

export function ReceiptModal({
  receiptId,
  onClose,
}: {
  receiptId: string | null;
  onClose: () => void;
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["receipt", receiptId],
    queryFn: () => api<{ receipt: Receipt }>(`/payments/${receiptId}`),
    enabled: Boolean(receiptId),
  });

  const receipt = data?.receipt;

  return (
    <Modal
      open={Boolean(receiptId)}
      onClose={onClose}
      title="Payment receipt"
      subtitle="Share it with the tenant or keep it on file."
      size="sm"
      printId="print-area"
      footer={receipt ? <ReceiptActions receipt={receipt} /> : null}
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : error ? (
        <p className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-danger">{(error as Error).message}</p>
      ) : receipt ? (
        <ReceiptCard receipt={receipt} />
      ) : null}
    </Modal>
  );
}