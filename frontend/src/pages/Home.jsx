import { useState, useEffect, useCallback } from "react";
import { Radar, Send, Loader2, ShieldCheck, Sparkles, Activity } from "lucide-react";
import { toast } from "sonner";
import { scanUrl, getStats } from "@/lib/api";
import ScanResult from "@/components/ScanResult";

const SAMPLES = [
  "https://paypa1-verify-account.click/login",
  "http://192.168.0.5/secure-bank-update",
  "https://github.com/anthropics/claude-cookbooks",
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [useAi, setUseAi] = useState(true);
  const [stats, setStats] = useState(null);

  const loadStats = useCallback(() => {
    getStats().then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    loadStats();
  }, [result, loadStats]);

  const onScan = async (e) => {
    e?.preventDefault?.();
    const target = url.trim();
    if (!target) {
      toast.error("Enter a URL to scan");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const data = await scanUrl(target, useAi);
      setResult(data);
      const tone = data.verdict === "safe" ? "success" : data.verdict === "phishing" ? "error" : "warning";
      toast[tone === "warning" ? "message" : tone](`Verdict: ${data.verdict.toUpperCase()} (score ${data.score})`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Scan failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      {/* Hero / Scanner */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-grid opacity-50 pointer-events-none" />
        <div className="absolute inset-0 bg-noise opacity-[0.07] pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-[#00E5FF]/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 md:px-10 py-14 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Intro */}
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 border border-[#00E5FF]/40 bg-[#00E5FF]/5 px-3 py-1">
                <Activity className="w-3.5 h-3.5 text-[#00E5FF]" />
                <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-[#00E5FF]">Live · Heuristic + AI</span>
              </div>
              <h1 className="font-display font-black text-5xl sm:text-6xl lg:text-7xl tracking-tighter leading-[0.9]">
                DETECT.<br />
                BLOCK.<br />
                <span className="text-[#00E5FF] glitch">PROTECT.</span>
              </h1>
              <p className="text-zinc-400 text-base leading-relaxed max-w-md">
                Paste any URL and PhishGuard scans it across <span className="text-white font-semibold">13+ heuristic signals</span> and a
                <span className="text-[#00E5FF] font-semibold"> Claude-powered AI analyst</span> to flag phishing in under 3 seconds.
              </p>

              <div className="grid grid-cols-3 gap-3 pt-4">
                <Stat label="Scans" value={stats?.total ?? 0} testid="stat-total" />
                <Stat label="Phishing" value={stats?.phishing ?? 0} color="#FF2A2A" testid="stat-phishing" />
                <Stat label="Safe" value={stats?.safe ?? 0} color="#00FF66" testid="stat-safe" />
              </div>
            </div>

            {/* Scanner card */}
            <div className="lg:col-span-7">
              <form
                onSubmit={onScan}
                data-testid="url-scan-form"
                className={`relative border ${loading ? "border-[#00E5FF]" : "border-white/10"} bg-black/60 backdrop-blur-xl`}
              >
                {loading && <div className="scan-beam absolute inset-0 overflow-hidden" />}
                <div className="relative p-6 md:p-8 space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Radar className={`w-5 h-5 text-[#00E5FF] ${loading ? "radar-spin" : ""}`} />
                      </div>
                      <span className="font-mono text-xs tracking-[0.3em] uppercase text-[#00E5FF]">URL Scanner</span>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer" data-testid="toggle-ai-label">
                      <input
                        type="checkbox"
                        data-testid="toggle-ai"
                        checked={useAi}
                        onChange={(e) => setUseAi(e.target.checked)}
                        className="accent-[#00E5FF]"
                      />
                      <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#00E5FF]" /> AI Analysis
                      </span>
                    </label>
                  </div>

                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-zinc-500 text-sm">{">"}</span>
                    <input
                      type="text"
                      autoFocus
                      placeholder="https://example.com/login"
                      data-testid="url-scan-input"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="w-full bg-[#0a0a0a] border border-white/10 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] outline-none font-mono text-sm md:text-base pl-8 pr-4 py-4 text-white placeholder:text-zinc-600 rounded-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {SAMPLES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        data-testid={`sample-${s.slice(0, 20)}`}
                        onClick={() => setUrl(s)}
                        className="font-mono text-[10px] uppercase tracking-widest border border-white/10 hover:border-[#00E5FF] hover:text-[#00E5FF] text-zinc-400 px-2 py-1 transition-colors"
                      >
                        {s.length > 38 ? s.slice(0, 35) + "…" : s}
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    data-testid="url-scan-submit"
                    className="w-full bg-[#00E5FF] hover:bg-[#00B8CC] disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold font-mono uppercase tracking-widest text-sm px-6 py-4 flex items-center justify-center gap-2 transition-colors shadow-[0_0_25px_rgba(0,229,255,0.35)]"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Scanning…
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" /> Initiate Scan
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Result */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-10 md:py-14">
        {!result && !loading && (
          <EmptyState />
        )}
        {result && <ScanResult result={result} />}
      </section>
    </div>
  );
}

function Stat({ label, value, color = "#FFFFFF", testid }) {
  return (
    <div data-testid={testid} className="border border-white/10 bg-black/40 p-3">
      <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">{label}</div>
      <div className="font-display font-black text-2xl mt-1" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function EmptyState() {
  const items = [
    { label: "URL & IP-in-host detection", c: "#00E5FF" },
    { label: "TLD & punycode heuristics", c: "#FFD600" },
    { label: "Brand impersonation / typosquatting", c: "#FF2A2A" },
    { label: "AI-augmented reasoning", c: "#00FF66" },
  ];
  return (
    <div data-testid="empty-state" className="border border-white/10 bg-[#0a0a0a] p-8 md:p-12">
      <div className="flex items-start gap-4">
        <ShieldCheck className="w-8 h-8 text-[#00E5FF] flex-shrink-0" />
        <div>
          <div className="font-display font-bold text-2xl">Awaiting target</div>
          <div className="font-mono text-xs uppercase tracking-widest text-zinc-500 mt-1">Paste a URL above to begin</div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-6">
        {items.map((it) => (
          <div key={it.label} className="flex items-center gap-3 border border-white/5 px-3 py-2">
            <div className="w-1.5 h-1.5" style={{ background: it.c }} />
            <span className="font-mono text-xs text-zinc-300">{it.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}