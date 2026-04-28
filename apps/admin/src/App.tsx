import { useMemo, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./components/Shell";
import { tokenStore } from "./lib/api";
import { DashboardPage } from "./pages/DashboardPage";
import { DatabasePage } from "./pages/DatabasePage";
import { ActivationsPage } from "./pages/ActivationsPage";
import { ConquestsPage } from "./pages/ConquestsPage";
import { HealthOpsPage } from "./pages/HealthOpsPage";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { LoginPage } from "./pages/LoginPage";
import { RunsPage } from "./pages/RunsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TerritoryPage } from "./pages/TerritoryPage";
import { UsagePage } from "./pages/UsagePage";
import { UserDetailPage } from "./pages/UserDetailPage";
import { UsersPage } from "./pages/UsersPage";

function Protected({ children }: { children: JSX.Element }) {
  const hasToken = Boolean(tokenStore.access());
  return hasToken ? children : <Navigate to="/login" replace />;
}

export function App() {
  const [authVersion, setAuthVersion] = useState(0);
  const shell = useMemo(
    () => (
      <Protected>
        <Shell />
      </Protected>
    ),
    [authVersion],
  );

  return (
    <Routes>
      <Route path="/login" element={<LoginPage onLogin={() => setAuthVersion((value) => value + 1)} />} />
      <Route element={shell}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/activations" element={<ActivationsPage />} />
        <Route path="/usage" element={<UsagePage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/users/:id" element={<UserDetailPage />} />
        <Route path="/runs" element={<RunsPage />} />
        <Route path="/conquests" element={<ConquestsPage />} />
        <Route path="/territory" element={<TerritoryPage />} />
        <Route path="/database" element={<DatabasePage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/health" element={<HealthOpsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
