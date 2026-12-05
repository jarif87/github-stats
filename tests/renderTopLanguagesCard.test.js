import { describe, expect, it } from "@jest/globals";
import { queryAllByTestId, queryByTestId } from "@testing-library/dom";
import "@testing-library/jest-dom";
import {
  MIN_CARD_WIDTH,
  cartesianToPolar,
  degreesToRadians,
  getDefaultLanguagesCountByLayout,
  getLongestLang,
  getCircleLength,
  normalizeLayout,
  polarToCartesian,
  radiansToDegrees,
  renderTopLanguages,
  trimTopLanguages,
} from "../src/cards/top-languages.js";
import { themes } from "../themes/index.js";

const langs = {
  HTML: { color: "#e34c26", name: "HTML", size: 400 },
  Python: { color: "#3572A5", name: "Python", size: 300 },
  "C++": { color: "#f34b7d", name: "C++", size: 150 },
  Shell: { color: "#89e051", name: "Shell", size: 80 },
  JavaScript: { color: "#f1e05a", name: "JavaScript", size: 70 },
  Vim: { color: "#199f4b", name: "Vim Script", size: 50 },
  CSS: { color: "#563d7c", name: "CSS", size: 40 },
  CMake: { color: "#427819", name: "CMake", size: 30 },
  Go: { color: "#00ADD8", name: "Go", size: 20 },
  Rust: { color: "#dea584", name: "Rust", size: 10 },
  Kotlin: { color: "#A97BFF", name: "Kotlin", size: 8 },
  Ruby: { color: "#701516", name: "Ruby", size: 5 },
};

const renderIntoDocument = (data, options) => {
  document.body.innerHTML = renderTopLanguages(data, options);
  return document.body;
};

describe("top languages helper functions", () => {
  it("returns the longest language", () => {
    expect(getLongestLang(Object.values(langs)).name).toBe("JavaScript");
  });

  it("converts between degrees and radians", () => {
    expect(degreesToRadians(180)).toBe(Math.PI);
    expect(radiansToDegrees(Math.PI)).toBe(180);
  });

  it("converts polar and cartesian coordinates", () => {
    expect(polarToCartesian(100, 100, 60, 0)).toStrictEqual({
      x: 160,
      y: 100,
    });
    expect(cartesianToPolar(100, 100, 160, 100)).toStrictEqual({
      radius: 60,
      angleInDegrees: 0,
    });
    expect(getCircleLength(50)).toBeCloseTo(314.159, 2);
  });

  it("returns ten languages as the default for every layout", () => {
    expect(getDefaultLanguagesCountByLayout({})).toBe(10);
    expect(getDefaultLanguagesCountByLayout({ layout: "normal" })).toBe(10);
    expect(getDefaultLanguagesCountByLayout({ layout: "bars" })).toBe(10);
    expect(getDefaultLanguagesCountByLayout({ layout: "pie" })).toBe(10);
    expect(getDefaultLanguagesCountByLayout({ layout: "ranked" })).toBe(10);
    expect(getDefaultLanguagesCountByLayout({ layout: "horizontal" })).toBe(10);
    expect(getDefaultLanguagesCountByLayout({ layout: "column" })).toBe(10);
  });

  it("normalizes legacy layout names into the existing designs and the new column chart", () => {
    expect(normalizeLayout("compact")).toBe("normal");
    expect(normalizeLayout("donut")).toBe("pie");
    expect(normalizeLayout("donut-vertical")).toBe("pie");
    expect(normalizeLayout("column-chart")).toBe("column");
    expect(normalizeLayout("vertical-bars")).toBe("column");
    expect(normalizeLayout("ranked")).toBe("ranked");
  });

  it("returns only the ten largest languages by default", () => {
    const result = trimTopLanguages(langs);
    expect(result.langs).toHaveLength(10);
    expect(result.langs[0].name).toBe("HTML");
    expect(result.langs[9].name).toBe("Rust");
  });

  it("supports a smaller language count and hidden languages", () => {
    const result = trimTopLanguages(langs, 4, ["HTML"]);
    expect(result.langs.map((lang) => lang.name)).toEqual([
      "Python",
      "C++",
      "Shell",
      "JavaScript",
    ]);
  });

  it("never returns more than ten languages", () => {
    expect(trimTopLanguages(langs, 20).langs).toHaveLength(10);
  });
});

