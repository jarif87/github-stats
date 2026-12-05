# Cache fix report — v3 candidate

## Status and scope

Local fixture validation succeeded for the main cache path and rendering parity. This is a candidate, not a verified production deployment. No live credentials were available. The environment could not resolve registry.npmjs.org; npm ci timed out. The supplied node_modules is a Windows installation, with a Windows-only unrs resolver. Jest did not start successfully. No assertion that the full suite passes is made. Not every file was manually reviewed line by line before changes; relevant handlers, fetchers, caching, retry, rendering and regression sources were inspected. Source files were retained in the distribution, excluding dependency binaries, Git metadata, .env, coverage and logs.

## Root cause supported by source and fixtures

The original top-languages fetcher awaits each repository page and each repository language page in a nested sequential loop. A synthetic fixture with two repository pages and three language pages, with a 1,000 ms simulated round trip per request, reproduces a 5-second wait. Rendering took only 2 ms. The uploaded repository already specifies a 60-second Top Languages default and 60–3,600 second bounds, not the reported deployed six-day max-age. Its original downstream header is `public, max-age=0, must-revalidate` and its Vercel-specific cache header uses the resolved TTL. The deployed version and actual GitHub request waterfall were not verified; a 4–6 s delay could also be caused by one expensive GitHub query, token retries, cold startup or networking. The sequential-pagination cause is demonstrated for the synthetic fixture, not proven for the deployed user.

## Step 1 — measured controlled baseline

Command: `node scripts/cache-benchmark.mjs` (run before modifying the fetcher, then repeated). Synthetic pages, no retries triggered, 1,000 ms per simulated outbound call. This is not a recorded live response or a live GitHub benchmark.

| Step | Calls | Baseline summed ms | Share of 5,019 ms | After summed ms |
|---|---:|---:|---:|---:|
| GraphQL repository pages | 2 | 2,004 | 39.9% | 2,006 |
| GraphQL language pages | 3 | 3,005 | 59.9% | 3,005 |
| Token retries | 0 | 0 | 0% | 0 |
| SVG render | 1 | 2 | <0.1% | 2 |
| End-to-end | 5 outbound | 5,019 | 100% | 4,018 |

After work overlaps, summed outbound durations exceed wall time. Peak simultaneous requests increased from 1 to 2; critical sequential depth in this fixture fell from 5 to 4. Four workers bound independent language pagination on each repository page, and aggregation preserves original order. Cursor loops are bounded at 100 continuation cursors; excessive pagination fails rather than publishing truncated totals. The existing Top Languages query already selects the needed fields; no field was removed on that path. Both fixture results contain JavaScript 220 bytes/count 3 and Python 150 bytes/count 3, with equal SVG byte length 4,167. Renderer source files are byte-identical to the original archive. Parity tests establish byte equality for golden SVG cases rather than every possible input.

## All-card fixture audit

`node scripts/cache-card-audit.mjs` in original archive source and modified source. One second of latency per outbound call, using the supplied parity fixtures and constructed upstream responses. These tests run the actual fetchers and renderers, not live CDN, and deliberately use a simple one-page fixture except for the dedicated Top Languages pagination fixture. Before/after timings below measure data retrieval plus rendering, not a timeout placeholder. Actual network, retry and larger-profile costs remain unverified.

| Card | Calls | Before ms | After ms | Baseline over 2.5 s? |
|---|---:|---:|---:|---|
| Top Languages (pagination) | 5 | 5019 | 4018 | Yes |
| stats | 1 | 1008 | 1016 | No |
| stats all commits | 2 | 2006 | 1002 | No |
| pin | 1 | 1003 | 1004 | No |
| gist | 1 | 1005 | 1003 | No |
| wakatime | 1 | 1003 | 1003 | No |
| trophy | 1 | 1005 | 1006 | No |
| contributions | 1 | 1051 | 1059 | No |
| contribution-stats | 1 | 1009 | 1030 | No |

Stats all-commits REST call and GraphQL now run concurrently. Other cards retain data semantics; one-page fixtures show no meaningful speed difference. All other cards have bounded per-request HTTP timeout but do not have the full data-cache/placeholder wrapper. Actual cold paths with retries are not guaranteed under three seconds.

## Implementation decisions

