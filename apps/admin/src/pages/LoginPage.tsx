import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { adminApi, tokenStore } from "../lib/api";

export function LoginPage({ onLogin }: { onLogin: () => void }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@rungo.local");
  const [password, setPassword] = useState("ChangeMe123!");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await adminApi.login(email, password);
      tokenStore.set(result);
      onLogin();
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-lg border border-white/10 bg-panel/90 p-6 shadow-glow backdrop-blur">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-lg bg-acid text-ink">
            <LockKeyhole />
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.22em] text-slate-400">Admin access</p>
            <h1 className="text-2xl font-semibold">RunGo Control Room</h1>
          </div>
        </div>
        <label className="mb-4 block">
          <span className="mb-2 block text-sm text-slate-300">Email</span>
          <input className="w-full rounded-lg border border-white/10 bg-ink px-3 py-3 outline-none focus:border-pulse" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="mb-4 block">
          <span className="mb-2 block text-sm text-slate-300">Password</span>
          <input
            type="password"
            className="w-full rounded-lg border border-white/10 bg-ink px-3 py-3 outline-none focus:border-pulse"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error ? <p className="mb-4 rounded-lg border border-flare/30 bg-flare/10 px-3 py-2 text-sm text-flare">{error}</p> : null}
        <button disabled={loading} className="w-full rounded-lg bg-acid px-4 py-3 font-semibold text-ink transition hover:brightness-110 disabled:opacity-60">
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
