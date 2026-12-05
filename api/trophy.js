import { Card } from "../src/card.js";
import { CONSTANTS, parseParams } from "../src/utils.js";
import { trophyOverrides } from "../src/common/themeRegistry.js";
import { Error400 } from "../src/error_page.js";
import { staticRenderRegeneration } from "../src/StaticRenderRegeneration/index.js";
import { GithubRepositoryService } from "../src/Repository/GithubRepository.js";
import { GithubApiService } from "../src/Services/GithubApiService.js";
import { ServiceError } from "../src/Types/index.js";
import { ErrorPage } from "../src/pages/Error.js";
import { cacheProvider } from "../src/config/cache.js";

const serviceProvider = new GithubApiService();
const client = new GithubRepositoryService(serviceProvider).repository;

const edgeCacheHeader = `public, s-maxage=${CONSTANTS.CDN_CACHE_MAX_AGE}, stale-while-revalidate=86400, stale-if-error=86400`;
const cacheControlHeader = edgeCacheHeader.replace(
  "public, ",
  "public, max-age=0, ",
);

const defaultHeaders = new Headers({
  "Content-Type": "image/svg+xml",
  "Cache-Control": cacheControlHeader,
  "CDN-Cache-Control": edgeCacheHeader,
  "Vercel-CDN-Cache-Control": edgeCacheHeader,
});

const noCacheHeaders = new Headers({
  "Content-Type": "text/html",
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
  Pragma: "no-cache",
  Expires: "0",
});

/**
 * Render the GitHub trophy SVG for the supplied request.
 * @param {Request} req Incoming request.
 * @returns {Promise<Response>} Rendered SVG or error response.
 */
async function app(req) {
  const params = parseParams(req);
  const username = params.get("username");
  const row = params.getNumberValue("row", CONSTANTS.DEFAULT_MAX_ROW);
  const column = params.getNumberValue("column", CONSTANTS.DEFAULT_MAX_COLUMN);
  const themeParam = params.getStringValue("theme", "default");

  if (username === null) {
    const [base] = req.url.split("?");
    const error = new Error400(
      `<section>
      <div>
        <h2>"username" is a required query parameter</h2>
        <p>The URL should look like
        <div>
          <p id="base-show">${base}?username=USERNAME</p>
          <button>Copy Base Url</button>
          <span id="temporary-span"></span>
        </div>where
        <code>USERNAME</code> is <em>your GitHub username.</em>
      </div>
      <div>
        <h2>You can use this form: </h2>
        <p>Enter your username and click "Get Trophies"</p>
        <form action="${base}" method="get">
          <label for="username">GitHub Username</label>
          <input type="text" name="username" id="username" placeholder="Ex. gabriel-logan" required>
          <label for="theme">Theme (Optional)</label>
          <input type="text" name="theme" id="theme" placeholder="Ex. onedark" value="light">
          <text>
            See all the available themes
            <a href="https://github.com/ryo-ma/github-profile-trophy?tab=readme-ov-file#apply-theme" target="_blank">here</a>
          </text>
          <br>
          <button type="submit">Get Trophies</button>
        </form>
        <a class="button-link" href="/README.md" target="_blank" rel="noopener noreferrer">Open README.md</a>
      </div>
      <script>
        const button = document.querySelector("button");
        const input = document.querySelector("input");
        const temporarySpan = document.querySelector("#temporary-span");

        button.addEventListener("click", () => {
          navigator.clipboard.writeText(document.querySelector("#base-show").textContent);
          temporarySpan.textContent = "Copied!";
          setTimeout(() => {
            temporarySpan.textContent = "";
          }, 1500);
        });
      </script>
    </section>`,
    );

    return new Response(error.render(), {
      status: error.status,
      headers: noCacheHeaders,
    });
  }

  const theme = trophyOverrides(
    themeParam,
    Object.fromEntries(
      [
        "title_color",
        "text_color",
        "icon_color",
        "ring_color",
        "bg_color",
        "border_color",
        "border_radius",
      ].map((key) => [key, params.get(key)]),
    ),
  );

  const marginWidth = params.getNumberValue(
    "margin-w",
    CONSTANTS.DEFAULT_MARGIN_W,
  );
  const paddingHeight = params.getNumberValue(
    "margin-h",
    CONSTANTS.DEFAULT_MARGIN_H,
  );
  const noBackground = params.getBooleanValue(
    "no-bg",
    CONSTANTS.DEFAULT_NO_BACKGROUND,
  );
  const noFrame =
    params.getBooleanValue("no-frame", CONSTANTS.DEFAULT_NO_FRAME) ||
    params.getBooleanValue("hide_border", false);
  const titles = params
    .getAll("title")
    .flatMap((value) => value.split(","))
    .map((value) => value.trim());
  const ranks = params
    .getAll("rank")
    .flatMap((value) => value.split(","))
    .map((value) => value.trim());

  const userKeyCache = ["v2", username].join("-");
  const userInfoCached = (await cacheProvider.get(userKeyCache)) || "{}";
  let userInfo = JSON.parse(userInfoCached);
  const hasCache = Boolean(Object.keys(userInfo).length);

  if (!hasCache) {
    const userResponseInfo = await client.requestUserInfo(username);
    if (userResponseInfo instanceof ServiceError) {
      return new Response(ErrorPage({ error: userResponseInfo }).render(), {
        status: userResponseInfo.code,
        headers: noCacheHeaders,
      });
    }
    userInfo = userResponseInfo;
    await cacheProvider.set(userKeyCache, JSON.stringify(userInfo));
  }

  return new Response(
    new Card(
      titles,
      ranks,
      column,
      row,
      CONSTANTS.DEFAULT_PANEL_SIZE,
      marginWidth,
      paddingHeight,
      noBackground,
      noFrame,
    ).render(userInfo, theme),
    {
      headers: defaultHeaders,
    },
  );
}

/**
 * Apply static regeneration and caching to a trophy request.
 * @param {Request} request Incoming request.
 * @returns {Promise<Response>} Cached or freshly rendered response.
 */
async function handleTrophyRequest(request) {
  return await staticRenderRegeneration(
    request,
    {
      revalidate: CONSTANTS.REVALIDATE_TIME,
      headers: defaultHeaders,
    },
    function (req) {
      return app(req);
    },
  );
}

/**
 *
 */
export default async function trophyHandler(req, res) {
  const forwardedProtocol = req.headers["x-forwarded-proto"];
  const protocol = Array.isArray(forwardedProtocol)
    ? forwardedProtocol[0]
    : forwardedProtocol || (req.socket?.encrypted ? "https" : "http");
  const host = req.headers.host || "localhost:9000";
  const requestUrl = new URL(req.url || "/", `${protocol}://${host}`);
  const request = new Request(requestUrl, {
    method: req.method || "GET",
  });
  const response = await handleTrophyRequest(request);

  res.statusCode = response.status;
  response.headers.forEach((value, name) => {
    res.setHeader(name, value);
  });
  res.end(Buffer.from(await response.arrayBuffer()));
}