- Added `src/common/dataCache.js`, `upstream.js`, and `queryGuard.js`. Added theme-independent computed-data caching for Top Languages, Stats, Contributions and Contribution Statistics; bounded per-instance LRU, schema version, timestamps, data validation, optional Upstash REST and legacy Redis. Existing Redis support remains in place for trophies. Redis writes retain new data entries seven days; fresh TTL uses the existing per-card setting. Per-key in-flight map plus Redis owner-checked lock. Missing/failed remote service falls back to local memory; cross-instance sharing then cannot be guaranteed. The cache never deliberately stores thrown errors. Structural validation is not proof of complete live upstream data; the upstream GraphQL pagination completeness edge cases still need review.
- Cached-path upstream timeout 6.5 s per call, overall abort at 7.5 s; HTTP keep-alive; bounded retry initiation window for shared retryer. Token pool state memoized by env signature. Existing Trophy retry class not fully redesigned.
- 3,000 ms response budget with 250 ms reserve, 10-second themed placeholder if no data is available. Background lifetime uses `globalThis[Symbol.for("@vercel/request-context")]?.get()?.waitUntil`, the Vercel request-context mechanism rather than adding an un-installable dependency. It is not the public package API; actual context availability and background persistence on this deployment are NOT VERIFIED. Without that context the local process continues work on a best-effort basis.
- Success cache headers do not depend on NODE_ENV and retain the uploaded code's downstream max-age=0 and resolved edge freshness. Stale directives up to one day; date-range cards cap stale lifetime at UTC midnight. This is an explicit exception to the requested minimum one-day stale window to preserve original date correctness. `CACHE_SECONDS=0` bypasses data caching and advertises zero freshness rather than success `no-store`. Error responses retain no-store/max-age=0. Vercel's documentation states it does not support stale-if-error for its server-side CDN; the application independently serves stale stored data on refresh failures. Source: https://vercel.com/docs/caching/cdn-cache. `waitUntil` reference: https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package and https://github.com/vercel/otel/blob/main/packages/otel/src/vercel-request-context/api.ts.
- `iad1` chosen as a reasonable US East starting region, no measured region comparison. `maxDuration` remains 10 s. Local simulation does not include Vercel cold startup, Camo overhead or CDN eviction. No guarantee for first-ever real SVG within 3 s; placeholder is designed for this case.
- Protected `/api/warm` accepts `WARM_SECRET` or Vercel's `CRON_SECRET` as a bearer credential, compared via SHA-256 digests and timingSafeEqual. Daily cron at 03:00 UTC, optional six-hour Actions schedule. Warming bounded to first eight distinct valid usernames; useful across functions only with persistent storage. No hardcoded user in runtime code. README and .env.example updated. Existing test expectations for cache headers and fixture isolation updated. The two legacy audit checks that asserted downstream max-age=1 were corrected to check shared s-maxage=1; original source also used downstream max-age=0.
- Basic query shape, username and size validation added; existing renderer-specific validation remains. Comprehensive all-parameter security audit, all malformed data cases, live Redis/distributed locks, warm authentication integration, Vercel context and true HEAD behavior across all endpoints remain NOT VERIFIED. No renderer JavaScript was introduced and existing inline comments were not stripped (new code contains no inline comments). No additional package dependencies were added.

## Verification status

| Check | Status |
|---|---|
| Baseline 34 golden comparisons | PASS |
| Modified 34 golden comparisons | PASS |
| Additional v2 snapshots (4, before and after) | PASS |
| Direct ESLint with supplied JS dependencies | PASS, 0 errors and 1 JSDoc warning |
| New cache tests | PASS, 6/6 |
| Legacy audit regression after header expectation updates | PASS, 26/26 |
| v2 regression fast subset | PASS, 14 passed, 2 large matrices skipped |
| Full v2 matrix | NOT VERIFIED: execution timed out after reporting 3,636 rendered SVGs and no contrast failures |
| Baseline npm test | BLOCKED: native resolver from uploaded Windows node_modules |
| Clean npm ci | NOT VERIFIED: command timed out (exit 124); DNS failure observed separately |
| Clean lint/test/cache run | NOT VERIFIED: command group timed out before completion; clean parity completed |
| Clean extracted ZIP parity | PASS using existing bundled dependency directory linked temporarily, not a fresh install |
| Live deployed site, Vercel region effect, Camo, Redis | NOT VERIFIED |

## Exact commands and captured outputs

The following are actual command outputs. The long v2 and clean command groups hit tool timeouts. Empty output means no output was captured, not success.

