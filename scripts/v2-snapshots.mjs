import {readFileSync,writeFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {stats} from '../tests/fixtures/parity-data.js';
import {renderContributionsCard} from '../src/cards/contributions.js';
import {computeContributionStats} from '../src/fetchers/contributions.js';
registerHooks({resolve(s,c,n){return ['emoji-name-map','word-wrap'].includes(s)?{url:`fixture:${s}`,shortCircuit:true}:n(s,c);},load(u,c,n){return u==='fixture:emoji-name-map'?{format:'module',source:'export default new Map()',shortCircuit:true}:u==='fixture:word-wrap'?{format:'module',source:'export default (s)=>s',shortCircuit:true}:n(u,c);}});
const {renderStatsCard}=await import('../src/cards/stats.js');
const fixture=JSON.parse(readFileSync(new URL('../tests/fixtures/contributions-user.json',import.meta.url)));const calendar=fixture.data.user.contributionsCollection.contributionCalendar;
const data={username:fixture.data.user.login,year:2024,rangeKind:'year',...computeContributionStats(calendar.weeks.flatMap(w=>w.contributionDays),{fromDate:'2024-01-01',toDate:'2024-12-31',totalContributions:calendar.totalContributions})};
const outputs={'stats.svg':renderStatsCard(stats,{commits_year:2026}),'contributions.svg':renderContributionsCard(data,{animate:false}),'contributions-snake.svg':renderContributionsCard(data,{design:2,animate:false}),'contributions-helix.svg':renderContributionsCard(data,{design:3,animate:false})};
for(const [file,svg] of Object.entries(outputs)){const path=new URL(`../parity/golden/${file}`,import.meta.url);if(process.argv.includes('--update')){writeFileSync(path,svg);console.log('UPDATED',file);}else{if(readFileSync(path,'utf8')!==svg){console.error('FAIL',file);process.exitCode=1;}else console.log('PASS',file);}}
