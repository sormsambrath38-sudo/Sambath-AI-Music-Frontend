const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = process.cwd();
const htmlPath = path.join(root, 'index.html');
const html = fs.readFileSync(htmlPath);

async function main() {
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/' || pathname === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }
    if (pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    // Keep this test deterministic and prevent calls to live Supabase/Render services.
    await page.route('https://**/*', route => {
      const url = route.request().url();
      if (url.includes('cdn.jsdelivr.net/npm/@supabase/supabase-js@2')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: `window.supabase = {
            createClient: () => ({
              auth: {
                getSession: async () => ({ data: { session: { access_token: 'test-access-token', user: { id: 'test-user' } } }, error: null }),
                onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
              }
            })
          };`
        });
      }
      if (url.includes('sambath-ai-music-backend.onrender.com/api/v1/assistant')) {
        const body = route.request().postDataJSON() || {};
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, answer: 'AI TEST RESPONSE: ' + (body.action || 'unknown') })
        });
      }
      if (url.includes('/api/v1/music/jobs/test-song-001/audio')) {
        return route.fulfill({ status: 200, contentType: 'audio/mpeg', body: Buffer.from([0, 1, 2, 3, 4, 5, 6, 7]) });
      }
      if (url.includes('/api/v1/music/jobs/test-song-001')) {
        return route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify({ ok: true, job_id: 'test-song-001', title: 'Test Khmer Song', status: 'completed', audio_url: '/api/v1/music/jobs/test-song-001/audio' })
        });
      }
      if (url.includes('/api/v1/music/jobs')) {
        return route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify({ ok: true, jobs: [{ task_id: 'test-song-001', title: 'Test Khmer Song', status: 'completed', created_at: '2026-12-20T10:00:00.000Z' }] })
        });
      }
      if (url.includes('/api/v1/music/library/') && url.endsWith('/favorite') && route.request().method() === 'PATCH') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, favorite: { is_favorite: true } }) });
      }
      if (url.includes('/api/v1/music/library/favorites')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, favorites: [] }) });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, posts: [], songs: [], jobs: [], comments: [] })
      });
    });

    await page.goto(`http://127.0.0.1:${address.port}/`, { waitUntil: 'domcontentloaded' });

    const nav = page.locator('#appBottomNavigation button[data-view]');
    assert.equal(await nav.count(), 5, 'The mobile app must show five primary navigation tabs.');

    const destinations = ['home', 'community', 'create', 'songs', 'account'];
    const dock = page.locator('#appBottomNavigation');
    const initialDockBox = await dock.boundingBox();
    await page.evaluate(() => window.scrollTo(0, 0));
    for (const destination of destinations) {
      await page.locator(`#appBottomNavigation button[data-view="${destination}"]`).click();
      await page.waitForFunction(id => {
        const section = document.getElementById(id);
        const button = document.querySelector(`#appBottomNavigation button[data-view="${id}"]`);
        return section?.classList.contains('active') && button?.getAttribute('aria-current') === 'page';
      }, destination);
      const currentDockBox = await dock.boundingBox();
      assert.ok(Math.abs(currentDockBox.y - initialDockBox.y) <= 1 &&
        Math.abs(currentDockBox.height - initialDockBox.height) <= 1,
        `Bottom navigation shifted after selecting ${destination}.`);
    }

    // The bottom dock must remain fixed and stationary while the document scrolls.
    const dockStyle = await dock.evaluate(el => getComputedStyle(el).position);
    assert.equal(dockStyle, 'fixed', 'The mobile navigation dock must be fixed to the viewport.');
    const dockTransform = await dock.evaluate(el => getComputedStyle(el).transform);
    assert.equal(dockTransform, 'none', 'The mobile dock must not use a moving transform.');
    const viewportHeight = page.viewportSize().height;
    const initialDockBottom = initialDockBox.y + initialDockBox.height;
    assert.ok(Math.abs(initialDockBottom - viewportHeight) <= 1,
      'The five-tab dock must sit flush with the viewport bottom.');
    const documentHeight = await page.evaluate(() => document.body.scrollHeight);
    const scrollPositions = [Math.floor(documentHeight / 2), documentHeight, 0];
    for (const scrollY of scrollPositions) {
      await page.evaluate(y => window.scrollTo(0, y), scrollY);
      await page.waitForTimeout(30);
      const currentBox = await dock.boundingBox();
      assert.ok(Math.abs(currentBox.y - initialDockBox.y) <= 1 &&
        Math.abs(currentBox.height - initialDockBox.height) <= 1,
        'The five-tab dock must not move or resize while the page is swiped.');
    }

    // Exercise My Songs -> authenticated MP3 -> Mini Player -> Full Player.
    await page.locator('#appBottomNavigation button[data-view="songs"]').click();
    await page.waitForSelector('#songsList [data-job-card="test-song-001"]');
    await page.waitForSelector('#songsList [data-play-job="test-song-001"]');
    await page.locator('#songsList [data-play-job="test-song-001"]').click();
    await page.waitForFunction(() => {
      const player = document.getElementById('miniPlayer');
      return player?.classList.contains('active') && !!document.getElementById('miniPlayerTitle')?.textContent.includes('Test Khmer Song');
    });
    // Exercise Favorite and Play/Pause without allowing controls to resize the Mini Player.
    await page.evaluate(() => {
      const audio = document.querySelector('audio');
      if (!audio) return;
      window.__fakeAudioPaused = true;
      Object.defineProperty(audio, 'paused', { configurable: true, get: () => window.__fakeAudioPaused });
      audio.play = async () => { window.__fakeAudioPaused = false; audio.dispatchEvent(new Event('play')); };
      audio.pause = () => { window.__fakeAudioPaused = true; audio.dispatchEvent(new Event('pause')); };
    });
    const mini = page.locator('#miniPlayer');
    await mini.evaluate(el => {
      window.__miniControlBubbles = 0;
      el.addEventListener('click', () => { window.__miniControlBubbles += 1; });
    });
    const tapHighlight = await page.locator('#miniPlayerFavorite').evaluate(el => getComputedStyle(el).webkitTapHighlightColor);
    assert.equal(tapHighlight, 'rgba(0, 0, 0, 0)', 'Mini Player controls must suppress the Android/WebView tap highlight.');
    const miniBefore = await mini.boundingBox();
    const controlsBefore = await page.locator('#miniPlayer .mini-player-controls').boundingBox();
    await page.locator('#miniPlayerFavorite').click();
    await page.waitForFunction(() => document.getElementById('miniPlayerFavorite')?.getAttribute('aria-pressed') === 'true');
    const miniAfterFavorite = await mini.boundingBox();
    const controlsAfterFavorite = await page.locator('#miniPlayer .mini-player-controls').boundingBox();
    assert.ok(Math.abs(miniAfterFavorite.y-miniBefore.y)<=1 && Math.abs(miniAfterFavorite.height-miniBefore.height)<=1 &&
      Math.abs(controlsAfterFavorite.x-controlsBefore.x)<=1 && Math.abs(controlsAfterFavorite.width-controlsBefore.width)<=1,
      'Favorite state must not shift or resize the Mini Player controls.');
    await page.locator('#miniPlayerPlayPause').click();
    await page.waitForFunction(() => document.getElementById('miniPlayerPlayPause')?.textContent.includes('Ⅱ'));
    const miniAfterPlay = await mini.boundingBox();
    assert.ok(Math.abs(miniAfterPlay.y-miniBefore.y)<=1 && Math.abs(miniAfterPlay.height-miniBefore.height)<=1,
      'Play/Pause state must not shift or resize the Mini Player.');
    assert.equal(await page.evaluate(() => window.__miniControlBubbles), 0,
      'Favorite and Play/Pause taps must not bubble to the Mini Player container.');
    await page.locator('#miniPlayerClose').click();
    await page.waitForFunction(() => !document.getElementById('miniPlayer')?.classList.contains('active'));
    assert.equal(await page.evaluate(() => window.__miniControlBubbles), 0,
      'Close/Stop tap must not bubble to the Mini Player container.');
    await page.locator('#songsList [data-play-job="test-song-001"]').click();
    await page.waitForFunction(() => document.getElementById('miniPlayer')?.classList.contains('active'));
    await page.locator('#miniPlayer .mini-player-top').click();
    await page.waitForFunction(() => document.getElementById('fullPlayer')?.classList.contains('active'));
    assert.equal(await page.locator('#fullPlayerTitle').textContent(), 'Test Khmer Song',
      'Full Player must display the selected Library song.');
    const fullPlayerBox = await page.locator('#fullPlayer').boundingBox();
    const viewport = page.viewportSize();
    assert.ok(fullPlayerBox && Math.abs(fullPlayerBox.x) <= 1 &&
      Math.abs(fullPlayerBox.width - viewport.width) <= 2 &&
      Math.abs(fullPlayerBox.height - viewport.height) <= 2,
      'Full Player must cover the complete mobile viewport without horizontal clipping.');
    assert.equal(await page.locator('#fullPlayer').evaluate(el => el.parentElement === document.body), true,
      'Full Player must be outside constrained app containers.');
    assert.equal(await page.locator('#miniPlayer').evaluate(el => el.hidden), true,
      'Mini Player must be hidden while Full Player is open.');
    await page.locator('#fullPlayerClose').click();
    assert.equal(await page.locator('#fullPlayer').evaluate(el => el.classList.contains('active')), false,
      'Close must return from Full Player.');
    assert.equal(await page.locator('#miniPlayer').evaluate(el => el.hidden), false,
      'Mini Player must return after closing Full Player.');

    // Exercise Home AI tools with a deterministic mocked assistant API.
    await page.locator('#appBottomNavigation button[data-view="home"]').click();
    await page.locator('.home-action-card').nth(0).click();
    await page.locator('#companionStory').fill('A lonely night in the rain.');
    assert.equal(await page.locator('#homeCompanion').isVisible(), true, 'AI Companion panel must open from its Home card.');
    await page.locator('#homeCompanion button').first().click();
    await page.waitForFunction(() => document.querySelector('#companionOutput')?.textContent.includes('AI TEST RESPONSE: companion'));
    await page.locator('.home-action-card').nth(1).click();
    await page.locator('#blueprintTheme').fill('A love that cannot return.');
    assert.equal(await page.locator('#homeBlueprint').isVisible(), true, 'Song Blueprint panel must open from its Home card.');
    await page.locator('#homeBlueprint button').first().click();
    await page.waitForFunction(() => document.querySelector('#blueprintOutput')?.textContent.includes('AI TEST RESPONSE: lyrics_guide'));
    await page.locator('.home-action-card').nth(2).click();
    await page.locator('#doctorLyrics').fill('[Verse 1]\\nA story begins.\\n[Chorus]\\nI remember you.');
    assert.equal(await page.locator('#homeDoctor').isVisible(), true, 'Song Doctor panel must open from its Home card.');
    await page.locator('#homeDoctor button.primary').click();
    await page.waitForFunction(() => document.querySelector('#doctorOutput')?.textContent.includes('AI SEMANTIC REVIEW'));

    // An empty/stale player must not open as if a song were playing.
    await page.evaluate(() => {
      if (typeof currentMiniJob !== 'undefined') currentMiniJob = null;
      if (typeof miniAudio !== 'undefined') miniAudio.removeAttribute('src');
      if (typeof openFullPlayer === 'function') openFullPlayer();
    });
    assert.equal(await page.locator('#fullPlayer').evaluate(el => el.classList.contains('active')), false,
      'Full Player must stay closed when no song is selected.');

    await page.locator('#appBottomNavigation button[data-view="create"]').click();
    assert.equal(await page.locator('#create .creation-card').count(), 3,
      'Create Studio must present exactly three creation paths.');

    await page.locator('#create .creation-card').nth(0).click();
    assert.equal(await page.locator('#builder').isVisible(), true,
      'Choosing existing Lyrics must open the song builder.');
    await page.locator('#createBackButton').click();
    assert.equal(await page.locator('#chooseCreation').isVisible(), true,
      'The back control must return to the three creation choices.');

    await page.locator('#create .creation-card').nth(1).click();
    assert.equal(await page.locator('#creationAssistPanel').isVisible(), true,
      'Choosing AI-assisted Lyrics must open the Story Assistant.');

    await page.locator('#create .creation-card').nth(2).click();
    assert.match(await page.locator('#creationModeNotice').textContent(),
      /Instrumental|provider|មិនទាន់|រង់ចាំ/i,
      'Unsupported Instrumental generation must show an availability notice.');

    assert.deepEqual(pageErrors, [], 'The app raised uncaught browser errors: ' + pageErrors.join(' | '));
    console.log('Browser tests passed: five-tab navigation and all three Create Studio paths.');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
