import { describe, expect, it } from "vitest";
import {
  estimateOneRepMax,
  formatVolume,
  summarizeProgress,
  totalVolume,
} from "@/lib/strength";

const now = new Date("2026-07-01T12:00:00Z");
const set = (
  id: string,
  sessionId: string,
  date: string,
  weight: number,
  reps: number
) => ({ id, sessionId, date: new Date(date), weight, reps });

describe("estimateOneRepMax", () => {
  it("uses Epley for multiple reps", () => {
    expect(estimateOneRepMax({ weight: 90, reps: 10 })).toBeCloseTo(120);
  });

  it("does not inflate a true single", () => {
    expect(estimateOneRepMax({ weight: 140, reps: 1 })).toBe(140);
  });
});

describe("volume", () => {
  it("adds weight times reps", () => {
    expect(totalVolume([{ weight: 50, reps: 10 }, { weight: 60, reps: 5 }])).toBe(
      800
    );
  });

  it("switches to tonnes at 1000 kg", () => {
    expect(formatVolume(999)).toBe("999kg");
    expect(formatVolume(1500)).toBe("1.5t");
  });
});

describe("summarizeProgress", () => {
  it("plots one point per workout, in date order", () => {
    const { trend } = summarizeProgress(
      [
        set("c", "s2", "2026-06-20T12:00:00Z", 85, 5),
        set("a", "s1", "2026-06-10T12:00:00Z", 80, 5),
        set("b", "s1", "2026-06-10T12:00:00Z", 80, 8),
      ],
      now
    );
    expect(trend.map((p) => [p.sessionId, p.reps])).toEqual([
      ["s1", 8],
      ["s2", 5],
    ]);
  });

  it("separates all-time and 30-day bests", () => {
    const result = summarizeProgress(
      [
        set("old", "s1", "2026-01-10T12:00:00Z", 120, 5),
        set("new", "s2", "2026-06-20T12:00:00Z", 100, 5),
      ],
      now
    );
    expect(result.bestE1RM?.id).toBe("old");
    expect(result.bestE1RM30?.id).toBe("new");
  });

  it("trends reps for bodyweight movements", () => {
    const result = summarizeProgress(
      [set("a", "s1", "2026-06-20T12:00:00Z", 0, 9)],
      now
    );
    expect(result.metric).toBe("reps");
    expect(result.trend[0].value).toBe(9);
  });

  it("handles no history", () => {
    const result = summarizeProgress([], now);
    expect(result.bestSet).toBeNull();
    expect(result.trend).toEqual([]);
  });
});