### `node scripts/cache-benchmark.mjs (original)`

```text
{
  "fixture": "synthetic pagination, 1000ms per outbound call",
  "elapsed": 5019,
  "maxActive": 1,
  "timings": [
    {
      "step": "repository page",
      "ms": 1002
    },
    {
      "step": "language page",
      "ms": 1003
    },
    {
      "step": "language page",
      "ms": 1001
    },
    {
      "step": "repository page",
      "ms": 1002
    },
    {
      "step": "language page",
      "ms": 1001
    },
    {
      "step": "SVG render",
      "ms": 2
    }
  ],
  "data": {
    "JavaScript": {
      "name": "JavaScript",
      "color": "#abcdef",
      "size": 220,
      "count": 3
    },
    "Python": {
      "name": "Python",
      "color": "#abcdef",
      "size": 150,
      "count": 3
    }
  },
  "svgBytes": 4167
}
```

### `node scripts/cache-benchmark.mjs (modified)`

```text
{
  "fixture": "synthetic pagination, 1000ms per outbound call",
  "elapsed": 4018,
  "maxActive": 2,
  "timings": [
    {
      "step": "repository page",
      "ms": 1003
    },
    {
      "step": "language page",
      "ms": 1002
    },
    {
      "step": "language page",
      "ms": 1002
    },
    {
      "step": "repository page",
      "ms": 1003
    },
    {
      "step": "language page",
      "ms": 1001
    },
    {
      "step": "SVG render",
      "ms": 2
    }
  ],
  "data": {
    "JavaScript": {
      "name": "JavaScript",
      "color": "#abcdef",
      "size": 220,
      "count": 3
    },
    "Python": {
      "name": "Python",
      "color": "#abcdef",
      "size": 150,
      "count": 3
    }
  },
  "svgBytes": 4167
}
```

### `node scripts/cache-card-audit.mjs (original)`

```text
[dotenv@17.2.3] injecting env (0) from .env -- tip: 👥 sync secrets across teammates & machines: https://dotenvx.com/ops
{"card":"stats","calls":1,"steps":[{"kind":"GraphQL","ms":1001}],"maxActive":1,"renderMs":3,"totalMs":1008,"svgBytes":7749}
{"card":"stats all commits","calls":2,"steps":[{"kind":"GraphQL","ms":1001},{"kind":"REST","ms":1001}],"maxActive":1,"renderMs":1,"totalMs":2006,"svgBytes":7749}
{"card":"pin","calls":1,"steps":[{"kind":"GraphQL","ms":1001}],"maxActive":1,"renderMs":1,"totalMs":1003,"svgBytes":4659}
{"card":"gist","calls":1,"steps":[{"kind":"GraphQL","ms":1004}],"maxActive":1,"renderMs":1,"totalMs":1005,"svgBytes":4656}
{"card":"wakatime","calls":1,"steps":[{"kind":"REST","ms":1002}],"maxActive":1,"renderMs":1,"totalMs":1003,"svgBytes":4069}
{"card":"trophy","calls":1,"steps":[{"kind":"GraphQL","ms":1001}],"maxActive":1,"renderMs":2,"totalMs":1005,"svgBytes":87688}
{"card":"contributions","calls":1,"steps":[{"kind":"GraphQL","ms":1001}],"maxActive":1,"renderMs":27,"totalMs":1051,"svgBytes":80100}
{"card":"contribution-stats","calls":1,"steps":[{"kind":"GraphQL","ms":1001}],"maxActive":1,"renderMs":2,"totalMs":1009,"svgBytes":4726}
```

### `node scripts/cache-card-audit.mjs (modified)`

