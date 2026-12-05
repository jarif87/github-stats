import { afterEach, describe, expect, it } from "@jest/globals";
import { getTokenPool } from "../src/common/tokens.js";

const originalEnvironment = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnvironment };
});

describe("shared GitHub token pool", () => {
  it("uses numbered PAT variables in numeric order", () => {
    process.env = {
      PAT_3: "third",
      PAT_1: "first",
      PAT_2: "second",
    };

    expect(getTokenPool()).toEqual([
      { name: "PAT_1", token: "first" },
      { name: "PAT_2", token: "second" },
      { name: "PAT_3", token: "third" },
    ]);
  });

  it("accepts legacy trophy token aliases", () => {
    process.env = {
      GITHUB_TOKEN2: "legacy-two",
      GITHUB_TOKEN1: "legacy-one",
    };

    expect(getTokenPool()).toEqual([
      { name: "PAT_1", token: "legacy-one" },
      { name: "PAT_2", token: "legacy-two" },
    ]);
  });

  it("prefers PAT variables over aliases for the same slot", () => {
    process.env = {
      PAT_1: "preferred",
      GITHUB_TOKEN1: "legacy",
      GITHUB_TOKEN2: "legacy-two",
    };

    expect(getTokenPool()).toEqual([
      { name: "PAT_1", token: "preferred" },
      { name: "PAT_2", token: "legacy-two" },
    ]);
  });
});
