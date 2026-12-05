# V2 implementation and QA report

Base: uploaded `github-profile-cards-final.zip`. Runtime: Node 22.16.0. The source tree was enumerated and the changed modules, related tests, and rendering paths inspected. A complete manual line-by-line review of every repository file was not finished. No new npm dependencies. Python Playwright/Chromium and lxml were available in the audit environment only.

## Scope and results

- Stats: current UTC year and icons by default; explicit year and all-time mode retained; request clock passed through fetcher; explicit GraphQL end time; response TTL capped at midnight. Rank formula unchanged. Compared with https://raw.githubusercontent.com/anuraghazra/github-readme-stats/master/src/calculateRank.js; unit test independently reproduces the formula. Reviews and followers change the rank, repositories is an unused input, and versions/ranges may differ. No live user rank was asserted.
- Registry: 101 names, 12 additions. Existing original theme objects are returned unchanged on collisions. Adapters supply missing themes in both directions. New trophy overrides use safe hex values and gradient construction; card-specific options retain their original meanings. Legacy transparent/gradient themes adapted to trophies use a representative solid color unless explicitly overridden. Some parameters (e.g. rank ring on cards without a ring) are not applicable. Original themes with low contrast are deliberately not recolored; only contribution title/text contrast was measured exhaustively.
- Contribution designs: centered header/legend, theme-derived default palette, 20 explicit palettes, line grid, continuous adjacent closed snake path, and SVG SMIL helix. Snake adds one empty column where required to make a closed adjacent cycle; starts with a short body and grows up to the selected limit. The animation resets eaten cells at the loop boundary. Helix is a horizontal projection with fixed initial depth sort and animated size/opacity/vertical position; not an interactive 3D scene. All animations contain no JavaScript. Reduced motion switches to static layers. The test matrix renders 9 types including 3 contribution designs, 101 themes × 4 variants = 3636 SVGs. An additional 6060 static theme × palette × design cases are checked for unsafe tokens and size, but not separately XML-parsed. Chromium title centering measured in 24 samples; chart and legend bounding-box centering not exhaustively measured. 32 PNG samples plus 8 frames stored under docs/previews/v2-png. Browser test uses inline SVG because direct file URL navigation is blocked; GitHub image proxy playback NOT VERIFIED. Inspecting the contact sheet shows line animation is initially mostly faded; later frames fill the grid. Helix is relatively subdued at low contribution levels. Neither screenshot reference nor upstream current render was compared pixel-for-pixel.
- Original parity: 21/21 baseline offline subset comparisons; after V2, 20/21 against original goldens, the sole intentional difference is the contribution grid. Original stats and contribution golden files preserved in parity/v1. New requested-change snapshots in parity/golden; 4 V2 snapshots match; 21/21 subset matches after updating the intentionally changed golden. Full upstream and installed-dependency parity NOT VERIFIED. Dependency test doubles used by the offline matrix: emoji-name-map (empty map), word-wrap (identity), axios (fixture transport), dotenv (no-op), github-username-regex (fixture pattern). These do not prove installed-library behavior.

## Defect / feature register

| ID | Change | Evidence | Status |
|---|---|---|---|
| V2-01 | Stats default icons and year | icons and UTC date tests | FIXED (offline) |
| V2-02 | Stats historical end bound and midnight cache | mocked GraphQL warm request; past-year test | FIXED (offline) |
| V2-03 | Unified registry and adapters | identity test; card matrix | IMPLEMENTED (mocked render tests) |
| V2-04 | Centered contribution header and default palette | Chromium title bbox, render matrix | IMPLEMENTED; full geometry not verified |
| V2-05 | Snake | closed adjacent coverage test, Chromium sampled cell fill, reduced motion | IMPLEMENTED; all-cell timing and GitHub img playback not verified |
| V2-06 | Helix | Chromium sampled node animation, reduced motion, size check | IMPLEMENTED; GitHub img playback not verified |
| V2-07 | README and preview generator | npm run docs:generate | IMPLEMENTED; example URLs not executed live |
| V2-08 | Historical trophy year literals | scan below | UNRESOLVED conflict with preserve-original requirement |

## Remaining blockers

Registry DNS access failed (EAI_AGAIN); clean npm install, full Jest, lint, Prettier, full installed-dependency parity, npm audit, Express live route matrix, GitHub PAT requests, Vercel build/deploy, and executing README example URLs are NOT VERIFIED. A complete independent security review and no-defect certification are NOT VERIFIED. Existing Jest tests have been adjusted for selected intentional behavior changes but cannot be proven passing. Need a networked Node 22/24 machine, npm registry access and a suitably scoped GitHub PAT to close these. A clean install must be followed by `npm test`, `npm run lint`, `npm run format:check`, `npm run verify:parity`, `npm audit`, `npm start`, and all route/example checks. Historical trophy dates are retained because changing them would break the explicitly required original trophy conditions. Source numeric thresholds and SVG namespace identifiers are not clock values. No claim that all source year literals are absent. No explicit application response cache exists for stats; CDN cache uses query URL and expires before UTC midnight rather than embedding the year in an internal key. External proxy cache behavior is not controlled. User-requested custom ranges retain existing maximum of 366 inclusive days. Existing contribution-statistics endpoint retains rolling default, as separate from the redesigned graph.

## Actual command outputs

### `npm ci --fetch-retries=0 --fetch-timeout=8000 (baseline)`

```text
npm error Exit handler never called!
npm error This is an error with npm itself. Please report this error at:
npm error   <https://github.com/npm/cli/issues>
npm error A complete log of this run can be found in: /home/oai/.npm/_logs/2026-12-04T09_05_37_252Z-debug-0.log

```

