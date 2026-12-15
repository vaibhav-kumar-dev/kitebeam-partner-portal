// SQLite storage using Node's built-in node:sqlite. No packages needed.
import { DatabaseSync } from "node:sqlite";
import type { Db } from "../shared/program.ts";
import type { Application, Link, Tier } from "../shared/types.ts";
import { applications, links, partners, payouts, seedAccounts, tiers } from "../shared/seed.ts";

export function open(path = process.env.DB_PATH ?? ":memory:") {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS partners (id TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, partner_id TEXT NOT NULL, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS payouts (id TEXT PRIMARY KEY, partner_id TEXT NOT NULL, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS applications (id TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS links (url TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS tiers (name TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS clicks (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, campaign TEXT, at TEXT);
    CREATE TABLE IF NOT EXISTS ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, account_id TEXT, invoice TEXT UNIQUE, amount REAL, commission REAL, at TEXT);
  `);
  const empty = (db.prepare("SELECT COUNT(*) AS n FROM partners").get() as { n: number }).n === 0;
  if (empty) seed(db);
  return db;
}

function seed(db: DatabaseSync) {
  const put = (table: string, cols: string, rows: unknown[][]) => {
    const stmt = db.prepare(`INSERT INTO ${table} (${cols}) VALUES (${cols.split(",").map(() => "?").join(",")})`);
    for (const r of rows) stmt.run(...(r as (string | number)[]));
  };
  put("partners", "id,data", partners.map((p) => [p.id, JSON.stringify(p)]));
  put("accounts", "id,partner_id,data", seedAccounts().map((a) => [a.id, a.partnerId, JSON.stringify(a)]));
  put("payouts", "id,partner_id,data", payouts.map((p) => [p.id, p.partnerId, JSON.stringify(p)]));
  put("applications", "id,data", applications.map((a) => [a.id, JSON.stringify(a)]));
  put("links", "url,data", links.map((l) => [l.url, JSON.stringify(l)]));
  put("tiers", "name,data", tiers.map((t) => [t.name, JSON.stringify(t)]));
}

const rows = <T>(db: DatabaseSync, sql: string, ...args: (string | number)[]) =>
  (db.prepare(sql).all(...args) as { data: string }[]).map((r) => JSON.parse(r.data) as T);

export function load(db: DatabaseSync): Db {
  return {
    partners: rows(db, "SELECT data FROM partners"),
    accounts: rows(db, "SELECT data FROM accounts"),
    payouts: rows(db, "SELECT data FROM payouts"),
    applications: rows(db, "SELECT data FROM applications"),
    links: rows(db, "SELECT data FROM links"),
    tiers: rows(db, "SELECT data FROM tiers"),
  };
}

export function saveLink(db: DatabaseSync, link: Link) {
  db.prepare("INSERT OR IGNORE INTO links (url, data) VALUES (?, ?)").run(link.url, JSON.stringify(link));
}

export function decide(db: DatabaseSync, id: string, status: Application["status"]) {
  const app = rows<Application>(db, "SELECT data FROM applications WHERE id = ?", id)[0];
  if (!app) return null;
  app.status = status;
  db.prepare("UPDATE applications SET data = ? WHERE id = ?").run(JSON.stringify(app), id);
  return app;
}

export function saveTiers(db: DatabaseSync, list: Tier[]) {
  for (const t of list) db.prepare("INSERT OR REPLACE INTO tiers (name, data) VALUES (?, ?)").run(t.name, JSON.stringify(t));
}

export function recordClick(db: DatabaseSync, code: string, campaign: string) {
  db.prepare("INSERT INTO clicks (code, campaign, at) VALUES (?, ?, ?)").run(code, campaign, new Date().toISOString());
}

/** Stores one invoice once (webhooks can arrive twice). Returns false for a duplicate. */
export function recordInvoice(db: DatabaseSync, accountId: string, invoice: string, amount: number, commission: number) {
  const r = db.prepare("INSERT OR IGNORE INTO ledger (account_id, invoice, amount, commission, at) VALUES (?, ?, ?, ?, ?)")
    .run(accountId, invoice, amount, commission, new Date().toISOString());
  return r.changes > 0;
}
