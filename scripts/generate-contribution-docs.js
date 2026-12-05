import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { themes as statsThemes } from "../themes/index.js";
import { COLORS as trophyThemes } from "../src/theme.js";
import { availableLocales } from "../src/translations.js";
import {
  CONTRIBUTION_DEFAULT_RANGE_DAYS,
  CONTRIBUTION_MAX_RANGE_DAYS_APART,
  CONTRIBUTION_OPTIONS,
  CONTRIBUTION_PALETTE_LEVELS,
} from "../src/common/contributionOptions.js";
import { themeRegistry } from "../src/common/themeRegistry.js";
import { contributionThemeNames } from "../src/common/themeAdapter.js";
import { palettes } from "../src/common/palettes.js";
import { renderContributionsCard } from "../src/cards/contributions.js";
import { computeContributionStats } from "../src/fetchers/contributions.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readmePath = resolve(root, "README.md");
const fixturePath = resolve(root, "tests/fixtures/contributions-user.json");
const previewDirectory = resolve(root, "docs/previews/contributions");
const startMarker = "<!-- CONTRIBUTIONS_GRAPH_SECTION_START -->";
const endMarker = "<!-- CONTRIBUTIONS_GRAPH_SECTION_END -->";
const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
const calendar = fixture.data.user.contributionsCollection.contributionCalendar;
const fixtureDays = calendar.weeks.flatMap((week) => week.contributionDays);
const fixtureData = {
  username: fixture.data.user.login,
  year: Number(fixtureDays[0].date.slice(0, 4)),
  rangeKind: "year",
  ...computeContributionStats(fixtureDays, {
    fromDate: `${fixtureDays[0].date.slice(0, 4)}-01-01`,
    toDate: `${fixtureDays[0].date.slice(0, 4)}-12-31`,
    totalContributions: calendar.totalContributions,
    currentDate: `${fixtureDays[0].date.slice(0, 4)}-12-31`,
  }),
};

const selectedThemePreviews = [
  "default",
  "dracula",
  "tokyonight",
  "radical",
  "nord",
  "github_dark",
  "ambient_gradient",
  "flat",
  "darkhub",
  "buddhism",
  "matrix",
  "aura",
];

const slug = (value) => value.replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
const themeSource = (name) => themeRegistry[name].source;

mkdirSync(previewDirectory, { recursive: true });

for (const design of [1, 2, 3]) {
  writeFileSync(
    resolve(previewDirectory, `design-${design}.svg`),
    renderContributionsCard(fixtureData, {
      design,
      theme: "tokyonight",
      animate: true,
    }),
  );
}

for (const [name] of Object.entries(palettes)) {
  const svg = renderContributionsCard(fixtureData, {
    palette: name,
    theme: "default",
    layout: "vertical",
    animate: false,
  });
  writeFileSync(resolve(previewDirectory, `palette-${slug(name)}.svg`), svg);
}

for (const name of selectedThemePreviews) {
  const svg = renderContributionsCard(fixtureData, {
    theme: name,
    palette: "github-green",
    layout: "vertical",
    animate: false,
  });
  writeFileSync(resolve(previewDirectory, `theme-${slug(name)}.svg`), svg);
}

const parameters = Object.entries(CONTRIBUTION_OPTIONS).map(
  ([name, definition]) => {
    let allowed = definition.allowed;
    if (allowed === "themes") {
      allowed = `${contributionThemeNames.length} theme names listed below`;
    } else if (allowed === "palettes") {
      allowed = Object.keys(palettes)
        .map((item) => `\`${item}\``)
        .join(", ");
    } else if (allowed === "locales") {
      allowed = availableLocales.map((item) => `\`${item}\``).join(", ");
    } else if (Array.isArray(allowed)) {
      allowed = allowed
        .map((item) =>
          typeof item === "boolean" ? `\`${item}\`` : `\`${item}\``,
        )
        .join(", ");
    } else if (definition.maxLength !== undefined) {
      allowed = `Safe text up to ${definition.maxLength} characters`;
    } else if (definition.min !== undefined && definition.max !== undefined) {
      allowed = `${definition.min}–${definition.max}`;
    }
    return [
      name,
      definition.type,
      String(definition.default),
      allowed,
      definition.description,
      definition.example,
    ];
  },
);

