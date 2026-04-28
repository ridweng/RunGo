import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { adminEnv } from "../lib/env";
import { adminApi } from "../lib/api";

export function SettingsPage() {
  const navigate = useNavigate();
  const system = useQuery({ queryKey: ["system-status"], queryFn: adminApi.systemStatus, refetchInterval: 30_000 });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-pulse">Settings</p>
        <h1 className="text-3xl font-semibold">Admin session and operational status</h1>
      </header>

      <section className="rounded-lg border border-white/10 bg-panel/80 p-4">
        <h2 className="mb-3 text-lg font-semibold">Environment</h2>
        <p className="text-sm text-slate-300">App environment: {adminEnv.VITE_APP_ENV}</p>
        <p className="text-sm text-slate-300">API URL: {adminEnv.VITE_API_URL}</p>
      </section>

      <section className="rounded-lg border border-white/10 bg-panel/80 p-4">
        <h2 className="mb-3 text-lg font-semibold">System status</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Status label="API" value={system.data?.api ?? "loading"} />
          <Status label="Database" value={system.data?.database ?? "loading"} />
          <Status label="Redis" value={system.data?.redis ?? "loading"} />
        </div>
      </section>

      <button
        className="rounded-lg border border-white/10 px-4 py-3 text-sm text-slate-200 hover:bg-white/10"
        onClick={() => {
          void adminApi.logout();
          navigate("/login", { replace: true });
        }}
      >
        Sign out
      </button>
    </div>
  );
}

function Status({ label, value }: { label: string; value: string }) {
  const tone = value === "ok" ? "text-acid" : value === "degraded" ? "text-flare" : "text-slate-400";
  return (
    <article className="rounded-lg bg-ink p-3">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${tone}`}>{value}</p>
    </article>
  );
}
