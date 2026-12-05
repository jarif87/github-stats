import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";
import { EServiceKindError, ServiceError } from "../src/Types/index.js";
import { requestGithubData } from "../src/Services/request.js";

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Trophy GitHub request", () => {
  it("rejects partial GraphQL responses", async () => {
    jest.spyOn(axios, "post").mockResolvedValue({
      data: {
        data: { user: { login: "test" } },
        errors: [{ message: "Field access failed", type: "FORBIDDEN" }],
      },
    });

    await expect(
      requestGithubData("query { viewer { login } }", {}),
    ).rejects.toMatchObject({
      cause: EServiceKindError.UPSTREAM,
      code: 502,
      message: "Field access failed",
    });
  });

  it("returns the user object from a complete response", async () => {
    jest.spyOn(axios, "post").mockResolvedValue({
      data: {
        data: { user: { login: "octocat" } },
      },
    });

    await expect(
      requestGithubData("query { user { login } }", {}),
    ).resolves.toEqual({ login: "octocat" });
  });

  it("classifies rate-limit GraphQL errors", async () => {
    jest.spyOn(axios, "post").mockResolvedValue({
      data: {
        data: { user: null },
        errors: [{ message: "Rate limit exceeded", type: "RATE_LIMITED" }],
      },
    });

    await expect(
      requestGithubData("query { user { login } }", {}),
    ).rejects.toBeInstanceOf(ServiceError);
  });
});
