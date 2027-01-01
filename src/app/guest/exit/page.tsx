import Link from "next/link";
import { redirect } from "next/navigation";
import { discardGuestSession } from "@/actions/auth";
import FormSubmitButton from "@/components/FormSubmitButton";
import PageHeader from "@/components/PageHeader";
import { getCurrentViewer } from "@/lib/current-user";

export const metadata = { title: "Sign out" };

export default async function GuestExitPage() {
  const viewer = await getCurrentViewer();
  if (!viewer) redirect("/");
  if (!viewer.isGuest) redirect("/dashboard");

  return (
    <main className="space-y-3 max-w-md">
      <PageHeader
        title="Sign out?"
        subtitle="Signing out deletes this guest session, including its workouts, plans, and custom exercises."
      />
      <Link href="/guest/upgrade" className="btn-primary w-full">
        Keep my data with an account
      </Link>
      <form action={discardGuestSession}>
        <FormSubmitButton
          label="Sign out and delete data"
          pendingLabel="Deleting…"
          className="btn-danger w-full"
        />
      </form>
      <Link href="/dashboard" className="btn w-full text-muted">
        Cancel
      </Link>
    </main>
  );
}
