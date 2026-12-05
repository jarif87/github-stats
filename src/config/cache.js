import { createClient } from "redis";
import { Logger } from "../Helpers/Logger.js";
import { CONSTANTS } from "../utils.js";

const enableCache = process.env.ENABLE_REDIS === "true";

class CacheProvider {
  static instance;
  client = null;

  constructor() {}

  static getInstance() {
    if (!CacheProvider.instance) {
      CacheProvider.instance = new CacheProvider();
    }
    return CacheProvider.instance;
  }

  async connect() {
    if (!enableCache || this.client?.isOpen) {
      return;
    }

    const client = createClient({
      socket: {
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: Number(process.env.REDIS_PORT) || 6379,
        connectTimeout: 350,
        reconnectStrategy: false,
      },
      disableOfflineQueue: true,
      username: process.env.REDIS_USERNAME || undefined,
      password: process.env.REDIS_PASSWORD || undefined,
    });

    client.on("error", (error) => {
      Logger.error(`Redis error: ${error.message}`);
    });

    await client.connect();
    this.client = client;
  }

  async get(key) {
    if (!enableCache) {
      return undefined;
    }

    try {
      if (!this.client?.isOpen) {
        await this.connect();
      }

      return await this.client?.get(key);
    } catch {
      return undefined;
    }
  }

  async set(key, value, ttlMs = CONSTANTS.REDIS_TTL) {
    if (!enableCache) {
      return;
    }

    try {
      if (!this.client?.isOpen) {
        await this.connect();
      }
      await this.client?.set(key, value, {
        PX: ttlMs,
      });
    } catch (error) {
      Logger.error(`Failed to set cache: ${error.message}`);
    }
  }

  async lock(key, owner) {
    if (!enableCache) {
      return undefined;
    }
    try {
      if (!this.client?.isOpen) {
        await this.connect();
      }
      return await this.client?.set(key, owner, { NX: true, PX: 9000 });
    } catch {
      return undefined;
    }
  }

  async unlock(key, owner) {
    if (!enableCache) {
      return;
    }
    try {
      await this.client?.eval(
        "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
        { keys: [key], arguments: [owner] },
      );
    } catch {
      Logger.warn("Redis lock release failed");
    }
  }

  async del(key) {
    if (!enableCache) {
      return;
    }

    try {
      if (!this.client?.isOpen) {
        await this.connect();
      }
      await this.client?.del(key);
    } catch (error) {
      Logger.error(`Failed to delete cache: ${error.message}`);
    }
  }
}

export const cacheProvider = CacheProvider.getInstance();
