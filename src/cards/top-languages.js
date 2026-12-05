// @ts-check

import { Card } from "../common/Card.js";
import { getCardColors, isValidHexColor } from "../common/color.js";
import { formatBytes } from "../common/fmt.js";
import { I18n } from "../common/I18n.js";
import { clampValue, lowercaseTrim } from "../common/ops.js";
import { encodeHTML } from "../common/html.js";
import { langCardLocales } from "../translations.js";

const DEFAULT_CARD_WIDTH = 495;
const MIN_CARD_WIDTH = 280;
const DEFAULT_LANG_COLOR = "#858585";
const COLUMN_BAR_COLORS = [
  "#3B82F6",
  "#F59E0B",
  "#10B981",
  "#8B5CF6",
  "#EF4444",
  "#06B6D4",
  "#F97316",
  "#EC4899",
  "#84CC16",
  "#6366F1",
];
const CARD_PADDING = 25;
const MAXIMUM_LANGS_COUNT = 10;
const DEFAULT_LANGS_COUNT = 10;

const getLongestLang = (arr) =>
  arr.reduce(
    (savedLang, lang) =>
      lang.name.length > savedLang.name.length ? lang : savedLang,
    { name: "", size: 0, color: "" },
  );

const degreesToRadians = (angleInDegrees) => angleInDegrees * (Math.PI / 180);
const radiansToDegrees = (angleInRadians) => angleInRadians / (Math.PI / 180);

const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
  const rads = degreesToRadians(angleInDegrees);
  return {
    x: centerX + radius * Math.cos(rads),
    y: centerY + radius * Math.sin(rads),
  };
};

const cartesianToPolar = (centerX, centerY, x, y) => {
  const radius = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
  let angleInDegrees = radiansToDegrees(Math.atan2(y - centerY, x - centerX));
  if (angleInDegrees < 0) {
    angleInDegrees += 360;
  }
  return { radius, angleInDegrees };
};

const getCircleLength = (radius) => 2 * Math.PI * radius;
const calculateCompactLayoutHeight = (totalLangs) =>
  90 + Math.round(totalLangs / 2) * 25;
const calculateNormalLayoutHeight = (totalLangs) => 45 + (totalLangs + 1) * 40;
const calculateDonutLayoutHeight = (totalLangs) =>
  215 + Math.max(totalLangs - 5, 0) * 32;
const calculateDonutVerticalLayoutHeight = (totalLangs) =>
  300 + Math.round(totalLangs / 2) * 25;
const calculatePieLayoutHeight = (totalLangs) =>
  300 + Math.round(totalLangs / 2) * 25;
const calculateColumnLayoutHeight = () => 290;
const donutCenterTranslation = (totalLangs) =>
  -45 + Math.max(totalLangs - 5, 0) * 16;

const normalizeLayout = (layout) => {
  if (layout === "compact") {
    return "normal";
  }
  if (layout === "donut" || layout === "donut-vertical") {
    return "pie";
  }
  if (layout === "column-chart" || layout === "vertical-bars") {
    return "column";
  }
  return layout || "normal";
};

const getDefaultLanguagesCountByLayout = () => DEFAULT_LANGS_COUNT;

const trimTopLanguages = (
  topLangs,
  langs_count = DEFAULT_LANGS_COUNT,
  hide = [],
) => {
  const hidden = new Set(hide.map((name) => lowercaseTrim(name)));
  const langsCount = clampValue(langs_count, 1, MAXIMUM_LANGS_COUNT);
  const langs = Object.values(topLangs)
    .sort((a, b) => b.size - a.size)
    .filter((lang) => !hidden.has(lowercaseTrim(lang.name)))
    .slice(0, langsCount);
  const totalLanguageSize = langs.reduce((total, lang) => total + lang.size, 0);
  return { langs, totalLanguageSize };
};

const getDisplayValue = (size, percentage, format) =>
  format === "bytes" ? formatBytes(size) : `${percentage.toFixed(2)}%`;

