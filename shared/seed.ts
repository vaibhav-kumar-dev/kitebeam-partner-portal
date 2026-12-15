// Made-up demo data. Every agency, company, person and domain here is invented.
import type { Account, Application, FunnelMonth, Link, Partner, Payout, Plan, Tier } from "./types.ts";
import { DEFAULT_TIERS } from "./commission.ts";

export const TODAY = "2026-12-15";
export const PRICES: Record<Plan, number> = { Starter: 49, Growth: 149, Agency: 399 };

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const partners: Partner[] = [
  { id: "pt1", agency: "Harbor & Pine Studio", contact: "Maya Ortiz", brandColor: "#0f6e6e", code: "harborpine", joined: "2025-03-04" },
  { id: "pt2", agency: "Bluefin Growth", contact: "Owen Clarke", brandColor: "#2155a6", code: "bluefin", joined: "2024-11-18" },
  { id: "pt3", agency: "Northline Local", contact: "Priya Nair", brandColor: "#b4532a", code: "northline", joined: "2025-06-09" },
  { id: "pt4", agency: "Tidewater SEO", contact: "Jonah Reyes", brandColor: "#0b7a4a", code: "tidewater", joined: "2025-08-21" },
  { id: "pt5", agency: "Ridge Pixel Co.", contact: "Ava Brennan", brandColor: "#6d3fb0", code: "ridgepixel", joined: "2026-02-02" },
  { id: "pt6", agency: "Copperleaf Digital", contact: "Leo Matsuda", brandColor: "#9a6a00", code: "copperleaf", joined: "2026-07-14" },
];

const FIRST = ["Juniper", "Alder", "Brightwater", "Cedar", "Driftwood", "Elm Street", "Foxglove", "Granite", "Hollow Oak", "Ironbridge",
  "Larkspur", "Meadowlark", "Northgate", "Oakmont", "Pebble", "Quarry", "Redwood", "Saltbox", "Thistle", "Upland", "Willow", "Yarrow",
  "Bramble", "Cobalt", "Dune", "Ember", "Fennel", "Harbor", "Indigo", "Kestrel", "Linden", "Marigold", "Nettle", "Orchard", "Pinecone"];
const LAST = ["Dental Group", "Roofing", "Family Law", "Plumbing Co.", "Physio", "Bakery", "Home Care", "Vet Clinic", "Auto Body",
  "Landscaping", "Realty", "Yoga Studio", "Chiropractic", "Electric", "Coffee Roasters", "Builders", "Spa", "Optometry", "Tutoring", "Pest Control"];

function makeAccounts(partner: Partner, counts: { paid: number; trial: number; churned: number }, seed: number): Account[] {
  const r = rng(seed);
  const out: Account[] = [];
  const joined = new Date(partner.joined + "T00:00:00Z");
  const span = (Date.parse(TODAY) - joined.getTime()) / 864e5;
  const plans: Plan[] = ["Starter", "Growth", "Growth", "Agency", "Starter", "Growth"];
  let n = 0;
  for (const [status, count] of Object.entries(counts) as [Account["status"], number][]) {
    for (let i = 0; i < count; i++) {
      n++;
      const plan = plans[Math.floor(r() * plans.length)];
      const days = status === "trial" ? Math.floor(r() * 13) + 1 : Math.floor(r() * (span - 20)) + 20;
      const started = new Date(Date.parse(TODAY) - days * 864e5).toISOString().slice(0, 10);
      const company = `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`;
      out.push({
        id: `${partner.id}-a${n}`,
        partnerId: partner.id,
        company,
        plan,
        mrr: PRICES[plan],
        status,
        started,
        sites: plan === "Agency" ? 5 + Math.floor(r() * 20) : plan === "Growth" ? 1 + Math.floor(r() * 4) : 1,
        health: 48 + Math.floor(r() * 47),
      });
    }
  }
  return out.sort((a, b) => b.started.localeCompare(a.started));
}