### `npm test; npm run lint; npm run verify:parity; node scripts/audit-parity-subset.mjs (baseline)`

```text

> github-profile-cards@1.0.0 test
> node --experimental-vm-modules node_modules/jest/bin/jest.js --coverage --runInBand

node:internal/modules/cjs/loader:1404
  throw err;
  ^

Error: Cannot find module '/mnt/data/v2work/github-stats/node_modules/jest/bin/jest.js'
    at Function._resolveFilename (node:internal/modules/cjs/loader:1401:15)
    at defaultResolveImpl (node:internal/modules/cjs/loader:1057:19)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1062:22)
    at Function._load (node:internal/modules/cjs/loader:1211:37)
    at TracingChannel.traceSync (node:diagnostics_channel:322:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:235:24)
    at Function.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:171:5)
    at node:internal/main/run_main_module:36:49 {
  code: 'MODULE_NOT_FOUND',
  requireStack: []
}

Node.js v22.16.0

> github-profile-cards@1.0.0 lint
> eslint "./src/**/*.js" "./scripts/**/*.js" "./tests/**/*.js" "./api/**/*.js" "./themes/**/*.js" "./express.js"

sh: 1: eslint: not found

> github-profile-cards@1.0.0 verify:parity
> node scripts/verify-parity.js

node:internal/modules/package_json_reader:256
  throw new ERR_MODULE_NOT_FOUND(packageName, fileURLToPath(base), null);
        ^

Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'word-wrap' imported from /mnt/data/v2work/github-stats/src/common/fmt.js
    at Object.getPackageJSONURL (node:internal/modules/package_json_reader:256:9)
    at packageResolve (node:internal/modules/esm/resolve:768:81)
    at moduleResolve (node:internal/modules/esm/resolve:854:18)
    at defaultResolve (node:internal/modules/esm/resolve:984:11)
    at ModuleLoader.defaultResolve (node:internal/modules/esm/loader:780:12)
    at #cachedDefaultResolve (node:internal/modules/esm/loader:704:25)
    at ModuleLoader.resolve (node:internal/modules/esm/loader:687:38)
    at ModuleLoader.getModuleJobForImport (node:internal/modules/esm/loader:305:38)
    at ModuleJob._link (node:internal/modules/esm/module_job:137:49) {
  code: 'ERR_MODULE_NOT_FOUND'
}

Node.js v22.16.0
PASS trophy/default
PASS trophy/flat
PASS trophy/onedark
PASS trophy/gruvbox
PASS trophy/dracula
PASS trophy/nord
PASS trophy/no-bg
PASS trophy/no-frame
PASS trophy/column-3
PASS trophy/column-3-row-2
PASS trophy/margins
PASS trophy/adaptive-column
PASS trophy/title-stars
PASS trophy/rank-sss
PASS trophy/exclude-title-stars
PASS trophy/exclude-rank-sss
PASS contributions/vertical
PASS contribution-stats/cards
PASS contribution-stats/donut
PASS error
PASS error/no-link
21/21 included golden comparisons matched byte-for-byte

```

### `node scripts/audit-regression.mjs`

