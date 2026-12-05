import { themes } from "../../themes/index.js";
import { COLORS } from "../theme.js";

const theme = (
  title_color,
  text_color,
  icon_color,
  bg_color,
  border_color,
) => ({
  title_color,
  text_color,
  icon_color,
  bg_color,
  border_color,
  ring_color: title_color,
});
const extra = {
  catppuccin_frappe: theme("ca9ee6", "c6d0f5", "81c8be", "303446", "51576d"),
  catppuccin_macchiato: theme("c6a0f6", "cad3f5", "8bd5ca", "24273a", "494d64"),
  rose_pine_moon: theme("c4a7e7", "e0def4", "9ccfd8", "232136", "44415a"),
  rose_pine_dawn: theme("907aa9", "575279", "286983", "faf4ed", "dfdad9"),
  github_light: theme("0969da", "24292f", "1a7f37", "ffffff", "d0d7de"),
  one_light: theme("4078a0", "383a42", "a626a4", "fafafa", "d3d3d3"),
  ayu_dark: theme("ffb454", "b3b1ad", "59c2ff", "0b0e14", "303640"),
  ayu_light: theme("a65c00", "575f66", "0077a8", "fafafa", "d9d9d9"),
  everforest: theme("a7c080", "d3c6aa", "83c092", "2d353b", "475258"),
  nightfox: theme("81b29a", "cdcecf", "719cd6", "192330", "39506d"),
  tomorrow_night: theme("81a2be", "c5c8c6", "b5bd68", "1d1f21", "373b41"),
  atom_one: theme("61afef", "abb2bf", "c678dd", "282c34", "4b5263"),
};
const strip = (value) => value.replace(/^#/, "");
const hex = (value) =>
  /^#?[a-f\d]{3}(?:[a-f\d]{3})?$/i.test(value || "")
    ? `#${strip(value)}`
    : null;
const rgb = (value) => {
  const h = strip(value);
  return (h.length === 3 ? [...h].map((c) => c + c).join("") : h)
    .match(/../g)
    .slice(0, 3)
    .map((v) => parseInt(v, 16));
};
const luminance = (value) =>
  rgb(value)
    .map((n) => n / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
    .reduce((s, n, i) => s + n * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) =>
  (Math.max(luminance(a), luminance(b)) + 0.05) /
  (Math.min(luminance(a), luminance(b)) + 0.05);
const readable = (a, b) =>
  contrast(a, b) >= 3
    ? a
    : contrast("#ffffff", b) > contrast("#000000", b)
      ? "#ffffff"
      : "#000000";
const trophyToStats = (t) => {
  const bg = hex(t.BACKGROUND) || "#ffffff";
  return theme(
    strip(readable(hex(t.TITLE) || "#000000", bg)),
    strip(readable(hex(t.TEXT) || "#000000", bg)),
    strip(readable(hex(t.LAUREL || t.ICON_CIRCLE) || "#000000", bg)),
    strip(bg),
    strip(t.TEXT),
  );
};
const statsToTrophy = (t) => {
  const background =
    hex(t.bg_color) || hex(t.bg_color.split(",").at(-1)) || "#ffffff";
  const title = readable(hex(t.title_color) || "#000000", background);
  const text = readable(hex(t.text_color) || "#000000", background);
  const icon = readable(hex(t.icon_color) || title, background);
  const result = {
    ...COLORS.default,
    BACKGROUND: background,
    TITLE: title,
    TEXT: text,
    LAUREL: icon,
    ICON_CIRCLE: background,
    NEXT_RANK_BAR: icon,
  };
  for (const [rank, base] of Object.entries({
    S: "#e5b94e",
    A: "#82b6df",
    B: "#b98bca",
    DEFAULT: "#9ca3af",
  })) {
    result[`${rank}_RANK_BASE`] = base;
    result[`${rank}_RANK_SHADOW`] = base;
    result[`${rank}_RANK_TEXT`] = readable("#172033", base);
  }
  return result;
};
const themeNames = Object.freeze(
  [
    ...new Set([
      ...Object.keys(themes),
      ...Object.keys(COLORS),
      ...Object.keys(extra),
    ]),
  ].sort(),
);
const themeRegistry = Object.freeze(
  Object.fromEntries(
    themeNames.map((name) => [
      name,
      Object.freeze({
        stats: Object.hasOwn(themes, name)
          ? themes[name]
          : Object.hasOwn(extra, name)
            ? extra[name]
            : trophyToStats(COLORS[name]),
        trophy: Object.hasOwn(COLORS, name)
          ? COLORS[name]
          : statsToTrophy(themes[name] || extra[name]),
        source: [
          Object.hasOwn(themes, name) && "github-readme-stats",
          Object.hasOwn(COLORS, name) && "github-profile-trophy",
          Object.hasOwn(extra, name) && "new",
        ]
          .filter(Boolean)
          .join(" + "),
      }),
    ]),
  ),
);
const getStatsTheme = (name) =>
  Object.hasOwn(themeRegistry, name)
    ? themeRegistry[name].stats
    : themes.default;
const getTrophyTheme = (name) =>
  Object.hasOwn(themeRegistry, name)
    ? themeRegistry[name].trophy
    : COLORS.default;
export {
  themeRegistry,
  themeNames,
  getStatsTheme,
  getTrophyTheme,
  extra as newThemes,
};

const trophyOverrides = (name, options = {}) => {
  const original = getTrophyTheme(name);
  const result = { ...original };
  const fields = {
    title_color: "TITLE",
    text_color: "TEXT",
    icon_color: "LAUREL",
    ring_color: "NEXT_RANK_BAR",
    border_color: "BORDER_COLOR",
  };
  for (const [key, field] of Object.entries(fields)) {
    const value = hex(options[key]);
    if (value) {
      result[field] = value;
    }
  }
  const background = hex(options.bg_color);
  if (background) {
    result.BACKGROUND = background;
  }
  if (typeof options.bg_color === "string" && options.bg_color.length < 512) {
    const [angle, ...stops] = options.bg_color.split(",");
    if (
      /^-?\d{1,3}(?:\.\d+)?$/.test(angle) &&
      stops.length >= 2 &&
      stops.every((v) => hex(v))
    ) {
      result.BACKGROUND = "url(#trophyBackground)";
      result.BACKGROUND_GRADIENT = `<defs><linearGradient id="trophyBackground" gradientTransform="rotate(${Number(angle)})">${stops.map((v, i) => `<stop offset="${(i / (stops.length - 1)) * 100}%" stop-color="${hex(v)}"/>`).join("")}</linearGradient></defs>`;
    }
  }
  if (
    typeof options.border_radius === "string" &&
    /^\d+(?:\.\d+)?$/.test(options.border_radius)
  ) {
    result.BORDER_RADIUS = Math.min(55, Number(options.border_radius));
  }
  return result;
};
export { trophyOverrides };
