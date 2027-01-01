"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireCurrentViewer } from "@/lib/current-user";
import { ensureExerciseLibrary } from "@/lib/exercise-library";
import {
  getLibraryExerciseLookupKey,
  getUserExerciseLookupKey,
  normalizeExerciseName,
} from "@/lib/exercise-lookup";
import { prisma } from "@/lib/prisma";
import {
  decorateExercise,
  findActiveSession,
  getPreviousPerformance,
  visibleExerciseFilter,
} from "@/lib/queries";
import { summarizeProgress } from "@/lib/strength";
import { findBuiltInPlan, findLibraryExercise } from "@/lib/workoutData";

const setSchema = z.object({
  weight: z.number().min(0).max(2000),
  reps: z.number().int().min(1).max(1000),
});

function revalidateWorkoutViews() {
  for (const path of ["/dashboard", "/log", "/history", "/plans", "/progress"]) {
    revalidatePath(path);
  }
}

async function requireActiveSession(sessionId: string, userId: string) {
  const session = await prisma.workoutSession.findFirst({
    where: { id: sessionId, userId, isFinished: false },
    include: { _count: { select: { sets: true } } },
  });

  if (!session) {
    throw new Error("Active workout session not found");
  }

  return session;
}

async function requireVisibleExercises(userId: string, exerciseIds: string[]) {
  const count = await prisma.exercise.count({
    where: { id: { in: exerciseIds }, ...visibleExerciseFilter(userId) },
  });

  if (count !== exerciseIds.length) {
    throw new Error("One or more exercises are not available");
  }
}

async function getOrCreateExerciseByName(userId: string, rawName: string) {
  const name = normalizeExerciseName(rawName);

  if (!name || name.length > 80) {
    throw new Error("Exercise name must be 1 to 80 characters");
  }

  const libraryExercise = findLibraryExercise(name);

  if (libraryExercise) {
    await ensureExerciseLibrary();
    return prisma.exercise.findUniqueOrThrow({
      where: { lookupKey: getLibraryExerciseLookupKey(libraryExercise.name) },
    });
  }

  const lookupKey = getUserExerciseLookupKey(userId, name);

  return prisma.exercise.upsert({
    where: { lookupKey },
    update: {},
    create: { name, lookupKey, createdById: userId },
  });
}

async function addToSession(
  userId: string,
  sessionId: string,
  exerciseId: string
) {
  const [entry, previous] = await Promise.all([
    prisma.sessionExercise.upsert({
      where: { sessionId_exerciseId: { sessionId, exerciseId } },
      update: {},
      create: { sessionId, exerciseId },
      include: { exercise: true },
    }),
    getPreviousPerformance(userId, [exerciseId]),
  ]);

  return {
    sessionExerciseId: entry.id,
    notes: entry.notes,
    previous: previous[exerciseId] ?? null,
    ...decorateExercise(entry.exercise),
  };
}

// ─── Sessions ───────────────────────────────────────────────────────────────

export async function startWorkout() {
  const viewer = await requireCurrentViewer();

  if (!(await findActiveSession(viewer.id))) {
    await prisma.workoutSession.create({ data: { userId: viewer.id } });
  }

  revalidateWorkoutViews();
  redirect("/log");
}

export async function finishSession(sessionId: string) {
  const viewer = await requireCurrentViewer();
  const session = await requireActiveSession(sessionId, viewer.id);

  if (session._count.sets === 0) {
    throw new Error("Log at least one set before finishing");
  }

  await prisma.workoutSession.update({
    where: { id: sessionId },
    data: { isFinished: true },
  });

  revalidateWorkoutViews();
}

export async function discardSession(sessionId: string) {
  const viewer = await requireCurrentViewer();
  await requireActiveSession(sessionId, viewer.id);
  await prisma.workoutSession.delete({ where: { id: sessionId } });
  revalidateWorkoutViews();
}

// ─── Exercises ──────────────────────────────────────────────────────────────

export async function addCustomExercise(sessionId: string, name: string) {
  const viewer = await requireCurrentViewer();
  await requireActiveSession(sessionId, viewer.id);
  const exercise = await getOrCreateExerciseByName(viewer.id, name);

  return addToSession(viewer.id, sessionId, exercise.id);
}

export async function addExistingExercise(sessionId: string, exerciseId: string) {
  const viewer = await requireCurrentViewer();
  await requireActiveSession(sessionId, viewer.id);
  await requireVisibleExercises(viewer.id, [exerciseId]);

  return addToSession(viewer.id, sessionId, exerciseId);
}

export async function saveExerciseNotes(
  sessionExerciseId: string,
  notes: string
) {
  const viewer = await requireCurrentViewer();
  const { count } = await prisma.sessionExercise.updateMany({
    where: {
      id: sessionExerciseId,
      session: { userId: viewer.id, isFinished: false },
    },
    data: { notes: notes.trim().slice(0, 1000) || null },
  });

  if (!count) {
    throw new Error("Exercise entry not found");
  }
}

// ─── Sets ───────────────────────────────────────────────────────────────────

