import { renderSnake, renderHelix } from "./contributionAnimations.js";
import {
  getPalette,
  palettes,
  parseCellColors,
  sanitizeHexColor,
} from "../common/palettes.js";
import { resolveContributionColors } from "../common/themeAdapter.js";
import { CONTRIBUTION_OPTIONS } from "../common/contributionOptions.js";

const DAY_MS = 86400000;
const clamp = (value, min, max, fallback) => {
  const number = Number(value);
  return Number.isFinite(number)
    ? Math.min(max, Math.max(min, number))
    : fallback;
};

const asBoolean = (value, fallback) => {
  if (value === true || value === "true") {
    return true;
  }
  if (value === false || value === "false") {
    return false;
  }
  return fallback;
};

const escapeXml = (value) => {
  const safeText = [...String(value ?? "")]
    .filter((character) => {
      const codePoint = character.codePointAt(0);
      return (
        codePoint === 9 ||
        codePoint === 10 ||
        codePoint === 13 ||
        (codePoint >= 32 &&
          codePoint <= 55295 &&
          codePoint !== 65534 &&
          codePoint !== 65535) ||
        (codePoint >= 57344 && codePoint <= 65533) ||
        (codePoint >= 65536 && codePoint <= 1114111)
      );
    })
    .join("");
  return safeText.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&apos;",
    };
    return entities[character];
  });
};

const getLocale = (locale) => {
  const aliases = {
    cn: "zh-CN",
    "zh-tw": "zh-TW",
    kr: "ko",
    np: "ne",
  };
  const candidate =
    typeof locale === "string"
      ? aliases[locale.toLowerCase()] || locale
      : CONTRIBUTION_OPTIONS.locale.default;
  try {
    new Intl.DateTimeFormat(candidate);
    return candidate;
  } catch {
    return "en";
  }
};

const parseDate = (dateString) => new Date(`${dateString}T00:00:00.000Z`);

const formatDate = (dateString, locale, options = {}) =>
  new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    ...options,
  }).format(parseDate(dateString));

const getMonthYear = (dateString, locale) =>
  formatDate(dateString, locale, { month: "short", year: "numeric" });

const getDateRangeTitle = (data, locale) => {
  if (data.rangeKind === "year") {
    return `${data.year} Contributions`;
  }
  return `Contributions: ${getMonthYear(data.fromDate, locale)} – ${getMonthYear(data.toDate, locale)}`;
};

const getWeekdayIndex = (dateString, weekStart) => {
  const weekday = parseDate(dateString).getUTCDay();
  return weekStart === "sun" ? weekday : (weekday + 6) % 7;
};

const getWeekdayLabels = (locale, weekStart, referenceDate) => {
  const reference = parseDate(referenceDate);
  const weekday = reference.getUTCDay();
  const offset = weekStart === "sun" ? weekday : (weekday + 6) % 7;
  const firstDate = new Date(reference);
  firstDate.setUTCDate(firstDate.getUTCDate() - offset);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(firstDate);
    date.setUTCDate(date.getUTCDate() + index);
    return new Intl.DateTimeFormat(locale, {
      weekday: "short",
      timeZone: "UTC",
    })
      .format(date)
      .toUpperCase();
  });
};

const getLevel = (count, maximum) => {
  if (count <= 0 || maximum <= 0) {
    return 0;
  }
  const ratio = count / maximum;
  if (ratio <= 0.25) {
    return 1;
  }
  if (ratio <= 0.5) {
    return 2;
  }
  if (ratio <= 0.75) {
    return 3;
  }
  return 4;
};

const getMaxContribution = (days) =>
  days.reduce(
    (maximum, day) => Math.max(maximum, Number(day.contributionCount) || 0),
    0,
  );

const smoothVerticalPath = (points) => {
  if (!points.length) {
    return "";
  }
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`;
  }
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[Math.max(0, index - 1)];
    const current = points[index];
    const next = points[index + 1];
    const following = points[Math.min(points.length - 1, index + 2)];
    const minimumX = Math.min(current.x, next.x);
    const maximumX = Math.max(current.x, next.x);
    const control1X = Math.min(
      maximumX,
      Math.max(minimumX, current.x + (next.x - previous.x) / 6),
    );
    const control2X = Math.min(
      maximumX,
      Math.max(minimumX, next.x - (following.x - current.x) / 6),
    );
    const deltaY = next.y - current.y;
    path += ` C ${control1X} ${current.y + deltaY / 3}, ${control2X} ${next.y - deltaY / 3}, ${next.x} ${next.y}`;
  }
  return path;
};

const smoothHorizontalPath = (points) => {
  if (!points.length) {
    return "";
  }
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`;
  }
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[Math.max(0, index - 1)];
    const current = points[index];
    const next = points[index + 1];
    const following = points[Math.min(points.length - 1, index + 2)];
    const deltaX = next.x - current.x;
    const minimumY = Math.min(current.y, next.y);
    const maximumY = Math.max(current.y, next.y);
    const control1Y = Math.min(
      maximumY,
      Math.max(minimumY, current.y + (next.y - previous.y) / 6),
    );
    const control2Y = Math.min(
      maximumY,
      Math.max(minimumY, next.y - (following.y - current.y) / 6),
    );
    path += ` C ${current.x + deltaX / 3} ${control1Y}, ${next.x - deltaX / 3} ${control2Y}, ${next.x} ${next.y}`;
  }
  return path;
};