```text
[dotenv@17.2.3] injecting env (0) from .env -- tip: 🔐 prevent committing .env to code: https://dotenvx.com/precommit
{"card":"stats","calls":1,"steps":[{"kind":"GraphQL","ms":1001}],"maxActive":1,"renderMs":3,"totalMs":1016,"svgBytes":7749}
{"card":"stats all commits","calls":2,"steps":[{"kind":"REST","ms":1000},{"kind":"GraphQL","ms":1000}],"maxActive":2,"renderMs":1,"totalMs":1002,"svgBytes":7749}
{"card":"pin","calls":1,"steps":[{"kind":"GraphQL","ms":1001}],"maxActive":1,"renderMs":2,"totalMs":1004,"svgBytes":4659}
{"card":"gist","calls":1,"steps":[{"kind":"GraphQL","ms":1002}],"maxActive":1,"renderMs":1,"totalMs":1003,"svgBytes":4656}
{"card":"wakatime","calls":1,"steps":[{"kind":"REST","ms":1002}],"maxActive":1,"renderMs":1,"totalMs":1003,"svgBytes":4069}
{"card":"trophy","calls":1,"steps":[{"kind":"GraphQL","ms":1001}],"maxActive":1,"renderMs":3,"totalMs":1006,"svgBytes":87688}
{"card":"contributions","calls":1,"steps":[{"kind":"GraphQL","ms":1001}],"maxActive":1,"renderMs":34,"totalMs":1059,"svgBytes":80100}
{"card":"contribution-stats","calls":1,"steps":[{"kind":"GraphQL","ms":1016}],"maxActive":1,"renderMs":4,"totalMs":1030,"svgBytes":4726}
```

### `npm run lint (original)`

```text
> github-profile-cards@1.0.0 lint
> eslint "./src/**/*.js" "./scripts/**/*.js" "./tests/**/*.js" "./api/**/*.js" "./themes/**/*.js" "./express.js"

sh: 1: eslint: Permission denied
```

### `node node_modules/eslint/bin/eslint.js ./src/**/*.js ./scripts/**/*.js ./tests/**/*.js ./api/**/*.js ./themes/**/*.js ./express.js (modified; each glob quoted in actual invocation)`

```text
/mnt/data/work/api/warm.js
  13:16  warning  Missing JSDoc comment  jsdoc/require-jsdoc

✖ 1 problem (0 errors, 1 warning)
  0 errors and 1 warning potentially fixable with the `--fix` option.
```

### `npm test (original)`

```text
> github-profile-cards@1.0.0 test
> node --experimental-vm-modules node_modules/jest/bin/jest.js --coverage --runInBand

sh: 1: napi-postinstall: Permission denied
sh: 1: napi-postinstall: Permission denied
sh: 1: napi-postinstall: Permission denied
● Validation Error:

  Module <rootDir>/tests/setup.js in the setupFiles option was not found.
         <rootDir> is: /mnt/data/work

  Configuration Documentation:
  https://jestjs.io/docs/configuration
```

### `npm run verify:parity (original)`

```text
> github-profile-cards@1.0.0 verify:parity
> node scripts/verify-parity.js

PASS trophy/default\nPASS trophy/flat\nPASS trophy/onedark\nPASS trophy/gruvbox\nPASS trophy/dracula\nPASS trophy/nord\nPASS trophy/no-bg\nPASS trophy/no-frame\nPASS trophy/column-3\nPASS trophy/column-3-row-2\nPASS trophy/margins\nPASS trophy/adaptive-column\nPASS trophy/title-stars\nPASS trophy/rank-sss\nPASS trophy/exclude-title-stars\nPASS trophy/exclude-rank-sss\nPASS stats\nPASS top-langs/normal\nPASS top-langs/bars\nPASS top-langs/pie\nPASS top-langs/ranked\nPASS top-langs/horizontal\nPASS top-langs/column\nPASS top-langs/compact\nPASS top-langs/donut\nPASS top-langs/donut-vertical\nPASS contributions/vertical\nPASS contribution-stats/cards\nPASS contribution-stats/donut\nPASS pin\nPASS gist\nPASS wakatime\nPASS error\nPASS error/no-link\nAll 34 SVG parity comparisons passed.\n
```

### `npm run verify:parity (modified)`

```text
> github-profile-cards@1.0.0 verify:parity
> node scripts/verify-parity.js

PASS trophy/default\nPASS trophy/flat\nPASS trophy/onedark\nPASS trophy/gruvbox\nPASS trophy/dracula\nPASS trophy/nord\nPASS trophy/no-bg\nPASS trophy/no-frame\nPASS trophy/column-3\nPASS trophy/column-3-row-2\nPASS trophy/margins\nPASS trophy/adaptive-column\nPASS trophy/title-stars\nPASS trophy/rank-sss\nPASS trophy/exclude-title-stars\nPASS trophy/exclude-rank-sss\nPASS stats\nPASS top-langs/normal\nPASS top-langs/bars\nPASS top-langs/pie\nPASS top-langs/ranked\nPASS top-langs/horizontal\nPASS top-langs/column\nPASS top-langs/compact\nPASS top-langs/donut\nPASS top-langs/donut-vertical\nPASS contributions/vertical\nPASS contribution-stats/cards\nPASS contribution-stats/donut\nPASS pin\nPASS gist\nPASS wakatime\nPASS error\nPASS error/no-link\nAll 34 SVG parity comparisons passed.\n
```

