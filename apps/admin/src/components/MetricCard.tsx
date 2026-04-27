import type { LucideIcon } from "lucide-react";

type Props = {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: "cyan" | "lime" | "rose" | "violet";
};

const tones = {
  cyan: "from-pulse/25 to-pulse/5 text-pulse",
  lime: "from-acid/25 to-acid/5 text-acid",
  rose: "from-flare/25 to-flare/5 text-flare",
  violet: "from-violet-400/25 to-violet-400/5 text-violet-300",
};

export function MetricCard({ label, value, icon: Icon, tone = "cyan" }: Props) {
  return (
    <div className="rounded-lg border border-white/10 bg-panel/80 p-4 shadow-glow backdrop-blur">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-normal">{value}</p>
        </div>
        <div className={`grid h-12 w-12 place-items-center rounded-lg bg-gradient-to-br ${tones[tone]}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}
