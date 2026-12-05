let previousSignature;
let previousPool;
const getTokenPool = () => {
  const indexes = new Set();

  for (const key of Object.keys(process.env)) {
    const match = /^PAT_(\d+)$/.exec(key);
    if (match) {
      indexes.add(Number(match[1]));
    }
  }

  for (const index of [1, 2]) {
    if (process.env[`GITHUB_TOKEN${index}`]) {
      indexes.add(index);
    }
  }

  const signature = JSON.stringify(
    [...indexes]
      .sort((a, b) => a - b)
      .map((index) => [
        index,
        process.env[`PAT_${index}`],
        process.env[`GITHUB_TOKEN${index}`],
      ]),
  );
  if (signature === previousSignature) {
    return previousPool;
  }
  previousSignature = signature;
  previousPool = [...indexes]
    .sort((a, b) => a - b)
    .map((index) => ({
      name: `PAT_${index}`,
      token:
        process.env[`PAT_${index}`] ||
        (index <= 2 ? process.env[`GITHUB_TOKEN${index}`] : undefined),
    }))
    .filter(({ token }) => Boolean(token));
  return previousPool;
};

const redactSecrets = (value) => {
  let text = String(value ?? "");
  const secrets = [
    ...getTokenPool().map(({ token }) => token),
    process.env.REDIS_PASSWORD,
    process.env.UPSTASH_REDIS_REST_TOKEN,
    process.env.WARM_SECRET,
    process.env.CRON_SECRET,
  ].filter(Boolean);
  for (const secret of secrets) {
    text = text.split(secret).join("[REDACTED]");
  }
  return text;
};

export { getTokenPool, redactSecrets };
