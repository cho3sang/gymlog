"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { discardSession, finishSession } from "@/actions/workout";
import ExerciseCard from "./ExerciseCard";
import ExercisePicker from "./ExercisePicker";
import type { LibraryExercise, SetRow, WorkoutExercise } from "./types";

export default function ActiveWorkout({
  sessionId,
  initialExercises,
  initialSets,
  library,
  timeZone,
}: {
  sessionId: string;
  initialExercises: WorkoutExercise[];
  initialSets: SetRow[];
  library: LibraryExercise[];
  timeZone: string;
}) {
  const router = useRouter();
  const [exercises, setExercises] = useState(initialExercises);
  const [sets, setSets] = useState(initialSets);
  const [pending, setPending] = useState<"finish" | "discard" | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [error, setError] = useState("");

  const addExercise = (exercise: WorkoutExercise) =>
    setExercises((current) =>
      current.some((item) => item.id === exercise.id)
        ? current
        : [...current, exercise],
    );

  const end = async (kind: "finish" | "discard") => {
    setPending(kind);
    setError("");

    try {
      if (kind === "finish") {
        await finishSession(sessionId);
        router.push(`/history/${sessionId}`);
      } else {
        await discardSession(sessionId);
        router.push("/dashboard");
      }
    } catch {
      setPending(null);
      setError(
        `Could not ${kind} the workout. Your sets are saved. Check your connection and try again.`,
      );
    }
  };

  return (
    <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-4 lg:space-y-0">
      <div className="space-y-3">
        {exercises.length === 0 && (
          <p className="card hidden p-12 text-center text-sm text-muted lg:block">
            Add your first exercise to start logging.
          </p>
        )}
        {exercises.map((exercise) => (
          <ExerciseCard
            key={exercise.id}
            sessionId={sessionId}
            exercise={exercise}
            timeZone={timeZone}
            sets={sets
              .filter((set) => set.exerciseId === exercise.id)
              .sort((a, b) => a.setNumber - b.setNumber)}
            onSetAdded={(set) => setSets((current) => [...current, set])}
            onSetRemoved={(id) =>
              setSets((current) => current.filter((set) => set.id !== id))
            }
          />
        ))}
      </div>

      <div className="space-y-3 lg:sticky lg:top-8">
        <ExercisePicker
          sessionId={sessionId}
          library={library.filter(
            (item) => !exercises.some((exercise) => exercise.id === item.id),
          )}
          onAdded={addExercise}
        />

        <div className="space-y-2 pt-2">
          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}
          <button
            onClick={() => end("finish")}
            disabled={pending !== null || sets.length === 0}
            className="btn-primary w-full py-4 text-base"
          >
            {pending === "finish" ? "Finishing…" : "Finish workout"}
          </button>
          {sets.length === 0 && (
            <p className="text-center text-xs text-muted">
              Log a set to finish this workout.
            </p>
          )}

          {confirmingDiscard ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setConfirmingDiscard(false)}
                disabled={pending !== null}
                className="btn-secondary"
              >
                Keep it
              </button>
              <button
                onClick={() => end("discard")}
                disabled={pending !== null}
                className="btn-danger"
              >
                {pending === "discard" ? "Discarding…" : "Yes, discard"}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmingDiscard(true)}
              disabled={pending !== null}
              className="btn w-full text-muted hover:text-[#ffb0b0]"
            >
              Discard workout
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
