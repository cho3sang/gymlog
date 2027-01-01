import "server-only";

import { getLibraryExerciseLookupKey } from "@/lib/exercise-lookup";
import { prisma } from "@/lib/prisma";
import { EXERCISE_LIBRARY } from "@/lib/workoutData";

const LIBRARY_ROWS = EXERCISE_LIBRARY.map((exercise) => ({
  name: exercise.name,
  lookupKey: getLibraryExerciseLookupKey(exercise.name),
  category: exercise.category,
  description: exercise.description,
  isLibrary: true,
}));

/**
 * Makes sure the built-in exercises exist. Normally one cheap count; rows are
 * only written when the library is incomplete, such as on a fresh database.
 */
export async function ensureExerciseLibrary() {
  const existing = await prisma.exercise.count({
    where: { lookupKey: { in: LIBRARY_ROWS.map((row) => row.lookupKey) } },
  });

  if (existing < LIBRARY_ROWS.length) {
    await prisma.exercise.createMany({
      data: LIBRARY_ROWS,
      skipDuplicates: true,
    });
  }
}
