import Image from "next/image";

/** Decorative: the exercise name is always shown as text beside it. */
export default function ExerciseVisual({ visualPath }: { visualPath: string }) {
  return (
    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line">
      <Image src={visualPath} alt="" fill sizes="48px" className="object-cover" />
    </div>
  );
}
