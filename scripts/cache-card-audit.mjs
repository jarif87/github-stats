import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { performance } from "node:perf_hooks";
import { readFileSync } from "node:fs";
import {
  stats,
  data_repo,
  gist,
  wakaTimeData,
} from "../tests/fixtures/parity-data.js";
import { fetchStats } from "../src/fetchers/stats.js";
import { fetchRepo } from "../src/fetchers/repo.js";
import { fetchGist } from "../src/fetchers/gist.js";
import { fetchWakatimeStats } from "../src/fetchers/wakatime.js";
import { fetchContributions } from "../src/fetchers/contributions.js";
import { renderStatsCard } from "../src/cards/stats.js";
import { renderRepoCard } from "../src/cards/repo.js";
import { renderGistCard } from "../src/cards/gist.js";
import { renderWakatimeCard } from "../src/cards/wakatime.js";
import { renderContributionsCard } from "../src/cards/contributions.js";
import { renderContributionStatsCard } from "../src/cards/contribution-stats.js";
import { Card } from "../src/card.js";
import { COLORS } from "../src/theme.js";
process.env.PAT_1 = "fixture-only";
const { GithubApiService } =
  await import("../src/Services/GithubApiService.js");
const user = "fixture-user";
const read = (name) =>
  JSON.parse(
    readFileSync(new URL(`../tests/fixtures/${name}.json`, import.meta.url)),
  );
const contribution = read("contributions-user");
contribution.data.user.createdAt = "2010-01-01T00:00:00Z";
const trophy = { data: { user: read("trophy-user-info") } };
const statResponse = {
  data: {
    user: {
      name: stats.name,
      commits: { totalCommitContributions: stats.totalCommits },
      reviews: { totalPullRequestReviewContributions: stats.totalReviews },
      repositoriesContributedTo: { totalCount: stats.contributedTo },
      pullRequests: { totalCount: stats.totalPRs },
      openIssues: { totalCount: stats.totalIssues },
      closedIssues: { totalCount: 0 },
      followers: { totalCount: 5 },
      repositories: {
        nodes: [{ name: "repo", stargazerCount: stats.totalStars }],
        totalCount: 1,
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    },
  },
};
const repoResponse = {
  data: {
    user: {
      repository: {
        ...data_repo.repository,
        stargazerCount: data_repo.repository.starCount,
      },
    },
    organization: null,
  },
};
const gistResponse = {
  data: {
    viewer: {
      gist: {
        description: gist.description,
        owner: { login: "fixture-user" },
        stargazerCount: gist.starsCount,
        forks: { totalCount: gist.forksCount },
        files: [
          { name: gist.name, size: 100, language: { name: gist.language } },
        ],
      },
    },
  },
};
const cases = [
  ["stats", statResponse, () => fetchStats(user), renderStatsCard],
  [
    "stats all commits",
    statResponse,
    () => fetchStats(user, true),
    renderStatsCard,
  ],
  ["pin", repoResponse, () => fetchRepo(user, "repo"), renderRepoCard],
  ["gist", gistResponse, () => fetchGist("fixture-id"), renderGistCard],
  [
    "wakatime",
    wakaTimeData,
    () => fetchWakatimeStats({ username: user }),
    renderWakatimeCard,
  ],
  [
    "trophy",
    trophy,
    () => new GithubApiService().requestUserInfo(user),
    (data) =>
      new Card([], [], 8, 3, 110, 0, 0, false, false).render(
        data,
        COLORS.default,
      ),
  ],
  [
    "contributions",
    contribution,
    () =>
      fetchContributions(user, {
        year: "2024",
        now: new Date("2026-06-15T12:00:00Z"),
        validateAccountCreationYear: true,
      }),
    renderContributionsCard,
  ],
  [
    "contribution-stats",
    contribution,
    () =>
      fetchContributions(user, {
        year: "2024",
        now: new Date("2026-06-15T12:00:00Z"),
        validateAccountCreationYear: true,
      }),
    renderContributionStatsCard,
  ],
];
for (const [card, fixture, load, render] of cases) {
  const mock = new MockAdapter(axios);
  const steps = [];
  let active = 0,
    maxActive = 0;
  mock.onAny().reply(async (config) => {
    const start = performance.now();
    active++;
    maxActive = Math.max(active, maxActive);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    active--;
    const kind = config.method === "get" ? "REST" : "GraphQL";
    steps.push({ kind, ms: Math.round(performance.now() - start) });
    return [
      200,
      config.url.includes("/search/commits") ? { total_count: 200 } : fixture,
    ];
  });
  try {
    const start = performance.now();
    const data = await load();
    const renderStart = performance.now();
    const svg = render(data);
    const renderMs = Math.round(performance.now() - renderStart);
    if (!svg.includes("<svg")) throw new Error("no SVG");
    console.log(
      JSON.stringify({
        card,
        calls: steps.length,
        steps,
        maxActive,
        renderMs,
        totalMs: Math.round(performance.now() - start),
        svgBytes: Buffer.byteLength(svg),
      }),
    );
  } catch (error) {
    console.log(JSON.stringify({ card, error: error.message }));
  } finally {
    mock.restore();
  }
}
