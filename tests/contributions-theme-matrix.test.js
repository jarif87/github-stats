import { describe, expect, it } from "@jest/globals";
import { readFileSync } from "node:fs";
import { renderContributionsCard } from "../src/cards/contributions.js";
import { palettes } from "../src/common/palettes.js";
import {
  contrastRatio,
  contributionThemeNames,
  getBackgroundColorStops,
  getBackgroundRepresentative,
  resolveContributionColors,
} from "../src/common/themeAdapter.js";
import { computeContributionStats } from "../src/fetchers/contributions.js";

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

const fontSizes = {
  "card-title": 21,
  "total-value": 17,
  "date-range": 10,
  "month-label": 10,
  "weekday-label": 10,
  "stat-label": 8,
  "stat-value": 12,
};

const validateTextBounds = (document, width, height) => {
  const issues = [];
  for (const text of document.querySelectorAll("text")) {
    const x = Number(text.getAttribute("x"));
    const y = Number(text.getAttribute("y"));
    const fitWidth = Number(text.getAttribute("data-fit-width"));
    const textLength = text.hasAttribute("textLength")
      ? Number(text.getAttribute("textLength"))
      : null;
    const className = text.getAttribute("class") || "";
    const classKey = className
      .split(/\\s+/)
      .find((name) => Object.hasOwn(fontSizes, name));
    const fontSize = fontSizes[classKey] || 10;
    const estimatedWidth =
      textLength === null
        ? text.textContent.length * fontSize * 0.57
        : textLength;
    const renderedWidth = Math.min(estimatedWidth, fitWidth);
    const anchor = text.getAttribute("text-anchor") || "start";
    const left =
      anchor === "end"
        ? x - renderedWidth
        : anchor === "middle"
          ? x - renderedWidth / 2
          : x;
    const right = left + renderedWidth;

    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(fitWidth) ||
      fitWidth <= 0 ||
      y < 0 ||
      y > height ||
      left < -1 ||
      right > width + 1 ||
      (textLength !== null && textLength > fitWidth + 0.01) ||
      (textLength === null && estimatedWidth > fitWidth + 0.01)
    ) {
      issues.push({
        text: text.textContent,
        x,
        y,
        fitWidth,
        left,
        right,
        width,
        height,
      });
    }
  }
  return issues;
};

describe("contribution graph theme and palette matrix", () => {
  it(
    "renders valid, accessible, unclipped SVG for every theme, palette, and layout",
    () => {
      const offenders = [];
      let rendered = 0;

      expect(contributionThemeNames).toHaveLength(101);
      expect(Object.keys(palettes)).toHaveLength(20);

      for (const theme of contributionThemeNames) {
        const colors = resolveContributionColors({ theme });
        const background = getBackgroundRepresentative(colors.bgColor);
        const backgroundStops = getBackgroundColorStops(colors.bgColor);
        const titleContrast = Math.min(
          ...backgroundStops.map((stop) =>
            contrastRatio(colors.titleColor, stop),
          ),
        );
        const textContrast = Math.min(
          ...backgroundStops.map((stop) =>
            contrastRatio(colors.textColor, stop),
          ),
        );

        if (titleContrast < 3 || textContrast < 3) {
          offenders.push({
            theme,
            background,
            backgroundStops,
            titleColor: colors.titleColor,
            titleContrast,
            textColor: colors.textColor,
            textContrast,
          });
        }

        for (const palette of Object.keys(palettes)) {
          for (const layout of ["vertical", "classic"]) {
            const svg = renderContributionsCard(fixtureStats, {
              theme,
              palette,
              layout,
              animate: false,
            });
            const document = new DOMParser().parseFromString(
              svg,
              "image/svg+xml",
            );
            const parserError = document.querySelector("parsererror");
            const root = document.documentElement;
            const viewBox = root.getAttribute("viewBox").split(/\s+/).map(Number);
            const width = viewBox[2];
            const height = viewBox[3];

            expect(parserError).toBeNull();
            expect(root.localName).toBe("svg");
            expect(svg).not.toMatch(/NaN|undefined/);
            expect(svg).not.toContain("<script");
            expect(svg).not.toMatch(/<image\b|@import|url\((?!#)/i);
            expect(svg).toContain('data-level="');

            expect(
              validateTextBounds(document, width, height),
            ).toEqual([]);
            rendered += 1;
          }
        }
      }

      expect(offenders).toEqual([]);
      expect(rendered).toBe(101 * 20 * 2);
    },
    180000,
  );
});
