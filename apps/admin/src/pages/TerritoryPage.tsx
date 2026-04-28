import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type React from "react";
import { adminApi } from "../lib/api";

export function TerritoryPage() {
  const metrics = useQuery({ queryKey: ["admin-territory-metrics"], queryFn: adminApi.territoryMetrics });
  const data = metrics.data;
  const [teamFilter, setTeamFilter] = useState("all");
  const [eventFilter, setEventFilter] = useState("all");
  const filteredEvents = useMemo(
    () => (data?.recentEvents ?? []).filter((event) => (teamFilter === "all" || event.teamId === teamFilter) && (eventFilter === "all" || event.type === eventFilter)),
    [data?.recentEvents, eventFilter, teamFilter],
  );
  const filteredSuspicious = useMemo(
    () => (data?.suspicious ?? []).filter((item) => teamFilter === "all" || filteredEvents.some((event) => event.teamId === teamFilter && event.runId === item.runId)),
    [data?.suspicious, filteredEvents, teamFilter],
  );

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-pulse">Territory ops</p>
        <h1 className="text-3xl font-semibold">City conquest control</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-400">Live ownership, recent claims/steals/reinforcements, vulnerable targets, and suspicious GPS candidates from API data.</p>
      </header>

      <section className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">
        <div className="rounded-xl border border-white/10 bg-panel/80 p-4 text-sm text-slate-300">
          Filter territory metrics without leaving the page. API data is capped server-side for v1.
        </div>
        <select value={teamFilter} onChange={(event) => setTeamFilter(event.target.value)} className="rounded-xl border border-white/10 bg-panel/80 px-3 py-2 text-sm text-white">
          <option value="all">All teams</option>
          {(data?.ownershipByTeam ?? []).map((team) => <option key={team.teamId} value={team.teamId}>{team.teamName}</option>)}
        </select>
        <select value={eventFilter} onChange={(event) => setEventFilter(event.target.value)} className="rounded-xl border border-white/10 bg-panel/80 px-3 py-2 text-sm text-white">
          <option value="all">All events</option>
          {["CLAIM", "STEAL", "REINFORCE", "CONTEST", "DECAY"].map((eventType) => <option key={eventType} value={eventType}>{eventType}</option>)}
        </select>
      </section>

      {metrics.isLoading ? <Panel title="Territory metrics"> <div className="px-4 py-5 text-slate-400">Loading territory metrics...</div> </Panel> : null}
      {metrics.isError ? <Panel title="Territory metrics"> <div className="px-4 py-5 text-rose-300">Could not load territory metrics from the API.</div> </Panel> : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(data?.ownershipByTeam ?? []).map((team) => (
          <div key={team.teamId} className="rounded-xl border border-white/10 bg-panel/80 p-4">
            <div className="mb-3 h-2 rounded-full" style={{ background: team.color }} />
            <h2 className="font-semibold">{team.teamName}</h2>
            <p className="mt-2 text-3xl font-black">{team.points}</p>
            <p className="text-sm text-slate-400">points</p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
              <span>{team.cells} cells</span>
              <span>{team.trails} trails</span>
              <span>{team.zones} zones</span>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Panel title="Recent capture events">
          <Table
            headers={["Type", "Team", "Cell", "Trail", "Zone", "Points", "Created"]}
            rows={filteredEvents.map((event) => [
              event.type,
              event.teamId,
              event.territoryCellId ?? "n/a",
              event.trailId ?? "n/a",
              event.territoryId ?? "n/a",
              String(event.pointsAwarded),
              new Date(event.createdAt).toLocaleString(),
            ])}
          />
        </Panel>
        <Panel title="Suspicious run candidates">
          <Table
            headers={["Severity", "Reason", "User", "Run", "Created"]}
            rows={filteredSuspicious.map((item) => [item.severity, item.reason, item.userId, item.runId ?? "n/a", new Date(item.createdAt).toLocaleString()])}
          />
        </Panel>
      </section>

      <Panel title="Vulnerable and contested targets">
        <Table
          headers={["Type", "Name", "Owner team", "Strength"]}
          rows={(data?.vulnerable ?? []).map((item) => [item.type, item.name, item.ownerTeamId ?? "Neutral", String(item.controlStrength)])}
        />
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-white/10 bg-panel/80">
      <div className="border-b border-white/10 px-4 py-3">
        <h2 className="font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-white/5 text-slate-400">
          <tr>{headers.map((header) => <th key={header} className="px-4 py-3">{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((row, index) => (
            <tr key={index} className="border-t border-white/10">
              {row.map((cell, cellIndex) => <td key={`${index}-${cellIndex}`} className="px-4 py-3 font-mono text-xs">{cell}</td>)}
            </tr>
          )) : (
            <tr className="border-t border-white/10">
              <td className="px-4 py-5 text-slate-400" colSpan={headers.length}>No API records yet.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
