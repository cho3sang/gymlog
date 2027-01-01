import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDaysAgo,
  formatTime,
  resolveTimeZone,
  startOfWeek,
} from "@/lib/time";

const TORONTO = "America/Toronto";

describe("formatting in the user's zone", () => {
  it("shows a 7 PM Toronto workout as 7 PM on the same day", () => {
    const workout = new Date("2026-07-02T23:00:00Z");
    expect(formatTime(workout, TORONTO)).toMatch(/^7:00\sPM$/);
    expect(formatDate(workout, TORONTO)).toBe("Jul 2");
  });

  it("keeps the local date when UTC has rolled over", () => {
    expect(formatDate(new Date("2026-01-02T01:30:00Z"), TORONTO)).toBe("Jan 1");
  });
});

describe("resolveTimeZone", () => {
  it("skips missing and invalid zones", () => {
    expect(resolveTimeZone(undefined, "Not/AZone", TORONTO)).toBe(TORONTO);
  });

  it("falls back to UTC", () => {
    expect(resolveTimeZone(null, "")).toBe("UTC");
  });
});

describe("startOfWeek", () => {
  it("does not start a new week early on Saturday night", () => {
    // Saturday 9 PM in Toronto is already Sunday in UTC.
    const saturday = new Date("2026-07-05T01:00:00Z");
    expect(startOfWeek(saturday, TORONTO).toISOString()).toBe(
      "2026-06-28T04:00:00.000Z"
    );
  });

  it("handles weeks that contain a DST change", () => {
    // Clocks go forward on Sunday 8 March 2026.
    const monday = new Date("2026-03-09T16:00:00Z");
    expect(startOfWeek(monday, TORONTO).toISOString()).toBe(
      "2026-03-08T05:00:00.000Z"
    );
    expect(startOfWeek(monday, TORONTO, 1).toISOString()).toBe(
      "2026-03-01T05:00:00.000Z"
    );
  });

  it("works east of UTC", () => {
    const sunday = new Date("2026-07-04T20:00:00Z");
    expect(startOfWeek(sunday, "Asia/Tokyo").toISOString()).toBe(
      "2026-07-04T15:00:00.000Z"
    );
  });
});

describe("formatDaysAgo", () => {
  it("counts calendar days, not 24-hour blocks", () => {
    const now = new Date("2026-07-03T12:00:00Z");
    expect(formatDaysAgo(new Date("2026-07-03T01:00:00Z"), now, TORONTO)).toBe(
      "yesterday"
    );
    expect(formatDaysAgo(now, now, TORONTO)).toBe("today");
  });
});