const getMonthKey = (dateString) => dateString.slice(0, 7);

const createVerticalMonth = (year, monthIndex, weekStart, toDate) => {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const firstWeekday =
    weekStart === "sun" ? firstDay.getUTCDay() : (firstDay.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const key = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
  return {
    key,
    year,
    month: monthIndex,
    total: 0,
    slotCount: Math.ceil((firstWeekday + daysInMonth) / 7),
    future: `${key}-01` > toDate,
  };
};

const getVerticalMonthData = (
  days,
  weekStart,
  displayYear,
  toDate = days.at(-1)?.date,
) => {
  const monthMap = new Map();
  const cells = new Map();

  if (Number.isInteger(displayYear)) {
    const yearStart = new Date(Date.UTC(displayYear, 0, 1));
    const nextYear = new Date(Date.UTC(displayYear + 1, 0, 1));
    for (
      const monthDate = new Date(yearStart);
      monthDate < nextYear;
      monthDate.setUTCMonth(monthDate.getUTCMonth() + 1)
    ) {
      const month = createVerticalMonth(
        monthDate.getUTCFullYear(),
        monthDate.getUTCMonth(),
        weekStart,
        toDate,
      );
      monthMap.set(month.key, month);
    }
  }

  for (const day of days) {
    const date = parseDate(day.date);
    const monthKey = getMonthKey(day.date);
    const month =
      monthMap.get(monthKey) ||
      createVerticalMonth(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        weekStart,
        toDate,
      );
    const weekday = getWeekdayIndex(day.date, weekStart);
    const firstDay = new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1),
    );
    const firstWeekday =
      weekStart === "sun"
        ? firstDay.getUTCDay()
        : (firstDay.getUTCDay() + 6) % 7;
    const weekSlot = Math.floor((date.getUTCDate() - 1 + firstWeekday) / 7);
    const key = `${monthKey}-${weekday}-${weekSlot}`;
    const cell = cells.get(key) || {
      monthKey,
      weekday,
      weekSlot,
      count: 0,
      dates: [],
      future: false,
    };
    cell.count += Number(day.contributionCount) || 0;
    cell.dates.push(day.date);
    cells.set(key, cell);
    month.total += Number(day.contributionCount) || 0;
    month.slotCount = Math.max(month.slotCount, weekSlot + 1);
    monthMap.set(monthKey, month);
  }

  for (const month of monthMap.values()) {
    if (!month.future) {
      continue;
    }
    const firstDay = new Date(Date.UTC(month.year, month.month, 1));
    const daysInMonth = new Date(
      Date.UTC(month.year, month.month + 1, 0),
    ).getUTCDate();
    const firstWeekday =
      weekStart === "sun"
        ? firstDay.getUTCDay()
        : (firstDay.getUTCDay() + 6) % 7;
    for (let dayOfMonth = 1; dayOfMonth <= daysInMonth; dayOfMonth += 1) {
      const date = new Date(Date.UTC(month.year, month.month, dayOfMonth));
      const weekday = getWeekdayIndex(
        date.toISOString().slice(0, 10),
        weekStart,
      );
      const weekSlot = Math.floor((dayOfMonth - 1 + firstWeekday) / 7);
      const key = `${month.key}-${weekday}-${weekSlot}`;
      if (!cells.has(key)) {
        cells.set(key, {
          monthKey: month.key,
          weekday,
          weekSlot,
          count: 0,
          dates: [],
          future: true,
        });
      }
    }
  }

  const monthTotals = [...monthMap.values()];
  const monthIndexes = new Map(
    monthTotals.map((month, index) => [month.key, index]),
  );
  return {
    monthTotals,
    cells: [...cells.values()].map((cell) => ({
      ...cell,
      month: monthIndexes.get(cell.monthKey),
    })),
  };
};

