// Builds the screens' data. Used by the Node API and by the in-browser demo.
import type { Account, Application, Dashboard, Link, Partner, Payout, ProgramOverview, Tier } from "./types.ts";
import { activePaid, monthlyCommission, nextTier, payoutFor, tierFor } from "./commission.ts";
import { funnelMonths, programMonths } from "./seed.ts";

export interface Db {
  partners: Partner[];
  accounts: Account[];
  payouts: Payout[];
  applications: Application[];
  links: Link[];
  tiers: Tier[];
}

const round = (n: number) => Math.round(n * 100) / 100;

export function dashboard(db: Db, partnerId: string, today: string): Dashboard {
  const partner = db.partners.find((p) => p.id === partnerId);
  if (!partner) throw new Error("Unknown partner");
  const accounts = db.accounts.filter((a) => a.partnerId === partnerId);
  const paid = activePaid(accounts);
  const tier = tierFor(paid.length, db.tiers);
  const commission = monthlyCommission(accounts, tier.rate, today);
  const payouts = db.payouts.filter((p) => p.partnerId === partnerId);
  const lifetime = round(payouts.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0));
  const next = payoutFor(commission, 0, today.slice(0, 7));
  return {
    partner,
    tier,
    nextTier: nextTier(paid.length, db.tiers),
    activePaid: paid.length,
    mrr: paid.reduce((s, a) => s + a.mrr, 0),
    commissionThisMonth: commission,
    lifetimeEarned: lifetime,
    funnel: {
      clicks: funnelMonths.reduce((s, m) => s + m.clicks, 0),
      trials: funnelMonths.reduce((s, m) => s + m.trials, 0),
      paid: funnelMonths.reduce((s, m) => s + m.paid, 0),
      months: funnelMonths,
    },
    accounts,
    payouts,
    links: db.links,
    nextPayout: { date: next.date, amount: next.pay, note: next.pay ? "Paid through Stripe Connect" : "Under $50, rolls over" },
  };
}

export function overview(db: Db, today: string): ProgramOverview {
  const board = db.partners.map((p) => {
    const paid = activePaid(db.accounts.filter((a) => a.partnerId === p.id));
    return { agency: p.agency, tier: tierFor(paid.length, db.tiers).name, activePaid: paid.length, mrr: paid.reduce((s, a) => s + a.mrr, 0), color: p.brandColor };
  }).sort((a, b) => b.mrr - a.mrr);
  const last = programMonths.at(-1)!;
  void today;
  return {
    partnersActive: board.filter((b) => b.activePaid > 0).length,
    partnerMrr: board.reduce((s, b) => s + b.mrr, 0),
    partnerShareOfNewMrr: Math.round((last.partnerNew / (last.partnerNew + last.otherNew)) * 100),
    months: programMonths,
    leaderboard: board,
    applications: db.applications,
    tiers: db.tiers,
  };
}

/** Simple fit score for a partner application, 0 to 100. */
export function fitScore(a: Application): number {
  const seoNiches = ["Home services", "Ecommerce", "Hospitality", "Dentists", "Legal"];
  let s = Math.min(a.clients, 60) * 1.0;           // up to 60 points for client base
  if (seoNiches.includes(a.niche)) s += 30;         // they already sell SEO work
  if (/white-label|audit/i.test(a.note)) s += 10;
  return Math.min(100, Math.round(s));
}

export function campaignLink(partner: Partner, campaign: string): Link {
  const slug = campaign.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40);
  return { campaign, url: `https://kitebeam.example/?ref=${partner.code}${slug ? `&c=${slug}` : ""}`, clicks: 0 };
}
