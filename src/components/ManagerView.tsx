import { useEffect, useState } from "react";
import type { Tier } from "../../shared/types.ts";
import { api, type Overview } from "../api.ts";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const short = (ym: string) => new Date(ym + "-01T00:00:00Z").toLocaleString("en-US", { month: "short", timeZone: "UTC" });

function Bars({ months }: { months: Overview["months"] }) {
  const max = Math.max(...months.map((m) => m.partnerNew + m.otherNew));
  return (
    <div className="bars" role="img" aria-label="New monthly revenue by source">
      {months.map((m) => (
        <div key={m.month} className="bar-col" title={`${short(m.month)}: partners ${money(m.partnerNew)}, other ${money(m.otherNew)}`}>
          <div className="stack" style={{ height: `${((m.partnerNew + m.otherNew) / max) * 100}%` }}>
            <span className="other" style={{ flex: m.otherNew }} />
            <span className="partner" style={{ flex: m.partnerNew }}><em>{money(m.partnerNew)}</em></span>
          </div>
          <small>{short(m.month)}</small>
        </div>
      ))}
    </div>
  );
}

export function ManagerView({ onTiers, toast }: { onTiers: (t: Tier[]) => void; toast: (m: string) => void }) {
  const [o, setO] = useState<Overview | null>(null);
  const [draft, setDraft] = useState<Tier[]>([]);
  useEffect(() => { api.overview().then((x) => { setO(x); setDraft(x.tiers.map((t) => ({ ...t }))); }); }, []);
  if (!o) return <p className="loading">Loading the program…</p>;

  const decide = async (id: string, decision: "approved" | "declined") => {
    await api.decide(id, decision);
    setO(await api.overview());
    toast(decision === "approved" ? "Approved. The agency gets its welcome email and partner link." : "Declined with a polite note.");
  };
  const save = async () => {
    try {
      const saved = await api.saveTiers(draft);
      onTiers(saved);
      setO(await api.overview());
      toast("Tiers saved. Commission uses them from the next invoice.");
    } catch (e) { toast((e as Error).message); }
  };
  const pending = o.applications.filter((a) => a.status === "new");

  return (
    <>
      <section className="kpis">
        <div className="card"><span>Active partner agencies</span><b>{o.partnersActive}</b></div>
        <div className="card"><span>Monthly revenue from partner clients</span><b>{money(o.partnerMrr)}</b></div>
        <div className="card accent"><span>Share of new revenue from partners, December</span><b>{o.partnerShareOfNewMrr}%</b></div>
      </section>

      <section className="grid-2">
        <div className="card">
          <h2>New monthly revenue by source</h2>
          <div className="legend"><span className="partner">Partner referrals</span><span className="other">Everything else</span></div>
          <Bars months={o.months} />
        </div>
        <div className="card">
          <h2>Leaderboard</h2>
          <table className="leader">
            <thead><tr><th>Agency</th><th>Tier</th><th className="num">Paying clients</th><th className="num">Monthly</th></tr></thead>
            <tbody>{o.leaderboard.map((l) => (
              <tr key={l.agency}><td><i className="dot" style={{ background: l.color }} />{l.agency}</td><td><span className={`badge ${l.tier.toLowerCase()}`}>{l.tier}</span></td><td className="num">{l.activePaid}</td><td className="num strong">{money(l.mrr)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Applications <span className="count">{pending.length} waiting</span></h2>
        <div className="apps">
          {o.applications.map((a) => (
            <article key={a.id} className={`app ${a.status}`}>
              <div className="fit" style={{ ["--p" as string]: a.fit }} aria-label={`Fit score ${a.fit}`}><span>{a.fit}</span></div>
              <div className="app-body">
                <b>{a.agency}</b>
                <span className="muted">{a.website}, {a.country}</span>
                <p>{a.clients} clients, mostly {a.niche === a.niche.toUpperCase() ? a.niche : a.niche.toLowerCase()}. {a.note}</p>
              </div>
              {a.status === "new"
                ? <div className="app-actions"><button className="btn" onClick={() => decide(a.id, "approved")}>Approve</button><button className="btn ghost" onClick={() => decide(a.id, "declined")}>Decline</button></div>
                : <span className={`pill ${a.status === "approved" ? "paid" : "churned"}`}>{a.status === "approved" ? "Approved" : "Declined"}</span>}
            </article>
          ))}
        </div>
        <p className="muted small-note">Fit score: client base up to 60 points, 30 for niches that already sell SEO, 10 if they ask about audits or white-label reports.</p>
      </section>

      <section className="card">
        <h2>Commission tiers</h2>
        <div className="tier-edit">
          {draft.map((t, i) => (
            <div key={t.name} className={`tier-box ${t.name.toLowerCase()}`}>
              <span className={`badge ${t.name.toLowerCase()}`}>{t.name}</span>
              <label>Share of each invoice
                <span className="suffix"><input type="number" min={1} max={50} value={Math.round(t.rate * 100)} onChange={(e) => setDraft(draft.map((x, j) => (j === i ? { ...x, rate: Number(e.target.value) / 100 } : x)))} />%</span>
              </label>
              <label>From paying clients
                <input type="number" min={0} value={t.minPaid} disabled={i === 0} onChange={(e) => setDraft(draft.map((x, j) => (j === i ? { ...x, minPaid: Number(e.target.value) } : x)))} />
              </label>
            </div>
          ))}
        </div>
        <button className="btn" onClick={save}>Save tiers</button>
      </section>
    </>
  );
}
