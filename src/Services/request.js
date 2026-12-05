import axios from "axios";
import { upstreamOptions } from "../common/upstream.js";
import { EServiceKindError, ServiceError } from "../Types/index.js";
import { redactSecrets } from "../common/tokens.js";
import { CONSTANTS } from "../utils.js";

/**
 * Classify GitHub GraphQL errors.
 * @param {Array<{ type?: string }>} errors GraphQL errors.
 * @returns {string} The normalized service error kind.
 */
function getGraphQLErrorKind(errors) {
  const errorTypes = errors.map((error) => error.type);

  if (errorTypes.some((type) => type?.includes(EServiceKindError.RATE_LIMIT))) {
    return EServiceKindError.RATE_LIMIT;
  }

  if (errorTypes.every((type) => type === EServiceKindError.NOT_FOUND)) {
    return EServiceKindError.NOT_FOUND;
  }

  return EServiceKindError.UPSTREAM;
}

/**
 * Convert a non-success GitHub response into a service error.
 * @param {any} responseData GitHub response payload.
 * @returns {never} Always throws a ServiceError.
 */
function handleError(responseData) {
  let isRateLimitExceeded = false;
  const arrayErrors = responseData?.errors || [];

  if (Array.isArray(arrayErrors) && arrayErrors.length > 0) {
    isRateLimitExceeded = arrayErrors.some((error) =>
      error.type?.includes(EServiceKindError.RATE_LIMIT),
    );
  }

  if (responseData?.message) {
    isRateLimitExceeded = responseData.message
      .toLowerCase()
      .includes("rate limit");
  }

  if (isRateLimitExceeded) {
    throw new ServiceError("Rate limit exceeded", EServiceKindError.RATE_LIMIT);
  }

  throw new ServiceError("unknown error", EServiceKindError.NOT_FOUND);
}

/**
 * Send a GitHub GraphQL request and return the authenticated user data.
 * @param {string} query GraphQL query string.
 * @param {object} variables GraphQL variables.
 * @param {string} [token] GitHub access token.
 * @returns {Promise<object>} Authenticated user data.
 */
export async function requestGithubData(query, variables, token = "") {
  const response = await axios.post(
    process.env.GITHUB_API || CONSTANTS.DEFAULT_GITHUB_API,
    { query, variables },
    {
      ...upstreamOptions(),
      headers: {
        Authorization: `bearer ${token}`,
      },
    },
  );
  const responseData = response.data;

  if (responseData?.errors?.length) {
    console.error("GitHub GraphQL request failed");

    throw new ServiceError(
      redactSecrets(
        responseData.errors.map((error) => error.message).join("; "),
      ),
      getGraphQLErrorKind(responseData.errors),
    );
  }

  if (responseData?.data?.user) {
    return responseData.data.user;
  }

  throw handleError(responseData);
}
