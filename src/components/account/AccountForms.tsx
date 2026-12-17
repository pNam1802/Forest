"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction, signInAction, type FormState } from "@/app/account/actions";
import { PASSWORD_MIN } from "@/lib/password";

function ErrorBox({ state }: { state: FormState }) {
  if (!state.error) return null;
  return (
    <div className="notice notice-error" role="alert" id="form-error">
      {state.error}
    </div>
  );
}

const withNext = (path: string, next?: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

export function SignInForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signInAction, {});
  return (
    <form action={action} className="stack" noValidate>
      <ErrorBox state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.email}
          aria-describedby={state.error ? "form-error" : undefined}
          autoFocus
        />
      </div>
      <div>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="small muted" style={{ margin: 0 }}>
        New here? <Link href={withNext("/account/register", next)}>Create an account</Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(registerAction, {});
  return (
    <form action={action} className="stack" noValidate>
      <ErrorBox state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state.email} autoFocus />
      </div>
      <div>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={PASSWORD_MIN}
          autoComplete="new-password"
          aria-describedby="password-hint"
        />
        <p id="password-hint" className="hint">
          At least {PASSWORD_MIN} characters.
        </p>
      </div>
      <div>
        <label htmlFor="confirm">Repeat password</label>
        <input id="confirm" name="confirm" type="password" required autoComplete="new-password" />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="small muted" style={{ margin: 0 }}>
        Already have an account? <Link href={withNext("/account/sign-in", next)}>Sign in</Link>
      </p>
    </form>
  );
}
