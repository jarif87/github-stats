// @ts-check

import { retryer } from "../common/retryer.js";
import { logger } from "../common/log.js";
import { excludeRepositories } from "../common/envs.js";
import { CustomError, MissingParamError } from "../common/error.js";
import { wrapTextMultiline } from "../common/fmt.js";
import { request } from "../common/http.js";

const REPOSITORIES_PER_PAGE = 100;
const LANGUAGES_PER_REPOSITORY = 20;

/**
 * Fetch one page of owned, non-fork repositories and their largest languages.
 *
 * @param {{ login: string, after: string | null }} variables GraphQL variables.
 * @param {string} token GitHub token.
 * @returns {Promise<import("axios").AxiosResponse>} GraphQL response.
 */
const fetcher = (variables, token) =>
  request(
    {
      query: `
        query userInfo($login: String!, $after: String) {
          user(login: $login) {
            repositories(
              ownerAffiliations: OWNER
              isFork: false
              first: ${REPOSITORIES_PER_PAGE}
              after: $after
            ) {
              nodes {
                name
                languages(
                  first: ${LANGUAGES_PER_REPOSITORY}
                  orderBy: { field: SIZE, direction: DESC }
                ) {
                  edges {
                    size
                    node {
                      color
                      name
                    }
                  }
                  pageInfo {
                    hasNextPage
                    endCursor
                  }
                }
              }
              pageInfo {
                hasNextPage
                endCursor
              }
            }
          }
        }
      `,
      variables,
    },
    {
      Authorization: `bearer ${token}`,
    },
  );

/**
 * Fetch another page of language entries for a repository with many languages.
 *
 * @param {{ login: string, name: string, after: string }} variables GraphQL variables.
 * @param {string} token GitHub token.
 * @returns {Promise<import("axios").AxiosResponse>} GraphQL response.
 */
const languagePageFetcher = (variables, token) =>
  request(
    {
      query: `
        query repositoryLanguagePage(
          $login: String!
          $name: String!
          $after: String
        ) {
          user(login: $login) {
            repository(name: $name) {
              languages(
                first: ${LANGUAGES_PER_REPOSITORY}
                after: $after
                orderBy: { field: SIZE, direction: DESC }
              ) {
                edges {
                  size
                  node {
                    color
                    name
                  }
                }
                pageInfo {
                  hasNextPage
                  endCursor
                }
              }
            }
          }
        }
      `,
      variables,
    },
    {
      Authorization: `bearer ${token}`,
    },
  );

/**
 * @typedef {import("./types").TopLangData} TopLangData Top languages data.
 */

const throwGraphQLError = (response) => {
  const errors = Array.isArray(response?.data?.errors)
    ? response.data.errors
    : [];
  if (errors.length === 0) {
    if (response?.status === 401 || response?.status === 403) {
      throw new CustomError(
        "GitHub denied access to repository language data. Check token permissions.",
        CustomError.GRAPHQL_ERROR,
      );
    }
    return;
  }

  logger.error("GitHub GraphQL request failed while fetching top languages");
  const firstError = errors[0];
  if (errors.some((error) => error?.type === "NOT_FOUND")) {
    throw new CustomError(
      firstError.message || "Could not fetch user.",
      CustomError.USER_NOT_FOUND,
    );
  }

  if (firstError?.message) {
    throw new CustomError(
      wrapTextMultiline(firstError.message, 90, 1)[0],
      response.statusText,
    );
  }

  throw new CustomError(
    "Something went wrong while trying to retrieve the language data using the GraphQL API.",
    CustomError.GRAPHQL_ERROR,
  );
};

const normalizeWeight = (value, fallback) => {
  if (value === undefined || value === null || String(value).trim() === "") {
    return fallback;
  }
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
};

/**
 * Fetch and aggregate languages across every owned, non-fork repository
 * visible to the configured GitHub token.
 *
 * @param {string} username GitHub username.
 * @param {string[]} exclude_repo Repository names to exclude.
 * @param {number|string} size_weight Weight applied to total language bytes.
 * @param {number|string} count_weight Weight applied to repository count.
 * @returns {Promise<TopLangData>} Aggregated language data.
 */
