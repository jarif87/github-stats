// @ts-check

import { Card } from "../common/Card.js";
import { getCardColors } from "../common/color.js";
import { themes } from "../../themes/index.js";

const DEFAULT_WIDTH = 520;
const MIN_WIDTH = 360;
const MAX_WIDTH = 1000;

const clamp = (value, min, max, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed)
    ? Math.min(max, Math.max(min, parsed))
    : fallback;
};

const escapeXml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&apos;",
    };
    return entities[character];
  });

const formatDate = (dateString, locale, includeYear = true) =>
  new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(new Date(`${dateString}T00:00:00.000Z`));

const formatDateRange = (start, end, locale, includeYear = true) =>
  start && end
    ? `${formatDate(start, locale, includeYear)} – ${formatDate(end, locale, includeYear)}`
    : "";

const formatNumber = (value, locale) =>
  new Intl.NumberFormat(locale).format(Number(value) || 0);

const getValueFontSize = (value, maxWidth, baseSize = 24) => {
  const estimatedWidth = String(value).length * baseSize * 0.58;
  return estimatedWidth <= maxWidth
    ? baseSize
    : Math.max(13, (maxWidth / estimatedWidth) * baseSize);
};

const fitLabel = (text, maxWidth, fontSize = 9) => {
  const estimatedWidth = String(text).length * fontSize * 0.55;
  return estimatedWidth > maxWidth
    ? ` textLength="${Math.max(24, maxWidth).toFixed(1)}" lengthAdjust="spacingAndGlyphs"`
    : "";
};

const parseRgb = (color) => {
  if (typeof color !== "string") {
    return null;
  }
  const hex = color.replace(/^#/, "");
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
    return null;
  }
  const expanded = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  return [0, 2, 4].map((index) =>
    parseInt(expanded.slice(index, index + 2), 16),
  );
};

