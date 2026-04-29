import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { adminApi } from "../lib/api";

export function UserDetailPage() {
  const { id } = useParams();
  const user = useQuery({ queryKey: ["user", id], queryFn: () => adminApi.user(id ?? ""), enabled: Boolean(id) });

  if (user.isLoading) return <p className="text-slate-300">Loading user...</p>;
  if (!user.data) return <p className="text-flare">User not found.</p>;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-pulse">User detail</p>
        <h1 className="text-3xl font-semibold">{user.data.username}</h1>
      </header>
      <section className="grid gap-4 md:grid-cols-2">
        {[
          ["Email", user.data.email],
          ["Role", user.data.role],
          ["City", user.data.city],
          ["Country", user.data.country],
          ["Team ID", user.data.teamId ?? "No team"],
          ["Status", user.data.isActive ? "Active" : "Inactive"],
          ["Dev GPS simulator", user.data.canUseDevGpsSimulator ? "Allowed" : "No"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-white/10 bg-panel/80 p-4">
            <p className="text-sm text-slate-400">{label}</p>
            <p className="mt-2 font-medium">{value}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
