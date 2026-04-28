import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../lib/api";

export function ActivationsPage() {
  const overview = useQuery({ queryKey: ["overview"], queryFn: adminApi.overview });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-acid">Activations</p>
        <h1 className="text-3xl font-semibold">Engagement and activation metrics</h1>
      </header>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card label="Total users" value={overview.data?.users ?? 0} />
        <Card label="Daily active users" value={overview.data?.dailyActiveUsers ?? 0} />
        <Card label="Weekly active users" value={overview.data?.weeklyActiveUsers ?? 0} />
        <Card label="Monthly active users" value={overview.data?.monthlyActiveUsers ?? 0} />
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <Card label="Runs started" value={overview.data?.runsStarted ?? 0} />
        <Card label="Runs completed" value={overview.data?.runsCompleted ?? 0} />
      </section>
    </div>
  );
}

function Card({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-lg border border-white/10 bg-panel/80 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </article>
  );
}

