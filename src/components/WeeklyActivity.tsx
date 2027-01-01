/** Workouts per week. Every bar is labelled, so nothing depends on hover. */
export default function WeeklyActivity({
  weeks,
}: {
  weeks: { label: string; workouts: number }[];
}) {
  const max = Math.max(1, ...weeks.map((week) => week.workouts));

  return (
    <section className="card p-4" aria-labelledby="activity-heading">
      <h2 id="activity-heading" className="eyebrow">
        Workouts per week
      </h2>
      <ol className="mt-4 flex gap-1.5">
        {weeks.map((week, index) => (
          <li
            key={week.label}
            className="flex flex-1 flex-col items-center"
            aria-label={`Week of ${week.label}: ${week.workouts} workouts`}
          >
            <div className="flex h-20 w-full lg:h-40 flex-col items-center justify-end">
              <span className="mb-1 text-xs text-white">{week.workouts}</span>
              <span
                className={`w-full max-w-6 rounded-t lg:max-w-10 ${
                  index === weeks.length - 1 ? "bg-brand" : "bg-[#6f8a14]"
                }`}
                style={{
                  height: `${Math.max(3, (week.workouts / max) * 75)}%`,
                }}
              />
            </div>
            <span className="mt-2 whitespace-nowrap text-[10px] text-muted">
              {index % 2 === 1 ? week.label : "\u00a0"}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
