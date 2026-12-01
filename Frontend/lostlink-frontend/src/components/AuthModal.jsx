import { useState } from "react";
import { api, setToken } from "../api";
import GoogleSignInButton from "./GoogleSignInButton";

export default function AuthModal({ initialMode = "login", onClose, onAuthed }) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const data =
        mode === "register"
          ? await api.post("/auth/register", form)
          : await api.post("/auth/login", {
              email: form.email,
              password: form.password,
            });

      setToken(data.token);
      onAuthed(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const registering = mode === "register";

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="claim-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" type="button" aria-label="Close" onClick={onClose}>
          ×
        </button>

        <p className="eyebrow">{registering ? "Join the community" : "Welcome back"}</p>
        <h2 id="auth-title">{registering ? "Create your account" : "Log in to LostLink"}</h2>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!registering}
            className={!registering ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={registering}
            className={registering ? "active" : ""}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Sign up
          </button>
        </div>

        <GoogleSignInButton onAuthed={onAuthed} onError={setError} />

        <form onSubmit={submit}>
          {registering && (
            <label className="form-field">
              <span>Full name *</span>
              <input
                name="fullName"
                value={form.fullName}
                onChange={update}
                autoComplete="name"
                required
              />
            </label>
          )}

          <label className="form-field">
            <span>Email address *</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={update}
              autoComplete="email"
              required
            />
          </label>

          <label className="form-field">
            <span>Password *</span>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={update}
              minLength={registering ? 6 : undefined}
              autoComplete={registering ? "new-password" : "current-password"}
              placeholder={registering ? "At least 6 characters" : ""}
              required
            />
          </label>

          {error && <p className="error-message">{error}</p>}

          <button className="button button-primary submit-button" type="submit" disabled={busy}>
            {busy ? "Please wait…" : registering ? "Create account" : "Log in"}
          </button>
        </form>
      </section>
    </div>
  );
}
