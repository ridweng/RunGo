import { Activity, BarChart3, Database, HeartPulse, LogOut, Search, Shield, Trophy, Waypoints, Settings } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { adminApi } from "../lib/api";

const navItems = [
  { to: "/", label: "Overview", icon: BarChart3 },
  { to: "/activations", label: "Activations", icon: Activity },
  { to: "/usage", label: "Usage", icon: Activity },
  { to: "/users", label: "Users", icon: Search },
  { to: "/runs", label: "Runs", icon: Waypoints },
  { to: "/conquests", label: "Conquests", icon: Trophy },
  { to: "/territory", label: "Territory", icon: Shield },
  { to: "/database", label: "Database", icon: Database },
  { to: "/leaderboard", label: "Teams", icon: Trophy },
  { to: "/health", label: "Health", icon: HeartPulse },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Shell() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen map-lines">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/10 bg-ink/85 px-4 py-5 backdrop-blur lg:block">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-lg bg-acid text-ink">
            <Shield size={22} />
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-slate-400">RunGo</p>
            <h1 className="text-lg font-semibold">Control Room</h1>
          </div>
        </div>
        <nav className="space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  isActive ? "bg-white text-ink" : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button
          className="absolute bottom-5 left-4 right-4 flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
          onClick={() => {
            void adminApi.logout();
            navigate("/login");
          }}
        >
          <LogOut size={16} />
          Sign out
        </button>
      </aside>
      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
