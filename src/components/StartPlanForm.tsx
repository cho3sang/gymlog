import { startPlan } from "@/actions/workout";
import FormSubmitButton from "@/components/FormSubmitButton";

export default function StartPlanForm({
  slug,
  planId,
  onConflict,
  label = "Start",
  pendingLabel = "Starting…",
  className = "btn-primary",
}: {
  slug?: string;
  planId?: string;
  onConflict?: "add" | "replace";
  label?: string;
  pendingLabel?: string;
  className?: string;
}) {
  return (
    <form action={startPlan}>
      {slug && <input type="hidden" name="slug" value={slug} />}
      {planId && <input type="hidden" name="planId" value={planId} />}
      {onConflict && <input type="hidden" name="onConflict" value={onConflict} />}
      <FormSubmitButton
        label={label}
        pendingLabel={pendingLabel}
        className={className}
      />
    </form>
  );
}
