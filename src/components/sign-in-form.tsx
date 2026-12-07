"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function SignInForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;
      setMessage("If your account has been invited, check your email for a secure sign-in link.");
    } catch {
      // Keep the response generic so the form does not reveal which emails have accounts.
      setMessage("If your account has been invited, check your email. Otherwise, ask your coach for access.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="sign-in-form" onSubmit={handleSubmit}>
      <label htmlFor="email">Invited member email</label>
      <div className="form-row">
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <button type="submit" disabled={busy}>
          {busy ? "Sending…" : "Send sign-in link"}
        </button>
      </div>
      <p className="form-message" aria-live="polite">{message}</p>
      <p className="fine-print">Private member access. Accounts are created by invitation only.</p>
    </form>
  );
}
