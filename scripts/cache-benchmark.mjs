import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { performance } from "node:perf_hooks";
import { fetchTopLanguages } from "../src/fetchers/top-languages.js";
import { renderTopLanguages } from "../src/cards/top-languages.js";
process.env.PAT_1 = "fixture-only";
const mock = new MockAdapter(axios);
const timings = [];
let active = 0,
  maxActive = 0;
const edge = (name, size) => ({ size, node: { name, color: "#abcdef" } });
const conn = (edges, cursor = null) => ({
  edges,
  pageInfo: { hasNextPage: !!cursor, endCursor: cursor },
});
mock.onPost("https://api.github.com/graphql").reply(async (config) => {
  const { variables: v } = JSON.parse(config.data);
  const start = performance.now();
  active++;
  maxActive = Math.max(maxActive, active);
  await new Promise((resolve) => setTimeout(resolve, 1000));
  active--;
  const step = v.name ? "language page" : "repository page";
  timings.push({ step, ms: Math.round(performance.now() - start) });
  if (v.name)
    return [
      200,
      {
        data: {
          user: { repository: { languages: conn([edge("Python", 50)]) } },
        },
      },
    ];
  const nodes = v.after
    ? [{ name: "c", languages: conn([edge("JavaScript", 20)], "lang-c") }]
    : ["a", "b"].map((name) => ({
        name,
        languages: conn([edge("JavaScript", 100)], "lang-" + name),
      }));
  return [
    200,
    {
      data: {
        user: {
          repositories: {
            nodes,
            pageInfo: {
              hasNextPage: !v.after,
              endCursor: v.after ? null : "repo-2",
            },
          },
        },
      },
    },
  ];
});
const start = performance.now();
const data = await fetchTopLanguages("fixture-user");
const renderStart = performance.now();
const svg = renderTopLanguages(data, { theme: "tokyonight" });
timings.push({
  step: "SVG render",
  ms: Math.round(performance.now() - renderStart),
});
console.log(
  JSON.stringify(
    {
      fixture: "synthetic pagination, 1000ms per outbound call",
      elapsed: Math.round(performance.now() - start),
      maxActive,
      timings,
      data,
      svgBytes: Buffer.byteLength(svg),
    },
    null,
    2,
  ),
);
mock.restore();
