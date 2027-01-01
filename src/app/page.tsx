import { redirect } from "next/navigation";
import { Suspense } from "react";
import AuthPanel from "@/components/AuthPanel";
import { getCurrentViewer } from "@/lib/current-user";

const FEATURES = [
  ["Log", "Your last numbers sit next to every set you log"],
  ["Plan", "Push, pull, legs, or routines you build"],
  ["Track", "PRs and estimated 1RM, charted over time"],
];

export default async function LandingPage() {
  if (await getCurrentViewer()) {
    redirect("/dashboard");
  }

  return (
    <main
      data-landing
      className="space-y-6 py-4 lg:grid lg:min-h-[80vh] lg:grid-cols-[1fr_400px] lg:items-center lg:gap-20 lg:space-y-0"
    >
      <div className="space-y-6 lg:space-y-10">
        <section className="space-y-3">
          <h1 className="font-display text-7xl leading-none lg:text-9xl">
            GymLog
          </h1>
          <p className="max-w-sm text-base text-[#c4c4c4] lg:max-w-md lg:text-lg">
            A workout tracker built for the gym floor. Log sets fast, beat what
            you lifted last time, and see your strength trend.
          </p>
        </section>

        <dl className="card divide-y divide-line px-4">
          {FEATURES.map(([name, text]) => (
            <div key={name} className="flex items-baseline gap-4 py-3">
              <dt className="w-12 shrink-0 font-display text-2xl text-brand">
                {name}
              </dt>
              <dd className="text-sm text-[#c4c4c4]">{text}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Suspense>
        <AuthPanel />
      </Suspense>
    </main>
  );
}
