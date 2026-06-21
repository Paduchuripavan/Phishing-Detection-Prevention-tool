import { useEffect, useState, useCallback } from "react";
import { Trash2, RefreshCw, ShieldCheck, ShieldAlert, ShieldX, Activity } from "lucide-react";
import { toast } from "sonner";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  BarChart, Bar,
} from "recharts";
import { getStats, listScans, clearScans } from "@/lib/api";
import RiskBadge from "@/components/RiskBadge";

const VERDICT_COLOR = { safe: "#00FF66", suspicious: "#FFD600", phishing: "#FF2A2A" };
const AXIS_TICK = { fontFamily: "JetBrains Mono", fontSize: 10 };
const AXIS_TICK_LABEL = { fontFamily: "JetBrains Mono", fontSize: 10, fill: "#a1a1aa" };
const BAR_MARGIN = { left: 8, right: 16 };
const STROKE_DASH = "2 4";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#121212] border border-white/10 px-3 py-2 font-mono text-xs">
      {label && <div className="text-zinc-400 mb-1">{label}</div>}
      {payload.map((p) => (
        <div key={p.name || p.dataKey} className="flex items-center gap-2">
          <span className="w-2 h-2" style={{ background: p.color || p.fill }} />
          <span className="text-white">{p.name}: {p.value}</span>
        </div>
      ))}
    </div>
  );
}

function VerdictPieChart({ data }) {
  if (data.length === 0) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie data={data} dataKey="value" cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={2}>
          {data.map((d) => <Cell key={d.name} fill={d.color} stroke="#050505" strokeWidth={2} />)}
        </Pie>
        <Tooltip content={<ChartTooltip />} />
      </PieChart>
    </ResponsiveContainer>
  );
}

function ActivityLineChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data || []}>
        <CartesianGrid stroke="#222" strokeDasharray={STROKE_DASH} />
        <XAxis dataKey="date" stroke="#666" tick={AXIS_TICK} />
        <YAxis stroke="#666" tick={AXIS_TICK} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} />
        <Line type="monotone" dataKey="count" name="Scans" stroke="#00E5FF" strokeWidth={2} dot={{ r: 3, fill: "#00E5FF" }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

function IndicatorsBarChart({ data }) {
  if (!data?.length) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} layout="vertical" margin={BAR_MARGIN}>
        <CartesianGrid stroke="#222" strokeDasharray={STROKE_DASH} horizontal={false} />
        <XAxis type="number" stroke="#666" tick={AXIS_TICK} allowDecimals={false} />
        <YAxis type="category" dataKey="label" stroke="#666" tick={AXIS_TICK_LABEL} width={180} />
        <Tooltip content={<ChartTooltip />} />
        <Bar dataKey="count" fill="#00E5FF" />
      </BarChart>
    </ResponsiveContainer>
  );
}

function AvgRiskGauge({ score, total }) {
  const color = score > 65 ? "#FF2A2A" : score > 35 ? "#FFD600" : "#00FF66";
  return (
    <div className="flex flex-col items-center justify-center h-[240px] gap-3">
      <div className="font-display font-black text-7xl" style={{ color }}>{score ?? 0}</div>
      <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500">across {total ?? 0} scans</div>
      <div className="w-full max-w-[240px] h-1 bg-white/10 mt-2">
        <div className="h-full transition-all" style={{ width: `${score ?? 0}%`, background: color }} />
      </div>
    </div>
  );
}

