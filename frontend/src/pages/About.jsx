import { ShieldCheck, Zap, BrainCircuit, Lock, Github, ExternalLink } from "lucide-react";

const features = [
  { Icon: Zap, t: "Sub-3-second scans", d: "Heuristic engine returns verdict instantly; AI augments borderline cases." },
  { Icon: BrainCircuit, t: "AI reasoning", d: "Claude Sonnet 4.5 explains every verdict in plain English." },
  { Icon: Lock, t: "Privacy-first", d: "URLs are scanned, never browsing history. No tracking." },
  { Icon: ShieldCheck, t: "13+ signals", d: "Punycode, typosquatting, brand impersonation, IP-host, shorteners, more." },
];

export default function About() {
  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" />
        <img
          src="https://images.unsplash.com/photo-1644088379091-d574269d422f?crop=entropy&cs=srgb&fm=jpg&q=85"
          alt=""
          aria-hidden
          className="absolute inset-0 w-full h-full object-cover opacity-10 pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto px-6 md:px-10 py-16 md:py-24">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#00E5FF] mb-4">About · Hackathon Submission</div>
          <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter leading-[0.9] max-w-3xl">
            BUILT TO STOP<br />
            <span className="text-[#00E5FF]">CLICKS THAT KILL.</span>
          </h1>
          <p className="text-zinc-400 text-base leading-relaxed max-w-2xl mt-6">
            PhishGuard is a hackathon project demonstrating an end-to-end phishing defence stack —
            a browser extension, a web dashboard, a heuristic engine, and an AI analyst — all glued
            together with React, FastAPI, MongoDB, and Anthropic&apos;s Claude.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 md:px-10 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {features.map((f) => {
          const Icon = f.Icon;
          return (
            <div key={f.t} data-testid={`feature-${f.t}`} className="border border-white/10 bg-[#0a0a0a] p-6">
              <Icon className="w-6 h-6 text-[#00E5FF]" />
              <div className="font-display font-bold text-lg mt-3">{f.t}</div>
              <div className="font-mono text-xs text-zinc-400 mt-2 leading-relaxed">{f.d}</div>
            </div>
          );
        })}
      </section>

      <section className="max-w-7xl mx-auto px-6 md:px-10 pb-16 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-white/10 bg-[#0a0a0a] p-6" data-testid="stack-card">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#00E5FF] mb-3">Tech Stack</div>
          <ul className="space-y-2 font-mono text-sm">
            {[
              ["Frontend", "React 19 · TailwindCSS · Recharts · lucide-react"],
              ["Backend", "FastAPI · Motor (async MongoDB)"],
              ["AI", "Claude Sonnet 4.5 via Emergent Universal Key"],
              ["Extension", "Chrome Manifest V3 · vanilla JS"],
              ["Heuristics", "13+ signals incl. punycode, typosquatting, brand-impersonation"],
            ].map(([k, v]) => (
              <li key={k} className="flex justify-between gap-4 border-b border-white/5 py-1.5">
                <span className="text-zinc-500 uppercase tracking-widest text-xs">{k}</span>
                <span className="text-zinc-200 text-right">{v}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-white/10 bg-[#0a0a0a] p-6" data-testid="how-card">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#FFD600] mb-3">How a scan works</div>
          <ol className="space-y-3 font-mono text-sm text-zinc-300 leading-relaxed">
            <li><span className="text-[#00E5FF] font-bold">1.</span> Input (URL or email) is parsed and 13+ heuristics compute a score.</li>
            <li><span className="text-[#00E5FF] font-bold">2.</span> If AI is enabled, Claude reviews the content + heuristics for nuanced verdict.</li>
            <li><span className="text-[#00E5FF] font-bold">3.</span> Heuristic + AI scores are weight-blended → final verdict.</li>
            <li><span className="text-[#00E5FF] font-bold">4.</span> Scan persisted to MongoDB and surfaced on the dashboard.</li>
          </ol>
          <div className="mt-5 flex flex-wrap gap-2">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              data-testid="github-link"
              className="border border-white/10 hover:border-[#00E5FF] hover:text-[#00E5FF] text-zinc-300 px-3 py-2 font-mono text-xs uppercase tracking-widest inline-flex items-center gap-2"
            >
              <Github className="w-3.5 h-3.5" /> Source
            </a>
            <a
              href="https://www.anthropic.com/claude"
              target="_blank"
              rel="noreferrer"
              data-testid="claude-link"
              className="border border-white/10 hover:border-[#00E5FF] hover:text-[#00E5FF] text-zinc-300 px-3 py-2 font-mono text-xs uppercase tracking-widest inline-flex items-center gap-2"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Powered by Claude
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
