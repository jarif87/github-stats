import { GithubRepository } from "../Repository/GithubRepository.js";
import { UserInfo } from "../user_info.js";
import {
  queryUserActivity,
  queryUserAll,
  queryUserIssue,
  queryUserPullRequest,
  queryUserRepository,
} from "../Schemas/index.js";
import { Retry } from "../Helpers/Retry.js";
import { CONSTANTS } from "../utils.js";
import { EServiceKindError, ServiceError } from "../Types/index.js";
import { Logger } from "../Helpers/Logger.js";
import { requestGithubData } from "./request.js";
import { getTokenPool } from "../common/tokens.js";

export const TOKENS = getTokenPool().map(({ token }) => token);

export class GithubApiService extends GithubRepository {
  async requestUserAll(username) {
    return await this.executeQuery(queryUserAll, {
      username,
    });
  }

  async requestUserRepository(username) {
    return await this.executeQuery(queryUserRepository, {
      username,
    });
  }

  async requestUserActivity(username) {
    return await this.executeQuery(queryUserActivity, {
      username,
    });
  }

  async requestUserIssue(username) {
    return await this.executeQuery(queryUserIssue, {
      username,
    });
  }

  async requestUserPullRequest(username) {
    return await this.executeQuery(queryUserPullRequest, { username });
  }

  async requestUserInfo(username) {
    try {
      const result = await this.requestUserAll(username);
      if (result instanceof ServiceError) {
        return result;
      }
      return UserInfo.fromCombined(result);
    } catch {
      Logger.error(`Error fetching user info for username: ${username}`);
      return new ServiceError("Not found", EServiceKindError.NOT_FOUND);
    }
  }

  async executeQuery(query, variables) {
    try {
      const retry = new Retry(
        TOKENS.length,
        CONSTANTS.DEFAULT_GITHUB_RETRY_DELAY,
      );
      return await retry.fetch(async ({ attempt }) => {
        return await requestGithubData(query, variables, TOKENS[attempt]);
      });
    } catch (error) {
      if (error instanceof Error && error.cause instanceof ServiceError) {
        Logger.error("GitHub service request failed");
        return error.cause;
      }
      if (error instanceof Error && error.cause) {
        Logger.error("GitHub service request failed");
      } else {
        Logger.error("GitHub service request failed");
      }
      return new ServiceError("not found", EServiceKindError.NOT_FOUND);
    }
  }
}
