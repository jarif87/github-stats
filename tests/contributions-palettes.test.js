import { describe, expect, it } from "@jest/globals";
import {
  DEFAULT_PALETTE,
  getPalette,
  palettes,
  parseCellColors,
  sanitizeHexColor,
} from "../src/common/palettes.js";

describe("contribution palettes", () => {
  it("provides all twenty required palettes with exactly five colors", () => {
    expect(Object.keys(palettes)).toHaveLength(20);
    for (const colors of Object.values(palettes)) {
      expect(colors).toHaveLength(5);
      for (const color of colors) {
        expect(color).toMatch(/^[a-f0-9]{6}$/i);
      }
    }
  });

  it("uses github-green as the default and falls back for unknown palettes", () => {
    expect(DEFAULT_PALETTE).toBe("github-green");
    expect(getPalette("not-a-palette")).toEqual(getPalette("github-green"));
  });

  it("sanitizes three, six, and eight digit hexadecimal colors", () => {
    expect(sanitizeHexColor("abc")).toBe("#abc");
    expect(sanitizeHexColor("ff00aa")).toBe("#ff00aa");
    expect(sanitizeHexColor("aabbccdd")).toBe("#aabbccdd");
    expect(sanitizeHexColor("#ABCDEF")).toBe("#abcdef");
  });

  it("rejects values that could inject SVG or CSS", () => {
    expect(sanitizeHexColor("red")).toBeNull();
    expect(sanitizeHexColor("fff;fill:red")).toBeNull();
    expect(sanitizeHexColor("url(javascript:alert(1))")).toBeNull();
    expect(sanitizeHexColor('" onload="alert(1)')).toBeNull();
  });

  it("accepts only five valid custom cell colors", () => {
    const custom = "161b22,0e4429,006d32,26a641,39d353";
    expect(parseCellColors(custom)).toEqual([
      "#161b22",
      "#0e4429",
      "#006d32",
      "#26a641",
      "#39d353",
    ]);
    expect(parseCellColors("fff,000")).toEqual(getPalette());
    expect(parseCellColors("fff,000,abc,123,456;fill:red")).toEqual(
      getPalette(),
    );
  });
});
