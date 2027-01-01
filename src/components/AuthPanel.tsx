"use client";

import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { authenticate, continueAsGuest, registerAccount } from "@/actions/auth";
import AuthFields from "@/components/AuthFields";
import FormSubmitButton from "@/components/FormSubmitButton";

function FormError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="text-sm text-red-400">
      {message}
    </p>
  ) : null;
}

export default function AuthPanel() {
  const callbackUrl = useSearchParams().get("callbackUrl") || "/dashboard";
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginError, loginAction] = useActionState(authenticate, undefined);
  const [signupError, signupAction] = useActionState(registerAccount, undefined);
  const [demoError, demoAction] = useActionState(continueAsGuest, undefined);
  const [guestError, guestAction] = useActionState(continueAsGuest, undefined);

  const isLogin = mode === "login";

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <form action={demoAction} className="space-y-2">
          <input type="hidden" name="mode" value="demo" />
          <FormError message={demoError} />
          <FormSubmitButton
            label="Try the demo"
            pendingLabel="Setting up your demo…"
            className="btn-primary w-full py-4 text-base"
          />
        </form>
        <p className="text-center text-xs text-muted">
          No sign-up. Opens with six weeks of sample workouts.
        </p>
      </section>

      <section className="card p-4">
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-black p-1">
          {(["login", "signup"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              onClick={() => setMode(item)}
              className={`min-h-10 rounded-lg text-sm font-semibold ${
                mode === item ? "bg-[#2a2a2a] text-white" : "text-muted"
              }`}
            >
              {item === "login" ? "Log in" : "Create account"}
            </button>
          ))}
        </div>

        <form
          key={mode}
          action={isLogin ? loginAction : signupAction}
          className="space-y-4"
        >
          <input type="hidden" name="redirectTo" value={callbackUrl} />
          <AuthFields
            idPrefix={mode}
            withName={!isLogin}
            passwordAutoComplete={isLogin ? "current-password" : "new-password"}
          />
          <FormError message={isLogin ? loginError : signupError} />
          <FormSubmitButton
            label={isLogin ? "Log in" : "Create account"}
            pendingLabel={isLogin ? "Logging in…" : "Creating account…"}
            className="btn-secondary w-full"
          />
        </form>
      </section>

      <form action={guestAction} className="text-center">
        <input type="hidden" name="mode" value="empty" />
        <FormError message={guestError} />
        <FormSubmitButton
          label="Or start as a guest with an empty log"
          pendingLabel="Starting…"
          className="btn text-muted underline underline-offset-4 hover:text-white"
        />
      </form>
    </div>
  );
}
