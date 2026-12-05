import { guardQuery } from "../src/common/queryGuard.js";
import {
  cacheKey,
  cachedData,
  sendPending,
  validContributions,
} from "../src/common/dataCache.js";
import { getContributionDateRange } from "../src/fetchers/contributions.js";
// @ts-check

import { themes } from "../themes/index.js";
import { renderContributionStatsCard } from "../src/cards/contribution-stats.js";
import { guardAccess } from "../src/common/access.js";
import {
  CACHE_TTL,
  resolveCacheSeconds,
  setDateRangeCacheHeaders,
  setErrorCacheHeaders,
} from "../src/common/cache.js";
import {
  MissingParamError,
  retrieveSecondaryMessage,
} from "../src/common/error.js";
import { parseBoolean } from "../src/common/ops.js";
import { renderError } from "../src/common/render.js";
import { fetchContributions } from "../src/fetchers/contributions.js";
import { isLocaleAvailable } from "../src/translations.js";

const sendError = (res, error, colors, showRepoLink = true) => {
  setErrorCacheHeaders(res);
  return res.send(
    renderError({
      message:
        error instanceof Error ? error.message : "An unknown error occurred",
      secondaryMessage:
        error instanceof Error ? retrieveSecondaryMessage(error) : undefined,
      renderOptions: {
        ...colors,
        show_repo_link: showRepoLink,
      },
    }),
  );
};

const validChoice = (value, choices) =>
  value === undefined || (typeof value === "string" && choices.includes(value));

const contributionStatsCard = async (req, res) => {
  if (!guardQuery(req, res)) {
    return undefined;
  }
  const requestTime = new Date();
  const {
    username,
    year,
    layout,
    title,
    custom_title,
    theme,
    title_color,
    text_color,
    icon_color,
    bg_color,
    border_color,
    hide_border,
    hide_title,
    border_radius,
    width,
    locale,
    cache_seconds,
  } = req.query;

  res.setHeader("Content-Type", "image/svg+xml");

  const safeTheme =
    typeof theme === "string" && Object.hasOwn(themes, theme)
      ? theme
      : "default";
  const colors = {
    title_color,
    text_color,
    icon_color,
    bg_color,
    border_color,
    theme: safeTheme,
  };

  const access = guardAccess({
    res,
    id: username,
    type: "username",
    colors,
  });
  if (!access.isPassed) {
    return access.result;
  }

  if (!validChoice(layout, ["cards", "card", "donut"])) {
    return sendError(res, new Error("Incorrect layout input"), colors);
  }

  if (year !== undefined && !/^\d{4}$/.test(String(year))) {
    return sendError(
      res,
      new Error("Year must be a four-digit calendar year"),
      colors,
    );
  }

  if (locale && !isLocaleAvailable(locale)) {
    return sendError(res, new Error("Language not found"), colors);
  }

  try {
    // Keep this card on the same default calendar-year range as /api/contributions.
    // Callers can still request a different year explicitly with ?year=YYYY.
    const selectedYear =
      year === undefined ? String(requestTime.getUTCFullYear()) : year;
    const options = {
      year: selectedYear,
      now: requestTime,
      validateAccountCreationYear: true,
    };
    const cacheSeconds = resolveCacheSeconds({
      requested: parseInt(cache_seconds, 10),
      def: CACHE_TTL.STATS_CARD.DEFAULT,
      min: CACHE_TTL.STATS_CARD.MIN,
      max: CACHE_TTL.STATS_CARD.MAX,
    });
    const range = getContributionDateRange(options);
    const result = await cachedData({
      key: cacheKey("contributions", [
        username,
        range.rangeKind,
        range.fromDate,
        range.toDate,
        requestTime.toISOString().slice(0, 10),
      ]),
      ttl: cacheSeconds,
      load: () => fetchContributions(username, options),
      validate: validContributions,
      head: req.method === "HEAD",
    });
    if (result.state === "pending") {
      return sendPending(
        res,
        custom_title || title || "Contribution Stats",
        colors,
      );
    }
    const data = result.data;
    const svg = renderContributionStatsCard(data, {
      layout: layout === "donut" ? "donut" : "cards",
      custom_title: custom_title || title,
      theme: safeTheme,
      title_color,
      text_color,
      icon_color,
      bg_color,
      border_color,
      hide_border: parseBoolean(hide_border),
      hide_title: parseBoolean(hide_title),
      border_radius: parseFloat(border_radius),
      width: parseInt(width, 10),
      locale: locale ? locale.toLowerCase() : null,
    });
    setDateRangeCacheHeaders(res, cacheSeconds, requestTime);
    return res.send(svg);
  } catch (error) {
    return sendError(res, error, colors, !(error instanceof MissingParamError));
  }
};

export { contributionStatsCard };
export default contributionStatsCard;
