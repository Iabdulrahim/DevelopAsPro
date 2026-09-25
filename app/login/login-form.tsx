"use client";

import { useActionState } from "react";
import { AlertIcon, ArrowRightIcon } from "@/components/icons";
import { btn, input } from "@/components/ui";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ expired }: { expired: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, { error: null, username: "" });
  const message = state.error ?? (expired ? "Your session has expired. Please log in again — your work is saved." : null);

  return (
    <form action={action} className="space-y-4" noValidate>
      {message && (
        <p
          role="alert"
          className={`flex items-start gap-2 rounded-control border-2 p-3 text-sm font-medium ${
            state.error ? "border-danger text-danger" : "border-orange text-navy"
          }`}
        >
          <AlertIcon className="mt-0.5 size-4 shrink-0" />
          {message}
        </p>
      )}
      <div>
        <label htmlFor="username" className="mb-1.5 block text-sm font-bold">
          Username
        </label>
        <input
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.username}
          className={input}
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-bold">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
      </div>
      <button type="submit" disabled={pending} className={`${btn.primary} w-full`}>
        {pending ? "Signing in…" : "Log in"}
        {!pending && <ArrowRightIcon className="size-4" />}
      </button>
    </form>
  );
}
