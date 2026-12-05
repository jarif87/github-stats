import { createHash, timingSafeEqual } from "node:crypto";
import topLanguages from "./top-langs.js";
import stats from "./index.js";
import contributions from "./contributions.js";

const digest = (value) => createHash("sha256").update(value).digest();
const authorized = (header) =>
  [process.env.WARM_SECRET, process.env.CRON_SECRET]
    .filter(Boolean)
    .some((secret) =>
      timingSafeEqual(digest(String(header || "")), digest(`Bearer ${secret}`)),
    );
export default async function warm(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  if (!authorized(req.headers?.authorization)) {
    res.statusCode = 401;
    return res.end(JSON.stringify({ error: "Unauthorized" }));
  }
  const users = [
    ...new Set(
      String(process.env.WARM_USERS || "")
        .split(",")
        .map((value) => value.trim())
        .filter((value) => /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(value)),
    ),
  ];
  const selected = users.slice(0, 8);
  const results = await Promise.all(
    selected.flatMap((username) =>
      [topLanguages, stats, contributions].map(async (handler) => {
        let state = "unknown";
        await handler(
          { query: { username }, method: "GET" },
          {
            setHeader() {},
            send(body) {
              state = body.includes("Calculating...")
                ? "pending"
                : body.includes('data-testid="message"')
                  ? "error"
                  : "rendered";
            },
          },
        );
        return state;
      }),
    ),
  );
  return res.end(
    JSON.stringify({
      users: selected.length,
      omitted: users.length - selected.length,
      rendered: results.filter((state) => state === "rendered").length,
      pending: results.filter((state) => state === "pending").length,
      errors: results.filter((state) => state === "error").length,
    }),
  );
}
