import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { UserInfo } from "../src/user_info.js";
import { Card as TrophyCard } from "../src/card.js";
import { COLORS } from "../src/theme.js";
import { renderContributionsCard } from "../src/cards/contributions.js";
import { computeContributionStats } from "../src/fetchers/contributions.js";
registerHooks({
  resolve(specifier, context, next) {
    return specifier === "emoji-name-map" ? {url:"audit:emoji",shortCircuit:true} : next(specifier, context);
  },
  load(url, context, next) {
    return url === "audit:emoji" ? {format:"module",source:"export default new Map()",shortCircuit:true} : next(url, context);
  }
});
const { renderContributionStatsCard } = await import("../src/cards/contribution-stats.js");
const { renderError } = await import("../src/common/render.js");
const trophyFixture = JSON.parse(
  readFileSync(
    new URL("../tests/fixtures/trophy-user-info.json", import.meta.url),
    "utf8",
  ),
);
const contributionFixture = JSON.parse(
  readFileSync(
    new URL("../tests/fixtures/contributions-user.json", import.meta.url),
    "utf8",
  ),
);
const contributionCalendar =
  contributionFixture.data.user.contributionsCollection.contributionCalendar;
const contributionDays = contributionCalendar.weeks.flatMap(
  (week) => week.contributionDays,
);
const contributionData = {
  username: contributionFixture.data.user.login,
  year: 2024,
  rangeKind: "year",
  ...computeContributionStats(contributionDays, {
    fromDate: "2024-01-01",
    toDate: "2024-12-31",
    totalContributions: contributionCalendar.totalContributions,
  }),
};

const RealDate = globalThis.Date;

class FixedDate extends RealDate {
  constructor(...args) {
    if (args.length === 0) {
      super("2026-01-01T00:00:00.000Z");
    } else {
      super(...args);
    }
  }

  static now() {
    return new RealDate("2026-01-01T00:00:00.000Z").getTime();
  }
}

globalThis.Date = FixedDate;

const userInfo = UserInfo.fromCombined(trophyFixture);

const trophyCases = [
  ["trophy/default", "trophy/default.svg", "default", 8, 3, 0, 0, false, false],
  ["trophy/flat", "trophy/flat.svg", "flat", 8, 3, 0, 0, false, false],
  ["trophy/onedark", "trophy/onedark.svg", "onedark", 8, 3, 0, 0, false, false],
  ["trophy/gruvbox", "trophy/gruvbox.svg", "gruvbox", 8, 3, 0, 0, false, false],
  ["trophy/dracula", "trophy/dracula.svg", "dracula", 8, 3, 0, 0, false, false],
  ["trophy/nord", "trophy/nord.svg", "nord", 8, 3, 0, 0, false, false],
  ["trophy/no-bg", "trophy/no-bg.svg", "default", 8, 3, 0, 0, true, false],
  [
    "trophy/no-frame",
    "trophy/no-frame.svg",
    "default",
    8,
    3,
    0,
    0,
    false,
    true,
  ],
  [
    "trophy/column-3",
    "trophy/column-3.svg",
    "default",
    3,
    3,
    0,
    0,
    false,
    false,
  ],
  [
    "trophy/column-3-row-2",
    "trophy/column-3-row-2.svg",
    "default",
    3,
    2,
    0,
    0,
    false,
    false,
  ],
  [
    "trophy/margins",
    "trophy/margins.svg",
    "default",
    8,
    3,
    15,
    12,
    false,
    false,
  ],
  [
    "trophy/adaptive-column",
    "trophy/adaptive-column.svg",
    "default",
    -1,
    3,
    0,
    0,
    false,
    false,
  ],
];

const outputs = [];

for (const [
  name,
  file,
  theme,
  column,
  row,
  marginWidth,
  marginHeight,
  noBackground,
  noFrame,
] of trophyCases) {
  const card = new TrophyCard(
    [],
    [],
    column,
    row,
    110,
    marginWidth,
    marginHeight,
    noBackground,
    noFrame,
  );
  outputs.push([
    name,
    file,
    card.render(userInfo, COLORS[theme] ?? COLORS.default),
  ]);
}

for (const [name, file, titles, ranks] of [
  ["trophy/title-stars", "trophy/title-stars.svg", ["Stars"], []],
  ["trophy/rank-sss", "trophy/rank-sss.svg", [], ["SSS"]],
  [
    "trophy/exclude-title-stars",
    "trophy/exclude-title-stars.svg",
    ["-Stars"],
    [],
  ],
  ["trophy/exclude-rank-sss", "trophy/exclude-rank-sss.svg", [], ["-SSS"]],
]) {
  const card = new TrophyCard(titles, ranks, 8, 3, 110, 0, 0, false, false);
  outputs.push([name, file, card.render(userInfo, COLORS.default)]);
}

outputs.push(
  ["contributions/vertical", "contributions.svg", renderContributionsCard(contributionData, { animate: false })],
  ["contribution-stats/cards", "contribution-stats-cards.svg", renderContributionStatsCard(contributionData, { theme: "tokyonight" })],
  ["contribution-stats/donut", "contribution-stats-donut.svg", renderContributionStatsCard(contributionData, { layout: "donut", theme: "dracula" })],
  ["error", "error.svg", renderError({ message: "Could not fetch user.", secondaryMessage: "USER_NOT_FOUND" })],
  ["error/no-link", "error-no-link.svg", renderError({ message: "Something went wrong", secondaryMessage: "An upstream request failed", renderOptions: { show_repo_link: false } })],
);
let failures = 0;
for (const [name, file, actual] of outputs) {
  const expected = readFileSync(new URL(`../parity/golden/${file}`, import.meta.url), "utf8");
  if (actual === expected) console.log(`PASS ${name}`);
  else { failures++; console.error(`FAIL ${name}`); }
}
console.log(`${outputs.length - failures}/${outputs.length} included golden comparisons matched byte-for-byte`);
process.exitCode = failures ? 1 : 0;