const fetchTopLanguages = async (
  username,
  exclude_repo = [],
  size_weight = 1,
  count_weight = 0,
) => {
  if (!username) {
    throw new MissingParamError(["username"]);
  }

  const sizeWeight = normalizeWeight(size_weight, 1);
  const countWeight = normalizeWeight(count_weight, 0);
  const excludedRepos = new Set([...exclude_repo, ...excludeRepositories]);
  /** @type {Map<string, { name: string, color: string | undefined, size: number, count: number }>} */
  const totals = new Map();

  const repositoryCursors = new Set();
  let after = null;
  let hasNextPage = true;
  while (hasNextPage) {
    const response = await retryer(fetcher, { login: username, after });
    throwGraphQLError(response);

    const user = response?.data?.data?.user;
    if (!user) {
      throw new CustomError(
        "Could not fetch user.",
        CustomError.USER_NOT_FOUND,
      );
    }

    const connection = user.repositories;
    if (!Array.isArray(connection?.nodes)) {
      throw new CustomError(
        "Invalid repository data",
        CustomError.GRAPHQL_ERROR,
      );
    }
    const repositories = connection.nodes;

    const selected = repositories.filter(
      (repository) => repository && !excludedRepos.has(repository.name),
    );
    const results = new Array(selected.length);
    let nextIndex = 0;
    const loadLanguages = async () => {
      while (nextIndex < selected.length) {
        const index = nextIndex++;
        const repository = selected[index];
        let connection = repository.languages;
        const edges = [];
        const cursors = new Set();
        while (connection) {
          if (!Array.isArray(connection.edges)) {
            throw new CustomError(
              "Invalid language data",
              CustomError.GRAPHQL_ERROR,
            );
          }
          edges.push(...connection.edges);
          if (connection.pageInfo?.hasNextPage !== true) {
            break;
          }
          const cursor = connection.pageInfo.endCursor;
          if (
            typeof repository.name !== "string" ||
            typeof cursor !== "string" ||
            cursors.has(cursor) ||
            cursors.size >= 100
          ) {
            throw new CustomError(
              "GitHub returned an invalid language pagination cursor.",
              CustomError.GRAPHQL_ERROR,
            );
          }
          cursors.add(cursor);
          const response = await retryer(languagePageFetcher, {
            login: username,
            name: repository.name,
            after: cursor,
          });
          throwGraphQLError(response);
          connection = response?.data?.data?.user?.repository?.languages;
          if (!connection) {
            throw new CustomError(
              `Could not fetch language data for repository ${repository.name}.`,
              CustomError.GRAPHQL_ERROR,
            );
          }
        }
        results[index] = edges;
      }
    };
    await Promise.all(
      Array.from({ length: Math.min(4, selected.length) }, loadLanguages),
    );
    for (const edges of results) {
      const seen = new Set();
      for (const edge of edges) {
        const name = edge?.node?.name;
        const size = Number(edge?.size);
        if (
          typeof name !== "string" ||
          !name ||
          !Number.isFinite(size) ||
          size < 0
        ) {
          continue;
        }
        const existing = totals.get(name) || {
          name,
          color: edge.node.color,
          size: 0,
          count: 0,
        };
        existing.size += size;
        if (!seen.has(name)) {
          existing.count++;
          seen.add(name);
        }
        if (!existing.color && edge.node.color) {
          existing.color = edge.node.color;
        }
        totals.set(name, existing);
      }
    }

    const pageInfo = connection?.pageInfo;
    hasNextPage = pageInfo?.hasNextPage === true;
    const nextCursor = pageInfo?.endCursor;
    if (
      hasNextPage &&
      (typeof nextCursor !== "string" ||
        repositoryCursors.has(nextCursor) ||
        repositoryCursors.size >= 100)
    ) {
      throw new CustomError(
        "GitHub returned an invalid repository pagination cursor.",
        CustomError.GRAPHQL_ERROR,
      );
    }
    if (hasNextPage) {
      repositoryCursors.add(nextCursor);
    }
    after = hasNextPage ? nextCursor : null;
  }

  const rankedLanguages = [...totals.values()].map((language) => ({
    ...language,
    size:
      Math.pow(language.size, sizeWeight) *
      Math.pow(language.count, countWeight),
  }));

  rankedLanguages.sort(
    (a, b) => b.size - a.size || a.name.localeCompare(b.name),
  );
  return Object.fromEntries(
    rankedLanguages.map((language) => [language.name, language]),
  );
};

export { fetcher, languagePageFetcher, fetchTopLanguages };
export default fetchTopLanguages;
