import { redirect } from "next/navigation";
import { createWorkoutPlan, deleteWorkoutPlan } from "@/actions/workout";
import FormSubmitButton from "@/components/FormSubmitButton";
import PageHeader from "@/components/PageHeader";
import StartPlanForm from "@/components/StartPlanForm";
import { getCurrentViewer } from "@/lib/current-user";
import { listAllExercises, listWorkoutPlans } from "@/lib/queries";
import { BUILT_IN_PLANS } from "@/lib/workoutData";

export const metadata = { title: "Plans" };

export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!(await getCurrentViewer())) redirect("/");

  const [{ error }, customPlans, exercises] = await Promise.all([
    searchParams,
    listWorkoutPlans(),
    listAllExercises(),
  ]);

  const groups = new Map<string, typeof exercises>();
  for (const exercise of exercises) {
    const key = exercise.category ?? "Custom";
    groups.set(key, [...(groups.get(key) ?? []), exercise]);
  }

  return (
    <main className="space-y-6">
      <PageHeader title="Plans" subtitle="Start a routine or build your own." />

      {customPlans.length > 0 && (
        <section className="grid gap-2 sm:grid-cols-2 lg:gap-3">
          <h2 className="eyebrow sm:col-span-2">Your plans</h2>
          {customPlans.map((plan) => (
            <article key={plan.id} className="card p-4">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-3xl leading-none">
                  {plan.name}
                </h3>
                <StartPlanForm planId={plan.id} />
              </div>
              <p className="mt-2 text-sm text-muted">
                {plan.exercises.map((entry) => entry.exercise.name).join(", ")}
              </p>
              <form action={deleteWorkoutPlan} className="mt-2">
                <input type="hidden" name="planId" value={plan.id} />
                <FormSubmitButton
                  label="Delete plan"
                  pendingLabel="Deleting…"
                  className="py-1 text-xs text-muted underline underline-offset-4 hover:text-[#ffb0b0]"
                />
              </form>
            </article>
          ))}
        </section>
      )}

      <section className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 lg:gap-3">
        <h2 className="eyebrow sm:col-span-2 lg:col-span-3">
          Built-in routines
        </h2>
        {BUILT_IN_PLANS.map((plan) => (
          <article key={plan.slug} className="card p-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-3xl leading-none">
                {plan.name}
              </h3>
              <StartPlanForm slug={plan.slug} />
            </div>
            <p className="mt-2 text-sm text-muted">
              {plan.exerciseNames.join(", ")}
            </p>
          </article>
        ))}
      </section>

      <section id="new-plan" className="card scroll-mt-4 p-4">
        <h2 className="font-display text-3xl leading-none">Build a plan</h2>
        <p className="mt-1 text-sm text-muted">
          Saving with an existing name updates that plan.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-400">
            Give the plan a name and pick at least one exercise.
          </p>
        )}

        <form action={createWorkoutPlan} className="mt-4 space-y-5">
          <div>
            <label
              htmlFor="plan-name"
              className="mb-1.5 block text-sm text-[#c4c4c4]"
            >
              Plan name
            </label>
            <input
              id="plan-name"
              name="name"
              required
              maxLength={60}
              placeholder="Upper A"
              className="field"
            />
          </div>

          {Array.from(groups).map(([category, items]) => (
            <fieldset key={category}>
              <legend className="eyebrow mb-2">{category}</legend>
              <div className="flex flex-wrap gap-2">
                {items.map((exercise) => (
                  <label
                    key={exercise.id}
                    className="chip cursor-pointer py-2 has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-black has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand"
                  >
                    <input
                      type="checkbox"
                      name="exerciseIds"
                      value={exercise.id}
                      className="sr-only"
                    />
                    {exercise.name}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}

          <FormSubmitButton
            label="Save plan"
            pendingLabel="Saving…"
            className="btn-primary w-full sm:w-auto sm:px-10"
          />
        </form>
      </section>
    </main>
  );
}