```text
PAT_1 Failed
PAT_2 Failed
PAT_1 Failed
PAT_1 Failed
PAT_1 Failed
PAT_1 Failed
TAP version 13
# Subtest: token exhaustion never calls fetcher with undefined credentials
ok 1 - token exhaustion never calls fetcher with undefined credentials
  ---
  duration_ms: 2.883666
  type: 'test'
  ...
# Subtest: rotate after HTTP 401: Unauthorized
ok 2 - rotate after HTTP 401: Unauthorized
  ---
  duration_ms: 0.430788
  type: 'test'
  ...
# Subtest: rotate after HTTP 403: Resource not accessible
ok 3 - rotate after HTTP 403: Resource not accessible
  ---
  duration_ms: 0.35925
  type: 'test'
  ...
# Subtest: rotate after HTTP 429: Too many requests
ok 4 - rotate after HTTP 429: Too many requests
  ---
  duration_ms: 0.299741
  type: 'test'
  ...
# Subtest: rotate after HTTP 403: You have exceeded a secondary rate limit
ok 5 - rotate after HTTP 403: You have exceeded a secondary rate limit
  ---
  duration_ms: 0.300392
  type: 'test'
  ...
# Subtest: invalid gradient angle cannot reach SVG attributes
ok 6 - invalid gradient angle cannot reach SVG attributes
  ---
  duration_ms: 0.4789
  type: 'test'
  ...
# Subtest: unknown theme and repeated color values fall back instead of throwing
ok 7 - unknown theme and repeated color values fall back instead of throwing
  ---
  duration_ms: 0.229865
  type: 'test'
  ...
# Subtest: error secondary text cannot introduce an SVG element
ok 8 - error secondary text cannot introduce an SVG element
  ---
  duration_ms: 0.860524
  type: 'test'
  ...
# Subtest: XML encoder handles literal less-than followed by hash and forbidden controls
ok 9 - XML encoder handles literal less-than followed by hash and forbidden controls
  ---
  duration_ms: 0.295845
  type: 'test'
  ...
# Subtest: retry helper never logs a credential-bearing error object
ok 10 - retry helper never logs a credential-bearing error object
  ---
  duration_ms: 6.75665
  type: 'test'
  ...
# Subtest: contributions TTL accounts for elapsed request time and fractional seconds
ok 11 - contributions TTL accounts for elapsed request time and fractional seconds
  ---
  duration_ms: 29.177543
  type: 'test'
  ...
# Subtest: contribution error responses are not served stale
ok 12 - contribution error responses are not served stale
  ---
  duration_ms: 0.708105
  type: 'test'
  ...
# Subtest: contribution statistics rolling card cannot cache past UTC midnight
ok 13 - contribution statistics rolling card cannot cache past UTC midnight
  ---
  duration_ms: 5.622264
  type: 'test'
  ...
# Subtest: uptime does not report a failed HTTP response as healthy
ok 14 - uptime does not report a failed HTTP response as healthy
  ---
  duration_ms: 0.384718
  type: 'test'
  ...
# Subtest: PAT diagnostics do not expose credential-bearing upstream errors
ok 15 - PAT diagnostics do not expose credential-bearing upstream errors
  ---
  duration_ms: 1.103129
  type: 'test'
  ...
# Subtest: UTC boundaries, leap day, rolling range and current streak
ok 16 - UTC boundaries, leap day, rolling range and current streak
  ---
  duration_ms: 0.394283
  type: 'test'
  ...
# Subtest: no token fails before any network call
ok 17 - no token fails before any network call
  ---
  duration_ms: 0.280632
  type: 'test'
  ...
# Subtest: warm handler resolves year twice across midnight
ok 18 - warm handler resolves year twice across midnight
  ---
  duration_ms: 12.127807
  type: 'test'
  ...
# Subtest: subsecond TTL is no-store
ok 19 - subsecond TTL is no-store
  ---
  duration_ms: 6.844011
  type: 'test'
  ...
# Subtest: explicit year before account creation is rejected by statistics endpoint
ok 20 - explicit year before account creation is rejected by statistics endpoint
  ---
  duration_ms: 0.623728
  type: 'test'
  ...
# Subtest: access denial sends no-store before writing body
ok 21 - access denial sends no-store before writing body
  ---
  duration_ms: 0.792972
  type: 'test'
  ...
# Subtest: non-background gradients are rejected without throwing
ok 22 - non-background gradients are rejected without throwing
  ---
  duration_ms: 0.101453
  type: 'test'
  ...
# Subtest: error SVG redacts configured credentials
ok 23 - error SVG redacts configured credentials
  ---
  duration_ms: 0.25981
  type: 'test'
  ...
# Subtest: no fixed calendar years in contribution runtime modules
ok 24 - no fixed calendar years in contribution runtime modules
  ---
  duration_ms: 0.448855
  type: 'test'
  ...
# Subtest: historical trophy year thresholds use UTC at the year boundary
ok 25 - historical trophy year thresholds use UTC at the year boundary
  ---
  duration_ms: 1.221637
  type: 'test'
  ...
# Subtest: repeated locale parameters do not throw in locale validation
ok 26 - repeated locale parameters do not throw in locale validation
  ---
  duration_ms: 0.212239
  type: 'test'
  ...
1..26
# tests 26
# suites 0
# pass 26
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 82.275076

```

### `node scripts/audit-parity-subset.mjs (before intentional golden update)`

```text
PASS trophy/default
PASS trophy/flat
PASS trophy/onedark
PASS trophy/gruvbox
PASS trophy/dracula
PASS trophy/nord
PASS trophy/no-bg
PASS trophy/no-frame
PASS trophy/column-3
PASS trophy/column-3-row-2
PASS trophy/margins
PASS trophy/adaptive-column
PASS trophy/title-stars
PASS trophy/rank-sss
PASS trophy/exclude-title-stars
PASS trophy/exclude-rank-sss
FAIL contributions/vertical
PASS contribution-stats/cards
PASS contribution-stats/donut
PASS error
PASS error/no-link
20/21 included golden comparisons matched byte-for-byte

```

### `node --test scripts/v2-regression.mjs`

```text
TAP version 13
# 2026-01-01T00:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-02-28T12:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-12-31T23:59:59Z: Total Commits (2026) | 2026 Contributions
# 2027-01-01T00:00:00Z: Total Commits (2027) | 2027 Contributions
# 2028-02-29T12:00:00Z: Total Commits (2028) | 2028 Contributions
# Warm stats endpoint: 2026 → 2027
# rendered 3636 SVGs; contribution text contrast failures: none
# rendered 6060 theme × palette × design SVGs
# Subtest: registry preserves upstream object identity for all collisions
ok 1 - registry preserves upstream object identity for all collisions
  ---
  duration_ms: 1.149599
  type: 'test'
  ...
# Subtest: rank formula matches independently transcribed upstream reference
ok 2 - rank formula matches independently transcribed upstream reference
  ---
  duration_ms: 0.72489
  type: 'test'
  ...
# Subtest: icons default on, can be disabled, all five icon paths rendered
ok 3 - icons default on, can be disabled, all five icon paths rendered
  ---
  duration_ms: 2.773539
  type: 'test'
  ...
# Subtest: UTC date 2026-01-01T00:00:00Z
ok 4 - UTC date 2026-01-01T00:00:00Z
  ---
  duration_ms: 1.692725
  type: 'test'
  ...
# Subtest: UTC date 2026-02-28T12:00:00Z
ok 5 - UTC date 2026-02-28T12:00:00Z
  ---
  duration_ms: 0.330828
  type: 'test'
  ...
# Subtest: UTC date 2026-12-31T23:59:59Z
ok 6 - UTC date 2026-12-31T23:59:59Z
  ---
  duration_ms: 0.394223
  type: 'test'
  ...
# Subtest: UTC date 2027-01-01T00:00:00Z
ok 7 - UTC date 2027-01-01T00:00:00Z
  ---
  duration_ms: 0.29956
  type: 'test'
  ...
# Subtest: UTC date 2028-02-29T12:00:00Z
ok 8 - UTC date 2028-02-29T12:00:00Z
  ---
  duration_ms: 0.650969
  type: 'test'
  ...
# Subtest: warm request crossing UTC year sends new GraphQL bounds and header
ok 9 - warm request crossing UTC year sends new GraphQL bounds and header
  ---
  duration_ms: 5.099427
  type: 'test'
  ...
# Subtest: explicit past year bounds and all-time label
ok 10 - explicit past year bounds and all-time label
  ---
  duration_ms: 0.867695
  type: 'test'
  ...
# Subtest: snake covers every cell and closed path moves only adjacent
ok 11 - snake covers every cell and closed path moves only adjacent
  ---
  duration_ms: 3.925842
  type: 'test'
  ...
# Subtest: each active date maps to the snake path with both week starts
ok 12 - each active date maps to the snake path with both week starts
  ---
  duration_ms: 1.299434
  type: 'test'
  ...
# Subtest: each new design animates, static fallback contains no animation elements
ok 13 - each new design animates, static fallback contains no animation elements
  ---
  duration_ms: 83.658033
  type: 'test'
  ...
# Subtest: new query fields reject injection, with safe fallbacks
ok 14 - new query fields reject injection, with safe fallbacks
  ---
  duration_ms: 605.801242
  type: 'test'
  ...
# Subtest: all themes render eight card types with default/borderless/transparent/static variants
ok 15 - all themes render eight card types with default/borderless/transparent/static variants
  ---
  duration_ms: 11039.284863
  type: 'test'
  ...
# Subtest: all palettes valid, every theme × palette × design renders
ok 16 - all palettes valid, every theme × palette × design renders
  ---
  duration_ms: 28764.352714
  type: 'test'
  ...
1..16
# tests 16
# suites 0
# pass 16
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 40755.590081

```

