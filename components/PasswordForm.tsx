"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function PasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<
    { kind: "ok" | "error"; message: string } | null
  >(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setStatus({ kind: "error", message: "Use at least 8 characters." });
      return;
    }
    if (password !== confirm) {
      setStatus({ kind: "error", message: "Passwords don't match." });
      return;
    }
    setBusy(true);
    setStatus(null);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setStatus({ kind: "error", message: error.message });
    } else {
      setStatus({ kind: "ok", message: "Password updated." });
      setPassword("");
      setConfirm("");
    }
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-4 p-5">
      <h2 className="text-sm font-extrabold uppercase tracking-wide text-ink-soft">
        Change password
      </h2>
      {status ? (
        <p
          className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
            status.kind === "ok"
              ? "bg-rag-green-soft text-rag-green"
              : "bg-rag-red-soft text-rag-red"
          }`}
        >
          {status.message}
        </p>
      ) : null}
      <div>
        <label className="label">New password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          required
          className="input"
        />
      </div>
      <div>
        <label className="label">Confirm new password</label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
          className="input"
        />
      </div>
      <button disabled={busy} className="btn-primary self-start">
        {busy ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
