import { redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { getCurrentViewer } from "@/lib/current-user";
import { listExercisesWithHistory } from "@/lib/queries";
import ProgressClient from "./ProgressClient";

export const metadata = { title: "Progress" };

export default async function ProgressPage() {
  if (!(await getCurrentViewer())) redirect("/");

  const exercises = await listExercisesWithHistory();

  return (
    <main>
      <PageHeader title="Progress" subtitle="Strength over time, by exercise." />
      {exercises.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          Finish a workout to start tracking PRs and estimated 1RM.
        </p>
      ) : (
        <ProgressClient exercises={exercises} />
      )}
    </main>
  );
}
