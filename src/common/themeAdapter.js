import { themeRegistry, themeNames } from "./themeRegistry.js";

const normalizeHex = (value) => {
  if (typeof value !== "string") {
    return null;
  }
  const candidate = value.trim().replace(/^#/, "");
  if (!/^(?:[a-f\d]{3}|[a-f\d]{6}|[a-f\d]{8})$/i.test(candidate)) {
    return null;
  }
  return `#${candidate.toLowerCase()}`;
};

const parseHex = (value) => {
  const normalized = normalizeHex(value);
  if (!normalized) {
    return null;
  }
  let hex = normalized.slice(1);
  if (hex.length === 3) {
    hex = hex.split("").map((part) => part + part).join("");
  }
  const hasAlpha = hex.length === 8;
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
    a: hasAlpha ? Number.parseInt(hex.slice(6, 8), 16) / 255 : 1,
  };
};

const toHex = ({ r, g, b }) =>
  `#${[r, g, b]
    .map((value) => Math.round(value).toString(16).padStart(2, "0"))
    .join("")}`;

const composite = (foreground, background) => ({
  r: foreground.r * foreground.a + background.r * (1 - foreground.a),
  g: foreground.g * foreground.a + background.g * (1 - foreground.a),
  b: foreground.b * foreground.a + background.b * (1 - foreground.a),
  a: 1,
});

const luminanceChannel = (value) => {
  const channel = value / 255;
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = ({ r, g, b }) =>
  0.2126 * luminanceChannel(r) +
  0.7152 * luminanceChannel(g) +
  0.0722 * luminanceChannel(b);

const contrastRatio = (foreground, background) => {
  const first = parseHex(foreground);
  const second = parseHex(background);
  if (!first || !second) {
    return 1;
  }
  const backgroundColor = composite(second, { r: 255, g: 255, b: 255, a: 1 });
  const foregroundColor = composite(first, backgroundColor);
  const firstLuminance = relativeLuminance(foregroundColor);
  const secondLuminance = relativeLuminance(backgroundColor);
  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  );
};

const parseGradient = (value) => {
  if (typeof value !== "string") {
    return null;
  }
  const parts = value.split(",").map((part) => part.trim());
  if (parts.length < 3 || !/^-?\d{1,3}(?:\.\d+)?$/.test(parts[0])) {
    return null;
  }
  const colors = parts.slice(1).map(normalizeHex);
  if (colors.some((color) => !color)) {
    return null;
  }
  return [String(Number(parts[0])), ...colors.map((color) => color.slice(1))];
};

const sanitizeBackground = (value, fallback) => {
  if (Array.isArray(value)) {
    const angle = Number(value[0]);
    const stops = value.slice(1).map(normalizeHex);
    if (
      Number.isFinite(angle) &&
      stops.length >= 2 &&
      stops.every(Boolean)
    ) {
      return [String(angle), ...stops.map((color) => color.slice(1))];
    }
    return fallback;
  }
  if (typeof value !== "string") {
    return fallback;
  }
  const gradient = parseGradient(value);
  if (gradient) {
    return gradient;
  }
  return normalizeHex(value) || fallback;
};

const getBackgroundColorStops = (background) => {
  const values = Array.isArray(background) ? background.slice(1) : [background];
  return values
    .map((value) => normalizeHex(value))
    .filter(Boolean)
    .map((value) => {
      const parsed = parseHex(value);
      return toHex(
        composite(parsed, { r: 255, g: 255, b: 255, a: 1 }),
      );
    });
};

const getBackgroundRepresentative = (background) => {
  const colors = Array.isArray(background)
    ? background.slice(1).map((color) => parseHex(color)).filter(Boolean)
    : [parseHex(background)].filter(Boolean);
  if (!colors.length) {
    return "#ffffff";
  }
  const opaqueColors = colors.map((color) =>
    composite(color, { r: 255, g: 255, b: 255, a: 1 }),
  );
  const average = opaqueColors.reduce(
    (total, color) => ({
      r: total.r + color.r / opaqueColors.length,
      g: total.g + color.g / opaqueColors.length,
      b: total.b + color.b / opaqueColors.length,
    }),
    { r: 0, g: 0, b: 0 },
  );
  return toHex({ ...average, a: 1 });
};

const ensureContrast = (foreground, background, minimum = 3) => {
  const backgroundColor = getBackgroundRepresentative(background);
  const backgroundStops = getBackgroundColorStops(background);
  const parsedForeground = parseHex(foreground);
  if (!parsedForeground) {
    return "#000000";
  }
  const opaqueForeground = toHex(
    composite(
      parsedForeground,
      parseHex(backgroundColor) || { r: 255, g: 255, b: 255, a: 1 },
    ),
  );
  const minimumRatio = (candidate) =>
    Math.min(
      ...backgroundStops.map((stop) => contrastRatio(candidate, stop)),
    );
  if (minimumRatio(opaqueForeground) >= minimum) {
    return opaqueForeground;
  }
  const blackRatio = minimumRatio("#000000");
  const whiteRatio = minimumRatio("#ffffff");
  return blackRatio >= whiteRatio ? "#000000" : "#ffffff";
};

const contributionThemeNames = themeNames;
const getContributionTheme = (name = "default") => {
  const selected = typeof name === "string" && Object.hasOwn(themeRegistry,name) ? name : "default";
  return {name:selected,source:themeRegistry[selected].source.split(" + ")[0],...themeRegistry[selected].stats};
};

const resolveContributionColors = (options = {}) => {
  const theme = getContributionTheme(options.theme);
  const fallback = getContributionTheme("default");
  const fallbackBackground =
    sanitizeBackground(theme.bg_color, sanitizeBackground(fallback.bg_color, "#fffefe"));
  const bgColor = sanitizeBackground(options.bg_color, fallbackBackground);
  const representative = getBackgroundRepresentative(bgColor);
  const rawTitle =
    normalizeHex(options.title_color) ||
    normalizeHex(theme.title_color) ||
    normalizeHex(fallback.title_color);
  const rawText =
    normalizeHex(options.text_color) ||
    normalizeHex(theme.text_color) ||
    normalizeHex(fallback.text_color);
  const titleColor = ensureContrast(rawTitle, bgColor);
  const textColor = ensureContrast(rawText, bgColor);
  const iconColor =
    normalizeHex(options.icon_color) ||
    normalizeHex(theme.icon_color) ||
    normalizeHex(fallback.icon_color) ||
    titleColor;
  const borderColor =
    normalizeHex(options.border_color) ||
    normalizeHex(theme.border_color) ||
    normalizeHex(fallback.border_color) ||
    representative;
  return {
    titleColor,
    textColor,
    iconColor,
    bgColor,
    borderColor,
    representativeBackground: representative,
    themeName: theme.name,
    themeSource: theme.source,
  };
};

export {
  contributionThemeNames,
  contrastRatio,
  ensureContrast,
  getBackgroundColorStops,
  getBackgroundRepresentative,
  getContributionTheme,
  normalizeHex,
  parseGradient,
  resolveContributionColors,
  sanitizeBackground,
};

