import { describe, expect, it, jest } from "@jest/globals";
import { Retry } from "../src/Helpers/Retry.js";

describe("Trophy retry helper", () => {
  it("returns a successful callback result", async () => {
    const retry = new Retry();
    const callback = jest.fn(() => ({ value: 1 }));

    await expect(retry.fetch(callback)).resolves.toEqual({ value: 1 });
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it("retries a synchronous callback failure", async () => {
    let countErrors = 0;
    const retryCount = 3;
    const retry = new Retry(retryCount, 0);

    await expect(
      retry.fetch(() => {
        countErrors++;
        throw new Error("Panic! Threw Error");
      }),
    ).rejects.toThrow(`Max retries (${retryCount}) exceeded.`);

    expect(countErrors).toBe(retryCount);
  });

  it("retries an asynchronous callback failure", async () => {
    let countErrors = 0;
    const retryCount = 3;
    const retry = new Retry(retryCount, 0);

    await expect(
      retry.fetch(async () => {
        countErrors++;
        await new Promise((_, reject) => setTimeout(reject, 1));
      }),
    ).rejects.toThrow(`Max retries (${retryCount}) exceeded.`);

    expect(countErrors).toBe(retryCount);
  });
});
