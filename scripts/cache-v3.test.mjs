import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { performance } from "node:perf_hooks";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import topLangs from "../api/top-langs.js";
import statsApi from "../api/index.js";
import contributionsApi from "../api/contributions.js";
import { readFileSync } from "node:fs";
import {
  cachedData,
  resetDataCache,
  cacheKey,
} from "../src/common/dataCache.js";
import { setCacheHeaders, setErrorCacheHeaders } from "../src/common/cache.js";
process.env.PAT_1 = "fixture-only";
const mock = new MockAdapter(axios);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const base = {
  key: "test",
  ttl: 60,
  validate: (data) => typeof data === "number",
};
const langFixture = {
  data: {
    user: {
      repositories: {
        nodes: [
          {
            name: "repo",
            languages: {
              edges: [
                { size: 10, node: { name: "JavaScript", color: "#f1e05a" } },
              ],
              pageInfo: { hasNextPage: false, endCursor: null },
            },
          },
        ],
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    },
  },
};
const reply = (handler, query, method = "GET") => {
  const response = {
    headers: {},
    setHeader(key, value) {
      this.headers[key] = value;
    },
    send(body) {
      this.body = body;
      return body;
    },
  };
  return handler({ query, method }, response).then(() => response);
};
afterEach(() => {
  resetDataCache();
  mock.reset();
  delete process.env.CARD_TIME_BUDGET_MS;
});
test("fresh, stale, failed refresh and HEAD without upstream (fake clock)", async (t) => {
  t.mock.method(Date, "now", () => 100000000);
  let calls = 0;
  const load = async () => ++calls;
  assert.equal((await cachedData({ ...base, load })).data, 1);
  assert.equal((await cachedData({ ...base, load })).state, "hit");
  assert.equal(calls, 1);
  Date.now.mock.mockImplementation(() => 100061000);
  assert.equal((await cachedData({ ...base, load, head: true })).data, 1);
  assert.equal(calls, 1);
  const stale = await cachedData({ ...base, load });
  assert.equal(stale.state, "stale");
  assert.equal(stale.data, 1);
  await sleep(10);
  assert.equal((await cachedData({ ...base, load })).data, 2);
  Date.now.mock.mockImplementation(() => 100122000);
  assert.equal(
    (
      await cachedData({
        ...base,
        load: async () => {
          throw Error("fixture failure");
        },
      })
    ).data,
    2,
  );
  await sleep(10);
});
test("cold fast upstream and 10 concurrent identical requests deduplicate", async () => {
  let calls = 0;
  const load = async () => {
    calls++;
    await sleep(30);
    return 7;
  };
  const results = await Promise.all(
    Array.from({ length: 10 }, () => cachedData({ ...base, load })),
  );
  assert.equal(calls, 1);
  assert.ok(results.every((result) => result.data === 7));
});
test("no cache, upstream error uses short-cache SVG; error is not stored", async () => {
  mock
    .onPost()
    .reply(200, { errors: [{ type: "NOT_FOUND", message: "Not found" }] });
  const first = await reply(topLangs, { username: "fixture-user" });
  assert.match(first.body, /Something went wrong/);
  assert.match(first.headers["Cache-Control"], /max-age=0/);
  mock.reset();
  mock.onPost().reply(200, langFixture);
  const next = await reply(topLangs, { username: "fixture-user" });
  assert.match(next.body, /JavaScript/);
  assert.doesNotMatch(next.headers["Cache-Control"], /no-store|no-cache/);
});
test("actual HTTP 3s client: cold slow 6s returns placeholder, background populates real theme variants", async () => {
  let calls = 0;
  mock.onPost().reply(async () => {
    calls++;
    await sleep(6000);
    return [200, langFixture];
  });
  const server = createServer(async (req, res) => {
    const query = Object.fromEntries(
      new URL(req.url, "http://localhost").searchParams,
    );
    res.send = (body) => res.end(body);
    await topLangs({ query, method: req.method }, res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/api/top-langs?username=fixture-user`;
    const start = performance.now();
    const first = await fetch(url, { signal: AbortSignal.timeout(3000) });
    const body = await first.text();
    const elapsed = performance.now() - start;
    console.log(
      `cold 6-second upstream: ${Math.round(elapsed)} ms, ${first.headers.get("cache-control")}`,
    );
    assert.ok(elapsed < 3000);
    assert.match(body, /<svg/);
    assert.match(body, /Calculating/);
    assert.equal(
      first.headers.get("cache-control"),
      "public, max-age=10, s-maxage=10",
    );
    await sleep(3400);
    const warmStart = performance.now();
    const second = await fetch(`${url}&theme=tokyonight&nocache=unseen`, {
      signal: AbortSignal.timeout(3000),
    });
    const real = await second.text();
    const warmElapsed = performance.now() - warmStart;
    console.log(
      `new theme with stored data: ${Math.round(warmElapsed)} ms, ${second.headers.get("cache-control")}`,
    );
    assert.ok(warmElapsed < 1000);
    assert.match(real, /JavaScript/);
    assert.doesNotMatch(real, /Calculating/);
    assert.equal(calls, 1);
    assert.doesNotMatch(
      second.headers.get("cache-control"),
      /no-store|no-cache/,
    );
    await fetch(`${url}&title_color=ffffff&layout=compact`, { method: "HEAD" });
    assert.equal(calls, 1);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
test("header zero TTL / NODE_ENV independence and short errors", () => {
  const headers = {};
  const res = {
    setHeader(k, v) {
      headers[k] = v;
    },
  };
  const old = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  try {
    setCacheHeaders(res, 60);
    assert.match(headers["Cache-Control"], /s-maxage=60/);
    assert.doesNotMatch(JSON.stringify(headers), /no-store|no-cache/);
    setCacheHeaders(res, 0);
    assert.match(headers["Cache-Control"], /s-maxage=0/);
    assert.doesNotMatch(JSON.stringify(headers), /no-store|no-cache/);
    setErrorCacheHeaders(res);
    assert.match(headers["Cache-Control"], /max-age=0/);
  } finally {
    if (old === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = old;
  }
});
test("stats and contribution handler cache, theme key exclusion", async () => {
  const statsFixture = {
    data: {
      user: {
        name: "Fixture User",
        commits: { totalCommitContributions: 10 },
        reviews: { totalPullRequestReviewContributions: 0 },
        repositoriesContributedTo: { totalCount: 0 },
        pullRequests: { totalCount: 1 },
        openIssues: { totalCount: 0 },
        closedIssues: { totalCount: 0 },
        followers: { totalCount: 0 },
        repositories: {
          totalCount: 1,
          nodes: [{ name: "repo", stargazerCount: 1 }],
          pageInfo: { hasNextPage: false, endCursor: null },
        },
      },
    },
  };
  mock.onPost().reply(200, statsFixture);
  const first = await reply(statsApi, { username: "fixture-user" });
  assert.match(first.body, /Fixture User/);
  const second = await reply(statsApi, {
    username: "fixture-user",
    theme: "tokyonight",
  });
  assert.match(second.body, /Fixture User/);
  assert.equal(mock.history.post.length, 1);
  mock.reset();
  const fixture = JSON.parse(
    readFileSync(
      new URL("../tests/fixtures/contributions-user.json", import.meta.url),
    ),
  );
  fixture.data.user.createdAt = "2010-01-01T00:00:00Z";
  mock.onPost().reply(200, fixture);
  const c1 = await reply(contributionsApi, {
    username: "fixture-user",
    year: "2024",
  });
  assert.match(c1.body, /2024 Contributions/);
  const c2 = await reply(contributionsApi, {
    username: "fixture-user",
    year: "2024",
    theme: "tokyonight",
  });
  assert.match(c2.body, /2024 Contributions/);
  assert.equal(mock.history.post.length, 1);
  assert.notEqual(
    cacheKey("stats", ["fixture-user", 2024]),
    cacheKey("stats", ["fixture-user", 2025]),
  );
});
