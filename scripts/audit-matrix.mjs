import { readFileSync } from 'node:fs';
import { renderContributionsCard } from '../src/cards/contributions.js';
import { computeContributionStats } from '../src/fetchers/contributions.js';
import { palettes } from '../src/common/palettes.js';
import { contrastRatio, contributionThemeNames, getBackgroundColorStops, resolveContributionColors } from '../src/common/themeAdapter.js';
const fixture = JSON.parse(readFileSync(new URL('../tests/fixtures/contributions-user.json', import.meta.url)));
const calendar = fixture.data.user.contributionsCollection.contributionCalendar;
const data = { username: fixture.data.user.login, year: 2024, rangeKind: 'year', ...computeContributionStats(calendar.weeks.flatMap(w => w.contributionDays), { fromDate:'2024-01-01', toDate:'2024-12-31', totalContributions:calendar.totalContributions, currentDate:'2024-12-31' }) };
let count = 0;
let minimum = Infinity;
const failures = [];
for (const [palette, values] of Object.entries(palettes)) {
  if (values.length !== 5 || values.some(v => !/^[a-f\d]{6}$/i.test(v))) failures.push(`invalid palette ${palette}`);
}
for (const theme of contributionThemeNames) {
  const colors = resolveContributionColors({ theme });
  const contrast = Math.min(...getBackgroundColorStops(colors.bgColor).flatMap(stop => [contrastRatio(colors.titleColor, stop), contrastRatio(colors.textColor, stop)]));
  minimum = Math.min(minimum, contrast);
  if (contrast < 3) failures.push(`contrast ${theme} ${contrast}`);
  for (const palette of Object.keys(palettes)) for (const layout of ['vertical','classic']) {
    const svg = renderContributionsCard(data, { theme, palette, layout, animate:false });
    count++;
    if (/\b(?:NaN|undefined|null)\b|\[object Object\]/.test(svg)) failures.push(`invalid value ${theme}/${palette}/${layout}`);
    process.stdout.write(JSON.stringify({ theme,palette,layout,svg })+'\n');
  }
}
console.error(`themes=${contributionThemeNames.length} palettes=${Object.keys(palettes).length} layouts=2 SVGs=${count} minimum_title_text_contrast=${minimum.toFixed(4)} failures=${failures.length}`);
for (const failure of failures) console.error(failure);
process.exitCode = failures.length ? 1 : 0;
