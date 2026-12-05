import { createHash, randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { cacheProvider } from "../config/cache.js";
import { getCardColors } from "./color.js";
import { encodeHTML } from "./html.js";
import { excludeRepositories } from "./envs.js";
import { getTokenPool } from "./tokens.js";
import { withUpstreamDeadline } from "./upstream.js";

const VERSION = 1;
const RETENTION = 7 * 86400;
const MAX_ENTRIES = 256;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_ENTRY_BYTES = 512 * 1024;
const memory = new Map();
const flights = new Map();
let bytes = 0;

const normalizedExclusions = (values) => [...new Set(values)].sort();
const normalizedWeight = (value, fallback) =>
  value === undefined ||
  value === null ||
  String(value).trim() === "" ||
  !Number.isFinite(Number(value)) ||
  Number(value) < 0
    ? fallback
    : Number(value);
const hash = (value) => createHash("sha256").update(value).digest("hex");
const cacheKey = (kind, args) =>
  `profile-cards:v${VERSION}:${kind}:${hash(JSON.stringify([getTokenPool().map(({ token }) => hash(token)), excludeRepositories, args]))}`;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const bounded = async (promise) => {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Data cache deadline")), 350);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
};
const budgetMs = () =>
  Math.max(
    500,
    Math.min(3000, Number(process.env.CARD_TIME_BUDGET_MS) || 3000),
  );
const validEntry = (entry, validate) =>
  entry?.version === VERSION &&
  Number.isFinite(entry.fetchedAt) &&
  entry.fetchedAt <= Date.now() &&
  Date.now() - entry.fetchedAt < RETENTION * 1000 &&
  validate(entry.data);

const localGet = (key, validate) => {
  const item = memory.get(key);
  if (!item) {
    return undefined;
  }
  memory.delete(key);
  if (!validEntry(item.entry, validate)) {
    bytes -= item.size;
    return undefined;
  }
  memory.set(key, item);
  return item.entry;
};
const localSet = (key, entry) => {
  const size = Buffer.byteLength(JSON.stringify(entry));
  if (size > MAX_ENTRY_BYTES) {
    return;
  }
  if (memory.has(key)) {
    bytes -= memory.get(key).size;
    memory.delete(key);
  }
  memory.set(key, { entry, size });
  bytes += size;
  while (memory.size > MAX_ENTRIES || bytes > MAX_BYTES) {
    const oldest = memory.keys().next().value;
    bytes -= memory.get(oldest).size;
    memory.delete(oldest);
  }
};
const upstashEnabled = () =>
  Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
  );
const redis = async (...command) => {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(350),
  });
  if (!response.ok) {
    throw new Error("Data cache unavailable");
  }
  const body = await response.json();
  if (body.error) {
    throw new Error("Data cache command failed");
  }
  return body.result;
};
const remoteEnabled = () =>
  upstashEnabled() || process.env.ENABLE_REDIS === "true";
const remoteGet = (key) =>
  upstashEnabled() ? redis("GET", key) : bounded(cacheProvider.get(key));
const remoteLock = (key, owner) =>
  upstashEnabled()
    ? redis("SET", key, owner, "NX", "PX", 9000)
    : bounded(cacheProvider.lock(key, owner));
const remoteUnlock = (key, owner) =>
  upstashEnabled()
    ? redis(
        "EVAL",
        "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
        1,
        key,
        owner,
      )
    : bounded(cacheProvider.unlock(key, owner));
