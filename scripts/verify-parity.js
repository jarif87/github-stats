import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { UserInfo } from "../src/user_info.js";
import { Card as TrophyCard } from "../src/card.js";
import { COLORS } from "../src/theme.js";
import { renderStatsCard } from "../src/cards/stats.js";
import { renderTopLanguages } from "../src/cards/top-languages.js";
import { renderRepoCard } from "../src/cards/repo.js";
import { renderGistCard } from "../src/cards/gist.js";
import { renderWakatimeCard } from "../src/cards/wakatime.js";
import { renderContributionsCard } from "../src/cards/contributions.js";
import { renderContributionStatsCard } from "../src/cards/contribution-stats.js";
import { computeContributionStats } from "../src/fetchers/contributions.js";
import { renderError } from "../src/common/render.js";
import {
  stats,
  langs,
  data_repo,
  gist,
  wakaTimeData,
} from "../tests/fixtures/parity-data.js";

process.env.NODE_ENV = "production";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const goldenRoot = resolve(projectRoot, "parity/golden");
const trophyFixture = JSON.parse(
  readFileSync(
    resolve(projectRoot, "tests/fixtures/trophy-user-info.json"),
    "utf8",
  ),
);
const contributionFixture = JSON.parse(
  readFileSync(
    resolve(projectRoot, "tests/fixtures/contributions-user.json"),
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
  ["stats", "stats.svg", renderStatsCard(stats)],
  [
    "top-langs/normal",
    "top-langs-normal.svg",
    renderTopLanguages(langs, { layout: "normal" }),
  ],
  [
    "top-langs/bars",
    "top-langs-bars.svg",
    renderTopLanguages(langs, { layout: "bars" }),
  ],
  [
    "top-langs/pie",
    "top-langs-pie.svg",
    renderTopLanguages(langs, { layout: "pie" }),
  ],
  [
    "top-langs/ranked",
    "top-langs-ranked.svg",
    renderTopLanguages(langs, { layout: "ranked" }),
  ],
  [
    "top-langs/horizontal",
    "top-langs-horizontal.svg",
    renderTopLanguages(langs, { layout: "horizontal" }),
  ],
  [
    "top-langs/column",
    "top-langs-column.svg",
    renderTopLanguages(langs, { layout: "column", theme: "tokyonight" }),
  ],
  [
    "top-langs/compact",
    "top-langs-compact.svg",
    renderTopLanguages(langs, { layout: "compact" }),
  ],
  [
    "top-langs/donut",
    "top-langs-donut.svg",
    renderTopLanguages(langs, { layout: "donut" }),
  ],
  [
    "top-langs/donut-vertical",
    "top-langs-donut-vertical.svg",
    renderTopLanguages(langs, { layout: "donut-vertical" }),
  ],
  [
    "contributions/vertical",
    "contributions.svg",
    renderContributionsCard(contributionData, { animate: false }),
  ],
  [
    "contribution-stats/cards",
    "contribution-stats-cards.svg",
    renderContributionStatsCard(contributionData, { theme: "tokyonight" }),
  ],
  [
    "contribution-stats/donut",
    "contribution-stats-donut.svg",
    renderContributionStatsCard(contributionData, {
      layout: "donut",
      theme: "dracula",
    }),
  ],
  ["pin", "pin.svg", renderRepoCard(data_repo.repository)],
  ["gist", "gist.svg", renderGistCard(gist)],
  ["wakatime", "wakatime.svg", renderWakatimeCard(wakaTimeData.data)],
  [
    "error",
    "error.svg",
    renderError({
      message: "Could not fetch user.",
      secondaryMessage: "USER_NOT_FOUND",
    }),
  ],
  [
    "error/no-link",
    "error-no-link.svg",
    renderError({
      message: "Something went wrong",
      secondaryMessage: "An upstream request failed",
      renderOptions: { show_repo_link: false },
    }),
  ],
);

let failed = 0;
const updateGoldens = process.argv.includes("--update");

for (const [name, file, actual] of outputs) {
  const target = resolve(goldenRoot, file);
  if (updateGoldens) {
    mkdirSync(resolve(target, ".."), { recursive: true });
    writeFileSync(target, actual);
    process.stdout.write(`UPDATED ${name}\\n`);
    continue;
  }
  const expected = readFileSync(target, "utf8");

  try {
    assert.equal(actual, expected);
    process.stdout.write(`PASS ${name}\\n`);
  } catch {
    failed++;
    let offset = 0;
    while (
      offset < actual.length &&
      offset < expected.length &&
      actual[offset] === expected[offset]
    ) {
      offset++;
    }
    const actualExcerpt = actual.slice(Math.max(0, offset - 80), offset + 160);
    const expectedExcerpt = expected.slice(
      Math.max(0, offset - 80),
      offset + 160,
    );
    process.stderr.write(
      `FAIL ${name} at byte ${offset}\\nExpected: ${JSON.stringify(expectedExcerpt)}\\nActual:   ${JSON.stringify(actualExcerpt)}\\n`,
    );
  }
}

if (updateGoldens) {
  process.stdout.write(`Updated ${outputs.length} SVG golden files.\\n`);
} else if (failed > 0) {
  process.stderr.write(`${failed} parity comparison(s) failed.\\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(
    `All ${outputs.length} SVG parity comparisons passed.\\n`,
  );
}
