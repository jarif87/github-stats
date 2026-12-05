import { CacheManager } from "./cache_manager.js";
import { getUrl, hashString, readCache } from "./utils.js";
/**
 * Serve a cached render or generate and cache a fresh response.
 * @param {Request} request Incoming request.
 * @param {{ revalidate?: number, headers?: Headers }} options Cache options.
 * @param {(request: Request) => Promise<Response>} render Render callback.
 * @returns {Promise<Response>} Cached or newly rendered response.
 */
export async function staticRenderRegeneration(request, options, render) {
  const url = getUrl(request);
  // if more conditions are added, make sure to create a variable to skipCache
  if (url.pathname === "/favicon.ico") {
    return await render(request);
  }
  const cacheFile = await hashString(url.pathname + (url.search ?? ""));
  const cacheManager = new CacheManager(options.revalidate ?? 0, cacheFile);
  if (cacheManager.isCacheValid) {
    const cache = readCache(cacheManager.cacheFilePath);
    if (cache !== null) {
      return new Response(cache, {
        headers: options.headers ?? new Headers({}),
      });
    }
  }
  const response = await render(request);
  if (response.status >= 200 && response.status < 300) {
    void cacheManager.save(response);
  }
  return response;
}
