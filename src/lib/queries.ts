import "server-only";

import { Prisma } from "@prisma/client";
import { requireCurrentViewer } from "@/lib/current-user";
import { ensureExerciseLibrary } from "@/lib/exercise-library";
import { prisma } from "@/lib/prisma";
import { totalVolume } from "@/lib/strength";
import { startOfWeek } from "@/lib/time";
import { getExerciseLibraryDetails } from "@/lib/workoutData";

export const ACTIVITY_WEEKS = 8;

export function decorateExercise<
  T extends {
    name: string;
    category: string | null;
    description: string | null;
  },
>(exercise: T) {
  return { ...exercise, ...getExerciseLibraryDetails(exercise) };
}

/** Exercises a user may see: the library, their own, and any they have used. */
export function visibleExerciseFilter(userId: string) {
  return {
    OR: [
      { isLibrary: true },
      { createdById: userId },
      { sessions: { some: { session: { userId } } } },
      { planEntries: { some: { plan: { userId } } } },
    ],
  } satisfies Prisma.ExerciseWhereInput;
}

export function findActiveSession(userId: string) {
  return prisma.workoutSession.findFirst({
    where: { userId, isFinished: false },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { exercises: true, sets: true } } },
  });
}

export async function getActiveSession() {
  const viewer = await requireCurrentViewer();
  return findActiveSession(viewer.id);
}

export interface PreviousPerformance {
  date: Date;
  sets: { weight: number; reps: number }[];
  bestE1RM: number;
}

/**
 * For each exercise: the sets from the last finished workout that included it,
 * plus the all-time best estimated 1RM. Two queries however many exercises
 * are passed.
 */
export async function getPreviousPerformance(
  userId: string,
  exerciseIds: string[]
): Promise<Record<string, PreviousPerformance>> {
  if (!exerciseIds.length) return {};

  const latest = await prisma.$queryRaw<
    { exerciseId: string; sessionId: string; date: Date; bestE1RM: number }[]
  >`
    SELECT DISTINCT ON (s."exerciseId")
      s."exerciseId",
      s."sessionId",
      w."date",
      MAX(
        CASE WHEN s."reps" = 1 THEN s."weight"
             ELSE s."weight" * (1 + s."reps" / 30.0) END
      ) OVER (PARTITION BY s."exerciseId") AS "bestE1RM"
    FROM "SetEntry" s
    JOIN "WorkoutSession" w ON w."id" = s."sessionId"
    WHERE w."userId" = ${userId}
      AND w."isFinished" = true
      AND s."exerciseId" IN (${Prisma.join(exerciseIds)})
    ORDER BY s."exerciseId", w."date" DESC
  `;

  if (!latest.length) return {};

  const sets = await prisma.setEntry.findMany({
    where: {
      OR: latest.map(({ exerciseId, sessionId }) => ({ exerciseId, sessionId })),
    },
    orderBy: { setNumber: "asc" },
    select: { exerciseId: true, weight: true, reps: true },
  });

  return Object.fromEntries(
    latest.map((row) => [
      row.exerciseId,
      {
        date: row.date,
        bestE1RM: Number(row.bestE1RM),
        sets: sets
          .filter((set) => set.exerciseId === row.exerciseId)
          .map(({ weight, reps }) => ({ weight, reps })),
      },
    ])
  );
}

export async function getActiveWorkout(sessionId: string) {
  const viewer = await requireCurrentViewer();

  const session = await prisma.workoutSession.findFirstOrThrow({
    where: { id: sessionId, userId: viewer.id },
    include: {
      // Ids are time-ordered, so this is the order exercises were added in.
      exercises: { include: { exercise: true }, orderBy: { id: "asc" } },
      sets: { orderBy: { setNumber: "asc" } },
    },
  });

  const previous = await getPreviousPerformance(
    viewer.id,
    session.exercises.map((entry) => entry.exerciseId)
  );

  return {
    sets: session.sets,
    exercises: session.exercises.map((entry) => ({
      sessionExerciseId: entry.id,
      notes: entry.notes,
      previous: previous[entry.exerciseId] ?? null,
      ...decorateExercise(entry.exercise),
    })),
  };
}

export async function listFinishedSessions() {
  const viewer = await requireCurrentViewer();

  return prisma.workoutSession.findMany({
    where: { userId: viewer.id, isFinished: true },
    orderBy: { date: "desc" },
    include: {
      _count: { select: { exercises: true } },
      sets: { select: { weight: true, reps: true } },
    },
  });
}

export async function getSessionDetails(sessionId: string) {
  const viewer = await requireCurrentViewer();

  return prisma.workoutSession.findFirst({
    where: { id: sessionId, userId: viewer.id, isFinished: true },
    include: {
      exercises: { include: { exercise: true }, orderBy: { id: "asc" } },
      sets: { orderBy: { setNumber: "asc" } },
    },
  });
}

export async function listAllExercises() {
  const viewer = await requireCurrentViewer();
  await ensureExerciseLibrary();

  const exercises = await prisma.exercise.findMany({
    where: visibleExerciseFilter(viewer.id),
    orderBy: [{ isLibrary: "desc" }, { category: "asc" }, { name: "asc" }],
  });

  return exercises.map(decorateExercise);
}

export async function listExercisesWithHistory() {
  const viewer = await requireCurrentViewer();

  return prisma.exercise.findMany({
    where: {
      sets: { some: { session: { userId: viewer.id, isFinished: true } } },
    },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function listWorkoutPlans() {
  const viewer = await requireCurrentViewer();

  return prisma.workoutPlan.findMany({
    where: { userId: viewer.id },
    orderBy: { updatedAt: "desc" },
    include: {
      exercises: {
        orderBy: { sortOrder: "asc" },
        include: { exercise: { select: { name: true } } },
      },
    },
  });
}

export async function getHomeStats(timeZone: string) {
  const viewer = await requireCurrentViewer();
  const now = new Date();
  const weekStarts = Array.from({ length: ACTIVITY_WEEKS }, (_, index) =>
    startOfWeek(now, timeZone, ACTIVITY_WEEKS - 1 - index)
  );

  const [activeSession, lastFinished, recent] = await Promise.all([
    findActiveSession(viewer.id),
    prisma.workoutSession.findFirst({
      where: { userId: viewer.id, isFinished: true },
      orderBy: { date: "desc" },
    }),
    prisma.workoutSession.findMany({
      where: {
        userId: viewer.id,
        isFinished: true,
        date: { gte: weekStarts[0] },
      },
      select: { date: true, sets: { select: { weight: true, reps: true } } },
    }),
  ]);

  const weeks = weekStarts.map((start, index) => {
    const end = weekStarts[index + 1];
    const sessions = recent.filter(
      ({ date }) => date >= start && (!end || date < end)
    );

    return {
      start,
      workouts: sessions.length,
      volume: totalVolume(sessions.flatMap((session) => session.sets)),
    };
  });

  return { activeSession, lastFinished, weeks };
}
