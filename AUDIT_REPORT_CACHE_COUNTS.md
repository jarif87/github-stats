# Cache and Counting Audit — GitHub Stats Project

**Audit basis:** The newly uploaded `github-stats.zip` source tree.  
**Scope:** GitHub Stats, Contribution Statistics, Contribution Graph, Top Languages, trophy cache, token fallback, README image caching, and related regression coverage.

## Executive summary

The uploaded source had several real cache and count-consistency problems. The source has now been updated so the four profile data cards use a short cache lifetime, Contribution Statistics and the Contribution Graph use the same default calendar-year range, repository stars and language data paginate, and token rotation retries GraphQL permission failures.

The card designs and existing endpoint paths are retained.

## Changes made

### 1. Cache behavior

- GitHub Stats, Contribution Statistics, Contribution Graph, and Top Languages now default to a **60-second Vercel edge cache**.
- These endpoints clamp URL-level `cache_seconds` values to **60–3600 seconds**.
- A URL-level `cache_seconds` value takes precedence over the deployment-wide `CACHE_SECONDS` default.
- If a URL omits `cache_seconds`, `CACHE_SECONDS` is used as the deployment default; setting it to `0` disables caching.
- Date-range cards cap their cache lifetime at the next UTC midnight, preventing a cached current-year response from crossing into a new UTC date/year.
- Vercel receives `Vercel-CDN-Cache-Control: public, s-maxage=60, must-revalidate` by default. Other CDNs receive `CDN-Cache-Control: no-store`; browsers receive `Cache-Control: public, max-age=0, must-revalidate`.
- The previous long `stale-while-revalidate` response window was removed from the shared card cache helper.
- Error responses are marked `no-store` at each cache layer.
- Trophy responses now use a 60-second Vercel edge cache, 60-second local regeneration cache, and 60-second Redis TTL. The Redis key namespace was advanced to `v2` so old trophy cache entries are not reused.

**External limitation:** GitHub's README image proxy (Camo) is outside this project. The response now instructs downstream caches to revalidate, but GitHub may still retain a proxy image by URL. Increment a harmless `v` query parameter in the README image URL if the README continues showing an old image after deployment.

### 2. Contribution count consistency

- The Contribution Graph already defaulted to the current UTC calendar year to date.
- Contribution Statistics previously defaulted to a rolling 365-day range. It now defaults to the same current UTC calendar year to date.
- Both endpoints use the shared contribution-calendar fetcher and read the headline total from GitHub GraphQL's `contributionCalendar.totalContributions`.
- Both endpoints now request the same date boundaries by default. When using the same token visibility and after caches expire, their total-contribution counts should agree.
- An explicit `year=YYYY` selection remains supported by Contribution Statistics.

### 3. GitHub Stats metrics

- The commits row uses `contributionsCollection.totalCommitContributions` for the selected UTC calendar year. The year remains dynamic by default and changes automatically at the UTC year boundary.
- Stars, pull requests, issues, and contributions are different metrics; their numbers are not expected to be equal.
- Repository stars are now paginated automatically while the repository connection remains sorted by descending star count. Pagination stops once a page contains a zero-star repository, because subsequent repositories in that sorted connection cannot add stars.
- A missing or repeated pagination cursor now produces an error instead of risking a repeated request.
- If a later star page fails, the fetcher preserves the first-page payload and reports the pagination error rather than accidentally treating a repository-only page as complete stats.

### 4. Top Languages

- The fetcher now paginates through all owned, non-fork repositories visible to the configured token instead of stopping at the first 100.
- It also paginates each repository's language connection, so repositories with more than one language page are not silently truncated.
- Language byte sizes are summed across repositories.
- Repository counts are now counted once per language per repository. The previous shared counter could accidentally inflate a language's repository count when language edges were interleaved.
- The no-op sort on a repository `size` property that was never selected from GraphQL was removed.
- Invalid or blank weight values now fall back safely instead of producing `NaN` scores.

### 5. Token rotation

- Token rotation now retries GraphQL `FORBIDDEN`, `UNAUTHORIZED`, and insufficient-scope responses, not only HTTP 401/403 and rate-limit responses.
- This allows a later token in the configured pool to succeed when an earlier token lacks a required permission.
- For consistent private-contribution results, all configured tokens should belong to the same GitHub account and have compatible read access. Private repository language/star visibility depends on the token's repository access; private contribution visibility depends on the account's contribution privacy settings and the relevant user-read scope.

### 6. Security cleanup

- The uploaded ZIP contained a `.env` file with credential values. Those values were not copied into this report or the output archive.
- `.env` was removed from the working copy and the deliverable ZIP excludes `.env`, `.git`, `node_modules`, `.vercel`, and editor-local files.
- `.gitignore` now ignores `.env.*` while allowing `.env.example`.
- If the uploaded archive was also posted publicly or committed to a public repository, revoke and regenerate the exposed GitHub tokens.

## Metric interpretation

| Card / row | What it measures | Should it equal total contributions? |
|---|---|---|
| GitHub Stats — Total Commits (year) | GitHub commit contributions for the selected UTC year | No; it is one contribution type |
| GitHub Stats — Stars | Stars across visible owned repositories | No |
| GitHub Stats — Total PRs | Pull requests authored by the user | No |
| GitHub Stats — Total Issues | Issues authored by the user, open plus closed | No |
| Contribution Graph | All GitHub contribution types in the selected range | Yes, with Contribution Statistics for the same range |
| Contribution Statistics — Total Contributions | GitHub contribution-calendar total for the selected range | Yes, with the Contribution Graph for the same range |
| Top Languages | Repository language bytes aggregated across visible owned non-fork repositories | Not a contribution metric |

For the screenshot values discussed during the audit, **433 commits and 997 total contributions are not inherently inconsistent**: commits are a subset of the total contribution types. The important equality check is Contribution Statistics total versus Contribution Graph total when both use the same year and token visibility.

## Verification results

- `npm run lint` — **passed**, no errors or warnings.
- JavaScript syntax check (`node --check` across `api`, `src`, `scripts`, `tests`, and `themes`) — **passed**.
- `npm run verify:parity` — **passed**, all 34 SVG parity comparisons. Two stale contribution-statistics SVG golden files were refreshed to match the current renderer; the renderer's visual code was not changed for that update.
- `FAST=1 npm run test:v2` — **passed**, 14 tests passed and the two intentionally skipped large theme/palette render matrices were skipped.
- Manual runtime checks — **passed** for GraphQL permission-token fallback, multi-page stars, multi-page repository/language aggregation, weighted language counts, cache header precedence, and matching default contribution-year boundaries.

### Tests not fully completed

The full Jest suite could not be run in this environment because the uploaded `node_modules` contained the Windows native `unrs-resolver` binding but not the Linux binding required by this runtime. Reinstalling dependencies timed out. The full V2 theme/palette matrix also exceeded the execution time limit; its fast regression suite passed, and the separate 34-case parity suite passed.

## Deployment checklist

1. Extract the clean ZIP and replace the current source files in the GitHub repository.
2. Keep the user's actual `.env` local and out of Git; configure the required tokens in Vercel Environment Variables.
3. If Vercel has an old `CACHE_SECONDS` value, remove it or set it to `60`. URL-level `cache_seconds=60` now takes precedence for profile embeds.
4. Remove any obsolete `FETCH_MULTI_PAGE_STARS` Vercel variable; the source now paginates stars automatically.
5. Redeploy the Vercel production project.
6. Use a new `v=2` query parameter in each README image URL to force GitHub's image proxy to request a new URL.
7. Compare the direct endpoints and README images after deployment and allow the 60-second edge cache to expire.