const readableMetricColor = (color, background, amount) => {
  const rgb = parseRgb(color);
  const bg = parseRgb(Array.isArray(background) ? background[1] : background);
  if (!rgb || !bg) {
    return color;
  }
  const luminance = (channels) =>
    channels
      .map((channel) => {
        const value = channel / 255;
        return value <= 0.04045
          ? value / 12.92
          : ((value + 0.055) / 1.055) ** 2.4;
      })
      .reduce(
        (sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index],
        0,
      );
  const target = luminance(bg) < 0.179 ? 255 : 0;
  const mix = (factor) =>
    rgb.map((channel) => Math.round(channel + (target - channel) * factor));
  const contrast = (channels) => {
    const a = luminance(channels);
    const b = luminance(bg);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  };
  let result = mix(amount);
  for (let factor = amount; contrast(result) < 4.5 && factor < 1; ) {
    factor = Math.min(1, factor + 0.05);
    result = mix(factor);
  }
  return `#${result.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
};

const flameIcon = (x, y, color) => `
  <path
    d="M12 1.5C12.8 5.2 10.5 6.4 10.5 8.7C10.5 10 11.4 11 12.6 11C14 11 15 9.8 15 8.1C17.5 10.2 18.2 12.1 17.5 14.1C16.8 16.2 14.8 17.5 12.4 17.5C9.4 17.5 7 15.4 7 12.5C7 9.7 9.1 7.4 12 1.5Z"
    transform="translate(${x}, ${y}) scale(0.72)"
    fill="${color}"
  />
`;

const renderCardsLayout = (data, options, colors, locale) => {
  const contentWidth = options.width - 48;
  const slotWidth = contentWidth / 3;
  const centerX = slotWidth * 1.5;
  const current = Math.max(0, Number(data.currentStreak) || 0);
  const longest = Math.max(0, Number(data.longestStreak) || 0);
  const total = formatNumber(data.totalContributions, locale);
  const currentText = formatNumber(current, locale);
  const longestText = formatNumber(longest, locale);
  const radius = 27;
  const circumference = 2 * Math.PI * radius;
  const progress = longest > 0 ? Math.min(1, current / longest) : 0;
  const valueColor = readableMetricColor(
    colors.titleColor,
    colors.bgColor,
    0.18,
  );
  const labelColor = readableMetricColor(colors.textColor, colors.bgColor, 0.4);
  const labelWidth = slotWidth - 14;
  const dateFontSize = 10;
  const labelFontSize = 12;
  const totalFont = getValueFontSize(total, labelWidth, 26);
  const longestFont = getValueFontSize(longestText, labelWidth, 26);
  const currentFont = getValueFontSize(currentText, radius * 1.6, 24);
  const totalRange =
    formatDateRange(data.fromDate, data.toDate, locale, true) ||
    "Date range unavailable";
  const currentRange =
    current > 0
      ? formatDateRange(
          data.currentStreakStart,
          data.currentStreakEnd,
          locale,
          Boolean(
            data.currentStreakStart &&
            data.currentStreakEnd &&
            data.currentStreakStart.slice(0, 4) !==
              data.currentStreakEnd.slice(0, 4),
          ),
        ) || "Date range unavailable"
      : "No active streak";
  const longestRange =
    longest > 0
      ? formatDateRange(
          data.longestStreakStart,
          data.longestStreakEnd,
          locale,
          true,
        ) || "Date range unavailable"
      : "No streak yet";
  const separators = [slotWidth, slotWidth * 2]
    .map(
      (x) =>
        `<line x1="${24 + x}" y1="12" x2="${24 + x}" y2="126" stroke="${colors.borderColor}" stroke-width="1.2" opacity="0.8"/>`,
    )
    .join("");

  return `
    <g class="contribution-stat-card">
      ${separators}
      <g data-testid="total-metric" transform="translate(${24 + slotWidth / 2}, 0)">
        <text class="metric-value" x="0" y="48" text-anchor="middle" fill="${valueColor}" font-size="${totalFont}" font-weight="700"${fitLabel(total, labelWidth, totalFont)}>${escapeXml(total)}</text>
        <text class="metric-label" x="0" y="72" text-anchor="middle" fill="${labelColor}" font-size="${labelFontSize}"${fitLabel("TOTAL CONTRIBUTIONS", labelWidth, labelFontSize)}>TOTAL CONTRIBUTIONS</text>
        <text class="metric-date" data-testid="total-range" x="0" y="98" text-anchor="middle" fill="${labelColor}" font-size="${dateFontSize}"${fitLabel(totalRange, labelWidth, dateFontSize)}>${escapeXml(totalRange)}</text>
      </g>
      <g data-testid="current-streak-metric" transform="translate(${24 + centerX}, 0)">
        <circle cx="0" cy="48" r="${radius}" fill="none" stroke="${colors.borderColor}" stroke-width="4" opacity="0.55"/>
        <circle cx="0" cy="48" r="${radius}" fill="none" stroke="${colors.iconColor}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(circumference * progress).toFixed(2)} ${circumference.toFixed(2)}" transform="rotate(-90 0 48)"/>
        ${flameIcon(-7, 5, colors.iconColor)}
        <text class="metric-value" x="0" y="56" text-anchor="middle" fill="${valueColor}" font-size="${currentFont}" font-weight="700"${fitLabel(currentText, radius * 1.6, currentFont)}>${escapeXml(currentText)}</text>
        <text class="metric-label" x="0" y="96" text-anchor="middle" fill="${labelColor}" font-size="${labelFontSize}"${fitLabel("CURRENT STREAK", labelWidth, labelFontSize)}>CURRENT STREAK</text>
        <text class="metric-date" data-testid="current-streak-range" x="0" y="115" text-anchor="middle" fill="${labelColor}" font-size="${dateFontSize}"${fitLabel(currentRange, labelWidth, dateFontSize)}>${escapeXml(currentRange)}</text>
      </g>
      <g data-testid="longest-streak-metric" transform="translate(${24 + slotWidth * 2.5}, 0)">
        <text class="metric-value" x="0" y="48" text-anchor="middle" fill="${valueColor}" font-size="${longestFont}" font-weight="700"${fitLabel(longestText, labelWidth, longestFont)}>${escapeXml(longestText)}</text>
        <text class="metric-label" x="0" y="72" text-anchor="middle" fill="${labelColor}" font-size="${labelFontSize}"${fitLabel("LONGEST STREAK", labelWidth, labelFontSize)}>LONGEST STREAK</text>
        <text class="metric-date" data-testid="longest-streak-range" x="0" y="98" text-anchor="middle" fill="${labelColor}" font-size="${dateFontSize}"${fitLabel(longestRange, labelWidth, dateFontSize)}>${escapeXml(longestRange)}</text>
      </g>
    </g>
  `;
};

const renderDonutLayout = (data, options, colors, locale) => {
  const current = Math.max(0, Number(data.currentStreak) || 0);
  const longest = Math.max(0, Number(data.longestStreak) || 0);
  const total = formatNumber(data.totalContributions, locale);
  const currentText = formatNumber(current, locale);
  const longestText = formatNumber(longest, locale);
  const radius = Math.min(62, Math.max(45, (options.width - 50) * 0.14));
  const centerX = radius + 20;
  const centerY = 82;
  const circumference = 2 * Math.PI * radius;
  const progress = longest > 0 ? Math.min(1, current / longest) : 0;
  const rightX = centerX + radius + 36;
  const rightWidth = Math.max(110, options.width - rightX - 48);
  const dateFontSize = 7.5;
  const totalFont = getValueFontSize(total, rightWidth, 23);
  const longestFont = getValueFontSize(longestText, rightWidth, 23);
  const currentFont = getValueFontSize(currentText, radius * 1.35, 22);
  const totalRange =
    formatDateRange(data.fromDate, data.toDate, locale, true) ||
    "Date range unavailable";
  const currentRange =
    current > 0
      ? formatDateRange(
          data.currentStreakStart,
          data.currentStreakEnd,
          locale,
          Boolean(
            data.currentStreakStart &&
            data.currentStreakEnd &&
            data.currentStreakStart.slice(0, 4) !==
              data.currentStreakEnd.slice(0, 4),
          ),
        ) || "Date range unavailable"
      : "No active streak";
  const longestRange =
    longest > 0
      ? formatDateRange(
          data.longestStreakStart,
          data.longestStreakEnd,
          locale,
          true,
        ) || "Date range unavailable"
      : "No streak yet";
  const currentDateY = centerY + radius + 19;

  return `
    <g class="contribution-stat-donut">
      <circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="none" stroke="${colors.borderColor}" stroke-width="13" opacity="0.48"/>
      <circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="none" stroke="${colors.iconColor}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${(circumference * progress).toFixed(2)} ${circumference.toFixed(2)}" transform="rotate(-90 ${centerX} ${centerY})"/>
      ${flameIcon(centerX - 7, centerY - radius - 23, colors.iconColor)}
      <text class="metric-value" x="${centerX}" y="${centerY + 3}" text-anchor="middle" fill="${colors.titleColor}" font-size="${currentFont}" font-weight="700"${fitLabel(currentText, radius * 1.35, currentFont)}>${escapeXml(currentText)}</text>
      <text class="metric-label" x="${centerX}" y="${centerY + 19}" text-anchor="middle" fill="${colors.textColor}" font-size="8"${fitLabel("CURRENT STREAK", radius * 1.65, 8)}>CURRENT STREAK</text>
      <text class="metric-date" data-testid="current-streak-range" x="${centerX}" y="${currentDateY}" text-anchor="middle" fill="${colors.textColor}" font-size="${dateFontSize}"${fitLabel(currentRange, radius * 2.1, dateFontSize)}>${escapeXml(currentRange)}</text>
      <line x1="${rightX - 18}" y1="18" x2="${rightX - 18}" y2="160" stroke="${colors.borderColor}" stroke-width="1.2" opacity="0.8"/>
      <g transform="translate(${rightX}, 0)">
        <text class="metric-value" x="0" y="47" fill="${colors.titleColor}" font-size="${totalFont}" font-weight="700"${fitLabel(total, rightWidth, totalFont)}>${escapeXml(total)}</text>
        <text class="metric-label" x="0" y="66" fill="${colors.textColor}" font-size="9"${fitLabel("TOTAL CONTRIBUTIONS", rightWidth)}>TOTAL CONTRIBUTIONS</text>
        <text class="metric-date" data-testid="total-range" x="0" y="86" fill="${colors.textColor}" font-size="${dateFontSize}"${fitLabel(totalRange, rightWidth, dateFontSize)}>${escapeXml(totalRange)}</text>
        <text class="metric-value" x="0" y="111" fill="${colors.titleColor}" font-size="${longestFont}" font-weight="700"${fitLabel(longestText, rightWidth, longestFont)}>${escapeXml(longestText)}</text>
        <text class="metric-label" x="0" y="130" fill="${colors.textColor}" font-size="9"${fitLabel("LONGEST STREAK", rightWidth)}>LONGEST STREAK</text>
        <text class="metric-date" data-testid="longest-streak-range" x="0" y="151" fill="${colors.textColor}" font-size="${dateFontSize}"${fitLabel(longestRange, rightWidth, dateFontSize)}>${escapeXml(longestRange)}</text>
      </g>
    </g>
  `;
};

const renderContributionStatsCard = (data, inputOptions = {}) => {
  const options = {
    ...inputOptions,
    width: Math.round(
      clamp(inputOptions.width, MIN_WIDTH, MAX_WIDTH, DEFAULT_WIDTH),
    ),
  };
  const locale = (() => {
    try {
      new Intl.NumberFormat(options.locale || "en-US");
      return options.locale || "en-US";
    } catch {
      return "en-US";
    }
  })();
  const layout = options.layout === "donut" ? "donut" : "cards";
  const themeName =
    typeof options.theme === "string" && Object.hasOwn(themes, options.theme)
      ? options.theme
      : "default";
  const colors = getCardColors({
    title_color: options.title_color,
    text_color: options.text_color,
    icon_color: options.icon_color,
    bg_color: options.bg_color,
    border_color: options.border_color,
    theme: themeName,
  });
  const cardHeight = layout === "donut" ? 250 : 220;
  const card = new Card({
    customTitle: options.custom_title,
    defaultTitle: "Contribution Statistics",
    width: options.width,
    height: cardHeight,
    border_radius: clamp(options.border_radius, 0, 40, 8),
    colors,
  });
  card.setHideBorder(
    options.hide_border === true || options.hide_border === "true",
  );
  card.setHideTitle(
    options.hide_title === true || options.hide_title === "true",
  );
  card.setAccessibilityLabel({
    title: "GitHub contribution statistics",
    desc: `${formatNumber(data.totalContributions, locale)} total contributions, ${formatNumber(data.currentStreak, locale)} current streak days, and ${formatNumber(data.longestStreak, locale)} longest streak days`,
  });
  card.setCSS(`
    .metric-value { font-variant-numeric: tabular-nums; }
    .metric-label { letter-spacing: 0.25px; }
    .metric-date { opacity: 0.78; }
    .contribution-stat-card .metric-value,
    .contribution-stat-card .metric-label,
    .contribution-stat-card .metric-date {
      font-family: 'Segoe UI', Ubuntu, Arial, sans-serif;
    }
    .contribution-stat-card .metric-label { font-weight: 600; letter-spacing: 0; }
    .contribution-stat-card .metric-date { opacity: 1; font-weight: 500; }
  `);
  return card.render(
    layout === "donut"
      ? renderDonutLayout(data, options, colors, locale)
      : renderCardsLayout(data, options, colors, locale),
  );
};

export {
  renderContributionStatsCard,
  renderCardsLayout,
  renderDonutLayout,
  getValueFontSize,
};

export default renderContributionStatsCard;
