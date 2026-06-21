import { NavLink, Link } from "react-router-dom";
import { ShieldCheck, Radar, Mail, LayoutDashboard, Puzzle, Info } from "lucide-react";

const items = [
  { to: "/", label: "URL Scan", icon: Radar, testid: "nav-url" },
  { to: "/email", label: "Email Scan", icon: Mail, testid: "nav-email" },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, testid: "nav-dashboard" },
  { to: "/extension", label: "Extension", icon: Puzzle, testid: "nav-extension" },
  { to: "/about", label: "About", icon: Info, testid: "nav-about" },
];

export default function Nav() {
  return (
    <header
      data-testid="top-nav"
      className="sticky top-0 z-40 backdrop-blur-xl bg-black/70 border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
        <Link to="/" data-testid="brand-link" className="flex items-center gap-3 group">
          <div className="relative w-9 h-9 grid place-items-center bg-[#00E5FF] text-black">
            <ShieldCheck className="w-5 h-5" strokeWidth={2.5} />
            <span className="absolute inset-0 border border-[#00E5FF] translate-x-1 translate-y-1 -z-10" />
          </div>
          <div className="leading-none">
            <div className="font-display font-black text-lg tracking-tight">PHISH<span className="text-[#00E5FF]">GUARD</span></div>
            <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">Detection · Prevention</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.to === "/"}
                data-testid={it.testid}
                className={({ isActive }) =>
                  `px-3 py-2 flex items-center gap-2 font-mono text-xs uppercase tracking-widest border ${
                    isActive
                      ? "border-[#00E5FF] text-[#00E5FF] bg-[#00E5FF]/5"
                      : "border-transparent text-zinc-400 hover:text-white hover:border-white/20"
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                {it.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="md:hidden">
          <NavLink to="/dashboard" data-testid="mobile-nav-dashboard" className="font-mono text-xs uppercase tracking-widest text-[#00E5FF]">
            Menu
          </NavLink>
        </div>
      </div>

      {/* mobile pill row */}
      <div className="md:hidden flex overflow-x-auto gap-1 px-4 pb-2">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.to === "/"}
              data-testid={`m-${it.testid}`}
              className={({ isActive }) =>
                `whitespace-nowrap px-3 py-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest border ${
                  isActive ? "border-[#00E5FF] text-[#00E5FF]" : "border-white/10 text-zinc-400"
                }`
              }
            >
              <Icon className="w-3 h-3" /> {it.label}
            </NavLink>
          );
        })}
      </div>
    </header>
  );
}
