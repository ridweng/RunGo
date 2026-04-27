import { useQuery } from "@tanstack/react-query";
import { Activity, AppWindow, Flag, Footprints, HeartPulse, Users, Watch } from "lucide-react";
import { adminApi } from "../lib/api";
import { MetricCard } from "../components/MetricCard";
import { ChartPanel } from "../components/ChartPanel";

export function DashboardPage() {
  const overview = useQuery({ queryKey: ["overview"], queryFn: adminApi.overview });
  const byCountry = useQuery({ queryKey: ["usage-country"], queryFn: adminApi.usageByCountry });
  const byCity = useQuery({ queryKey: ["usage-city"], queryFn: adminApi.usageByCity });
  const health = useQuery({ queryKey: ["health-overview"], queryFn: adminApi.healthOverview });

  if (overview.isLoading) return <p className="text-slate-300">Loading dashboard...</p>;
  if (!overview.data) return <p className="text-flare">Dashboard unavailable.</p>;

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-acid">Operations</p>
          <h1 className="text-3xl font-semibold">Activation and territory control</h1>
        </div>
        <p className="max-w-xl text-sm text-slate-400">
          Live product, city, and team signals for the running conquest network.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Users" value={overview.data.users} icon={Users} tone="cyan" />
        <MetricCard label="DAU" value={overview.data.dailyActiveUsers} icon={Activity} tone="lime" />
        <MetricCard label="Runs completed" value={overview.data.runsCompleted} icon={Footprints} tone="rose" />
        <MetricCard label="Territories" value={overview.data.territoriesConquered} icon={Flag} tone="violet" />
        <MetricCard label="App opens" value={overview.data.appOpens} icon={AppWindow} tone="cyan" />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <ChartPanel title="Usage by country" data={byCountry.data ?? []} color="#38BDF8" />
        <ChartPanel title="Usage by city" data={byCity.data ?? []} color="#B9F227" />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Apple Health users" value={health.data?.appleHealthUsers ?? 0} icon={Watch} tone="cyan" />
        <MetricCard label="Health Connect users" value={health.data?.androidHealthConnectUsers ?? 0} icon={HeartPulse} tone="lime" />
        <MetricCard label="Imported workouts" value={health.data?.importedWorkouts ?? 0} icon={Footprints} tone="violet" />
        <MetricCard label="Sync success" value={`${health.data?.syncSuccessRate ?? 100}%`} icon={Activity} tone="rose" />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-lg border border-white/10 bg-panel/80 p-4">
          <h2 className="mb-4 text-base font-semibold">Popular source devices</h2>
          <div className="space-y-3">
            {(health.data?.popularSourceDevices ?? []).length > 0 ? (
              health.data?.popularSourceDevices.map((device) => (
                <div key={device.label} className="flex items-center justify-between rounded-lg bg-ink px-3 py-2 text-sm">
                  <span>{device.label}</span>
                  <span className="font-semibold text-acid">{device.value}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No health source devices have been synced yet.</p>
            )}
          </div>
        </section>
        <section className="rounded-lg border border-white/10 bg-panel/80 p-4">
          <h2 className="mb-4 text-base font-semibold">Health sync reliability</h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-ink p-3">
              <p className="text-2xl font-semibold text-acid">{health.data?.connectedUsers ?? 0}</p>
              <p className="text-xs text-slate-400">Connected</p>
            </div>
            <div className="rounded-lg bg-ink p-3">
              <p className="text-2xl font-semibold text-pulse">{health.data?.exportedWorkouts ?? 0}</p>
              <p className="text-xs text-slate-400">Exported</p>
            </div>
            <div className="rounded-lg bg-ink p-3">
              <p className="text-2xl font-semibold text-flare">{health.data?.syncErrors ?? 0}</p>
              <p className="text-xs text-slate-400">Errors</p>
            </div>
          </div>
        </section>
      </section>

      <section className="rounded-lg border border-white/10 bg-panel/80 p-4">
        <h2 className="mb-4 text-base font-semibold">Team leaderboard</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-slate-400">
              <tr>
                <th className="py-2">Team</th>
                <th>City</th>
                <th>Territories</th>
                <th>Trails</th>
                <th>Runs</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody>
              {overview.data.teamLeaderboard.map((team) => (
                <tr key={team.teamId} className="border-t border-white/10">
                  <td className="py-3">
                    <span className="mr-2 inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: team.color }} />
                    {team.name}
                  </td>
                  <td>{team.city}</td>
                  <td>{team.territories}</td>
                  <td>{team.trails}</td>
                  <td>{team.runs}</td>
                  <td className="font-semibold text-acid">{team.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
