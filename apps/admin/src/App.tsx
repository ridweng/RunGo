import { useMemo, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./components/Shell";
import { tokenStore } from "./lib/api";
import { DashboardPage } from "./pages/DashboardPage";
import { DatabasePage } from "./pages/DatabasePage";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { LoginPage } from "./pages/LoginPage";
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
        <Route path="/users" element={<UsersPage />} />
        <Route path="/users/:id" element={<UserDetailPage />} />
        <Route path="/database" element={<DatabasePage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
      </Route>
    </Routes>
  );
}
