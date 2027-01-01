import Link from "next/link";
import { redirect } from "next/navigation";
import { startWorkout } from "@/actions/workout";
import FormSubmitButton from "@/components/FormSubmitButton";
import PageHeader from "@/components/PageHeader";
import { getCurrentViewer } from "@/lib/current-user";
import {
  getActiveSession,
  getActiveWorkout,
  listAllExercises,
} from "@/lib/queries";
import { getRequestTimeZone } from "@/lib/request-time-zone";
import { formatTime } from "@/lib/time";
import ActiveWorkout from "./ActiveWorkout";

export const metadata = { title: "Log" };

export default async function LogPage() {
  if (!(await getCurrentViewer())) redirect("/");

  const session = await getActiveSession();

  if (!session) {
    return (
      <main className="max-w-md space-y-3">
        <PageHeader title="Log" subtitle="No workout in progress." />
        <form action={startWorkout}>
          <FormSubmitButton
            label="Start empty workout"
            pendingLabel="Starting…"
            className="btn-primary w-full py-4 text-base"
          />
        </form>
        <Link href="/plans" className="btn-secondary w-full">
          Choose a plan
        </Link>
      </main>
    );
  }

  const [workout, library, timeZone] = await Promise.all([
    getActiveWorkout(session.id),
    listAllExercises(),
    getRequestTimeZone(),
  ]);

  return (
    <main>
      <PageHeader
        title={session.name ?? "Workout"}
        subtitle={`Started at ${formatTime(session.date, timeZone)}`}
      />
      <ActiveWorkout
        key={session.id}
        sessionId={session.id}
        initialExercises={workout.exercises}
        initialSets={workout.sets}
        library={library}
        timeZone={timeZone}
      />
    </main>
  );
}