const parameterTable = [
  "| Parameter | Type | Default | Allowed values | Description | Example |",
  "|---|---|---|---|---|---|",
  ...parameters.map(
    ([name, type, defaultValue, allowed, description, example]) =>
      `| \`${name}\` | ${type} | ${defaultValue} | ${allowed} | ${description} | \`${example}\` |`,
  ),
].join("\n");

const themeTable = [
  "| Theme | Source | Example URL |",
  "|---|---|---|",
  ...contributionThemeNames.map((name) => {
    const source = themeSource(name);
    const url = `http://localhost:9000/api/contributions?username=USERNAME&theme=${encodeURIComponent(name)}`;
    return `| \`${name}\` | ${source} | [Open](${url}) |`;
  }),
].join("\n");

const paletteTable = [
  "| Palette | Empty | Low | Medium | High | Maximum | Preview SVG |",
  "|---|---|---|---|---|---|---|",
  ...Object.entries(palettes).map(([name, colors]) => {
    const values = colors.map((color) => `\`#${color}\``);
    const preview = `./docs/previews/contributions/palette-${slug(name)}.svg`;
    return `| \`${name}\` | ${values[0]} | ${values[1]} | ${values[2]} | ${values[3]} | ${values[4]} | [Preview](${preview}) |`;
  }),
].join("\n");

const themePreviewTable = selectedThemePreviews
  .map((name) => {
    const source = themeSource(name);
    const preview = `./docs/previews/contributions/theme-${slug(name)}.svg`;
    return `| \`${name}\` | ${source} | [Preview](${preview}) |`;
  })
  .join("\n");

