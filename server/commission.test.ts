// Run: node --test server/
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { commissionForInvoice, nextTier, payoutFor, tierFor, verifySignature } from "../shared/commission.ts";
import { campaignLink, fitScore } from "../shared/program.ts";
import { applications, partners } from "../shared/seed.ts";

test("tiers step up at 15 and 40 active paid accounts", () => {
  assert.equal(tierFor(0).name, "Silver");
  assert.equal(tierFor(14).name, "Silver");
  assert.equal(tierFor(15).name, "Gold");
  assert.equal(tierFor(40).name, "Platinum");
  assert.equal(nextTier(33)?.name, "Platinum");
  assert.equal(nextTier(41), null);
});

test("commission stops after 24 months", () => {
  assert.equal(commissionForInvoice(149, 0.25, "2025-01-10", "2026-12-10"), 37.25);
  assert.equal(commissionForInvoice(149, 0.25, "2024-12-01", "2026-12-10"), 0);
});

test("refunds claw back commission", () => {
  assert.equal(commissionForInvoice(-149, 0.25, "2026-06-01", "2026-12-10"), -37.25);
});

test("payouts under $50 roll over", () => {
  assert.deepEqual(payoutFor(32.4, 0, "2026-06"), { pay: 0, carry: 32.4, date: "2026-07-01" });
  assert.deepEqual(payoutFor(598.8, 32.4, "2026-07"), { pay: 631.2, carry: 0, date: "2026-08-01" });
});

test("webhook signature check", async () => {
  const body = JSON.stringify({ type: "invoice.paid" });
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac("sha256", "whsec_test").update(`${t}.${body}`).digest("hex");
  assert.equal(await verifySignature(`t=${t},v1=${v1}`, body, "whsec_test"), true);
  assert.equal(await verifySignature(`t=${t},v1=${v1}`, body + " ", "whsec_test"), false);
  assert.equal(await verifySignature(`t=${t - 3600},v1=${v1}`, body, "whsec_test"), false);
});

test("campaign links are clean", () => {
  assert.equal(campaignLink(partners[0], "  Spring Webinar 2027! ").url, "https://kitebeam.example/?ref=harborpine&c=spring-webinar-2027");
});

test("fit score favours SEO agencies with clients", () => {
  const byName = Object.fromEntries(applications.map((a) => [a.agency, fitScore(a)]));
  assert.ok(byName["Lakeside Web Co."] > byName["Orbital Ads"] - 30);
  assert.ok(byName["Mosswood Media"] < byName["Pivot Pixel"]);
});
