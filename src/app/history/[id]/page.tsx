import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import { getCurrentViewer } from "@/lib/current-user";
import { getSessionDetails } from "@/lib/queries";
import { getRequestTimeZone } from "@/lib/request-time-zone";
import { formatVolume, totalVolume } from "@/lib/strength";
import { formatDate, formatTime } from "@/lib/time";

export const metadata = { title: "Workout" };

export default async function HistoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await getCurrentViewer())) redirect("/");

  const { id } = await params;
  const [session, timeZone] = await Promise.all([
    getSessionDetails(id),
    getRequestTimeZone(),
  ]);

  if (!session) notFound();

  return (
    <main className="space-y-3">
      <Link href="/history" className="inline-block py-1 text-sm text-brand">
        ← History
      </Link>
      <PageHeader
        title={session.name ?? "Workout"}
        subtitle={`${formatDate(session.date, timeZone, { long: true })} at ${formatTime(
          session.date,
          timeZone,
        )}`}
      />

      <div className="grid grid-cols-3 gap-2">
        <StatCard label="Exercises" value={session.exercises.length} />
        <StatCard label="Sets" value={session.sets.length} />
        <StatCard
          label="Volume"
          value={formatVolume(totalVolume(session.sets))}
        />
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-2">
        {session.exercises.map((entry) => {
          const sets = session.sets.filter(
            (set) => set.exerciseId === entry.exerciseId,
          );

          return (
            <section key={entry.id} className="card p-4">
              <h2 className="font-semibold">{entry.exercise.name}</h2>
              {entry.notes && (
                <p className="mt-1 text-sm text-[#c4c4c4]">{entry.notes}</p>
              )}
              {sets.length > 0 ? (
                <table className="mt-3 w-full text-sm">
                  <thead>
                    <tr className="text-xs text-muted">
                      <th className="py-1 text-left font-medium">Set</th>
                      <th className="py-1 text-right font-medium">kg</th>
                      <th className="py-1 text-right font-medium">Reps</th>
                      <th className="py-1 text-right font-medium">Volume</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {sets.map((set, index) => (
                      <tr key={set.id} className="border-t border-line">
                        <td className="py-2 text-muted">{index + 1}</td>
                        <td className="py-2 text-right">{set.weight}</td>
                        <td className="py-2 text-right">{set.reps}</td>
                        <td className="py-2 text-right">
                          {Math.round(set.weight * set.reps)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="mt-2 text-sm text-muted">No sets logged.</p>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
