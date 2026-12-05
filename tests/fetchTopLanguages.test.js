import { afterEach, describe, expect, it } from "@jest/globals";
import "@testing-library/jest-dom";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { fetchTopLanguages } from "../src/fetchers/top-languages.js";

const mock = new MockAdapter(axios);

afterEach(() => {
  mock.reset();
});

const data_langs = {
  data: {
    user: {
      repositories: {
        nodes: [
          {
            name: "test-repo-1",
            languages: {
              edges: [{ size: 100, node: { color: "#0f0", name: "HTML" } }],
            },
          },
          {
            name: "test-repo-2",
            languages: {
              edges: [{ size: 100, node: { color: "#0f0", name: "HTML" } }],
            },
          },
          {
            name: "test-repo-3",
            languages: {
              edges: [
                { size: 100, node: { color: "#0ff", name: "javascript" } },
              ],
            },
          },
          {
            name: "test-repo-4",
            languages: {
              edges: [
                { size: 100, node: { color: "#0ff", name: "javascript" } },
              ],
            },
          },
        ],
      },
    },
  },
};

const error = {
  errors: [
    {
      type: "NOT_FOUND",
      path: ["user"],
      locations: [],
      message: "Could not resolve to a User with the login of 'noname'.",
    },
  ],
};

describe("FetchTopLanguages", () => {
  it("should fetch correct language data while using the new calculation", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, data_langs);

    let repo = await fetchTopLanguages("anuraghazra", [], 0.5, 0.5);
    expect(repo).toStrictEqual({
      HTML: {
        color: "#0f0",
        count: 2,
        name: "HTML",
        size: 20.000000000000004,
      },
      javascript: {
        color: "#0ff",
        count: 2,
        name: "javascript",
        size: 20.000000000000004,
      },
    });
  });

  it("should fetch correct language data while excluding the 'test-repo-1' repository", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, data_langs);

    let repo = await fetchTopLanguages("anuraghazra", ["test-repo-1"]);
    expect(repo).toStrictEqual({
      HTML: {
        color: "#0f0",
        count: 1,
        name: "HTML",
        size: 100,
      },
      javascript: {
        color: "#0ff",
        count: 2,
        name: "javascript",
        size: 200,
      },
    });
  });

  it("should fetch correct language data while using the old calculation", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, data_langs);

    let repo = await fetchTopLanguages("anuraghazra", [], 1, 0);
    expect(repo).toStrictEqual({
      HTML: {
        color: "#0f0",
        count: 2,
        name: "HTML",
        size: 200,
      },
      javascript: {
        color: "#0ff",
        count: 2,
        name: "javascript",
        size: 200,
      },
    });
  });

  it("should rank languages by the number of repositories they appear in", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, data_langs);

    let repo = await fetchTopLanguages("anuraghazra", [], 0, 1);
    expect(repo).toStrictEqual({
      HTML: {
        color: "#0f0",
        count: 2,
        name: "HTML",
        size: 2,
      },
      javascript: {
        color: "#0ff",
        count: 2,
        name: "javascript",
        size: 2,
      },
    });
  });

  it("paginates all owned repositories and aggregates per-language repo counts", async () => {
    const firstPage = {
      data: {
        user: {
          repositories: {
            nodes: [
              {
                name: "repo-a",
                languages: {
                  edges: [
                    {
                      size: 100,
                      node: { color: "#f1e05a", name: "JavaScript" },
                    },
                    { size: 40, node: { color: "#3572A5", name: "Python" } },
                  ],
                },
              },
            ],
            pageInfo: { hasNextPage: true, endCursor: "page-1" },
          },
        },
      },
    };
    const secondPage = {
      data: {
        user: {
          repositories: {
            nodes: [
              {
                name: "repo-b",
                languages: {
                  edges: [
                    {
                      size: 200,
                      node: { color: "#f1e05a", name: "JavaScript" },
                    },
                    { size: 80, node: { color: "#3572A5", name: "Python" } },
                  ],
                },
              },
            ],
            pageInfo: { hasNextPage: false, endCursor: "page-2" },
          },
        },
      },
    };
    const requestVariables = [];
    mock
      .onPost("https://api.github.com/graphql")
      .replyOnce((config) => {
        requestVariables.push(JSON.parse(config.data).variables);
        return [200, firstPage];
      })
      .onPost("https://api.github.com/graphql")
      .replyOnce((config) => {
        requestVariables.push(JSON.parse(config.data).variables);
        return [200, secondPage];
      });

    const languages = await fetchTopLanguages("anuraghazra", [], 1, 1);

    expect(requestVariables).toEqual([
      { login: "anuraghazra", after: null },
      { login: "anuraghazra", after: "page-1" },
    ]);
    expect(languages).toEqual({
      JavaScript: {
        color: "#f1e05a",
        count: 2,
        name: "JavaScript",
        size: 600,
      },
      Python: {
        color: "#3572A5",
        count: 2,
        name: "Python",
        size: 240,
      },
    });
  });

  it("paginates language entries when a single repository has more than one page", async () => {
    const repositoryPage = {
      data: {
        user: {
          repositories: {
            nodes: [
              {
                name: "many-languages",
                languages: {
                  edges: [
                    {
                      size: 100,
                      node: { color: "#f1e05a", name: "JavaScript" },
                    },
                  ],
                  pageInfo: { hasNextPage: true, endCursor: "language-1" },
                },
              },
            ],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
        },
      },
    };
    const languagePage = {
      data: {
        user: {
          repository: {
            languages: {
              edges: [{ size: 50, node: { color: "#3572A5", name: "Python" } }],
              pageInfo: { hasNextPage: false, endCursor: "language-2" },
            },
          },
        },
      },
    };
    let languagePageRequest;
    mock
      .onPost("https://api.github.com/graphql")
      .replyOnce(200, repositoryPage)
      .onPost("https://api.github.com/graphql")
      .replyOnce((config) => {
        languagePageRequest = JSON.parse(config.data);
        return [200, languagePage];
      });

    const languages = await fetchTopLanguages("anuraghazra");

    expect(languagePageRequest.query).toContain("repositoryLanguagePage");
    expect(languagePageRequest.variables).toEqual({
      login: "anuraghazra",
      name: "many-languages",
      after: "language-1",
    });
    expect(languages).toEqual({
      JavaScript: {
        color: "#f1e05a",
        count: 1,
        name: "JavaScript",
        size: 100,
      },
      Python: {
        color: "#3572A5",
        count: 1,
        name: "Python",
        size: 50,
      },
    });
  });

  it("does not inflate repository counts when language edges are interleaved", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      data: {
        user: {
          repositories: {
            nodes: [
              {
                name: "repo-a",
                languages: {
                  edges: [
                    {
                      size: 100,
                      node: { color: "#f1e05a", name: "JavaScript" },
                    },
                    { size: 50, node: { color: "#3572A5", name: "Python" } },
                  ],
                },
              },
              {
                name: "repo-b",
                languages: {
                  edges: [
                    { size: 80, node: { color: "#3572A5", name: "Python" } },
                  ],
                },
              },
            ],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
        },
      },
    });

    const languages = await fetchTopLanguages("anuraghazra", [], 0, 1);
    expect(languages).toEqual({
      Python: { color: "#3572A5", count: 2, name: "Python", size: 2 },
      JavaScript: { color: "#f1e05a", count: 1, name: "JavaScript", size: 1 },
    });
  });

  it("should throw specific error when user not found", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, error);

    await expect(fetchTopLanguages("anuraghazra")).rejects.toThrow(
      "Could not resolve to a User with the login of 'noname'.",
    );
  });

  it("should throw other errors with their message", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      errors: [{ message: "Some test GraphQL error" }],
    });

    await expect(fetchTopLanguages("anuraghazra")).rejects.toThrow(
      "Some test GraphQL error",
    );
  });

  it("should throw error with specific message when error does not contain message property", async () => {
    mock.onPost("https://api.github.com/graphql").reply(200, {
      errors: [{ type: "TEST" }],
    });

    await expect(fetchTopLanguages("anuraghazra")).rejects.toThrow(
      "Something went wrong while trying to retrieve the language data using the GraphQL API.",
    );
  });
});