### `FAST=1 TZ=Asia/Dhaka node --test scripts/v2-regression.mjs`

```text
TAP version 13
# 2026-01-01T00:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-02-28T12:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-12-31T23:59:59Z: Total Commits (2026) | 2026 Contributions
# 2027-01-01T00:00:00Z: Total Commits (2027) | 2027 Contributions
# 2028-02-29T12:00:00Z: Total Commits (2028) | 2028 Contributions
# Warm stats endpoint: 2026 → 2027
# Subtest: registry preserves upstream object identity for all collisions
ok 1 - registry preserves upstream object identity for all collisions
  ---
  duration_ms: 1.154065
  type: 'test'
  ...
# Subtest: rank formula matches independently transcribed upstream reference
ok 2 - rank formula matches independently transcribed upstream reference
  ---
  duration_ms: 0.686993
  type: 'test'
  ...
# Subtest: icons default on, can be disabled, all five icon paths rendered
ok 3 - icons default on, can be disabled, all five icon paths rendered
  ---
  duration_ms: 3.147031
  type: 'test'
  ...
# Subtest: UTC date 2026-01-01T00:00:00Z
ok 4 - UTC date 2026-01-01T00:00:00Z
  ---
  duration_ms: 1.466064
  type: 'test'
  ...
# Subtest: UTC date 2026-02-28T12:00:00Z
ok 5 - UTC date 2026-02-28T12:00:00Z
  ---
  duration_ms: 0.467944
  type: 'test'
  ...
# Subtest: UTC date 2026-12-31T23:59:59Z
ok 6 - UTC date 2026-12-31T23:59:59Z
  ---
  duration_ms: 0.397007
  type: 'test'
  ...
# Subtest: UTC date 2027-01-01T00:00:00Z
ok 7 - UTC date 2027-01-01T00:00:00Z
  ---
  duration_ms: 0.271639
  type: 'test'
  ...
# Subtest: UTC date 2028-02-29T12:00:00Z
ok 8 - UTC date 2028-02-29T12:00:00Z
  ---
  duration_ms: 0.298679
  type: 'test'
  ...
# Subtest: warm request crossing UTC year sends new GraphQL bounds and header
ok 9 - warm request crossing UTC year sends new GraphQL bounds and header
  ---
  duration_ms: 2.483003
  type: 'test'
  ...
# Subtest: explicit past year bounds and all-time label
ok 10 - explicit past year bounds and all-time label
  ---
  duration_ms: 0.868405
  type: 'test'
  ...
# Subtest: snake covers every cell and closed path moves only adjacent
ok 11 - snake covers every cell and closed path moves only adjacent
  ---
  duration_ms: 4.36376
  type: 'test'
  ...
# Subtest: each active date maps to the snake path with both week starts
ok 12 - each active date maps to the snake path with both week starts
  ---
  duration_ms: 1.229057
  type: 'test'
  ...
# Subtest: each new design animates, static fallback contains no animation elements
ok 13 - each new design animates, static fallback contains no animation elements
  ---
  duration_ms: 98.698045
  type: 'test'
  ...
# Subtest: new query fields reject injection, with safe fallbacks
ok 14 - new query fields reject injection, with safe fallbacks
  ---
  duration_ms: 545.844609
  type: 'test'
  ...
# Subtest: all themes render eight card types with default/borderless/transparent/static variants
ok 15 - all themes render eight card types with default/borderless/transparent/static variants # SKIP
  ---
  duration_ms: 0.08007
  type: 'test'
  ...
# Subtest: all palettes valid, every theme × palette × design renders
ok 16 - all palettes valid, every theme × palette × design renders # SKIP
  ---
  duration_ms: 0.052318
  type: 'test'
  ...
1..16
# tests 16
# suites 0
# pass 14
# fail 0
# cancelled 0
# skipped 2
# todo 0
# duration_ms 837.567967

```