const getLanguageColor = (lang) => {
  const color =
    typeof lang.color === "string" ? lang.color.replace(/^#/, "") : "";
  return isValidHexColor(color) ? `#${color}` : DEFAULT_LANG_COLOR;
};

const getPercentage = (lang, totalLanguageSize) =>
  totalLanguageSize > 0 ? (lang.size / totalLanguageSize) * 100 : 0;

const createLegendItem = ({
  lang,
  totalLanguageSize,
  statsFormat,
  x,
  y,
  columnWidth,
}) => {
  const percentage = getPercentage(lang, totalLanguageSize);
  const value = getDisplayValue(lang.size, percentage, statsFormat);
  const label = encodeHTML(lang.name);
  const valueWidth = Math.max(38, Math.min(54, value.length * 5.8));
  const labelWidth = Math.max(18, columnWidth - valueWidth - 34);
  const maxNameLength = Math.max(3, Math.floor(labelWidth / 5.8));
  const shortName =
    label.length > maxNameLength
      ? `${label.slice(0, maxNameLength - 1)}…`
      : label;
  const textLength =
    label.length > maxNameLength
      ? ` textLength="${labelWidth.toFixed(1)}" lengthAdjust="spacingAndGlyphs"`
      : "";

  return `
    <g class="lang-legend-item" transform="translate(${x}, ${y})">
      <circle cx="5" cy="6" r="4" fill="${getLanguageColor(lang)}" />
      <text data-testid="lang-name" x="15" y="10" class="lang-name"${textLength}>${shortName}</text>
      <text x="${columnWidth - 4}" y="10" text-anchor="end" class="lang-value">${value}</text>
    </g>
  `;
};

const renderStackedLayout = (
  langs,
  width,
  totalLanguageSize,
  statsFormat,
  hideProgress,
  colors,
) => {
  const barWidth = width - CARD_PADDING * 2;
  const barHeight = 8;
  const bar = hideProgress
    ? ""
    : `
      <g data-testid="stacked-bar">
        <rect x="0" y="0" width="${barWidth}" height="${barHeight}" rx="5" fill="${colors.borderColor}" opacity="0.35"/>
        ${langs
          .map((lang, index) => {
            const x = langs
              .slice(0, index)
              .reduce(
                (offset, previous) =>
                  offset + (previous.size / totalLanguageSize) * barWidth,
                0,
              );
            const segmentWidth =
              index === langs.length - 1
                ? Math.max(0, barWidth - x)
                : (lang.size / totalLanguageSize) * barWidth;
            return `<rect data-testid="lang-progress" x="${x.toFixed(2)}" y="0" width="${segmentWidth.toFixed(2)}" height="${barHeight}" fill="${getLanguageColor(lang)}"/>`;
          })
          .join("")}
      </g>
    `;

  const firstColumnCount = Math.ceil(langs.length / 2);
  const columns = [
    langs.slice(0, firstColumnCount),
    langs.slice(firstColumnCount),
  ];
  const columnWidth = barWidth / 2;
  const legend = columns
    .map((column, columnIndex) =>
      column
        .map((lang, index) =>
          createLegendItem({
            lang,
            totalLanguageSize,
            statsFormat,
            x: columnIndex * columnWidth,
            y: index * 20,
            columnWidth,
          }),
        )
        .join(""),
    )
    .join("");

  return `
    ${bar}
    <g transform="translate(0, ${hideProgress ? 0 : 24})">
      ${legend}
    </g>
  `;
};

const renderBarsLayout = (
  langs,
  width,
  totalLanguageSize,
  statsFormat,
  colors,
) => {
  const contentWidth = width - CARD_PADDING * 2;
  const rowHeight = 29;
  const valueWidth = 58;
  const maxNameWidth = Math.max(30, contentWidth - valueWidth - 12);
  return langs
    .map((lang, index) => {
      const y = index * rowHeight;
      const percentage = getPercentage(lang, totalLanguageSize);
      const value = getDisplayValue(lang.size, percentage, statsFormat);
      const barWidth = (contentWidth * percentage) / 100;
      const label = encodeHTML(lang.name);
      const maxNameLength = Math.max(4, Math.floor(maxNameWidth / 6));
      const shortName =
        label.length > maxNameLength
          ? `${label.slice(0, maxNameLength - 1)}…`
          : label;
      return `
        <g class="lang-bar-row" transform="translate(0, ${y})">
          <text data-testid="lang-name" x="0" y="10" class="lang-name">${shortName}</text>
          <text x="${contentWidth}" y="10" text-anchor="end" class="lang-value">${value}</text>
          <rect x="0" y="17" width="${contentWidth}" height="7" rx="3.5" fill="${colors.borderColor}" opacity="0.3"/>
          <rect data-testid="lang-progress" x="0" y="17" width="${barWidth.toFixed(2)}" height="7" rx="3.5" fill="${getLanguageColor(lang)}"/>
        </g>
      `;
    })
    .join("");
};

const getPieLayoutMetrics = (langs, width) => {
  const contentWidth = width - CARD_PADDING * 2;
  if (width < 340) {
    const columnWidth = contentWidth / 2;
    return {
      mode: "below",
      centerX: contentWidth / 2,
      centerY: 78,
      radius: 42,
      strokeWidth: 14,
      legendX: 0,
      legendY: 148,
      availableWidth: contentWidth,
      legendColumns: 2,
      columnWidth,
      firstColumnCount: Math.ceil(langs.length / 2),
      rowGap: 21,
      legendRows: Math.ceil(langs.length / 2),
    };
  }

  const centerX = Math.max(60, Math.min(100, contentWidth * 0.23));
  const radius = Math.max(42, Math.min(62, contentWidth * 0.14));
  const legendX = centerX + radius + 24;
  const availableWidth = Math.max(1, contentWidth - legendX);
  const legendColumns = availableWidth >= 230 ? 2 : 1;
  const columnWidth = availableWidth / legendColumns;
  const firstColumnCount =
    legendColumns === 2 ? Math.ceil(langs.length / 2) : langs.length;
  const rowGap = legendColumns === 2 ? 25 : 19;
  return {
    mode: "side",
    centerX,
    centerY: 112,
    radius,
    strokeWidth: Math.max(14, Math.min(22, radius * 0.31)),
    legendX,
    legendY: 48,
    availableWidth,
    legendColumns,
    columnWidth,
    firstColumnCount,
    rowGap,
    legendRows:
      legendColumns === 2 ? Math.ceil(langs.length / 2) : langs.length,
  };
};

const getPieLayoutHeight = (langs, width) => {
  const metrics = getPieLayoutMetrics(langs, width);
  const donutBottom = metrics.centerY + metrics.radius;
  const legendBottom =
    metrics.legendY + Math.max(0, metrics.legendRows - 1) * metrics.rowGap + 14;
  return Math.ceil(55 + Math.max(donutBottom, legendBottom) + 35);
};

const renderPieLayout = (
  langs,
  width,
  totalLanguageSize,
  statsFormat,
  colors,
) => {
  const metrics = getPieLayoutMetrics(langs, width);
  const {
    centerX,
    centerY,
    radius,
    strokeWidth,
    legendX,
    legendY,
    columnWidth,
    firstColumnCount,
    rowGap,
  } = metrics;
  const circumference = getCircleLength(radius);
  let offset = 0;
  const ring = langs
    .map((lang) => {
      const percentage = getPercentage(lang, totalLanguageSize);
      const segmentLength = (circumference * percentage) / 100;
      const markup = `
        <circle
          data-testid="lang-pie"
          size="${percentage}"
          cx="${centerX}"
          cy="${centerY}"
          r="${radius}"
          fill="none"
          stroke="${getLanguageColor(lang)}"
          stroke-width="${strokeWidth}"
          stroke-dasharray="${segmentLength.toFixed(3)} ${(circumference - segmentLength).toFixed(3)}"
          stroke-dashoffset="${(-offset).toFixed(3)}"
          transform="rotate(-90 ${centerX} ${centerY})"
        />
      `;
      offset += segmentLength;
      return markup;
    })
    .join("");

  const legend = langs
    .map((lang, index) => {
      const column = index < firstColumnCount ? 0 : 1;
      const row = column === 0 ? index : index - firstColumnCount;
      const x = legendX + column * columnWidth;
      const y = legendY + row * rowGap;
      const percentage = getPercentage(lang, totalLanguageSize);
      const name = encodeHTML(lang.name);
      const value = getDisplayValue(lang.size, percentage, statsFormat);
      const valueWidth = Math.max(38, Math.min(54, value.length * 5.8));
      const nameWidth = Math.max(18, columnWidth - 34 - valueWidth);
      const maxNameLength = Math.max(3, Math.floor(nameWidth / 5.8));
      const shortName =
        name.length > maxNameLength
          ? `${name.slice(0, maxNameLength - 1)}…`
          : name;
      const textLength =
        name.length > maxNameLength
          ? ` textLength="${nameWidth.toFixed(1)}" lengthAdjust="spacingAndGlyphs"`
          : "";
      return `
        <g class="lang-legend-item" transform="translate(${x}, ${y})">
          <circle cx="4" cy="5" r="4" fill="${getLanguageColor(lang)}"/>
          <text data-testid="lang-name" x="13" y="9" class="lang-name"${textLength}>${shortName}</text>
          <text x="${columnWidth - 4}" y="9" text-anchor="end" class="lang-value">${value}</text>
        </g>
      `;
    })
    .join("");

  return `
    <g data-testid="language-donut">
      <circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="none" stroke="${colors.borderColor}" stroke-width="${strokeWidth}" opacity="0.3"/>
      ${ring}
      <text x="${centerX}" y="${centerY - 2}" text-anchor="middle" class="donut-center">TOP ${langs.length}</text>
      <text x="${centerX}" y="${centerY + 13}" text-anchor="middle" class="donut-subtitle">LANGUAGES</text>
    </g>
    ${legend}
  `;
};

const renderHorizontalLayout = (
  langs,
  width,
  totalLanguageSize,
  statsFormat,
  colors,
) => {
  const contentWidth = width - CARD_PADDING * 2;
  const labelWidth = Math.min(126, Math.max(76, contentWidth * 0.28));
  const valueWidth = 48;
  const chartX = labelWidth + 10;
  const chartWidth = Math.max(45, contentWidth - labelWidth - valueWidth - 18);
  const rowHeight = 23;
  return langs
    .map((lang, index) => {
      const y = index * rowHeight;
      const percentage = getPercentage(lang, totalLanguageSize);
      const value = getDisplayValue(lang.size, percentage, statsFormat);
      const barWidth = (chartWidth * percentage) / 100;
      const name = encodeHTML(lang.name);
      const maxNameLength = Math.max(3, Math.floor((labelWidth - 20) / 5.8));
      const shortName =
        name.length > maxNameLength
          ? `${name.slice(0, maxNameLength - 1)}…`
          : name;
      return `
        <g class="horizontal-lang-row" transform="translate(0, ${y})">
          <circle cx="4" cy="8" r="3.5" fill="${getLanguageColor(lang)}"/>
          <text data-testid="lang-name" x="13" y="11" class="lang-name">${shortName}</text>
          <rect x="${chartX}" y="3" width="${chartWidth}" height="10" rx="5" fill="${colors.borderColor}" opacity="0.28"/>
          <rect data-testid="lang-progress" x="${chartX}" y="3" width="${barWidth.toFixed(2)}" height="10" rx="5" fill="${getLanguageColor(lang)}"/>
          <text x="${chartX + chartWidth + 7}" y="11" class="lang-value">${value}</text>
        </g>
      `;
    })
    .join("");
};

const renderRankedLayout = (
  langs,
  width,
  totalLanguageSize,
  statsFormat,
  colors,
) => {
  const contentWidth = width - CARD_PADDING * 2;
  const labelWidth = Math.min(112, Math.max(72, contentWidth * 0.25));
  const valueWidth = 48;
  const chartWidth = Math.max(70, contentWidth - labelWidth - valueWidth - 8);
  const chartX = labelWidth + 8;
  const rowHeight = 19;
  const chartTop = 5;
  const gridHeight = langs.length * rowHeight - 4;
  const grid = [0, 25, 50, 75, 100]
    .map((tick) => {
      const x = chartX + (chartWidth * tick) / 100;
      return `
        <line x1="${x}" y1="${chartTop - 1}" x2="${x}" y2="${chartTop + gridHeight}" stroke="${colors.borderColor}" stroke-width="1" opacity="0.28"/>
        <text x="${x}" y="${chartTop + gridHeight + 17}" text-anchor="middle" class="axis-label">${tick}%</text>
      `;
    })
    .join("");

  const rows = langs
    .map((lang, index) => {
      const y = chartTop + index * rowHeight;
      const percentage = getPercentage(lang, totalLanguageSize);
      const barWidth = (chartWidth * percentage) / 100;
      const value = getDisplayValue(lang.size, percentage, statsFormat);
      const name = encodeHTML(lang.name);
      const maxNameLength = Math.max(8, Math.floor((labelWidth - 8) / 6));
      const shortName =
        name.length > maxNameLength
          ? `${name.slice(0, maxNameLength - 1)}…`
          : name;
      return `
        <g class="rank-row">
          <text data-testid="lang-name" x="${labelWidth}" y="${y + 10}" text-anchor="end" class="lang-name">${shortName}</text>
          <rect x="${chartX}" y="${y + 2}" width="${chartWidth}" height="8" rx="4" fill="${colors.borderColor}" opacity="0.22"/>
          <rect data-testid="lang-progress" x="${chartX}" y="${y + 2}" width="${barWidth.toFixed(2)}" height="8" rx="4" fill="${getLanguageColor(lang)}"/>
          <text x="${chartX + chartWidth + 5}" y="${y + 10}" class="lang-value">${value}</text>
        </g>
      `;
    })
    .join("");

  return `
    <g data-testid="ranked-chart">
      ${grid}
      ${rows}
    </g>
  `;
};

const renderColumnLayout = (langs, width, statsFormat, colors) => {
  const contentWidth = width - CARD_PADDING * 2;
  const chartLeft = 28;
  const chartTop = 14;
  const chartHeight = 145;
  const chartWidth = Math.max(190, contentWidth - chartLeft - 2);
  const totalBars = Math.max(langs.length, 1);
  const gap = Math.max(4, Math.min(10, Math.round(chartWidth / 65)));
  const barWidth = Math.max(
    16,
    Math.floor((chartWidth - gap * (totalBars - 1)) / totalBars),
  );
  const maxLanguageSize = Math.max(...langs.map((lang) => lang.size), 1);
  const labelRotation = barWidth < 24 ? -60 : -45;
  const maxNameLength = barWidth < 24 ? 6 : 8;
  const baselineY = chartTop + chartHeight;
  const ticks = [100, 75, 50, 25, 0]
    .map((tick) => {
      const y = chartTop + ((100 - tick) / 100) * chartHeight;
      return `
        <g class="axis-group">
          <line x1="${chartLeft}" y1="${y}" x2="${chartLeft + chartWidth}" y2="${y}" stroke="${colors.borderColor}" stroke-width="1" opacity="0.25"/>
          <text x="${chartLeft - 6}" y="${y + 3}" text-anchor="end" class="axis-label">${tick}%</text>
        </g>
      `;
    })
    .join("");

  const bars = langs
    .map((lang, index) => {
      const relativeSize = (lang.size / maxLanguageSize) * 100;
      const barHeight = Math.max(4, (chartHeight * relativeSize) / 100);
      const x = chartLeft + index * (barWidth + gap);
      const y = baselineY - barHeight;
      const name = encodeHTML(lang.name);
      const shortName =
        name.length > maxNameLength
          ? `${name.slice(0, maxNameLength - 1)}…`
          : name;
      const value = getDisplayValue(lang.size, relativeSize, statsFormat);
      const fill = COLUMN_BAR_COLORS[index % COLUMN_BAR_COLORS.length];
      const labelY = baselineY + 18 + (index % 2 ? 8 : 0);
      const valueLabel =
        barWidth >= 24
          ? `<text x="${x + barWidth / 2}" y="${Math.max(chartTop - 4, y - 6)}" text-anchor="middle" class="column-value">${value}</text>`
          : "";
      return `
        <g class="column-bar-group" transform="translate(0, 0)">
          <rect
            data-testid="column-bar"
            x="${x}"
            y="${y}"
            width="${barWidth}"
            height="${barHeight}"
            rx="5"
            fill="${fill}"
          />
          ${valueLabel}
          <text
            data-testid="lang-name"
            x="${x + barWidth / 2}"
            y="${labelY}"
            text-anchor="end"
            transform="rotate(${labelRotation} ${x + barWidth / 2} ${labelY})"
            class="lang-name"
          >${shortName}</text>
        </g>
      `;
    })
    .join("");

  return `
    <g data-testid="column-chart">
      ${ticks}
      <line x1="${chartLeft}" y1="${baselineY}" x2="${chartLeft + chartWidth}" y2="${baselineY}" stroke="${colors.borderColor}" stroke-width="1.2" opacity="0.55"/>
      ${bars}
    </g>
  `;
};

const renderTopLanguages = (topLangs, options = {}) => {
  const {
    hide_title = false,
    hide_border = false,
    card_width,
    title_color,
    text_color,
    bg_color,
    hide,
    hide_progress = false,
    theme,
    layout,
    custom_title,
    locale,
    langs_count = DEFAULT_LANGS_COUNT,
    border_radius,
    border_color,
    disable_animations,
    stats_format = "percentages",
  } = options;

  const selectedLayout = hide_progress ? "normal" : normalizeLayout(layout);
  const i18n = new I18n({ locale, translations: langCardLocales });
  const { langs, totalLanguageSize } = trimTopLanguages(
    topLangs || {},
    langs_count,
    hide,
  );

  let width = card_width
    ? Number.isNaN(Number(card_width))
      ? DEFAULT_CARD_WIDTH
      : Math.max(MIN_CARD_WIDTH, Number(card_width))
    : DEFAULT_CARD_WIDTH;

  const colors = getCardColors({
    title_color,
    text_color,
    bg_color,
    border_color,
    theme,
  });

  let height;
  let finalLayout;

  if (langs.length === 0 || totalLanguageSize <= 0) {
    height = 100;
    finalLayout = `<text x="0" y="12" class="stat bold">${i18n.t("langcard.nodata")}</text>`;
  } else if (selectedLayout === "bars") {
    height = 80 + langs.length * 29;
    finalLayout = renderBarsLayout(
      langs,
      width,
      totalLanguageSize,
      stats_format,
      colors,
    );
  } else if (selectedLayout === "pie") {
    height = getPieLayoutHeight(langs, width);
    finalLayout = renderPieLayout(
      langs,
      width,
      totalLanguageSize,
      stats_format,
      colors,
    );
  } else if (selectedLayout === "ranked") {
    height = 95 + langs.length * 19;
    finalLayout = renderRankedLayout(
      langs,
      width,
      totalLanguageSize,
      stats_format,
      colors,
    );
  } else if (selectedLayout === "horizontal") {
    height = 90 + langs.length * 23;
    finalLayout = renderHorizontalLayout(
      langs,
      width,
      totalLanguageSize,
      stats_format,
      colors,
    );
  } else if (selectedLayout === "column") {
    height = calculateColumnLayoutHeight(langs.length);
    finalLayout = renderColumnLayout(langs, width, stats_format, colors);
  } else {
    height = 100 + Math.ceil(langs.length / 2) * (hide_progress ? 20 : 20);
    finalLayout = renderStackedLayout(
      langs,
      width,
      totalLanguageSize,
      stats_format,
      hide_progress,
      colors,
    );
  }

  const card = new Card({
    customTitle: custom_title,
    defaultTitle: i18n.t("langcard.title"),
    width,
    height,
    border_radius,
    colors,
  });

  if (disable_animations) {
    card.disableAnimations();
  }

  card.setHideBorder(hide_border);
  card.setHideTitle(hide_title);
  const cardCSS = `
    .stat {
      font: 600 14px 'Segoe UI', Ubuntu, "Helvetica Neue", Sans-Serif;
      fill: ${colors.textColor};
    }
    .bold { font-weight: 700; }
    .lang-name {
      font: 400 11px "Segoe UI", Ubuntu, Sans-Serif;
      fill: ${colors.textColor};
    }
    .lang-value {
      font: 400 10px "Segoe UI", Ubuntu, Sans-Serif;
      fill: ${colors.textColor};
      opacity: 0.9;
    }
    .axis-label {
      font: 400 9px "Segoe UI", Ubuntu, Sans-Serif;
      fill: ${colors.textColor};
      opacity: 0.72;
    }
    .donut-center {
      font: 700 12px "Segoe UI", Ubuntu, Sans-Serif;
      fill: ${colors.titleColor};
    }
    .donut-subtitle {
      font: 400 8px "Segoe UI", Ubuntu, Sans-Serif;
      fill: ${colors.textColor};
      opacity: 0.8;
    }
    .lang-legend-item, .lang-bar-row, .rank-row {
      animation: fadeInAnimation 0.35s ease-in-out forwards;
    }
    .lang-legend-item:nth-of-type(1), .lang-bar-row:nth-of-type(1), .rank-row:nth-of-type(1) { animation-delay: 40ms; }
    .lang-legend-item:nth-of-type(2), .lang-bar-row:nth-of-type(2), .rank-row:nth-of-type(2) { animation-delay: 80ms; }
    .lang-legend-item:nth-of-type(3), .lang-bar-row:nth-of-type(3), .rank-row:nth-of-type(3) { animation-delay: 120ms; }
    .lang-legend-item:nth-of-type(4), .lang-bar-row:nth-of-type(4), .rank-row:nth-of-type(4) { animation-delay: 160ms; }
    .lang-legend-item:nth-of-type(5), .lang-bar-row:nth-of-type(5), .rank-row:nth-of-type(5) { animation-delay: 200ms; }
  `;
  card.setCSS(
    selectedLayout === "horizontal"
      ? `${cardCSS}\n.horizontal-lang-row { animation: fadeInAnimation 0.35s ease-in-out forwards; }`
      : selectedLayout === "column"
        ? `${cardCSS}
           .column-bar-group { animation: fadeInAnimation 0.35s ease-in-out forwards; }
           .column-bar-group:nth-of-type(1) { animation-delay: 40ms; }
           .column-bar-group:nth-of-type(2) { animation-delay: 80ms; }
           .column-bar-group:nth-of-type(3) { animation-delay: 120ms; }
           .column-bar-group:nth-of-type(4) { animation-delay: 160ms; }
           .column-bar-group:nth-of-type(5) { animation-delay: 200ms; }
           .column-value {
             font: 600 8px "Segoe UI", Ubuntu, Sans-Serif;
             fill: ${colors.textColor};
           }`
        : cardCSS,
  );

  if (selectedLayout === "ranked") {
    finalLayout += "";
  }

  return card.render(`
    <svg data-testid="lang-items" x="${CARD_PADDING}">
      ${finalLayout}
    </svg>
  `);
};

export {
  getLongestLang,
  degreesToRadians,
  radiansToDegrees,
  polarToCartesian,
  cartesianToPolar,
  getCircleLength,
  calculateCompactLayoutHeight,
  calculateNormalLayoutHeight,
  calculateDonutLayoutHeight,
  calculateDonutVerticalLayoutHeight,
  calculatePieLayoutHeight,
  calculateColumnLayoutHeight,
  donutCenterTranslation,
  trimTopLanguages,
  renderTopLanguages,
  MIN_CARD_WIDTH,
  getDefaultLanguagesCountByLayout,
  normalizeLayout,
  getPieLayoutMetrics,
  getPieLayoutHeight,
};
