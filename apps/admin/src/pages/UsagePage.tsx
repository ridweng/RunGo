import { useQuery } from "@tanstack/react-query";
import { ChartPanel } from "../components/ChartPanel";
import { adminApi } from "../lib/api";

export function UsagePage() {
  const byCountry = useQuery({ queryKey: ["usage-country"], queryFn: adminApi.usageByCountry });
  const byCity = useQuery({ queryKey: ["usage-city"], queryFn: adminApi.usageByCity });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-acid">Usage</p>
        <h1 className="text-3xl font-semibold">Country and city distribution</h1>
      </header>
      <section className="grid gap-4 xl:grid-cols-2">
        <ChartPanel title="Usage by country" data={byCountry.data ?? []} color="#38BDF8" />
        <ChartPanel title="Usage by city" data={byCity.data ?? []} color="#B9F227" />
      </section>
    </div>
  );
}

