// @ts-check

import { CONTRIBUTION_OPTIONS } from "./contributionOptions.js";

const MIN = 60;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/**
 * Common durations in seconds.
 */
const DURATIONS = {
  ONE_MINUTE: MIN,
  FIVE_MINUTES: 5 * MIN,
  TEN_MINUTES: 10 * MIN,
  FIFTEEN_MINUTES: 15 * MIN,
  THIRTY_MINUTES: 30 * MIN,

  TWO_HOURS: 2 * HOUR,
  FOUR_HOURS: 4 * HOUR,
  SIX_HOURS: 6 * HOUR,
  EIGHT_HOURS: 8 * HOUR,
  ONE_HOUR: HOUR,
  TWELVE_HOURS: 12 * HOUR,

  ONE_DAY: DAY,
  TWO_DAY: 2 * DAY,
  SIX_DAY: 6 * DAY,
  TEN_DAY: 10 * DAY,
};

/**
 * Common cache TTL values in seconds.
 */
const CACHE_TTL = {
  STATS_CARD: {
    DEFAULT: DURATIONS.ONE_MINUTE,
    MIN: DURATIONS.ONE_MINUTE,
    MAX: DURATIONS.ONE_HOUR,
  },
  CONTRIBUTIONS_CARD: {
    DEFAULT: CONTRIBUTION_OPTIONS.cache_seconds.default,
    MIN: CONTRIBUTION_OPTIONS.cache_seconds.min,
    MAX: CONTRIBUTION_OPTIONS.cache_seconds.max,
  },
  TOP_LANGS_CARD: {
    DEFAULT: DURATIONS.ONE_MINUTE,
    MIN: DURATIONS.ONE_MINUTE,
    MAX: DURATIONS.ONE_HOUR,
  },
  PIN_CARD: {
    DEFAULT: DURATIONS.TEN_DAY,
    MIN: DURATIONS.ONE_DAY,
    MAX: DURATIONS.TEN_DAY,
  },
  GIST_CARD: {
    DEFAULT: DURATIONS.TWO_DAY,
    MIN: DURATIONS.ONE_DAY,
    MAX: DURATIONS.TEN_DAY,
  },
  WAKATIME_CARD: {
    DEFAULT: DURATIONS.ONE_DAY,
    MIN: DURATIONS.TWELVE_HOURS,
    MAX: DURATIONS.TWO_DAY,
  },
  ERROR: DURATIONS.ONE_MINUTE,
};

/**
 * Resolves the cache seconds based on the requested, default, min, and max values.
 *
 * @param {Object} args The parameters object.
 * @param {number} args.requested The requested cache seconds.
 * @param {number} args.def The default cache seconds.
 * @param {number} args.min The minimum cache seconds.
 * @param {number} args.max The maximum cache seconds.
 * @returns {number} The resolved cache seconds.
 */
const resolveCacheSeconds = ({ requested, def, min, max }) => {
  const requestedSeconds = Number(requested);
  const hasRequestOverride = Number.isFinite(requestedSeconds);
  let cacheSeconds = hasRequestOverride ? requestedSeconds : def;

  // A per-URL cache_seconds value is explicit and takes precedence over the
  // deployment-wide default. CACHE_SECONDS is only used when the URL omits it.
  const envValue = process.env.CACHE_SECONDS;
  if (
    !hasRequestOverride &&
    typeof envValue === "string" &&
    envValue.trim() !== ""
  ) {
    const envCacheSeconds = Number(envValue);
    if (Number.isFinite(envCacheSeconds)) {
      // An explicit zero (or negative value) disables all response caching.
      if (envCacheSeconds <= 0) {
        return 0;
      }
      cacheSeconds = envCacheSeconds;
    }
  }

  return Math.floor(Math.max(min, Math.min(cacheSeconds, max)));
};

/**
 * Disables caching by setting appropriate headers on the response object.
 *
 * @param {any} res The response object.
 */
const disableCaching = (res) => {
  res.setHeader("Vercel-CDN-Cache-Control", "no-store");
  res.setHeader("CDN-Cache-Control", "no-store");
  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, max-age=0",
  );
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
};

/**
 * Sets the Cache-Control headers on the response object.
 *
 * @param {any} res The response object.
 * @param {number} cacheSeconds The cache seconds to set in the headers.
 */
const setCacheHeaders = (res, cacheSeconds, staleSeconds = DAY) => {
  const seconds = Math.max(0, Math.floor(Number(cacheSeconds) || 0));
  const stale = Math.max(0, Math.floor(staleSeconds));
  const directives =
    seconds > 0 && stale > 0
      ? `public, s-maxage=${seconds}, stale-while-revalidate=${stale}, stale-if-error=${stale}`
      : `public, s-maxage=${seconds}, must-revalidate`;
  res.setHeader("Vercel-CDN-Cache-Control", directives);
  res.setHeader("CDN-Cache-Control", directives);
  res.setHeader(
    "Cache-Control",
    directives.replace("public, ", "public, max-age=0, "),
  );
};

/**
 * Sets the Cache-Control headers for error responses on the response object.
 *
 * @param {any} res The response object.
 * @returns {void}
 */
const setErrorCacheHeaders = (res) => disableCaching(res);

/**
 * Set an edge-cache lifetime that cannot outlive the current UTC date range.
 * @param {any} res Response object.
 * @param {number} requested Requested cache lifetime in seconds.
 * @param {Date} requestTime Time used to resolve the date range.
 * @param {Date} [responseTime] Time at which the response was completed.
 * @returns {void}
 */
const setDateRangeCacheHeaders = (
  res,
  requested,
  requestTime,
  responseTime = new Date(),
) => {
  const requestDate = new Date(requestTime);
  const responseDate = new Date(responseTime);
  if (
    !Number.isFinite(requestDate.getTime()) ||
    !Number.isFinite(responseDate.getTime())
  ) {
    disableCaching(res);
    return;
  }

  const nextMidnight = new Date(requestDate);
  nextMidnight.setUTCHours(24, 0, 0, 0);
  const secondsUntilMidnight = Math.max(
    0,
    Math.floor((nextMidnight.getTime() - responseDate.getTime()) / 1000),
  );
  const requestedSeconds = Number(requested);
  if (!Number.isFinite(requestedSeconds) || requestedSeconds < 1) {
    setCacheHeaders(res, 0);
    return;
  }

  const cacheSeconds = Math.min(
    Math.floor(requestedSeconds),
    secondsUntilMidnight,
  );
  setCacheHeaders(
    res,
    cacheSeconds,
    Math.min(DAY, Math.max(0, secondsUntilMidnight - cacheSeconds)),
  );
};

export {
  resolveCacheSeconds,
  setCacheHeaders,
  setErrorCacheHeaders,
  setDateRangeCacheHeaders,
  DURATIONS,
  CACHE_TTL,
};