### `FAST=1 TZ=America/New_York node --test scripts/v2-regression.mjs`

```text
TAP version 13
# 2026-01-01T00:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-02-28T12:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-12-31T23:59:59Z: Total Commits (2026) | 2026 Contributions
# 2027-01-01T00:00:00Z: Total Commits (2027) | 2027 Contributions
# 2028-02-29T12:00:00Z: Total Commits (2028) | 2028 Contributions
# Warm stats endpoint: 2026 → 2027
# Subtest: registry preserves upstream object identity for all collisions
ok 1 - registry preserves upstream object identity for all collisions
  ---
  duration_ms: 1.290259
  type: 'test'
  ...
# Subtest: rank formula matches independently transcribed upstream reference
ok 2 - rank formula matches independently transcribed upstream reference
  ---
  duration_ms: 0.658029
  type: 'test'
  ...
# Subtest: icons default on, can be disabled, all five icon paths rendered
ok 3 - icons default on, can be disabled, all five icon paths rendered
  ---
  duration_ms: 2.927401
  type: 'test'
  ...
# Subtest: UTC date 2026-01-01T00:00:00Z
ok 4 - UTC date 2026-01-01T00:00:00Z
  ---
  duration_ms: 1.447466
  type: 'test'
  ...
# Subtest: UTC date 2026-02-28T12:00:00Z
ok 5 - UTC date 2026-02-28T12:00:00Z
  ---
  duration_ms: 0.336346
  type: 'test'
  ...
# Subtest: UTC date 2026-12-31T23:59:59Z
ok 6 - UTC date 2026-12-31T23:59:59Z
  ---
  duration_ms: 0.401934
  type: 'test'
  ...
# Subtest: UTC date 2027-01-01T00:00:00Z
ok 7 - UTC date 2027-01-01T00:00:00Z
  ---
  duration_ms: 0.270297
  type: 'test'
  ...
# Subtest: UTC date 2028-02-29T12:00:00Z
ok 8 - UTC date 2028-02-29T12:00:00Z
  ---
  duration_ms: 0.286882
  type: 'test'
  ...
# Subtest: warm request crossing UTC year sends new GraphQL bounds and header
ok 9 - warm request crossing UTC year sends new GraphQL bounds and header
  ---
  duration_ms: 2.723224
  type: 'test'
  ...
# Subtest: explicit past year bounds and all-time label
ok 10 - explicit past year bounds and all-time label
  ---
  duration_ms: 0.968035
  type: 'test'
  ...
# Subtest: snake covers every cell and closed path moves only adjacent
ok 11 - snake covers every cell and closed path moves only adjacent
  ---
  duration_ms: 5.006537
  type: 'test'
  ...
# Subtest: each active date maps to the snake path with both week starts
ok 12 - each active date maps to the snake path with both week starts
  ---
  duration_ms: 1.345783
  type: 'test'
  ...
# Subtest: each new design animates, static fallback contains no animation elements
ok 13 - each new design animates, static fallback contains no animation elements
  ---
  duration_ms: 100.609082
  type: 'test'
  ...
# Subtest: new query fields reject injection, with safe fallbacks
ok 14 - new query fields reject injection, with safe fallbacks
  ---
  duration_ms: 567.122308
  type: 'test'
  ...
# Subtest: all themes render eight card types with default/borderless/transparent/static variants
ok 15 - all themes render eight card types with default/borderless/transparent/static variants # SKIP
  ---
  duration_ms: 0.10588
  type: 'test'
  ...
# Subtest: all palettes valid, every theme × palette × design renders
ok 16 - all palettes valid, every theme × palette × design renders # SKIP
  ---
  duration_ms: 0.051247
  type: 'test'
  ...
1..16
# tests 16
# suites 0
# pass 14
# fail 0
# cancelled 0
# skipped 2
# todo 0
# duration_ms 802.137994

```

### `python scripts/v2-browser.py`

```text
Chromium PNG samples: 32 title centering failures: []
Animation 2 duration 27.0 sample values ['#50426a -> rgb(80, 66, 106)', '#50426a -> rgb(47, 42, 66)', '#50426a -> rgb(47, 42, 66)', '#50426a -> rgb(79, 65, 105)']
Reduced motion 2 none inline
Animation 3 duration 12.0 sample values [179, 179, 179.2960205078125, 178.70399475097656]
Reduced motion 3 none inline
XML parsed 3636 failures 0 []

```

### `npm run docs:generate`

```text

> github-profile-cards@1.0.0 docs:generate
> node scripts/generate-contribution-docs.js

Generated 20 palette previews, 12 theme previews, and the Contribution Graph README section for 101 themes.

```

### `Python tree scan with node --check for each JS/MJS, credential regex and literal year regex`

```text
Files enumerated: 270
JavaScript syntax checks: 128 failed: 0

Credential-pattern scan matches: []
literal-year-or-number src/icons.js:5 Created by potrace 1.15, written by Peter Selinger 2001-2017
literal-year-or-number src/trophy.js:120 this.bottomMessage = "Joined 2020";
literal-year-or-number src/trophy.js:132 this.bottomMessage = "Before 2010";
literal-year-or-number src/trophy.js:168 this.bottomMessage = "Joined 2008";
literal-year-or-number src/trophy.js:209 new RankCondition(RANK.SSS, "Super Stargazer", 2000),
literal-year-or-number src/trophy.js:227 new RankCondition(RANK.SS, "Deep Committer", 2000),
literal-year-or-number src/user_info.js:46 const ancientAccount = new Date(earliestRepoDate).getUTCFullYear() <= 2010
literal-year-or-number src/user_info.js:49 const joined2020 = new Date(earliestRepoDate).getUTCFullYear() == 2020 ? 1 : 0;
literal-year-or-number src/user_info.js:50 const ogAccount = new Date(earliestRepoDate).getUTCFullYear() <= 2008 ? 1 : 0;
Restricted stargazers connection count: 0

```

