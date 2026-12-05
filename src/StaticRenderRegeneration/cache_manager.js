import { statSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { Logger } from "../Helpers/Logger.js";
import { existsSync } from "./utils.js";

export class CacheManager {
  constructor(revalidateTime, cacheFile) {
    this.revalidateTime = revalidateTime;
    this.cacheFile = cacheFile;
  }

  get cacheFilePath() {
    return `/tmp/${this.cacheFile}`;
  }

  get cacheFileExists() {
    return existsSync(this.cacheFilePath);
  }

  get cacheFileLastModified() {
    if (!this.cacheFileExists) {
      return null;
    }
    const fileInfo = statSync(this.cacheFilePath);
    return fileInfo.mtime ?? null;
  }

  get cacheFileLastModifiedGetTime() {
    const lastModified = this.cacheFileLastModified;
    if (lastModified === null) {
      return null;
    }
    return lastModified.getTime();
  }

  get isCacheValid() {
    if (this.cacheFileLastModifiedGetTime === null) {
      return false;
    }
    const currentTime = new Date().getTime();
    return currentTime - this.cacheFileLastModifiedGetTime <
      this.revalidateTime;
  }

  async save(response) {
    if (response === null) {
      return;
    }
    const text = await response.clone().text();
    const data = new TextEncoder().encode(text);

    void writeFile(this.cacheFilePath, data).catch(() => {
      Logger.warn("Failed to save cache file");
    });
  }
}