describe("top languages card designs", () => {
  it("renders the stacked bar design by default", () => {
    const body = renderIntoDocument(langs);
    expect(queryByTestId(body, "header")).toHaveTextContent(
      "Most Used Languages",
    );
    expect(queryByTestId(body, "stacked-bar")).toBeInTheDocument();
    expect(queryAllByTestId(body, "lang-name")).toHaveLength(10);
    expect(queryAllByTestId(body, "lang-progress")).toHaveLength(10);
  });

  it("renders the individual progress-bar design", () => {
    const body = renderIntoDocument(langs, { layout: "bars" });
    expect(queryAllByTestId(body, "lang-name")).toHaveLength(10);
    expect(queryAllByTestId(body, "lang-progress")).toHaveLength(10);
    expect(queryByTestId(body, "stacked-bar")).not.toBeInTheDocument();
  });

  it("renders the pie and donut design", () => {
    const body = renderIntoDocument(langs, { layout: "pie" });
    expect(queryByTestId(body, "language-donut")).toBeInTheDocument();
    expect(queryAllByTestId(body, "lang-pie")).toHaveLength(10);
    expect(queryAllByTestId(body, "lang-name")).toHaveLength(10);
  });

  it("renders the ranked horizontal chart design", () => {
    const body = renderIntoDocument(langs, { layout: "ranked" });
    expect(queryByTestId(body, "ranked-chart")).toBeInTheDocument();
    expect(queryAllByTestId(body, "lang-name")).toHaveLength(10);
    expect(queryAllByTestId(body, "lang-progress")).toHaveLength(10);
  });

  it("renders the fifth compact horizontal bar design without label/value overlap", () => {
    const body = renderIntoDocument(langs, {
      layout: "horizontal",
      card_width: 280,
    });
    const rows = body.querySelectorAll(".horizontal-lang-row");
    const names = body.querySelectorAll(".horizontal-lang-row .lang-name");
    const values = body.querySelectorAll(".horizontal-lang-row .lang-value");
    const bars = body.querySelectorAll(
      ".horizontal-lang-row [data-testid='lang-progress']",
    );
    expect(rows).toHaveLength(10);
    expect(names).toHaveLength(10);
    expect(values).toHaveLength(10);
    expect(bars).toHaveLength(10);
    for (const value of values) {
      expect(value.getAttribute("text-anchor")).toBe("end");
      expect(Number(value.getAttribute("x"))).toBe(230);
    }
  });

  it("renders ten distinct colorful vertical bars with a theme", () => {
    const sameColorLanguages = Object.fromEntries(
      Object.values(langs).map((lang) => [
        lang.name,
        { ...lang, color: "#777777" },
      ]),
    );
    const body = renderIntoDocument(sameColorLanguages, {
      layout: "column",
      theme: "radical",
    });
    const bars = queryAllByTestId(body, "column-bar");
    const colors = bars.map((bar) => bar.getAttribute("fill"));
    const heights = bars.map((bar) => Number(bar.getAttribute("height")));

    expect(queryByTestId(body, "column-chart")).toBeInTheDocument();
    expect(bars).toHaveLength(10);
    expect(new Set(colors).size).toBe(10);
    expect(queryAllByTestId(body, "lang-name")).toHaveLength(10);
    expect(heights[0]).toBeCloseTo(145);
    expect(heights[1]).toBeCloseTo(108.75);
    expect(queryByTestId(body, "card-bg")).toHaveAttribute("fill", "#141321");
  });

  it("keeps the column chart inside the minimum card width", () => {
    const body = renderIntoDocument(langs, {
      layout: "column",
      card_width: 280,
      langs_count: 10,
    });
    const svg = body.querySelector("svg");

    expect(svg).toHaveAttribute("width", "280");
    expect(svg).toHaveAttribute("height", "290");
    expect(queryAllByTestId(body, "column-bar")).toHaveLength(10);
    expect(body.querySelectorAll(".column-value")).toHaveLength(0);
    expect(body.innerHTML).not.toContain("undefined");
  });

  it("keeps legacy layout aliases without adding extra designs", () => {
    const stacked = renderTopLanguages(langs, { layout: "normal" });
    const compact = renderTopLanguages(langs, { layout: "compact" });
    const pie = renderTopLanguages(langs, { layout: "pie" });
    const donut = renderTopLanguages(langs, { layout: "donut" });
    const donutVertical = renderTopLanguages(langs, {
      layout: "donut-vertical",
    });
    const column = renderTopLanguages(langs, { layout: "column" });
    const columnAlias = renderTopLanguages(langs, {
      layout: "column-chart",
    });
    expect(compact).toBe(stacked);
    expect(donut).toBe(pie);
    expect(donutVertical).toBe(pie);
    expect(columnAlias).toBe(column);
  });

  it("uses the selected theme and custom color overrides", () => {
    const body = renderIntoDocument(langs, {
      theme: "radical",
      title_color: "5a0",
      text_color: "ffffff",
      bg_color: "101010",
      border_color: "303030",
    });
    expect(queryByTestId(body, "card-bg")).toHaveAttribute("fill", "#101010");
    expect(body.querySelector("style").textContent).toContain("fill: #5a0");
    expect(body.querySelector("style").textContent).toContain("fill: #ffffff");
    expect(themes.radical).toBeDefined();
  });

  it("renders a custom title", () => {
    const body = renderIntoDocument(langs, { custom_title: "My Languages" });
    expect(queryByTestId(body, "header")).toHaveTextContent("My Languages");
  });

  it("supports card width and enforces the minimum width", () => {
    const wide = renderIntoDocument(langs, { card_width: 600 });
    expect(wide.querySelector("svg")).toHaveAttribute("width", "600");
    const narrow = renderIntoDocument(langs, { card_width: 100 });
    expect(narrow.querySelector("svg")).toHaveAttribute(
      "width",
      String(MIN_CARD_WIDTH),
    );
  });

  it("supports hide title, hide border and hide progress", () => {
    const body = renderIntoDocument(langs, {
      hide_title: true,
      hide_border: true,
      hide_progress: true,
    });
    expect(queryByTestId(body, "header")).not.toBeInTheDocument();
    expect(queryByTestId(body, "card-bg")).toHaveAttribute(
      "stroke-opacity",
      "0",
    );
    expect(queryByTestId(body, "stacked-bar")).not.toBeInTheDocument();
    expect(queryAllByTestId(body, "lang-name")).toHaveLength(10);
  });

  it("supports a custom language count", () => {
    const body = renderIntoDocument(langs, { langs_count: 3 });
    expect(queryAllByTestId(body, "lang-name")).toHaveLength(3);
  });

  it("supports byte display values", () => {
    const body = renderIntoDocument(langs, {
      layout: "bars",
      langs_count: 2,
      stats_format: "bytes",
    });
    expect(body.textContent).toContain("400.0 B");
    expect(body.textContent).toContain("300.0 B");
  });

  it("escapes language names and rejects unsafe language colors", () => {
    const unsafe = {
      "<script>alert(1)</script>": {
        color: 'red" onload="alert(1)',
        name: "<script>alert(1)</script>",
        size: 100,
      },
    };
    const body = renderIntoDocument(unsafe, { layout: "bars" });
    expect(body.querySelector("script")).not.toBeInTheDocument();
    expect(body.querySelector('[onload="alert(1)"]')).not.toBeInTheDocument();
    expect(body.textContent).toContain("<script>alert(1)</script>");
    expect(body.innerHTML).toContain("#858585");
  });

  it("shows the no-data message for an empty language result", () => {
    const body = renderIntoDocument({});
    expect(body.textContent).toContain("No languages data.");
  });

  it("disables animations when requested", () => {
    const svg = renderTopLanguages(langs, { disable_animations: true });
    expect(svg).toContain("animation-duration: 0s !important");
  });
});
