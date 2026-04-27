import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../lib/api";

export function LeaderboardPage() {
  const overview = useQuery({ queryKey: ["overview"], queryFn: adminApi.overview });
  const teams = overview.data?.teamLeaderboard ?? [];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-acid">Competition</p>
        <h1 className="text-3xl font-semibold">Team performance</h1>
      </header>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {teams.map((team, index) => (
          <article key={team.teamId} className="rounded-lg border border-white/10 bg-panel/80 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Rank {index + 1}</p>
                <h2 className="text-xl font-semibold">{team.name}</h2>
              </div>
              <span className="h-9 w-9 rounded-lg" style={{ backgroundColor: team.color }} />
            </div>
            <p className="text-sm text-slate-400">
              {team.city}, {team.country}
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-ink p-3">
                <p className="text-xl font-semibold text-acid">{team.territories}</p>
                <p className="text-xs text-slate-400">Territories</p>
              </div>
              <div className="rounded-lg bg-ink p-3">
                <p className="text-xl font-semibold text-pulse">{team.trails}</p>
                <p className="text-xs text-slate-400">Trails</p>
              </div>
              <div className="rounded-lg bg-ink p-3">
                <p className="text-xl font-semibold text-flare">{team.score}</p>
                <p className="text-xs text-slate-400">Score</p>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
