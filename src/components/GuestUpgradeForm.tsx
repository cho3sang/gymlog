"use client";

import { useActionState } from "react";
import { upgradeGuestAccount } from "@/actions/auth";
import AuthFields from "@/components/AuthFields";
import FormSubmitButton from "@/components/FormSubmitButton";

export default function GuestUpgradeForm() {
  const [error, action] = useActionState(upgradeGuestAccount, undefined);

  return (
    <form action={action} className="card space-y-4 p-4">
      <input type="hidden" name="redirectTo" value="/dashboard" />
      <AuthFields
        idPrefix="upgrade"
        withName
        passwordAutoComplete="new-password"
      />
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <FormSubmitButton
        label="Create account and keep my data"
        pendingLabel="Saving…"
      />
    </form>
  );
}
