import "server-only";

import { randomUUID } from "node:crypto";
import { buildDemoWorkouts } from "@/lib/demo-data";
import { ensureExerciseLibrary } from "@/lib/exercise-library";
import { getLibraryExerciseLookupKey } from "@/lib/exercise-lookup";
import { prisma } from "@/lib/prisma";

/** Creates a guest. Demo guests start with six weeks of sample training. */
export async function createGuest({ withSampleData }: { withSampleData: boolean }) {
  if (!withSampleData) {
    return prisma.user.create({ data: { name: "Guest User", isGuest: true } });
  }

  await ensureExerciseLibrary();

  const workouts = buildDemoWorkouts(new Date()).map((workout) => ({
    ...workout,
    id: randomUUID(),
  }));
  const library = await prisma.exercise.findMany({
    where: { isLibrary: true },
    select: { id: true, lookupKey: true },
  });
  const idByKey = new Map(library.map((item) => [item.lookupKey, item.id]));
  const exerciseId = (name: string) =>
    idByKey.get(getLibraryExerciseLookupKey(name))!;

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { name: "Demo Athlete", isGuest: true },
    });

    await tx.workoutSession.createMany({
      data: workouts.map(({ id, name, date }) => ({
        id,
        name,
        date,
        createdAt: date,
        userId: user.id,
        isFinished: true,
      })),
    });
    await tx.sessionExercise.createMany({
      data: workouts.flatMap(({ id, exercises }) =>
        exercises.map(({ name }) => ({
          sessionId: id,
          exerciseId: exerciseId(name),
        }))
      ),
    });
    await tx.setEntry.createMany({
      data: workouts.flatMap(({ id, date, exercises }) =>
        exercises.flatMap(({ name, sets }) =>
          sets.map((set, index) => ({
            ...set,
            sessionId: id,
            exerciseId: exerciseId(name),
            setNumber: index + 1,
            createdAt: date,
          }))
        )
      ),
    });

    return user;
  });
}
