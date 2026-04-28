import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../lib/api";

export function ConquestsPage() {
  const [page, setPage] = useState(1);
  const conquests = useQuery({ queryKey: ["admin-conquests", page], queryFn: () => adminApi.conquests(page, 20) });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-pulse">Conquest</p>
        <h1 className="text-3xl font-semibold">Territory and trail claims</h1>
      </header>
      <section className="overflow-hidden rounded-lg border border-white/10 bg-panel/80">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-white/5 text-slate-400">
              <tr>
                <th className="px-4 py-3">Conquest ID</th>
                <th>User ID</th>
                <th>Team ID</th>
                <th>Trail ID</th>
                <th>Territory ID</th>
                <th>Conquered</th>
              </tr>
            </thead>
            <tbody>
              {(conquests.data?.data ?? []).map((conquest) => (
                <tr key={conquest.id} className="border-t border-white/10">
                  <td className="px-4 py-3 font-mono text-xs">{conquest.id}</td>
                  <td className="font-mono text-xs">{conquest.userId}</td>
                  <td className="font-mono text-xs">{conquest.teamId}</td>
                  <td className="font-mono text-xs">{conquest.trailId ?? "n/a"}</td>
                  <td className="font-mono text-xs">{conquest.territoryId ?? "n/a"}</td>
                  <td>{new Date(conquest.conqueredAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-sm text-slate-300">
          <span>{conquests.data ? `${conquests.data.total} conquests` : "Loading..."}</span>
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
