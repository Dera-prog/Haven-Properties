import { clsx } from "clsx";
import { naira } from "../lib/format";
import type { HistoryData } from "../lib/types";

export function MonthlyRentChart({
  monthly,
  heightClass = "h-40",
  variant = "rent",
}: {
  monthly: HistoryData["monthly"];
  heightClass?: string;
  variant?: "rent" | "commission";
}) {
  const isCommission = variant === "commission";
  const max = Math.max(...monthly.map((entry) => Math.max(entry.collectedKobo, entry.chargedKobo)), 1);
  const lastIndex = monthly.length - 1;

  return (
    <div>
      <div className="flex items-center gap-3 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-brand" /> {isCommission ? "Commission" : "Collected"}
        </span>
        {isCommission ? null : (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#DCE4DA]" /> Due
          </span>
        )}
      </div>
      <div className={clsx("mt-4 flex items-end gap-1.5 sm:gap-2", heightClass)}>
        {monthly.map((entry, index) => {
          const isCurrent = index === lastIndex;
          const collectedH = entry.collectedKobo ? Math.max((entry.collectedKobo / max) * 100, 3) : 0;
          const dueH = entry.chargedKobo ? Math.max((entry.chargedKobo / max) * 100, 3) : 0;
          return (
            <div key={entry.month} className="group flex h-full flex-1 flex-col justify-end">
              <div
                className="relative flex-1"
                title={
                  isCommission
                    ? `${entry.label}: ${naira(entry.collectedKobo)} commission · ${entry.paymentCount} deal${entry.paymentCount === 1 ? "" : "s"}`
                    : `${entry.label}: ${naira(entry.collectedKobo)} collected · ${naira(entry.chargedKobo)} due`
                }
              >
                {isCommission ? null : (
                  <div
                    className="absolute inset-x-0 bottom-0 rounded-t-md bg-[#DCE4DA]"
                    style={{ height: `${dueH}%` }}
                  />
                )}
                <div
                  className={clsx(
                    "absolute inset-x-0 bottom-0 rounded-t-md transition-colors",
                    isCurrent ? "bg-brand" : "bg-[#3E7BC4] group-hover:bg-brand",
                  )}
                  style={{ height: `${collectedH}%` }}
                />
              </div>
              <p
                className={clsx(
                  "mt-2 truncate text-center text-[10px] font-semibold uppercase tracking-[0.04em]",
                  isCurrent ? "text-brand" : "text-faint",
                )}
              >
                {entry.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
