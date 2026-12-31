const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const ids = new Set([...html.matchAll(/id=["']([^"']+)["']/g)].map(m => m[1]));
const nav = html.match(/<div class="navlinks" id="appBottomNavigation"[\s\S]*?<\/div>/);
assert.ok(nav, 'Main bottom navigation container is missing.');
assert.equal((html.match(/id=[\"']appBottomNavigation[\"']/g)||[]).length, 1, 'Expected exactly one bottom navigation container.');

const targets = [...nav[0].matchAll(/data-view=["']([^"']+)["']/g)].map(m => m[1]);
assert.equal(targets.length, 5, 'Expected exactly five main navigation destinations: Home, AI Chat, Create Music, My Music, Community.');
assert.equal(new Set(targets).size, targets.length, 'Main navigation contains duplicate destinations.');
for (const target of targets) assert.ok(ids.has(target), 'Navigation target missing: #' + target);

const required = ['home', 'assistant', 'create', 'songs', 'community'];
for (const target of required) assert.ok(targets.includes(target), 'Required navigation destination missing: ' + target);

const profileControl = html.match(/<button[^>]*id=["']sambathProfileMenuToggle["'][^>]*>/);
assert.ok(profileControl, 'Account must remain accessible from the header profile avatar.');
assert.ok(ids.has('sambathProfileMenu'), 'The header profile menu must be present.');
assert.ok(ids.has('sambathChatHistorySheet'), 'The account menu must include the saved Chat History panel.');
for (const action of ['profile', 'history', 'credits', 'settings', 'signout']) {
  assert.ok(html.includes('data-profile-action="' + action + '"') || html.includes("data-profile-action='" + action + "'"),
    'The header profile menu must include the ' + action + ' action.');
}
assert.ok(!targets.includes('account'), 'Account must stay outside the five primary navigation tabs.');
assert.ok(ids.has('assistant'), 'The AI Assistant must be a standalone top-level view.');

const fullPlayer = html.match(/<div id="fullPlayer"[^>]*>/);
assert.ok(fullPlayer, 'Full Player container is missing.');
assert.match(fullPlayer[0], /aria-hidden="true"/, 'Full Player must start hidden.');

const opener = html.match(/function openFullPlayer\(\)\s*\{([\s\S]*?)\n\}/);
assert.ok(opener, 'Full Player open handler is missing.');
assert.match(opener[1], /!currentMiniJob/, 'Full Player must refuse to open without a selected song.');

console.log('Frontend smoke tests passed: five unique navigation destinations and guarded Full Player.');
