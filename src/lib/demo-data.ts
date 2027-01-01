import { BUILT_IN_PLANS } from "@/lib/workoutData";

const DAY_MS = 24 * 60 * 60 * 1000;
const ROTATION = ["push", "pull", "legs"];
const SESSION_COUNT = 18;

/** Starting weight, reps and weight added each time the lift comes around. */
const PROGRESSION: Record<string, [weight: number, reps: number, step: number]> =
  {
    "Barbell Bench Press": [60, 8, 2.5],
    "Incline Dumbbell Press": [22, 10, 1],
    "Overhead Press": [35, 8, 1.25],
    "Dumbbell Lateral Raise": [8, 14, 0.5],
    "Cable Triceps Pushdown": [22.5, 12, 1.25],
    "Pull-Up": [0, 6, 0],
    "Barbell Row": [55, 8, 2.5],
    "Seated Cable Row": [50, 10, 2.5],
    "Face Pull": [17.5, 15, 1.25],
    "Barbell Curl": [25, 10, 1.25],
    "Back Squat": [80, 6, 5],
    "Romanian Deadlift": [70, 8, 5],
    "Leg Press": [120, 10, 10],
    "Leg Curl": [35, 12, 2.5],
    "Standing Calf Raise": [60, 15, 5],
  };

export interface DemoWorkout {
  name: string;
  date: Date;
  exercises: { name: string; sets: { weight: number; reps: number }[] }[];
}

/**
 * Six weeks of push/pull/legs for the demo account. Deterministic, so the demo
 * tells the same story on every visit.
 */
export function buildDemoWorkouts(now: Date): DemoWorkout[] {
  return Array.from({ length: SESSION_COUNT }, (_, index) => {
    const plan = BUILT_IN_PLANS.find(
      (item) => item.slug === ROTATION[index % ROTATION.length]
    )!;
    const round = Math.floor(index / ROTATION.length);
    // Every 2-3 days, with the latest session yesterday.
    const daysAgo = 1 + Math.round((SESSION_COUNT - 1 - index) * 2.35);
    // Fourth round is a lighter week, so charts are not a straight line.
    const effectiveRound = round === 3 ? 1.5 : round;

    return {
      name: plan.name,
      date: new Date(now.getTime() - daysAgo * DAY_MS),
      exercises: plan.exerciseNames.map((name) => {
        const [base, reps, step] = PROGRESSION[name];
        const weight = Math.round((base + step * effectiveRound) * 4) / 4;
        const bonus = base === 0 ? round : 0;

        return {
          name,
          sets: [0, 1, 2].map((set) => ({
            weight,
            reps: Math.max(1, reps + bonus - (set === 2 ? 1 + (round % 2) : 0)),
          })),
        };
      }),
    };
  });
}
