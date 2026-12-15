// Commission rules. Pure functions, tested in server/commission.test.ts.
import type { Account, Tier } from "./types.ts";

export const DEFAULT_TIERS: Tier[] = [
  { name: "Silver", rate: 0.2, minPaid: 0 },
  { name: "Gold", rate: 0.25, minPaid: 15 },
  { name: "Platinum", rate: 0.3, minPaid: 40 },
];

/** Commission is paid on each invoice for the first 24 months of an account. */
export const COMMISSION_MONTHS = 24;
/** Payouts under this amount roll over to the next month. */
export const MIN_PAYOUT = 50;

export function tierFor(activePaid: number, tiers: Tier[] = DEFAULT_TIERS): Tier {
  const sorted = [...tiers].sort((a, b) => a.minPaid - b.minPaid);
  return sorted.filter((t) => activePaid >= t.minPaid).at(-1) ?? sorted[0];
}

export function nextTier(activePaid: number, tiers: Tier[] = DEFAULT_TIERS): Tier | null {
  const sorted = [...tiers].sort((a, b) => a.minPaid - b.minPaid);
  return sorted.find((t) => t.minPaid > activePaid) ?? null;
}

export function monthsBetween(start: string, on: string): number {
  const a = new Date(start + "T00:00:00Z");
  const b = new Date(on + "T00:00:00Z");
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
}

/** Commission on one paid invoice. Refunds come in as negative amounts and claw back. */
export function commissionForInvoice(amount: number, rate: number, accountStart: string, invoiceDate: string): number {
  if (monthsBetween(accountStart, invoiceDate) >= COMMISSION_MONTHS) return 0;
  return Math.round(amount * rate * 100) / 100;
}

export function activePaid(accounts: Account[]): Account[] {
  return accounts.filter((a) => a.status === "paid");
}

export function monthlyCommission(accounts: Account[], rate: number, on: string): number {
  const total = activePaid(accounts).reduce((sum, a) => sum + commissionForInvoice(a.mrr, rate, a.started, on), 0);
  return Math.round(total * 100) / 100;
}

/** Decide what happens to a month's earnings: paid on the 1st of the next month, or rolled over. */
export function payoutFor(amount: number, carried: number, period: string): { pay: number; carry: number; date: string } {
  const total = Math.round((amount + carried) * 100) / 100;
  const [y, m] = period.split("-").map(Number);
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  return total >= MIN_PAYOUT ? { pay: total, carry: 0, date: next } : { pay: 0, carry: total, date: next };
}

/** Stripe-style webhook signature: header "t=<unix>,v1=<hex hmac of `${t}.${body}`>". */
export async function verifySignature(header: string, body: string, secret: string, toleranceSec = 300, now = Date.now()): Promise<boolean> {
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || !parts.v1 || Math.abs(now / 1000 - t) > toleranceSec) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${body}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.length === parts.v1.length && hex === parts.v1;
}
