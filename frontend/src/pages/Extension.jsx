import { Puzzle, Download, ShieldCheck, Chrome, Terminal, Radar } from "lucide-react";

export default function Extension() {
  const steps = [
    { n: "01", t: "Download the extension folder", d: "Get the source from /app/extension or use the link below." },
    { n: "02", t: "Open chrome://extensions", d: "Enable Developer Mode in the top-right." },
    { n: "03", t: "Load unpacked", d: "Select the unzipped extension folder. PhishGuard icon appears in the toolbar." },
    { n: "04", t: "Browse safely", d: "Click the icon on any page → instant URL safety scan via PhishGuard API." },
  ];

  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-grid opacity-40 pointer-events-none" />
        <div className="absolute -top-40 right-1/4 w-[500px] h-[500px] rounded-full bg-[#00FF66]/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 md:px-10 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 border border-[#00FF66]/40 bg-[#00FF66]/5 px-3 py-1">
              <Puzzle className="w-3.5 h-3.5 text-[#00FF66]" />
              <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-[#00FF66]">Browser Extension</span>
            </div>
            <h1 className="font-display font-black text-5xl sm:text-6xl tracking-tighter leading-[0.9]">
              SCAN ANY PAGE.<br />
              <span className="text-[#00FF66]">ONE CLICK.</span>
            </h1>
            <p className="text-zinc-400 text-base leading-relaxed max-w-xl">
              The PhishGuard Chrome / Edge extension scans the current tab&apos;s URL against our heuristic engine
              and Claude AI — right from your toolbar. Get an instant verdict before you click that link.
            </p>

            <div className="flex flex-wrap gap-3">
              <a
                href="/extension.zip"
                download
                data-testid="download-extension-btn"
                className="bg-[#00FF66] hover:bg-[#00CC52] text-black font-bold font-mono uppercase tracking-widest text-sm px-5 py-3 inline-flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" /> Download .zip
              </a>
              <a
                href="/scanner.html"
                target="_blank"
                rel="noreferrer"
                data-testid="standalone-scanner-link"
                className="border border-[#00E5FF] text-[#00E5FF] hover:bg-[#00E5FF]/10 px-5 py-3 font-mono text-xs uppercase tracking-widest inline-flex items-center gap-2"
              >
                <Radar className="w-4 h-4" /> Open Standalone Scanner ↗
              </a>
              <a
                href="https://www.google.com/chrome/"
                target="_blank"
                rel="noreferrer"
                data-testid="chrome-link"
                className="border border-white/10 hover:border-[#00E5FF] hover:text-[#00E5FF] text-zinc-300 px-5 py-3 font-mono text-xs uppercase tracking-widest inline-flex items-center gap-2"
              >
                <Chrome className="w-4 h-4" /> Get Chrome
              </a>
            </div>
          </div>

          {/* Mock extension popup */}
          <div className="lg:col-span-5">
            <div className="relative max-w-[360px] mx-auto" data-testid="extension-mockup">
              <div className="absolute -inset-4 bg-[#00FF66]/10 blur-2xl -z-10" />
              <div className="bg-[#0a0a0a] border border-white/10 shadow-2xl">
                <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/10 bg-black">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                  <span className="ml-auto font-mono text-[10px] text-zinc-500">PhishGuard</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#00FF66]" />
                    <span className="font-display font-black text-lg">PHISHGUARD</span>
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Current tab</div>
                  <div className="font-mono text-xs text-zinc-200 break-all bg-black/40 border border-white/5 p-2">
                    https://github.com/anthropics
                  </div>
                  <div className="flex items-center justify-between p-3 border border-[#00FF66]/40 bg-[#00FF66]/5">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">Risk Score</div>
                      <div className="font-display font-black text-3xl text-[#00FF66]">12</div>
                    </div>
                    <span className="border border-[#00FF66] text-[#00FF66] px-3 py-1 font-mono text-xs uppercase tracking-widest">Safe</span>
                  </div>
                  <button className="w-full bg-[#00E5FF] text-black font-bold font-mono uppercase tracking-widest text-xs py-2 inline-flex items-center justify-center gap-1.5">
                    <Radar className="w-3 h-3" /> Re-scan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-12">
        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#00E5FF] mb-4">Installation</div>
        <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tighter mb-8">FOUR STEPS. TWO MINUTES.</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((s) => (
            <div key={s.n} data-testid={`install-step-${s.n}`} className="border border-white/10 bg-[#0a0a0a] p-5 relative">
              <div className="font-mono text-[10px] tracking-[0.3em] text-[#00E5FF] uppercase">Step {s.n}</div>
              <div className="font-display font-bold text-lg mt-1">{s.t}</div>
              <div className="font-mono text-xs text-zinc-400 mt-2 leading-relaxed">{s.d}</div>
              <div className="absolute right-3 bottom-3 font-display font-black text-5xl text-white/5">{s.n}</div>
            </div>
          ))}
        </div>

        <div className="mt-10 border border-white/10 bg-black/40 p-5" data-testid="manifest-preview">
          <div className="flex items-center gap-2 mb-3">
            <Terminal className="w-4 h-4 text-[#00E5FF]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#00E5FF]">manifest.json (preview)</span>
          </div>
          <pre className="font-mono text-xs text-zinc-300 overflow-x-auto leading-relaxed">{`{
  "manifest_version": 3,
  "name": "PhishGuard",
  "version": "1.0.0",
  "description": "Detect phishing URLs and emails in one click.",
  "action": { "default_popup": "popup.html", "default_icon": "icon.png" },
  "permissions": ["activeTab", "storage"],
  "host_permissions": ["<all_urls>"],
  "background": { "service_worker": "background.js" }
}`}</pre>
        </div>
      </section>
    </div>
  );
}
