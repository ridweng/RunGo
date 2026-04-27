import { FormEvent, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { adminApi } from "../lib/api";

export function UsersPage() {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [page, setPage] = useState(1);
  const params = useMemo(() => {
    const search = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (query) search.set("query", query);
    if (city) search.set("city", city);
    return search;
  }, [city, page, query]);
  const users = useQuery({ queryKey: ["users", params.toString()], queryFn: () => adminApi.users(params) });

  function submit(event: FormEvent) {
    event.preventDefault();
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm uppercase tracking-[0.22em] text-pulse">Identity</p>
        <h1 className="text-3xl font-semibold">Users</h1>
      </header>
      <form onSubmit={submit} className="grid gap-3 rounded-lg border border-white/10 bg-panel/80 p-4 md:grid-cols-[1fr_220px_auto]">
        <label className="relative">
          <Search className="absolute left-3 top-3 text-slate-500" size={18} />
          <input
            className="w-full rounded-lg border border-white/10 bg-ink py-3 pl-10 pr-3 outline-none focus:border-pulse"
            placeholder="Search email or username"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <input
          className="rounded-lg border border-white/10 bg-ink px-3 py-3 outline-none focus:border-pulse"
          placeholder="City"
          value={city}
          onChange={(event) => setCity(event.target.value)}
        />
        <button className="rounded-lg bg-acid px-5 py-3 font-semibold text-ink">Search</button>
      </form>

      <section className="overflow-hidden rounded-lg border border-white/10 bg-panel/80">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-white/5 text-slate-400">
              <tr>
                <th className="px-4 py-3">User</th>
                <th>Role</th>
                <th>City</th>
                <th>Country</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {users.data?.data.map((user) => (
                <tr key={user.id} className="border-t border-white/10">
                  <td className="px-4 py-3">
                    <Link to={`/users/${user.id}`} className="font-medium text-white hover:text-acid">
                      {user.username}
                    </Link>
                    <p className="text-xs text-slate-400">{user.email}</p>
                  </td>
                  <td>{user.role}</td>
                  <td>{user.city}</td>
                  <td>{user.country}</td>
                  <td>
                    <span className={`rounded-full px-2 py-1 text-xs ${user.isActive ? "bg-acid/15 text-acid" : "bg-flare/15 text-flare"}`}>
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-sm text-slate-300">
          <span>{users.data ? `${users.data.total} users` : "Loading..."}</span>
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
