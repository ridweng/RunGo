import { useQuery } from "@tanstack/react-query";
import { Activity, AppWindow, Flag, Footprints, Users } from "lucide-react";
import { adminApi } from "../lib/api";
import { MetricCard } from "../components/MetricCard";
import { ChartPanel } from "../components/ChartPanel";

export function DashboardPage() {
  const overview = useQuery({ queryKey: ["overview"], queryFn: adminApi.overview });
  const byCountry = useQuery({ queryKey: ["usage-country"], queryFn: adminApi.usageByCountry });
  const byCity = useQuery({ queryKey: ["usage-city"], queryFn: adminApi.usageByCity });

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
