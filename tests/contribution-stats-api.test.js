import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { readFileSync } from "node:fs";
import contributionStatsCard from "../api/contribution-stats.js";

const fixture = JSON.parse(
  readFileSync(
    new URL("./fixtures/contributions-user.json", import.meta.url),
    "utf8",
  ),
);
fixture.data.user.createdAt = "2010-01-01T00:00:00Z";
const mock = new MockAdapter(axios);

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

afterEach(() => {
  mock.reset();
  jest.useRealTimers();
});

describe("GET /api/contribution-stats", () => {
  it("returns the three-metric card with shared cache headers", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, fixture);
    const response = createResponse();

    await contributionStatsCard(
      { query: { username: "fixture-user", year: "2024" } },
      response,
    );

    expect(response.headers["Content-Type"]).toBe("image/svg+xml");
    expect(response.headers["Vercel-CDN-Cache-Control"]).toContain(
      "s-maxage=60",
    );
    expect(response.headers["CDN-Cache-Control"]).toContain("s-maxage=60");
    expect(response.headers["Cache-Control"]).toContain(
      "public, max-age=0, s-maxage=60",
    );
    expect(response.body).toContain("Contribution Statistics");
    expect(response.body).toContain("TOTAL CONTRIBUTIONS");
    expect(response.body).toContain("CURRENT STREAK");
    expect(response.body).toContain("LONGEST STREAK");
  });

  it("defaults to the current UTC calendar year, matching the contribution graph", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-06-15T12:00:00.000Z"));
    let requestBody;
    mock.onPost("https://api.github.com/graphql").reply((config) => {
      requestBody = JSON.parse(config.data);
      return [200, fixture];
    });
    const response = createResponse();

    await contributionStatsCard(
      { query: { username: "fixture-user" } },
      response,
    );

    expect(requestBody.variables).toEqual({
      login: "fixture-user",
      from: "2026-01-01T00:00:00Z",
      to: "2026-06-15T12:00:00.000Z",
    });
    expect(response.body).toContain("Jan 1, 2026");
    expect(response.body).toContain("Jun 15, 2026");
    expect(response.headers["Vercel-CDN-Cache-Control"]).toContain(
      "s-maxage=60",
    );
  });

  it("supports the donut layout and theme options", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, fixture);
    const response = createResponse();

    await contributionStatsCard(
      {
        query: {
          username: "fixture-user",
          year: "2024",
          layout: "donut",
          theme: "dracula",
          hide_border: "true",
        },
      },
      response,
    );

    expect(response.body).toContain("contribution-stat-donut");
    expect(response.body).toContain("#ff6e96");
    expect(response.body).toContain('stroke-opacity="0"');
  });

  it("returns the existing error card for an unsupported layout", async () => {
    const response = createResponse();

    await contributionStatsCard(
      { query: { username: "fixture-user", layout: "radial" } },
      response,
    );

    expect(response.body).toContain("Something went wrong!");
    expect(response.body).toContain("Incorrect layout input");
  });
});