function RecentScansTable({ scans }) {
  if (scans.length === 0) return <Empty text="No scans yet — run one from the URL or Email scanner." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full font-mono text-xs">
        <thead>
          <tr className="text-left text-zinc-500 uppercase tracking-widest border-b border-white/10">
            <th className="py-2 px-2">When</th>
            <th className="py-2 px-2">Type</th>
            <th className="py-2 px-2">Target</th>
            <th className="py-2 px-2">Score</th>
            <th className="py-2 px-2">Verdict</th>
          </tr>
        </thead>
        <tbody>
          {scans.map((s) => (
            <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.02]" data-testid={`scan-row-${s.id}`}>
              <td className="py-2 px-2 text-zinc-500">{new Date(s.created_at).toLocaleString()}</td>
              <td className="py-2 px-2 uppercase">{s.kind}</td>
              <td className="py-2 px-2 max-w-[420px] truncate text-zinc-200">{s.target}</td>
              <td className="py-2 px-2 font-bold" style={{ color: VERDICT_COLOR[s.verdict] }}>{s.score}</td>
              <td className="py-2 px-2"><RiskBadge verdict={s.verdict} size="sm" testid={`row-badge-${s.id}`} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [s, sc] = await Promise.all([getStats(), listScans(20)]);
      setStats(s);
      setScans(sc);
    } catch (e) {
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const onClear = async () => {
    if (!window.confirm("Clear all scan history? This cannot be undone.")) return;
    try {
      const r = await clearScans();
      toast.success(`Cleared ${r.deleted} scans`);
      refresh();
    } catch {
      toast.error("Failed to clear");
    }
  };

  const verdictData = stats
    ? [
        { name: "Safe", value: stats.safe, color: "#00FF66" },
        { name: "Suspicious", value: stats.suspicious, color: "#FFD600" },
        { name: "Phishing", value: stats.phishing, color: "#FF2A2A" },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-10 py-10 md:py-14 space-y-8">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#00E5FF] mb-2">Control Room</div>
          <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tighter">DASHBOARD</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            data-testid="refresh-btn"
            onClick={refresh}
            className="border border-white/10 hover:border-[#00E5FF] hover:text-[#00E5FF] text-zinc-300 px-3 py-2 font-mono text-xs uppercase tracking-widest inline-flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          <button
            data-testid="clear-btn"
            onClick={onClear}
            className="border border-[#FF2A2A]/40 text-[#FF2A2A] hover:bg-[#FF2A2A]/10 px-3 py-2 font-mono text-xs uppercase tracking-widest inline-flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPI label="Total Scans" value={stats?.total ?? 0} Icon={Activity} color="#00E5FF" testid="kpi-total" />
        <KPI label="Phishing Blocked" value={stats?.phishing ?? 0} Icon={ShieldX} color="#FF2A2A" testid="kpi-phishing" />
        <KPI label="Suspicious" value={stats?.suspicious ?? 0} Icon={ShieldAlert} color="#FFD600" testid="kpi-suspicious" />
        <KPI label="Safe" value={stats?.safe ?? 0} Icon={ShieldCheck} color="#00FF66" testid="kpi-safe" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card title="VERDICT DISTRIBUTION" col="lg:col-span-4" testid="chart-verdicts">
          <VerdictPieChart data={verdictData} />
          <Legend data={verdictData} />
        </Card>

        <Card title="ACTIVITY · 7 DAYS" col="lg:col-span-8" testid="chart-activity">
          <ActivityLineChart data={stats?.last_7_days} />
        </Card>

        <Card title="TOP THREAT INDICATORS" col="lg:col-span-7" testid="chart-indicators">
          <IndicatorsBarChart data={stats?.top_indicators} />
        </Card>

        <Card title="AVERAGE RISK" col="lg:col-span-5" testid="chart-avg">
          <AvgRiskGauge score={stats?.avg_score} total={stats?.total} />
        </Card>
      </div>

      <Card title="RECENT SCANS" testid="recent-scans">
        <RecentScansTable scans={scans} />
      </Card>
    </div>
  );
}

function KPI({ label, value, Icon, color, testid }) {
  return (
    <div data-testid={testid} className="border border-white/10 bg-[#0a0a0a] p-4 relative overflow-hidden">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500">{label}</span>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <div className="font-display font-black text-4xl mt-2" style={{ color }}>{value}</div>
      <div className="absolute -right-6 -bottom-6 w-20 h-20 rounded-full blur-2xl opacity-30" style={{ background: color }} />
    </div>
  );
}

function Card({ title, children, col = "", testid }) {
  return (
    <div data-testid={testid} className={`border border-white/10 bg-[#0a0a0a] ${col}`}>
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#00E5FF]">{title}</span>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function Legend({ data }) {
  if (!data?.length) return null;
  return (
    <div className="flex flex-wrap gap-3 justify-center mt-2">
      {data.map((d) => (
        <div key={d.name} className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-zinc-400">
          <span className="w-2 h-2" style={{ background: d.color }} /> {d.name} ({d.value})
        </div>
      ))}
    </div>
  );
}

function Empty({ text = "No data yet" }) {
  return (
    <div className="h-[240px] grid place-items-center font-mono text-xs uppercase tracking-widest text-zinc-600">
      {text}
    </div>
  );
}
