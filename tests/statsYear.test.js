import { describe, expect, it } from "@jest/globals";
import { resolveStatsYear, statsYearBounds } from "../src/common/statsYear.js";

describe("stats year selection", () => {
  it("defaults to the current UTC year", () => {
    const now = new Date("2026-12-04T12:00:00.000Z");
    expect(resolveStatsYear(undefined, now)).toBe(2026);
    expect(statsYearBounds(resolveStatsYear(undefined, now), now)).toEqual({
      from: "2026-01-01T00:00:00Z",
      to: "2026-12-04T12:00:00.000Z",
    });
  });

  it("uses a complete calendar year for historical selections", () => {
    const now = new Date("2026-12-04T12:00:00.000Z");
    expect(statsYearBounds(resolveStatsYear("2025", now), now)).toEqual({
      from: "2025-01-01T00:00:00Z",
      to: "2025-12-31T23:59:59Z",
    });
  });

  it("rejects malformed and future years", () => {
    const now = new Date("2026-12-04T12:00:00.000Z");
    expect(() => resolveStatsYear("26", now)).toThrow("Invalid commits_year");
    expect(() => resolveStatsYear("2027", now)).toThrow("Invalid commits_year");
  });
});
