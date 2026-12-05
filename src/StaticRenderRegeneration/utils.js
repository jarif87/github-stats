import { readFileSync, statSync } from "node:fs";

/**
 * Parse a request URL, retaining pathname and search if parsing fails.
 * @param {Request} request Incoming request.
 * @returns {URL | { pathname: string, search: string }} Parsed URL data.
 */
export function getUrl(request) {
  try {
    return new URL(request.url);
  } catch {
    return {
      pathname: request.url,
      search: request.url,
    };
  }
}

/**
 * Read a cached response body if the cache file exists.
 * @param {string} cacheFilePath Cache file path.
 * @returns {Buffer | null} Cached bytes or null when unavailable.
 */
export function readCache(cacheFilePath) {
  try {
    return readFileSync(cacheFilePath);
  } catch {
    return null;
  }
}

/**
 * Create a SHA-256 hash of a string.
 * @param {string} message Input string.
 * @returns {Promise<string>} Hexadecimal SHA-256 digest.
 */
export async function hashString(message) {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);

  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return hashHex;
}

export const existsSync = (filename) => {
  try {
    statSync(filename);
    return true;
  } catch {
    return false;
  }
};
