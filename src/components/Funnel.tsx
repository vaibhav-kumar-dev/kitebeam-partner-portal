// The referral funnel drawn as a kite tail: a ribbon that narrows from clicks to paid.
import type { Dashboard } from "../../shared/types.ts";

const fmt = (n: number) => n.toLocaleString("en-US");

export function Funnel({ funnel }: { funnel: Dashboard["funnel"] }) {
  const steps = [
    { label: "Link clicks", value: funnel.clicks },
    { label: "Free trials", value: funnel.trials },
    { label: "Paid clients", value: funnel.paid },
  ];
  const W = 640, H = 190, mid = 96, max = funnel.clicks;
  const x = [24, 320, 616];
  const half = steps.map((s) => Math.max(10, 70 * Math.sqrt(s.value / max)));
  const top = `M${x[0]},${mid - half[0]} C${x[0] + 150},${mid - half[0]} ${x[1] - 150},${mid - half[1]} ${x[1]},${mid - half[1]} S${x[2] - 150},${mid - half[2]} ${x[2]},${mid - half[2]}`;
  const bottom = `L${x[2]},${mid + half[2]} C${x[2] - 150},${mid + half[2]} ${x[1] + 150},${mid + half[1]} ${x[1]},${mid + half[1]} S${x[0] + 150},${mid + half[0]} ${x[0]},${mid + half[0]} Z`;
  const rate = (a: number, b: number) => `${((a / b) * 100).toFixed(1)}%`;
  return (
    <figure className="funnel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Funnel: ${steps.map((s) => `${s.value} ${s.label}`).join(", ")}`}>
        <defs>
          <linearGradient id="tail" x1="0" x2="1">
            <stop offset="0" stopColor="#0d5c63" />
            <stop offset="0.55" stopColor="#2a8a8f" />
            <stop offset="1" stopColor="#ff5f45" />
          </linearGradient>
        </defs>
        <path d={top + bottom} fill="url(#tail)" opacity="0.95" />
        {x.map((cx, i) => <line key={i} x1={cx} x2={cx} y1={mid - half[i] - 8} y2={mid + half[i] + 8} stroke="#13202b" strokeOpacity="0.25" strokeDasharray="3 3" />)}
        <text x={x[1] - 140} y={mid + 4} className="rate">{rate(funnel.trials, funnel.clicks)} start a trial</text>
        <text x={x[2] - 150} y={mid + half[1] + 26} className="rate dark">{rate(funnel.paid, funnel.trials)} of trials pay</text>
      </svg>
      <div className="funnel-labels">
        {steps.map((s) => (
          <div key={s.label}><b>{fmt(s.value)}</b><span>{s.label}</span></div>
        ))}
      </div>
      <figcaption>Last 6 months, all of your links together</figcaption>
    </figure>
  );
}
