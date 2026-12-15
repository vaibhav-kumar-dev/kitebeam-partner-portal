import { useEffect, useState } from "react";
import type { Tier } from "../shared/types.ts";
import { DEMO, api } from "./api.ts";
import { ManagerView } from "./components/ManagerView.tsx";
import { PartnerView } from "./components/PartnerView.tsx";

type Role = "partner" | "manager";

export default function App() {
  const [role, setRole] = useState<Role>(() => (location.hash === "#manager" ? "manager" : "partner"));
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => { api.overview().then((o) => setTiers(o.tiers)); }, []);
  useEffect(() => { history.replaceState(null, "", role === "manager" ? "#manager" : "#partner"); }, [role]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 3200); return () => clearTimeout(t); }, [msg]);

  return (
    <>
      <header className="top">
        <div className="brand">
          <svg viewBox="0 0 24 34" width="22" height="30" aria-hidden="true"><path d="M12 1 22 12 12 24 2 12Z" fill="#ff5f45" /><path d="M12 1v23M2 12h20" stroke="#fff" strokeWidth="1.2" opacity=".7" /><path d="M12 24c-2 3 2 4 0 7" stroke="#fff" strokeWidth="1.4" fill="none" /></svg>
          <span>Kitebeam <em>Partners</em></span>
        </div>
        <div className="switch" role="tablist" aria-label="View as">
          <button role="tab" aria-selected={role === "partner"} onClick={() => setRole("partner")}>Agency partner</button>
          <button role="tab" aria-selected={role === "manager"} onClick={() => setRole("manager")}>Partner manager</button>
        </div>
        <div className="who">
          {role === "partner" ? <><span className="avatar">HP</span><span>Harbor &amp; Pine Studio</span></> : <><span className="avatar dark">KB</span><span>Kitebeam team</span></>}
        </div>
      </header>
      {DEMO && <p className="demo-bar">Demo with made-up agencies and clients. Changes stay in your browser.</p>}
      <main>
        {tiers.length > 0 && (role === "partner"
          ? <PartnerView tiers={tiers} toast={setMsg} />
          : <ManagerView onTiers={setTiers} toast={setMsg} />)}
      </main>
      <footer className="foot">Kitebeam is a made-up site-audit and content tool. Built with React, TypeScript and Node by Vaibhav Kumar.</footer>
      <div className="toast" role="status" aria-live="polite" hidden={!msg}>{msg}</div>
    </>
  );
}