export async function addSet(
  sessionId: string,
  exerciseId: string,
  weight: number,
  reps: number
) {
  const viewer = await requireCurrentViewer();
  const values = setSchema.parse({ weight, reps });
  await requireActiveSession(sessionId, viewer.id);
  await requireVisibleExercises(viewer.id, [exerciseId]);

  const lastSet = await prisma.setEntry.findFirst({
    where: { sessionId, exerciseId },
    orderBy: { setNumber: "desc" },
  });

  return prisma.setEntry.create({
    data: {
      ...values,
      sessionId,
      exerciseId,
      setNumber: (lastSet?.setNumber ?? 0) + 1,
    },
  });
}

export async function deleteSet(setId: string) {
  const viewer = await requireCurrentViewer();
  const { count } = await prisma.setEntry.deleteMany({
    where: { id: setId, session: { userId: viewer.id, isFinished: false } },
  });

  if (!count) {
    throw new Error("Set not found");
  }
}

// ─── Plans ──────────────────────────────────────────────────────────────────

export async function createWorkoutPlan(formData: FormData) {
  const viewer = await requireCurrentViewer();
  const name = normalizeExerciseName(String(formData.get("name") ?? ""));
  const exerciseIds = Array.from(
    new Set(formData.getAll("exerciseIds").map(String).filter(Boolean))
  );

  if (!name || name.length > 60 || !exerciseIds.length) {
    redirect("/plans?error=incomplete#new-plan");
  }

  await requireVisibleExercises(viewer.id, exerciseIds);

  const entries = exerciseIds.map((exerciseId, sortOrder) => ({
    exerciseId,
    sortOrder,
  }));

  await prisma.workoutPlan.upsert({
    where: { userId_name: { userId: viewer.id, name } },
    update: { exercises: { deleteMany: {}, create: entries } },
    create: { userId: viewer.id, name, exercises: { create: entries } },
  });

  revalidateWorkoutViews();
  redirect("/plans");
}

export async function deleteWorkoutPlan(formData: FormData) {
  const viewer = await requireCurrentViewer();
  await prisma.workoutPlan.deleteMany({
    where: { id: String(formData.get("planId") ?? ""), userId: viewer.id },
  });
  revalidateWorkoutViews();
}

async function resolvePlan(userId: string, slug: string, planId: string) {
  const builtIn = slug ? findBuiltInPlan(slug) : undefined;

  if (builtIn) {
    await ensureExerciseLibrary();
    const keys = builtIn.exerciseNames.map(getLibraryExerciseLookupKey);
    const exercises = await prisma.exercise.findMany({
      where: { lookupKey: { in: keys } },
    });
    const idByKey = new Map(exercises.map((item) => [item.lookupKey, item.id]));

    return {
      name: builtIn.name,
      exerciseIds: keys.map((key) => idByKey.get(key)!),
    };
  }

  const plan = await prisma.workoutPlan.findFirst({
    where: { id: planId, userId },
    include: { exercises: { orderBy: { sortOrder: "asc" } } },
  });

  if (!plan) {
    throw new Error("Plan not found");
  }

  return {
    name: plan.name,
    exerciseIds: plan.exercises.map((entry) => entry.exerciseId),
  };
}

/**
 * Starts a built-in (`slug`) or custom (`planId`) plan. If a workout with
 * exercises is already open, the user chooses whether to add to it or replace
 * it, rather than having the two silently merged.
 */
export async function startPlan(formData: FormData) {
  const viewer = await requireCurrentViewer();
  const slug = String(formData.get("slug") ?? "");
  const planId = String(formData.get("planId") ?? "");
  const onConflict = String(formData.get("onConflict") ?? "");

  const plan = await resolvePlan(viewer.id, slug, planId);
  const active = await findActiveSession(viewer.id);
  const hasConflict = Boolean(active && active._count.exercises > 0);

  if (hasConflict && onConflict !== "add" && onConflict !== "replace") {
    const query = new URLSearchParams(slug ? { slug } : { planId });
    redirect(`/plans/start?${query}`);
  }

  await prisma.$transaction(async (tx) => {
    let sessionId = active?.id;

    if (active && (!hasConflict || onConflict === "replace")) {
      await tx.workoutSession.delete({ where: { id: active.id } });
      sessionId = undefined;
    }

    if (!sessionId) {
      const created = await tx.workoutSession.create({
        data: { userId: viewer.id, name: plan.name },
      });
      sessionId = created.id;
    }

    // One ordered insert keeps the plan's exercise order.
    await tx.sessionExercise.createMany({
      data: plan.exerciseIds.map((exerciseId) => ({
        sessionId: sessionId!,
        exerciseId,
      })),
      skipDuplicates: true,
    });
  });

  revalidateWorkoutViews();
  redirect("/log");
}

// ─── Progress ───────────────────────────────────────────────────────────────

export async function getProgressForExercise(exerciseId: string) {
  const viewer = await requireCurrentViewer();
  const sets = await prisma.setEntry.findMany({
    where: { exerciseId, session: { userId: viewer.id, isFinished: true } },
    orderBy: [{ session: { date: "asc" } }, { setNumber: "asc" }],
    select: {
      id: true,
      sessionId: true,
      weight: true,
      reps: true,
      session: { select: { date: true } },
    },
  });

  return summarizeProgress(
    sets.map(({ session, ...set }) => ({ ...set, date: session.date })),
    new Date()
  );
}