const getStored = async (key, validate) => {
  const local = localGet(key, validate);
  if (local) {
    return local;
  }
  try {
    const raw = await remoteGet(key);
    const entry = raw ? JSON.parse(raw) : undefined;
    if (validEntry(entry, validate)) {
      localSet(key, entry);
      return entry;
    }
  } catch {
    console.warn("Data cache read failed");
  }
  return undefined;
};
const store = async (key, data) => {
  const entry = { version: VERSION, fetchedAt: Date.now(), data };
  localSet(key, entry);
  try {
    const raw = JSON.stringify(entry);
    if (Buffer.byteLength(raw) > MAX_ENTRY_BYTES) {
      return;
    }
    if (upstashEnabled()) {
      await redis("SET", key, raw, "EX", RETENTION);
    } else {
      await bounded(cacheProvider.set(key, raw, RETENTION * 1000));
    }
  } catch {
    console.warn("Data cache write failed");
  }
};
const refresh = (key, load, validate, ttl, previous) => {
  if (flights.has(key)) {
    return flights.get(key);
  }
  if (flights.size >= 128) {
    return Promise.reject(new Error("Data refresh capacity exceeded"));
  }
  const promise = (async () => {
    const lock = `${key}:lock`;
    const owner = randomUUID();
    let acquired = false;
    try {
      if (remoteEnabled()) {
        let locked;
        try {
          locked = await remoteLock(lock, owner);
        } catch {
          console.warn("Data cache lock unavailable");
        }
        if (locked === null) {
          const deadline = performance.now() + 6200;
          while (performance.now() < deadline) {
            await sleep(200);
            try {
              const raw = await remoteGet(key);
              const entry = raw ? JSON.parse(raw) : undefined;
              if (
                validEntry(entry, validate) &&
                entry.fetchedAt > (previous?.fetchedAt ?? 0) &&
                Date.now() - entry.fetchedAt < ttl * 1000
              ) {
                localSet(key, entry);
                return entry.data;
              }
            } catch {
              break;
            }
          }
          throw new Error("Another instance is refreshing this data");
        }
        acquired = locked === "OK";
        if (acquired) {
          try {
            const raw = await remoteGet(key);
            const latest = raw ? JSON.parse(raw) : undefined;
            if (
              validEntry(latest, validate) &&
              Date.now() - latest.fetchedAt < ttl * 1000
            ) {
              localSet(key, latest);
              return latest.data;
            }
          } catch {
            console.warn("Data cache recheck failed");
          }
        }
      }
      const data = await withUpstreamDeadline(load);
      if (!validate(data)) {
        throw new Error("Incomplete or invalid upstream data");
      }
      await store(key, data);
      return data;
    } finally {
      if (acquired) {
        try {
          await remoteUnlock(lock, owner);
        } catch {
          console.warn("Data cache lock release failed");
        }
      }
    }
  })();
  flights.set(key, promise);
  const cleanup = () => flights.delete(key);
  promise.then(cleanup, cleanup);
  return promise;
};
const keepAlive = (promise) => {
  const safe = promise.catch(() =>
    console.warn("Card background refresh failed"),
  );
  const context = globalThis[Symbol.for("@vercel/request-context")]?.get?.();
  if (typeof context?.waitUntil === "function") {
    context.waitUntil(safe);
  }
};
const cachedData = async ({
  key,
  ttl,
  load,
  validate,
  head = false,
  started = performance.now(),
}) => {
  const entry = ttl > 0 ? await getStored(key, validate) : undefined;
  if (entry && (head || Date.now() - entry.fetchedAt < ttl * 1000)) {
    return { data: JSON.parse(JSON.stringify(entry.data)), state: "hit" };
  }
  const pending =
    ttl > 0
      ? refresh(key, load, validate, ttl, entry)
      : withUpstreamDeadline(load).then((data) => {
          if (!validate(data)) {
            throw new Error("Invalid upstream data");
          }
          return data;
        });
  keepAlive(pending);
  if (entry) {
    return { data: JSON.parse(JSON.stringify(entry.data)), state: "stale" };
  }
  let timer;
  try {
    const result = await Promise.race([
      pending.then((data) => ({
        data: JSON.parse(JSON.stringify(data)),
        state: "miss",
      })),
      new Promise((resolve) => {
        timer = setTimeout(
          () => resolve({ state: "pending" }),
          Math.max(0, budgetMs() - 250 - (performance.now() - started)),
        );
      }),
    ]);
    return result;
  } finally {
    clearTimeout(timer);
  }
};
const finite = (value) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const validLanguages = (data) =>
  !!data &&
  typeof data === "object" &&
  !Array.isArray(data) &&
  Object.values(data).every(
    (item) =>
      typeof item?.name === "string" && finite(item.size) && finite(item.count),
  );
const validStats = (data) =>
  typeof data?.name === "string" &&
  [
    "totalPRs",
    "totalPRsMerged",
    "mergedPRsPercentage",
    "totalReviews",
    "totalCommits",
    "totalIssues",
    "totalStars",
    "totalDiscussionsStarted",
    "totalDiscussionsAnswered",
    "contributedTo",
  ].every((key) => finite(data[key])) &&
  typeof data.rank?.level === "string" &&
  finite(data.rank.percentile);
const validContributions = (data) =>
  typeof data?.username === "string" &&
  typeof data.fromDate === "string" &&
  typeof data.toDate === "string" &&
  finite(data.totalContributions) &&
  Array.isArray(data.days) &&
  data.days.every(
    (day) => typeof day.date === "string" && finite(day.contributionCount),
  );
const pendingSvg = (title, options = {}) => {
  const { titleColor, textColor, bgColor, borderColor } =
    getCardColors(options);
  const fill = Array.isArray(bgColor) ? `#${bgColor[1]}` : bgColor;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="95" viewBox="0 0 320 95"><rect x="0.5" y="0.5" width="319" height="94" rx="5" fill="${fill}" stroke="${borderColor}"/><text x="20" y="30" font-family="Segoe UI, sans-serif" font-size="18" fill="${titleColor}">${encodeHTML(String(title).slice(0, 200))}</text><text x="20" y="64" font-family="Segoe UI, sans-serif" font-size="14" fill="${textColor}">Calculating...</text></svg>`;
};
const sendPending = (res, title, options) => {
  for (const header of [
    "Cache-Control",
    "CDN-Cache-Control",
    "Vercel-CDN-Cache-Control",
  ]) {
    res.setHeader(header, "public, max-age=10, s-maxage=10");
  }
  return res.send(pendingSvg(title, options));
};
const resetDataCache = () => {
  memory.clear();
  flights.clear();
  bytes = 0;
};
export {
  normalizedExclusions,
  normalizedWeight,
  cacheKey,
  cachedData,
  validLanguages,
  validStats,
  validContributions,
  sendPending,
  resetDataCache,
};
