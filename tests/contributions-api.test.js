import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { readFileSync } from "node:fs";
import contributionsCard from "../api/contributions.js";

const fixture = JSON.parse(
  readFileSync(
    new URL("./fixtures/contributions-user.json", import.meta.url),
    "utf8",
  ),
);
fixture.data.user.createdAt = "2010-04-12T00:00:00Z";
const mock = new MockAdapter(axios);
const originalCacheSeconds = process.env.CACHE_SECONDS;

const createResponse = () => ({
  headers: {},
  body: "",
  setHeader(name, value) {
    this.headers[name] = value;
  },
  send(value) {
    this.body = value;
    return value;
  },
});

beforeEach(() => {
  delete process.env.CACHE_SECONDS;
  mock.reset();
});

afterEach(() => {
  mock.reset();
  jest.useRealTimers();
  if (originalCacheSeconds === undefined) {
    delete process.env.CACHE_SECONDS;
  } else {
    process.env.CACHE_SECONDS = originalCacheSeconds;
  }
});

describe("GET /api/contributions", () => {
  it("returns a dynamic SVG with the exact GraphQL total and 60-second default edge cache", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-06-15T12:00:00.000Z"));
    mock.onPost("https://api.github.com/graphql").reply(200, fixture);
    const response = createResponse();

    await contributionsCard(
      { query: { username: "fixture-user", year: "2024" } },
      response,
    );

    expect(response.headers["Content-Type"]).toBe("image/svg+xml");
    expect(response.headers["Vercel-CDN-Cache-Control"]).toContain(
      "s-maxage=60",
    );
    expect(response.headers["Cache-Control"]).toEqual(
      expect.stringContaining("public, max-age=0, s-maxage="),
    );
    expect(response.body).toContain("<svg");
    expect(response.body).toContain("2024 Contributions");
    expect(response.body).toContain("791 contributions");
    expect(response.body).toContain("Jan 1, 2024");
    expect(response.body).toContain("Dec 31, 2024");
  });

  it("defaults to the current UTC calendar year and displays all month rows", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-02-28T12:30:00.000Z"));
    let requestBody;
    mock.onPost("https://api.github.com/graphql").reply((config) => {
      requestBody = JSON.parse(config.data);
      return [200, fixture];
    });
    const response = createResponse();

    await contributionsCard({ query: { username: "fixture-user" } }, response);

    expect(requestBody.variables.from).toBe("2026-01-01T00:00:00Z");
    expect(requestBody.variables.to).toBe("2026-02-28T12:30:00.000Z");
    expect(response.headers["Vercel-CDN-Cache-Control"]).toContain(
      "s-maxage=60",
    );
    expect(response.headers["Cache-Control"]).toEqual(
      expect.stringContaining("public, max-age=0, s-maxage="),
    );
    expect(response.headers["Cache-Control"]).toContain(
      "stale-while-revalidate",
    );
    expect(response.headers["Cache-Control"]).not.toContain("no-store");
    expect(response.body).toContain("2026 Contributions");
    expect(response.body).toContain("Jan 1, 2026");
    expect(response.body).toContain("Feb 28, 2026");
    expect((response.body.match(/class="month-label/g) || []).length).toBe(12);
    expect((response.body.match(/future-month-label/g) || []).length).toBe(10);
  });

  it("resolves the date range on every warm-instance request across UTC midnight", async () => {
    jest.useFakeTimers();
    const requestVariables = [];
    mock.onPost("https://api.github.com/graphql").reply((config) => {
      requestVariables.push(JSON.parse(config.data).variables);
      return [200, fixture];
    });

    jest.setSystemTime(new Date("2026-12-31T23:59:59.000Z"));
    const beforeMidnight = createResponse();
    await contributionsCard(
      { query: { username: "fixture-user" } },
      beforeMidnight,
    );

    jest.setSystemTime(new Date("2027-01-01T00:00:01.000Z"));
    const afterMidnight = createResponse();
    await contributionsCard(
      { query: { username: "fixture-user" } },
      afterMidnight,
    );

    expect(requestVariables[0].from).toBe("2026-01-01T00:00:00Z");
    expect(requestVariables[0].to).toBe("2026-12-31T23:59:59.000Z");
    expect(requestVariables[1].from).toBe("2027-01-01T00:00:00Z");
    expect(requestVariables[1].to).toBe("2027-01-01T00:00:01.000Z");
    expect(beforeMidnight.headers["Vercel-CDN-Cache-Control"]).toContain(
      "s-maxage=1",
    );
    expect(afterMidnight.body).toContain("2027 Contributions");
  });

  it("does not cache a response when the request crosses UTC midnight", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-31T23:59:59.000Z"));
    mock.onPost("https://api.github.com/graphql").reply(async () => {
      jest.setSystemTime(new Date("2027-01-01T00:00:01.000Z"));
      return [200, fixture];
    });
    const response = createResponse();

    await contributionsCard({ query: { username: "fixture-user" } }, response);

    expect(response.body).toContain("2026 Contributions");
    expect(response.headers["Vercel-CDN-Cache-Control"]).toBe(
      "public, s-maxage=0, must-revalidate",
    );
    expect(response.headers["CDN-Cache-Control"]).toBe(
      "public, s-maxage=0, must-revalidate",
    );
    expect(response.headers["Cache-Control"]).toContain("s-maxage=0");
  });

  it("accepts an explicit rolling range across a UTC year boundary", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-01-01T00:30:00.000Z"));
    let requestBody;
    mock.onPost("https://api.github.com/graphql").reply((config) => {
      requestBody = JSON.parse(config.data);
      return [200, fixture];
    });
    const response = createResponse();

    await contributionsCard(
      { query: { username: "fixture-user", range: "rolling" } },
      response,
    );

    expect(requestBody.variables.from).toBe("2025-01-02T00:00:00Z");
    expect(requestBody.variables.to).toBe("2026-01-01T00:30:00.000Z");
    expect(response.body).toContain("Contributions: Jan 2025 – Jan 2026");
  });

  it("accepts a custom range and clamps cache_seconds to the configured minimum", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-06-15T12:00:00.000Z"));
    let requestBody;
    mock.onPost("https://api.github.com/graphql").reply((config) => {
      requestBody = JSON.parse(config.data);
      return [200, fixture];
    });
    const response = createResponse();

    await contributionsCard(
      {
        query: {
          username: "fixture-user",
          from: "2024-02-01",
          to: "2024-03-01",
          cache_seconds: "1",
        },
      },
      response,
    );

    expect(requestBody.variables.from).toBe("2024-02-01T00:00:00Z");
    expect(requestBody.variables.to).toBe("2024-03-01T23:59:59Z");
    expect(response.headers["Vercel-CDN-Cache-Control"]).toContain(
      "s-maxage=60",
    );
    expect(response.body).toContain("Contributions: Feb 2024 – Mar 2024");
  });

  it("rejects a calendar year before the GitHub account creation year", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, fixture);
    const response = createResponse();

    await contributionsCard(
      { query: { username: "fixture-user", year: "2009" } },
      response,
    );

    expect(response.body).toContain("Something went wrong!");
    expect(response.body).toContain(
      "earlier than the GitHub account creation year",
    );
  });

  it("rejects a future calendar year before making a GraphQL request", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-12-04T00:00:00.000Z"));
    const response = createResponse();

    await contributionsCard(
      { query: { username: "fixture-user", year: "2027" } },
      response,
    );

    expect(mock.history.post).toHaveLength(0);
    expect(response.body).toContain("Year cannot be in the future");
  });

  it("returns the existing error card for invalid layout input", async () => {
    const response = createResponse();

    await contributionsCard(
      { query: { username: "fixture-user", layout: "diagonal" } },
      response,
    );

    expect(response.headers["Cache-Control"]).toContain("max-age=");
    expect(response.body).toContain("Something went wrong!");
    expect(response.body).toContain("Incorrect layout input");
  });

  it("returns a clear error card for an invalid custom date range", async () => {
    const response = createResponse();

    await contributionsCard(
      {
        query: {
          username: "fixture-user",
          from: "2024-01-01",
          to: "2025-01-02",
        },
      },
      response,
    );

    expect(response.body).toContain("Something went wrong!");
    expect(response.body).toContain("366 days");
  });

  it("rejects duplicate query parameters rather than accepting an array", async () => {
    const response = createResponse();

    await contributionsCard(
      { query: { username: ["fixture-user", "other-user"] } },
      response,
    );

    expect(response.body).toContain("must appear once");
  });

  it("supports a trophy-only theme through the adapter", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, fixture);
    const response = createResponse();

    await contributionsCard(
      { query: { username: "fixture-user", year: "2024", theme: "flat" } },
      response,
    );

    expect(response.body).toContain("2024 Contributions");
    expect(response.body).toContain('fill="#fff"');
  });

  it("escapes hostile custom titles and ignores unsafe color values", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, fixture);
    const response = createResponse();

    await contributionsCard(
      {
        query: {
          username: "fixture-user",
          year: "2024",
          custom_title: '<script>alert("x")</script>',
          bg_color: 'url(javascript:alert("x"))',
          line_color: '";onload="alert(1)',
        },
      },
      response,
    );

    expect(response.body).toContain("&lt;script&gt;");
    expect(response.body).not.toContain("<script>");
    expect(response.body).not.toContain("javascript:");
    expect(response.body).not.toContain("onload=");
  });

  it("returns the existing error card for GitHub FORBIDDEN responses", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      errors: [
        {
          type: "FORBIDDEN",
          message: "Resource not accessible by personal access token",
        },
      ],
    });
    const response = createResponse();

    await contributionsCard(
      { query: { username: "fixture-user", year: "2024" } },
      response,
    );

    expect(response.body).toContain("Something went wrong!");
    expect(response.body).toContain(
      "GitHub denied access to contribution data",
    );
  });

  it("returns the existing error card for an unknown user", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      errors: [
        {
          type: "NOT_FOUND",
          message: "Could not resolve to a User with the login of 'missing'.",
        },
      ],
    });
    const response = createResponse();

    await contributionsCard({ query: { username: "missing" } }, response);

    expect(response.body).toContain("Something went wrong!");
    expect(response.body).toContain("Could not resolve to a User");
  });
});
