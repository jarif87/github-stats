const palettes = Object.freeze({
  "github-green": ["30363d", "0e4429", "006d32", "26a641", "39d353"],
  "github-dark": ["161b22", "0e4429", "006d32", "26a641", "39d353"],
  "ocean-blue": ["263746", "164e63", "0369a1", "0ea5e9", "7dd3fc"],
  "purple-haze": ["302a42", "4c1d95", "6d28d9", "a78bfa", "ddd6fe"],
  "sunset-orange": ["3d302a", "7c2d12", "c2410c", "f97316", "fdba74"],
  "fire-red": ["3b252b", "7f1d1d", "b91c1c", "ef4444", "fca5a5"],
  "pink-candy": ["3b2938", "831843", "be185d", "ec4899", "f9a8d4"],
  "teal-mint": ["203b3b", "115e59", "0f766e", "2dd4bf", "99f6e4"],
  "gold-yellow": ["3d3728", "854d0e", "a16207", "eab308", "fde68a"],
  "cyberpunk-neon": ["28203c", "4c1d95", "7e22ce", "d946ef", "22d3ee"],
  dracula: ["343746", "6272a4", "8be9fd", "bd93f9", "ff79c6"],
  "nord-ice": ["2e3440", "4c566a", "5e81ac", "81a1c1", "88c0d0"],
  monokai: ["3a3a32", "75715e", "a6e22e", "e6db74", "fd971f"],
  "matrix-green": ["142a1a", "14532d", "15803d", "22c55e", "86efac"],
  lava: ["3b251d", "7c2d12", "c2410c", "ea580c", "fbbf24"],
  aurora: ["27324a", "0f766e", "0d9488", "8b5cf6", "f0abfc"],
  grayscale: ["262626", "525252", "737373", "a3a3a3", "e5e5e5"],
  "rose-gold": ["3f3038", "9f6b7a", "c08497", "e8aeb7", "f6d6c8"],
  tokyonight: ["24283b", "414868", "565f89", "7aa2f7", "bb9af7"],
  forest: ["1b3022", "285943", "387a4b", "63a35c", "b7d8a3"],
});

const DEFAULT_PALETTE = "github-green";
const HEX_PATTERN = /^(?:[a-fA-F0-9]{3}|[a-fA-F0-9]{6}|[a-fA-F0-9]{8})$/;

const sanitizeHexColor = (value) => {
  if (typeof value !== "string") {
    return null;
  }
  const color = value.trim().replace(/^#/, "");
  return HEX_PATTERN.test(color) ? `#${color.toLowerCase()}` : null;
};

const getPalette = (name = DEFAULT_PALETTE) => {
  const selected = typeof name === "string" ? name.toLowerCase() : "";
  const colors = Object.hasOwn(palettes,selected) ? palettes[selected] : palettes[DEFAULT_PALETTE];
  return colors.map((color) => `#${color}`);
};

const parseCellColors = (value, fallback = getPalette()) => {
  if (typeof value !== "string") {
    return fallback;
  }
  const colors = value.split(",").map(sanitizeHexColor);
  return colors.length === 5 && colors.every(Boolean) ? colors : fallback;
};

export {
  palettes,
  DEFAULT_PALETTE,
  HEX_PATTERN,
  sanitizeHexColor,
  getPalette,
  parseCellColors,
};
