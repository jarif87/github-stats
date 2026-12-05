# GitHub Profile Cards

One Node.js 22+ repository and one deployment for GitHub README cards, contribution visualizations, and trophy cards.

This project combines the MIT-licensed upstream projects [github-readme-stats](https://github.com/anuraghazra/github-readme-stats) by Anurag Hazra and [github-profile-trophy](https://github.com/ryo-ma/github-profile-trophy) by ryo-ma.

## Features

| Category | Endpoint | What it renders |
|---|---|---|
| GitHub Stats | `/api` | GitHub profile statistics and rank |
| Top Languages | `/api/top-langs` | Six language layouts, top 10 by default |
| Contribution Graph | `/api/contributions` | Line grid, animated snake, or rotating helix |
| Contribution Statistics | `/api/contribution-stats` | Total contributions, current streak, and longest streak |
| GitHub Trophy | `/`, `/trophy`, `/api/trophy` | Profile trophy collection |
| Repository Pin | `/api/pin` | A repository card |
| Gist | `/api/gist` | A GitHub Gist card |
| WakaTime | `/api/wakatime` | Coding activity card |
| API Status | `/api/status/up` | Token-pool availability |
| PAT Status | `/api/status/pat-info` | Per-token validity and rate-limit information |

All image endpoints return static SVG suitable for a GitHub README image.

## Quick start

### Requirements

- Node.js 22 or newer
- npm
- A GitHub Personal Access Token for GraphQL requests

### Windows PowerShell

```powershell
Expand-Archive .\github-stats-complete.zip -DestinationPath E:\ -Force
cd E:\github-stats
npm install
Copy-Item .env.example .env
notepad .env
npm run dev
```

Add your GitHub token to `.env`:

```env
PAT_1=your_github_personal_access_token
```

Open `http://localhost:9000`. The landing form includes an **Open README.md** link, and the file is also available directly at `http://localhost:9000/README.md`. The examples below use `octocat`; replace it with the GitHub username you want to display.

### Run checks

```powershell
npm test
npm run lint
npm run verify:parity
```

## Shared theme and color options

GitHub Stats, Top Languages, Contribution Graph, and Contribution Statistics use the shared **75-theme** catalogue from `themes/index.js`. The Contribution Graph also has its own 20 five-level cell palettes.

### Shared themes (75)

`default`, `default_repocard`, `transparent`, `shadow_red`, `shadow_green`, `shadow_blue`, `dark`, `radical`, `merko`, `gruvbox`, `gruvbox_light`, `tokyonight`, `onedark`, `cobalt`, `synthwave`, `highcontrast`, `dracula`, `prussian`, `monokai`, `vue`, `vue-dark`, `shades-of-purple`, `nightowl`, `buefy`, `blue-green`, `algolia`, `great-gatsby`, `darcula`, `bear`, `solarized-dark`, `solarized-light`, `chartreuse-dark`, `nord`, `gotham`, `material-palenight`, `graywhite`, `vision-friendly-dark`, `ayu-mirage`, `midnight-purple`, `calm`, `flag-india`, `omni`, `react`, `jolly`, `maroongold`, `yeblu`, `blueberry`, `slateorange`, `kacho_ga`, `outrun`, `ocean_dark`, `city_lights`, `github_dark`, `github_dark_dimmed`, `discord_old_blurple`, `aura_dark`, `panda`, `noctis_minimus`, `cobalt2`, `swift`, `aura`, `apprentice`, `moltack`, `codeSTACKr`, `rose_pine`, `catppuccin_latte`, `catppuccin_mocha`, `date_night`, `one_dark_pro`, `rose`, `holi`, `neon`, `blue_navy`, `calm_pink`, `ambient_gradient`

### Trophy themes (25)

`default`, `dracula`, `flat`, `onedark`, `gruvbox`, `monokai`, `nord`, `discord`, `chalk`, `alduin`, `darkhub`, `juicyfresh`, `oldie`, `buddhism`, `radical`, `onestar`, `algolia`, `gitdimmed`, `tokyonight`, `matrix`, `apprentice`, `dark_dimmed`, `dark_lover`, `kimbie_dark`, `aura`

Trophy themes are independent of the shared Stats theme catalogue.

### Shared color overrides

These options are accepted by the card endpoints where listed in that endpoint's parameter table:

| Parameter | Meaning | Example |
|---|---|---|
| `theme` | Select a built-in theme | `theme=tokyonight` |
| `title_color` | Title color, hexadecimal without `#` | `title_color=70a5fd` |
| `text_color` | Main text color | `text_color=cdd6f4` |
| `icon_color` | Icon or accent color | `icon_color=bf91f3` |
| `bg_color` | Background color or supported theme gradient | `bg_color=1a1b27` |
| `border_color` | Card border color | `border_color=414868` |
| `border_radius` | Card corner radius | `border_radius=12` |
| `hide_border` | Hide the card border | `hide_border=true` |
| `cache_seconds` | Request a cache lifetime in seconds, subject to endpoint limits | `cache_seconds=3600` |
| `locale` | Use a supported locale | `locale=en` |

Hex colors may be provided with or without a leading `#` when the endpoint supports custom color input. Invalid color values fall back safely.

---

## 1. GitHub Stats

**Endpoint:** `/api`

The commits row is the number of GitHub commit contributions for the selected UTC calendar year (current year by default). Stars, pull requests, and issues are separate metrics and are not expected to equal the Contribution Graph total. Repository stars are paginated until the sorted repository list reaches a zero-star page.

### Basic URL

```text
http://localhost:9000/api?username=octocat
```

### Theme and custom color examples

```text
http://localhost:9000/api?username=octocat&theme=dracula
http://localhost:9000/api?username=octocat&theme=tokyonight&border_radius=12
http://localhost:9000/api?username=octocat&theme=radical&title_color=ff79c6&icon_color=bd93f9&text_color=f8f8f2&bg_color=282a36
```

### Parameters

| Parameter | Description | Example |
|---|---|---|
| `username` | GitHub username. Required. | `username=octocat` |
| `theme` | One of the 75 shared themes. | `theme=dracula` |
| `hide` | Comma-separated stat IDs to hide. | `hide=stars,commits` |
| `show` | Optional stats to include. | `show=reviews,prs_merged,discussions_started` |
| `hide_title` | Hide the card title. | `hide_title=true` |
| `hide_border` | Hide the card border. | `hide_border=true` |
| `hide_rank` | Hide the rank section. | `hide_rank=true` |
| `show_icons` | Show stat icons (default true). | `show_icons=false` |
| `include_all_commits` | Include all commit years. | `include_all_commits=true` |
| `commits_year` | UTC current year by default; explicit year supported. | `commits_year=YYYY` |
| `card_width` | Set the card width in pixels. | `card_width=500` |
| `line_height` | Set the vertical spacing between stat rows. | `line_height=28` |
| `title_color` | Custom title color. | `title_color=70a5fd` |
| `ring_color` | Custom rank-ring color. | `ring_color=bf91f3` |
| `icon_color` | Custom icon color. | `icon_color=bf91f3` |
| `text_color` | Custom text color. | `text_color=cdd6f4` |
| `text_bold` | Make stat text bold. | `text_bold=true` |
| `bg_color` | Custom background color. | `bg_color=1a1b27` |
| `border_color` | Custom border color. | `border_color=414868` |
| `border_radius` | Card corner radius. | `border_radius=12` |
| `custom_title` | Replace the default card title. | `custom_title=My GitHub Stats` |
| `locale` | Supported translation locale. | `locale=en` |
| `disable_animations` | Disable card animations. | `disable_animations=true` |
| `number_format` | `short` or `long`. | `number_format=long` |
| `number_precision` | Decimal precision from 0 to 2. | `number_precision=1` |
| `rank_icon` | Rank icon style. | `rank_icon=default` |
| `exclude_repo` | Comma-separated repositories to exclude from calculations. | `exclude_repo=repo-one,repo-two` |
| `cache_seconds` | Cache lifetime in seconds. Default 60; clamped to 60–3600. | `cache_seconds=60` |

Common stat IDs for `hide` include `stars`, `commits`, `prs`, `issues`, and `contribs`. Optional `show` IDs include `prs_merged`, `prs_merged_percentage`, `reviews`, `discussions_started`, and `discussions_answered`.

## 2. Top Languages

**Endpoint:** `/api/top-langs`

Top Languages displays up to **10 languages** by default. Use `langs_count` to choose a smaller number (maximum 10). The fetcher paginates through all owned, non-fork repositories visible to the token and through each repository's complete language connection. Each language is counted once per repository, while its byte size is summed across repositories.

### Six available designs

| `layout` | Design |
|---|---|
| `normal` | Segmented horizontal share bar with a two-column language legend |
| `bars` | One full-width progress bar per language, with name and percentage |
| `pie` | Donut chart with a language legend |
| `ranked` | Horizontal ranking chart with percentage grid |
| `horizontal` | Compact horizontal bar chart with language labels and percentages |
| `column` | Colorful vertical bar chart with one distinct color per language; bar heights are relative to the largest language |

The `column` design is a vertical chart with a separate, distinct color for each language. Bar heights are scaled against the largest language, so the top language reaches 100% and the other bars show their relative size. The chart uses the same theme and color overrides as the other cards. Compatibility aliases are also accepted: `compact` maps to `normal`; `donut` and `donut-vertical` map to `pie`; `column-chart` and `vertical-bars` map to `column`.

### Example URLs for all six designs

```text
http://localhost:9000/api/top-langs?username=octocat&layout=normal
http://localhost:9000/api/top-langs?username=octocat&layout=bars
http://localhost:9000/api/top-langs?username=octocat&layout=pie
http://localhost:9000/api/top-langs?username=octocat&layout=ranked
http://localhost:9000/api/top-langs?username=octocat&layout=horizontal
http://localhost:9000/api/top-langs?username=octocat&layout=column
http://localhost:9000/api/top-langs?username=octocat&layout=column&theme=tokyonight
```

### Theme and color examples

```text
http://localhost:9000/api/top-langs?username=octocat&layout=normal&theme=tokyonight
http://localhost:9000/api/top-langs?username=octocat&layout=pie&theme=dracula
http://localhost:9000/api/top-langs?username=octocat&layout=horizontal&theme=radical&title_color=ff79c6&bg_color=282a36
http://localhost:9000/api/top-langs?username=octocat&layout=column&theme=dracula
```

### Parameters

| Parameter | Description | Example |
|---|---|---|
| `username` | GitHub username. Required. | `username=octocat` |
| `layout` | `normal`, `bars`, `pie`, `ranked`, `horizontal`, or `column`. Aliases: `compact`, `donut`, `donut-vertical`, `column-chart`, `vertical-bars`. | `layout=column` |
| `langs_count` | Number of languages to show, from 1 to 10. Default 10. | `langs_count=10` |
| `hide` | Comma-separated language names to omit. | `hide=HTML,CSS` |
| `hide_title` | Hide the title. | `hide_title=true` |
| `hide_border` | Hide the border. | `hide_border=true` |
| `hide_progress` | Hide the segmented bar on the `normal` layout. | `hide_progress=true` |
| `stats_format` | `percentages` (default) or `bytes` for displayed language values. In the column chart, percentages are relative to the largest language. | `stats_format=bytes` |
| `card_width` | Card width in pixels. Minimum 280. | `card_width=520` |
| `theme` | One of the 75 shared themes. | `theme=tokyonight` |
| `title_color` | Title color. | `title_color=70a5fd` |
| `text_color` | Language text color. | `text_color=cdd6f4` |
| `bg_color` | Background color. | `bg_color=1a1b27` |
| `border_color` | Border and progress-track color. | `border_color=414868` |
| `border_radius` | Card corner radius. | `border_radius=12` |
| `custom_title` | Custom card title. | `custom_title=My Languages` |
| `locale` | Supported locale. | `locale=en` |
| `size_weight` | Weight applied to language byte size. | `size_weight=1` |
| `count_weight` | Weight applied to repository language count. | `count_weight=0` |
| `exclude_repo` | Comma-separated repositories to exclude. | `exclude_repo=repo-one,repo-two` |
| `disable_animations` | Disable card animations. | `disable_animations=true` |
| `cache_seconds` | Cache lifetime in seconds. Default 60; clamped to 60–3600. | `cache_seconds=60` |

The segmented share bar and language indicators use the programming-language colors from `src/common/languageColors.json`. The vertical column chart uses its own distinct color palette so every bar has a different color. Themes still control the card background, title, labels, and borders.

<!-- CONTRIBUTIONS_GRAPH_SECTION_START -->
## 3. Contribution Graph

**Endpoint:** `GET /api/contributions`

The contribution graph is generated from the live GitHub GraphQL contribution calendar for the requested user and date range. The headline total is read directly from `contributionCalendar.totalContributions`, the same calendar total shown by GitHub for that exact range. It is not calculated from the Stats card's commit count.

The default range is the current UTC calendar year to date. Use `range=rolling` for the last 365 calendar days. Use `year` for a calendar year or `from` and `to` for a custom range. Custom ranges may end no more than 365 days after their start date. The title is generated from the selected range unless `custom_title` is supplied. The exact start and end dates are displayed in the card header.

The endpoint uses the shared GitHub token rotation and retry system. Its default cache lifetime is 60 seconds, clamped between 60 and 3600 seconds. Vercel edge caching is limited to that interval; browser and downstream proxy caches are instructed to revalidate rather than reuse stale SVGs. GitHub's image proxy may still retain an image for a fixed period, so add or increment a harmless `v` query parameter in the README image URL if GitHub continues showing an older image.

### Parameters

| Parameter | Type | Default | Allowed values | Description | Example |
|---|---|---|---|---|---|
| `design` | string | 1 | `1`, `2`, `3`, `line`, `snake`, `helix` | Line grid, animated snake, or rotating helix. | `design=2` |
| `snake_length` | number | 12 | 2–32 | Maximum snake body length. | `snake_length=16` |
| `snake_speed` | number | 1 | 0.25–4 | Snake speed multiplier; duration stays 15–40 seconds. | `snake_speed=2` |
| `snake_color` | hex | Theme palette | Hex color | Snake body color. | `snake_color=8b5cf6` |
| `snake_head_color` | hex | Theme palette | Hex color | Snake head color. | `snake_head_color=ffffff` |
| `helix_turns` | number | 3 | 1–8 | Number of turns. | `helix_turns=4` |
| `rotation_speed` | number | 1 | 0.25–4 | Helix rotation speed multiplier. | `rotation_speed=2` |
| `helix_radius` | number | 58 | 24–100 | Helix radius in pixels. | `helix_radius=72` |
| `helix_direction` | string | forward | `forward`, `reverse` | Rotation direction. | `helix_direction=reverse` |
| `username` | string | Required | GitHub username | GitHub username. | `username=octocat` |
| `year` | YYYY | Current calendar year to date | Four-digit year from account creation year through current UTC year | Selects a calendar year. The current year ends at the current UTC time. Cannot be combined with range or from/to. | `year=YYYY` |
| `range` | string | Current calendar year to date | `rolling` | Selects the rolling range ending at the current UTC time. Cannot be combined with year or from/to. | `range=rolling` |
| `from` | YYYY-MM-DD | Not set | Valid UTC date; both required together | Start date for a custom range; must be supplied with to. The inclusive range cannot exceed 366 calendar days. | `from=YYYY-MM-DD` |
| `to` | YYYY-MM-DD | Not set | Valid UTC date; both required together | End date for a custom range; must be supplied with from. | `to=YYYY-MM-DD` |
| `layout` | string | vertical | `vertical`, `classic` | Contribution layout. | `layout=classic` |
| `line_by` | string | month | `month`, `week` | Line aggregation detail. | `line_by=week` |
| `theme` | string | default | 101 theme names listed below | Any of the available themes from both upstream theme catalogues. | `theme=dracula` |
| `palette` | string | Theme-derived | `github-green`, `github-dark`, `ocean-blue`, `purple-haze`, `sunset-orange`, `fire-red`, `pink-candy`, `teal-mint`, `gold-yellow`, `cyberpunk-neon`, `dracula`, `nord-ice`, `monokai`, `matrix-green`, `lava`, `aurora`, `grayscale`, `rose-gold`, `tokyonight`, `forest` | One of the built-in 5-level contribution palettes. | `palette=ocean-blue` |
| `cell_colors` | hex list | Selected palette | Exactly 5 3-, 6-, or 8-digit hex values | Exactly 5 comma-separated hexadecimal colors override the palette. | `cell_colors=161b22,0e4429,006d32,26a641,39d353` |
| `line_color` | hex | Palette maximum color | 3-, 6-, or 8-digit hex | Line color; accepts 3-, 6-, or 8-digit hexadecimal values, with or without #. | `line_color=ff9f1c` |
| `line_color2` | hex | Not set | 3-, 6-, or 8-digit hex | Second line color; enables a gradient along the line. | `line_color2=70a5fd` |
| `line_width` | number | 2.5 | 1–8 | Line width, clamped from 1 to 8. | `line_width=4` |
| `line_opacity` | number | 0.9 | 0–1 | Line opacity, clamped from 0 to 1. | `line_opacity=0.75` |
| `hide_line` | boolean | false | `true`, `false` | Hides the contribution line and its dots. | `hide_line=true` |
| `hide_dots` | boolean | false | `true`, `false` | Hides line-point dots while retaining the line. | `hide_dots=true` |
| `cell_radius` | number | 3 | 0–8 | Cell corner radius, clamped from 0 to 8. | `cell_radius=2` |
| `cell_gap` | number | 4 | 0–10 | Cell spacing, clamped from 0 to 10 and fitted to the available width. | `cell_gap=3` |
| `hide_title` | boolean | false | `true`, `false` | Hides the title at the left of the header. | `hide_title=true` |
| `hide_total` | boolean | false | `true`, `false` | Hides the headline total while retaining the exact date range. | `hide_total=true` |
| `hide_legend` | boolean | false | `true`, `false` | Hides the Less/More palette legend. | `hide_legend=true` |
| `hide_month_labels` | boolean | false | `true`, `false` | Hides month labels. | `hide_month_labels=true` |
| `hide_weekday_labels` | boolean | false | `true`, `false` | Hides weekday labels. | `hide_weekday_labels=true` |
| `week_start` | string | mon | `mon`, `sun` | First weekday in the grid. | `week_start=sun` |
| `custom_title` | string | Generated from the date range | Safe text up to 160 characters | Replaces the generated range title. XML-sensitive characters are escaped. | `custom_title=My Contributions` |
| `width` | number | 1120 | 640–1800 | Card width in pixels, clamped from 640 to 1800. | `width=1200` |
| `animate` | boolean | true | `true`, `false` | Enables cell fade-in and line draw animation. Reduced-motion preferences disable it. | `animate=false` |
| `show_stats` | boolean | false | `true`, `false` | Shows total contributions, current streak, and longest streak in a compact strip. | `show_stats=true` |
| `locale` | string | en | `en`, `ar`, `az`, `bg`, `bn`, `ca`, `cn`, `zh-tw`, `cs`, `de`, `sw`, `ur`, `es`, `fa`, `fi`, `fr`, `hi`, `sa`, `hu`, `it`, `ja`, `kr`, `nl`, `pt-pt`, `pt-br`, `np`, `el`, `ro`, `ru`, `uk-ua`, `id`, `ml`, `my`, `ta`, `sk`, `tr`, `pl`, `uz`, `vi`, `se`, `he`, `fil`, `th`, `sr`, `sr-latn`, `no` | Locale used for date, weekday, and number formatting. | `locale=en` |
| `title_color` | hex | Theme title color | 3-, 6-, or 8-digit hex | Custom title and headline value color. It is adjusted when needed to maintain readable contrast. | `title_color=70a5fd` |
| `text_color` | hex | Theme text color | 3-, 6-, or 8-digit hex | Custom label color. It is adjusted when needed to maintain readable contrast. | `text_color=cdd6f4` |
| `icon_color` | hex | Theme accent color | 3-, 6-, or 8-digit hex | Custom accent color for the busiest-day highlight. | `icon_color=bf91f3` |
| `bg_color` | hex or gradient | Theme background | Hex color, transparent hex, or angle plus two or more hex gradient stops | Solid hexadecimal background or angle,stop1,stop2,... gradient. Transparent hexadecimal backgrounds are accepted. | `bg_color=ffffff00` |
| `border_color` | hex | Theme border color | 3-, 6-, or 8-digit hex | Custom outer border color. | `border_color=414868` |
| `hide_border` | boolean | false | `true`, `false` | Hides the outer card frame. | `hide_border=true` |
| `border_radius` | number | 8 | 0–40 | Outer corner radius, clamped from 0 to 40. | `border_radius=14` |
| `cache_seconds` | integer | 60 | 60–3600 | Cache lifetime in seconds. CACHE_SECONDS may also be set as a global environment override and is clamped for this endpoint. | `cache_seconds=60` |

### Layouts and examples

| Design | Description | Example |
| --- | --- | --- |
| 1 / line | Centered line grid | [SVG](http://localhost:9000/api/contributions?username=octocat&design=1) |
| 2 / snake | Animated snake | [SVG](http://localhost:9000/api/contributions?username=octocat&design=2&theme=radical) |
| 3 / helix | Rotating helix | [SVG](http://localhost:9000/api/contributions?username=octocat&design=3&theme=dracula) |

Preview fixtures: [Line](./docs/previews/contributions/design-1.svg), [Snake](./docs/previews/contributions/design-2.svg), [Helix](./docs/previews/contributions/design-3.svg).

Animations use only SVG CSS/SMIL; no embedded JavaScript. Set `animate=false` for a static card. GitHub image proxies may cache the result.


`vertical` is the default month-by-weekday chart with Monday-first columns. `classic` is the horizontal GitHub-style week grid. The line can follow monthly totals or weekly totals. The optional stats strip shows the total, current streak, and longest streak.

**Default current year**

```text
http://localhost:9000/api/contributions?username=octocat
```

**Calendar year**

```text
http://localhost:9000/api/contributions?username=octocat&year=2024
```

**Rolling range**

```text
http://localhost:9000/api/contributions?username=octocat&range=rolling
```

**Theme and palette**

```text
http://localhost:9000/api/contributions?username=octocat&palette=ocean-blue&theme=tokyonight
```

**Custom line color and gradient**

```text
http://localhost:9000/api/contributions?username=octocat&line_color=ff9f1c&line_color2=ffffff&line_width=4&line_opacity=0.85
```

**Custom cell colors**

```text
http://localhost:9000/api/contributions?username=octocat&cell_colors=161b22,0e4429,006d32,26a641,39d353&line_color=ffffff
```

**Classic layout**

```text
http://localhost:9000/api/contributions?username=octocat&layout=classic&week_start=sun&line_by=week
```

**Transparent background**

```text
http://localhost:9000/api/contributions?username=octocat&theme=transparent&bg_color=ffffff00&hide_border=true
```

**Show the statistics strip**

```text
http://localhost:9000/api/contributions?username=octocat&show_stats=true&theme=dracula
```

### Themes

All cards accept every theme from the unified registry. Existing cards retain their original definitions on theme-name collisions. New registry themes are included below. The adapter exposes **75 GitHub Readme Stats themes** and **25 GitHub Profile Trophy themes**, with overlapping names shared, for **101 unique theme names**.

| Theme | Source | Example URL |
|---|---|---|
| `alduin` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=alduin) |
| `algolia` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=algolia) |
| `ambient_gradient` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=ambient_gradient) |
| `apprentice` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=apprentice) |
| `atom_one` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=atom_one) |
| `aura` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=aura) |
| `aura_dark` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=aura_dark) |
| `ayu-mirage` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=ayu-mirage) |
| `ayu_dark` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=ayu_dark) |
| `ayu_light` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=ayu_light) |
| `bear` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=bear) |
| `blue-green` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=blue-green) |
| `blue_navy` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=blue_navy) |
| `blueberry` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=blueberry) |
| `buddhism` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=buddhism) |
| `buefy` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=buefy) |
| `calm` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=calm) |
| `calm_pink` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=calm_pink) |
| `catppuccin_frappe` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=catppuccin_frappe) |
| `catppuccin_latte` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=catppuccin_latte) |
| `catppuccin_macchiato` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=catppuccin_macchiato) |
| `catppuccin_mocha` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=catppuccin_mocha) |
| `chalk` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=chalk) |
| `chartreuse-dark` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=chartreuse-dark) |
| `city_lights` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=city_lights) |
| `cobalt` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=cobalt) |
| `cobalt2` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=cobalt2) |
| `codeSTACKr` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=codeSTACKr) |
| `darcula` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=darcula) |
| `dark` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=dark) |
| `dark_dimmed` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=dark_dimmed) |
| `dark_lover` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=dark_lover) |
| `darkhub` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=darkhub) |
| `date_night` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=date_night) |
| `default` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=default) |
| `default_repocard` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=default_repocard) |
| `discord` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=discord) |
| `discord_old_blurple` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=discord_old_blurple) |
| `dracula` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=dracula) |
| `everforest` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=everforest) |
| `flag-india` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=flag-india) |
| `flat` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=flat) |
| `gitdimmed` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=gitdimmed) |
| `github_dark` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=github_dark) |
| `github_dark_dimmed` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=github_dark_dimmed) |
| `github_light` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=github_light) |
| `gotham` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=gotham) |
| `graywhite` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=graywhite) |
| `great-gatsby` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=great-gatsby) |
| `gruvbox` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=gruvbox) |
| `gruvbox_light` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=gruvbox_light) |
| `highcontrast` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=highcontrast) |
| `holi` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=holi) |
| `jolly` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=jolly) |
| `juicyfresh` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=juicyfresh) |
| `kacho_ga` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=kacho_ga) |
| `kimbie_dark` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=kimbie_dark) |
| `maroongold` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=maroongold) |
| `material-palenight` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=material-palenight) |
| `matrix` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=matrix) |
| `merko` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=merko) |
| `midnight-purple` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=midnight-purple) |
| `moltack` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=moltack) |
| `monokai` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=monokai) |
| `neon` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=neon) |
| `nightfox` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=nightfox) |
| `nightowl` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=nightowl) |
| `noctis_minimus` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=noctis_minimus) |
| `nord` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=nord) |
| `ocean_dark` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=ocean_dark) |
| `oldie` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=oldie) |
| `omni` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=omni) |
| `one_dark_pro` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=one_dark_pro) |
| `one_light` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=one_light) |
| `onedark` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=onedark) |
| `onestar` | github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=onestar) |
| `outrun` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=outrun) |
| `panda` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=panda) |
| `prussian` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=prussian) |
| `radical` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=radical) |
| `react` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=react) |
| `rose` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=rose) |
| `rose_pine` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=rose_pine) |
| `rose_pine_dawn` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=rose_pine_dawn) |
| `rose_pine_moon` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=rose_pine_moon) |
| `shades-of-purple` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=shades-of-purple) |
| `shadow_blue` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=shadow_blue) |
| `shadow_green` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=shadow_green) |
| `shadow_red` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=shadow_red) |
| `slateorange` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=slateorange) |
| `solarized-dark` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=solarized-dark) |
| `solarized-light` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=solarized-light) |
| `swift` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=swift) |
| `synthwave` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=synthwave) |
| `tokyonight` | github-readme-stats + github-profile-trophy | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=tokyonight) |
| `tomorrow_night` | new | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=tomorrow_night) |
| `transparent` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=transparent) |
| `vision-friendly-dark` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=vision-friendly-dark) |
| `vue` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=vue) |
| `vue-dark` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=vue-dark) |
| `yeblu` | github-readme-stats | [Open](http://localhost:9000/api/contributions?username=USERNAME&theme=yeblu) |

Selected rendered theme previews:

| Theme | Source | Preview |
|---|---|---|
| `default` | github-readme-stats + github-profile-trophy | [Preview](./docs/previews/contributions/theme-default.svg) |
| `dracula` | github-readme-stats + github-profile-trophy | [Preview](./docs/previews/contributions/theme-dracula.svg) |
| `tokyonight` | github-readme-stats + github-profile-trophy | [Preview](./docs/previews/contributions/theme-tokyonight.svg) |
| `radical` | github-readme-stats + github-profile-trophy | [Preview](./docs/previews/contributions/theme-radical.svg) |
| `nord` | github-readme-stats + github-profile-trophy | [Preview](./docs/previews/contributions/theme-nord.svg) |
| `github_dark` | github-readme-stats | [Preview](./docs/previews/contributions/theme-github-dark.svg) |
| `ambient_gradient` | github-readme-stats | [Preview](./docs/previews/contributions/theme-ambient-gradient.svg) |
| `flat` | github-profile-trophy | [Preview](./docs/previews/contributions/theme-flat.svg) |
| `darkhub` | github-profile-trophy | [Preview](./docs/previews/contributions/theme-darkhub.svg) |
| `buddhism` | github-profile-trophy | [Preview](./docs/previews/contributions/theme-buddhism.svg) |
| `matrix` | github-profile-trophy | [Preview](./docs/previews/contributions/theme-matrix.svg) |
| `aura` | github-readme-stats + github-profile-trophy | [Preview](./docs/previews/contributions/theme-aura.svg) |

### Contribution palettes

Each palette contains exactly 5 contribution levels: empty, low, medium, high, and maximum. By default cell colors are derived from the selected theme. An explicit palette controls cell colors; `theme` controls the card background, title, labels, and border. A valid `cell_colors` list overrides the selected palette.

| Palette | Empty | Low | Medium | High | Maximum | Preview SVG |
|---|---|---|---|---|---|---|
| `github-green` | `#30363d` | `#0e4429` | `#006d32` | `#26a641` | `#39d353` | [Preview](./docs/previews/contributions/palette-github-green.svg) |
| `github-dark` | `#161b22` | `#0e4429` | `#006d32` | `#26a641` | `#39d353` | [Preview](./docs/previews/contributions/palette-github-dark.svg) |
| `ocean-blue` | `#263746` | `#164e63` | `#0369a1` | `#0ea5e9` | `#7dd3fc` | [Preview](./docs/previews/contributions/palette-ocean-blue.svg) |
| `purple-haze` | `#302a42` | `#4c1d95` | `#6d28d9` | `#a78bfa` | `#ddd6fe` | [Preview](./docs/previews/contributions/palette-purple-haze.svg) |
| `sunset-orange` | `#3d302a` | `#7c2d12` | `#c2410c` | `#f97316` | `#fdba74` | [Preview](./docs/previews/contributions/palette-sunset-orange.svg) |
| `fire-red` | `#3b252b` | `#7f1d1d` | `#b91c1c` | `#ef4444` | `#fca5a5` | [Preview](./docs/previews/contributions/palette-fire-red.svg) |
| `pink-candy` | `#3b2938` | `#831843` | `#be185d` | `#ec4899` | `#f9a8d4` | [Preview](./docs/previews/contributions/palette-pink-candy.svg) |
| `teal-mint` | `#203b3b` | `#115e59` | `#0f766e` | `#2dd4bf` | `#99f6e4` | [Preview](./docs/previews/contributions/palette-teal-mint.svg) |
| `gold-yellow` | `#3d3728` | `#854d0e` | `#a16207` | `#eab308` | `#fde68a` | [Preview](./docs/previews/contributions/palette-gold-yellow.svg) |
| `cyberpunk-neon` | `#28203c` | `#4c1d95` | `#7e22ce` | `#d946ef` | `#22d3ee` | [Preview](./docs/previews/contributions/palette-cyberpunk-neon.svg) |
| `dracula` | `#343746` | `#6272a4` | `#8be9fd` | `#bd93f9` | `#ff79c6` | [Preview](./docs/previews/contributions/palette-dracula.svg) |
| `nord-ice` | `#2e3440` | `#4c566a` | `#5e81ac` | `#81a1c1` | `#88c0d0` | [Preview](./docs/previews/contributions/palette-nord-ice.svg) |
| `monokai` | `#3a3a32` | `#75715e` | `#a6e22e` | `#e6db74` | `#fd971f` | [Preview](./docs/previews/contributions/palette-monokai.svg) |
| `matrix-green` | `#142a1a` | `#14532d` | `#15803d` | `#22c55e` | `#86efac` | [Preview](./docs/previews/contributions/palette-matrix-green.svg) |
| `lava` | `#3b251d` | `#7c2d12` | `#c2410c` | `#ea580c` | `#fbbf24` | [Preview](./docs/previews/contributions/palette-lava.svg) |
| `aurora` | `#27324a` | `#0f766e` | `#0d9488` | `#8b5cf6` | `#f0abfc` | [Preview](./docs/previews/contributions/palette-aurora.svg) |
| `grayscale` | `#262626` | `#525252` | `#737373` | `#a3a3a3` | `#e5e5e5` | [Preview](./docs/previews/contributions/palette-grayscale.svg) |
| `rose-gold` | `#3f3038` | `#9f6b7a` | `#c08497` | `#e8aeb7` | `#f6d6c8` | [Preview](./docs/previews/contributions/palette-rose-gold.svg) |
| `tokyonight` | `#24283b` | `#414868` | `#565f89` | `#7aa2f7` | `#bb9af7` | [Preview](./docs/previews/contributions/palette-tokyonight.svg) |
| `forest` | `#1b3022` | `#285943` | `#387a4b` | `#63a35c` | `#b7d8a3` | [Preview](./docs/previews/contributions/palette-forest.svg) |

### Profile README embed

Replace `YOUR_DOMAIN` and `YOUR_USERNAME` with your deployment hostname and GitHub username.

```markdown
![GitHub Contribution Graph](https://YOUR_DOMAIN.vercel.app/api/contributions?username=YOUR_USERNAME&theme=tokyonight&palette=ocean-blue)
```

### Troubleshooting

- **The total differs from GitHub:** compare the exact start and end dates printed on the card. A calendar year is not the same as the last 365 days.
- **Private contributions are missing:** GitHub only includes private contributions when the profile setting **Include private contributions on my profile** is enabled and the token can read the user's profile contribution data. Check that the token has the required `read:user` access.
- **The total differs around midnight:** the request uses UTC date boundaries. GitHub's profile display and your local timezone may make the current day appear to change at a different local time.
- **FORBIDDEN error:** check the token's profile-read access and the visibility of the target user's contribution data. The query requests only the contribution calendar fields and does not request the restricted `stargazers` connection.
- **Rate-limit error:** confirm `PAT_1` is valid, then add additional tokens as `PAT_2`, `PAT_3`, and so on if needed. The shared retryer rotates through the configured token pool.
- **The graph does not update immediately:** The Vercel edge cache defaults to 60 seconds for this card. Data-cache and CDN stale-while-revalidate windows can make numbers temporarily stale. GitHub Camo may also retain an image independently. No URL version or cache parameter is required.

### Generated documentation and previews

Run `npm run docs:generate` to regenerate the palette previews, selected theme previews, and this parameter/theme/palette reference from the current source files and the checked-in fixture. Preview SVGs are written to `docs/previews/contributions/`.

<!-- CONTRIBUTIONS_GRAPH_SECTION_END -->

## 4. Contribution Statistics

**Endpoint:** `/api/contribution-stats`

This is a separate summary card for **total contributions**, **current streak**, and **longest streak**. It supports two layouts and all 75 shared themes. By default, it uses the current UTC calendar year to date, matching the default range of the Contribution Graph. Pass `year=YYYY` to select another calendar year. Each metric has its own date range beneath the value: the total contribution period, the current streak period, and the longest streak period. Long values and date ranges are fitted to their own column so they do not collide with neighboring metrics or the card frame.

### Two available designs

| `layout` | Design |
|---|---|
| `cards` | Three metric columns with a circular current-streak indicator. Default. |
| `donut` | Donut progress ring for current streak relative to longest streak, with total and longest streak alongside. |

### Example URLs

```text
http://localhost:9000/api/contribution-stats?username=octocat
http://localhost:9000/api/contribution-stats?username=octocat&layout=cards&theme=tokyonight
http://localhost:9000/api/contribution-stats?username=octocat&layout=donut
http://localhost:9000/api/contribution-stats?username=octocat&layout=cards&theme=dracula
http://localhost:9000/api/contribution-stats?username=octocat&theme=dracula&layout=donut&hide_border=true
http://localhost:9000/api/contribution-stats?username=octocat&theme=radical&title_color=ff79c6&text_color=f8f8f2&bg_color=141321&border_color=fe428e&border_radius=18
```

### Parameters

| Parameter | Description | Example |
|---|---|---|
| `username` | GitHub username. Required. | `username=octocat` |
| `year` | Calendar year from the account creation year through the current UTC year. Without it, the current UTC calendar year to date is used. | `year=2025` |
| `layout` | `cards` or `donut`. Default `cards`; `card` is an alias for `cards`. | `layout=donut` |
| `theme` | One of the 75 shared themes. | `theme=dracula` |
| `custom_title` | Custom card title. `title` is accepted as an alias. | `custom_title=My Streaks` |
| `title_color` | Title and metric value color. | `title_color=ff79c6` |
| `text_color` | Label and date color. | `text_color=f8f8f2` |
| `icon_color` | Streak ring and flame accent color. | `icon_color=bd93f9` |
| `bg_color` | Card background color. | `bg_color=282a36` |
| `border_color` | Frame and divider color. | `border_color=6272a4` |
| `hide_border` | Hide the card frame. | `hide_border=true` |
| `hide_title` | Hide the card title. | `hide_title=true` |
| `border_radius` | Card corner radius from 0 to 40. | `border_radius=18` |
| `width` | Card width from 360 to 1000. | `width=560` |
| `locale` | Supported locale for numbers and dates. | `locale=en` |
| `cache_seconds` | Cache lifetime in seconds. Default 60; clamped to 60–3600 and capped at the next UTC midnight. | `cache_seconds=60` |

Both layouts use the selected theme's colors. You can use any of the 75 shared themes, including `dracula`, `tokyonight`, `radical`, `nord`, and `gruvbox`. You can also use `title_color`, `text_color`, `icon_color`, `bg_color`, and `border_color` independently, plus `hide_border`, `hide_title`, `border_radius`, and `width` to customize the frame and card dimensions. The current streak is calculated against today's date; selecting an older calendar year shows its longest streak but does not incorrectly label a historical streak as current.

## 5. GitHub Profile Trophy

**Endpoints:** `/`, `/trophy`, `/api/trophy`

All three routes render the same trophy card.

### Basic URL

```text
http://localhost:9000/?username=octocat
```

### All supported parameters

| Parameter | Description | Example |
|---|---|---|
| `username` | GitHub username. Required. | `username=octocat` |
| `theme` | One of the 25 Trophy themes below. | `theme=dracula` |
| `title` | Comma-separated trophy titles to include or exclude. Prefix a title with `-` to exclude it. | `title=Stars,Commits` |
| `rank` | Comma-separated ranks to include or exclude. Prefix a rank with `-` to exclude it. | `rank=SSS,SS,S` |
| `column` | Maximum number of columns. Use `-1` for adaptive columns. | `column=4` |
| `row` | Maximum number of rows. | `row=2` |
| `margin-w` | Horizontal margin. | `margin-w=10` |
| `margin-h` | Vertical margin. | `margin-h=10` |
| `no-bg` | Hide trophy panel backgrounds. | `no-bg=true` |
| `no-frame` | Hide trophy panel frames. | `no-frame=true` |

### Trophy themes

`default`, `dracula`, `flat`, `onedark`, `gruvbox`, `monokai`, `nord`, `discord`, `chalk`, `alduin`, `darkhub`, `juicyfresh`, `oldie`, `buddhism`, `radical`, `onestar`, `algolia`, `gitdimmed`, `tokyonight`, `matrix`, `apprentice`, `dark_dimmed`, `dark_lover`, `kimbie_dark`, `aura`

### Trophy URL examples

```text
http://localhost:9000/?username=octocat&theme=dracula
http://localhost:9000/?username=octocat&theme=tokyonight&column=4&row=2
http://localhost:9000/?username=octocat&theme=nord&no-bg=true&no-frame=true
http://localhost:9000/?username=octocat&theme=radical&title=Stars,Commits&rank=SSS,SS,S
http://localhost:9000/?username=octocat&theme=dracula&title=-Stars,-Commits&rank=-SSS
```

Leave `title` and `rank` out to show all available trophies.

## 6. Repository Pin

**Endpoint:** `/api/pin`

### Basic URL

```text
http://localhost:9000/api/pin?username=octocat&repo=hello-world
```

### Parameters

| Parameter | Description | Example |
|---|---|---|
| `username` | Repository owner's GitHub username. Required. | `username=octocat` |
| `repo` | Repository name. Required. | `repo=hello-world` |
| `theme` | One of the 75 shared themes. | `theme=dracula` |
| `hide_border` | Hide the card border. | `hide_border=true` |
| `show_owner` | Show `owner/repository` instead of only the repository name. | `show_owner=true` |
| `title_color` | Title color. | `title_color=70a5fd` |
| `icon_color` | Icon color. | `icon_color=bf91f3` |
| `text_color` | Text color. | `text_color=cdd6f4` |
| `bg_color` | Background color. | `bg_color=1a1b27` |
| `border_color` | Border color. | `border_color=414868` |
| `border_radius` | Card corner radius. | `border_radius=12` |
| `description_lines_count` | Number of description lines. | `description_lines_count=3` |
| `locale` | Supported locale. | `locale=en` |
| `cache_seconds` | Requested cache lifetime. | `cache_seconds=86400` |

## 7. Gist Card

**Endpoint:** `/api/gist`

### Basic URL

```text
http://localhost:9000/api/gist?id=GIST_ID
```

### Parameters

| Parameter | Description | Example |
|---|---|---|
| `id` | GitHub Gist ID. Required. | `id=abc123` |
| `theme` | One of the 75 shared themes. | `theme=tokyonight` |
| `show_owner` | Show the Gist owner in the card heading. | `show_owner=true` |
| `hide_border` | Hide the card border. | `hide_border=true` |
| `title_color` | Title color. | `title_color=70a5fd` |
| `icon_color` | Icon color. | `icon_color=bf91f3` |
| `text_color` | Text color. | `text_color=cdd6f4` |
| `bg_color` | Background color. | `bg_color=1a1b27` |
| `border_color` | Border color. | `border_color=414868` |
| `border_radius` | Card corner radius. | `border_radius=12` |
| `locale` | Supported locale. | `locale=en` |
| `cache_seconds` | Requested cache lifetime. | `cache_seconds=86400` |

## 8. WakaTime Card

**Endpoint:** `/api/wakatime`

### Basic URL

```text
http://localhost:9000/api/wakatime?username=YOUR_WAKATIME_USERNAME
```

### Parameters

| Parameter | Description | Example |
|---|---|---|
| `username` | WakaTime username. Required. | `username=yourname` |
| `theme` | One of the 75 shared themes. | `theme=dracula` |
| `layout` | Default layout or `compact`. | `layout=compact` |
| `langs_count` | Number of languages to show. | `langs_count=10` |
| `hide` | Comma-separated language names to hide. | `hide=Other,Text` |
| `hide_title` | Hide the title. | `hide_title=true` |
| `hide_border` | Hide the border. | `hide_border=true` |
| `hide_progress` | Hide progress bars. | `hide_progress=true` |
| `card_width` | Card width in pixels. | `card_width=520` |
| `line_height` | Row spacing. | `line_height=28` |
| `display_format` | `time` or `percent`. | `display_format=percent` |
| `custom_title` | Custom title. | `custom_title=Weekly Coding` |
| `title_color` | Title color. | `title_color=70a5fd` |
| `icon_color` | Icon color. | `icon_color=bf91f3` |
| `text_color` | Text color. | `text_color=cdd6f4` |
| `bg_color` | Background color. | `bg_color=1a1b27` |
| `border_color` | Border color. | `border_color=414868` |
| `border_radius` | Corner radius. | `border_radius=12` |
| `locale` | Supported locale. | `locale=en` |
| `api_domain` | Custom WakaTime-compatible API domain. | `api_domain=https://wakatime.example.com` |
| `disable_animations` | Disable animations. | `disable_animations=true` |
| `cache_seconds` | Requested cache lifetime. | `cache_seconds=43200` |

## 9. Status endpoints

These endpoints return JSON or plain status responses rather than SVG cards.

### Uptime

```text
http://localhost:9000/api/status/up
http://localhost:9000/api/status/up?type=json
http://localhost:9000/api/status/up?type=shields
```

| Parameter | Values | Description |
|---|---|---|
| `type` | `boolean`, `json`, `shields` | Select plain boolean, JSON, or Shields.io-compatible response. Default `boolean`. |

### PAT information

```text
http://localhost:9000/api/status/pat-info
```

Returns token names and status categories such as valid, expired, exhausted, suspended, or error. The endpoint is rate-limited and should not be polled continuously.

---

## GitHub README embed examples

Replace `YOUR_VERCEL_DOMAIN` and `YOUR_USERNAME` with your deployment hostname and GitHub username.

```markdown
## GitHub Stats

![GitHub Stats](https://YOUR_VERCEL_DOMAIN.vercel.app/api?username=YOUR_USERNAME&theme=tokyonight)

## Top Languages

![Top Languages](https://YOUR_VERCEL_DOMAIN.vercel.app/api/top-langs?username=YOUR_USERNAME&layout=normal&theme=dracula)

## Contribution Graph

![Contribution Graph](https://YOUR_VERCEL_DOMAIN.vercel.app/api/contributions?username=YOUR_USERNAME&theme=tokyonight&palette=ocean-blue)

## Contribution Statistics

![Contribution Statistics](https://YOUR_VERCEL_DOMAIN.vercel.app/api/contribution-stats?username=YOUR_USERNAME&layout=donut&theme=dracula)

## GitHub Trophies

![GitHub Trophies](https://YOUR_VERCEL_DOMAIN.vercel.app/?username=YOUR_USERNAME&theme=dracula)
```

## Environment variables

Copy `.env.example` to `.env`. Never commit `.env` or publish GitHub tokens.

| Variable | Purpose |
|---|---|
| `PORT` | Local Express port. Default `9000`. |
| `NODE_ENV` | Does not change card cache headers. |
| `PAT_1` to `PAT_n` | Shared GitHub Personal Access Token pool. Add more tokens with consecutive numbers if needed. |
| `GITHUB_TOKEN1`, `GITHUB_TOKEN2` | Compatibility aliases for the first two token slots. |
| `GITHUB_API` | GitHub GraphQL endpoint used by the Trophy service configuration. |
| `ENABLE_REDIS` | Enable optional legacy Redis-backed data and Trophy cache when set to `true`. |
| `REDIS_HOST` | Redis host. |
| `REDIS_PORT` | Redis port. |
| `REDIS_USERNAME` | Redis ACL username, if required. |
| `REDIS_PASSWORD` | Redis password, if required. |
| `CACHE_SECONDS` | Optional default cache lifetime for card APIs when a URL omits `cache_seconds`. URL-level `cache_seconds` takes precedence. Values are clamped to each endpoint's limits; `0` bypasses the application data cache and forces revalidation with zero freshness. |
| `WHITELIST` | Optional comma-separated GitHub usernames allowed by the card access guard. |
| `GIST_WHITELIST` | Optional comma-separated Gist IDs allowed by the card access guard. |
| `EXCLUDE_REPO` | Optional comma-separated repository names excluded from language calculations. |

### Token permissions and the previous FORBIDDEN issue

`PAT_1`, `PAT_2`, and later slots can contain either classic or fine-grained personal access tokens. Keep every token in the pool on the same GitHub account so fallback requests do not change private-data visibility. For classic tokens, `read:user` is the relevant read scope for private contribution visibility. For fine-grained tokens, grant only the required read-only profile/account and repository permissions, and include the private repositories whose language data should be counted. Public-only profiles can use narrower access.

The contribution fetcher requests `contributionsCollection` and its contribution calendar; it does not request the restricted `stargazers` connection. Repository star totals in Stats and Pin use the `stargazerCount` scalar. Top Languages reads repository language metadata, so private repository access must be granted if those repositories should be included.

Do not add write or administrator permissions to fix a read-access error. If GitHub returns `FORBIDDEN`, check the token's access to the requested user data, the selected repository list, and whether private contributions are enabled in the GitHub profile contribution settings.

### Rate-limit tips

- Start with one valid token in `PAT_1`.
- Add additional tokens as `PAT_2`, `PAT_3`, and so on only when needed.
- Keep card cache settings enabled in production.
- Avoid repeatedly refreshing the same URL while testing.
- Use `exclude_repo` to omit repositories that distort language distribution.
- Use the uptime and PAT-info endpoints sparingly.
- Do not expose tokens in README URLs, screenshots, source files, or client-side code.

## Vercel deployment

1. Push the project to a Git repository.
2. Import the repository into Vercel.
3. Keep the project root at the repository root.
4. Add the required environment variables in Vercel Project Settings.
5. Add `PAT_1` with your GitHub token. Add `PAT_2`, `PAT_3`, etc. only if you use more tokens.
6. Set `NODE_ENV=production`.
7. Deploy. Vercel serves the files under `api/` as serverless functions.

The deployment includes the trophy routes, Stats, Top Languages, Contribution Graph, Contribution Statistics, Pin, Gist, WakaTime, and status endpoints.

## Verification

```powershell
npm test
npm run lint
npm run verify:parity
```

The parity script compares complete SVG strings against the checked-in golden files. Run `npm run verify:parity` to check them. Only run `node scripts/verify-parity.js --update` when intentionally updating a visual baseline.

## Licenses and credits

This repository retains the MIT license notices for both upstream projects:

- [ryo-ma/github-profile-trophy](https://github.com/ryo-ma/github-profile-trophy)
- [anuraghazra/github-readme-stats](https://github.com/anuraghazra/github-readme-stats)

See [LICENSE](./LICENSE) for the retained license text.

## Local audit checks

The full checks are `npm ci`, `npm run lint`, `npm test`, and `npm run verify:parity`. The dependency-free supplemental regression and parity subset can run on Node.js 22.15+ without npm packages (`node --test scripts/audit-regression.mjs`, `node scripts/audit-parity-subset.mjs`). The regression script replaces HTTP and an unused emoji dependency with local test doubles; it is not a live integration test. For the contribution theme matrix, run `node scripts/audit-matrix.mjs | python scripts/audit-xml.py` with Python 3 installed. See `AUDIT_REPORT.md` for measured results and outstanding verification.

## V2 troubleshooting

Stats commits default to the current UTC calendar year, while the contribution graph counts all calendar contribution types. Private activity depends on token access and GitHub visibility settings. Ranks also depend on followers and reviews; repositories are passed but unused by the original rank formula. GitHub image caches may delay year changes. Original historical trophy criteria are retained for compatibility. SVG animations do not use JavaScript. Snake and helix are independently implemented, with no copied Platane/snk source.


## v3: First-request resilience and caching

Use the normal README URL, e.g. `/api/top-langs?username=YOUR_USERNAME&theme=tokyonight`. No extra parameter is required. All existing successful SVG renderers and default/min/max TTL constants are retained.

### Three layers

1. Vercel CDN caches the rendered URL with the existing endpoint lifetime (`s-maxage`, normally 60 seconds for Stats, Top Languages and Contributions). The downstream `max-age` remains zero, requiring revalidation. Successful responses advertise stale-while-revalidate and stale-if-error up to 86,400 seconds; date-sensitive cards cap both at next UTC midnight, avoiding an old calendar after the date rolls over. Vercel currently does not implement `stale-if-error` server-side; the application independently serves stale stored data on upstream errors. GitHub Camo's own cache and timeout policies are outside this service's control.
2. Top Languages, Stats, Contributions and Contribution Statistics cache computed data rather than SVG. A schema-versioned hashed key contains the username, relevant data options, token-scope fingerprint and, where appropriate, UTC date/range. Themes, colors, layout and arbitrary query parameters do not change it. Cache freshness follows the resolved card TTL; entries can be retained for seven days for stale-while-revalidate. Upstash REST is preferred, legacy Redis remains supported, and an automatic per-instance LRU (256 entries, 8 MiB serialized data, 512 KiB per entry) works without Redis. With no persistent Redis, another Vercel instance or function can have an empty cache. Stale entries render immediately; refreshes coalesce per instance and use a nine-second ownership-checked Redis lock when Redis is available. Background work uses the Vercel request-context waitUntil primitive when present; otherwise it is best effort on a normal long-lived Node process. Upstream calls have a finite timeout; cache refreshes use a 7.5-second abort deadline. A single request may not be able to fetch very large profiles within the 10-second function duration; failures never replace good cached entries.
3. A default 3,000 ms handler budget reserves 250 ms for rendering and transfer. If a previously unseen username or data combination has no stored data and fetching exceeds that budget, the handler returns a themed `Calculating...` SVG with 10-second cache headers, while the refresh attempts to complete. The next request after the data is available can render the actual card. The placeholder is the only new SVG state. Slow failures may require another request. Function startup time and client-side latency are not controlled by this budget.

### Optional variables

| Variable | Purpose |
|---|---|
| `UPSTASH_REDIS_REST_URL` | HTTPS REST URL from the Upstash database details. |
| `UPSTASH_REDIS_REST_TOKEN` | Full-access REST token; keep server-side only. |
| `CARD_TIME_BUDGET_MS` | 3,000 by default; clamped to 500–3,000 milliseconds. |
| `WARM_SECRET` | Secret bearer token for manual or GitHub Actions warming. |
| `CRON_SECRET` | Vercel's automatically transmitted cron bearer secret. Set it to the same strong random value as `WARM_SECRET` or another independent strong value. |
| `WARM_USERS` | Optional comma-separated usernames; first eight valid unique usernames per invocation. Empty means no warming. |

### Set up optional Upstash Redis

1. Create an Upstash account and a Redis database using a free plan if available for your account. Choose a region close to the Vercel function region (configured `iad1`, US East). This region selection has not been benchmarked from Vercel.
2. In the database console, copy its REST URL and full-access REST token.
3. In Vercel, open the project → Settings → Environment Variables. Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for Production. Keep your existing GitHub token variables. Do not put either token into Git or a card URL.
4. Redeploy. Test several themes for the same username. A new theme should reuse the data when Redis is available, including after a function-instance change. Check Upstash command metrics and Vercel runtime logs for failures.

### Optional warming

The included `vercel.json` schedules one call daily at 03:00 UTC (`/api/warm`). Set `CRON_SECRET` and optionally `WARM_USERS`. A manually authenticated call can use `WARM_SECRET`; the endpoint accepts either configured secret, never a URL secret. It prepares default Top Languages, Stats and Contributions variants. Warming is most useful with persistent Redis; without it, separate serverless functions may not share the same memory. It reports pending work separately from rendered responses. The optional `.github/workflows/cache-warm.yml` runs every six hours when repository variable `ENABLE_CACHE_WARM=true`. Set `WARM_URL` to the full HTTPS `/api/warm` endpoint in repository variables, and `WARM_SECRET` in repository Actions secrets. Disable the variable if unused.

### Verify and troubleshoot

```powershell
$base = 'https://github-stats-dun-chi.vercel.app'
$u = 'YOUR_USERNAME'
$random = [guid]::NewGuid().ToString('N')
curl.exe -s -o NUL -w "time=%{time_total}s status=%{http_code}`n" --max-time 4 "$base/api/top-langs?username=$u&theme=tokyonight&layout=normal&nocache=$random"
curl.exe -I "$base/api/top-langs?username=$u&theme=tokyonight&layout=normal"
```

Expect a valid SVG and HTTP 200, ideally under three seconds on a cold URL. Inspect `Cache-Control`, `x-vercel-cache` and body: a normal success has a positive `s-maxage` (unless an explicit zero or midnight boundary applies) and no `no-store` or `no-cache`; a placeholder has `max-age=10, s-maxage=10`. `HEAD` on stored data does not fetch GitHub again. Vercel may consume its own CDN-specific headers. A random parameter is only a diagnostic and does not belong in the normal README. If the image says `Error Fetching Resource`, test the origin URL directly, check token permissions and rate limits, confirm Upstash configuration, and inspect the response body. If numbers look stale, check the resolved TTL, date range, and whether a refresh succeeded. The true first-ever request can legitimately show the placeholder. Live Vercel/Camo behavior and Redis connectivity were not verified in the offline build environment.

Local verification: `npm ci`, `npm run lint`, `npm test`, `npm run test:cache`, `npm run verify:parity`, `npm run test:v2`, `npm run benchmark:cache`. The cache benchmark uses a synthetic five-call fixture; its results are not live GitHub timings. See `CACHE_FIX_REPORT.md` for verification status.
