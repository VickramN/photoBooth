import { useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError } from "../api/client";
import { errorMessage } from "../api/errorMessages";
import { useLogin, useRegister } from "../auth/useAuth";

const USERNAME_PATTERN = "[A-Za-z0-9._\\-]+";

const FIELD_HINTS: Record<string, string> = {
  username:
    "3 to 50 characters: letters, numbers, dots, dashes or underscores.",
  password: "8 to 72 characters.",
};

export function RegisterForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const registerMutation = useRegister();
  const loginMutation = useLogin();
  const navigate = useNavigate();

  const serverFields =
    registerMutation.error instanceof ApiError
      ? (registerMutation.error.fields ?? {})
      : {};
  const isPending = registerMutation.isPending || loginMutation.isPending;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmPassword) {
      setMismatch(true);
      return;
    }
    setMismatch(false);
    registerMutation.mutate(
      { username, password },
      {
        onSuccess: () =>
          loginMutation.mutate(
            { username, password },
            {
              onSuccess: () => navigate("/map", { replace: true }),
              onError: () => navigate("/login", { replace: true }),
            },
          ),
      },
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="form-stack">
        <label className="field">
          Username
          <input
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
            minLength={3}
            maxLength={50}
            pattern={USERNAME_PATTERN}
            aria-invalid={"username" in serverFields}
          />
        </label>
        <small className="hint -mt-3">{FIELD_HINTS.username}</small>

        <label className="field">
          Password
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            aria-invalid={"password" in serverFields}
          />
        </label>
        <small className="hint -mt-3">{FIELD_HINTS.password}</small>

        <label className="field">
          Confirm password
          <input
            className="input"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            required
            aria-invalid={mismatch}
          />
        </label>

        {mismatch && (
          <p role="alert" className="alert-error">
            Passwords don't match.
          </p>
        )}
        {registerMutation.isError && (
          <p role="alert" className="alert-error">
            {errorMessage(registerMutation.error)}
          </p>
        )}

        <button type="submit" className="btn-primary" disabled={isPending}>
          {isPending ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-600">
        Already have an account?{" "}
        <Link to="/login" className="link">
          Log in
        </Link>
      </p>
    </>
  );
}