### `node --test scripts/cache-v3.test.mjs`

```text
TAP version 13
# [dotenv@17.2.3] injecting env (0) from .env -- tip: ⚙️  suppress all logs with { quiet: true }
# Card background refresh failed
# Subtest: fresh, stale, failed refresh and HEAD without upstream (fake clock)
ok 1 - fresh, stale, failed refresh and HEAD without upstream (fake clock)
  ---
  duration_ms: 33.018552
  type: 'test'
  ...
# GitHub GraphQL request failed while fetching top languages
# Card background refresh failed
# Subtest: cold fast upstream and 10 concurrent identical requests deduplicate
ok 2 - cold fast upstream and 10 concurrent identical requests deduplicate
  ---
  duration_ms: 34.345807
  type: 'test'
  ...
# Subtest: no cache, upstream error uses short-cache SVG; error is not stored
ok 3 - no cache, upstream error uses short-cache SVG; error is not stored
  ---
  duration_ms: 20.881631
  type: 'test'
  ...
# cold 6-second upstream: 2793 ms, public, max-age=10, s-maxage=10
# new theme with stored data: 8 ms, public, max-age=0, s-maxage=60, stale-while-revalidate=86400, stale-if-error=86400
# Subtest: actual HTTP 3s client: cold slow 6s returns placeholder, background populates real theme variants
ok 4 - actual HTTP 3s client: cold slow 6s returns placeholder, background populates real theme variants
  ---
  duration_ms: 6227.893107
  type: 'test'
  ...
# Subtest: header zero TTL / NODE_ENV independence and short errors
ok 5 - header zero TTL / NODE_ENV independence and short errors
  ---
  duration_ms: 0.931563
  type: 'test'
  ...
# Subtest: stats and contribution handler cache, theme key exclusion
ok 6 - stats and contribution handler cache, theme key exclusion
  ---
  duration_ms: 212.414351
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 7426.796936
```

### `node --test scripts/audit-regression.mjs`

