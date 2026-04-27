import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import type { UsageMetricDto } from "@rungo/types";

export function ChartPanel({ title, data, color }: { title: string; data: UsageMetricDto[]; color: string }) {
  return (
    <section className="rounded-lg border border-white/10 bg-panel/80 p-4">
      <h2 className="mb-4 text-base font-semibold">{title}</h2>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.18)" />
            <XAxis dataKey="label" stroke="#94A3B8" tickLine={false} axisLine={false} />
            <YAxis stroke="#94A3B8" tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,.04)" }}
              contentStyle={{ background: "#111827", border: "1px solid rgba(255,255,255,.1)", borderRadius: 8 }}
            />
            <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
