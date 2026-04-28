import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Database } from "lucide-react";
import { adminApi } from "../lib/api";

export function DatabasePage() {
  const [selected, setSelected] = useState("User");
  const [page, setPage] = useState(1);
  const schemas = useQuery({ queryKey: ["schemas"], queryFn: adminApi.schemas });
  const tables = useQuery({ queryKey: ["tables"], queryFn: adminApi.tables });
  const columns = useQuery({ queryKey: ["columns", selected], queryFn: () => adminApi.tableColumns(selected), enabled: Boolean(selected) });
  const table = useQuery({ queryKey: ["table", selected, page], queryFn: () => adminApi.table(selected, page, 25), enabled: Boolean(selected) });
  const selectedSchema = schemas.data?.find((schema) => schema.name === selected);

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-lg bg-pulse/15 text-pulse">
          <Database />
        </div>
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-pulse">Schema explorer</p>
          <h1 className="text-3xl font-semibold">Database</h1>
        </div>
      </header>
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <aside className="rounded-lg border border-white/10 bg-panel/80 p-3">
          {(tables.data ?? []).map((tableName) => (
            <button
              key={tableName}
              className={`mb-2 block w-full rounded-lg px-3 py-2 text-left text-sm ${selected === tableName ? "bg-white text-ink" : "text-slate-300 hover:bg-white/10"}`}
              onClick={() => {
                setSelected(tableName);
                setPage(1);
              }}
            >
              {tableName}
            </button>
          ))}
        </aside>
        <section className="space-y-4">
          <div className="rounded-lg border border-white/10 bg-panel/80 p-4">
            <h2 className="mb-3 text-lg font-semibold">{selected} fields</h2>
            <div className="grid gap-2 md:grid-cols-2">
              {(columns.data ?? selectedSchema?.fields ?? []).map((field) => (
                <div key={field.name} className="rounded-lg bg-ink px-3 py-2 text-sm">
                  <span className="font-medium">{field.name}</span>
                  <span className="ml-2 text-slate-400">{field.type}</span>
                  {"redacted" in field && field.redacted ? <span className="ml-2 text-flare">redacted</span> : null}
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-panel/80 p-4">
            <h2 className="mb-3 text-lg font-semibold">Rows</h2>
            <pre className="max-h-[520px] overflow-auto rounded-lg bg-ink p-4 text-xs text-slate-300">
              {JSON.stringify(table.data?.rows ?? [], null, 2)}
            </pre>
            <div className="mt-3 flex items-center justify-between text-sm text-slate-300">
              <span>{table.data ? `${table.data.total} rows` : "Loading..."}</span>
              <div className="flex gap-2">
                <button className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
                  Previous
                </button>
                <button className="rounded-lg border border-white/10 px-3 py-2" onClick={() => setPage((value) => value + 1)}>
                  Next
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
