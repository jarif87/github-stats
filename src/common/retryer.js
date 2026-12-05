// @ts-check

import { CustomError } from "./error.js";
import { logger } from "./log.js";
import { getTokenPool } from "./tokens.js";

const RETRIES = getTokenPool().length;

const retryer = async (fetcher, variables, retries = 0) => {
  const pool = getTokenPool();
  if (!pool.length) {
    throw new CustomError("No GitHub API tokens found", CustomError.NO_TOKENS);
  }

  let lastFailure = "rate-limit";

  const limit = pool.length;
  const deadline = Date.now() + 2500;
  for (let index = retries; index < limit; index++) {
    if (index > retries && Date.now() >= deadline) {
      break;
    }
    let response;
    try {
      response = await fetcher(variables, pool[index].token, index);
    } catch (error) {
      if (!error?.response) {
        throw error;
      }
      response = error.response;
    }
    const errors = Array.isArray(response?.data?.errors)
      ? response.data.errors
      : [];
    const message = String(response?.data?.message || "");
    const errorMessages = errors
      .map((error) => String(error?.message || ""))
      .join(" ");
    const rateLimited =
      response?.status === 429 ||
      /rate.?limit/i.test(message) ||
      (response?.status === 403 &&
        response?.headers?.["x-ratelimit-remaining"] === "0") ||
      errors.some(
        (error) =>
          error?.type === "RATE_LIMITED" ||
          /rate.?limit/i.test(String(error?.message || "")),
      );
    const credentialFailed =
      response?.status === 401 ||
      /^(Bad credentials|Sorry\. Your account was suspended\.)$/i.test(message);
    const permissionDenied =
      response?.status === 403 ||
      errors.some(
        (error) =>
          ["FORBIDDEN", "UNAUTHORIZED", "INSUFFICIENT_SCOPES"].includes(
            String(error?.type || "").toUpperCase(),
          ) ||
          /resource not accessible|forbidden|permission denied|not authorized/i.test(
            String(error?.message || ""),
          ),
      ) ||
      /resource not accessible|forbidden|permission denied|not authorized/i.test(
        errorMessages,
      );

    if (!rateLimited && !credentialFailed && !permissionDenied) {
      return response;
    }

    lastFailure = rateLimited
      ? "rate-limit"
      : credentialFailed
        ? "credentials"
        : "permissions";
    logger.log(
      index < limit - 1
        ? `${pool[index].name} failed; trying the next configured token`
        : `${pool[index].name} failed; no more configured tokens remain`,
    );

    if (index === limit - 1 && permissionDenied && errors.length > 0) {
      // Let the endpoint translate the final GraphQL error into its normal SVG.
      return response;
    }
  }

  if (lastFailure === "credentials") {
    throw new CustomError(
      "All configured GitHub tokens were rejected. Check that they are active and belong to an accessible account.",
      CustomError.NO_TOKENS,
    );
  }
  if (lastFailure === "permissions") {
    throw new CustomError(
      "GitHub denied access with every configured token. Check profile and repository read permissions.",
      CustomError.GRAPHQL_ERROR,
    );
  }
  throw new CustomError(
    "Downtime due to GitHub API rate limiting",
    CustomError.MAX_RETRY,
  );
};

export { retryer, RETRIES };
export default retryer;
