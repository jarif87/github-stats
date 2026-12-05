import {
  cacheKey,
  cachedData,
  sendPending,
  validContributions,
} from "../src/common/dataCache.js";
import { getContributionDateRange } from "../src/fetchers/contributions.js";
import {
  contributionThemeNames,
  resolveContributionColors,
} from "../src/common/themeAdapter.js";
import { CONTRIBUTION_OPTIONS } from "../src/common/contributionOptions.js";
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
import { renderContributionsCard } from "../src/cards/contributions.js";
import { isLocaleAvailable } from "../src/translations.js";

const singleString = (value) =>
  typeof value === "string" ? value : value === undefined ? undefined : null;

const parseNumber = (value) => {
  if (typeof value !== "string" || !/^-?(?:\d+\.?\d*|\.\d+)$/.test(value)) {
    return undefined;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

const errorRenderColors = (colors) => ({
  title_color: colors.titleColor.slice(1),
  text_color: colors.textColor.slice(1),
  bg_color: Array.isArray(colors.bgColor)
    ? colors.bgColor.join(",")
    : colors.bgColor.slice(1),
  border_color: colors.borderColor.slice(1),
  theme: CONTRIBUTION_OPTIONS.theme.default,
});

const sendError = (res, error, colors, showRepoLink = true) => {
  setErrorCacheHeaders(res);
  return res.send(
    renderError({
      message:
        error instanceof Error ? error.message : "An unknown error occurred",
      secondaryMessage:
        error instanceof Error ? retrieveSecondaryMessage(error) : undefined,
      renderOptions: {
        ...errorRenderColors(colors),
        show_repo_link: showRepoLink,
      },
    }),
  );
};

const validChoice = (value, choices) =>
  value === undefined || (typeof value === "string" && choices.includes(value));

const contributionsCard = async (req, res) => {
  const requestTime = new Date();
  const query = req.query || {};
  const values = {
    username: singleString(query.username),
    design: singleString(query.design),
    snake_length: singleString(query.snake_length),
    snake_color: singleString(query.snake_color),
    snake_speed: singleString(query.snake_speed),
    snake_head_color: singleString(query.snake_head_color),
    helix_turns: singleString(query.helix_turns),
    rotation_speed: singleString(query.rotation_speed),
    helix_radius: singleString(query.helix_radius),
    helix_direction: singleString(query.helix_direction),

    range: singleString(query.range),
    year: singleString(query.year),
    from: singleString(query.from),
    to: singleString(query.to),
    layout: singleString(query.layout),
    line_by: singleString(query.line_by),
    palette: singleString(query.palette),
    cell_colors: singleString(query.cell_colors),
    line_color: singleString(query.line_color),
    line_color2: singleString(query.line_color2),
    line_width: singleString(query.line_width),
    line_opacity: singleString(query.line_opacity),
    hide_line: singleString(query.hide_line),
    hide_dots: singleString(query.hide_dots),
    cell_radius: singleString(query.cell_radius),
    cell_gap: singleString(query.cell_gap),
    hide_title: singleString(query.hide_title),
    hide_total: singleString(query.hide_total),
    hide_legend: singleString(query.hide_legend),
    hide_month_labels: singleString(query.hide_month_labels),
    hide_weekday_labels: singleString(query.hide_weekday_labels),
    week_start: singleString(query.week_start),
    custom_title: singleString(query.custom_title),
    width: singleString(query.width),
    animate: singleString(query.animate),
    show_stats: singleString(query.show_stats),
    title_color: singleString(query.title_color),
    text_color: singleString(query.text_color),
    icon_color: singleString(query.icon_color),
    bg_color: singleString(query.bg_color),
    border_color: singleString(query.border_color),
    hide_border: singleString(query.hide_border),
    border_radius: singleString(query.border_radius),
    locale: singleString(query.locale),
    cache_seconds: singleString(query.cache_seconds),
    theme: singleString(query.theme),
  };

  res.setHeader("Content-Type", "image/svg+xml");

  const invalidQueryValue = Object.entries(values).find(
    ([, value]) => value === null,
  );
  if (invalidQueryValue) {
    const colors = resolveContributionColors({
      theme: CONTRIBUTION_OPTIONS.theme.default,
    });
    return sendError(
      res,
      new Error(`Query parameter "${invalidQueryValue[0]}" must appear once.`),
      colors,
    );
  }

  const safeTheme =
    typeof values.theme === "string" &&
    contributionThemeNames.includes(values.theme)
      ? values.theme
      : CONTRIBUTION_OPTIONS.theme.default;
  const colors = resolveContributionColors({
    theme: safeTheme,
    title_color: values.title_color,
    text_color: values.text_color,
    icon_color: values.icon_color,
    bg_color: values.bg_color,
    border_color: values.border_color,
  });
  const errorColors = errorRenderColors(colors);

  if (!values.username) {
    return sendError(res, new MissingParamError(["username"]), colors, false);
  }

  const access = guardAccess({
    res,
    id: values.username,
    type: "username",
    colors: errorColors,
  });
  if (!access.isPassed) {
    return access.result;
  }

  if (values.locale && !isLocaleAvailable(values.locale.toLowerCase())) {
    return sendError(res, new Error("Language not found"), colors);
  }

  if (values.range !== undefined && values.range !== "rolling") {
    return sendError(
      res,
      new Error('Incorrect range input. Use "rolling".'),
      colors,
    );
  }
  if (!validChoice(values.design, ["1", "2", "3", "line", "snake", "helix"])) {
    return sendError(res, new Error("Incorrect design input"), colors);
  }
  if (!validChoice(values.helix_direction, ["forward", "reverse"])) {
    return sendError(res, new Error("Incorrect helix_direction input"), colors);
  }
  if (!validChoice(values.layout, CONTRIBUTION_OPTIONS.layout.allowed)) {
    return sendError(res, new Error("Incorrect layout input"), colors);
  }
  if (!validChoice(values.line_by, CONTRIBUTION_OPTIONS.line_by.allowed)) {
    return sendError(res, new Error("Incorrect line_by input"), colors);
  }
  if (
    !validChoice(values.week_start, CONTRIBUTION_OPTIONS.week_start.allowed)
  ) {
    return sendError(res, new Error("Incorrect week_start input"), colors);
  }

  try {
    const hasDateSelection =
      values.range !== undefined ||
      values.year !== undefined ||
      values.from !== undefined ||
      values.to !== undefined;
    const options = {
      range: values.range,
      year:
        values.year === undefined && !hasDateSelection
          ? String(requestTime.getUTCFullYear())
          : values.year,
      from: values.from,
      to: values.to,
      now: requestTime,
      validateAccountCreationYear: true,
    };
    const cache = CACHE_TTL.CONTRIBUTIONS_CARD;
    const resolved = resolveCacheSeconds({
      requested: parseNumber(values.cache_seconds),
      def: cache.DEFAULT,
      min: cache.MIN,
      max: cache.MAX,
    });
    const range = getContributionDateRange(options);
    const result = await cachedData({
      key: cacheKey("contributions", [
        values.username,
        range.rangeKind,
        range.fromDate,
        range.toDate,
        requestTime.toISOString().slice(0, 10),
      ]),
      ttl: resolved,
      load: () => fetchContributions(values.username, options),
      validate: validContributions,
      head: req.method === "HEAD",
    });
    if (result.state === "pending") {
      return sendPending(
        res,
        values.custom_title || "GitHub Contributions",
        errorRenderColors(colors),
      );
    }
    const data = result.data;
    const svg = renderContributionsCard(data, {
      ...values,
      line_width: parseNumber(values.line_width),
      line_opacity: parseNumber(values.line_opacity),
      cell_radius: parseNumber(values.cell_radius),
      cell_gap: parseNumber(values.cell_gap),
      width: parseNumber(values.width),
      border_radius: parseNumber(values.border_radius),
      hide_line: parseBoolean(values.hide_line),
      hide_dots: parseBoolean(values.hide_dots),
      hide_title: parseBoolean(values.hide_title),
      hide_total: parseBoolean(values.hide_total),
      hide_legend: parseBoolean(values.hide_legend),
      hide_month_labels: parseBoolean(values.hide_month_labels),
      hide_weekday_labels: parseBoolean(values.hide_weekday_labels),
      animate: parseBoolean(values.animate),
      show_stats: parseBoolean(values.show_stats),
      hide_border: parseBoolean(values.hide_border),
      locale: values.locale ? values.locale.toLowerCase() : undefined,
      theme: safeTheme,
    });
    setDateRangeCacheHeaders(res, resolved, requestTime);
    return res.send(svg);
  } catch (error) {
    return sendError(res, error, colors, !(error instanceof MissingParamError));
  }
};

export { contributionsCard };
export default contributionsCard;
