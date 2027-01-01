export interface LiftSet {
  weight: number;
  reps: number;
}

/** Epley estimate. A single rep is already a one-rep max, so it is not scaled. */
export function estimateOneRepMax({ weight, reps }: LiftSet) {
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

export function totalVolume(sets: LiftSet[]) {
  return sets.reduce((sum, set) => sum + set.weight * set.reps, 0);
}

export function formatVolume(kg: number) {
  return kg >= 1000 ? `${(kg / 1000).toFixed(1)}t` : `${Math.round(kg)}kg`;
}

function maxBy<T>(items: T[], score: (item: T) => number): T | null {
  return items.reduce<T | null>(
    (best, item) => (best === null || score(item) > score(best) ? item : best),
    null
  );
}

export interface DatedSet extends LiftSet {
  id: string;
  sessionId: string;
  date: Date;
}

export interface TrendPoint {
  sessionId: string;
  date: Date;
  value: number;
  weight: number;
  reps: number;
}

export function summarizeProgress(sets: DatedSet[], now: Date) {
  const scored = sets
    .map((set) => ({ ...set, e1rm: estimateOneRepMax(set) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  // Unloaded movements such as pull-ups have no meaningful 1RM: trend reps.
  const metric: "e1rm" | "reps" = scored.some((set) => set.weight > 0)
    ? "e1rm"
    : "reps";

  const bySession = new Map<string, typeof scored>();
  for (const set of scored) {
    bySession.set(set.sessionId, [...(bySession.get(set.sessionId) ?? []), set]);
  }

  const trend: TrendPoint[] = Array.from(bySession.values()).map((group) => {
    const best = maxBy(group, (set) => set[metric])!;
    return {
      sessionId: best.sessionId,
      date: best.date,
      value: best[metric],
      weight: best.weight,
      reps: best.reps,
    };
  });

  const cutoff = now.getTime() - 30 * 24 * 60 * 60 * 1000;

  return {
    metric,
    sets: scored,
    trend,
    bestSet: maxBy(scored, (set) => set.weight * 1000 + set.reps),
    bestE1RM: maxBy(scored, (set) => set.e1rm),
    bestE1RM30: maxBy(
      scored.filter((set) => set.date.getTime() >= cutoff),
      (set) => set.e1rm
    ),
  };
}

export type ProgressSummary = ReturnType<typeof summarizeProgress>;
