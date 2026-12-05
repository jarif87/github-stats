import assert from 'node:assert/strict';
import { test, afterEach } from 'node:test';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';

for (const key of Object.keys(process.env)) {
  if (/^(PAT_\d+|GITHUB_TOKEN[12])$/.test(key)) delete process.env[key];
}
process.env.PAT_1 = 'fixture-token-a';
process.env.GITHUB_TOKEN2 = 'fixture-token-b';
process.env.NODE_ENV = 'production';
delete process.env.CACHE_SECONDS;
delete process.env.WHITELIST;
delete process.env.GIST_WHITELIST;
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'emoji-name-map') return { url: 'audit:emoji', shortCircuit: true };
    if (specifier === 'axios') return { url: 'audit:axios', shortCircuit: true };
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === 'audit:emoji') return { format: 'module', source: 'export default new Map()', shortCircuit: true };
    if (url === 'audit:axios') return { format: 'module', source: 'const axios = (...args) => globalThis.auditHttp(...args); axios.post = (...args) => globalThis.auditHttp(...args); export default axios;', shortCircuit: true };
    return next(url, context);
  },
});
const {resetDataCache}=await import('../src/common/dataCache.js');
afterEach(resetDataCache);
const { retryer } = await import('../src/common/retryer.js');
const { getCardColors } = await import('../src/common/color.js');
const { renderError } = await import('../src/common/render.js');
const { Retry } = await import('../src/Helpers/Retry.js');
const { getContributionDateRange, computeContributionStats } = await import('../src/fetchers/contributions.js');
const { default: contributions } = await import('../api/contributions.js');
const { default: contributionStats } = await import('../api/contribution-stats.js');
const { default: statusUp } = await import('../api/status/up.js');
const { default: patInfo } = await import('../api/status/pat-info.js');
const { encodeHTML } = await import('../src/common/html.js');
const fixture = JSON.parse(readFileSync(new URL('../tests/fixtures/contributions-user.json', import.meta.url)));
fixture.data.user.createdAt = '2010-01-01T00:00:00Z';
const response = () => ({ headers: {}, setHeader(k, v) { this.headers[k] = v; }, send(body) { this.body = body; return body; } });
const RealDate = Date;
async function withClock(instant, fn) {
  let now = +new RealDate(instant);
  globalThis.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  };
  try { await fn((value) => { now = +new RealDate(value); }); }
  finally { globalThis.Date = RealDate; }
}
const failure = (status, message, headers = {}) => Object.assign(new Error('fixture HTTP error'), { response: { status, data: { message }, headers } });
test('token exhaustion never calls fetcher with undefined credentials', async () => {
  const seen = [];
  await assert.rejects(retryer(async (_, token) => { seen.push(token); return { data: { errors: [{ type: 'RATE_LIMITED' }] } }; }, {}), /rate limiting/);
  assert.deepEqual(seen, ['fixture-token-a', 'fixture-token-b']);
});
for (const [status, message] of [[401, 'Unauthorized'], [403, 'Resource not accessible'], [429, 'Too many requests'], [403, 'You have exceeded a secondary rate limit']]) {
  test(`rotate after HTTP ${status}: ${message}`, async () => {
    const seen = [];
    const result = await retryer(async (_, token) => { seen.push(token); if (seen.length === 1) throw failure(status, message); return { data: 'ok' }; }, {});
    assert.deepEqual(result, { data: 'ok' });
    assert.deepEqual(seen, ['fixture-token-a', 'fixture-token-b']);
  });
}
test('invalid gradient angle cannot reach SVG attributes', () => {
  const result = getCardColors({ theme: 'default', bg_color: '0\" onload=\"alert(1),fff,000' });
  assert.equal(typeof result.bgColor, 'string');
});
test('unknown theme and repeated color values fall back instead of throwing', () => {
  const expected = getCardColors({ theme: 'default' });
  assert.deepEqual(getCardColors({ theme: 'missing-theme', bg_color: ['fff','000'] }), expected);
});
test('error secondary text cannot introduce an SVG element', () => {
  const svg = renderError({ message: 'error', secondaryMessage: '</tspan><script>alert(1)</script>' });
  assert.ok(!svg.includes('<script>'));
});
test('XML encoder handles literal less-than followed by hash and forbidden controls', () => {
  const result = encodeHTML('<#\u0000\u0001');
  assert.ok(!result.includes('<') && !/[\u0000\u0001]/.test(result));
});
test('retry helper never logs a credential-bearing error object', async () => {
  const logs = [];
  const original = console.error;
  console.error = (...args) => logs.push(args);
  try {
    await assert.rejects(new Retry(1, 0).fetch(() => { throw Object.assign(new Error('fixture-token-a'), { config: { headers: { Authorization: 'fixture-token-b' } } }); }));
    assert.ok(!JSON.stringify(logs).includes('fixture-token-'));
  } finally { console.error = original; }
});
test('contributions TTL accounts for elapsed request time and fractional seconds', async () => {
  await withClock('2026-12-31T23:59:50.000Z', async (setTime) => {
    globalThis.auditHttp = async () => { setTime('2026-12-31T23:59:58.500Z'); return { data: fixture }; };
    const res = response();
    await contributions({ query: { username: 'fixture-user' } }, res);
    assert.match(res.headers['Cache-Control'], /(?:^|, )s-maxage=1(?:,|$)/);
  });
});
test('contribution error responses are not served stale', async () => {
  const res = response();
  await contributions({ query: {} }, res);
  assert.match(res.headers['Cache-Control'], /no-store/);
});
test('contribution statistics rolling card cannot cache past UTC midnight', async () => {
  await withClock('2026-12-31T23:59:59.000Z', async () => {
    globalThis.auditHttp = async () => ({ data: fixture });
    const res = response();
    await contributionStats({ query: { username: 'fixture-user' } }, res);
    assert.match(res.headers['Cache-Control'], /(?:^|, )s-maxage=1(?:,|$)/);
    assert.doesNotMatch(res.headers['Cache-Control'], /stale-while-revalidate/);
  });
});
test('uptime does not report a failed HTTP response as healthy', async () => {
  globalThis.auditHttp = async () => { throw failure(500, 'server error'); };
  const res = response();
  await statusUp({ query: {} }, res);
  assert.equal(res.body, false);
});
test('PAT diagnostics do not expose credential-bearing upstream errors', async () => {
  globalThis.auditHttp = async () => ({ data: { errors: [{ type: 'UNKNOWN', message: 'fixture-token-a' }] } });
  const res = response();
  await patInfo({}, res);
  assert.doesNotMatch(res.body, /fixture-token-a/);
});
test('UTC boundaries, leap day, rolling range and current streak', () => {
  for (const instant of ['2024-01-01T00:00:00Z','2024-02-28T12:00:00Z','2024-02-29T00:00:00Z','2024-12-31T23:59:59Z','2025-01-01T00:00:00Z']) {
    const clock = new Date(instant);
    const range = getContributionDateRange({ now: clock });
    assert.equal(range.fromDate, `${clock.getUTCFullYear()}-01-01`);
    assert.equal(range.toDate, instant.slice(0, 10));
    assert.equal(range.to, clock.toISOString());
    const rolling = getContributionDateRange({ now: clock, range: 'rolling' });
    assert.equal((Date.parse(rolling.toDate) - Date.parse(rolling.fromDate)) / 86400000 + 1, 365);
  }
  const stats = computeContributionStats([{date:'2024-02-28',contributionCount:2},{date:'2024-02-29',contributionCount:4}], { fromDate:'2024-02-28',toDate:'2024-03-01',currentDate:'2024-03-01',totalContributions:9 });
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.longestStreak, 2);
  assert.equal(stats.totalContributions, 9);
});
test('no token fails before any network call', async () => {
  delete process.env.PAT_1;
  delete process.env.GITHUB_TOKEN2;
  try {
    await assert.rejects(retryer(() => assert.fail('unexpected network call'), {}), /No GitHub API tokens/);
  } finally {
    process.env.PAT_1 = 'fixture-token-a';
    process.env.GITHUB_TOKEN2 = 'fixture-token-b';
  }
});
test('warm handler resolves year twice across midnight', async () => {
  await withClock('2026-12-31T23:59:59.000Z', async (setTime) => {
    const variables = [];
    globalThis.auditHttp = async (config) => { variables.push(config.data.variables); return { data: fixture }; };
    const first = response();
    await contributions({ query: { username: 'fixture-user' } }, first);
    setTime('2027-01-01T00:00:00.000Z');
    const second = response();
    await contributions({ query: { username: 'fixture-user' } }, second);
    assert.equal(variables[0].from, '2026-01-01T00:00:00Z');
    assert.equal(variables[1].from, '2027-01-01T00:00:00Z');
    assert.match(first.body, /2026 Contributions/);
    assert.match(second.body, /2027 Contributions/);
  });
});
test('subsecond TTL requires revalidation', async () => {
  await withClock('2026-12-31T23:59:59.500Z', async () => {
    globalThis.auditHttp = async () => ({ data: fixture });
    const res = response();
    await contributions({ query: { username: 'fixture-user' } }, res);
    assert.match(res.headers['Cache-Control'], /s-maxage=0/);
  });
});
test('explicit year before account creation is rejected by statistics endpoint', async () => {
  await withClock('2026-12-31T12:00:00.000Z', async () => {
    globalThis.auditHttp = async () => ({ data: fixture });
    const res = response();
    await contributionStats({ query: { username: 'fixture-user', year: '2009' } }, res);
    assert.match(res.body, /earlier than the GitHub account creation year/);
  });
});
test('access denial sends no-store before writing body', async () => {
  const { guardAccess } = await import('../src/common/access.js');
  const { blacklist } = await import('../src/common/blacklist.js');
  if (!blacklist.length) throw new Error('empty blacklist fixture');
  const res = response();
  const send = res.send;
  res.send = function(body) { assert.match(this.headers['Cache-Control'] || '', /no-store/); return send.call(this, body); };
  assert.equal(guardAccess({ res, id: blacklist[0], type: 'username', colors: {} }).isPassed, false);
});
test('non-background gradients are rejected without throwing', () => {
  const colors = getCardColors({ theme: 'default', title_color: '0,fff,000' });
  assert.equal(typeof colors.titleColor, 'string');
});
test('error SVG redacts configured credentials', () => {
  assert.doesNotMatch(renderError({ message: 'fixture-token-a', secondaryMessage: 'fixture-token-b' }), /fixture-token-/);
});
test('no fixed calendar years in contribution runtime modules', () => {
  for (const path of ['../api/contributions.js', '../api/contribution-stats.js', '../src/fetchers/contributions.js', '../src/cards/contributions.js', '../src/cards/contribution-stats.js', '../src/common/contributionOptions.js']) {
    const text = readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('http://www.w3.org/2000/svg', '');
    assert.doesNotMatch(text, /\b20\d{2}\b/, path);
  }
});
test('historical trophy year thresholds use UTC at the year boundary', async () => {
  const { UserInfo } = await import('../src/user_info.js');
  const trophy = JSON.parse(readFileSync(new URL('../tests/fixtures/trophy-user-info.json', import.meta.url)));
  trophy.createdAt = '2020-01-01T00:00:00Z';
  for (const repo of trophy.repositories.nodes) repo.createdAt = '2020-01-02T00:00:00Z';
  await withClock('2026-01-01T00:00:00Z', async () => {
    assert.equal(UserInfo.fromCombined(trophy).joined2020, 1);
  });
});
test('repeated locale parameters do not throw in locale validation', async () => {
  const { isLocaleAvailable } = await import('../src/translations.js');
  assert.equal(isLocaleAvailable(['en', 'fr']), false);
});