```text
TAP version 13
# PAT_1 failed; trying the next configured token
# PAT_2 failed; no more configured tokens remain
# PAT_1 failed; trying the next configured token
# PAT_1 failed; trying the next configured token
# PAT_1 failed; trying the next configured token
# PAT_1 failed; trying the next configured token
# Subtest: token exhaustion never calls fetcher with undefined credentials
ok 1 - token exhaustion never calls fetcher with undefined credentials
  ---
  duration_ms: 4.311139
  type: 'test'
  ...
# Subtest: rotate after HTTP 401: Unauthorized
ok 2 - rotate after HTTP 401: Unauthorized
  ---
  duration_ms: 0.714086
  type: 'test'
  ...
# Subtest: rotate after HTTP 403: Resource not accessible
ok 3 - rotate after HTTP 403: Resource not accessible
  ---
  duration_ms: 0.79027
  type: 'test'
  ...
# Subtest: rotate after HTTP 429: Too many requests
ok 4 - rotate after HTTP 429: Too many requests
  ---
  duration_ms: 0.697595
  type: 'test'
  ...
# Subtest: rotate after HTTP 403: You have exceeded a secondary rate limit
ok 5 - rotate after HTTP 403: You have exceeded a secondary rate limit
  ---
  duration_ms: 0.982423
  type: 'test'
  ...
# Subtest: invalid gradient angle cannot reach SVG attributes
ok 6 - invalid gradient angle cannot reach SVG attributes
  ---
  duration_ms: 0.702135
  type: 'test'
  ...
# Subtest: unknown theme and repeated color values fall back instead of throwing
ok 7 - unknown theme and repeated color values fall back instead of throwing
  ---
  duration_ms: 0.233907
  type: 'test'
  ...
# Subtest: error secondary text cannot introduce an SVG element
ok 8 - error secondary text cannot introduce an SVG element
  ---
  duration_ms: 1.070699
  type: 'test'
  ...
# Subtest: XML encoder handles literal less-than followed by hash and forbidden controls
ok 9 - XML encoder handles literal less-than followed by hash and forbidden controls
  ---
  duration_ms: 0.271145
  type: 'test'
  ...
# Card background refresh failed
# Subtest: retry helper never logs a credential-bearing error object
ok 10 - retry helper never logs a credential-bearing error object
  ---
  duration_ms: 21.697938
  type: 'test'
  ...
# Subtest: contributions TTL accounts for elapsed request time and fractional seconds
ok 11 - contributions TTL accounts for elapsed request time and fractional seconds
  ---
  duration_ms: 37.896352
  type: 'test'
  ...
# Subtest: contribution error responses are not served stale
ok 12 - contribution error responses are not served stale
  ---
  duration_ms: 1.162185
  type: 'test'
  ...
# Subtest: contribution statistics rolling card cannot cache past UTC midnight
ok 13 - contribution statistics rolling card cannot cache past UTC midnight
  ---
  duration_ms: 8.630672
  type: 'test'
  ...
# Subtest: uptime does not report a failed HTTP response as healthy
ok 14 - uptime does not report a failed HTTP response as healthy
  ---
  duration_ms: 0.553447
  type: 'test'
  ...
# Subtest: PAT diagnostics do not expose credential-bearing upstream errors
ok 15 - PAT diagnostics do not expose credential-bearing upstream errors
  ---
  duration_ms: 1.056536
  type: 'test'
  ...
# Subtest: UTC boundaries, leap day, rolling range and current streak
ok 16 - UTC boundaries, leap day, rolling range and current streak
  ---
  duration_ms: 0.622642
  type: 'test'
  ...
# Subtest: no token fails before any network call
ok 17 - no token fails before any network call
  ---
  duration_ms: 0.370022
  type: 'test'
  ...
# Subtest: warm handler resolves year twice across midnight
ok 18 - warm handler resolves year twice across midnight
  ---
  duration_ms: 15.261826
  type: 'test'
  ...
# Subtest: subsecond TTL requires revalidation
ok 19 - subsecond TTL requires revalidation
  ---
  duration_ms: 8.064033
  type: 'test'
  ...
# Subtest: explicit year before account creation is rejected by statistics endpoint
ok 20 - explicit year before account creation is rejected by statistics endpoint
  ---
  duration_ms: 1.444021
  type: 'test'
  ...
# Subtest: access denial sends no-store before writing body
ok 21 - access denial sends no-store before writing body
  ---
  duration_ms: 0.976423
  type: 'test'
  ...
# Subtest: non-background gradients are rejected without throwing
ok 22 - non-background gradients are rejected without throwing
  ---
  duration_ms: 0.171028
  type: 'test'
  ...
# Subtest: error SVG redacts configured credentials
ok 23 - error SVG redacts configured credentials
  ---
  duration_ms: 0.30802
  type: 'test'
  ...
# Subtest: no fixed calendar years in contribution runtime modules
ok 24 - no fixed calendar years in contribution runtime modules
  ---
  duration_ms: 0.739917
  type: 'test'
  ...
# Subtest: historical trophy year thresholds use UTC at the year boundary
ok 25 - historical trophy year thresholds use UTC at the year boundary
  ---
  duration_ms: 2.365205
  type: 'test'
  ...
# Subtest: repeated locale parameters do not throw in locale validation
ok 26 - repeated locale parameters do not throw in locale validation
  ---
  duration_ms: 0.316246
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
# duration_ms 680.518859
```

### `FAST=1 npm run test:v2`

