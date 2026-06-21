import { ShieldCheck, ShieldAlert, ShieldX } from "lucide-react";

const map = {
  safe: { label: "SAFE", Icon: ShieldCheck, cls: "bg-risk-safe risk-safe" },
  suspicious: { label: "SUSPICIOUS", Icon: ShieldAlert, cls: "bg-risk-suspicious risk-suspicious" },
  phishing: { label: "PHISHING", Icon: ShieldX, cls: "bg-risk-phishing risk-phishing animate-pulse" },
};

export default function RiskBadge({ verdict, size = "md", testid }) {
  const v = map[verdict] || map.suspicious;
  const Icon = v.Icon;
  const sizeCls =
    size === "lg"
      ? "px-4 py-2 text-sm gap-2"
      : size === "sm"
      ? "px-2 py-0.5 text-[10px] gap-1"
      : "px-3 py-1 text-xs gap-1.5";
  return (
    <span
      data-testid={testid || `risk-badge-${verdict}`}
      className={`inline-flex items-center border font-mono uppercase tracking-widest font-bold ${v.cls} ${sizeCls}`}
    >
      <Icon className={size === "lg" ? "w-4 h-4" : "w-3 h-3"} strokeWidth={2.5} />
      {v.label}
    </span>
  );
}
