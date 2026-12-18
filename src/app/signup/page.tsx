"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signupAction, type SignupState } from "./actions";
import AuthShell from "@/components/AuthShell";

const initial: SignupState = {};

export default function SignupPage() {
  const [state, action, pending] = useActionState(signupAction, initial);
  return (
    <AuthShell title="Create your account" subtitle="Track stock, production and sales for your shop.">
      <form action={action} className="flex flex-col gap-4">
        <label className="field">
          Shop name
          <input name="shopName" required autoComplete="organization" className="input" />
          <span className="hint">What the business is called.</span>
        </label>
        <label className="field">
          Username
          <input name="username" required autoComplete="username" className="input" />
          <span className="hint">3–32 characters: lowercase letters, digits, dots or underscores.</span>
        </label>
        <label className="field">
          Email
          <input name="email" type="email" required autoComplete="email" className="input" />
        </label>
        <label className="field">
          Password
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
          <span className="hint">At least 8 characters.</span>
        </label>
        {state.error && <p role="alert" className="msg-error">{state.error}</p>}
        <button disabled={pending} className="btn-primary w-full">
          {pending ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="text-sm text-muted">
        Have an account? <Link href="/login" className="link">Sign in</Link>
      </p>
    </AuthShell>
  );
}
