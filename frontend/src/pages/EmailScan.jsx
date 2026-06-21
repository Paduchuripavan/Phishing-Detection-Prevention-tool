import { useState } from "react";
import { Mail, Send, Loader2, Sparkles, FileText } from "lucide-react";
import { toast } from "sonner";
import { scanEmail } from "@/lib/api";
import ScanResult from "@/components/ScanResult";

const sampleEmail = `From: PayPal Security <security-alert@paypa1-notify.click>
Reply-To: support@random-mail.tk
Subject: URGENT: Your account has been suspended

Dear Customer,

We noticed unusual activity on your PayPal account. To restore access, please verify your identity immediately by clicking the link below:

https://paypa1-verify-account.click/login?session=8392

Failure to confirm within 24 hours will result in permanent account suspension. Please also reply with your password and credit card details to expedite verification.

Sincerely,
PayPal Security Team`;

export default function EmailScan() {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [useAi, setUseAi] = useState(true);

  const onScan = async (e) => {
    e?.preventDefault?.();
    if (!content.trim()) {
      toast.error("Paste email content first");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const data = await scanEmail(content, useAi);
      setResult(data);
      const tone = data.verdict === "safe" ? "success" : data.verdict === "phishing" ? "error" : "message";
      toast[tone](`Verdict: ${data.verdict.toUpperCase()} (score ${data.score})`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Scan failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-grid opacity-40 pointer-events-none" />
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-[#FFD600]/10 blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-6 md:px-10 py-12 md:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-5">
              <div className="inline-flex items-center gap-2 border border-[#FFD600]/40 bg-[#FFD600]/5 px-3 py-1">
                <Mail className="w-3.5 h-3.5 text-[#FFD600]" />
                <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-[#FFD600]">Email Scanner</span>
              </div>
              <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter leading-none">
                EMAIL<br />
                <span className="text-[#FFD600]">FORENSICS</span>
              </h2>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Paste raw email content (headers + body) to detect display-name spoofing, urgency manipulation,
                credential-harvesting requests, and embedded phishing links.
              </p>
              <button
                type="button"
                data-testid="load-sample-email"
                onClick={() => setContent(sampleEmail)}
                className="border border-white/10 hover:border-[#FFD600] hover:text-[#FFD600] text-zinc-300 px-4 py-2 font-mono text-xs uppercase tracking-widest inline-flex items-center gap-2 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" /> Load sample phishing email
              </button>
            </div>

            <div className="lg:col-span-8">
              <form
                onSubmit={onScan}
                data-testid="email-scan-form"
                className={`relative border ${loading ? "border-[#FFD600]" : "border-white/10"} bg-black/60`}
              >
                {loading && <div className="scan-beam absolute inset-0 overflow-hidden" />}
                <div className="relative p-6 md:p-8 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs tracking-[0.3em] uppercase text-[#FFD600]">Paste Email Source</span>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="email-toggle-ai"
                        checked={useAi}
                        onChange={(e) => setUseAi(e.target.checked)}
                        className="accent-[#FFD600]"
                      />
                      <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#FFD600]" /> AI
                      </span>
                    </label>
                  </div>

                  <textarea
                    data-testid="email-scan-input"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={"From: ...\nSubject: ...\n\n(body of the email)"}
                    rows={14}
                    className="w-full bg-[#0a0a0a] border border-white/10 focus:border-[#FFD600] focus:ring-1 focus:ring-[#FFD600] outline-none font-mono text-xs md:text-sm p-4 text-white placeholder:text-zinc-600 rounded-none resize-y"
                  />

                  <button
                    type="submit"
                    disabled={loading}
                    data-testid="email-scan-submit"
                    className="w-full bg-[#FFD600] hover:bg-[#E5C100] disabled:opacity-50 text-black font-bold font-mono uppercase tracking-widest text-sm px-6 py-4 flex items-center justify-center gap-2 transition-colors"
                  >
                    {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analysing…</> : <><Send className="w-4 h-4" /> Analyse Email</>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 md:px-10 py-10 md:py-14">
        {result ? (
          <ScanResult result={result} />
        ) : (
          <div className="border border-white/10 bg-[#0a0a0a] p-8 text-center" data-testid="email-empty">
            <Mail className="w-10 h-10 text-[#FFD600] mx-auto mb-3" />
            <div className="font-display font-bold text-xl">Drop suspicious email content above</div>
            <div className="font-mono text-xs uppercase tracking-widest text-zinc-500 mt-1">
              Try the sample to see detection in action
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
