import { describe, expect, it } from "vitest";
import { buildDemoWorkouts } from "@/lib/demo-data";
import { BUILT_IN_PLANS, findLibraryExercise } from "@/lib/workoutData";

describe("demo data", () => {
  const now = new Date("2026-07-01T12:00:00Z");
  const workouts = buildDemoWorkouts(now);

  it("only contains past workouts, oldest first", () => {
    const times = workouts.map((workout) => workout.date.getTime());
    expect(Math.max(...times)).toBeLessThan(now.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it("only logs valid sets of library exercises", () => {
    for (const exercise of workouts.flatMap((workout) => workout.exercises)) {
      expect(findLibraryExercise(exercise.name)).toBeDefined();
      for (const set of exercise.sets) {
        expect(set.weight).toBeGreaterThanOrEqual(0);
        expect(set.reps).toBeGreaterThan(0);
      }
    }
  });
});

describe("built-in plans", () => {
  it("only reference exercises that exist in the library", () => {
    for (const name of BUILT_IN_PLANS.flatMap((plan) => plan.exerciseNames)) {
      expect(findLibraryExercise(name), name).toBeDefined();
    }
  });
});
