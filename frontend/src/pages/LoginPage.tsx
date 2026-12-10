import { useState, type SubmitEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { errorMessage } from "../api/errorMessages";
import { useLogin, useProfile } from "../auth/useAuth";

export function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { data: profile } = useProfile();
  const loginMutation = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/map";

  if (profile) {
    return <Navigate to={from} replace />;
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    loginMutation.mutate(
      { username, password },
      { onSuccess: () => navigate(from, { replace: true }) },
    );
  }

  return (
    <main className="page-center">
      <div className="card">
        <h1 className="mb-4 text-2xl font-semibold">Log in</h1>
        <form onSubmit={handleSubmit} className="form-stack">
          <label className="field">
            Username
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </label>
          <label className="field">
            Password
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          {loginMutation.isError && (
            <p role="alert" className="alert-error">
              {errorMessage(loginMutation.error)}
            </p>
          )}
          <button
            type="submit"
            className="btn-primary"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? "Logging in…" : "Log in"}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-gray-600">
          No account?{" "}
          <Link to="/register" className="link">
            Register
          </Link>
        </p>
      </div>
    </main>
  );
}
