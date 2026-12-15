// Shared between the Node API and the React app.

export type Plan = "Starter" | "Growth" | "Agency";
export type AccountStatus = "trial" | "paid" | "churned";

export interface Tier {
  name: "Silver" | "Gold" | "Platinum";
  rate: number;      // share of each paid invoice, 0.25 = 25%
  minPaid: number;   // active paid accounts needed to reach the tier
}

export interface Partner {
  id: string;
  agency: string;
  contact: string;
  brandColor: string;
  code: string;      // referral code used in links
  joined: string;    // YYYY-MM-DD
}

export interface Account {
  id: string;
  partnerId: string;
  company: string;
  plan: Plan;
  mrr: number;       // monthly price in USD
  status: AccountStatus;
  started: string;   // YYYY-MM-DD
  sites: number;
  health: number;    // latest site-audit score, used by white-label reports
}

export interface Payout {
  id: string;
  partnerId: string;
  period: string;    // YYYY-MM the commission was earned
  amount: number;
  status: "paid" | "scheduled" | "rolled over";
  method: string;
}

export interface Application {
  id: string;
  agency: string;
  website: string;
  country: string;
  clients: number;
  niche: string;
  note: string;
  status: "new" | "approved" | "declined";
}

export interface FunnelMonth {
  month: string;     // YYYY-MM
  clicks: number;
  trials: number;
  paid: number;
}

export interface Link {
  campaign: string;
  url: string;
  clicks: number;
}

export interface Dashboard {
  partner: Partner;
  tier: Tier;
  nextTier: Tier | null;
  activePaid: number;
  mrr: number;
  commissionThisMonth: number;
  lifetimeEarned: number;
  funnel: { clicks: number; trials: number; paid: number; months: FunnelMonth[] };
  accounts: Account[];
  payouts: Payout[];
  links: Link[];
  nextPayout: { date: string; amount: number; note: string };
}

export interface ProgramOverview {
  partnersActive: number;
  partnerMrr: number;
  partnerShareOfNewMrr: number;
  months: { month: string; partnerNew: number; otherNew: number }[];
  leaderboard: { agency: string; tier: Tier["name"]; activePaid: number; mrr: number; color: string }[];
  applications: Application[];
  tiers: Tier[];
}
