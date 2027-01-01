"use client";

import { useEffect, useState } from "react";
import { getProgressForExercise } from "@/actions/workout";
import StatCard from "@/components/StatCard";
import type { ProgressSummary } from "@/lib/strength";
import TrendChart from "./TrendChart";

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "short", day: "numeric" });

const describe = (set: { weight: number; reps: number } | null) =>
  set ? `${set.weight}kg × ${set.reps}` : undefined;

export default function ProgressClient({
  exercises,
}: {
  exercises: { id: string; name: string }[];
}) {
  const [selectedId, setSelectedId] = useState(exercises[0].id);
  const [data, setData] = useState<ProgressSummary | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Ignore a slow response for an exercise that is no longer selected.
    let stale = false;
    setStatus("loading");

    getProgressForExercise(selectedId)
      .then((result) => {
        if (stale) return;
        setData(result);
        setStatus("ready");
      })
      .catch(() => {
        if (!stale) setStatus("error");
      });

    return () => {
      stale = true;
    };
  }, [selectedId, attempt]);

  const loaded = data?.metric === "e1rm";

  return (
    <div className="space-y-3">
      <label htmlFor="exercise" className="sr-only">
        Exercise
      </label>
      <select
        id="exercise"
        value={selectedId}
        onChange={(event) => setSelectedId(event.target.value)}
        className="field lg:max-w-sm"
      >
        {exercises.map((exercise) => (
          <option key={exercise.id} value={exercise.id}>
            {exercise.name}
          </option>
        ))}
      </select>

      {status === "error" && (
        <div role="alert" className="card space-y-3 p-6 text-center text-sm">
          <p>Could not load this exercise. Check your connection.</p>
          <button
            onClick={() => setAttempt((value) => value + 1)}
            className="btn-secondary"
          >
            Try again
          </button>
        </div>
      )}

      {status === "loading" && !data && (
        <div
          className="card h-64 animate-pulse"
          role="status"
          aria-label="Loading"
        />
      )}

      {status !== "error" && data && (
        <div
          className={`space-y-3 lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-3 lg:space-y-0 ${status === "loading" ? "opacity-50" : ""}`}
          aria-busy={status === "loading"}
        >
          <div className="space-y-3">
            <TrendChart
              key={selectedId}
              title={
                loaded
                  ? "Estimated 1RM, best set per workout"
                  : "Most reps in a set, per workout"
              }
              unit={loaded ? "kg" : " reps"}
              points={data.trend}
            />

            <div className="grid grid-cols-3 gap-2">
              <StatCard
                label="Best set"
                value={
                  loaded
                    ? `${data.bestSet?.weight ?? 0}kg`
                    : `${data.bestSet?.reps ?? 0} reps`
                }
                detail={loaded ? `× ${data.bestSet?.reps} reps` : "bodyweight"}
              />
              {loaded && (
                <>
                  <StatCard
                    accent
                    label="Best 1RM"
                    value={`${data.bestE1RM?.e1rm.toFixed(1)}kg`}
                    detail={describe(data.bestE1RM)}
                  />
                  <StatCard
                    label="30 days"
                    value={
                      data.bestE1RM30
                        ? `${data.bestE1RM30.e1rm.toFixed(1)}kg`
                        : "None"
                    }
                    detail={describe(data.bestE1RM30)}
                  />
                </>
              )}
            </div>
          </div>

          <section className="card p-4">
            <h2 className="eyebrow">Recent sets</h2>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="py-1 text-left font-medium">Date</th>
                  <th className="py-1 text-right font-medium">kg</th>
                  <th className="py-1 text-right font-medium">Reps</th>
                  {loaded && (
                    <th className="py-1 text-right font-medium">Est. 1RM</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {[...data.sets]
                  .reverse()
                  .slice(0, 20)
                  .map((set) => (
                    <tr key={set.id} className="border-t border-line font-mono">
                      <td className="py-2 font-sans text-muted">
                        {formatDate(set.date)}
                      </td>
                      <td className="py-2 text-right">{set.weight}</td>
                      <td className="py-2 text-right">{set.reps}</td>
                      {loaded && (
                        <td className="py-2 text-right">
                          {set.e1rm.toFixed(1)}
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
}
