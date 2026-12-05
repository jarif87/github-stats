import { CustomError, MissingParamError } from "../common/error.js";
import { retryer } from "../common/retryer.js";
import {
  CONTRIBUTION_DEFAULT_RANGE_DAYS,
  CONTRIBUTION_MAX_RANGE_DAYS_APART,
} from "../common/contributionOptions.js";

const GRAPHQL_CONTRIBUTIONS_QUERY = `
  query userContributions($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      createdAt
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
              color
            }
          }
        }
      }
    }
  }
`;

const DAY_MS = 86400000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const toDateString = (date) => new Date(date).toISOString().slice(0, 10);

const parseDate = (value, label) => {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
    throw new Error(`${label} must use YYYY-MM-DD format.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || toDateString(date) !== value) {
    throw new Error(`${label} is not a valid calendar date.`);
  }
  return date;
};

const addDays = (dateString, amount) => {
  const date = parseDate(dateString, "Date");
  date.setUTCDate(date.getUTCDate() + amount);
  return toDateString(date);
};

const dateDifference = (start, end) =>
  Math.round(
    (parseDate(end, "to").getTime() - parseDate(start, "from").getTime()) /
      DAY_MS,
  );

const getContributionDateRange = ({
  year,
  range,
  from,
  to,
  now = new Date(),
  accountCreatedAt,
} = {}) => {
  const current = new Date(now);
  if (!Number.isFinite(current.getTime())) {
    throw new Error("The current UTC date is invalid.");
  }
  const today = toDateString(current);
  const currentYear = current.getUTCFullYear();
  const hasYear = year !== undefined && year !== null;
  const hasRange = range !== undefined && range !== null && range !== "";

  if (hasRange && range !== "rolling") {
    throw new Error('The range parameter only accepts "rolling".');
  }

  if (hasRange && (hasYear || from !== undefined || to !== undefined)) {
    throw new Error("Use range=rolling separately from year or from/to.");
  }

  if (hasYear) {
    if (from !== undefined || to !== undefined) {
      throw new Error("Use either year or from/to, not both.");
    }
    const yearText = String(year);
    if (!/^\d{4}$/.test(yearText)) {
      throw new Error("Year must be a four-digit calendar year.");
    }
    const selectedYear = Number(yearText);
    if (selectedYear > currentYear) {
      throw new Error("Year cannot be in the future.");
    }
    if (accountCreatedAt) {
      const createdAt = new Date(accountCreatedAt);
      if (
        !Number.isFinite(createdAt.getTime()) ||
        selectedYear < createdAt.getUTCFullYear()
      ) {
        throw new Error(
          "Year cannot be earlier than the GitHub account creation year.",
        );
      }
    }
    const fromDate = `${yearText}-01-01`;
    const toDate = selectedYear === currentYear ? today : `${yearText}-12-31`;
    return {
      year: selectedYear,
      rangeKind: "year",
      fromDate,
      toDate,
      from: `${fromDate}T00:00:00Z`,
      to:
        selectedYear === currentYear
          ? current.toISOString()
          : `${toDate}T23:59:59Z`,
    };
  }

  if (from !== undefined || to !== undefined) {
    if (from === undefined || to === undefined) {
      throw new Error("Both from and to are required for a custom date range.");
    }
    parseDate(from, "from");
    parseDate(to, "to");
    if (to < from) {
      throw new Error("The to date must be on or after the from date.");
    }
    if (to > today) {
      throw new Error("The to date cannot be in the future.");
    }
    if (dateDifference(from, to) > CONTRIBUTION_MAX_RANGE_DAYS_APART) {
      throw new Error(
        `A custom range cannot exceed ${CONTRIBUTION_MAX_RANGE_DAYS_APART + 1} days.`,
      );
    }
    return {
      year: Number(to.slice(0, 4)),
      rangeKind: "custom",
      fromDate: from,
      toDate: to,
      from: `${from}T00:00:00Z`,
      to: to === today ? current.toISOString() : `${to}T23:59:59Z`,
    };
  }

  if (hasRange) {
    const fromDate = addDays(today, -(CONTRIBUTION_DEFAULT_RANGE_DAYS - 1));
    return {
      year: currentYear,
      rangeKind: "rolling",
      fromDate,
      toDate: today,
      from: `${fromDate}T00:00:00Z`,
      to: current.toISOString(),
    };
  }

  const fromDate = `${currentYear}-01-01`;
  return {
    year: currentYear,
    rangeKind: "year",
    fromDate,
    toDate: today,
    from: `${fromDate}T00:00:00Z`,
    to: current.toISOString(),
  };
};

const normalizeContributionDays = (days = []) => {
  const normalized = new Map();
  for (const day of days) {
    if (!day || typeof day.date !== "string" || !DATE_PATTERN.test(day.date)) {
      continue;
    }
    let parsed;
    try {
      parsed = parseDate(day.date, "Contribution date");
    } catch {
      continue;
    }
    const count = Number(day.contributionCount);
    const weekday = Number(day.weekday);
    normalized.set(day.date, {
      date: toDateString(parsed),
      contributionCount:
        Number.isFinite(count) && count > 0 ? Math.floor(count) : 0,
      weekday:
        Number.isInteger(weekday) && weekday >= 0 && weekday <= 6
          ? weekday
          : parsed.getUTCDay(),
      color: typeof day.color === "string" ? day.color : undefined,
    });
  }
  return [...normalized.values()].sort((a, b) => a.date.localeCompare(b.date));
};

const fillContributionDays = (days, fromDate, toDate) => {
  const dayMap = new Map(days.map((day) => [day.date, day]));
  const result = [];
  for (let date = fromDate; date <= toDate; date = addDays(date, 1)) {
    const existing = dayMap.get(date);
    result.push(
      existing || {
        date,
        contributionCount: 0,
        weekday: parseDate(date, "Contribution date").getUTCDay(),
        color: undefined,
      },
    );
  }
  return result;
};

const getWeekStartDate = (dateString, weekStart = "mon") => {
  const date = parseDate(dateString, "Contribution date");
  const weekday = date.getUTCDay();
  const offset = weekStart === "sun" ? weekday : (weekday + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return toDateString(date);
};

const computeContributionStats = (
  inputDays,
  { fromDate, toDate, totalContributions, currentDate, weekStart = "mon" } = {},
) => {
  const normalizedDays = normalizeContributionDays(inputDays);
  const firstDate = fromDate || normalizedDays[0]?.date;
  const lastDate = toDate || normalizedDays.at(-1)?.date;
  if (!firstDate || !lastDate) {
    throw new Error(
      "A valid fromDate and toDate are required for an empty range.",
    );
  }
  parseDate(firstDate, "from");
  parseDate(lastDate, "to");
  if (
    lastDate < firstDate ||
    dateDifference(firstDate, lastDate) > CONTRIBUTION_MAX_RANGE_DAYS_APART
  ) {
    throw new Error(
      `The contribution date range cannot exceed ${CONTRIBUTION_MAX_RANGE_DAYS_APART + 1} days.`,
    );
  }

  const days = fillContributionDays(normalizedDays, firstDate, lastDate);
  const activeDays = days.filter((day) => day.contributionCount > 0);
  const sumOfDailyContributions = days.reduce(
    (sum, day) => sum + day.contributionCount,
    0,
  );
  const suppliedTotal = Number(totalContributions);
  const total =
    totalContributions !== undefined &&
    Number.isFinite(suppliedTotal) &&
    suppliedTotal >= 0
      ? suppliedTotal
      : sumOfDailyContributions;
  const busiest = activeDays.reduce(
    (current, day) =>
      !current || day.contributionCount > current.contributionCount
        ? day
        : current,
    null,
  );
  const busiestDay = busiest
    ? {
        date: busiest.date,
        contributionCount: busiest.contributionCount,
        weekday: busiest.weekday,
      }
    : null;

  let longestStreak = 0;
  let longestStreakStart = null;
  let longestStreakEnd = null;
  let runningStreak = 0;
  let runningStreakStart = null;
  let previousDate = null;

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (previousDate && addDays(previousDate, 1) === day.date) {
        runningStreak += 1;
      } else {
        runningStreak = 1;
        runningStreakStart = day.date;
      }
      if (runningStreak > longestStreak) {
        longestStreak = runningStreak;
        longestStreakStart = runningStreakStart;
        longestStreakEnd = day.date;
      }
      previousDate = day.date;
    } else {
      runningStreak = 0;
      runningStreakStart = null;
      previousDate = null;
    }
  }

  const today = currentDate
    ? toDateString(parseDate(currentDate, "currentDate"))
    : lastDate;
  const contributionMap = new Map(
    days.map((day) => [day.date, day.contributionCount]),
  );
  const todayCount = contributionMap.get(today) || 0;
  const currentAnchor = todayCount > 0 ? today : addDays(today, -1);
  let currentStreak = 0;
  let currentStreakStart = null;
  for (
    let date = currentAnchor;
    date >= firstDate &&
    date <= lastDate &&
    (contributionMap.get(date) || 0) > 0;
    date = addDays(date, -1)
  ) {
    currentStreak += 1;
    currentStreakStart = date;
  }
  const currentStreakEnd = currentStreak > 0 ? currentAnchor : null;

  const monthMap = new Map();
  for (const day of days) {
    const monthKey = day.date.slice(0, 7);
    const month = monthMap.get(monthKey) || {
      key: monthKey,
      year: Number(monthKey.slice(0, 4)),
      month: Number(monthKey.slice(5, 7)) - 1,
      total: 0,
    };
    month.total += day.contributionCount;
    monthMap.set(monthKey, month);
  }
  const months = [...monthMap.values()];

  const weekMap = new Map();
  for (const day of days) {
    const start = getWeekStartDate(day.date, weekStart);
    const week = weekMap.get(start) || {
      start,
      total: 0,
      days: [],
    };
    week.total += day.contributionCount;
    week.days.push(day);
    weekMap.set(start, week);
  }

  return {
    days,
    totalContributions: total,
    currentStreak,
    currentStreakStart,
    currentStreakEnd,
    longestStreak,
    longestStreakStart,
    longestStreakEnd,
    busiestDay,
    activeDays: activeDays.length,
    averagePerActiveDay: activeDays.length ? total / activeDays.length : 0,
    months,
    weeks: [...weekMap.values()].sort((a, b) => a.start.localeCompare(b.start)),
    fromDate: firstDate,
    toDate: lastDate,
  };
};

const fetcher = async (variables, token) => {
  const { request } = await import("../common/http.js");
  return request(
    {
      query: GRAPHQL_CONTRIBUTIONS_QUERY,
      variables,
    },
    {
      Authorization: `bearer ${token}`,
    },
  );
};

const fetchContributions = async (username, options = {}) => {
  if (!username || typeof username !== "string") {
    throw new MissingParamError(["username"]);
  }
  const normalizedOptions =
    typeof options === "object" && options !== null
      ? options
      : { year: options };
  const now = normalizedOptions.now || new Date();
  const hasDateSelection =
    (normalizedOptions.year !== undefined &&
      normalizedOptions.year !== null &&
      normalizedOptions.year !== "") ||
    (normalizedOptions.range !== undefined &&
      normalizedOptions.range !== null &&
      normalizedOptions.range !== "") ||
    normalizedOptions.from !== undefined ||
    normalizedOptions.to !== undefined;
  const range = getContributionDateRange({
    year: normalizedOptions.year,
    range:
      normalizedOptions.range || (hasDateSelection ? undefined : "rolling"),
    from: normalizedOptions.from,
    to: normalizedOptions.to,
    now,
  });
  const response = await retryer(fetcher, {
    login: username,
    from: range.from,
    to: range.to,
  });
  const responseMessage = String(response?.data?.message || "");
  if (response?.status === 429 || /rate.?limit/i.test(responseMessage)) {
    throw new CustomError(
      "GitHub API rate limit exceeded.",
      CustomError.MAX_RETRY,
    );
  }
  if (
    response?.status === 403 ||
    /resource not accessible|forbidden/i.test(responseMessage)
  ) {
    throw new CustomError(
      "GitHub denied access to contribution data for this token.",
      CustomError.GRAPHQL_ERROR,
    );
  }
  if (response?.status === 404) {
    throw new CustomError("Could not fetch user.", CustomError.USER_NOT_FOUND);
  }

  const errors = response?.data?.errors;

  if (Array.isArray(errors) && errors.length > 0) {
    const errorMessages = errors
      .map((error) => String(error?.message || ""))
      .join(" ");
    const errorTypes = errors.map((error) => String(error?.type || ""));
    if (
      errorTypes.includes("RATE_LIMITED") ||
      /rate.?limit/i.test(errorMessages)
    ) {
      throw new CustomError(
        "GitHub API rate limit exceeded.",
        CustomError.MAX_RETRY,
      );
    }
    if (
      errorTypes.includes("FORBIDDEN") ||
      /resource not accessible|forbidden/i.test(errorMessages)
    ) {
      throw new CustomError(
        "GitHub denied access to contribution data for this token.",
        CustomError.GRAPHQL_ERROR,
      );
    }
    if (
      errorTypes.includes("NOT_FOUND") ||
      /could not resolve to a user/i.test(errorMessages)
    ) {
      throw new CustomError(
        errors[0].message || "Could not fetch user.",
        CustomError.USER_NOT_FOUND,
      );
    }
    throw new CustomError(
      errors[0].message || "Unable to retrieve contribution data.",
      CustomError.GRAPHQL_ERROR,
    );
  }

  const user = response?.data?.data?.user;
  if (!user) {
    throw new CustomError("Could not fetch user.", CustomError.USER_NOT_FOUND);
  }
  if (
    normalizedOptions.validateAccountCreationYear &&
    range.rangeKind === "year"
  ) {
    const createdAt = new Date(user.createdAt);
    if (!Number.isFinite(createdAt.getTime())) {
      throw new Error("GitHub did not return a valid account creation date.");
    }
    if (range.year < createdAt.getUTCFullYear()) {
      throw new Error(
        "The selected year is earlier than the GitHub account creation year.",
      );
    }
  }
  const calendar = user.contributionsCollection?.contributionCalendar;
  if (!calendar || !Array.isArray(calendar.weeks)) {
    throw new Error(
      "No contribution calendar was returned for this date range.",
    );
  }

  const days = calendar.weeks.flatMap((week) => week.contributionDays || []);
  const stats = computeContributionStats(days, {
    fromDate: range.fromDate,
    toDate: range.toDate,
    totalContributions: calendar.totalContributions,
    currentDate: toDateString(now),
  });

  return {
    username: user.login || username,
    year: range.year,
    rangeKind: range.rangeKind,
    ...stats,
  };
};

export {
  GRAPHQL_CONTRIBUTIONS_QUERY,
  addDays,
  computeContributionStats,
  dateDifference,
  fillContributionDays,
  fetchContributions,
  getContributionDateRange,
  normalizeContributionDays,
  parseDate,
};

export default fetchContributions;