```text
> github-profile-cards@1.0.0 test:v2
> node --test scripts/v2-regression.mjs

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
  duration_ms: 1.286221
  type: 'test'
  ...
# Subtest: rank formula matches independently transcribed upstream reference
ok 2 - rank formula matches independently transcribed upstream reference
  ---
  duration_ms: 0.858384
  type: 'test'
  ...
# Subtest: icons default on, can be disabled, all five icon paths rendered
ok 3 - icons default on, can be disabled, all five icon paths rendered
  ---
  duration_ms: 3.390808
  type: 'test'
  ...
# Subtest: UTC date 2026-01-01T00:00:00Z
ok 4 - UTC date 2026-01-01T00:00:00Z
  ---
  duration_ms: 1.562261
  type: 'test'
  ...
# Subtest: UTC date 2026-02-28T12:00:00Z
ok 5 - UTC date 2026-02-28T12:00:00Z
  ---
  duration_ms: 1.577376
  type: 'test'
  ...
# Subtest: UTC date 2026-12-31T23:59:59Z
ok 6 - UTC date 2026-12-31T23:59:59Z
  ---
  duration_ms: 0.950411
  type: 'test'
  ...
# Subtest: UTC date 2027-01-01T00:00:00Z
ok 7 - UTC date 2027-01-01T00:00:00Z
  ---
  duration_ms: 0.753934
  type: 'test'
  ...
# Subtest: UTC date 2028-02-29T12:00:00Z
ok 8 - UTC date 2028-02-29T12:00:00Z
  ---
  duration_ms: 0.559365
  type: 'test'
  ...
# Subtest: warm request crossing UTC year sends new GraphQL bounds and header
ok 9 - warm request crossing UTC year sends new GraphQL bounds and header
  ---
  duration_ms: 6.281668
  type: 'test'
  ...
# Subtest: explicit past year bounds and all-time label
ok 10 - explicit past year bounds and all-time label
  ---
  duration_ms: 0.894544
  type: 'test'
  ...
# Subtest: snake covers every cell and closed path moves only adjacent
ok 11 - snake covers every cell and closed path moves only adjacent
  ---
  duration_ms: 4.612228
  type: 'test'
  ...
# Subtest: each active date maps to the snake path with both week starts
ok 12 - each active date maps to the snake path with both week starts
  ---
  duration_ms: 1.864424
  type: 'test'
  ...
# Subtest: each new design animates, static fallback contains no animation elements
ok 13 - each new design animates, static fallback contains no animation elements
  ---
  duration_ms: 72.555997
  type: 'test'
  ...
# Subtest: new query fields reject injection, with safe fallbacks
ok 14 - new query fields reject injection, with safe fallbacks
  ---
  duration_ms: 580.307315
  type: 'test'
  ...
# Subtest: all themes render eight card types with default/borderless/transparent/static variants
ok 15 - all themes render eight card types with default/borderless/transparent/static variants # SKIP
  ---
  duration_ms: 0.055583
  type: 'test'
  ...
# Subtest: all palettes valid, every theme × palette × design renders
ok 16 - all palettes valid, every theme × palette × design renders # SKIP
  ---
  duration_ms: 0.049134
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
# duration_ms 1132.883354
```

### `npm run test:v2 (timed out)`

```text
> github-profile-cards@1.0.0 test:v2
> node --test scripts/v2-regression.mjs

TAP version 13
# 2026-01-01T00:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-02-28T12:00:00Z: Total Commits (2026) | 2026 Contributions
# 2026-12-31T23:59:59Z: Total Commits (2026) | 2026 Contributions
# 2027-01-01T00:00:00Z: Total Commits (2027) | 2027 Contributions
# 2028-02-29T12:00:00Z: Total Commits (2028) | 2028 Contributions
# Warm stats endpoint: 2026 → 2027
# rendered 3636 SVGs; contribution text contrast failures: none
```

### `node scripts/v2-snapshots.mjs (original)`

```text
PASS stats.svg
PASS contributions.svg
PASS contributions-snake.svg
PASS contributions-helix.svg
```

### `node scripts/v2-snapshots.mjs (modified)`

```text
PASS stats.svg
PASS contributions.svg
PASS contributions-snake.svg
PASS contributions-helix.svg
```

### `timeout 15s npm ci --fetch-retries=0 --fetch-timeout=3000 --no-audit --no-fund (clean extracted source; exit 124)`

```text
[no output captured]
```

### `npm run lint (clean source with linked uploaded deps; interrupted)`

```text
> github-profile-cards@1.0.0 lint
> eslint "./src/**/*.js" "./scripts/**/*.js" "./tests/**/*.js" "./api/**/*.js" "./themes/**/*.js" "./express.js"
```

### `npm test (clean source with linked uploaded deps; interrupted)`

```text
> github-profile-cards@1.0.0 test
> node --experimental-vm-modules node_modules/jest/bin/jest.js --coverage --runInBand
```

### `npm run verify:parity (clean source with linked uploaded deps; exit 0)`

