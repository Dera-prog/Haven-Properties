import { db } from "../db/index.js";
import { charges } from "../db/schema.js";
import { addMonthsISO, frequencyMonths, monthLabel } from "./money.js";

export function virtualAccount(): string {
  const digits = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join("");
  return digits.startsWith("0") ? "1" + digits.slice(1) : digits;
}

type LeaseTerms = {
  leaseId: string;
  startDate: string;
  endDate: string;
  rentKobo: number;
  frequency: string;
  installments: number;
};

export async function createChargeSchedule(terms: LeaseTerms, exec: Pick<typeof db, "insert"> = db) {
  const cycles = frequencyMonths(terms.frequency);
  const count = Math.max(1, terms.installments);
  const step = Math.max(1, Math.round(cycles / count));
  const base = Math.floor(terms.rentKobo / count);
  const remainder = terms.rentKobo - base * count;
  const values: { leaseId: string; dueDate: string; amountKobo: number; label: string }[] = [];

  const appendCycle = (cursor: string) => {
    for (let i = 0; i < count; i += 1) {
      const dueDate = addMonthsISO(cursor, i * step);
      if (dueDate >= terms.endDate) break;
      values.push({
        leaseId: terms.leaseId,
        dueDate,
        amountKobo: base + (i < remainder ? 1 : 0),
        label: `${monthLabel(dueDate)} rent`,
      });
    }
  };

  let cursor = terms.startDate;
  let guard = 0;
  while (cursor < terms.endDate && guard < 36) {
    appendCycle(cursor);
    cursor = addMonthsISO(cursor, cycles);
    guard += 1;
  }

  if (values.length === 0) {
    values.push({
      leaseId: terms.leaseId,
      dueDate: terms.startDate,
      amountKobo: terms.rentKobo,
      label: `${monthLabel(terms.startDate)} rent`,
    });
  }

  return exec.insert(charges).values(values).returning();
}