export function seedAccounts(): Account[] {
  return [
    ...makeAccounts(partners[0], { paid: 33, trial: 6, churned: 8 }, 11),
    ...makeAccounts(partners[1], { paid: 46, trial: 9, churned: 12 }, 22),
    ...makeAccounts(partners[2], { paid: 21, trial: 4, churned: 5 }, 33),
    ...makeAccounts(partners[3], { paid: 17, trial: 3, churned: 2 }, 44),
    ...makeAccounts(partners[4], { paid: 9, trial: 5, churned: 1 }, 55),
    ...makeAccounts(partners[5], { paid: 4, trial: 2, churned: 0 }, 66),
  ];
}

export const funnelMonths: FunnelMonth[] = [
  { month: "2026-07", clicks: 210, trials: 22, paid: 4 },
  { month: "2026-08", clicks: 260, trials: 28, paid: 6 },
  { month: "2026-09", clicks: 305, trials: 31, paid: 6 },
  { month: "2026-10", clicks: 342, trials: 36, paid: 8 },
  { month: "2026-11", clicks: 388, trials: 41, paid: 9 },
  { month: "2026-12", clicks: 435, trials: 54, paid: 8 },
];

export const links: Link[] = [
  { campaign: "Main link", url: "https://kitebeam.example/?ref=harborpine", clicks: 1102 },
  { campaign: "December webinar", url: "https://kitebeam.example/?ref=harborpine&c=webinar-dec", clicks: 418 },
  { campaign: "Client newsletter", url: "https://kitebeam.example/?ref=harborpine&c=newsletter", clicks: 420 },
];

export const payouts: Payout[] = [
  { id: "po6", partnerId: "pt1", period: "2026-11", amount: 1142.25, status: "paid", method: "Stripe Connect" },
  { id: "po5", partnerId: "pt1", period: "2026-10", amount: 986.5, status: "paid", method: "Stripe Connect" },
  { id: "po4", partnerId: "pt1", period: "2026-09", amount: 842.75, status: "paid", method: "Stripe Connect" },
  { id: "po3", partnerId: "pt1", period: "2026-08", amount: 701.4, status: "paid", method: "Stripe Connect" },
  { id: "po2", partnerId: "pt1", period: "2026-07", amount: 598.8, status: "paid", method: "Stripe Connect" },
  { id: "po1", partnerId: "pt1", period: "2026-06", amount: 32.4, status: "rolled over", method: "Under $50, added to July" },
];

export const applications: Application[] = [
  { id: "ap1", agency: "Lakeside Web Co.", website: "lakesideweb.example", country: "United States", clients: 34, niche: "Home services", note: "Runs monthly SEO for 34 local trades. Wants white-label audits.", status: "new" },
  { id: "ap2", agency: "Pivot Pixel", website: "pivotpixel.example", country: "Australia", clients: 58, niche: "Ecommerce", note: "Shopify agency, asks about product data feeds.", status: "new" },
  { id: "ap3", agency: "Saffron & Slate", website: "saffronslate.example", country: "United Kingdom", clients: 12, niche: "Hospitality", note: "Small team, strong content work.", status: "new" },
  { id: "ap4", agency: "Mosswood Media", website: "mosswood.example", country: "Canada", clients: 7, niche: "Dentists", note: "New agency, 7 dental clients.", status: "new" },
  { id: "ap5", agency: "Orbital Ads", website: "orbitalads.example", country: "United States", clients: 120, niche: "PPC", note: "Mostly paid ads, little SEO work.", status: "new" },
];

export const programMonths = [
  { month: "2026-07", partnerNew: 2140, otherNew: 3420 },
  { month: "2026-08", partnerNew: 2610, otherNew: 3380 },
  { month: "2026-09", partnerNew: 2980, otherNew: 3510 },
  { month: "2026-10", partnerNew: 3560, otherNew: 3470 },
  { month: "2026-11", partnerNew: 4120, otherNew: 3390 },
  { month: "2026-12", partnerNew: 4480, otherNew: 3260 },
];

export const tiers: Tier[] = DEFAULT_TIERS.map((t) => ({ ...t }));
