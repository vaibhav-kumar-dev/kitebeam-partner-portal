// Talks to the Node API when VITE_API_URL is set; otherwise runs the same
// logic in the browser on made-up data (this is what the GitHub Pages demo uses).
import type { Application, Dashboard, Link, ProgramOverview, Tier } from "../shared/types.ts";
import { campaignLink, dashboard, fitScore, overview, type Db } from "../shared/program.ts";
import { applications, links, partners, payouts, seedAccounts, tiers, TODAY } from "../shared/seed.ts";

const API = import.meta.env.VITE_API_URL as string | undefined;
export const DEMO = !API;

export type AppWithFit = Application & { fit: number };
export type Overview = Omit<ProgramOverview, "applications"> & { applications: AppWithFit[] };

const memory: Db = {
  partners,
  accounts: seedAccounts(),
  payouts,
  applications: applications.map((a) => ({ ...a })),
  links: links.map((l) => ({ ...l })),
  tiers: tiers.map((t) => ({ ...t })),
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(API + path, { headers: { "Content-Type": "application/json" }, ...init });
  const body = await r.json();
  if (!r.ok) throw new Error(body.error ?? r.statusText);
  return body as T;
}

export const api = {
  dashboard: (id: string): Promise<Dashboard> =>
    DEMO ? Promise.resolve(dashboard(memory, id, TODAY)) : call(`/api/partners/${id}/dashboard`),

  addLink: (id: string, campaign: string): Promise<Link> => {
    if (!DEMO) return call(`/api/partners/${id}/links`, { method: "POST", body: JSON.stringify({ campaign }) });
    const p = memory.partners.find((x) => x.id === id)!;
    const link = campaignLink(p, campaign);
    if (!memory.links.some((l) => l.url === link.url)) memory.links.push(link);
    return Promise.resolve(link);
  },

  overview: (): Promise<Overview> => {
    if (!DEMO) return call("/api/admin/overview");
    const o = overview(memory, TODAY);
    return Promise.resolve({ ...o, applications: o.applications.map((a) => ({ ...a, fit: fitScore(a) })) });
  },

  decide: (id: string, decision: "approved" | "declined"): Promise<Application> => {
    if (!DEMO) return call(`/api/admin/applications/${id}/decision`, { method: "POST", body: JSON.stringify({ decision }) });
    const a = memory.applications.find((x) => x.id === id)!;
    a.status = decision;
    return Promise.resolve(a);
  },

  saveTiers: (list: Tier[]): Promise<Tier[]> => {
    if (!DEMO) return call("/api/admin/tiers", { method: "PUT", body: JSON.stringify(list) });
    if (!list.every((t) => t.rate > 0 && t.rate <= 0.5)) return Promise.reject(new Error("Rates must be between 1% and 50%"));
    memory.tiers = list.map((t) => ({ ...t }));
    return Promise.resolve(memory.tiers);
  },
};
