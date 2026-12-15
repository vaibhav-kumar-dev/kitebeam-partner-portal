// Tier progress as an altitude line: the kite sits where the partner is today.
import type { Tier } from "../../shared/types.ts";

export function TierTrack({ tiers, activePaid, tier, next }: { tiers: Tier[]; activePaid: number; tier: Tier; next: Tier | null }) {
  const sorted = [...tiers].sort((a, b) => a.minPaid - b.minPaid);
  const top = Math.max(sorted.at(-1)!.minPaid * 1.15, activePaid + 2);
  const pct = (n: number) => `${Math.min(100, (n / top) * 100)}%`;
  return (
    <section className="tier card" aria-label="Partner tier">
      <div className="tier-head">
        <span className={`badge ${tier.name.toLowerCase()}`}>{tier.name} partner</span>
        <strong>{Math.round(tier.rate * 100)}% of every invoice</strong>
      </div>
      <p className="tier-copy">
        {next
          ? <>You have <b>{activePaid}</b> paying clients. <b>{next.minPaid - activePaid} more</b> moves you to {next.name} and {Math.round(next.rate * 100)}% on all of them.</>
          : <>You are on the top tier with <b>{activePaid}</b> paying clients.</>}
      </p>
      <div className="track">
        <div className="fill" style={{ width: pct(activePaid) }} />
        {sorted.map((t) => (
          <div key={t.name} className={`stop ${activePaid >= t.minPaid ? "reached" : ""}`} style={{ left: pct(t.minPaid) }}>
            <i /><span>{t.name}<small>{t.minPaid}+ clients, {Math.round(t.rate * 100)}%</small></span>
          </div>
        ))}
        <svg className="kite" style={{ left: pct(activePaid) }} viewBox="0 0 24 34" aria-hidden="true">
          <path d="M12 1 22 12 12 24 2 12Z" fill="#ff5f45" stroke="#13202b" strokeWidth="1.2" />
          <path d="M12 1v23M2 12h20" stroke="#13202b" strokeWidth="1" opacity=".5" />
          <path d="M12 24c-2 3 2 4 0 7" stroke="#13202b" strokeWidth="1.2" fill="none" />
        </svg>
      </div>
    </section>
  );
}
