import Link from "next/link";
import { redirect } from "next/navigation";
import GuestUpgradeForm from "@/components/GuestUpgradeForm";
import PageHeader from "@/components/PageHeader";
import { getCurrentViewer } from "@/lib/current-user";

export const metadata = { title: "Save your data" };

export default async function GuestUpgradePage() {
  const viewer = await getCurrentViewer();
  if (!viewer) redirect("/");
  if (!viewer.isGuest) redirect("/dashboard");

  return (
    <main className="space-y-4 max-w-md">
      <PageHeader
        title="Save your data"
        subtitle="Turn this guest session into an account. Your workouts, plans, and custom exercises come with you."
      />
      <GuestUpgradeForm />
      <Link href="/dashboard" className="btn w-full text-muted">
        Not now
      </Link>
    </main>
  );
}