```text
> github-profile-cards@1.0.0 verify:parity
> node scripts/verify-parity.js

PASS trophy/default\nPASS trophy/flat\nPASS trophy/onedark\nPASS trophy/gruvbox\nPASS trophy/dracula\nPASS trophy/nord\nPASS trophy/no-bg\nPASS trophy/no-frame\nPASS trophy/column-3\nPASS trophy/column-3-row-2\nPASS trophy/margins\nPASS trophy/adaptive-column\nPASS trophy/title-stars\nPASS trophy/rank-sss\nPASS trophy/exclude-title-stars\nPASS trophy/exclude-rank-sss\nPASS stats\nPASS top-langs/normal\nPASS top-langs/bars\nPASS top-langs/pie\nPASS top-langs/ranked\nPASS top-langs/horizontal\nPASS top-langs/column\nPASS top-langs/compact\nPASS top-langs/donut\nPASS top-langs/donut-vertical\nPASS contributions/vertical\nPASS contribution-stats/cards\nPASS contribution-stats/donut\nPASS pin\nPASS gist\nPASS wakatime\nPASS error\nPASS error/no-link\nAll 34 SVG parity comparisons passed.\n
```

### `npm run test:cache (clean source with linked uploaded deps; interrupted)`

```text
> github-profile-cards@1.0.0 test:cache
> node --test scripts/cache-v3.test.mjs

TAP version 13
# [dotenv@17.2.3] injecting env (0) from .env -- tip: 🔄 add secrets lifecycle management: https://dotenvx.com/ops
# Card background refresh failed
# Subtest: fresh, stale, failed refresh and HEAD without upstream (fake clock)
ok 1 - fresh, stale, failed refresh and HEAD without upstream (fake clock)
  ---
  duration_ms: 34.07476
  type: 'test'
  ...
# GitHub GraphQL request failed while fetching top languages
# Card background refresh failed
# Subtest: cold fast upstream and 10 concurrent identical requests deduplicate
ok 2 - cold fast upstream and 10 concurrent identical requests deduplicate
  ---
  duration_ms: 31.240127
  type: 'test'
  ...
# Subtest: no cache, upstream error uses short-cache SVG; error is not stored
ok 3 - no cache, upstream error uses short-cache SVG; error is not stored
  ---
  duration_ms: 9.100707
  type: 'test'
  ...
```

## Deployment acceptance / unresolved

Use Node 22 and a network-enabled environment to run `npm ci`, `npm run lint`, `npm test`, `npm run verify:parity`, `npm run test:cache`, `npm run test:v2`, and `npm run benchmark:cache`. Do not call the project production-verified until the complete Jest and full v2 matrix pass. Test actual GitHub tokens with small and very large profiles, token failures and rate limits; verify output data against baseline; deploy to a preview and compare latency from US East and alternatives; verify Vercel background lifecycle, Redis outage and concurrent requests across different instances, lock expiry and remote cache TTL, protected warm requests, cron, GitHub Actions and real Camo requests. If large profiles regularly exceed the 7.5-second refresh limit, a durable resumable pagination design or external worker is needed. First-ever profiles without any cache may display the documented short-lived placeholder. Actual proxy caching may retain it longer than origin headers; no guarantee can be made for a third-party image proxy.

PowerShell (use your own username):

```powershell
$base = 'https://github-stats-dun-chi.vercel.app'
$u = 'YOUR_USERNAME'
$nonce = [guid]::NewGuid().ToString('N')
curl.exe -s -o NUL -w "time=%{time_total}s status=%{http_code}`n" --max-time 4 "$base/api/top-langs?username=$u&theme=tokyonight&layout=normal&nocache=$nonce"
curl.exe -I "$base/api/top-langs?username=$u&theme=tokyonight&layout=normal"
```

Expected: valid SVG, HTTP 200, cold URL ideally <3 seconds, successful origin Cache-Control with s-maxage and no no-store/no-cache; placeholder max-age=10/s-maxage=10. A new theme URL with cached data should be fast. Vercel may consume its CDN-specific headers. The random parameter is for testing only.

Keep PAT_1, PAT_2, PAT_3 etc., or GITHUB_TOKEN1/GITHUB_TOKEN2, and existing optional GITHUB_API, CACHE_SECONDS, WHITELIST, GIST_WHITELIST, EXCLUDE_REPO, ENABLE_REDIS, REDIS_HOST, REDIS_PORT, REDIS_USERNAME, REDIS_PASSWORD. Add optional UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, CARD_TIME_BUDGET_MS=3000, WARM_SECRET, CRON_SECRET, WARM_USERS. See README for setup. No credentials in ZIP.
