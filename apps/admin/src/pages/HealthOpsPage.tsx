import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../lib/api";

export function HealthOpsPage() {
  const overview = useQuery({ queryKey: ["health-overview"], queryFn: adminApi.healthOverview });
  const providers = useQuery({ queryKey: ["health-providers"], queryFn: adminApi.healthProviders });
  const errors = useQuery({ queryKey: ["health-errors"], queryFn: adminApi.healthSyncErrors });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-acid">Health Integrations</p>
        <h1 className="text-3xl font-semibold">Provider status and sync errors</h1>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-lg border border-white/10 bg-panel/80 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Connected users</p>
          <p className="mt-2 text-3xl font-semibold text-acid">{overview.data?.connectedUsers ?? 0}</p>
        </article>
        <article className="rounded-lg border border-white/10 bg-panel/80 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Imported workouts</p>
          <p className="mt-2 text-3xl font-semibold">{overview.data?.importedWorkouts ?? 0}</p>
        </article>
        <article className="rounded-lg border border-white/10 bg-panel/80 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Exported workouts</p>
          <p className="mt-2 text-3xl font-semibold">{overview.data?.exportedWorkouts ?? 0}</p>
        </article>
        <article className="rounded-lg border border-white/10 bg-panel/80 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Sync errors</p>
          <p className="mt-2 text-3xl font-semibold text-flare">{overview.data?.syncErrors ?? 0}</p>
        </article>
      </section>

      <section className="rounded-lg border border-white/10 bg-panel/80 p-4">
        <h2 className="mb-3 text-lg font-semibold">Providers</h2>
        <div className="grid gap-2 md:grid-cols-2">
          {(providers.data ?? []).map((provider) => (
            <article key={provider.provider} className="rounded-lg bg-ink p-3 text-sm">
              <p className="font-semibold">{provider.displayName}</p>
              <p className="text-slate-400">{provider.provider}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-white/10 bg-panel/80 p-4">
        <h2 className="mb-3 text-lg font-semibold">Recent sync errors</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="py-2">Provider</th>
                <th>Status</th>
                <th>Message</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {(errors.data ?? []).map((entry) => (
                <tr key={entry.id} className="border-t border-white/10">
                  <td className="py-2">{entry.provider}</td>
                  <td>{entry.status}</td>
                  <td>{entry.message ?? "No message"}</td>
                  <td>{new Date(entry.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

