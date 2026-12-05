import { ServiceError } from "../Types/index.js";
import { Logger } from "./Logger.js";
/**
 *
 */
async function* createAsyncIterable(callback, retries, delay) {
  for (let i = 0; i < retries; i++) {
    const isLastAttempt = i === retries - 1;
    try {
      const data = await callback({ attempt: i });
      yield data;
      return;
    } catch (e) {
      if (e instanceof ServiceError && isLastAttempt) {
        yield e;
        return;
      }
      yield null;
      Logger.error("GitHub request attempt failed");
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
export class Retry {
  maxRetries;
  retryDelay;
  constructor(maxRetries = 2, retryDelay = 1000) {
    this.maxRetries = maxRetries;
    this.retryDelay = retryDelay;
  }
  async fetch(callback) {
    let lastError = null;
    for await (const callbackResult of createAsyncIterable(
      callback,
      this.maxRetries,
      this.retryDelay,
    )) {
      const isError = callbackResult instanceof Error;
      if (callbackResult && !isError) {
        return callbackResult;
      }
      if (isError) {
        lastError = callbackResult;
      }
    }
    throw new Error(`Max retries (${this.maxRetries}) exceeded.`, {
      cause: lastError,
    });
  }
}
