// Kitebeam partner API. Plain node:http, run with: node server/index.ts
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { commissionForInvoice, tierFor, verifySignature } from "../shared/commission.ts";
import { campaignLink, dashboard, fitScore, overview } from "../shared/program.ts";
import { TODAY } from "../shared/seed.ts";
import type { Tier } from "../shared/types.ts";
import { decide, load, open, recordClick, recordInvoice, saveLink, saveTiers } from "./db.ts";

const db = open();
const PORT = Number(process.env.PORT ?? 8787);
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? "whsec_demo";
const today = () => process.env.DEMO_TODAY ?? TODAY;

function send(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": process.env.APP_ORIGIN ?? "*", ...headers });
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<string> {
  let data = "";
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 1e6) throw new Error("Body too large");
  }
  return data;
}

type Handler = (req: IncomingMessage, res: ServerResponse, params: Record<string, string>, url: URL) => Promise<void> | void;
const routes: [string, RegExp, Handler][] = [];
const route = (method: string, path: string, h: Handler) => {
  const re = new RegExp("^" + path.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$");
  routes.push([method, re, h]);
};

route("GET", "/api/partners/:id/dashboard", (_q, res, p) => send(res, 200, dashboard(load(db), p.id, today())));

route("POST", "/api/partners/:id/links", async (req, res, p) => {
  const { campaign } = JSON.parse(await readBody(req) || "{}");
  const partner = load(db).partners.find((x) => x.id === p.id);
  if (!partner || typeof campaign !== "string" || !campaign.trim()) return send(res, 400, { error: "Give the campaign a name" });
  const link = campaignLink(partner, campaign);
  saveLink(db, link);
  send(res, 201, link);
});

// Referral redirect: counts the click, sets a 90-day cookie, sends the visitor to the site.
route("GET", "/r/:code", (_q, res, p, url) => {
  const partner = load(db).partners.find((x) => x.code === p.code);
  if (!partner) return send(res, 404, { error: "Unknown referral code" });
  const campaign = url.searchParams.get("c") ?? "";
  recordClick(db, partner.code, campaign);
  res.writeHead(302, {
    Location: `https://kitebeam.example/?ref=${partner.code}${campaign ? `&c=${encodeURIComponent(campaign)}` : ""}`,
    "Set-Cookie": `kb_ref=${partner.code}; Max-Age=${90 * 86400}; Path=/; SameSite=Lax; Secure`,
  });
  res.end();
});

// Stripe webhook: invoice.paid earns commission, charge.refunded claws it back. Duplicates are ignored.
route("POST", "/api/stripe/webhook", async (req, res) => {
  const raw = await readBody(req);
  if (!(await verifySignature(String(req.headers["stripe-signature"] ?? ""), raw, WEBHOOK_SECRET))) {
    return send(res, 400, { error: "Bad signature" });
  }
  const event = JSON.parse(raw);
  const obj = event.data?.object ?? {};
  const data = load(db);
  const account = data.accounts.find((a) => a.id === obj.metadata?.account_id);
  if (!account) return send(res, 200, { ignored: "No partner on this customer" });
  const paid = data.accounts.filter((a) => a.partnerId === account.partnerId && a.status === "paid").length;
  const tier = tierFor(paid, data.tiers);
  const amount = event.type === "charge.refunded" ? -(obj.amount_refunded ?? 0) / 100 : (obj.amount_paid ?? 0) / 100;
  const commission = commissionForInvoice(amount, tier.rate, account.started, today());
  const fresh = recordInvoice(db, account.id, obj.id, amount, commission);
  send(res, 200, { recorded: fresh, commission, tier: tier.name });
});

route("GET", "/api/admin/overview", (_q, res) => {
  const o = overview(load(db), today());
  send(res, 200, { ...o, applications: o.applications.map((a) => ({ ...a, fit: fitScore(a) })) });
});

route("POST", "/api/admin/applications/:id/decision", async (req, res, p) => {
  const { decision } = JSON.parse(await readBody(req) || "{}");
  if (!["approved", "declined"].includes(decision)) return send(res, 400, { error: "decision must be approved or declined" });
  const app = decide(db, p.id, decision);
  app ? send(res, 200, app) : send(res, 404, { error: "No such application" });
});

route("PUT", "/api/admin/tiers", async (req, res) => {
  const list = JSON.parse(await readBody(req) || "[]") as Tier[];
  const ok = Array.isArray(list) && list.every((t) => t.rate > 0 && t.rate <= 0.5 && t.minPaid >= 0);
  if (!ok) return send(res, 400, { error: "Rates must be between 1% and 50%" });
  saveTiers(db, list);
  send(res, 200, load(db).tiers);
});

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (req.method === "OPTIONS") return send(res, 204, null, { "Access-Control-Allow-Methods": "GET,POST,PUT", "Access-Control-Allow-Headers": "Content-Type" });
  for (const [method, re, h] of routes) {
    const m = url.pathname.match(re);
    if (m && method === req.method) {
      try { return await h(req, res, m.groups ?? {}, url); }
      catch (e) { return send(res, 500, { error: (e as Error).message }); }
    }
  }
  send(res, 404, { error: "Not found" });
}).listen(PORT, () => console.log(`Partner API on http://localhost:${PORT}`));
