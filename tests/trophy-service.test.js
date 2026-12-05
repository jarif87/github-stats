import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios from "axios";
import { readFileSync } from "node:fs";
import { GithubApiService } from "../src/Services/GithubApiService.js";
import { ServiceError } from "../src/Types/index.js";

const readMock = (name) =>
  JSON.parse(
    readFileSync(
      new URL(`../src/Services/__mocks__/${name}`, import.meta.url),
      "utf8",
    ),
  );

const successResponse = readMock("successGithubResponse.json");
const notFoundResponse = readMock("notFoundUserMock.json");
const rateLimitResponse = readMock("rateLimitMock.json");

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Trophy GitHub API service", () => {
  it("returns repository data on the first attempt", async () => {
    jest.spyOn(axios, "post").mockResolvedValue({
      data: successResponse.data,
    });

    const provider = new GithubApiService();
    const data = await provider.requestUserRepository("test");

    expect(data.repositories.totalCount).toBe(128);
  });

  it("returns a NOT_FOUND service error", async () => {
    jest.spyOn(axios, "post").mockResolvedValue({
      data: notFoundResponse.data,
    });

    const provider = new GithubApiService();
    const error = await provider.requestUserInfo("test");

    expect(error).toBeInstanceOf(ServiceError);
    expect(error.code).toBe(404);
  });

  it("returns a NOT_FOUND service error for a repository request", async () => {
    jest.spyOn(axios, "post").mockResolvedValue({
      data: notFoundResponse.data,
    });

    const provider = new GithubApiService();
    const error = await provider.requestUserRepository("test");

    expect(error).toBeInstanceOf(ServiceError);
    expect(error.code).toBe(404);
  });

  it("returns a RATE_LIMIT service error", async () => {
    jest.spyOn(axios, "post").mockResolvedValue({
      data: rateLimitResponse.rate_limit.data,
    });

    const provider = new GithubApiService();
    const error = await provider.requestUserRepository("test");

    expect(error).toBeInstanceOf(ServiceError);
    expect(error.code).toBe(419);
  });

  it("returns a RATE_LIMIT service error after the secondary rate limit response", async () => {
    jest
      .spyOn(axios, "post")
      .mockResolvedValueOnce({
        data: rateLimitResponse.rate_limit.data,
      })
      .mockResolvedValueOnce({
        data: rateLimitResponse.exceeded.data,
      });

    const provider = new GithubApiService();
    const error = await provider.requestUserRepository("test");

    expect(error).toBeInstanceOf(ServiceError);
    expect(error.code).toBe(419);
  });
});
