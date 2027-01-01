"use client";

import { useState, type FormEvent } from "react";
import { addSet, deleteSet, saveExerciseNotes } from "@/actions/workout";
import ExerciseVisual from "@/components/ExerciseVisual";
import { estimateOneRepMax } from "@/lib/strength";
import { formatDaysAgo } from "@/lib/time";
import type { SetRow, WorkoutExercise } from "./types";

const OFFLINE = "Check your connection and try again.";

export default function ExerciseCard({
  sessionId,
  exercise,
  sets,
  timeZone,
  onSetAdded,
  onSetRemoved,
}: {
  sessionId: string;
  exercise: WorkoutExercise;
  sets: SetRow[];
  timeZone: string;
  onSetAdded: (set: SetRow) => void;
  onSetRemoved: (id: string) => void;
}) {
  const { previous } = exercise;
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState(exercise.notes ?? "");
  const [notesStatus, setNotesStatus] = useState("");

  // The matching set from last time is the number to beat for the next one.
  const target = previous?.sets[Math.min(sets.length, previous.sets.length - 1)];

  // Only the best set of this workout can be a PR, and only against history.
  const bestToday = sets.reduce<SetRow | null>(
    (best, set) =>
      !best || estimateOneRepMax(set) > estimateOneRepMax(best) ? set : best,
    null
  );
  const isPersonalRecord = (set: SetRow) =>
    Boolean(previous) &&
    set.id === bestToday?.id &&
    estimateOneRepMax(set) > previous!.bestE1RM + 0.01;

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();

    // Blank fields mean "same as last time", as the placeholders show.
    const nextWeight = weight === "" ? target?.weight : Number(weight);
    const nextReps = reps === "" ? target?.reps : Number(reps);

    if (nextWeight === undefined || !(nextWeight >= 0)) {
      setError("Enter a weight. Use 0 for bodyweight.");
      return;
    }
    if (!Number.isInteger(nextReps) || nextReps! < 1) {
      setError("Enter at least 1 rep.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      onSetAdded(await addSet(sessionId, exercise.id, nextWeight, nextReps!));
      setReps("");
    } catch {
      setError(`That set was not saved. ${OFFLINE}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (set: SetRow) => {
    onSetRemoved(set.id);
    setError("");

    try {
      await deleteSet(set.id);
    } catch {
      onSetAdded(set);
      setError(`That set was not deleted. ${OFFLINE}`);
    }
  };

  const handleNotes = async () => {
    if (notes === (exercise.notes ?? "") && !notesStatus) return;
    setNotesStatus("Saving…");

    try {
      await saveExerciseNotes(exercise.sessionExerciseId, notes);
      setNotesStatus("Saved");
    } catch {
      setNotesStatus("Not saved");
    }
  };

  return (
    <section className="card p-4" aria-label={exercise.name}>
      <div className="flex items-center gap-3">
        <ExerciseVisual visualPath={exercise.visualPath} />
        <div className="min-w-0">
          <h2 className="font-semibold leading-tight">{exercise.name}</h2>
          <p className="mt-0.5 text-xs text-muted">
            {exercise.primaryMuscles.join(", ") || "Custom exercise"}
          </p>
        </div>
      </div>

      {previous && (
        <p className="mt-3 rounded-xl bg-raised px-3 py-2 text-sm">
          <span className="text-muted">
            Last time, {formatDaysAgo(previous.date, new Date(), timeZone)}:
          </span>{" "}
          {previous.sets.map((set) => `${set.weight}×${set.reps}`).join(", ")}
        </p>
      )}

      {sets.length > 0 && (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th className="w-10 py-1 text-left font-medium">Set</th>
              <th className="py-1 text-right font-medium">kg</th>
              <th className="py-1 text-right font-medium">Reps</th>
              <th className="w-24 py-1">
                <span className="sr-only">Record and delete</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sets.map((set, index) => (
              <tr key={set.id} className="border-t border-line">
                <td className="py-1 font-mono text-muted">{index + 1}</td>
                <td className="py-1 text-right font-mono">{set.weight}</td>
                <td className="py-1 text-right font-mono">{set.reps}</td>
                <td className="py-1 text-right">
                  {isPersonalRecord(set) && (
                    <span className="rounded bg-brand px-1.5 py-0.5 text-xs font-semibold text-black">
                      PR
                    </span>
                  )}
                  <button
                    onClick={() => handleDelete(set)}
                    aria-label={`Delete set ${index + 1}`}
                    className="ml-1 h-9 w-9 rounded-lg text-lg text-muted hover:text-red-400"
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <form onSubmit={handleAdd} noValidate className="mt-3 flex items-end gap-2">
        <div className="flex-1">
          <label
            htmlFor={`weight-${exercise.id}`}
            className="mb-1 block text-xs text-muted"
          >
            Weight (kg)
          </label>
          <input
            id={`weight-${exercise.id}`}
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            placeholder={String(target?.weight ?? 0)}
            className="field px-3 py-2.5 font-mono"
          />
        </div>
        <div className="flex-1">
          <label
            htmlFor={`reps-${exercise.id}`}
            className="mb-1 block text-xs text-muted"
          >
            Reps
          </label>
          <input
            id={`reps-${exercise.id}`}
            type="number"
            inputMode="numeric"
            min="1"
            value={reps}
            onChange={(event) => setReps(event.target.value)}
            placeholder={String(target?.reps ?? 0)}
            className="field px-3 py-2.5 font-mono"
          />
        </div>
        <button type="submit" disabled={saving} className="btn-primary h-[46px]">
          {saving ? "Saving" : "Log set"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}

      <details className="mt-3" open={Boolean(exercise.notes)}>
        <summary className="cursor-pointer py-1 text-sm text-muted">
          Notes and cues
        </summary>
        {exercise.coachingCues.length > 0 && (
          <p className="mt-1 text-sm text-[#c4c4c4]">
            {exercise.coachingCues.join(". ")}.
          </p>
        )}
        <textarea
          aria-label={`Notes for ${exercise.name}`}
          value={notes}
          maxLength={1000}
          onChange={(event) => {
            setNotes(event.target.value);
            setNotesStatus("Unsaved");
          }}
          onBlur={handleNotes}
          placeholder="Seat height, grip, how it felt"
          rows={2}
          className="field mt-2 resize-none"
        />
        <p role="status" className="h-4 text-xs text-muted">
          {notesStatus}
        </p>
      </details>
    </section>
  );
}
