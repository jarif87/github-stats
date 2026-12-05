/**
 * Resolve the calendar year used for the GitHub Stats commits metric.
 *
 * @param {string|number|undefined|null} value Requested calendar year.
 * @param {Date} [now] Reference time; current UTC year is used by default.
 * @returns {number} Selected UTC calendar year.
 */
const resolveStatsYear = (value, now = new Date()) => {
  const currentYear = now.getUTCFullYear();
  if (value === undefined || value === null) {
    return currentYear;
  }

  const yearText = String(value);
  const year = Number(yearText);
  if (
    !/^\d{4}$/.test(yearText) ||
    !Number.isInteger(year) ||
    year < 1 ||
    year > currentYear
  ) {
    throw new Error("Invalid commits_year");
  }
  return year;
};

/**
 * Return the UTC GraphQL boundaries for the selected commits year.
 *
 * @param {number} year Selected calendar year.
 * @param {Date} [now] Reference time; current time is used by default.
 * @returns {{ from: string, to: string }} UTC ISO boundaries.
 */
const statsYearBounds = (year, now = new Date()) => ({
  from: `${String(year).padStart(4, "0")}-01-01T00:00:00Z`,
  to:
    year === now.getUTCFullYear()
      ? now.toISOString()
      : `${year}-12-31T23:59:59Z`,
});

export { resolveStatsYear, statsYearBounds };
