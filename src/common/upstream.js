import { AsyncLocalStorage } from "node:async_hooks";
import { Agent } from "node:https";

const context = new AsyncLocalStorage();
const httpsAgent = new Agent({ keepAlive: true, maxSockets: 16 });
const upstreamOptions = () => ({
  httpsAgent,
  timeout: context.getStore() ? 6500 : 2500,
  signal: context.getStore(),
});
const withUpstreamDeadline = async (load) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7500);
  try {
    return await context.run(controller.signal, load);
  } finally {
    clearTimeout(timer);
  }
};
export { upstreamOptions, withUpstreamDeadline };
