import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { readFileSync } from "node:fs";
import {
  GRAPHQL_CONTRIBUTIONS_QUERY,
  computeContributionStats,
  fetchContributions,
  getContributionDateRange,
} from "../src/fetchers/contributions.js";

const fixture = JSON.parse(
  readFileSync(
    new URL("./fixtures/contributions-user.json", import.meta.url),
    "utf8",
  ),
);
fixture.data.user.createdAt = "2010-04-12T00:00:00Z";
const mock = new MockAdapter(axios);
const DAY_MS = 24 * 60 * 60 * 1000;

beforeEach(() => {
  mock.reset();
});

afterEach(() => {
  mock.reset();
});

describe("contribution date ranges", () => {
  it("defaults to the current UTC calendar year to date", () => {
    const cases = [
      ["2026-01-01T00:00:00.000Z", "2026-01-01", "2026-01-01"],
      ["2026-02-28T12:30:00.000Z", "2026-01-01", "2026-02-28"],
      ["2026-12-04T12:00:00.000Z", "2026-01-01", "2026-12-04"],
      ["2026-12-31T23:59:59.000Z", "2026-01-01", "2026-12-31"],
      ["2027-01-01T00:00:00.000Z", "2027-01-01", "2027-01-01"],
    ];

    for (const [now, fromDate, toDate] of cases) {
      expect(getContributionDateRange({ now: new Date(now) })).toMatchObject({
        year: Number(toDate.slice(0, 4)),
        rangeKind: "year",
        fromDate,
        toDate,
        from: `${fromDate}T00:00:00Z`,
        to: new Date(now).toISOString(),
      });
    }
  });

  it("uses the selected calendar year and ends the current year at request time", () => {
    expect(
      getContributionDateRange({
        year: "2025",
        now: new Date("2026-12-04T12:00:00.000Z"),
      }),
    ).toEqual({
      year: 2025,
      rangeKind: "year",
      fromDate: "2025-01-01",
      toDate: "2025-12-31",
      from: "2025-01-01T00:00:00Z",
      to: "2025-12-31T23:59:59Z",
    });

    expect(
      getContributionDateRange({
        year: "2026",
        now: new Date("2026-02-28T12:30:00.000Z"),
      }),
    ).toMatchObject({
      year: 2026,
      fromDate: "2026-01-01",
      toDate: "2026-02-28",
      to: "2026-02-28T12:30:00.000Z",
    });
  });

  it("uses a rolling range only when explicitly requested", () => {
    const range = getContributionDateRange({
      range: "rolling",
      now: new Date("2026-01-01T00:30:00.000Z"),
    });
    const difference =
      new Date(`${range.toDate}T00:00:00.000Z`).getTime() -
      new Date(`${range.fromDate}T00:00:00.000Z`).getTime();
    expect(difference / DAY_MS + 1).toBe(365);
    expect(range.fromDate).toBe("2025-01-02");
    expect(range.toDate).toBe("2026-01-01");
    expect(range.rangeKind).toBe("rolling");
    expect(range.to).toBe("2026-01-01T00:30:00.000Z");
  });

  it("accepts a valid custom range including leap day", () => {
    expect(
      getContributionDateRange({
        from: "2024-02-28",
        to: "2024-03-01",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).toMatchObject({
      year: 2024,
      rangeKind: "custom",
      fromDate: "2024-02-28",
      toDate: "2024-03-01",
      from: "2024-02-28T00:00:00Z",
      to: "2024-03-01T23:59:59Z",
    });
  });

  it("allows an inclusive custom range of 366 days and rejects 367 days", () => {
    expect(() =>
      getContributionDateRange({
        from: "2025-01-01",
        to: "2026-01-01",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).not.toThrow();

    expect(() =>
      getContributionDateRange({
        from: "2024-01-01",
        to: "2025-01-01",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).toThrow("366 days");
  });

  it("rejects a custom end date in the future", () => {
    expect(() =>
      getContributionDateRange({
        from: "2026-01-01",
        to: "2026-12-05",
        now: new Date("2026-12-04T23:59:00.000Z"),
      }),
    ).toThrow("cannot be in the future");
  });

  it("rejects invalid dates, reversed dates, incomplete ranges, and range conflicts", () => {
    expect(() =>
      getContributionDateRange({
        from: "2024-02-30",
        to: "2024-03-01",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).toThrow("valid calendar date");
    expect(() =>
      getContributionDateRange({
        from: "2024-03-01",
        to: "2024-02-28",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).toThrow("on or after");
    expect(() =>
      getContributionDateRange({
        from: "2024-01-01",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).toThrow("Both from and to");
    expect(() =>
      getContributionDateRange({
        year: "2025",
        from: "2025-01-01",
        to: "2025-12-31",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).toThrow("either year or from/to");
    expect(() =>
      getContributionDateRange({
        range: "rolling",
        year: "2025",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).toThrow("range=rolling separately");
  });

  it("rejects future and malformed calendar years", () => {
    expect(() =>
      getContributionDateRange({
        year: "2027",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).toThrow("future");
    expect(() =>
      getContributionDateRange({
        year: "24",
        now: new Date("2026-12-04T00:00:00.000Z"),
      }),
    ).toThrow("four-digit");
  });

  it("uses UTC dates at both sides of a year boundary", () => {
    const beforeBoundary = getContributionDateRange({
      now: new Date("2026-12-31T23:30:00.000Z"),
    });
    const afterBoundary = getContributionDateRange({
      now: new Date("2027-01-01T00:30:00.000Z"),
    });
    expect(beforeBoundary.fromDate).toBe("2026-01-01");
    expect(beforeBoundary.toDate).toBe("2026-12-31");
    expect(afterBoundary.fromDate).toBe("2027-01-01");
    expect(afterBoundary.toDate).toBe("2027-01-01");
  });

  it("handles leap years using computed UTC calendar dates", () => {
    const range = getContributionDateRange({
      now: new Date("2028-02-29T10:00:00.000Z"),
    });
    expect(range.fromDate).toBe("2028-01-01");
    expect(range.toDate).toBe("2028-02-29");
  });
});

describe("contribution GraphQL fetcher", () => {
  it("requests the contribution calendar fields and returns GitHub's exact total", async () => {
    let requestBody;
    mock.onPost("https://api.github.com/graphql").reply((config) => {
      requestBody = JSON.parse(config.data);
      return [200, fixture];
    });

    const result = await fetchContributions("fixture-user", {
      year: "2024",
      now: new Date("2026-12-04T12:00:00.000Z"),
    });

    expect(requestBody.query).toContain("contributionsCollection");
    expect(requestBody.query).toContain("contributionCalendar");
    expect(requestBody.query).toContain("createdAt");
    expect(requestBody.query).toContain("totalContributions");
    expect(requestBody.query).toContain("contributionCount");
    expect(requestBody.query).toContain("weekday");
    expect(requestBody.query).toContain("color");
    expect(requestBody.query).not.toMatch(/stargazers/i);
    expect(requestBody.variables).toEqual({
      login: "fixture-user",
      from: "2024-01-01T00:00:00Z",
      to: "2024-12-31T23:59:59Z",
    });
    expect(result.username).toBe("fixture-user");
    expect(result.rangeKind).toBe("year");
    expect(result.days).toHaveLength(366);
    expect(result.totalContributions).toBe(791);
    expect(result.busiestDay).toEqual({
      date: "2024-10-16",
      contributionCount: 68,
      weekday: 3,
    });
  });

  it("keeps a rolling default only when the shared fetcher receives no explicit date selection", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, fixture);
    const result = await fetchContributions("fixture-user", {
      now: new Date("2026-12-04T12:00:00.000Z"),
    });
    expect(result.rangeKind).toBe("rolling");
    expect(result.fromDate).toBe("2025-12-05");
    expect(result.toDate).toBe("2026-12-04");
  });

  it("passes a custom date range to the GraphQL request", async () => {
    let requestBody;
    mock.onPost("https://api.github.com/graphql").reply((config) => {
      requestBody = JSON.parse(config.data);
      return [200, fixture];
    });
    await fetchContributions("fixture-user", {
      from: "2024-02-01",
      to: "2024-03-01",
      now: new Date("2026-12-04T12:00:00.000Z"),
    });
    expect(requestBody.variables).toEqual({
      login: "fixture-user",
      from: "2024-02-01T00:00:00Z",
      to: "2024-03-01T23:59:59Z",
    });
  });

  it("returns a user-not-found error", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      errors: [
        {
          type: "NOT_FOUND",
          message: "Could not resolve to a User with the login of 'missing'.",
        },
      ],
    });
    await expect(
      fetchContributions("missing", {
        year: "2024",
        now: new Date("2026-12-04T12:00:00.000Z"),
      }),
    ).rejects.toThrow("Could not resolve to a User");
  });

  it("reports FORBIDDEN without retrying a restricted field", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      errors: [
        {
          type: "FORBIDDEN",
          message: "Resource not accessible by personal access token",
        },
      ],
    });
    await expect(
      fetchContributions("fixture-user", {
        year: "2024",
        now: new Date("2026-12-04T12:00:00.000Z"),
      }),
    ).rejects.toThrow("GitHub denied access to contribution data");
  });

  it("maps an HTTP FORBIDDEN response to the existing access error", async () => {
    mock.onPost("https://api.github.com/graphql").reply(403, {
      message: "Resource not accessible by personal access token",
    });
    await expect(
      fetchContributions("fixture-user", {
        year: "2024",
        now: new Date("2026-12-04T12:00:00.000Z"),
      }),
    ).rejects.toThrow("GitHub denied access to contribution data");
  });

  it("uses the shared retryer's rate-limit handling", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      errors: [{ type: "RATE_LIMITED", message: "API rate limit exceeded" }],
    });
    await expect(
      fetchContributions("fixture-user", {
        year: "2024",
        now: new Date("2026-12-04T12:00:00.000Z"),
      }),
    ).rejects.toThrow("rate limiting");
  });

  it("returns a zero-filled year for an empty contribution calendar", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      data: {
        user: {
          login: "fixture-user",
          createdAt: "2010-04-12T00:00:00Z",
          contributionsCollection: {
            contributionCalendar: {
              totalContributions: 0,
              weeks: [],
            },
          },
        },
      },
    });
    const result = await fetchContributions("fixture-user", {
      year: "2025",
      now: new Date("2026-12-04T00:00:00.000Z"),
    });
    expect(result.days).toHaveLength(365);
    expect(result.totalContributions).toBe(0);
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(0);
    expect(result.busiestDay).toBeNull();
  });

  it("rejects a selected year before the account creation year", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, fixture);
    await expect(
      fetchContributions("fixture-user", {
        year: "2009",
        now: new Date("2026-12-04T00:00:00.000Z"),
        validateAccountCreationYear: true,
      }),
    ).rejects.toThrow("earlier than the GitHub account creation year");
  });

  it("rejects a missing username", async () => {
    await expect(
      fetchContributions(undefined, {
        year: "2024",
        now: new Date("2026-12-04T12:00:00.000Z"),
      }),
    ).rejects.toThrow('Missing params "username"');
  });
});

describe("contribution statistics and streak math", () => {
  it("computes a longest streak across a year boundary", () => {
    const days = [
      { date: "2024-12-29", contributionCount: 1 },
      { date: "2024-12-30", contributionCount: 2 },
      { date: "2024-12-31", contributionCount: 1 },
      { date: "2025-01-01", contributionCount: 3 },
      { date: "2025-01-02", contributionCount: 1 },
      { date: "2025-01-03", contributionCount: 0 },
    ];
    const stats = computeContributionStats(days, {
      fromDate: "2024-12-29",
      toDate: "2025-01-03",
    });
    expect(stats.longestStreak).toBe(5);
    expect(stats.longestStreakStart).toBe("2024-12-29");
    expect(stats.longestStreakEnd).toBe("2025-01-02");
    expect(stats.currentStreak).toBe(5);
    expect(stats.totalContributions).toBe(8);
    expect(stats.activeDays).toBe(5);
    expect(stats.averagePerActiveDay).toBe(1.6);
  });

  it("uses today when today has contributions", () => {
    const days = [
      { date: "2026-12-02", contributionCount: 1 },
      { date: "2026-12-03", contributionCount: 2 },
      { date: "2026-12-04", contributionCount: 3 },
    ];
    const stats = computeContributionStats(days, {
      fromDate: "2026-12-02",
      toDate: "2026-12-04",
      currentDate: "2026-12-04",
    });
    expect(stats.currentStreak).toBe(3);
    expect(stats.currentStreakStart).toBe("2026-12-02");
    expect(stats.currentStreakEnd).toBe("2026-12-04");
  });

  it("uses yesterday when today has no contributions", () => {
    const days = [
      { date: "2026-12-02", contributionCount: 1 },
      { date: "2026-12-03", contributionCount: 2 },
      { date: "2026-12-04", contributionCount: 0 },
    ];
    const stats = computeContributionStats(days, {
      fromDate: "2026-12-02",
      toDate: "2026-12-04",
      currentDate: "2026-12-04",
    });
    expect(stats.currentStreak).toBe(2);
    expect(stats.currentStreakStart).toBe("2026-12-02");
    expect(stats.currentStreakEnd).toBe("2026-12-03");
  });

  it("keeps an older calendar year's streak historical, not current", () => {
    const days = [
      { date: "2024-12-30", contributionCount: 2 },
      { date: "2024-12-31", contributionCount: 3 },
    ];
    const stats = computeContributionStats(days, {
      fromDate: "2024-12-30",
      toDate: "2024-12-31",
      currentDate: "2026-12-04",
    });
    expect(stats.currentStreak).toBe(0);
    expect(stats.currentStreakStart).toBeNull();
    expect(stats.currentStreakEnd).toBeNull();
    expect(stats.longestStreakStart).toBe("2024-12-30");
    expect(stats.longestStreakEnd).toBe("2024-12-31");
  });

  it("counts leap day in a continuous streak", () => {
    const days = [
      { date: "2024-02-28", contributionCount: 1 },
      { date: "2024-02-29", contributionCount: 2 },
      { date: "2024-03-01", contributionCount: 1 },
    ];
    const stats = computeContributionStats(days, {
      fromDate: "2024-02-28",
      toDate: "2024-03-01",
      currentDate: "2024-03-01",
    });
    expect(stats.longestStreak).toBe(3);
    expect(stats.activeDays).toBe(3);
  });

  it("returns zero statistics for an empty date range", () => {
    const stats = computeContributionStats([], {
      fromDate: "2025-01-01",
      toDate: "2025-01-03",
      currentDate: "2025-01-03",
      totalContributions: 0,
    });
    expect(stats.days).toHaveLength(3);
    expect(stats.totalContributions).toBe(0);
    expect(stats.currentStreak).toBe(0);
    expect(stats.longestStreak).toBe(0);
    expect(stats.busiestDay).toBeNull();
    expect(stats.activeDays).toBe(0);
    expect(stats.averagePerActiveDay).toBe(0);
  });
});

describe("contribution GraphQL query", () => {
  it("requests only the contribution calendar and no restricted stargazers connection", () => {
    expect(GRAPHQL_CONTRIBUTIONS_QUERY).toContain("contributionsCollection");
    expect(GRAPHQL_CONTRIBUTIONS_QUERY).toContain("contributionCalendar");
    expect(GRAPHQL_CONTRIBUTIONS_QUERY).toContain("color");
    expect(GRAPHQL_CONTRIBUTIONS_QUERY).not.toContain("stargazers");
  });
});