### `node --input-type=module -e 'import {newThemes} from "./src/common/themeRegistry.js"; for(const [name,theme] of Object.entries(newThemes)) console.log(name,JSON.stringify(theme));'`

```text
catppuccin_frappe {"title_color":"ca9ee6","text_color":"c6d0f5","icon_color":"81c8be","bg_color":"303446","border_color":"51576d","ring_color":"ca9ee6"}
catppuccin_macchiato {"title_color":"c6a0f6","text_color":"cad3f5","icon_color":"8bd5ca","bg_color":"24273a","border_color":"494d64","ring_color":"c6a0f6"}
rose_pine_moon {"title_color":"c4a7e7","text_color":"e0def4","icon_color":"9ccfd8","bg_color":"232136","border_color":"44415a","ring_color":"c4a7e7"}
rose_pine_dawn {"title_color":"907aa9","text_color":"575279","icon_color":"286983","bg_color":"faf4ed","border_color":"dfdad9","ring_color":"907aa9"}
github_light {"title_color":"0969da","text_color":"24292f","icon_color":"1a7f37","bg_color":"ffffff","border_color":"d0d7de","ring_color":"0969da"}
one_light {"title_color":"4078a0","text_color":"383a42","icon_color":"a626a4","bg_color":"fafafa","border_color":"d3d3d3","ring_color":"4078a0"}
ayu_dark {"title_color":"ffb454","text_color":"b3b1ad","icon_color":"59c2ff","bg_color":"0b0e14","border_color":"303640","ring_color":"ffb454"}
ayu_light {"title_color":"a65c00","text_color":"575f66","icon_color":"0077a8","bg_color":"fafafa","border_color":"d9d9d9","ring_color":"a65c00"}
everforest {"title_color":"a7c080","text_color":"d3c6aa","icon_color":"83c092","bg_color":"2d353b","border_color":"475258","ring_color":"a7c080"}
nightfox {"title_color":"81b29a","text_color":"cdcecf","icon_color":"719cd6","bg_color":"192330","border_color":"39506d","ring_color":"81b29a"}
tomorrow_night {"title_color":"81a2be","text_color":"c5c8c6","icon_color":"b5bd68","bg_color":"1d1f21","border_color":"373b41","ring_color":"81a2be"}
atom_one {"title_color":"61afef","text_color":"abb2bf","icon_color":"c678dd","bg_color":"282c34","border_color":"4b5263","ring_color":"61afef"}

```

### `node scripts/v2-snapshots.mjs; node scripts/audit-parity-subset.mjs`
```text
PASS stats.svg
PASS contributions.svg
PASS contributions-snake.svg
PASS contributions-helix.svg
PASS trophy/default
PASS trophy/flat
PASS trophy/onedark
PASS trophy/gruvbox
PASS trophy/dracula
PASS trophy/nord
PASS trophy/no-bg
PASS trophy/no-frame
PASS trophy/column-3
PASS trophy/column-3-row-2
PASS trophy/margins
PASS trophy/adaptive-column
PASS trophy/title-stars
PASS trophy/rank-sss
PASS trophy/exclude-title-stars
PASS trophy/exclude-rank-sss
PASS contributions/vertical
PASS contribution-stats/cards
PASS contribution-stats/donut
PASS error
PASS error/no-link
21/21 included golden comparisons matched byte-for-byte
```

