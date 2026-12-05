import { describe, expect, it } from "@jest/globals";
import { readFileSync } from "node:fs";
import {
  addDays,
  computeContributionStats,
  getContributionDateRange,
} from "../src/fetchers/contributions.js";
import {
  getVerticalMonthData,
  renderContributionsCard,
} from "../src/cards/contributions.js";

const fixture = JSON.parse(
  readFileSync(
    new URL("./fixtures/contributions-user.json", import.meta.url),
    "utf8",
  ),
);
const calendar = fixture.data.user.contributionsCollection.contributionCalendar;
const fixtureDays = calendar.weeks.flatMap((week) => week.contributionDays);
const fixtureStats = {
  username: fixture.data.user.login,
  year: 2024,
  rangeKind: "year",
  ...computeContributionStats(fixtureDays, {
    fromDate: "2024-01-01",
    toDate: "2024-12-31",
    totalContributions: calendar.totalContributions,
    currentDate: "2024-12-31",
  }),
};

describe("contribution card renderer", () => {
  it("matches the checked-in fixture-user SVG snapshot", () => {
    const expected = readFileSync(
      new URL("../parity/golden/contributions.svg", import.meta.url),
      "utf8",
    );
    expect(renderContributionsCard(fixtureStats, { animate: false })).toBe(
      expected,
    );
  });

  it("renders the palette, theme, layout, and line sample matrix", () => {
    const palettes = [
      "github-green",
      "ocean-blue",
      "purple-haze",
      "sunset-orange",
      "dracula",
      "tokyonight",
    ];
    const themes = ["default", "radical", "tokyonight", "flat", "darkhub"];
    const layouts = ["vertical", "classic"];
    const lineOptions = [false, true];
    let rendered = 0;

    for (const palette of palettes) {
      for (const theme of themes) {
        for (const layout of layouts) {
          for (const hide_line of lineOptions) {
            const svg = renderContributionsCard(fixtureStats, {
              palette,
              theme,
              layout,
              hide_line,
              animate: false,
            });
            expect(svg).toMatch(/^<svg /);
            expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
            expect(svg).not.toContain("undefined");
            expect(svg).not.toContain("NaN");
            expect(svg).not.toContain("<script");
            expect(svg).toMatch(/viewBox="0 0 \d+ \d+"/);
            expect(svg).toContain('data-level="');
            expect(svg.includes('class="contribution-line')).toBe(!hide_line);
            rendered += 1;
          }
        }
      }
    }
    expect(rendered).toBe(120);
  });

  it("centers the title, total and range", () => {
    const svg = renderContributionsCard(fixtureStats, { animate: false });
    expect(svg).toContain("2024 Contributions");
    expect(svg).toContain('class="card-title" x="560" y="30"');
    expect(svg).toContain(
      'class="total-value" x="560" y="54" text-anchor="middle"',
    );
    expect(svg).toContain(
      'class="date-range" x="560" y="74" text-anchor="middle"',
    );
    expect(svg).toContain("Jan 1, 2024");
    expect(svg).toContain("Dec 31, 2024");
  });

  it("renders a dynamic current-year title, exact range, twelve month rows, and streaks for mocked request dates", () => {
    const cases = [
      {
        now: "2026-01-01T00:00:00.000Z",
        expectedTitle: "2026 Contributions",
        expectedRange: "Jan 1, 2026 – Jan 1, 2026",
        expectedStreak: 1,
        expectedFutureMonths: 11,
      },
      {
        now: "2026-02-28T12:30:00.000Z",
        expectedTitle: "2026 Contributions",
        expectedRange: "Jan 1, 2026 – Feb 28, 2026",
        expectedStreak: 2,
        expectedFutureMonths: 10,
      },
      {
        now: "2026-12-04T12:00:00.000Z",
        expectedTitle: "2026 Contributions",
        expectedRange: "Jan 1, 2026 – Dec 4, 2026",
        expectedStreak: 2,
        expectedFutureMonths: 0,
      },
      {
        now: "2026-12-31T23:30:00.000Z",
        expectedTitle: "2026 Contributions",
        expectedRange: "Jan 1, 2026 – Dec 31, 2026",
        expectedStreak: 2,
        expectedFutureMonths: 0,
      },
      {
        now: "2026-12-31T23:59:59.000Z",
        expectedTitle: "2026 Contributions",
        expectedRange: "Jan 1, 2026 – Dec 31, 2026",
        expectedStreak: 2,
        expectedFutureMonths: 0,
      },
      {
        now: "2027-01-01T00:00:00.000Z",
        expectedTitle: "2027 Contributions",
        expectedRange: "Jan 1, 2027 – Jan 1, 2027",
        expectedStreak: 1,
        expectedFutureMonths: 11,
      },
      {
        now: "2027-01-01T00:30:00.000Z",
        expectedTitle: "2027 Contributions",
        expectedRange: "Jan 1, 2027 – Jan 1, 2027",
        expectedStreak: 1,
        expectedFutureMonths: 11,
      },
    ];

    for (const testCase of cases) {
      const range = getContributionDateRange({
        now: new Date(testCase.now),
      });
      const endDate = range.toDate;
      const previousDate = addDays(endDate, -1);
      const days =
        previousDate >= range.fromDate
          ? [
              { date: previousDate, contributionCount: 1 },
              { date: endDate, contributionCount: 1 },
            ]
          : [{ date: endDate, contributionCount: 2 }];
      const data = {
        username: "fixture-user",
        year: range.year,
        rangeKind: range.rangeKind,
        ...computeContributionStats(days, {
          fromDate: range.fromDate,
          toDate: range.toDate,
          totalContributions: 791,
          currentDate: endDate,
        }),
      };
      const svg = renderContributionsCard(data, { animate: false });

      expect(svg).toContain(testCase.expectedTitle);
      expect(svg).toContain(testCase.expectedRange);
      expect(svg).toContain("791 contributions");
      expect(data.currentStreak).toBe(testCase.expectedStreak);
      expect(data.longestStreak).toBe(testCase.expectedStreak);
      expect((svg.match(/class="month-label/g) || []).length).toBe(12);
      expect(
        (svg.match(/class="month-label future-month-label"/g) || []).length,
      ).toBe(testCase.expectedFutureMonths);
    }
  });

  it("keeps leap-day and calendar-start weekday positions date-derived", () => {
    const leapRange = getContributionDateRange({
      now: new Date("2028-02-29T10:00:00.000Z"),
    });
    expect(leapRange.fromDate).toBe("2028-01-01");
    expect(leapRange.toDate).toBe("2028-02-29");
    const leapDays = [
      { date: "2028-02-28", contributionCount: 1 },
      { date: "2028-02-29", contributionCount: 2 },
    ];
    const leapStats = {
      username: "fixture-user",
      year: leapRange.year,
      rangeKind: leapRange.rangeKind,
      ...computeContributionStats(leapDays, {
        fromDate: leapRange.fromDate,
        toDate: leapRange.toDate,
        totalContributions: 791,
        currentDate: leapRange.toDate,
      }),
    };
    const leapSvg = renderContributionsCard(leapStats, { animate: false });
    expect(leapSvg).toContain("2028 Contributions");
    expect(leapSvg).toContain("Jan 1, 2028 – Feb 29, 2028");
    expect(leapStats.currentStreak).toBe(2);
    expect(leapStats.longestStreak).toBe(2);
    expect((leapSvg.match(/class="month-label/g) || []).length).toBe(12);

    const sundayStart = getVerticalMonthData(
      [{ date: "2023-01-01", contributionCount: 1 }],
      "sun",
      2023,
      "2023-01-01",
    );
    const sundayCell = sundayStart.cells.find((cell) =>
      cell.dates.includes("2023-01-01"),
    );
    expect(sundayCell.weekday).toBe(0);
    expect(sundayCell.weekSlot).toBe(0);

    const mondayStart = getVerticalMonthData(
      [{ date: "2024-01-01", contributionCount: 1 }],
      "mon",
      2024,
      "2024-01-01",
    );
    const mondayCell = mondayStart.cells.find((cell) =>
      cell.dates.includes("2024-01-01"),
    );
    expect(mondayCell.weekday).toBe(0);
    expect(mondayCell.weekSlot).toBe(0);
  });

  it("generates the title from a rolling date range", () => {
    const rollingData = {
      ...fixtureStats,
      rangeKind: "rolling",
      fromDate: "2025-12-05",
      toDate: "2026-12-04",
    };
    const svg = renderContributionsCard(rollingData, { animate: false });
    expect(svg).toContain("Contributions: Dec 2025 – Dec 2026");
  });

  it("uses a custom title when provided", () => {
    const svg = renderContributionsCard(fixtureStats, {
      custom_title: "My Contribution History",
      animate: false,
    });
    expect(svg).toContain("My Contribution History");
    expect(svg).not.toContain("2024 Contributions");
  });

  it("maps legacy locale identifiers to supported Intl locales", () => {
    const chinese = renderContributionsCard(fixtureStats, {
      locale: "cn",
      animate: false,
    });
    const korean = renderContributionsCard(fixtureStats, {
      locale: "kr",
      animate: false,
    });
    expect(chinese).toContain("年");
    expect(korean).toContain("년");
  });

  it("supports weekly line detail and Sunday-first weekday ordering", () => {
    const svg = renderContributionsCard(fixtureStats, {
      line_by: "week",
      week_start: "sun",
      show_stats: true,
      animate: false,
    });
    expect(svg).toContain('class="weekday-label"');
    expect(svg).toContain(">SUN</text>");
    expect(svg).toContain(">MON</text>");
    expect(svg).toContain('class="busiest-callout"');
    expect(svg).toContain('stroke-width="2"');
    expect(svg).toContain("TOTAL CONTRIBUTIONS");
    expect(svg).toContain("CURRENT STREAK");
    expect(svg).toContain("LONGEST STREAK");
  });

  it("escapes custom titles and accepts sanitized custom colors", () => {
    const svg = renderContributionsCard(fixtureStats, {
      custom_title: '<script>alert("x")</script>',
      line_color: "fff",
      line_color2: "aabbccdd",
      cell_colors: "161b22,0e4429,006d32,26a641,39d353",
      animate: false,
    });
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("#fff");
    expect(svg).toContain("#aabbccdd");
    const controlSafe = renderContributionsCard(fixtureStats, {
      custom_title: "Safe\u0000\u0001 title",
      animate: false,
    });
    expect(controlSafe).toContain("Safe title");
    expect(controlSafe).not.toMatch(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/);
  });

  it("falls back safely for hostile background and color values", () => {
    const svg = renderContributionsCard(fixtureStats, {
      bg_color: 'url(javascript:alert("x"))',
      title_color: 'fff;fill:url("javascript:alert(1)")',
      line_color: '";onload="alert(1)',
      cell_colors: "fff,000,abc,123,456;fill:red",
      animate: false,
    });
    expect(svg).not.toContain("javascript:");
    expect(svg).not.toContain("onload=");
    expect(svg).not.toContain("fill:red");
    expect(svg).toContain("<svg");
  });

  it("fits the header and chart at the minimum and maximum widths", () => {
    for (const width of [640, 1800]) {
      for (const layout of ["vertical", "classic"]) {
        const svg = renderContributionsCard(fixtureStats, {
          width,
          layout,
          show_stats: true,
          animate: false,
        });
        expect(svg).toContain(`width="${width}"`);
        expect(svg).not.toContain("NaN");
        expect(svg).not.toContain("undefined");
        expect(svg).toContain("data-fit-width");
      }
    }
  });

  it("respects reduced-motion CSS and animation opt-out", () => {
    const animated = renderContributionsCard(fixtureStats);
    const staticSvg = renderContributionsCard(fixtureStats, {
      animate: false,
    });
    expect(animated).toContain("prefers-reduced-motion: reduce");
    expect(animated).toContain("animated-cell");
    expect(staticSvg).not.toContain('class="contribution-cell animated-cell"');
    expect(staticSvg).not.toContain('class="contribution-line animated-line"');
  });
});
