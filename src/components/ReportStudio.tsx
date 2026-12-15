// White-label report: the partner's client sees the agency's name and colour, not Kitebeam's.
import { useMemo, useState } from "react";
import type { Account, Partner } from "../../shared/types.ts";

function checks(a: Account) {
  // Deterministic sample findings from the account's health score.
  const h = a.health;
  return [
    { label: "Pages with missing meta descriptions", value: Math.max(0, Math.round((100 - h) / 6)), good: h > 85 },
    { label: "Broken internal links", value: Math.max(0, Math.round((100 - h) / 11)), good: h > 90 },
    { label: "Product pages missing schema", value: Math.max(0, Math.round((100 - h) / 9)), good: h > 88 },
    { label: "Pages slower than 2.5 s on mobile", value: Math.max(0, Math.round((100 - h) / 8)), good: h > 86 },
  ];
}

export function ReportStudio({ partner, accounts }: { partner: Partner; accounts: Account[] }) {
  const paid = accounts.filter((a) => a.status === "paid");
  const [id, setId] = useState(paid[0]?.id);
  const [color, setColor] = useState(partner.brandColor);
  const [poweredBy, setPoweredBy] = useState(false);
  const a = paid.find((x) => x.id === id) ?? paid[0];
  const list = useMemo(() => (a ? checks(a) : []), [a]);
  if (!a) return null;
  return (
    <section className="card studio" aria-labelledby="studio-h">
      <div className="studio-controls">
        <h2 id="studio-h">White-label report</h2>
        <p className="muted">Send your clients an audit under your own name.</p>
        <label>Client
          <select value={a.id} onChange={(e) => setId(e.target.value)}>
            {paid.map((x) => <option key={x.id} value={x.id}>{x.company}</option>)}
          </select>
        </label>
        <label>Brand colour
          <span className="color-row">
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Brand colour" />
            <code>{color}</code>
          </span>
        </label>
        <label className="check-row">
          <input type="checkbox" checked={poweredBy} onChange={(e) => setPoweredBy(e.target.checked)} />
          Show "Powered by Kitebeam"
        </label>
        <button className="btn ghost" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <article className="report-sheet" style={{ ["--brand" as string]: color }}>
        <header>
          <div className="mono-logo" aria-hidden="true">{partner.agency.split(" ").filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join("").slice(0, 2)}</div>
          <div><b>{partner.agency}</b><span>Monthly site audit for {a.company}</span></div>
        </header>
        <div className="score-row">
          <div className="score" style={{ ["--p" as string]: a.health }}><span>{a.health}</span></div>
          <div>
            <b>Site health {a.health}/100</b>
            <p>{a.sites} site{a.sites > 1 ? "s" : ""} checked on the {a.plan} plan. Fixes below are ordered by impact.</p>
          </div>
        </div>
        <ul>
          {list.map((c) => (
            <li key={c.label}><span>{c.label}</span><b className={c.value === 0 ? "ok" : ""}>{c.value === 0 ? "None" : c.value}</b></li>
          ))}
        </ul>
        <footer>
          <span>Prepared by {partner.contact}, {partner.agency}</span>
          {poweredBy && <span>Powered by Kitebeam</span>}
        </footer>
      </article>
    </section>
  );
}
