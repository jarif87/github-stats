import { describe, expect, it } from "@jest/globals";
import { readFileSync } from "node:fs";
import { computeContributionStats } from "../src/fetchers/contributions.js";
import { renderContributionStatsCard } from "../src/cards/contribution-stats.js";
import { themes } from "../themes/index.js";

const fixture = JSON.parse(
  readFileSync(
    new URL("./fixtures/contributions-user.json", import.meta.url),
    "utf8",
  ),
);
const calendar = fixture.data.user.contributionsCollection.contributionCalendar;
const days = calendar.weeks.flatMap((week) => week.contributionDays);
const data = {
  username: fixture.data.user.login,
  year: 2024,
  ...computeContributionStats(days, {
    fromDate: "2024-01-01",
    toDate: "2024-12-31",
    totalContributions: calendar.totalContributions,
  }),
};

describe("contribution statistics card renderer", () => {
  it.each(["cards", "donut"])("renders the %s layout", (layout) => {
    const svg = renderContributionStatsCard(data, {
      layout,
      theme: "tokyonight",
    });
    expect(svg).toContain("<svg");
    expect(svg).toContain("TOTAL CONTRIBUTIONS");
    expect(svg).toContain("CURRENT STREAK");
    expect(svg).toContain("LONGEST STREAK");
    expect(svg).toContain("791");
    expect(svg).not.toContain("<script");
    expect(svg).not.toContain("undefined");
  });

  it("renders both designs with every shared theme", () => {
    for (const theme of Object.keys(themes)) {
      for (const layout of ["cards", "donut"]) {
        const svg = renderContributionStatsCard(data, { theme, layout });
        expect(svg).toContain("<svg");
        expect(svg).not.toContain("undefined");
      }
    }
    expect(Object.keys(themes)).toHaveLength(75);
  });

  it("shows a separate non-overlapping date range under each metric", () => {
    const svg = renderContributionStatsCard(data, {
      layout: "cards",
      width: 360,
      theme: "tokyonight",
    });
    expect(svg).toContain('data-testid="total-range"');
    expect(svg).toContain('data-testid="current-streak-range"');
    expect(svg).toContain('data-testid="longest-streak-range"');
    expect(svg).toContain("Jan 1, 2024");
    expect(svg).toContain("Dec 31, 2024");
    expect(svg).toContain("CURRENT STREAK");
    expect(svg).toContain("LONGEST STREAK");
  });

  it("fits long metric values and dates within both layouts at minimum width", () => {
    const longData = {
      ...data,
      totalContributions: 123456789012345,
      currentStreak: 12345,
      longestStreak: 98765,
      currentStreakStart: "2026-01-01",
      currentStreakEnd: "2026-12-02",
      longestStreakStart: "2025-09-25",
      longestStreakEnd: "2026-12-02",
    };
    for (const layout of ["cards", "donut"]) {
      const svg = renderContributionStatsCard(longData, {
        layout,
        width: 360,
        theme: "dracula",
      });
      expect(svg).toContain('viewBox="0 0 360');
      expect(svg).toContain('textLength="');
      expect(svg).not.toContain("undefined");
      expect(svg).not.toContain("<script");
    }
  });

  it("supports all existing themes and custom frame colors", () => {
    const svg = renderContributionStatsCard(data, {
      layout: "donut",
      theme: "dracula",
      title_color: "ff79c6",
      text_color: "f8f8f2",
      bg_color: "282a36",
      border_color: "bd93f9",
      hide_border: true,
      border_radius: 18,
    });
    expect(svg).toContain("#ff79c6");
    expect(svg).toContain("#f8f8f2");
    expect(svg).toContain('stroke-opacity="0"');
    expect(svg).toContain('rx="18"');
  });

  it("escapes custom titles and fits long values inside the card", () => {
    const longData = {
      ...data,
      totalContributions: 123456789,
      currentStreak: 12345,
      longestStreak: 98765,
    };
    const svg = renderContributionStatsCard(longData, {
      width: 360,
      custom_title: '<script>alert("x")</script>',
    });
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).not.toContain("<script>");
    expect(svg).toContain('viewBox="0 0 360 220"');
  });
});