## Clean extraction checks
Initial archive CRC None, entries 270, no forbidden paths. Extracted into /tmp/v2-clean; the archive is repacked only to include this evidence.
```text
$ npm ci --offline --fetch-retries=0
npm error code ENOTCACHED
npm error request to https://registry.npmjs.org/yocto-queue/-/yocto-queue-0.1.0.tgz failed: cache mode is 'only-if-cached' but no cached response is available.
npm error A complete log of this run can be found in: /home/oai/.npm/_logs/2026-12-04T09_16_31_910Z-debug-0.log
exit=1
$ npm run lint

> github-profile-cards@1.0.0 lint
> eslint "./src/**/*.js" "./scripts/**/*.js" "./tests/**/*.js" "./api/**/*.js" "./themes/**/*.js" "./express.js"

sh: 1: eslint: not found
exit=127
$ npm test

> github-profile-cards@1.0.0 test
> node --experimental-vm-modules node_modules/jest/bin/jest.js --coverage --runInBand

node:internal/modules/cjs/loader:1404
  throw err;
  ^

Error: Cannot find module '/tmp/v2-clean/github-stats/node_modules/jest/bin/jest.js'
    at Function._resolveFilename (node:internal/modules/cjs/loader:1401:15)
    at defaultResolveImpl (node:internal/modules/cjs/loader:1057:19)
    at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1062:22)
    at Function._load (node:internal/modules/cjs/loader:1211:37)
    at TracingChannel.traceSync (node:diagnostics_channel:322:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:235:24)
    at Function.executeUserEntryPoint [as runMain] (node:internal/modules/run_main:171:5)
    at node:internal/main/run_main_module:36:49 {
  code: 'MODULE_NOT_FOUND',
  requireStack: []
}

Node.js v22.16.0
exit=1
$ npm run verify:parity

> github-profile-cards@1.0.0 verify:parity
> node scripts/verify-parity.js

node:internal/modules/package_json_reader:256
  throw new ERR_MODULE_NOT_FOUND(packageName, fileURLToPath(base), null);
        ^

Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'word-wrap' imported from /tmp/v2-clean/github-stats/src/common/fmt.js
    at Object.getPackageJSONURL (node:internal/modules/package_json_reader:256:9)
    at packageResolve (node:internal/modules/esm/resolve:768:81)
    at moduleResolve (node:internal/modules/esm/resolve:854:18)
    at defaultResolve (node:internal/modules/esm/resolve:984:11)
    at ModuleLoader.defaultResolve (node:internal/modules/esm/loader:780:12)
    at #cachedDefaultResolve (node:internal/modules/esm/loader:704:25)
    at ModuleLoader.resolve (node:internal/modules/esm/loader:687:38)
    at ModuleLoader.getModuleJobForImport (node:internal/modules/esm/loader:305:38)
    at ModuleJob._link (node:internal/modules/esm/module_job:137:49) {
  code: 'ERR_MODULE_NOT_FOUND'
}

Node.js v22.16.0
exit=1
$ FAST=1 TZ=UTC node --test scripts/v2-regression.mjs
TAP version 13
# 2026-01-01T00:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-02-28T12:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-12-31T23:59:59Z: Total Commits (2026) | 2026 Contributions
# 2027-01-01T00:00:00Z: Total Commits (2027) | 2027 Contributions
# 2028-02-29T12:00:00Z: Total Commits (2028) | 2028 Contributions
# Warm stats endpoint: 2026 → 2027
# Subtest: registry preserves upstream object identity for all collisions
ok 1 - registry preserves upstream object identity for all collisions
  ---
  duration_ms: 0.949858
  type: 'test'
  ...
# Subtest: rank formula matches independently transcribed upstream reference
ok 2 - rank formula matches independently transcribed upstream reference
  ---
  duration_ms: 0.49208
  type: 'test'
  ...
# Subtest: icons default on, can be disabled, all five icon paths rendered
ok 3 - icons default on, can be disabled, all five icon paths rendered
  ---
  duration_ms: 2.641792
  type: 'test'
  ...
# Subtest: UTC date 2026-01-01T00:00:00Z
ok 4 - UTC date 2026-01-01T00:00:00Z
  ---
  duration_ms: 1.202508
  type: 'test'
  ...
# Subtest: UTC date 2026-02-28T12:00:00Z
ok 5 - UTC date 2026-02-28T12:00:00Z
  ---
  duration_ms: 0.323978
  type: 'test'
  ...
# Subtest: UTC date 2026-12-31T23:59:59Z
ok 6 - UTC date 2026-12-31T23:59:59Z
  ---
  duration_ms: 0.337127
  type: 'test'
  ...
# Subtest: UTC date 2027-01-01T00:00:00Z
ok 7 - UTC date 2027-01-01T00:00:00Z
  ---
  duration_ms: 0.31962
  type: 'test'
  ...
# Subtest: UTC date 2028-02-29T12:00:00Z
ok 8 - UTC date 2028-02-29T12:00:00Z
  ---
  duration_ms: 0.388414
  type: 'test'
  ...
# Subtest: warm request crossing UTC year sends new GraphQL bounds and header
ok 9 - warm request crossing UTC year sends new GraphQL bounds and header
  ---
  duration_ms: 2.631777
  type: 'test'
  ...
# Subtest: explicit past year bounds and all-time label
ok 10 - explicit past year bounds and all-time label
  ---
  duration_ms: 0.706292
  type: 'test'
  ...
# Subtest: snake covers every cell and closed path moves only adjacent
ok 11 - snake covers every cell and closed path moves only adjacent
  ---
  duration_ms: 3.403808
  type: 'test'
  ...
# Subtest: each active date maps to the snake path with both week starts
ok 12 - each active date maps to the snake path with both week starts
  ---
  duration_ms: 1.161757
  type: 'test'
  ...
# Subtest: each new design animates, static fallback contains no animation elements
ok 13 - each new design animates, static fallback contains no animation elements
  ---
  duration_ms: 69.071408
  type: 'test'
  ...
# Subtest: new query fields reject injection, with safe fallbacks
ok 14 - new query fields reject injection, with safe fallbacks
  ---
  duration_ms: 524.048677
  type: 'test'
  ...
# Subtest: all themes render eight card types with default/borderless/transparent/static variants
ok 15 - all themes render eight card types with default/borderless/transparent/static variants # SKIP
  ---
  duration_ms: 0.112209
  type: 'test'
  ...
# Subtest: all palettes valid, every theme × palette × design renders
ok 16 - all palettes valid, every theme × palette × design renders # SKIP
  ---
  duration_ms: 0.077266
  type: 'test'
  ...
1..16
# tests 16
# suites 0
# pass 14
# fail 0
# cancelled 0
# skipped 2
# todo 0
# duration_ms 707.539943
exit=0
$ node scripts/audit-regression.mjs
PAT_1 Failed
PAT_2 Failed
PAT_1 Failed
PAT_1 Failed
PAT_1 Failed
PAT_1 Failed
TAP version 13
# Subtest: token exhaustion never calls fetcher with undefined credentials
ok 1 - token exhaustion never calls fetcher with undefined credentials
  ---
  duration_ms: 2.551657
  type: 'test'
  ...
# Subtest: rotate after HTTP 401: Unauthorized
ok 2 - rotate after HTTP 401: Unauthorized
  ---
  duration_ms: 0.431399
  type: 'test'
  ...
# Subtest: rotate after HTTP 403: Resource not accessible
ok 3 - rotate after HTTP 403: Resource not accessible
  ---
  duration_ms: 0.367703
  type: 'test'
  ...
# Subtest: rotate after HTTP 429: Too many requests
ok 4 - rotate after HTTP 429: Too many requests
  ---
  duration_ms: 0.299009
  type: 'test'
  ...
# Subtest: rotate after HTTP 403: You have exceeded a secondary rate limit
ok 5 - rotate after HTTP 403: You have exceeded a secondary rate limit
  ---
  duration_ms: 0.285659
  type: 'test'
  ...
# Subtest: invalid gradient angle cannot reach SVG attributes
ok 6 - invalid gradient angle cannot reach SVG attributes
  ---
  duration_ms: 0.429797
  type: 'test'
  ...
# Subtest: unknown theme and repeated color values fall back instead of throwing
ok 7 - unknown theme and repeated color values fall back instead of throwing
  ---
  duration_ms: 0.178818
  type: 'test'
  ...
# Subtest: error secondary text cannot introduce an SVG element
ok 8 - error secondary text cannot introduce an SVG element
  ---
  duration_ms: 0.867474
  type: 'test'
  ...
# Subtest: XML encoder handles literal less-than followed by hash and forbidden controls
ok 9 - XML encoder handles literal less-than followed by hash and forbidden controls
  ---
  duration_ms: 0.293421
  type: 'test'
  ...
# Subtest: retry helper never logs a credential-bearing error object
ok 10 - retry helper never logs a credential-bearing error object
  ---
  duration_ms: 5.749064
  type: 'test'
  ...
# Subtest: contributions TTL accounts for elapsed request time and fractional seconds
ok 11 - contributions TTL accounts for elapsed request time and fractional seconds
  ---
  duration_ms: 26.787475
  type: 'test'
  ...
# Subtest: contribution error responses are not served stale
ok 12 - contribution error responses are not served stale
  ---
  duration_ms: 0.615064
  type: 'test'
  ...
# Subtest: contribution statistics rolling card cannot cache past UTC midnight
ok 13 - contribution statistics rolling card cannot cache past UTC midnight
  ---
  duration_ms: 5.495623
  type: 'test'
  ...
# Subtest: uptime does not report a failed HTTP response as healthy
ok 14 - uptime does not report a failed HTTP response as healthy
  ---
  duration_ms: 0.346461
  type: 'test'
  ...
# Subtest: PAT diagnostics do not expose credential-bearing upstream errors
ok 15 - PAT diagnostics do not expose credential-bearing upstream errors
  ---
  duration_ms: 0.773082
  type: 'test'
  ...
# Subtest: UTC boundaries, leap day, rolling range and current streak
ok 16 - UTC boundaries, leap day, rolling range and current streak
  ---
  duration_ms: 0.440543
  type: 'test'
  ...
# Subtest: no token fails before any network call
ok 17 - no token fails before any network call
  ---
  duration_ms: 0.221142
  type: 'test'
  ...
# Subtest: warm handler resolves year twice across midnight
ok 18 - warm handler resolves year twice across midnight
  ---
  duration_ms: 10.652637
  type: 'test'
  ...
# Subtest: subsecond TTL is no-store
ok 19 - subsecond TTL is no-store
  ---
  duration_ms: 6.955358
  type: 'test'
  ...
# Subtest: explicit year before account creation is rejected by statistics endpoint
ok 20 - explicit year before account creation is rejected by statistics endpoint
  ---
  duration_ms: 0.574093
  type: 'test'
  ...
# Subtest: access denial sends no-store before writing body
ok 21 - access denial sends no-store before writing body
  ---
  duration_ms: 0.748255
  type: 'test'
  ...
# Subtest: non-background gradients are rejected without throwing
ok 22 - non-background gradients are rejected without throwing
  ---
  duration_ms: 0.09316
  type: 'test'
  ...
# Subtest: error SVG redacts configured credentials
ok 23 - error SVG redacts configured credentials
  ---
  duration_ms: 0.228314
  type: 'test'
  ...
# Subtest: no fixed calendar years in contribution runtime modules
ok 24 - no fixed calendar years in contribution runtime modules
  ---
  duration_ms: 0.742276
  type: 'test'
  ...
# Subtest: historical trophy year thresholds use UTC at the year boundary
ok 25 - historical trophy year thresholds use UTC at the year boundary
  ---
  duration_ms: 1.067545
  type: 'test'
  ...
# Subtest: repeated locale parameters do not throw in locale validation
ok 26 - repeated locale parameters do not throw in locale validation
  ---
  duration_ms: 0.264758
  type: 'test'
  ...
1..26
# tests 26
# suites 0
# pass 26
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 75.128868
exit=0
$ node scripts/v2-snapshots.mjs
PASS stats.svg
PASS contributions.svg
PASS contributions-snake.svg
PASS contributions-helix.svg
$ node scripts/audit-parity-subset.mjs
PASS trophy/default
PASS trophy/flat
PASS trophy/onedark
PASS trophy/gruvbox
PASS trophy/dracula
PASS trophy/nord
PASS trophy/no-bg
PASS trophy/no-frame
PASS trophy/column-3
PASS trophy/column-3-row-2
PASS trophy/margins
PASS trophy/adaptive-column
PASS trophy/title-stars
PASS trophy/rank-sss
PASS trophy/exclude-title-stars
PASS trophy/exclude-rank-sss
PASS contributions/vertical
PASS contribution-stats/cards
PASS contribution-stats/donut
PASS error
PASS error/no-link
21/21 included golden comparisons matched byte-for-byte
```
