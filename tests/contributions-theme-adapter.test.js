import { describe, expect, it } from "@jest/globals";
import {
  contrastRatio,
  contributionThemeNames,
  getBackgroundColorStops,
  getBackgroundRepresentative,
  getContributionTheme,
  resolveContributionColors,
} from "../src/common/themeAdapter.js";

describe("contribution theme adapter", () => {
  it("combines all unique themes from both upstream theme catalogues", () => {
    expect(contributionThemeNames).toHaveLength(101);
    expect(getContributionTheme("flat").source).toBe(
      "github-profile-trophy",
    );
    expect(getContributionTheme("dracula").source).toBe(
      "github-readme-stats",
    );
    expect(getContributionTheme("not-a-theme").name).toBe("default");
  });

  it("maps trophy themes without changing either source theme catalogue", () => {
    const flat = getContributionTheme("flat");
    expect(flat.bg_color).toMatch(/^#?[a-f0-9]+$/i);
    expect(flat.title_color).toMatch(/^#?[a-f0-9]+$/i);
    expect(flat.text_color).toMatch(/^#?[a-f0-9]+$/i);
    expect(flat.icon_color).toMatch(/^#?[a-f0-9]+$/i);
    expect(flat.border_color).toMatch(/^#?[a-f0-9]+$/i);
  });

  it("sanitizes solid and gradient backgrounds", () => {
    const gradient = resolveContributionColors({
      theme: "ambient_gradient",
    });
    expect(Array.isArray(gradient.bgColor)).toBe(true);
    expect(gradient.bgColor[0]).toBe("35");

    const hostile = resolveContributionColors({
      theme: "dracula",
      bg_color: 'url(javascript:alert("x"))',
    });
    expect(hostile.bgColor).toBe("#282a36");
  });

  it("keeps title and body text at a minimum 3:1 contrast ratio", () => {
    for (const theme of contributionThemeNames) {
      const colors = resolveContributionColors({ theme });
      for (const stop of getBackgroundColorStops(colors.bgColor)) {
        expect(contrastRatio(colors.titleColor, stop)).toBeGreaterThanOrEqual(
          3,
        );
        expect(contrastRatio(colors.textColor, stop)).toBeGreaterThanOrEqual(
          3,
        );
      }
    }
  });

  it("sanitizes custom colors and keeps readable text contrast", () => {
    const colors = resolveContributionColors({
      theme: "dracula",
      title_color: "000",
      text_color: "fff",
      icon_color: "abc",
      border_color: "aabbcc",
      bg_color: "ffffff",
    });
    expect(colors.titleColor).toBe("#000000");
    expect(colors.textColor).toBe("#000000");
    expect(colors.iconColor).toBe("#abc");
    expect(colors.borderColor).toBe("#aabbcc");
    expect(
      contrastRatio(
        colors.textColor,
        getBackgroundRepresentative(colors.bgColor),
      ),
    ).toBeGreaterThanOrEqual(3);
  });
});
