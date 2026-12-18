import { Resolver } from 'node:dns/promises';
import { readFileSync, appendFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const domains = readFileSync('domains.txt', 'utf8').trimEnd().split(/\r?\n/);
assert.deepEqual(domains, JSON.parse(readFileSync('domains.json', 'utf8')));
assert.deepEqual(domains, [...new Set(domains)].sort());
for (const domain of domains) {
  assert.ok(domain.length <= 253 && domain.includes('.') &&
    domain.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)), domain);
}
const resolver = new Resolver({ timeout: 3000, tries: 2 });
async function check(domain) {
  try {
    const records = await resolver.resolveMx(domain + '.');
    return records.some(r => r.exchange && r.exchange !== '.') ? 'MX' : 'null MX';
  } catch (error) {
    return { ENODATA: 'no MX', ENOTFOUND: 'NXDOMAIN' }[error.code] || 'inconclusive';
  }
}
const rows = [];
for (let i = 0; i < domains.length; i += 5) {
  rows.push(...await Promise.all(domains.slice(i, i + 5).map(async d => [d, await check(d)])));
}
const review = rows.filter(([, status]) => status !== 'MX');
const summary = [
  '## Mail routing review',
  domains.length + ' domains checked, ' + review.length + ' to review.',
  'DNS results alone cannot identify a disposable email service.',
  '', '| Domain | DNS result |', '| --- | --- |',
  ...review.map(([d, status]) => '| ' + d + ' | ' + status + ' |'), ''
].join('\n');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
assert.ok(rows.some(([, status]) => status === 'MX'), 'No usable MX records found. Check the DNS resolver.');
