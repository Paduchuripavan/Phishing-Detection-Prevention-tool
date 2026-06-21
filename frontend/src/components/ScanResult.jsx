import RiskBadge from "@/components/RiskBadge";
import { Sparkles, AlertTriangle, Fingerprint } from "lucide-react";

const sevColor = {
  high: "border-l-[#FF2A2A] text-[#FF2A2A]",
  medium: "border-l-[#FFD600] text-[#FFD600]",
  low: "border-l-zinc-500 text-zinc-300",
};

function ScoreDial({ score, verdict }) {
  const ring =
    verdict === "phishing"
      ? "ring-risk-phishing"
      : verdict === "suspicious"
      ? "ring-risk-suspicious"
      : "ring-risk-safe";
  const color =
    verdict === "phishing" ? "#FF2A2A" : verdict === "suspicious" ? "#FFD600" : "#00FF66";
  const dash = (score / 100) * 282.74;
  return (
    <div className={`relative w-44 h-44 ${ring}`} data-testid="score-dial">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r="45" stroke="#1a1a1a" strokeWidth="6" fill="none" />
        <circle
          cx="50"
          cy="50"
          r="45"
          stroke={color}
          strokeWidth="6"
          fill="none"
          strokeDasharray={`${dash} 282.74`}
          strokeLinecap="butt"
          style={{ transition: "stroke-dasharray 0.8s ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="font-mono text-[10px] tracking-[0.3em] text-zinc-500">RISK</div>
        <div
          className="font-display font-black text-5xl leading-none"
          style={{ color }}
          data-testid="risk-score"
        >
          {score}
        </div>
        <div className="font-mono text-[10px] tracking-[0.3em] text-zinc-500">/ 100</div>
      </div>
    </div>
  );
}

export default function ScanResult({ result }) {
  if (!result) return null;
  const { verdict, score, indicators = [], features = {}, ai_reasoning, ai_extra_indicators = [], ai_available, target, kind } = result;

  return (
    <div
      data-testid="scan-result"
      className={`relative border ${
        verdict === "phishing"
          ? "border-[#FF2A2A]/60"
          : verdict === "suspicious"
          ? "border-[#FFD600]/60"
          : "border-[#00FF66]/60"
      } bg-[#0a0a0a]`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
        {/* Score Panel */}
        <div className="lg:col-span-4 p-8 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col items-center justify-center gap-6">
          <ScoreDial score={score} verdict={verdict} />
          <RiskBadge verdict={verdict} size="lg" />
          <div className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
            {kind === "email" ? "Email Analysis" : "URL Analysis"}
          </div>
        </div>

        {/* Indicators + AI */}
        <div className="lg:col-span-8 p-6 md:p-8 space-y-6">
          <div>
            <div className="font-mono text-[10px] tracking-[0.3em] text-zinc-500 uppercase mb-1">Target</div>
            <div
              data-testid="result-target"
              className="font-mono text-sm text-white break-all border border-white/10 bg-black/40 p-3"
            >
              {target}
            </div>
          </div>

          {/* Heuristic indicators */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Fingerprint className="w-4 h-4 text-[#00E5FF]" />
              <div className="font-mono text-xs tracking-[0.3em] uppercase text-[#00E5FF]">Heuristic Signals</div>
              <div className="ml-auto font-mono text-xs text-zinc-500" data-testid="indicator-count">
                {indicators.length} found
              </div>
            </div>
            {indicators.length === 0 ? (
              <div className="font-mono text-sm text-zinc-500 border border-white/5 p-3">
                No suspicious signals detected by heuristics.
              </div>
            ) : (
              <ul className="space-y-1.5">
                {indicators.map((ind, i) => (
                  <li
                    key={`${ind.severity}-${ind.label}`}
                    data-testid={`indicator-${i}`}
                    className={`border-l-2 ${sevColor[ind.severity] || sevColor.low} bg-black/40 pl-3 pr-3 py-2 flex items-start gap-2`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span className="font-mono text-xs text-zinc-200 leading-relaxed">{ind.label}</span>
                    <span className="ml-auto font-mono text-[10px] uppercase tracking-widest opacity-70">{ind.severity}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* AI Analysis */}
          {ai_available && ai_reasoning && (
            <div className="border border-[#00E5FF]/30 bg-[#00E5FF]/5 p-4" data-testid="ai-panel">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-[#00E5FF]" />
                <div className="font-mono text-xs tracking-[0.3em] uppercase text-[#00E5FF]">Claude AI Analysis</div>
              </div>
              <p className="font-mono text-sm leading-relaxed text-zinc-100">{ai_reasoning}</p>
              {ai_extra_indicators?.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {ai_extra_indicators.map((s) => (
                    <li
                      key={s}
                      className="font-mono text-[10px] uppercase tracking-widest border border-[#00E5FF]/40 text-[#00E5FF] px-2 py-0.5"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Features */}
          {Object.keys(features).length > 0 && (
            <details className="border border-white/10 bg-black/30">
              <summary
                data-testid="features-toggle"
                className="cursor-pointer px-3 py-2 font-mono text-xs uppercase tracking-widest text-zinc-400 hover:text-[#00E5FF]"
              >
                Technical features ▾
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 p-3 font-mono text-xs">
                {Object.entries(features).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 border-b border-white/5 py-1">
                    <span className="text-zinc-500 uppercase tracking-wider">{k}</span>
                    <span className="text-zinc-200 truncate text-right">
                      {Array.isArray(v) ? `${v.length} items` : typeof v === "object" ? JSON.stringify(v).slice(0, 40) : String(v).slice(0, 60)}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
