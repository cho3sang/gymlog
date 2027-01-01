import Link from "next/link";
import { redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import StartPlanForm from "@/components/StartPlanForm";
import { getCurrentViewer } from "@/lib/current-user";
import { getActiveSession } from "@/lib/queries";

export const metadata = { title: "Workout in progress" };

export default async function StartPlanPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string; planId?: string }>;
}) {
  if (!(await getCurrentViewer())) redirect("/");

  const { slug, planId } = await searchParams;
  const active = await getActiveSession();
  if (!active || (!slug && !planId)) redirect("/plans");

  const { exercises, sets } = active._count;

  return (
    <main className="max-w-md space-y-3">
      <PageHeader
        title="Workout in progress"
        subtitle={`${active.name ?? "Your workout"} is still open with ${exercises} exercise${
          exercises === 1 ? "" : "s"
        } and ${sets} set${sets === 1 ? "" : "s"} logged.`}
      />
      <Link href="/log" className="btn-primary w-full">
        Go back to it
      </Link>
      <StartPlanForm
        slug={slug}
        planId={planId}
        onConflict="add"
        label="Add the plan's exercises to it"
        pendingLabel="Adding…"
        className="btn-secondary w-full"
      />
      <StartPlanForm
        slug={slug}
        planId={planId}
        onConflict="replace"
        label="Discard it and start the plan"
        className="btn-danger w-full"
      />
    </main>
  );
}
