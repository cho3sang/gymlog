import Link from "next/link";
import { redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { getCurrentViewer } from "@/lib/current-user";
import { listFinishedSessions } from "@/lib/queries";
import { getRequestTimeZone } from "@/lib/request-time-zone";
import { formatVolume, totalVolume } from "@/lib/strength";
import { formatDate, formatTime } from "@/lib/time";

export const metadata = { title: "History" };

export default async function HistoryPage() {
  if (!(await getCurrentViewer())) redirect("/");

  const [sessions, timeZone] = await Promise.all([
    listFinishedSessions(),
    getRequestTimeZone(),
  ]);

  return (
    <main>
      <PageHeader
        title="History"
        subtitle={`${sessions.length} completed workout${
          sessions.length === 1 ? "" : "s"
        }`}
      />

      {sessions.length === 0 ? (
        <div className="card space-y-4 p-8 text-center">
          <p className="text-sm text-muted">Finished workouts show up here.</p>
          <Link href="/log" className="btn-primary">
            Start a workout
          </Link>
        </div>
      ) : (
        <ul className="grid gap-2 lg:grid-cols-2 lg:gap-3">
          {sessions.map((session) => (
            <li key={session.id}>
              <Link
                href={`/history/${session.id}`}
                className="card flex items-center justify-between gap-4 p-4 hover:border-[#3d3d3d]"
              >
                <div>
                  <p className="font-display text-2xl leading-none">
                    {session.name ?? "Workout"}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(session.date, timeZone, { long: true })} ·{" "}
                    {formatTime(session.date, timeZone)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm">
                    {formatVolume(totalVolume(session.sets))}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {session._count.exercises} exercises · {session.sets.length}{" "}
                    sets
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