const section = `${startMarker}
## 3. Contribution Graph

**Endpoint:** \`GET /api/contributions\`

The contribution graph is generated from the live GitHub GraphQL contribution calendar for the requested user and date range. The headline total is read directly from \`contributionCalendar.totalContributions\`, the same calendar total shown by GitHub for that exact range. It is not calculated from the Stats card's commit count.

The default range is the current UTC calendar year to date. Use \`range=rolling\` for the last ${CONTRIBUTION_DEFAULT_RANGE_DAYS} calendar days. Use \`year\` for a calendar year or \`from\` and \`to\` for a custom range. Custom ranges may end no more than ${CONTRIBUTION_MAX_RANGE_DAYS_APART} days after their start date. The title is generated from the selected range unless \`custom_title\` is supplied. The exact start and end dates are displayed in the card header.

The endpoint uses the shared GitHub token rotation and retry system. Its default cache lifetime is ${CONTRIBUTION_OPTIONS.cache_seconds.default} seconds, clamped between ${CONTRIBUTION_OPTIONS.cache_seconds.min} and ${CONTRIBUTION_OPTIONS.cache_seconds.max} seconds. GitHub's image proxy and README image cache can delay when a refreshed SVG becomes visible even after the server cache expires.

### Parameters

${parameterTable}

### Layouts and examples

| Design | Description | Example |
| --- | --- | --- |
| 1 / line | Centered line grid | [SVG](http://localhost:9000/api/contributions?username=octocat&design=1) |
| 2 / snake | Animated snake | [SVG](http://localhost:9000/api/contributions?username=octocat&design=2&theme=radical) |
| 3 / helix | Rotating helix | [SVG](http://localhost:9000/api/contributions?username=octocat&design=3&theme=dracula) |

Preview fixtures: [Line](./docs/previews/contributions/design-1.svg), [Snake](./docs/previews/contributions/design-2.svg), [Helix](./docs/previews/contributions/design-3.svg).

Animations use only SVG CSS/SMIL; no embedded JavaScript. Set \`animate=false\` for a static card. GitHub image proxies may cache the result.


\`vertical\` is the default month-by-weekday chart with Monday-first columns. \`classic\` is the horizontal GitHub-style week grid. The line can follow monthly totals or weekly totals. The optional stats strip shows the total, current streak, and longest streak.

**Default current year**

\`\`\`text
http://localhost:9000/api/contributions?username=octocat
\`\`\`

**Calendar year**

\`\`\`text
http://localhost:9000/api/contributions?username=octocat&year=2024
\`\`\`

**Rolling range**

\`\`\`text
http://localhost:9000/api/contributions?username=octocat&range=rolling
\`\`\`

**Theme and palette**

\`\`\`text
http://localhost:9000/api/contributions?username=octocat&palette=ocean-blue&theme=tokyonight
\`\`\`

**Custom line color and gradient**

\`\`\`text
http://localhost:9000/api/contributions?username=octocat&line_color=ff9f1c&line_color2=ffffff&line_width=4&line_opacity=0.85
\`\`\`

**Custom cell colors**

\`\`\`text
http://localhost:9000/api/contributions?username=octocat&cell_colors=161b22,0e4429,006d32,26a641,39d353&line_color=ffffff
\`\`\`

**Classic layout**

\`\`\`text
http://localhost:9000/api/contributions?username=octocat&layout=classic&week_start=sun&line_by=week
\`\`\`

**Transparent background**

\`\`\`text
http://localhost:9000/api/contributions?username=octocat&theme=transparent&bg_color=ffffff00&hide_border=true
\`\`\`

**Show the statistics strip**

\`\`\`text
http://localhost:9000/api/contributions?username=octocat&show_stats=true&theme=dracula
\`\`\`

### Themes

All cards accept every theme from the unified registry. Existing cards retain their original definitions on theme-name collisions. New registry themes are included below. The adapter exposes **${Object.keys(statsThemes).length} GitHub Readme Stats themes** and **${Object.keys(trophyThemes).length} GitHub Profile Trophy themes**, with overlapping names shared, for **${contributionThemeNames.length} unique theme names**.

${themeTable}

Selected rendered theme previews:

| Theme | Source | Preview |
|---|---|---|
${themePreviewTable}

### Contribution palettes

Each palette contains exactly ${CONTRIBUTION_PALETTE_LEVELS} contribution levels: empty, low, medium, high, and maximum. By default cell colors are derived from the selected theme. An explicit palette controls cell colors; \`theme\` controls the card background, title, labels, and border. A valid \`cell_colors\` list overrides the selected palette.

${paletteTable}

### Profile README embed

Replace \`YOUR_DOMAIN\` and \`YOUR_USERNAME\` with your deployment hostname and GitHub username.

\`\`\`markdown
![GitHub Contribution Graph](https://YOUR_DOMAIN.vercel.app/api/contributions?username=YOUR_USERNAME&theme=tokyonight&palette=ocean-blue)
\`\`\`

### Troubleshooting

- **The total differs from GitHub:** compare the exact start and end dates printed on the card. A calendar year is not the same as the last ${CONTRIBUTION_DEFAULT_RANGE_DAYS} days.
- **Private contributions are missing:** GitHub only includes private contributions when the profile setting **Include private contributions on my profile** is enabled and the token can read the user's profile contribution data. Check that the token has the required \`read:user\` access.
- **The total differs around midnight:** the request uses UTC date boundaries. GitHub's profile display and your local timezone may make the current day appear to change at a different local time.
- **FORBIDDEN error:** check the token's profile-read access and the visibility of the target user's contribution data. The query requests only the contribution calendar fields and does not request the restricted \`stargazers\` connection.
- **Rate-limit error:** confirm \`PAT_1\` is valid, then add additional tokens as \`PAT_2\`, \`PAT_3\`, and so on if needed. The shared retryer rotates through the configured token pool.
- **The graph does not update immediately:** the server cache defaults to 30 minutes. GitHub's image proxy and browser/README caches can retain an older image beyond that interval. Avoid rapid refreshes; use a temporary lower \`cache_seconds\` value within the allowed range while testing.

### Generated documentation and previews

Run \`npm run docs:generate\` to regenerate the palette previews, selected theme previews, and this parameter/theme/palette reference from the current source files and the checked-in fixture. Preview SVGs are written to \`docs/previews/contributions/\`.

${endMarker}`;

let readme = readFileSync(readmePath, "utf8");
const existingStart = readme.indexOf(startMarker);
const existingEnd = readme.indexOf(endMarker);
if (existingStart >= 0 && existingEnd > existingStart) {
  readme =
    readme.slice(0, existingStart) +
    section +
    readme.slice(existingEnd + endMarker.length);
} else {
  const legacyStart = readme.indexOf("## 3. Contribution Graph");
  const nextSection = readme.indexOf("## 4. Contribution Statistics");
  if (legacyStart >= 0 && nextSection > legacyStart) {
    readme =
      readme.slice(0, legacyStart) +
      section +
      "\n\n" +
      readme.slice(nextSection);
  } else {
    readme = `${readme.trimEnd()}\n\n${section}\n`;
  }
}
writeFileSync(readmePath, readme);
process.stdout.write(
  `Generated ${Object.keys(palettes).length} palette previews, ${selectedThemePreviews.length} theme previews, and the Contribution Graph README section for ${contributionThemeNames.length} themes.\n`,
);
