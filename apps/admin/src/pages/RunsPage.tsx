import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../lib/api";

export function RunsPage() {
  const [page, setPage] = useState(1);
  const runs = useQuery({ queryKey: ["admin-runs", page], queryFn: () => adminApi.runs(page, 20) });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-acid">Activity</p>
        <h1 className="text-3xl font-semibold">Runs</h1>
      </header>
      <section className="overflow-hidden rounded-lg border border-white/10 bg-panel/80">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-white/5 text-slate-400">
              <tr>
                <th className="px-4 py-3">Run ID</th>
                <th>User ID</th>
                <th>City</th>
                <th>Status</th>
                <th>Source</th>
                <th>Distance</th>
                <th>Duration</th>
                <th>Started</th>
              </tr>
            </thead>
            <tbody>
              {(runs.data?.data ?? []).map((run) => (
                <tr key={run.id} className="border-t border-white/10">
                  <td className="px-4 py-3 font-mono text-xs">{run.id}</td>
                  <td className="font-mono text-xs">{run.userId}</td>
                  <td className="font-mono text-xs">{run.cityId}</td>
                  <td>{run.status}</td>
                  <td>{run.locationSource}{run.isDevSimulated ? " / DEV" : ""}</td>
                  <td>{(run.distanceMeters / 1000).toFixed(2)} km</td>
                  <td>{Math.round(run.durationSeconds / 60)} min</td>
                  <td>{new Date(run.startedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-sm text-slate-300">
          <span>{runs.data ? `${runs.data.total} runs` : "Loading..."}</span>
          <div className="flex gap-2">
            <button disabled={page === 1} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40" onClick={() => setPage((value) => Math.max(1, value - 1))}>
              Previous
            </button>
            <button className="rounded-lg border border-white/10 px-3 py-2" onClick={() => setPage((value) => value + 1)}>
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