const getWeekStartDate = (dateString, weekStart) => {
  const date = parseDate(dateString);
  const weekday = date.getUTCDay();
  const offset = weekStart === "sun" ? weekday : (weekday + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
};

const getClassicWeeks = (days, weekStart) => {
  if (!days.length) {
    return [];
  }
  const start = getWeekStartDate(days[0].date, weekStart);
  const startTime = parseDate(start).getTime();
  const weeks = new Map();
  for (const day of days) {
    const date = parseDate(day.date);
    const dayOffset = Math.floor((date.getTime() - startTime) / DAY_MS);
    const weekIndex = Math.floor(dayOffset / 7);
    const weekday = getWeekdayIndex(day.date, weekStart);
    const week = weeks.get(weekIndex) || {
      index: weekIndex,
      start: getWeekStartDate(day.date, weekStart),
      total: 0,
      days: [],
    };
    week.total += Number(day.contributionCount) || 0;
    week.days.push({ ...day, weekday, weekIndex });
    weeks.set(weekIndex, week);
  }
  return [...weeks.values()].sort((a, b) => a.index - b.index);
};

const getLineColor = (value, palette) =>
  sanitizeHexColor(value) || palette[palette.length - 1];

const renderLine = ({
  points,
  color,
  color2,
  width,
  opacity,
  hideLine,
  hideDots,
  animate,
  pathBuilder,
}) => {
  if (hideLine || points.length === 0) {
    return "";
  }
  const path = pathBuilder(points);
  const stroke = color2 ? "url(#contributionLineGradient)" : color;
  const gradient = color2
    ? `<linearGradient id="contributionLineGradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="${color2}"/></linearGradient>`
    : "";
  const dots = hideDots
    ? ""
    : points
        .map(
          (point) =>
            `<circle class="contribution-line-dot${animate ? " animated-dot" : ""}" cx="${point.x.toFixed(2)}" cy="${point.y.toFixed(2)}" r="2.5" fill="${stroke}" opacity="${opacity}"/>`,
        )
        .join("");
  return `<defs>${gradient}<filter id="contributionLineGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" result="glow"/><feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><path class="contribution-line${animate ? " animated-line" : ""}" d="${path}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${opacity}" filter="url(#contributionLineGlow)"${animate ? ' pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"' : ""}/>${dots}`;
};

const fitTextAttributes = (value, maxWidth, fontSize, minimum = 5) => {
  const safeWidth = Math.max(minimum, maxWidth);
  const estimated = String(value).length * fontSize * 0.57;
  return ` data-fit-width="${safeWidth.toFixed(2)}"${estimated > safeWidth ? ` textLength="${safeWidth.toFixed(2)}" lengthAdjust="spacingAndGlyphs"` : ""}`;
};

const monthLabel = (month, locale, includeYear) => {
  const dateString = `${month.key}-01`;
  return formatDate(dateString, locale, {
    month: "short",
    ...(includeYear ? { year: "2-digit" } : {}),
  }).toUpperCase();
};

const renderVerticalChart = (data, options, palette, lineColor, lineColor2) => {
  const {
    chartTop,
    chartLeft,
    chartWidth,
    locale,
    weekStart,
    cellRadius,
    cellGap,
    lineWidth,
    lineOpacity,
    hideLine,
    hideDots,
    hideMonthLabels,
    hideWeekdayLabels,
    lineBy,
    animate,
  } = options;
  const rowHeight = 30;
  const { monthTotals, cells } = getVerticalMonthData(
    data.days,
    weekStart,
    data.rangeKind === "year" ? data.year : undefined,
    data.toDate,
  );
  const monthCount = monthTotals.length;
  const chartHeight = monthCount * rowHeight;
  const groupWidth = chartWidth / 7;
  const slots = Math.max(1, ...monthTotals.map((month) => month.slotCount));
  const gap = Math.min(
    cellGap,
    Math.max(1, groupWidth / Math.max(slots * 2, 1)),
  );
  const cellWidth = Math.max(
    3,
    Math.min(15, (groupWidth - gap * (slots - 1)) / slots),
  );
  const cellHeight = Math.min(17, rowHeight * 0.62);
  const slotStride = cellWidth + gap;
  const maximum = getMaxContribution(data.days);
  const weekdayLabels = getWeekdayLabels(locale, weekStart, data.fromDate);
  const includesMultipleYears =
    monthTotals.length > 0 &&
    monthTotals[0].year !== monthTotals[monthTotals.length - 1].year;
  const weekdayText = hideWeekdayLabels
    ? ""
    : weekdayLabels
        .map((label, index) => {
          const x = chartLeft + groupWidth * (index + 0.5);
          return `<text class="weekday-label" x="${x.toFixed(2)}" y="${chartTop - 13}" text-anchor="middle"${fitTextAttributes(label, groupWidth - 2, 10)}>${escapeXml(label)}</text>`;
        })
        .join("");
  const monthText = hideMonthLabels
    ? ""
    : monthTotals
        .map((month, index) => {
          const label = monthLabel(month, locale, includesMultipleYears);
          const y = chartTop + index * rowHeight + rowHeight / 2 + 4;
          return `<text class="month-label${month.future ? " future-month-label" : ""}" x="${chartLeft - 12}" y="${y.toFixed(2)}" text-anchor="end"${fitTextAttributes(label, 48, 10)}${month.future ? ' opacity="0.42"' : ""}>${escapeXml(label)}</text>`;
        })
        .join("");
  const cellPositions = new Map();
  const cellSvg = cells
    .map((cell, index) => {
      const groupX = chartLeft + groupWidth * cell.weekday;
      const occupiedWidth = slots * cellWidth + (slots - 1) * gap;
      const offsetX = (groupWidth - occupiedWidth) / 2;
      const x = groupX + offsetX + cell.weekSlot * slotStride;
      const y =
        chartTop + cell.month * rowHeight + (rowHeight - cellHeight) / 2;
      const level = getLevel(cell.count, maximum);
      const cellX = Number(x.toFixed(2));
      const cellY = Number(y.toFixed(2));
      if (!cell.future) {
        for (const date of cell.dates) {
          cellPositions.set(date, {
            x: cellX,
            y: cellY,
            width: cellWidth,
            height: cellHeight,
          });
        }
      }
      const futureClass = cell.future ? " future-cell" : "";
      const dateAttribute = cell.future
        ? ""
        : ` data-date="${escapeXml(cell.dates.join(","))}"`;
      const opacityAttribute = cell.future ? ' fill-opacity="0.28"' : "";
      return `<rect class="contribution-cell${futureClass}${animate ? " animated-cell" : ""}" data-level="${level}" data-count="${cell.count}"${dateAttribute} x="${cellX}" y="${cellY}" width="${cellWidth.toFixed(2)}" height="${cellHeight.toFixed(2)}" rx="${cellRadius}" fill="${palette[level]}"${opacityAttribute}${animate ? ` style="animation-delay:${Math.min(index * 3, 900)}ms"` : ""}/>`;
    })
    .join("");

  let linePoints;
  if (lineBy === "week") {
    const weeks = getClassicWeeks(data.days, weekStart);
    const maxWeek = Math.max(1, ...weeks.map((week) => week.total));
    const monthIndexes = new Map(
      monthTotals.map((month, index) => [month.key, index]),
    );
    linePoints = weeks.map((week) => {
      const midpoint = week.days[Math.floor((week.days.length - 1) / 2)];
      const date = parseDate(midpoint.date);
      const monthKey = getMonthKey(midpoint.date);
      const monthIndex = monthIndexes.get(monthKey) ?? 0;
      const daysInMonth = new Date(
        Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
      ).getUTCDate();
      const y =
        chartTop +
        monthIndex * rowHeight +
        ((date.getUTCDate() - 0.5) / daysInMonth) * rowHeight;
      return {
        x: chartLeft + 8 + (week.total / maxWeek) * (chartWidth - 16),
        y,
      };
    });
  } else {
    const maxMonth = Math.max(1, ...monthTotals.map((month) => month.total));
    linePoints = monthTotals.map((month, index) => ({
      x: chartLeft + 8 + (month.total / maxMonth) * (chartWidth - 16),
      y: chartTop + index * rowHeight + rowHeight / 2,
    }));
  }

  const lineSvg = renderLine({
    points: linePoints,
    color: lineColor,
    color2: lineColor2,
    width: lineWidth,
    opacity: lineOpacity,
    hideLine,
    hideDots,
    animate,
    pathBuilder: smoothVerticalPath,
  });

  return {
    svg: `${weekdayText}${monthText}${cellSvg}${lineSvg}`,
    chartBottom: chartTop + chartHeight,
    chartWidth,
    cellPositions,
  };
};

const renderClassicChart = (data, options, palette, lineColor, lineColor2) => {
  let {
    chartTop,
    chartLeft,
    chartWidth,
    locale,
    weekStart,
    cellRadius,
    cellGap,
    lineWidth,
    lineOpacity,
    hideLine,
    hideDots,
    hideMonthLabels,
    hideWeekdayLabels,
    lineBy,
    animate,
  } = options;
  const weeks = getClassicWeeks(data.days, weekStart);
  const safeGap = Math.min(
    cellGap,
    Math.max(
      1,
      (chartWidth - weeks.length * 4) / Math.max(1, weeks.length - 1),
    ),
  );
  const cellSize = Math.max(
    3,
    Math.min(
      12,
      (chartWidth - safeGap * Math.max(0, weeks.length - 1)) /
        Math.max(1, weeks.length),
    ),
  );
  const stride = cellSize + safeGap;
  chartLeft += (chartWidth - (weeks.length * stride - safeGap)) / 2;
  const chartHeight = 7 * stride - safeGap;
  const maximum = getMaxContribution(data.days);
  const weekdayLabels = getWeekdayLabels(locale, weekStart, data.fromDate);
  const weekdayText = hideWeekdayLabels
    ? ""
    : weekdayLabels
        .map((label, index) => {
          if (index % 2 !== 0) {
            return "";
          }
          const y = chartTop + index * stride + cellSize - 2;
          return `<text class="weekday-label" x="${chartLeft - 10}" y="${y.toFixed(2)}" text-anchor="end"${fitTextAttributes(label, 38, 9)}>${escapeXml(label)}</text>`;
        })
        .join("");
  const monthMap = new Map();
  for (const week of weeks) {
    const visibleMonths = new Set(
      week.days.map((day) => getMonthKey(day.date)),
    );
    for (const key of visibleMonths) {
      if (!monthMap.has(key)) {
        const firstDay = week.days.find((day) => getMonthKey(day.date) === key);
        monthMap.set(key, {
          weekIndex: week.index,
          date: firstDay.date,
        });
      }
    }
  }
  const labelsByWeek = new Map();
  for (const [key, entry] of monthMap) {
    const label = labelsByWeek.get(entry.weekIndex);
    if (label) {
      label.keys.push(key);
    } else {
      labelsByWeek.set(entry.weekIndex, {
        weekIndex: entry.weekIndex,
        date: entry.date,
        keys: [key],
      });
    }
  }
  const multipleYears = data.fromDate.slice(0, 4) !== data.toDate.slice(0, 4);
  const monthEntries = [...labelsByWeek.values()].sort(
    (first, second) => first.weekIndex - second.weekIndex,
  );
  const monthText = hideMonthLabels
    ? ""
    : monthEntries
        .map((entry, index) => {
          const label = entry.keys
            .map((key) =>
              formatDate(`${key}-01`, locale, {
                month: "short",
                ...(multipleYears ? { year: "2-digit" } : {}),
              }).toUpperCase(),
            )
            .join("/");
          const next = monthEntries[index + 1];
          const maxWidth = next
            ? Math.max(18, (next.weekIndex - entry.weekIndex) * stride - 4)
            : Math.max(18, chartWidth - entry.weekIndex * stride);
          return `<text class="month-label" x="${(chartLeft + entry.weekIndex * stride).toFixed(2)}" y="${chartTop - 12}"${fitTextAttributes(label, maxWidth, 9)}>${escapeXml(label)}</text>`;
        })
        .join("");
  const cellPositions = new Map();
  const cellSvg = weeks
    .flatMap((week) =>
      week.days.map((day) => {
        const x = chartLeft + week.index * stride;
        const y = chartTop + day.weekday * stride;
        const level = getLevel(day.contributionCount, maximum);
        cellPositions.set(day.date, {
          x,
          y,
          width: cellSize,
          height: cellSize,
        });
        return `<rect class="contribution-cell${animate ? " animated-cell" : ""}" data-level="${level}" data-count="${day.contributionCount}" data-date="${escapeXml(day.date)}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${cellSize.toFixed(2)}" height="${cellSize.toFixed(2)}" rx="${cellRadius}" fill="${palette[level]}"${animate ? ` style="animation-delay:${Math.min((week.index * 7 + day.weekday) * 2, 900)}ms"` : ""}/>`;
      }),
    )
    .join("");

  const monthTotals = new Map();
  for (const day of data.days) {
    const key = getMonthKey(day.date);
    const month = monthTotals.get(key) || {
      key,
      total: 0,
      xTotal: 0,
      xCount: 0,
    };
    const position = cellPositions.get(day.date);
    month.total += day.contributionCount;
    if (position) {
      month.xTotal += position.x + cellSize / 2;
      month.xCount += 1;
    }
    monthTotals.set(key, month);
  }
  const monthValues = [...monthTotals.values()];
  let linePoints;
  if (lineBy === "week") {
    const maxWeek = Math.max(1, ...weeks.map((week) => week.total));
    linePoints = weeks.map((week) => ({
      x: chartLeft + week.index * stride + cellSize / 2,
      y:
        chartTop +
        chartHeight -
        (week.total / maxWeek) * Math.max(1, chartHeight - 8),
    }));
  } else {
    const maxMonth = Math.max(1, ...monthValues.map((month) => month.total));
    linePoints = monthValues
      .filter((month) => month.xCount > 0)
      .map((month) => ({
        x: month.xTotal / month.xCount,
        y:
          chartTop +
          chartHeight -
          (month.total / maxMonth) * Math.max(1, chartHeight - 8),
      }));
  }
  const lineSvg = renderLine({
    points: linePoints,
    color: lineColor,
    color2: lineColor2,
    width: lineWidth,
    opacity: lineOpacity,
    hideLine,
    hideDots,
    animate,
    pathBuilder: smoothHorizontalPath,
  });
  return {
    svg: `${monthText}${weekdayText}${cellSvg}${lineSvg}`,
    chartBottom: chartTop + chartHeight,
    chartWidth: weeks.length * stride,
    cellPositions,
  };
};

const renderLegend = (palette, y, width, textColor) => {
  const swatchSize = 11;
  const gap = 4;
  const lessWidth = 25;
  const moreWidth = 30;
  const totalWidth =
    lessWidth +
    8 +
    palette.length * swatchSize +
    (palette.length - 1) * gap +
    8 +
    moreWidth;
  const startX = (width - totalWidth) / 2;
  const swatches = palette
    .map(
      (color, index) =>
        `<rect x="${startX + lessWidth + 8 + index * (swatchSize + gap)}" y="${y - 9}" width="${swatchSize}" height="${swatchSize}" rx="2" fill="${color}"/>`,
    )
    .join("");
  const moreX =
    startX +
    lessWidth +
    8 +
    palette.length * swatchSize +
    (palette.length - 1) * gap +
    8;
  return `<g class="legend"><text x="${startX}" y="${y}" fill="${textColor}"${fitTextAttributes("Less", lessWidth, 10)}>Less</text>${swatches}<text x="${moreX}" y="${y}" fill="${textColor}"${fitTextAttributes("More", moreWidth, 10)}>More</text></g>`;
};

const renderStatsStrip = (data, y, width, locale) => {
  const number = new Intl.NumberFormat(locale);
  const stats = [
    ["TOTAL CONTRIBUTIONS", number.format(data.totalContributions)],
    ["CURRENT STREAK", `${number.format(data.currentStreak)} days`],
    ["LONGEST STREAK", `${number.format(data.longestStreak)} days`],
  ];
  const slotWidth = (width - 48) / stats.length;
  return stats
    .map(([label, value], index) => {
      const center = 24 + (index + 0.5) * slotWidth;
      return `<g class="stats-item" transform="translate(${center.toFixed(2)}, ${y})"><text class="stat-label" x="0" y="0" text-anchor="middle"${fitTextAttributes(label, slotWidth - 12, 8)}>${label}</text><text class="stat-value" x="0" y="18" text-anchor="middle"${fitTextAttributes(value, slotWidth - 12, 12)}>${escapeXml(value)}</text></g>`;
    })
    .join("");
};

const renderContributionsCard = (data, options = {}) => {
  const paletteName =
    typeof options.palette === "string" &&
    Object.hasOwn(palettes, options.palette.toLowerCase())
      ? options.palette.toLowerCase()
      : CONTRIBUTION_OPTIONS.palette.default;
  const colors = resolveContributionColors(options);
  const blend = (a, b, t) => {
    const rgb = (hex) => {
      let h = hex.slice(1);
      if (h.length === 3) {
        h = [...h].map((v) => v + v).join("");
      }
      return h
        .slice(0, 6)
        .match(/../g)
        .map((v) => parseInt(v, 16));
    };
    const start = rgb(a),
      end = rgb(b);
    return (
      "#" +
      start
        .map((v, i) =>
          Math.round(v + (end[i] - v) * t)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  };
  const basePalette = options.palette
    ? getPalette(paletteName)
    : [0.13, 0.33, 0.55, 0.78, 1].map((t) =>
        blend(colors.representativeBackground, colors.iconColor, t),
      );
  const palette = parseCellColors(options.cell_colors, basePalette);
  const lineColor = getLineColor(options.line_color, palette);
  const lineColor2 = sanitizeHexColor(options.line_color2);
  const width = Math.round(
    clamp(
      options.width,
      CONTRIBUTION_OPTIONS.width.min,
      CONTRIBUTION_OPTIONS.width.max,
      CONTRIBUTION_OPTIONS.width.default,
    ),
  );
  const layout = CONTRIBUTION_OPTIONS.layout.allowed.includes(options.layout)
    ? options.layout
    : CONTRIBUTION_OPTIONS.layout.default;
  const lineBy = CONTRIBUTION_OPTIONS.line_by.allowed.includes(options.line_by)
    ? options.line_by
    : CONTRIBUTION_OPTIONS.line_by.default;
  const weekStart = CONTRIBUTION_OPTIONS.week_start.allowed.includes(
    options.week_start,
  )
    ? options.week_start
    : CONTRIBUTION_OPTIONS.week_start.default;
  const locale = getLocale(options.locale);
  const hideTitle = asBoolean(
    options.hide_title,
    CONTRIBUTION_OPTIONS.hide_title.default,
  );
  const hideTotal = asBoolean(
    options.hide_total,
    CONTRIBUTION_OPTIONS.hide_total.default,
  );
  const hideLegend = asBoolean(
    options.hide_legend,
    CONTRIBUTION_OPTIONS.hide_legend.default,
  );
  const hideMonthLabels = asBoolean(
    options.hide_month_labels,
    CONTRIBUTION_OPTIONS.hide_month_labels.default,
  );
  const hideWeekdayLabels = asBoolean(
    options.hide_weekday_labels,
    CONTRIBUTION_OPTIONS.hide_weekday_labels.default,
  );
  const hideLine = asBoolean(
    options.hide_line,
    CONTRIBUTION_OPTIONS.hide_line.default,
  );
  const hideDots = asBoolean(
    options.hide_dots,
    CONTRIBUTION_OPTIONS.hide_dots.default,
  );
  const showStats = asBoolean(
    options.show_stats,
    CONTRIBUTION_OPTIONS.show_stats.default,
  );
  const animate = asBoolean(
    options.animate,
    CONTRIBUTION_OPTIONS.animate.default,
  );
  const hideBorder = asBoolean(
    options.hide_border,
    CONTRIBUTION_OPTIONS.hide_border.default,
  );
  const cellRadius = clamp(
    options.cell_radius,
    CONTRIBUTION_OPTIONS.cell_radius.min,
    CONTRIBUTION_OPTIONS.cell_radius.max,
    CONTRIBUTION_OPTIONS.cell_radius.default,
  );
  const cellGap = clamp(
    options.cell_gap,
    CONTRIBUTION_OPTIONS.cell_gap.min,
    CONTRIBUTION_OPTIONS.cell_gap.max,
    CONTRIBUTION_OPTIONS.cell_gap.default,
  );
  const lineWidth = clamp(
    options.line_width,
    CONTRIBUTION_OPTIONS.line_width.min,
    CONTRIBUTION_OPTIONS.line_width.max,
    CONTRIBUTION_OPTIONS.line_width.default,
  );
  const lineOpacity = clamp(
    options.line_opacity,
    CONTRIBUTION_OPTIONS.line_opacity.min,
    CONTRIBUTION_OPTIONS.line_opacity.max,
    CONTRIBUTION_OPTIONS.line_opacity.default,
  );
  const borderRadius = clamp(
    options.border_radius,
    CONTRIBUTION_OPTIONS.border_radius.min,
    CONTRIBUTION_OPTIONS.border_radius.max,
    CONTRIBUTION_OPTIONS.border_radius.default,
  );
  const title =
    typeof options.custom_title === "string" && options.custom_title.trim()
      ? options.custom_title
          .trim()
          .slice(0, CONTRIBUTION_OPTIONS.custom_title.maxLength || 160)
      : getDateRangeTitle(data, locale);
  const dateStart = formatDate(data.fromDate, locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const dateEnd = formatDate(data.toDate, locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const dateRange = `${dateStart} – ${dateEnd}`;
  const total = new Intl.NumberFormat(locale).format(data.totalContributions);
  const titleMaxWidth = width - 48;
  const titleSvg = hideTitle
    ? ""
    : `<text class="card-title" x="${width / 2}" y="30" text-anchor="middle"${fitTextAttributes(title, titleMaxWidth, 21)}>${escapeXml(title)}</text>`;
  const totalSvg = hideTotal
    ? ""
    : `<text class="total-value" x="${width / 2}" y="54" text-anchor="middle"${fitTextAttributes(`${total} contributions`, titleMaxWidth, 17)}>${escapeXml(total)} contributions</text>`;
  const dateRangeSvg = `<text class="date-range" x="${width / 2}" y="74" text-anchor="middle"${fitTextAttributes(dateRange, titleMaxWidth, 10)}>${escapeXml(dateRange)}</text>`;
  const chartTop = showStats ? 146 : 104;
  const design = ["2", "snake"].includes(String(options.design))
    ? "snake"
    : ["3", "helix"].includes(String(options.design))
      ? "helix"
      : "line";
  const chartLeft = design === "line" ? 70 : 24;
  const chartWidth = width - 2 * chartLeft;
  const chartOptions = {
    chartTop,
    chartLeft,
    chartWidth,
    locale,
    weekStart,
    cellRadius,
    cellGap,
    lineWidth,
    lineOpacity,
    hideLine,
    hideDots,
    hideMonthLabels,
    hideWeekdayLabels,
    lineBy,
    animate,
  };
  const chart =
    design === "snake"
      ? renderSnake(data, chartOptions, palette, options)
      : design === "helix"
        ? renderHelix(data, chartOptions, palette, options)
        : layout === "classic"
          ? renderClassicChart(
              data,
              chartOptions,
              palette,
              lineColor,
              lineColor2,
            )
          : renderVerticalChart(
              data,
              chartOptions,
              palette,
              lineColor,
              lineColor2,
            );
  const chartBottom = chart.chartBottom;
  const footerY = chartBottom + 28;
  const footerHeight = 58;
  const height = footerY + footerHeight;
  const busiestDate = data.busiestDay
    ? formatDate(data.busiestDay.date, locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "No contributions";
  const busiestCount = data.busiestDay
    ? new Intl.NumberFormat(locale).format(data.busiestDay.contributionCount)
    : "0";
  const busiestText = `${busiestDate} · ${busiestCount}`;
  const calloutWidth = Math.min(
    width * 0.45,
    Math.max(164, busiestText.length * 6.2 + 20),
  );
  const busiestPosition = data.busiestDay
    ? chart.cellPositions.get(data.busiestDay.date)
    : null;
  const busiestHighlight =
    design === "line" && busiestPosition
      ? `<rect x="${(busiestPosition.x - 2).toFixed(2)}" y="${(busiestPosition.y - 2).toFixed(2)}" width="${(busiestPosition.width + 4).toFixed(2)}" height="${(busiestPosition.height + 4).toFixed(2)}" rx="${cellRadius + 2}" fill="none" stroke="${colors.iconColor}" stroke-width="2"/>`
      : "";
  const busiestCallout = `<g class="busiest-callout" transform="translate(${(width - calloutWidth) / 2}, ${footerY})"><rect x="0" y="-15" width="${calloutWidth.toFixed(2)}" height="24" rx="6" fill="${Array.isArray(colors.bgColor) ? colors.representativeBackground : colors.bgColor}" stroke="${colors.borderColor}"/><text x="10" y="1"${fitTextAttributes(busiestText, calloutWidth - 20, 10)}>${escapeXml(busiestText)}</text></g>`;
  const legendSvg = hideLegend
    ? ""
    : renderLegend(palette, footerY + 30, width, colors.textColor);
  const statsSvg = showStats
    ? `<g class="stats-strip">${renderStatsStrip(data, 93, width, locale)}</g>`
    : "";
  const backgroundGradient = Array.isArray(colors.bgColor)
    ? `<linearGradient id="contributionBackground" gradientTransform="rotate(${Number(colors.bgColor[0])})">${colors.bgColor
        .slice(1)
        .map(
          (color, index, values) =>
            `<stop offset="${(index * 100) / (values.length - 1)}%" stop-color="#${color}"/>`,
        )
        .join("")}</linearGradient>`
    : "";
  const backgroundFill = Array.isArray(colors.bgColor)
    ? "url(#contributionBackground)"
    : colors.bgColor;
  const border = hideBorder
    ? ""
    : `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${borderRadius}" fill="none" stroke="${colors.borderColor}" stroke-width="1"/>`;
  const titleClip = "";
  const styles = `<style>
    text { font-family: Arial, Helvetica, sans-serif; }
    .card-title { font-size: 21px; font-weight: 700; fill: ${colors.titleColor}; }
    .total-value { font-size: 17px; font-weight: 700; fill: ${colors.titleColor}; }
    .date-range { font-size: 10px; fill: ${colors.textColor}; }
    .month-label, .weekday-label { font-size: 10px; fill: ${colors.textColor}; }
    .legend text, .busiest-callout text { font-size: 10px; fill: ${colors.textColor}; }
    .stat-label { font-size: 8px; letter-spacing: .35px; fill: ${colors.textColor}; }
    .stat-value { font-size: 12px; font-weight: 700; fill: ${colors.titleColor}; }
    .animated-cell { opacity: 0; animation: contributionFade 6s ease infinite; }
    .animated-line { animation: contributionDraw 6s ease-out infinite; }
    .animated-dot { animation: contributionFade 6s ease infinite; }
    @keyframes contributionFade { 10%, 95% { opacity: 1; } 100% { opacity: 0; } }
    @keyframes contributionDraw { 30%, 95% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: 1; } }
    @media (prefers-reduced-motion: reduce) {
      .contribution-static { display: inline !important; }
      .contribution-motion { display: none !important; }
      .animated-cell, .animated-line, .animated-dot { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; }
    }
  </style>`;
  const accessibilityLabel = `${title} for ${data.username || "GitHub user"}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(accessibilityLabel)}"><defs>${backgroundGradient}${titleClip}</defs>${styles}<rect x="0" y="0" width="${width}" height="${height}" rx="${borderRadius}" fill="${backgroundFill}"/>${border}${titleSvg}${totalSvg}${dateRangeSvg}${statsSvg}<g class="contribution-chart">${chart.svg}${busiestHighlight}</g>${busiestCallout}${legendSvg}</svg>`;
};

export {
  escapeXml,
  getClassicWeeks,
  getDateRangeTitle,
  getLevel,
  getVerticalMonthData,
  renderContributionsCard,
  smoothHorizontalPath,
  smoothVerticalPath,
};

export default renderContributionsCard;
