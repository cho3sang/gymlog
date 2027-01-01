import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/actions/auth";
import { startWorkout } from "@/actions/workout";
import FormSubmitButton from "@/components/FormSubmitButton";
import StartPlanForm from "@/components/StartPlanForm";
import StatCard from "@/components/StatCard";
import WeeklyActivity from "@/components/WeeklyActivity";
import { getCurrentViewer } from "@/lib/current-user";
import { getHomeStats } from "@/lib/queries";
import { getRequestTimeZone } from "@/lib/request-time-zone";
import { formatVolume } from "@/lib/strength";
import { formatDate, formatDaysAgo, formatTime } from "@/lib/time";
import { BUILT_IN_PLANS } from "@/lib/workoutData";

export const metadata = { title: "Home" };

export default async function DashboardPage() {
  const viewer = await getCurrentViewer();
  if (!viewer) redirect("/");

  const timeZone = await getRequestTimeZone();
  const { activeSession, lastFinished, weeks } = await getHomeStats(timeZone);
  const thisWeek = weeks[weeks.length - 1];

  return (
    <main className="space-y-4">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl leading-none lg:text-6xl">
            {activeSession ? "Keep going" : "Ready to train?"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {viewer.name || viewer.email}
            {viewer.isGuest && " · guest session"}
          </p>
        </div>
        {viewer.isGuest ? (
          <Link href="/guest/exit" className="btn-secondary shrink-0">
            Sign out
          </Link>
        ) : (
          <form action={logout}>
            <FormSubmitButton
              label="Sign out"
              pendingLabel="Signing out…"
              className="btn-secondary shrink-0"
            />
          </form>
        )}
      </header>

      <div className="space-y-4 lg:grid lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-4 lg:space-y-0">
        <div className="space-y-4">
          {activeSession ? (
            <Link
              href="/log"
              className="btn-primary w-full flex-col py-4 text-base"
            >
              Continue {activeSession.name ?? "workout"}
              <span className="text-xs font-medium">
                Started at {formatTime(activeSession.date, timeZone)} ·{" "}
                {activeSession._count.sets} sets logged
              </span>
            </Link>
          ) : (
            <form action={startWorkout}>
              <FormSubmitButton
                label="Start empty workout"
                pendingLabel="Starting…"
                className="btn-primary w-full py-4 text-base"
              />
            </form>
          )}

          <div className="grid grid-cols-3 gap-2">
            <StatCard
              label="This week"
              value={thisWeek.workouts}
              detail="workouts"
            />
            <StatCard
              label="Volume"
              value={formatVolume(thisWeek.volume)}
              detail="this week"
            />
            <StatCard
              label="Last"
              value={lastFinished?.name ?? (lastFinished ? "Workout" : "None")}
              detail={
                lastFinished
                  ? formatDaysAgo(lastFinished.date, new Date(), timeZone)
                  : "log one to start"
              }
            />
          </div>

          <WeeklyActivity
            weeks={weeks.map((week) => ({
              label: formatDate(week.start, timeZone),
              workouts: week.workouts,
            }))}
          />
        </div>

        <section className="card p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="eyebrow">Start a plan</h2>
            <Link href="/plans" className="text-sm text-brand">
              All plans
            </Link>
          </div>
          <ul className="mt-2 divide-y divide-line">
            {BUILT_IN_PLANS.map((plan, index) => (
              <li
                key={plan.slug}
                className={`${index > 2 ? "hidden lg:flex" : "flex"} items-center justify-between gap-4 py-3 last:pb-0`}
              >
                <div>
                  <h3 className="font-display text-2xl leading-none">
                    {plan.name}
                  </h3>
                  <p className="mt-1 text-xs text-muted">{plan.description}</p>
                </div>
                <StartPlanForm slug={plan.slug} className="btn-secondary" />
              </li>
            ))}
          </ul>
        </section>
      </div>

      {viewer.isGuest && (
        <p className="text-center text-sm text-muted">
          Guest data is deleted when you sign out.{" "}
          <Link href="/guest/upgrade" className="text-brand">
            Save it to an account
          </Link>
        </p>
      )}
    </main>
  );
}
