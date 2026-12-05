# Migration manifest

Original files from both archives are classified below. New files are listed after the source-file table.

| File path | Deleted or kept | Reason |
| --- | --- | --- |
| `Repo A/.editorconfig` | kept | Retained editor formatting rules. |
| `Repo A/.gitignore` | kept | Merged its ignore patterns into the unified .gitignore. |
| `Repo A/.vercelignore` | kept | Merged its deployment exclusions into the unified .vercelignore. |
| `Repo A/CONTRIBUTING.md` | deleted | Upstream contribution-maintenance guide. |
| `Repo A/Dockerfile` | deleted | Removed container or GitHub Action deployment paths. |
| `Repo A/LICENSE` | kept | Combined with Repo B while preserving both copyright notices. |
| `Repo A/README.md` | kept | Rewritten as the combined project documentation. |
| `Repo A/action.yml` | deleted | Removed container or GitHub Action deployment paths. |
| `Repo A/deno.json` | deleted | Removed Deno runtime configuration, dependencies, and entry point. |
| `Repo A/deps.ts` | deleted | Removed Deno runtime configuration, dependencies, and entry point. |
| `Repo A/docker-compose.yml` | deleted | Removed container or GitHub Action deployment paths. |
| `Repo A/env-example` | kept | Renamed and expanded as the unified .env.example. |
| `Repo A/main.ts` | deleted | Removed Deno runtime configuration, dependencies, and entry point. |
| `Repo A/render_svg.ts` | kept | Converted to scripts/render-trophy-svg.js. |
| `Repo A/vercel.json` | kept | Replaced with the unified Node/Vercel route configuration. |
| `Repo A/api/index.ts` | kept | Ported to the Node handler api/trophy.js to avoid the stats /api route. |
| `Repo A/.github/FUNDING.yml` | deleted | Removed upstream funding assets and GitHub maintenance workflows. |
| `Repo A/.github/logo.png` | deleted | Removed upstream funding assets and GitHub maintenance workflows. |
| `Repo A/.github/workflows/close-old-issues.yml` | deleted | Removed upstream funding assets and GitHub maintenance workflows. |
| `Repo A/.github/workflows/test-repository-action.yml` | deleted | Removed upstream funding assets and GitHub maintenance workflows. |
| `Repo A/.github/workflows/testing.yml` | deleted | Removed upstream funding assets and GitHub maintenance workflows. |
| `Repo A/test/test.ts` | deleted | Empty placeholder test file. |
| `Repo A/src/card.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/error_page.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/icons.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/theme.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/trophy.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/trophy_list.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/user_info.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/utils.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/__tests__/user_info.test.ts` | kept | Converted to a Jest JavaScript unit test under tests/. |
| `Repo A/src/Schemas/index.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/StaticRenderRegeneration/cache_manager.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/StaticRenderRegeneration/index.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/StaticRenderRegeneration/types.ts` | deleted | Type-only declaration with no runtime JavaScript output. |
| `Repo A/src/StaticRenderRegeneration/utils.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/config/cache.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/Types/EServiceKindError.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/Types/Request.ts` | deleted | Type-only declaration with no runtime JavaScript output. |
| `Repo A/src/Types/ServiceError.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/Types/index.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/Repository/GithubRepository.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/pages/Error.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/Services/GithubApiService.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/Services/request.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/Services/__mocks__/notFoundUserMock.json` | kept | Retained original JSON mock fixture unchanged. |
| `Repo A/src/Services/__mocks__/rateLimitMock.json` | kept | Retained original JSON mock fixture unchanged. |
| `Repo A/src/Services/__mocks__/successGithubResponse.json` | kept | Retained original JSON mock fixture unchanged. |
| `Repo A/src/Services/__tests__/githubApiService.test.ts` | kept | Converted to a Jest JavaScript unit test under tests/. |
| `Repo A/src/Services/__tests__/request.test.ts` | kept | Converted to a Jest JavaScript unit test under tests/. |
| `Repo A/src/Helpers/Logger.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/Helpers/Retry.ts` | kept | Transpiled to plain ESM JavaScript; rendering logic retained. |
| `Repo A/src/Helpers/__tests__/Retry.test.ts` | kept | Converted to a Jest JavaScript unit test under tests/. |
| `Repo B/.eslintrc.json` | kept | Retained lint and formatting configuration. |
| `Repo B/.gitignore` | kept | Merged with Repo A ignore rules. |
| `Repo B/.nvmrc` | kept | Retained Node 22 runtime selection. |
| `Repo B/.prettierignore` | kept | Retained lint and formatting configuration. |
| `Repo B/.prettierrc.json` | kept | Retained lint and formatting configuration. |
| `Repo B/.vercelignore` | kept | Merged with Repo A ignore rules. |
| `Repo B/CODE_OF_CONDUCT.md` | deleted | Upstream governance, coverage, or promotional asset not needed at runtime. |
| `Repo B/CONTRIBUTING.md` | deleted | Upstream governance, coverage, or promotional asset not needed at runtime. |
| `Repo B/LICENSE` | kept | Combined with Repo A while preserving both copyright notices. |
| `Repo B/SECURITY.md` | deleted | Upstream governance, coverage, or promotional asset not needed at runtime. |
| `Repo B/codecov.yml` | deleted | Upstream governance, coverage, or promotional asset not needed at runtime. |
| `Repo B/eslint.config.mjs` | kept | Retained lint and formatting configuration. |
| `Repo B/express.js` | kept | Expanded into the single local Express server with all routes. |
| `Repo B/jest.bench.config.js` | deleted | Removed benchmark and live-upstream end-to-end configurations. |
| `Repo B/jest.config.js` | kept | Retained and configured for the combined Jest suite. |
| `Repo B/jest.e2e.config.js` | deleted | Removed benchmark and live-upstream end-to-end configurations. |
| `Repo B/package-lock.json` | kept | Retained as the single npm lockfile; npm install refreshes it for redis. |
| `Repo B/package.json` | kept | Unified Node scripts and runtime/development dependencies. |
| `Repo B/powered-by-vercel.svg` | deleted | Upstream governance, coverage, or promotional asset not needed at runtime. |
| `Repo B/readme.md` | kept | Merged into the new top-level README.md. |
| `Repo B/vercel.json` | kept | Replaced with the unified Node/Vercel route configuration. |
| `Repo B/.husky/.gitignore` | deleted | Removed upstream Git hooks. |
| `Repo B/.husky/pre-commit` | deleted | Removed upstream Git hooks. |
| `Repo B/api/gist.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/api/index.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/api/pin.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/api/top-langs.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/api/wakatime.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/api/status/pat-info.js` | kept | Updated to report the shared PAT token pool while preserving its response shape. |
| `Repo B/api/status/up.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/scripts/close-stale-theme-prs.js` | deleted | Removed upstream theme, sponsor, and stale-PR maintenance scripts. |
| `Repo B/scripts/generate-langs-json.js` | deleted | Removed upstream theme, sponsor, and stale-PR maintenance scripts. |
| `Repo B/scripts/generate-theme-doc.js` | deleted | Removed upstream theme, sponsor, and stale-PR maintenance scripts. |
| `Repo B/scripts/helpers.js` | deleted | Removed upstream theme, sponsor, and stale-PR maintenance scripts. |
| `Repo B/scripts/preview-theme.js` | deleted | Removed upstream theme, sponsor, and stale-PR maintenance scripts. |
| `Repo B/scripts/push-theme-readme.sh` | deleted | Removed upstream theme, sponsor, and stale-PR maintenance scripts. |
| `Repo B/.github/CODEOWNERS` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/FUNDING.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/dependabot.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/labeler.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/stale.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/codeql-analysis.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/deploy-prep.py` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/deploy-prep.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/e2e-test.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/empty-issues-closer.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/generate-theme-doc.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/label-pr.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/ossf-analysis.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/preview-theme.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/prs-cache-clean.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/stale-theme-pr-closer.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/test.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/theme-prs-closer.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/top-issues-dashboard.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/workflows/update-langs.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/ISSUE_TEMPLATE/bug_report.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/ISSUE_TEMPLATE/config.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/.github/ISSUE_TEMPLATE/feature_request.yml` | deleted | Removed upstream workflows, issue bots, and project automation. |
| `Repo B/src/calculateRank.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/index.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/translations.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/fetchers/gist.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/fetchers/repo.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/fetchers/stats.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/fetchers/top-languages.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/fetchers/types.d.ts` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/fetchers/wakatime.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/cards/gist.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/cards/index.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/cards/repo.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/cards/stats.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/cards/top-languages.js` | modified | Reworked into four top-language visual designs while retaining theme, locale, language-color and SVG-card infrastructure. |
| `Repo B/src/cards/types.d.ts` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/cards/wakatime.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/Card.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/I18n.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/access.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/blacklist.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/cache.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/color.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/envs.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/error.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/fmt.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/html.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/http.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/icons.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/index.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/languageColors.json` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/log.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/ops.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/render.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/src/common/retryer.js` | kept | Updated token selection to use the shared PAT pool; retry/error logic retained. |
| `Repo B/.devcontainer/devcontainer.json` | deleted | Removed upstream development-environment scaffolding. |
| `Repo B/tests/api.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/calculateRank.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/card.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/color.test.js` | kept | Fixed its relative ESM import extension. |
| `Repo B/tests/fetchGist.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/fetchRepo.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/fetchStats.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/fetchTopLanguages.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/fetchWakatime.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/flexLayout.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/fmt.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/gist.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/html.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/i18n.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/ops.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/pat-info.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/pin.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/render.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/renderGistCard.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/renderRepoCard.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/renderStatsCard.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/renderTopLanguagesCard.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/renderWakatimeCard.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/retryer.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/status.up.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/top-langs.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/wakatime.test.js` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/__snapshots__/renderWakatimeCard.test.js.snap` | kept | Retained original unit test or snapshot. |
| `Repo B/tests/bench/api.bench.js` | deleted | Removed benchmark and live-upstream e2e tests. |
| `Repo B/tests/bench/calculateRank.bench.js` | deleted | Removed benchmark and live-upstream e2e tests. |
| `Repo B/tests/bench/gist.bench.js` | deleted | Removed benchmark and live-upstream e2e tests. |
| `Repo B/tests/bench/pin.bench.js` | deleted | Removed benchmark and live-upstream e2e tests. |
| `Repo B/tests/bench/utils.js` | deleted | Removed benchmark and live-upstream e2e tests. |
| `Repo B/tests/e2e/e2e.test.js` | deleted | Removed benchmark and live-upstream e2e tests. |
| `Repo B/themes/README.md` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/themes/index.js` | kept | Retained original runtime, rendering, theme, locale, or language-color data. |
| `Repo B/.vscode/extensions.json` | deleted | Removed upstream development-environment scaffolding. |
| `Repo B/.vscode/settings.json` | deleted | Removed upstream development-environment scaffolding. |

## New files

| `.env.example` | kept | Combined local environment template; contains no secrets. |
| `api/trophy.js` | kept | Node/Vercel trophy handler for /, /trophy, and /api/trophy. |
| `src/common/tokens.js` | kept | Shared PAT_1..PAT_n and legacy GITHUB_TOKEN1/2 token pool. |
| `scripts/render-trophy-svg.js` | kept | Node version of the original trophy SVG rendering script. |
| `scripts/verify-parity.js` | modified | Verifies the unchanged existing cards and the four updated top-language designs against golden SVGs. |
| `tests/setup.js` | kept | Jest setup with mock tokens for unit tests. |
| `tests/trophy-user-info.test.js` | kept | Ported trophy user-info unit test. |
| `tests/trophy-retry.test.js` | kept | Ported trophy retry unit tests. |
| `tests/trophy-request.test.js` | kept | Trophy GraphQL request unit tests. |
| `tests/trophy-service.test.js` | kept | Trophy API service tests using original Repo A mocks. |
| `tests/tokens.test.js` | kept | Shared token-pool alias and ordering tests. |
| `tests/fixtures/parity-data.js` | kept | Repo B render fixtures extracted from original unit tests. |
| `tests/fixtures/trophy-user-info.json` | kept | Deterministic trophy fixture built from original Repo A mock data. |
| `parity/golden/**` | kept | Original-renderer SVG golden snapshots and manifest. |
| `MIGRATION_MANIFEST.md` | kept | Full per-file disposition for both uploaded repositories. |


## Contribution graph integration and complete archive

The complete project archive also includes the contribution graph endpoint integration:

- `api/contributions.js`
- `src/cards/contributions.js`
- `src/fetchers/contributions.js`
- `src/common/palettes.js`
- contribution endpoint tests and fixture snapshots
- Express and Vercel route registration
- contribution graph documentation and all 20 palettes

The GitHub GraphQL star-count compatibility correction uses the `stargazerCount` scalar in the stats and repository fetchers instead of requesting the restricted `stargazers` connection.

The distributable ZIP intentionally excludes `.env` and `node_modules`. `.env.example`, `package.json`, and `package-lock.json` are included. Run `npm install` after extraction and create your local `.env` by copying `.env.example`.


## Top Languages visual redesign

The top-languages card now exposes four distinct designs:

- `normal`: stacked language bar with a two-column legend, matching the standard GitHub README language card.
- `bars`: one progress bar per language.
- `pie`: a donut/pie distribution with a language legend.
- `ranked`: horizontal ranked bars with a percentage axis.

Legacy layout values remain accepted as aliases: `compact` maps to `normal`, while `donut` and `donut-vertical` map to `pie`. The default display count is ten languages, capped at ten. The default card width is 495 pixels and the minimum remains 280 pixels.

Modified files:

- `src/cards/top-languages.js`: implemented the four designs, theme-based card colors, language color validation, top-ten selection, custom width, title, border, locale, stats format, and animation controls.
- `api/top-langs.js`: accepts the four canonical layouts and legacy aliases.
- `src/cards/types.d.ts`: updated the layout type union.
- `README.md`: documents all four designs, parameters, aliases, and examples.
- `tests/renderTopLanguagesCard.test.js`: tests the four designs, top-ten behavior, theme colors, custom colors, aliases, and safety.
- `tests/top-langs.test.js`: verifies API layout acceptance.
- `scripts/verify-parity.js`: compares the four redesigned language-card SVGs and all unchanged existing card SVGs.
- `parity/golden/top-langs-normal.svg`, `top-langs-bars.svg`, `top-langs-pie.svg`, and `top-langs-ranked.svg`: updated language-card golden SVGs.
- `parity/golden/manifest.json`: updated hashes and provenance notes.

The top-language fetcher and ranking formula were not modified. Stats, trophy, contribution graph, repository pin, gist, WakaTime, and status renderers were not modified for this redesign.


## Contribution statistics and layout overlap fixes

The contribution feature set now includes a separate `/api/contribution-stats` endpoint with two layouts: a three-column metric card and a donut streak-progress card. Both layouts use the shared 75-theme catalogue, custom card colors, border visibility, border radius, locale formatting, and the existing contribution-calendar fetcher and cache handling.

The contribution graph header now centers the selected period's contribution total and keeps the date range on the title row. Its title is clipped to a safe width so it cannot collide with the date range.

Top Languages now exposes five designs: `normal`, `bars`, `pie`, `ranked`, and `horizontal`. The `normal` and `pie` legends use separate name and value text positions with bounded label lengths. The pie layout switches between side and below-chart legends at narrow widths, and its height is calculated from the rendered legend rows. The new `horizontal` layout renders a compact horizontal bar chart.

The parity suite now checks 33 complete SVG outputs, including the five Top Languages designs, compatibility aliases, the contribution graph, and both contribution-statistics layouts. Existing Trophy, Stats, Pin, Gist, WakaTime, and error-card golden files remain unchanged.

The uploaded source archive contained a populated `.env` file. It is intentionally excluded from distributable archives; `.env.example` is retained. The final project ZIP does not include `node_modules`.
