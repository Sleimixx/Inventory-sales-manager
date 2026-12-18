"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type LoginState } from "./actions";
import AuthShell from "@/components/AuthShell";

const initial: LoginState = {};

export default function LoginPage() {
  const [state, action, pending] = useActionState(loginAction, initial);
  return (
    <AuthShell title="Sign in" subtitle="Welcome back. Pick up where you left off.">
      <form action={action} className="flex flex-col gap-4">
        <label className="field">
          Username
          <input name="username" required autoComplete="username" className="input" />
        </label>
        <label className="field">
          Password
          <input name="password" type="password" required autoComplete="current-password" className="input" />
        </label>
        {state.error && <p role="alert" className="msg-error">{state.error}</p>}
        <button disabled={pending} className="btn-primary w-full">
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="text-sm text-muted">
        No account? <Link href="/signup" className="link">Create one</Link>
      </p>
    </AuthShell>
  );
}
