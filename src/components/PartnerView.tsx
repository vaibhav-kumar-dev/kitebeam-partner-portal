import { useEffect, useState } from "react";
import type { AccountStatus, Dashboard, Tier } from "../../shared/types.ts";
import { api } from "../api.ts";
import { Funnel } from "./Funnel.tsx";
import { ReportStudio } from "./ReportStudio.tsx";
import { TierTrack } from "./TierTrack.tsx";

const money = (n: number, cents = true) => n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
const monthName = (ym: string) => new Date(ym + "-01T00:00:00Z").toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const prevMonth = (date: string) => { const [y, m] = date.split("-").map(Number); return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7); };
const day = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function PartnerView({ tiers, toast }: { tiers: Tier[]; toast: (m: string) => void }) {
  const [d, setD] = useState<Dashboard | null>(null);
  const [filter, setFilter] = useState<"all" | AccountStatus>("all");
  const [campaign, setCampaign] = useState("");

  useEffect(() => { api.dashboard("pt1").then(setD); }, [tiers]);
  if (!d) return <p className="loading">Loading your numbers…</p>;

  const copy = async (url: string) => {
    try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch { toast(url); }
  };
  const addLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaign.trim()) return toast("Give the campaign a name first");
    await api.addLink("pt1", campaign);
    setCampaign("");
    setD(await api.dashboard("pt1"));
    toast("Campaign link created");
  };
  const shown = d.accounts.filter((a) => filter === "all" || a.status === filter);
  const counts = { all: d.accounts.length, paid: 0, trial: 0, churned: 0 } as Record<string, number>;
  d.accounts.forEach((a) => counts[a.status]++);

  return (
    <>
      <section className="hero">
        <div className="earn">
          <p className="eyebrowless">December commission so far</p>
          <div className="big">{money(d.commissionThisMonth)}</div>
          <p className="muted">Pays on {day(d.nextPayout.date)} through Stripe Connect. Recurring on every invoice for 24 months.</p>
          <dl className="mini">
            <div><dt>Paying clients</dt><dd>{d.activePaid}</dd></div>
            <div><dt>Their monthly spend</dt><dd>{money(d.mrr, false)}</dd></div>
            <div><dt>Paid to you so far</dt><dd>{money(d.lifetimeEarned, false)}</dd></div>
          </dl>
        </div>
        <TierTrack tiers={tiers} activePaid={d.activePaid} tier={d.tier} next={d.nextTier} />
      </section>

      <section className="grid-2">
        <div className="card">
          <h2>Where your clients come from</h2>
          <Funnel funnel={d.funnel} />
        </div>
        <div className="card links">
          <h2>Your referral links</h2>
          <ul>
            {d.links.map((l) => (
              <li key={l.url}>
                <div><b>{l.campaign}</b><code>{l.url.replace("https://", "")}</code></div>
                <span className="clicks">{l.clicks.toLocaleString()} clicks</span>
                <button className="btn small" onClick={() => copy(l.url)}>Copy</button>
              </li>
            ))}
          </ul>
          <form onSubmit={addLink} className="new-link">
            <label htmlFor="camp">New link for a campaign</label>
            <div><input id="camp" value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="e.g. January client newsletter" /><button className="btn">Create link</button></div>
          </form>
        </div>
      </section>

      <section className="card">
        <div className="table-head">
          <h2>Clients you referred</h2>
          <div className="tabs" role="tablist">
            {(["all", "paid", "trial", "churned"] as const).map((k) => (
              <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)}>
                {k === "all" ? "All" : k === "paid" ? "Paying" : k === "trial" ? "On trial" : "Cancelled"} <span>{counts[k]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Client</th><th>Plan</th><th>Sites</th><th>Started</th><th>Status</th><th className="num">Monthly</th><th className="num">Your share</th></tr></thead>
            <tbody>
              {shown.slice(0, 12).map((a) => (
                <tr key={a.id}>
                  <td>{a.company}</td><td>{a.plan}</td><td>{a.sites}</td><td>{day(a.started)}</td>
                  <td><span className={`pill ${a.status}`}>{a.status === "paid" ? "Paying" : a.status === "trial" ? "Trial" : "Cancelled"}</span></td>
                  <td className="num">{money(a.mrr, false)}</td>
                  <td className="num strong">{a.status === "paid" ? money(a.mrr * d.tier.rate) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length > 12 && <p className="muted small-note">Showing 12 of {shown.length}.</p>}
      </section>

      <ReportStudio partner={d.partner} accounts={d.accounts} />

      <section className="card payouts">
        <h2>Payouts</h2>
        <ol>
          <li className="next"><span>{monthName(prevMonth(d.nextPayout.date))} earnings</span><b>{money(d.nextPayout.amount)}</b><em>Scheduled for {day(d.nextPayout.date)}</em></li>
          {d.payouts.map((p) => (
            <li key={p.id} className={p.status === "rolled over" ? "rolled" : ""}>
              <span>{monthName(p.period)} earnings</span><b>{money(p.amount)}</b><em>{p.status === "paid" ? `Paid, ${p.method}` : p.method}</em>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
