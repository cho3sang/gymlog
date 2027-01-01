"use client";

import { useState, type FormEvent } from "react";
import { addCustomExercise, addExistingExercise } from "@/actions/workout";
import ExerciseVisual from "@/components/ExerciseVisual";
import type { LibraryExercise, WorkoutExercise } from "./types";

function matches(exercise: LibraryExercise, query: string) {
  return [
    exercise.name,
    exercise.category,
    exercise.equipment,
    ...exercise.primaryMuscles,
  ].some((value) => value?.toLowerCase().includes(query));
}

export default function ExercisePicker({
  sessionId,
  library,
  onAdded,
}: {
  sessionId: string;
  library: LibraryExercise[];
  onAdded: (exercise: WorkoutExercise) => void;
}) {
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  const name = search.trim();
  const query = name.toLowerCase();
  const results = query
    ? library.filter((exercise) => matches(exercise, query)).slice(0, 6)
    : [];
  const exact = library.find((exercise) => exercise.name.toLowerCase() === query);

  const add = async (request: () => Promise<WorkoutExercise>) => {
    setAdding(true);
    setError("");

    try {
      onAdded(await request());
      setSearch("");
    } catch {
      setError("Could not add that exercise. Check your connection and try again.");
    } finally {
      setAdding(false);
    }
  };

  const addExisting = (id: string) => add(() => addExistingExercise(sessionId, id));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name || adding) return;

    if (exact) addExisting(exact.id);
    else add(() => addCustomExercise(sessionId, name));
  };

  return (
    <section className="card p-4" aria-busy={adding}>
      <form onSubmit={handleSubmit}>
        <label htmlFor="exercise-search" className="font-semibold">
          Add an exercise
        </label>
        <input
          id="exercise-search"
          type="search"
          value={search}
          maxLength={80}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, muscle, or equipment"
          className="field mt-2"
        />
      </form>

      {!query && (
        <div className="mt-3 flex flex-wrap gap-2">
          {library.slice(0, 6).map((exercise) => (
            <button
              key={exercise.id}
              onClick={() => addExisting(exercise.id)}
              disabled={adding}
              className="chip py-2 hover:border-[#3d3d3d] disabled:opacity-50"
            >
              {exercise.name}
            </button>
          ))}
        </div>
      )}

      {query && (
        <ul className="mt-2 divide-y divide-line">
          {results.map((exercise) => (
            <li key={exercise.id}>
              <button
                onClick={() => addExisting(exercise.id)}
                disabled={adding}
                className="flex w-full items-center gap-3 py-2.5 text-left disabled:opacity-50"
              >
                <ExerciseVisual visualPath={exercise.visualPath} />
                <span>
                  <span className="block text-sm font-semibold">
                    {exercise.name}
                  </span>
                  <span className="block text-xs text-muted">
                    {[...exercise.primaryMuscles.slice(0, 2), exercise.equipment]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {!exact && (
            <li className="pt-3">
              <button
                onClick={() => add(() => addCustomExercise(sessionId, name))}
                disabled={adding}
                className="btn-secondary w-full"
              >
                Add “{name}” as a custom exercise
              </button>
            </li>
          )}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </section>
  );
}
