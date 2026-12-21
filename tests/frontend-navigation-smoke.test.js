const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const ids = new Set([...html.matchAll(/\\bid=["']([^"']+)["']/g)].map(m => m[1]));

function collectAttribute(name) {
  return [...html.matchAll(new RegExp(name + '=["\\']([^"\\']+)["\\']', 'g'))].map(m => m[1]);
}

const views = collectAttribute('data-view');
const accountTargets = collectAttribute('data-account-target');
assert.ok(views.length >= 4, 'Expected primary app navigation buttons.');
for (const view of views) assert.ok(ids.has(view), 'Navigation target missing: #' + view);
assert.ok(accountTargets.length >= 4, 'Expected Account Menu shortcuts.');
for (const target of accountTargets) assert.ok(ids.has(target), 'Account shortcut target missing: #' + target);

console.log('Navigation smoke test passed: ' + views.length + ' views, ' + accountTargets.length + ' account shortcuts.');
