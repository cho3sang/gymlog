import type { getActiveWorkout, listAllExercises } from "@/lib/queries";

export type WorkoutExercise = Awaited<
  ReturnType<typeof getActiveWorkout>
>["exercises"][number];

export type LibraryExercise = Awaited<ReturnType<typeof listAllExercises>>[number];

export interface SetRow {
  id: string;
  exerciseId: string;
  setNumber: number;
  weight: number;
  reps: number;
}
