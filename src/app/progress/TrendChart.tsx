"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { TrendPoint } from "@/lib/strength";

const PAD = { top: 16, right: 14, bottom: 26, left: 38 };

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Rounds the axis out to clean steps that contain every value. */
function niceTicks(min: number, max: number) {
  const span = Math.max(max - min, 1);
  const step = [1, 2, 5, 10, 20, 25, 50, 100].find((s) => span / s <= 3) ?? 200;
  const low = Math.max(0, Math.floor(min / step) * step);
  const high = Math.max(Math.ceil(max / step) * step, low + step);
  const ticks = [];
  for (let tick = low; tick <= high; tick += step) ticks.push(tick);
  return ticks;
}

export default function TrendChart({
  title,
  unit,
  points,
}: {
  title: string;
  unit: string;
  points: TrendPoint[];
}) {
  const [active, setActive] = useState<number | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(330);
  const height = width > 480 ? 300 : 190;

  // Draw at the real width, so text and lines stay the same size on any screen.
  useEffect(() => {
    if (!frame.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(200, Math.round(entry.contentRect.width))),
    );
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  if (!points.length) return null;

  const values = points.map((point) => point.value);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const [low, high] = [ticks[0], ticks[ticks.length - 1]];
  const times = points.map((point) => point.date.getTime());
  const [start, end] = [times[0], times[times.length - 1]];

  const x = (time: number) =>
    end === start
      ? (PAD.left + width - PAD.right) / 2
      : PAD.left +
        ((time - start) / (end - start)) * (width - PAD.left - PAD.right);
  const y = (value: number) =>
    height -
    PAD.bottom -
    ((value - low) / (high - low)) * (height - PAD.top - PAD.bottom);

  const shown = points[active ?? points.length - 1];
  const change = points[points.length - 1].value - points[0].value;
  const format = (value: number) =>
    `${Number.isInteger(value) ? value : value.toFixed(1)}${unit}`;

  const handlePointer = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const pointerX = ((event.clientX - box.left) / box.width) * width;
    const distances = times.map((time) => Math.abs(x(time) - pointerX));
    setActive(distances.indexOf(Math.min(...distances)));
  };

  const handleKey = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((current) =>
      Math.min(
        points.length - 1,
        Math.max(0, (current ?? points.length - 1) + step),
      ),
    );
  };

  return (
    <section className="card p-4">
      <h2 className="eyebrow">{title}</h2>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <p aria-live="polite">
          <span className="font-display text-4xl leading-none">
            {format(shown.value)}
          </span>
          <span className="ml-2 text-xs text-muted">
            {formatDate(shown.date)}
            {shown.weight > 0 && ` · ${shown.weight}kg × ${shown.reps}`}
          </span>
        </p>
        {points.length > 1 && (
          <p className="shrink-0 text-xs text-muted">
            {change >= 0 ? "+" : "−"}
            {format(Math.abs(change))} overall
          </p>
        )}
      </div>

      <div ref={frame} className="mt-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block w-full touch-pan-y"
          role="img"
          tabIndex={0}
          aria-label={`${title}. ${points.length} workouts, from ${format(
            points[0].value,
          )} to ${format(points[points.length - 1].value)}. Use the arrow keys to read each one.`}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActive(null)}
          onKeyDown={handleKey}
          onBlur={() => setActive(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke="#262626"
              />
              <text
                x={PAD.left - 8}
                y={y(tick) + 4}
                textAnchor="end"
                fontSize="11"
                fill="#949494"
              >
                {tick}
              </text>
            </g>
          ))}

          <text
            x={x(start)}
            y={height - 6}
            fontSize="11"
            fill="#949494"
            textAnchor={end === start ? "middle" : "start"}
          >
            {formatDate(points[0].date)}
          </text>
          {end !== start && (
            <text
              x={x(end)}
              y={height - 6}
              textAnchor="end"
              fontSize="11"
              fill="#949494"
            >
              {formatDate(points[points.length - 1].date)}
            </text>
          )}

          {active !== null && (
            <line
              x1={x(times[active])}
              x2={x(times[active])}
              y1={PAD.top}
              y2={height - PAD.bottom}
              stroke="#5c5c5c"
            />
          )}

          <polyline
            fill="none"
            stroke="#c8ff00"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={points
              .map((point, index) => `${x(times[index])},${y(point.value)}`)
              .join(" ")}
          />
          {points.map((point, index) => (
            <circle
              key={point.sessionId}
              cx={x(times[index])}
              cy={y(point.value)}
              r={active === index ? 6 : 4}
              fill="#c8ff00"
              stroke="#111111"
              strokeWidth="2"
            />
          ))}
        </svg>
      </div>
    </section>
  );
}
