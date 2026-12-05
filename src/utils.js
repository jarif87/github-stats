export class CustomURLSearchParams extends URLSearchParams {
  getStringValue(key, defaultValue) {
    if (super.has(key)) {
      const param = super.get(key);
      if (param !== null) {
        return param.toString();
      }
    }
    return defaultValue.toString();
  }
  getNumberValue(key, defaultValue) {
    if (super.has(key)) {
      const param = super.get(key);
      if (param !== null) {
        const parsedValue = parseInt(param, 10);
        if (isNaN(parsedValue)) {
          return defaultValue;
        }
        return parsedValue;
      }
    }
    return defaultValue;
  }
  getBooleanValue(key, defaultValue) {
    if (super.has(key)) {
      const param = super.get(key);
      return param !== null && param.toString() === "true";
    }
    return defaultValue;
  }
}
/**
 * Parse query parameters from an incoming request URL.
 * @param {{ url: string }} req Incoming request.
 * @returns {CustomURLSearchParams} Parsed query parameters.
 */
export function parseParams(req) {
  const splittedURL = req.url.split("?");
  if (splittedURL.length < 2) {
    return new CustomURLSearchParams();
  }
  return new CustomURLSearchParams(splittedURL[1]);
}
/**
 * Format a numeric score using a compact points suffix.
 * @param {number} score Numeric score.
 * @returns {string} Formatted score.
 */
export function abridgeScore(score) {
  if (Math.abs(score) < 1) {
    return "0pt";
  }
  if (Math.abs(score) > 999) {
    return (Math.sign(score) * (Math.abs(score) / 1000)).toFixed(1) + "kpt";
  }
  return (Math.sign(score) * Math.abs(score)).toString() + "pt";
}
export const CONSTANTS = {
  CACHE_MAX_AGE: 0,
  CDN_CACHE_MAX_AGE: 60, // 60 seconds for the Vercel edge cache
  STALE_WHILE_REVALIDATE: 0, // Never deliberately serve stale trophy SVGs
  DEFAULT_PANEL_SIZE: 110,
  DEFAULT_MAX_COLUMN: 8,
  DEFAULT_MAX_ROW: 3,
  DEFAULT_MARGIN_W: 0,
  DEFAULT_MARGIN_H: 0,
  DEFAULT_NO_BACKGROUND: false,
  DEFAULT_NO_FRAME: false,
  DEFAULT_GITHUB_API: "https://api.github.com/graphql",
  DEFAULT_GITHUB_RETRY_DELAY: 500,
  REVALIDATE_TIME: 60 * 1000,
  REDIS_TTL: 60 * 1000,
};
export var RANK;
(function (RANK) {
  RANK["SECRET"] = "SECRET";
  RANK["SSS"] = "SSS";
  RANK["SS"] = "SS";
  RANK["S"] = "S";
  RANK["AAA"] = "AAA";
  RANK["AA"] = "AA";
  RANK["A"] = "A";
  RANK["B"] = "B";
  RANK["C"] = "C";
  RANK["UNKNOWN"] = "?";
})(RANK || (RANK = {}));
export const RANK_ORDER = Object.values(RANK);
