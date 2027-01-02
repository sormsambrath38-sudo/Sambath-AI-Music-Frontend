const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = process.cwd();
const htmlPath = path.join(root, 'index.html');
const html = fs.readFileSync(htmlPath);
const assistantRequests = [];
const assistantHistoryRequests = [];

async function main() {
  let assistantContext = null;
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const requestedPath = pathname === '/' ? 'index.html' : pathname.startsWith('/') ? pathname.slice(1) : pathname;
    const filePath = path.resolve(root, requestedPath);
    if (filePath !== root && !filePath.startsWith(root + path.sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    if (pathname === '/favicon.ico' && !fs.existsSync(filePath)) {
      res.writeHead(204);
      res.end();
      return;
    }
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const extension = path.extname(filePath).toLowerCase();
    const contentTypes = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.webmanifest': 'application/manifest+json; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.ico': 'image/x-icon'
    };
    res.writeHead(200, { 'content-type': contentTypes[extension] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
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
      getSession: async () => ({ data: { session: { access_token: 'test-access-token', user: { id: 'test-user', email: 'test@example.test', user_metadata: {} } } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { role: 'user', credits: 0 }, error: null })
        })
      })
    })
  })
};`
        });
      }
      if (url.includes('sambath-ai-music-backend.onrender.com/api/v1/membership/plans')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, plans: [] }) });
      }
      if (url.includes('sambath-ai-music-backend.onrender.com/api/v1/assistant/conversations')) {
        const method = route.request().method();
        assistantHistoryRequests.push({ method, url });
        const isMessages = /\/messages(?:\?|$)/.test(url);
        const responseBody = method === 'GET'
          ? (isMessages
              ? { ok: true, conversation: { id: 'test-conversation-id', title: 'Test conversation' }, messages: [
                  { role: 'user', content: 'Earlier saved user message' },
                  { role: 'assistant', content: 'Earlier saved assistant reply' }
                ], has_more: false }
              : { ok: true, conversations: [{ id: 'test-conversation-id', title: 'Test conversation' }] })
          : method === 'POST'
            ? { ok: true, conversation: { id: 'test-conversation-id', title: 'New conversation' } }
            : { ok: true, archived: true };
        return route.fulfill({ status: method === 'POST' ? 201 : 200, contentType: 'application/json', body: JSON.stringify(responseBody) });
      }
      if (url.includes('sambath-ai-music-backend.onrender.com/api/v1/assistant') && !url.includes('/api/v1/assistant/conversations')) {
        const body = route.request().postDataJSON() || {};
        assistantRequests.push(body);
        // Blueprint returns JSON because prepareSongBlueprint parses structured fields.
        const answer = body.action === 'song_blueprint'
          ? JSON.stringify({
              story_summary: 'AI TEST RESPONSE: song_blueprint',
              story_emotion: 'Longing',
              desired_music_feeling: 'Melancholic',
              core_message: 'A story of memory',
              song_structure: 'Verse 1 → Chorus → Verse 2 → Bridge → Final Chorus',
              original_hook_direction: 'A memorable original hook',
              vocal_direction: 'Tender male solo vocal',
              instruments_arrangement: 'Soft piano and warm strings',
              tempo_groove: 'Slow 68 BPM',
              draft_song_description: 'A melancholic Khmer ballad'
            })
          : ['companion_chat', 'generate_lyrics'].includes(body.action)
            ? (String(body.message || body.goal || '').toLowerCase().includes('description')
                ? 'SONG DESCRIPTION: A slow Khmer heartbreak ballad with tender male vocals, soft piano, blues guitar and restrained drums.'
                : 'TITLE: Chat Draft Title\n\nLYRICS:\n[Verse 1]\nA new original lyric.\n\n### Story notes\n**Keep the emotion clear.**')
            : 'AI TEST RESPONSE: ' + (body.action || 'unknown');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, answer, history_saved: true, usage_recorded: true })
        });
      }
      if (url.includes('/api/v1/community/posts') && route.request().method() === 'GET') {
        return route.fulfill({
          status: 200, contentType: 'application/json',
          body: JSON.stringify({ ok: true, posts: [
            { id: 'owner-post-001', user_id: 'test-user', author_display_name: 'Test Owner', body: 'My community song', visibility: 'public', song_task_id: 'song-001', media_url: 'https://example.test/photo.jpg', media_mime_type: 'image/jpeg', created_at: '2026-12-22T10:00:00.000Z' },
            { id: 'other-post-002', user_id: 'other-user', author_display_name: 'Other Creator', body: 'A community photo', visibility: 'public', media_url: 'https://example.test/other.jpg', media_mime_type: 'image/jpeg', created_at: '2026-12-22T11:00:00.000Z' }
          ] })
        });
      }
      if (url.includes('/api/v1/community/posts/') && route.request().method() === 'PATCH') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
      }
      if (url.includes('/api/v1/community/posts/') && route.request().method() === 'DELETE') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
      }
      if (url.includes('/api/v1/community/reports') && route.request().method() === 'POST') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
      }
      if (url.includes('/api/v1/community/blocks/') && route.request().method() === 'PUT') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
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

    // The approved Premium Dark theme is the first-run default, and Ivory/Violet Day Mode remains selectable.
    await page.waitForSelector('#sambathThemeQuick');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark',
      'Fresh installs must start in Premium Dark Mode.');
    await page.locator('#sambathProfileMenuToggle').click();
    await page.locator('#sambathProfileMenu [data-profile-action="settings"]').click();
    await page.waitForSelector('#toggleAccountSettings');
    await page.waitForSelector('#sambathThemeMode');
    await page.locator('#sambathThemeMode').selectOption('light');
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
    assert.equal(await page.locator('html').evaluate(node => getComputedStyle(node).getPropertyValue('--panel').trim()), '#fff',
      'Ivory/Violet Day Mode must use a light surface palette.');
    await page.locator('#sambathThemeMode').selectOption('dark');
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    assert.equal(await page.evaluate(() => localStorage.getItem('sambath-theme-mode')), 'dark',
      'The selected theme mode must be saved locally.');
    assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#100d19',
      'The Android browser chrome must follow the active dark theme.');
    const mobileNavigation = await page.locator('#appBottomNavigation').evaluate(el => {
      const rect = el.getBoundingClientRect();
      return { left: rect.left, right: rect.right, bottom: rect.bottom, width: rect.width, viewportWidth: innerWidth, viewportHeight: innerHeight };
    });
    assert.ok(mobileNavigation.width <= mobileNavigation.viewportWidth + 1,
      'Bottom navigation must not overflow the mobile viewport horizontally.');
    assert.ok(Math.abs(mobileNavigation.bottom - mobileNavigation.viewportHeight) <= 2,
      'Bottom navigation must remain anchored to the mobile viewport bottom.');
    // Exercise fixed navigation and document bounds across common narrow Android viewport sizes.
    for (const viewport of [
      { width: 320, height: 640 },
      { width: 360, height: 740 },
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 412, height: 915 },
      { width: 432, height: 960 }
    ]) {
      await page.setViewportSize(viewport);
      const responsiveBounds = await page.evaluate(() => {
        const nav = document.querySelector('#appBottomNavigation').getBoundingClientRect();
        return {
          documentWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          viewportWidth: window.innerWidth,
          navLeft: nav.left,
          navRight: nav.right,
          navBottom: nav.bottom,
          viewportHeight: window.innerHeight
        };
      });
      assert.ok(responsiveBounds.documentWidth <= viewport.width + 1 &&
        responsiveBounds.bodyWidth <= viewport.width + 1,
        'The app must not create horizontal overflow at ' + viewport.width + 'px: ' + JSON.stringify(responsiveBounds));
      assert.ok(responsiveBounds.navLeft >= -1 &&
        responsiveBounds.navRight <= viewport.width + 1 &&
        Math.abs(responsiveBounds.navBottom - responsiveBounds.viewportHeight) <= 2,
        'The five-tab navigation must remain inside the viewport at ' + viewport.width + 'px: ' + JSON.stringify(responsiveBounds));
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#sambathThemeQuick');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark',
      'The selected theme must persist after a page reload.');

    // Verify the visible app language changes in both directions, not only that locale dictionaries exist.
    await page.locator('#appLangEn').click();
    await page.waitForFunction(() => document.documentElement.dataset.appLanguage === 'en');
    const englishNavigation = await page.locator('#appBottomNavigation .nav-label').allTextContents();
    assert.deepEqual(englishNavigation, ['Home', 'AI Chat', 'Create', 'My Music', 'Community'],
      'Switching to English must translate all five primary navigation labels.');
    assert.equal(await page.locator('#createHeading').textContent(), '🎼 Create Music',
      'Create Studio heading must switch to English.');
    assert.equal(await page.locator('#createTitleLabel').textContent(), 'Song title',
      'Create Studio field labels must switch to English.');
    assert.match(await page.locator('#home .hero p').textContent(), /Turn your stories and emotions into meaningful songs\./,
      'Home hero description must switch to English.');
    assert.match(await page.locator('#home .hero button[data-view="assistant"]').textContent(), /Start creating with AI/,
      'Home hero CTA must switch to English.');
    assert.equal(await page.locator('#home .home-action-card').nth(1).locator('h3').textContent(), 'Create Music',
      'Home action cards must switch to English.');
    assert.equal(await page.locator('#assistantChatInput').getAttribute('placeholder'), 'Write your message...',
      'AI Chat composer placeholder must switch to English.');
    assert.equal(await page.locator('#assistantReferenceSummary').textContent(), 'Optional reference material',
      'AI Chat reference controls must switch to English.');
    assert.equal(await page.locator('#communityFeed .cf-head h2').textContent(), 'Community',
      'Community heading must switch to English.');
    assert.equal(await page.locator('#cfPostText').getAttribute('placeholder'), 'What would you like to share with the community?',
      'Community composer placeholder must switch to English.');
    await page.evaluate(() => useAssistantSkill('description'));
    assert.match(await page.locator('#assistantChatInput').inputValue(), /Write a detailed production-ready Song Description/,
      'AI Chat specialist prompt must use English when English UI is selected.');

    await page.locator('#appLangKm').click();
    await page.waitForFunction(() => document.documentElement.dataset.appLanguage === 'km');
    const khmerNavigation = await page.locator('#appBottomNavigation .nav-label').allTextContents();
    assert.deepEqual(khmerNavigation, ['ទំព័រដើម', 'AI Chat', 'បង្កើតចម្រៀង', 'ចម្រៀងរបស់ខ្ញុំ', 'សហគមន៍'],
      'Switching back to Khmer must restore all five primary navigation labels.');
    assert.match(await page.locator('#home .hero p').textContent(), /បម្លែងរឿងរ៉ាវ និងអារម្មណ៍របស់អ្នក/,
      'Home hero description must return to Khmer.');
    assert.match(await page.locator('#home .hero button[data-view="assistant"]').textContent(), /ចាប់ផ្ដើមជជែក/,
      'Home hero CTA must return to Khmer.');
    assert.equal(await page.locator('#assistantChatInput').getAttribute('placeholder'), 'សរសេរសាររបស់អ្នក...',
      'AI Chat composer placeholder must return to Khmer.');
    assert.equal(await page.locator('#communityFeed .cf-head h2').textContent(), 'សហគមន៍',
      'Community heading must return to Khmer.');
    await page.evaluate(() => useAssistantSkill('description'));
    assert.match(await page.locator('#assistantChatInput').inputValue(), /ជួយសរសេរ Song Description លម្អិត/,
      'AI Chat specialist prompt must use Khmer when Khmer UI is selected.');

    // Calculate rendered text contrast against the composited flat background layers.
    // Gradient artwork is intentionally excluded; these targets sit on token-based UI surfaces.
    await page.locator('#sambathProfileMenuToggle').click();
    await page.locator('#sambathProfileMenu [data-profile-action="settings"]').click();
    await page.waitForSelector('#toggleAccountSettings');
    await page.locator('#sambathThemeMode').selectOption('light');
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
    const lightContrast = await page.evaluate(() => {
      const parse = value => {
        const match = String(value).match(/rgba?\(([^)]+)\)/);
        if (!match) return null;
        const parts = match[1].split(',').map(Number);
        return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
      };
      const composite = (front, back) => ({
        r: front.r * front.a + back.r * (1-front.a),
        g: front.g * front.a + back.g * (1-front.a),
        b: front.b * front.a + back.b * (1-front.a),
        a: 1
      });
      const luminance = color => {
        const channel = value => {
          const c = value / 255;
          return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        };
        return 0.2126*channel(color.r) + 0.7152*channel(color.g) + 0.0722*channel(color.b);
      };
      const read = selector => {
        const el = document.querySelector(selector);
        if (!el) return null;
        const style = getComputedStyle(el);
        const foreground = parse(style.color);
        if (!foreground) return null;
        let background = { r:255, g:255, b:255, a:1 };
        // Composite from the outermost ancestor toward the text element.
        // Each descendant surface must be painted over its already-composited parent.
        const ancestors = [];
        for (let node=el; node; node=node.parentElement) ancestors.push(node);
        for (const node of ancestors.reverse()) {
          const layer = parse(getComputedStyle(node).backgroundColor);
          if (layer && layer.a > 0) background = composite(layer, background);
        }
        const fg = luminance(foreground), bg = luminance(background);
        const ratio = (Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05);
        const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
        return { ratio, required: large ? 3 : 4.5, color: style.color, background: style.backgroundColor };
      };
      return {
        homeCardHeading: read('#home .home-action-card h3'),
        homeCardDescription: read('#home .home-action-card p'),
        assistantHeading: read('#assistant .assistant-studio-heading h2'),
        assistantSubtitle: read('#assistant .assistant-subtitle'),
        assistantHistoryStatus: read('#assistantHistoryStatus'),
        createHeading: read('#createHeading'),
        createTitleLabel: read('#createTitleLabel'),
        songsHeading: read('#songs .section-title h2'),
        librarySongMeta: read('#songsList .library-song-card .library-song-meta'),
        communityHeading: read('#community .cf-head h2'),
        communityCounts: read('#communityFeed .cf-post .cf-counts')
      };
    });
    for (const [name, result] of Object.entries(lightContrast)) {
      assert.ok(result, 'Missing light-mode contrast target: ' + name);
      assert.ok(result.ratio >= result.required,
        name + ' must meet WCAG AA contrast ' + result.required + ':1; got ' + result.ratio.toFixed(2) + ':1.');
    }
    await page.locator('#sambathThemeMode').selectOption('dark');
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    await page.locator('button[data-view="home"]').first().click();

    // Verify Preview-style navigation starts each destination screen at the top.
    await page.evaluate(() => window.scrollTo(0, 520));
    await page.locator('#appBottomNavigation button[data-view="assistant"]').click();
    await page.waitForFunction(() => document.getElementById('assistant')?.classList.contains('active'));
    await page.waitForFunction(() => Math.abs(window.scrollY) <= 2, null, { timeout: 1500 });
    assert.ok(Math.abs(await page.evaluate(() => window.scrollY)) <= 2,
      'Each primary tab must open at the top (within 2px of the viewport origin), matching the App Preview navigation.');
    await page.locator('#appBottomNavigation button[data-view="home"]').click();
    await page.waitForFunction(() => document.getElementById('home')?.classList.contains('active'));

    // Exercise the role-aware Community Post Studio with mocked community APIs.
    await page.locator('#appBottomNavigation button[data-view="community"]').click();
    await page.waitForFunction(() => document.getElementById('community')?.classList.contains('active'));
    await page.evaluate(() => {
      communityCurrentUserId = 'test-user';
      return loadCommunityFeed();
    });
    // Authentication/bootstrap callbacks can finish after the first navigation click.
    // Re-select Community after the mocked feed request completes, then assert the post is visible.
    await page.locator('#appBottomNavigation button[data-view="community"]').click();
    await page.waitForFunction(() => document.getElementById('community')?.classList.contains('active'));
    // Guard the top-level view hierarchy so inactive Home cannot hide sibling views.
    for (const viewId of ['assistant', 'community', 'create', 'songs', 'account']) {
      assert.equal(await page.locator('#' + viewId).evaluate((node) => node.parentElement === document.querySelector('main')),
        true, viewId + ' must remain a top-level sibling view under main.');
    }
    await page.waitForSelector('.cf-post[data-post-id="owner-post-001"]', { state: 'visible', timeout: 10000 });
    await page.waitForSelector('.cf-post[data-post-id="other-post-002"]');

    const ownerPost = page.locator('.cf-post[data-post-id="owner-post-001"]');
    await ownerPost.locator('button[aria-label="Post options"]').click();
    const postStudio = page.locator('#communityDialog');
    await postStudio.waitFor({ state: 'visible' });
    assert.match(await page.locator('#communityDialogTitle').textContent(), /SAMBATH Post Studio/);
    assert.equal(await postStudio.getByRole('button', { name: /Edit post|កែសម្រួល Post/ }).count(), 1,
      'Owners must be able to edit their own post.');
    assert.equal(await postStudio.getByRole('button', { name: /Delete post|លុប Post/ }).count(), 1,
      'Owners must be able to delete their own post.');
    assert.equal(await postStudio.getByRole('button', { name: /Share post|ចែករំលែក Post/ }).count(), 1,
      'Public posts must offer sharing.');
    assert.equal(await postStudio.getByRole('button', { name: /Copy post link|ចម្លងតំណ Post/ }).count(), 1,
      'Public posts must offer copy link.');
    assert.equal(await postStudio.getByRole('button', { name: /Report post|រាយការណ៍ Post/ }).count(), 0,
      'Owners must not see report actions for their own post.');
    assert.equal(await postStudio.getByRole('button', { name: /Block creator|បិទគណនីអ្នកបង្ហោះ/ }).count(), 0,
      'Owners must not see block actions for their own post.');
    assert.equal(await postStudio.getByRole('button', { name: /Music post|Post មានបទចម្រៀង/ }).count(), 1,
      'Music posts must be identified in the action sheet.');
    assert.equal(await postStudio.getByRole('button', { name: /Photo \/ video post|Post មានរូបភាព\/វីដេអូ/ }).count(), 1,
      'Media posts must be identified in the action sheet.');
    await postStudio.getByRole('button', { name: /Close|បិទ/ }).click();

    const otherPost = page.locator('.cf-post[data-post-id="other-post-002"]');
    await otherPost.locator('button[aria-label="Post options"]').click();
    await postStudio.waitFor({ state: 'visible' });
    assert.equal(await postStudio.getByRole('button', { name: /Report post|រាយការណ៍ Post/ }).count(), 1,
      'Members must be able to report another creator’s post from the three-dot menu.');
    assert.equal(await postStudio.getByRole('button', { name: /Block creator|បិទគណនីអ្នកបង្ហោះ/ }).count(), 1,
      'Members must be able to block another creator from the three-dot menu.');
    assert.equal(await postStudio.getByRole('button', { name: /Edit post|កែសម្រួល Post/ }).count(), 0,
      'Members must not be able to edit another creator’s post.');
    assert.equal(await postStudio.getByRole('button', { name: /Delete post|លុប Post/ }).count(), 0,
      'Members must not be able to delete another creator’s post.');
    await postStudio.getByRole('button', { name: /Block creator|បិទគណនីអ្នកបង្ហោះ/ }).click();
    await postStudio.getByRole('button', { name: /Block account|បិទគណនី/ }).click();
    await page.waitForFunction(() => document.getElementById('cfStatus')?.textContent.includes('Account blocked') ||
      document.getElementById('cfStatus')?.textContent.includes('បានបិទគណនី'));
    await otherPost.locator('button[aria-label="Post options"]').click();
    await postStudio.waitFor({ state: 'visible' });
    await postStudio.getByRole('button', { name: /Report post|រាយការណ៍ Post/ }).click();
    await postStudio.waitFor({ state: 'visible' });
    assert.match(await page.locator('#communityDialogTitle').textContent(), /Report|រាយការណ៍/);
    await postStudio.getByRole('button', { name: /Cancel|បោះបង់/ }).click();


    const nav = page.locator('#appBottomNavigation button[data-view]');
    assert.equal(await nav.count(), 5, 'The mobile app must show five primary navigation tabs.');

    const destinations = ['home', 'assistant', 'create', 'songs', 'community'];
    const expectedTabLabels = ['ទំព័រដើម', 'AI Chat', 'បង្កើតចម្រៀង', 'ចម្រៀងរបស់ខ្ញុំ', 'សហគមន៍'];
    assert.deepEqual(await nav.locator('.nav-label').allTextContents(), expectedTabLabels,
      'Primary navigation must use the five approved Studio labels in the correct order.');
    assert.equal(await page.locator('.sambath-brand .brand-mark').count(), 1,
      'The header must retain the official music-note brand mark.');
    assert.equal(await page.locator('.sambath-brand .brand-copy strong').textContent(), 'SAMBATH AI MUSIC',
      'The header must show the approved SAMBATH AI MUSIC brand name.');
    assert.equal(await page.locator('.sambath-brand .brand-copy small').textContent(),
      'YOUR STORY · YOUR EMOTION · YOUR MUSIC', 'The header tagline must remain under the brand name.');
    assert.equal(await page.locator('#appLangKm').count(), 1, 'The Khmer language control must remain available.');
    assert.equal(await page.locator('#appLangEn').count(), 1, 'The English language control must remain available.');
    assert.equal(await page.locator('#sambathProfileMenuToggle').count(), 1,
      'The Supabase-backed profile control must remain in the header.');
    assert.equal(await page.locator('#sambathHeaderAvatarImage').isVisible(), false,
      'A guest must not display a broken or empty profile image.');
    assert.equal(await page.locator('#sambathHeaderAvatarFallback').isVisible(), true,
      'A guest must see the circular fallback avatar beside the language controls.');

    await page.locator('#sambathProfileMenuToggle').click();
    assert.equal(await page.locator('#sambathProfileMenu').isVisible(), true,
      'The header profile menu must open when its avatar is tapped.');
    for (const label of ['My Profile', 'Chat History', 'My Credits', 'Account Settings']) {
      assert.equal(await page.locator('#sambathProfileMenu').getByRole('menuitem', { name: new RegExp(label) }).count(), 1,
        'The profile menu must include ' + label + '.');
    }
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#sambathProfileMenu').isVisible(), false,
      'Escape must close the profile menu.');
    assert.equal(await page.locator('#homeRecentSongs').count(), 1,
      'Home must include the real recent-songs section.');
    assert.equal(await page.locator('[data-create-mode]').count(), 2,
      'Create Music must expose Simple and Professional form modes.');
    assert.equal(await page.locator('[data-library-filter]').count(), 4,
      'My Music must expose the four preview-style song filters.');

    assert.equal(await page.locator('#appBottomNavigation button[data-view="account"]').count(), 0,
      'Account must remain outside the five primary navigation tabs.');
    assert.equal(await page.locator('#sambathProfileMenuToggle').count(), 1,
      'Account must remain accessible from the header profile control.');
    assert.equal(await page.locator('#assistant').count(), 1,
      'The unified AI Assistant must exist as one standalone top-level view.');

    // Create Studio must be a direct music form; creative AI tools live only in AI Chat.
    await page.locator('#appBottomNavigation button[data-view="create"]').click();
    await page.waitForFunction(() => document.getElementById('create')?.classList.contains('active'));
    assert.equal(await page.locator('#builder').isVisible(), true,
      'Create Music must open directly to the music creation form.');
    for (const selector of ['#chooseCreation', '#creationAssistPanel', '#lyricsAssistant', '#songDescriptionBuilder']) {
      assert.equal(await page.locator(selector).isVisible(), false,
        selector + ' must not create a second AI assistant entry point inside Create Music.');
    }
    await page.locator('#appBottomNavigation button[data-view="assistant"]').click();
    await page.waitForFunction(() => document.getElementById('assistant')?.classList.contains('active'));
    assert.equal(await page.locator('[data-assistant-mode="simple"]').getAttribute('aria-pressed'), 'true',
      'AI Chat must open in the beginner-friendly Simple Mode.');
    assert.equal(await page.locator('[data-assistant-skill]').count(), 0,
      'The approved simplified AI Chat must not show a separate row of specialist skill buttons.');
    assert.equal(await page.locator('#assistantChatInput').isVisible(), true,
      'Users must be able to request every creative skill through the single chat input.');
    await page.locator('.assistant-chat-options > summary').click();
    assert.equal(await page.locator('[data-assistant-mode="professional"]').isVisible(), true,
      'Professional response detail must remain available inside the single chat.');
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

    // Account remains available from the header profile control, outside the five primary tabs.
    await page.locator('#sambathProfileMenuToggle').click();
    await page.locator('#sambathProfileMenu [data-profile-action="profile"]').click();
    await page.waitForFunction(() => document.getElementById('account')?.classList.contains('active'));
    await page.locator('#appBottomNavigation button[data-view="home"]').click();

    // The bottom dock must remain fixed and stationary while the document scrolls.
    const dockStyle = await dock.evaluate(el => getComputedStyle(el).position);
    assert.equal(dockStyle, 'fixed', 'The mobile navigation dock must be fixed to the viewport.');
    const dockTransform = await dock.evaluate(el => getComputedStyle(el).transform);
    assert.ok(dockTransform === 'none' || dockTransform === 'matrix(1, 0, 0, 1, 0, 0)',
      'The mobile dock must not use a non-identity moving transform.');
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

    assert.equal(await page.evaluate(() => getAssistantRequestedLanguage('Please write Khmer lyrics for a heartbreak song.', '', '')), 'Khmer',
      'Explicit Khmer language requests must be detected even when the message itself is written in English.');

    // Isolate the Assistant browser flow from the long Community/navigation/player scenario.
    // This keeps the chat test deterministic and prevents unrelated page lifecycle events.
    // Keep the Assistant flow in an isolated browser context while reusing the existing Chromium process.
    // This avoids a second browser process and keeps the main navigation page independent.
    assistantContext = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    // Page-level routes above do not apply to this isolated BrowserContext.
    // Install equivalent deterministic mocks here so Assistant tests never call live Supabase/Render.
    await assistantContext.route('https://**/*', async route => {
      const url = route.request().url();
      if (url === 'https://example.test/sambath-profile.png') {
        // Valid 2x2 PNG fixture (generated with a PNG encoder) for reliable Chromium decoding.
        const avatarPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR4nGPojr78H4QZ/kMBAGuCDWml/YpQAAAAAElFTkSuQmCC', 'base64');
        return route.fulfill({ status: 200, contentType: 'image/png', body: avatarPng });
      }
      if (url.includes('cdn.jsdelivr.net/npm/@supabase/supabase-js@2')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/javascript',
          body: `window.supabase = {
  createClient: () => ({
    auth: {
      getSession: async () => ({ data: { session: { access_token: 'test-access-token', user: { id: 'test-user', email: 'test@example.test', user_metadata: { picture: 'https://example.test/sambath-profile.png' } } } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { role: 'user', credits: 0 }, error: null })
        })
      })
    })
  })
};`
        });
      }
      if (url.includes('sambath-ai-music-backend.onrender.com/api/v1/membership/plans')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, plans: [] }) });
      }
      if (url.includes('sambath-ai-music-backend.onrender.com/api/v1/assistant')) {
        const body = route.request().postDataJSON() || {};
        assistantRequests.push(body);
        const answer = body.action === 'song_blueprint'
          ? JSON.stringify({
              story_summary: 'AI TEST RESPONSE: song_blueprint',
              story_emotion: 'Longing',
              desired_music_feeling: 'Melancholic',
              core_message: 'A story of memory',
              song_structure: 'Verse 1 → Chorus → Verse 2 → Bridge → Final Chorus',
              original_hook_direction: 'A memorable original hook',
              vocal_direction: 'Tender male solo vocal',
              instruments_arrangement: 'Soft piano and warm strings',
              tempo_groove: 'Slow 68 BPM',
              draft_song_description: 'A melancholic Khmer ballad'
            })
          : body.action === 'companion_chat'
            ? (String(body.message || '').toLowerCase().includes('description')
                ? 'SONG DESCRIPTION: A slow Khmer heartbreak ballad with tender male vocals, soft piano, blues guitar and restrained drums.'
                : 'TITLE: Chat Draft Title\\n\\nLYRICS:\\n[Verse 1]\\nA new original lyric.\\n\\n### Story notes\\n**Keep the emotion clear.**')
            : 'AI TEST RESPONSE: ' + (body.action || 'unknown');
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, answer, history_saved: true, usage_recorded: true })
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, plans: [], posts: [], songs: [], jobs: [], comments: [] }) });
    });
    const assistantPage = await assistantContext.newPage();
    const assistantPageErrors = [];
    const assistantLifecycle = [];
    const assistantLog = (event, details = {}) => {
      const record = { event, at: new Date().toISOString(), url: assistantPage.url(), isClosed: assistantPage.isClosed(), ...details };
      assistantLifecycle.push(record);
      console.error('ASSISTANT_DIAGNOSTIC ' + JSON.stringify(record));
    };
    // Avoid attaching external CDP sessions during the reproduction:
    // Playwright Page and BrowserContext events are sufficient to identify closure.
    await assistantPage.addInitScript(() => {
      const originalClose = window.close.bind(window);
      window.close = (...args) => {
        console.error('ASSISTANT_WINDOW_CLOSE_CALLED', new Error('window.close call site').stack);
        return originalClose(...args);
      };
      window.addEventListener('pagehide', event => {
        console.error('ASSISTANT_PAGEHIDE', JSON.stringify({ persisted: event.persisted, href: location.href }));
      });
      window.addEventListener('beforeunload', () => {
        console.error('ASSISTANT_BEFOREUNLOAD', location.href);
      });
    });
    assistantPage.on('pageerror', error => {
      assistantPageErrors.push(error.message);
      assistantLog('pageerror', { message: error.message, stack: error.stack });
    });
    assistantPage.on('console', message => {
      if (message.type() === 'error' || message.type() === 'warning') assistantLog('console:' + message.type(), { message: message.text() });
    });
    assistantPage.on('requestfailed', request => assistantLog('requestfailed', {
      requestUrl: request.url(), method: request.method(), failure: request.failure()?.errorText || null
    }));
    assistantPage.on('request', request => {
      if (request.url().includes('/api/v1/assistant')) assistantLog('assistant-request', { method: request.method(), postData: request.postData() || null });
    });
    assistantPage.on('response', response => {
      if (response.url().includes('/api/v1/assistant')) {
        assistantLog('assistant-response', { status: response.status(), url: response.url() });
      }
    });
    assistantPage.on('dialog', dialog => assistantLog('dialog', { type: dialog.type(), message: dialog.message() }));
    assistantPage.on('popup', popup => assistantLog('popup', { popupUrl: popup.url() }));
    assistantPage.on('framenavigated', frame => {
      if (frame === assistantPage.mainFrame()) assistantLog('main-frame-navigated', { frameUrl: frame.url() });
    });
    assistantPage.on('close', () => assistantLog('page:close', {
      remainingContextPages: assistantContext.pages().length,
      browserConnected: browser.isConnected()
    }));
    assistantPage.on('crash', () => assistantLog('page:crash'));
    assistantContext.on('page', page => assistantLog('context:new-page', { newPageUrl: page.url() }));
    assistantContext.on('close', () => assistantLog('context:close'));
    browser.on('disconnected', () => assistantLog('browser:disconnected'));
    await assistantPage.route('https://**/*', route => {
      const url = route.request().url();
      if (url.includes('cdn.jsdelivr.net/npm/@supabase/supabase-js@2')) {
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: `window.supabase = {
  createClient: () => ({
    auth: {
      getSession: async () => ({ data: { session: { access_token: 'test-access-token', user: { id: 'test-user', email: 'test@example.test', user_metadata: { picture: 'https://example.test/sambath-profile.png' } } } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { role: 'user', credits: 0 }, error: null })
        })
      })
    })
  })
};` });
      }
      if (url.includes('sambath-ai-music-backend.onrender.com/api/v1/membership/plans')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, plans: [] }) });
      }
      if (url.includes('sambath-ai-music-backend.onrender.com/api/v1/assistant/conversations')) {
        const method = route.request().method();
        assistantHistoryRequests.push({ method, url });
        const isMessages = url.includes('/messages');
        const responseBody = method === 'GET'
          ? (isMessages
              ? { ok: true, conversation: { id: 'test-conversation-id', title: 'Test conversation' }, messages: [], has_more: false }
              : { ok: true, conversations: [{ id: 'test-conversation-id', title: 'Test conversation' }] })
          : method === 'POST'
            ? { ok: true, conversation: { id: 'test-conversation-id', title: 'New conversation' } }
            : { ok: true, archived: true };
        return route.fulfill({
          status: method === 'POST' ? 201 : 200,
          contentType: 'application/json',
          body: JSON.stringify(responseBody)
        });
      }
      if (url.includes('sambath-ai-music-backend.onrender.com/api/v1/assistant')) {
        const body = route.request().postDataJSON() || {};
        assistantRequests.push(body);
        const answer = body.action === 'song_blueprint'
          ? JSON.stringify({
              story_summary: 'AI TEST RESPONSE: song_blueprint',
              story_emotion: 'Longing',
              desired_music_feeling: 'Melancholic',
              core_message: 'A story of memory',
              song_structure: 'Verse 1 → Chorus → Verse 2 → Bridge → Final Chorus',
              original_hook_direction: 'A memorable original hook',
              vocal_direction: 'Tender male solo vocal',
              instruments_arrangement: 'Soft piano and warm strings',
              tempo_groove: 'Slow 68 BPM',
              draft_song_description: 'A melancholic Khmer ballad'
            })
          : ['companion_chat', 'generate_lyrics'].includes(body.action)
            ? (String(body.message || body.goal || '').toLowerCase().includes('description')
                ? 'A slow Khmer heartbreak ballad with tender male vocals, soft piano, blues guitar and restrained drums.'
                : 'TITLE: Chat Draft Title\n\nLYRICS:\n[Verse 1]\nA new original lyric.\n\n### Story notes\n**Keep the emotion clear.**')
            : 'AI TEST RESPONSE: ' + (body.action || 'unknown');
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, answer, history_saved: true, usage_recorded: true }) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, wallets: [], legacy_credits: 0, posts: [], songs: [], jobs: [], comments: [] }) });
    });
    await assistantPage.addInitScript(() => {
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (...args) => {
        const url = String(args[0]?.url || args[0] || '');
        const isAssistantApi = url.includes('/api/v1/assistant');
        if (isAssistantApi) console.error('[ASSISTANT_FETCH_TRACE] start ' + url);
        try {
          const response = await originalFetch(...args);
          if (isAssistantApi) {
            console.error('[ASSISTANT_FETCH_TRACE] resolved ' + response.status);
            response.clone().text().then(body => {
              console.error('[ASSISTANT_FETCH_TRACE] clone-body ' + body.slice(0, 500));
            }).catch(error => console.error('[ASSISTANT_FETCH_TRACE] clone-body-error ' + error.message));
          }
          return response;
        } catch (error) {
          if (isAssistantApi) console.error('[ASSISTANT_FETCH_TRACE] rejected ' + error.message);
          throw error;
        }
      };
    });
    await assistantPage.goto(`http://127.0.0.1:${address.port}/`, { waitUntil: 'domcontentloaded' });
    // Exercise the multi-turn AI Assistant and verify title/lyrics are applied to separate fields.
    await assistantPage.locator('#appBottomNavigation button[data-view="home"]').click();
    assert.equal(await assistantPage.locator('#assistant').isVisible(), false, 'AI Chat must stay hidden while Home is active.');
    await assistantPage.locator('.home-action-card').nth(0).click();
    assert.equal(await assistantPage.locator('#assistant').isVisible(), true, 'AI Assistant panel must open from its Home card.');
    await assistantPage.locator('#appBottomNavigation button[data-view="home"]').click();
    assert.equal(await assistantPage.locator('#assistant').isVisible(), false, 'Returning Home must hide the single AI Chat workspace.');
    // Re-enter the Assistant tab before interacting with controls inside its hidden view.
    await assistantPage.locator('#appBottomNavigation button[data-view="assistant"]').click();
    await assistantPage.waitForFunction(() => document.getElementById('assistant')?.classList.contains('active'), null, { timeout: 5000 });
    assert.equal(await assistantPage.locator('#assistant').isVisible(), true, 'The AI Chat tab must show the unified workspace again.');
    assert.equal(await assistantPage.locator('[data-assistant-mode="simple"]').getAttribute('aria-pressed'), 'true', 'Simple Mode must be the default.');
    const assistantChatOptions = assistantPage.locator('.assistant-chat-options');
    if (!(await assistantChatOptions.evaluate(details => details.open))) {
      await assistantChatOptions.locator(':scope > summary').click();
    }
    await assistantPage.locator('[data-assistant-mode="professional"]').click();
    assert.equal(await assistantPage.locator('[data-assistant-mode="professional"]').getAttribute('aria-pressed'), 'true', 'Professional Mode must be selectable.');
    assert.match(await assistantPage.locator('#assistantModeHelp').textContent(), /Professional Mode/);
    await assistantPage.locator('[data-assistant-mode="simple"]').click();
    // All creative requests use the shared companion chat composer.
    await assistantPage.locator('#assistantChatInput').fill('Please write an original Khmer heartbreak song.');
    const assistantCountBeforeFirstSend = await assistantPage.locator('#assistantChatMessages .assistant-chat-message.assistant').count();
    assistantLog('before-first-send-click', { assistantCountBeforeFirstSend });
    // Simulate two near-simultaneous send attempts; only one provider request may be issued.
    await Promise.all([
      assistantPage.evaluate(() => sendAssistantChatMessage()),
      assistantPage.evaluate(() => sendAssistantChatMessage())
    ]);
    assistantLog('after-first-send-click', { requestCount: assistantRequests.length });
    // Wait for the request lifecycle to finish before asserting the rendered content.
    // If the app appends an error message instead of the expected answer, fail with
    // the actual visible response rather than timing out while waiting for a heading.
    try {
      await assistantPage.waitForFunction((previousCount) => {
        const messages = [...document.querySelectorAll('#assistantChatMessages .assistant-chat-message.assistant')];
        const send = document.getElementById('assistantChatSend');
        return !!send && !send.disabled && messages.length > previousCount;
      }, assistantCountBeforeFirstSend, { timeout: 10000 });
    } catch (error) {
      const state = await assistantPage.evaluate(() => ({
        sendExists: !!document.getElementById('assistantChatSend'),
        sendDisabled: document.getElementById('assistantChatSend')?.disabled ?? null,
        sendBusy: document.getElementById('assistantChatSend')?.getAttribute('aria-busy') ?? null,
        assistantMessages: [...document.querySelectorAll('#assistantChatMessages .assistant-chat-message.assistant')].map(node => node.innerText),
        status: document.getElementById('assistantHistoryStatus')?.innerText ?? null,
        selectedSkill: window.assistantSelectedSkill ?? null
      }));
      throw new Error('Assistant response lifecycle did not finish. UI state: ' + JSON.stringify(state) + '. Original wait error: ' + error.message);
    }
    if (assistantPage.isClosed()) throw new Error('Assistant page closed before Markdown assertions; lifecycle=' + assistantLifecycle.join(','));
    const firstAssistantText = await assistantPage.locator('#assistantChatMessages .assistant-chat-message.assistant').last().innerText();
    assert.match(firstAssistantText, /Story notes/, 'The first Assistant response must contain the expected Story notes content. Actual visible response: ' + firstAssistantText);
    assert.equal(await assistantPage.locator('#assistantChatMessages .assistant-chat-message.user').last().innerText().then(text => text.includes('Please write an original Khmer heartbreak song.')), true,
      'The current user message must remain visible after the assistant response completes.');
    assert.equal(await assistantPage.locator('#assistantChatMessages h3').last().textContent(), 'Story notes', 'The new Assistant response must render its Markdown heading as a semantic heading.');
    await assistantPage.waitForFunction(() => {
      const status = document.getElementById('assistantHistoryStatus')?.textContent || '';
      return status.includes('Conversation history saved') || status.includes('ប្រវត្តិសន្ទនាត្រូវបានរក្សាទុក');
    });
    const assistantStatusText = await assistantPage.locator('#assistantHistoryStatus').textContent();
    assert.match(assistantStatusText, /AI usage recorded|ការប្រើប្រាស់ AI ត្រូវបានកត់ត្រា/,
      'The chat must display verified usage-accounting status in the active UI language.');
    const providerErrorMessages = await assistantPage.evaluate(() => ({
      quota: assistantFriendlyError({ status: 503, code: 'AI_ASSISTANT_QUOTA_EXHAUSTED' }),
      timeout: assistantFriendlyError({ status: 504, code: 'AI_ASSISTANT_TIMEOUT_RECONCILIATION_REQUIRED' })
    }));
    assert.match(providerErrorMessages.quota, /Quota|quota|Billing|billing/,
      'An exhausted provider quota must be explained as a provider billing/quota issue, not a generic server error.');
    assert.match(providerErrorMessages.timeout, /outcome|confirm|បញ្ជាក់|ប្រវត្តិ/,
      'An uncertain provider outcome must tell users to check history before retrying to avoid duplicate requests.');
    assert.equal(await assistantPage.locator('#assistantChatMessages strong').last().textContent(), 'Keep the emotion clear.', 'Assistant Markdown emphasis must render as bold text.');
    assert.equal(await assistantPage.locator('#sambathHeaderAvatarImage').getAttribute('src'),
      'https://example.test/sambath-profile.png',
      'The header must use the authenticated profile photo when Supabase provides picture metadata.');
    assert.equal(await assistantPage.locator('#assistantChatMessages .assistant-chat-message.user .assistant-chat-avatar img').first().getAttribute('src'),
      'https://example.test/sambath-profile.png',
      'User message avatars must reuse the same authenticated profile photo as the header.');
    const userAvatarStyle = await assistantPage.locator('#assistantChatMessages .assistant-chat-message.user .assistant-chat-avatar').first().evaluate(el => {
      const style = getComputedStyle(el);
      return { width: style.width, height: style.height, radius: style.borderRadius, borderWidth: style.borderWidth, boxShadow: style.boxShadow };
    });
    assert.equal(userAvatarStyle.width, userAvatarStyle.height, 'AI Chat profile photos must remain perfectly circular.');
    assert.equal(userAvatarStyle.radius, '50%', 'AI Chat profile photos must use a circular crop.');
    assert.equal(userAvatarStyle.borderWidth, '0px', 'AI Chat profile photos must not have a highlighted rim.');
    assert.equal(userAvatarStyle.boxShadow, 'none', 'AI Chat profile photos must not have a glowing ring or shadow.');
    // The saved-history drawer must expose tappable conversations above the mobile bottom navigation.
    await assistantPage.locator('#sambathProfileMenuToggle').click();
    await assistantPage.locator('#sambathProfileMenu [data-profile-action="history"]').click();
    await assistantPage.locator('#sambathChatHistorySheet').waitFor({ state: 'visible' });
    const savedConversation = assistantPage.locator('#sambathChatHistoryList .sambath-history-item').first();
    await savedConversation.waitFor({ state: 'visible' });
    await savedConversation.click();
    await assistantPage.waitForFunction(() => document.getElementById('sambathChatHistorySheet')?.hidden === true);
    assert.match(await assistantPage.locator('#assistantChatMessages').innerText(), /Earlier saved user message/,
      'Selecting a saved Chat History item must load its saved messages into AI Chat.');
    await assistantPage.evaluate(() => appendAssistantChatError('Rate limit retry test', 'Please retry this message', null, 2));
    const cooldownRetry = assistantPage.locator('#assistantChatMessages .assistant-chat-retry').last();
    assert.equal(await cooldownRetry.isDisabled(), true, 'Retry must remain disabled during the provider cooldown.');
    await cooldownRetry.waitFor({ state: 'visible' });
    await assistantPage.waitForFunction(() => {
      const button = document.querySelector('#assistantChatMessages .assistant-chat-retry:last-of-type');
      return button && !button.disabled && /Retry message|សាកល្បងផ្ញើម្ដងទៀត/.test(button.textContent || '');
    }, null, { timeout: 5000 });
    assert.equal((await assistantPage.locator('#assistantChatMessages').textContent()).includes('### Story notes'), false, 'Raw Markdown heading markers must not be shown.');
    assert.equal(assistantRequests.length, 1, 'The first Assistant message must make exactly one backend request.');
    await assistantPage.locator('.assistant-reference-details').evaluate(el => { el.open = true; });
    await assistantPage.locator('#assistantReferenceMaterial').fill('Use only a slow, melancholic piano-ballad mood as a high-level reference.');
    await assistantPage.locator('#assistantChatInput').fill('Keep the same heartbreak story, but make the chorus more memorable.');
    await assistantPage.locator('#assistantChatSend').click();
    await assistantPage.waitForFunction(() => document.querySelectorAll('#assistantChatMessages .assistant-chat-message').length >= 5);
    assert.equal(assistantRequests.length, 2, 'The second Assistant message must make a second backend request.');
    assert.equal(assistantRequests[1].message, 'Keep the same heartbreak story, but make the chorus more memorable.',
      'The latest user message must be sent separately from prior conversation history.');
    assert.equal(assistantRequests[1].conversation.length, 2,
      'The second request must include the prior user and assistant messages.');
    assert.equal(assistantRequests[1].conversation[0].content, 'Please write an original Khmer heartbreak song.',
      'The second request must preserve the first user message.');
    assert.match(assistantRequests[1].conversation[1].content, /Chat Draft Title/,
      'The second request must preserve the first Assistant response.');
    assert.match(assistantRequests[1].reference_material, /slow, melancholic piano-ballad/,
      'Optional reference material must be included in the second request.');
    assert.equal(await assistantPage.locator('#assistantUseAsLyrics').isEnabled(), true, 'The Assistant response must be available as an optional Lyrics Draft.');
    await assistantPage.locator('.assistant-reference-details').evaluate(el => { el.open = false; });
    await assistantPage.locator('.assistant-chat-options').evaluate(el => { el.open = false; });
    const applyLyricsButtons = assistantPage.getByRole('button', { name: 'Apply Lyrics', exact: true });
    const applyLyricsCount = await applyLyricsButtons.count();
    const applyLyricsOwner = await applyLyricsButtons.last().evaluate(el => ({
      connected: el.isConnected,
      messageText: el.closest('.assistant-chat-message')?.innerText || '',
      actionsParent: el.parentElement?.className || '', pointerEvents: getComputedStyle(el).pointerEvents, rect: (()=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})(), hitTarget: (()=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML?.slice(0,260)||null})()
    }));
    await applyLyricsButtons.last().evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
    await applyLyricsButtons.last().click();
    const applyLyricsState = await assistantPage.evaluate(() => ({
      title: document.getElementById('lyricsDraftTitlePreview')?.value ?? null,
      lyrics: document.getElementById('lyricsDraftPreview')?.value ?? null,
      reviewHidden: document.getElementById('lyricsDraftReview')?.hidden ?? null,
      pendingDraft: typeof pendingLyricsDraft === 'undefined' ? 'unavailable' : pendingLyricsDraft,
      createActive: document.getElementById('create')?.classList.contains('active') ?? false,
      builderDisplay: getComputedStyle(document.getElementById('builder')).display,
      actionTrace: window.__sambathAssistantActionTrace ?? null,
      applyResult: window.__sambathLastApplyLyrics ?? null
    }));
    assert.equal(applyLyricsCount >= 1, true, 'An Apply Lyrics action must be rendered.');
    assert.equal(applyLyricsState.title, 'Chat Draft Title',
      'The AI song title must populate its own review field. ' + JSON.stringify({ applyLyricsCount, applyLyricsOwner, applyLyricsState }));
    assert.equal(await assistantPage.locator('#lyricsDraftPreview').inputValue(), '[Verse 1]\nA new original lyric.', 'The AI lyrics must populate only the Lyrics review field.');
    assert.equal(await assistantPage.locator('#lyricsDraftReview').isVisible(), true, 'The Lyrics Draft review panel must open before applying.');
    assert.equal(await assistantPage.locator('#lyrics').inputValue(), '', 'Opening an Assistant Lyrics Draft must not overwrite the original Lyrics field.');
    assert.equal(await assistantPage.locator('#title').inputValue(), '', 'Opening an Assistant Lyrics Draft must not overwrite the original Title field.');
    await assistantPage.locator('#discardLyricsDraftButton').click();
    assert.equal(await assistantPage.locator('#lyricsDraftReview').isVisible(), false, 'Discarding a Lyrics Draft must close its review panel.');
    assert.equal(await assistantPage.locator('#lyrics').inputValue(), '', 'Discarding a Lyrics Draft must preserve original Lyrics.');
    // Opening the Lyrics review can switch the active tool; restore the Assistant panel before the next chat turn.
    await assistantPage.locator('#appBottomNavigation button[data-view="home"]').click();
    await assistantPage.locator('.home-action-card').nth(0).click();
    assert.equal(await assistantPage.locator('#assistant').isVisible(), true, 'AI Assistant must reopen after discarding a Lyrics Draft.');

    // Description drafts must remain separate until explicit Apply, and Clear Chat must reset context.
    // The Song Description field lives in Create Studio; the chat panel lives on Home.
    await assistantPage.locator('#appBottomNavigation button[data-view="create"]').click();
    assert.equal(await assistantPage.locator('#builder').isVisible(), true, 'Create Studio must reopen before editing Song Description.');
    await assistantPage.locator('#songDescription').fill('Original description must remain until Apply.');
    await assistantPage.locator('#appBottomNavigation button[data-view="home"]').click();
    await assistantPage.locator('.home-action-card').nth(0).click();
    assert.equal(await assistantPage.locator('#assistant').isVisible(), true, 'AI Assistant must reopen for the Description request.');
    await assistantPage.locator('#assistantChatInput').fill('Please create a production-ready song description.');
    await assistantPage.locator('#assistantChatSend').click();
    await assistantPage.waitForFunction(() => document.querySelector('#assistantChatMessages')?.textContent.includes('slow Khmer heartbreak ballad'));
    assert.equal(assistantRequests.length, 3, 'The Description request must make exactly one additional backend request.');
    const descriptionApply = assistantPage.locator('#assistantChatMessages .assistant-result-action[data-assistant-action="Apply Description"]');
    await descriptionApply.waitFor({ state: 'visible' });
    // Applying over an existing description intentionally asks the user to confirm replacement.
    assistantPage.once('dialog', dialog => dialog.accept());
    await descriptionApply.click();
    assert.equal(await assistantPage.locator('#songDescription').inputValue(),
      'A slow Khmer heartbreak ballad with tender male vocals, soft piano, blues guitar and restrained drums.',
      'The Assistant Apply Description action must transfer the structured description into Create Studio.');
    assert.equal(await assistantPage.locator('#create').isVisible(), true,
      'Applying an Assistant description must navigate to Create Studio.');
    // Applying the description navigates to Create Studio; reopen Home Assistant before chat assertions.
    await assistantPage.locator('#appBottomNavigation button[data-view="home"]').click();
    await assistantPage.locator('.home-action-card').nth(0).click();
    assert.equal(await assistantPage.locator('#assistant').isVisible(), true, 'AI Assistant must reopen after applying a Description Draft.');

    const referenceOptions = assistantPage.locator('.assistant-chat-options');
    if (!(await referenceOptions.evaluate(details => details.open))) {
      await referenceOptions.locator(':scope > summary').click();
    }
    const referenceDetails = assistantPage.locator('.assistant-reference-details');
    if (!(await referenceDetails.evaluate(details => details.open))) {
      await referenceDetails.locator(':scope > summary').click();
    }
    await assistantPage.locator('#assistantReferenceMaterial').fill('Temporary reference that Clear Chat must remove.');
    await assistantPage.locator('#assistantChatInput').fill('A final message before clearing.');
    await assistantPage.locator('#assistantChatSend').click();
    await assistantPage.waitForFunction(() => document.querySelectorAll('#assistantChatMessages .assistant-chat-message').length >= 9);
    assert.equal(assistantRequests.length, 4, 'The pre-clear message must be sent.');
    await assistantPage.locator('#assistantClearChat').click();
    assert.equal(await assistantPage.locator('#assistantChatInput').inputValue(), '', 'Clear Chat must empty the message input.');
    assert.equal(await assistantPage.locator('#assistantReferenceMaterial').inputValue(), '', 'Clear Chat must clear reference material.');
    assert.equal(await assistantPage.locator('#assistantUseAsLyrics').isEnabled(), false, 'Clear Chat must disable the Lyrics Draft action.');
    assert.equal(await assistantPage.locator('#assistantUseAsDescription').isEnabled(), false, 'Clear Chat must disable the Description Draft action.');
    await assistantPage.waitForFunction(() => document.querySelectorAll('#assistantChatMessages .assistant-chat-message').length === 1, null, { timeout: 5000 });
    assert.equal(await assistantPage.locator('#assistantChatMessages .assistant-chat-message').count(), 1, 'Clear Chat must restore only the welcome message.');
    assert.equal(assistantHistoryRequests.some(request => request.method === 'DELETE'), false,
      'New Chat must never archive or hide the previous conversation.');
    assert.equal(assistantHistoryRequests.some(request => request.method === 'POST'),
      true, 'New Chat must create a separate saved conversation.');
    await assistantPage.locator('#sambathProfileMenuToggle').click();
    await assistantPage.locator('#sambathProfileMenu [data-profile-action="history"]').click();
    await assistantPage.waitForFunction(() => document.querySelector('#sambathChatHistorySheet')?.hidden === false);
    assert.match(await assistantPage.locator('#sambathChatHistoryList').textContent(), /Test conversation/,
      'The previous saved conversation must remain available in Chat History after New Chat.');
    await assistantPage.locator('#sambathChatHistoryClose').click();
    await assistantPage.locator('#assistantChatInput').fill('Start a completely new song conversation.');
    await assistantPage.locator('#assistantChatSend').click();
    await assistantPage.waitForFunction(() => document.querySelector('#assistantChatMessages')?.textContent.includes('A new original lyric.'));
    assert.deepEqual(assistantRequests[4].conversation, [], 'The first request after Clear Chat must not include previous conversation history.');
    assert.equal(assistantRequests[4].reference_material, '', 'The first request after Clear Chat must not include previous reference material.');
    await assistantPage.locator('#appBottomNavigation button[data-view="home"]').click();
    await assistantPage.locator('.home-action-card').nth(0).click();

    // Create Studio offers one shortcut to the same AI Chat; no duplicate assistant panels are shown.
    await assistantPage.locator('#appBottomNavigation button[data-view="create"]').click();
    await assistantPage.locator('#title').fill('Context Test Song');
    await assistantPage.locator('#lyrics').fill('[Verse 1]\\nI walk through the old home.\\n[Chorus]\\nI will keep your light alive.');
    await assistantPage.locator('#songDescription').fill('Khmer acoustic ballad, warm male vocal, piano, 70 BPM.');
    assert.equal(await assistantPage.locator('#lyricsAssistant').isVisible(), false,
      'The embedded Lyrics Assistant must remain hidden inside Create Studio.');
    assert.equal(await assistantPage.locator('#songDescriptionBuilder').isVisible(), false,
      'The embedded Song Description Builder must remain hidden inside Create Studio.');
    const originalCreateState = {
      title: await assistantPage.locator('#title').inputValue(),
      lyrics: await assistantPage.locator('#lyrics').inputValue(),
      description: await assistantPage.locator('#songDescription').inputValue()
    };
    await assistantPage.locator('#createAskAssistantButton').click();
    assert.equal(await assistantPage.locator('#assistant').isVisible(), true,
      'The Create Studio shortcut must open the existing unified AI Chat.');
    const contextualPrompt = await assistantPage.locator('#assistantChatInput').inputValue();
    assert.match(contextualPrompt, /Context Test Song/);
    assert.match(contextualPrompt, /I will keep your light alive/);
    assert.match(contextualPrompt, /Khmer acoustic ballad/);
    await assistantPage.locator('#assistantChatSend').click();
    await assistantPage.waitForFunction(() => document.querySelectorAll('#assistantChatMessages .assistant-chat-message').length >= 3);
    const contextualRequest = assistantRequests[assistantRequests.length - 1];
    assert.equal(contextualRequest.title, 'Context Test Song');
    assert.match(contextualRequest.lyrics, /I will keep your light alive/);
    assert.match(contextualRequest.song_description, /Khmer acoustic ballad/);
    await assistantPage.locator('#appBottomNavigation button[data-view="create"]').click();
    assert.deepEqual({
      title: await assistantPage.locator('#title').inputValue(),
      lyrics: await assistantPage.locator('#lyrics').inputValue(),
      description: await assistantPage.locator('#songDescription').inputValue()
    }, originalCreateState, 'Opening AI Chat and receiving a response must not modify the original Create Studio fields.');

    // Vocal guidance is requested through the same continuous companion conversation.
    await assistantPage.locator('#appBottomNavigation button[data-view="home"]').click();
    await assistantPage.locator('.home-action-card').nth(0).click();
    const assistantChatOptionsAfterCreate = assistantPage.locator('.assistant-chat-options');
    if (!(await assistantChatOptionsAfterCreate.evaluate(details => details.open))) {
      await assistantChatOptionsAfterCreate.locator(':scope > summary').click();
    }
    await assistantPage.locator('[data-assistant-mode="professional"]').click();
    assert.equal(await assistantPage.locator('[data-assistant-mode="professional"]').getAttribute('aria-pressed'), 'true');
    await assistantPage.locator('#assistantChatInput').fill('Give a section-by-section vocal map for this song.');
    const messagesBeforeVocalRequest = await assistantPage.locator('#assistantChatMessages .assistant-chat-message').count();
    await assistantPage.locator('#assistantChatSend').click();
    await assistantPage.waitForFunction(previousCount =>
      document.querySelectorAll('#assistantChatMessages .assistant-chat-message').length >= previousCount + 2,
      messagesBeforeVocalRequest
    );
    const vocalRequest = assistantRequests[assistantRequests.length - 1];
    assert.equal(vocalRequest.action, 'companion_chat', 'Vocal guidance must use the shared companion chat endpoint.');
    assert.equal(vocalRequest.response_detail, 'professional', 'Professional Mode must be sent as an explicit response-detail setting.');
    assert.match(vocalRequest.message, /section-by-section vocal map/);
    assert.match(vocalRequest.lyrics, /I will keep your light alive/, 'The shared chat must receive current Create lyrics as context.');

    assert.deepEqual(assistantPageErrors, [], 'The AI Assistant raised uncaught browser errors: ' + assistantPageErrors.join(' | '));

    // All creative capabilities must live inside the single AI Chat workspace.
    // Home only links to the unified chat; Blueprint and Song Doctor are Assistant skills,
    // not separate Home-only tools or duplicate assistant surfaces.
    await assistantPage.locator('#appBottomNavigation button[data-view="assistant"]').click();
    await assistantPage.waitForFunction(() => document.getElementById('assistant')?.classList.contains('active'), null, { timeout: 5000 });
    assert.equal(await assistantPage.locator('[data-assistant-skill]').count(), 0,
      'The simplified AI Chat must not expose separate specialist skill buttons.');
    assert.equal(await assistantPage.locator('#assistant').count(), 1,
      'All Assistant capabilities must share one AI Chat view.');
    assert.equal(await assistantPage.locator('#homeBlueprint').count(), 0,
      'Song Blueprint must not remain as a separate Home-only tool.');
    assert.equal(await assistantPage.locator('#homeDoctor').count(), 0,
      'Song Doctor must not remain as a separate Home-only tool.');


    // Exercise My Songs -> authenticated MP3 -> Mini Player -> Full Player.
    await page.locator('#appBottomNavigation button[data-view="songs"]').click();
    await page.waitForFunction(() => document.getElementById('songs')?.classList.contains('active'), null, { timeout: 5000 });
    await page.waitForSelector('#songsList [data-job-card="test-song-001"]');
    await page.waitForSelector('#songsList [data-play-job="test-song-001"]');
    // The app view uses a short opacity/transform transition. Wait for its layout
    // to settle before measuring the card, otherwise CI can sample the transition frame.
    await page.waitForFunction(() => {
      const card = document.querySelector('#songsList [data-job-card="test-song-001"]');
      const view = document.getElementById('songs');
      return !!card && !!view &&
        Math.abs(card.getBoundingClientRect().height - 104) < 1 &&
        getComputedStyle(view).opacity === '1';
    }, null, { timeout: 5000 });
    const compactSongCard = page.locator('#songsList [data-job-card="test-song-001"]');
    const compactCardMetrics = await compactSongCard.evaluate(el => {
      const rect = node => {
        if (!node) return null;
        const box = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return {
          width: box.width, height: box.height, top: box.top, bottom: box.bottom,
          display: style.display, visibility: style.visibility, opacity: style.opacity,
          position: style.position, hidden: Boolean(node.hidden),
          clientHeight: node.clientHeight, scrollHeight: node.scrollHeight
        };
      };
      return {
        height: el.getBoundingClientRect().height,
        cover: el.querySelector('.library-song-cover')?.getBoundingClientRect().width,
        dateDisplay: getComputedStyle(el.querySelector('.library-song-date')).display,
        card: rect(el),
        list: rect(el.parentElement),
        songsView: rect(document.getElementById('songs')),
        main: rect(document.querySelector('main')),
        activeViews: [...document.querySelectorAll('.view.active')].map(node => node.id),
        search: document.getElementById('librarySearch')?.value ?? null,
        statusFilter: document.getElementById('libraryStatusFilter')?.value ?? null,
        sort: document.getElementById('librarySort')?.value ?? null,
        cardStatus: el.dataset.libraryStatus ?? null,
        cardFavorite: el.dataset.libraryFavorite ?? null,
        computedGrid: getComputedStyle(el).gridTemplateColumns,
        cardCssRules: [...document.styleSheets].flatMap(sheet => {
          try { return [...sheet.cssRules]; } catch { return []; }
        }).filter(rule => rule.cssText?.includes('#songsList .library-song-card'))
          .map(rule => rule.cssText).slice(-8)
      };
    });
    if (compactCardMetrics.height !== 104) {
      console.error('MY_SONGS_CARD_LAYOUT_DIAGNOSTIC', JSON.stringify(compactCardMetrics));
    }
    assert.equal(compactCardMetrics.height, 104,
      'My Songs cards must use the spacious App Preview row height. Layout diagnostic: ' + JSON.stringify(compactCardMetrics));
    assert.equal(compactCardMetrics.cover, 64, 'My Songs artwork must match the spacious App Preview cover size.');
    assert.equal(compactCardMetrics.dateDisplay, 'none', 'Compact My Songs rows must not expand due to date metadata.');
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
    const favoriteRequestPromise = page.waitForRequest(request =>
      request.url().includes('/api/v1/music/library/') &&
      request.url().endsWith('/favorite') &&
      request.method() === 'PATCH');
    await page.locator('#miniPlayerFavorite').click();
    const favoriteRequest = await favoriteRequestPromise;
    assert.equal(favoriteRequest.postDataJSON().is_favorite, true,
      'Mini Player Favorite must persist the new favorite state through the authenticated API.');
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
    const fullPlayerLayout = await page.locator('#fullPlayer').evaluate(el => {
      const cover = el.querySelector('.full-player-cover');
      const lyrics = el.querySelector('.full-player-lyrics');
      const bottom = el.querySelector('.full-player-bottom');
      return {
        height: el.clientHeight,
        scrollHeight: el.scrollHeight,
        coverHeight: cover?.getBoundingClientRect().height || 0,
        lyricsHeight: lyrics?.getBoundingClientRect().height || 0,
        bottom: bottom?.getBoundingClientRect().bottom || 0,
        viewport: window.innerHeight
      };
    });
    assert.ok(fullPlayerLayout.scrollHeight <= fullPlayerLayout.height + 2,
      'Full Player content must fit without scrolling the whole player.');
    assert.ok(fullPlayerLayout.bottom <= fullPlayerLayout.viewport + 1,
      'Full Player transport controls must remain inside the viewport.');
    assert.ok(fullPlayerLayout.coverHeight <= fullPlayerLayout.viewport * 0.18 + 2,
      'Full Player cover must stay compact on mobile.');
    await page.evaluate(() => {
      window.renderFullPlayerLyrics('First lyric line\nSecond lyric line');
      window.__setFullPlayerLyricsTestState([
        { line_index: 0, start_seconds: 0 },
        { line_index: 1, start_seconds: 8 }
      ]);
      Object.defineProperty(miniAudio, 'currentTime', { configurable: true, value: 9 });
      miniAudio.dispatchEvent(new Event('timeupdate'));
      updateAutoLyrics();
    });
    const autoLyricsDebug = await page.evaluate(() => ({
      currentTime: miniAudio.currentTime,
      lyricText: document.querySelectorAll('#fullPlayerLyricsContent .lyric-line').length,
      activeIndex: document.querySelectorAll('#fullPlayerLyricsContent .lyric-line.active').length,
      rendered: [...document.querySelectorAll('#fullPlayerLyricsContent .lyric-line')].map(line => ({
        text: line.textContent, active: line.classList.contains('active')
      })),
      updaterType: typeof window.updateAutoLyrics,
      updaterTrace: window.__autoLyricsTrace || null
    }));
    console.log('AUTO_LYRICS_DEBUG', JSON.stringify(autoLyricsDebug));
    assert.equal(await page.locator('#fullPlayerLyricsContent .lyric-line.active').textContent(),
      'Second lyric line', 'Auto Lyrics must update the active line from audio timeupdate events.');
    // Switching UI language while Full Player is open must refresh dynamic sync copy
    // without changing the selected song, audio clock, or active lyric line.
    const playbackBeforeLanguageSwitch = await page.evaluate(() => ({
      time: miniAudio.currentTime,
      activeLine: document.querySelector('#fullPlayerLyricsContent .lyric-line.active')?.textContent
    }));
    await page.evaluate(() => setAppLanguage('en'));
    assert.match(await page.locator('#fullPlayerLanguage').textContent(), /AUTO SYNC/);
    assert.match(await page.locator('#fullPlayerSyncHint').textContent(), /Saved synchronization loaded/);
    assert.equal(await page.locator('#fullPlayerSyncStart').textContent(), '♫ Sync Lyrics');
    await page.evaluate(() => {
      setAssistantHistoryStatus('ប្រវត្តិសន្ទនាត្រូវបានរក្សាទុកក្នុងគណនី។ ការប្រើប្រាស់ AI ត្រូវបានកត់ត្រា។');
      setAppLanguage('en');
    });
    assert.match(await page.locator('#assistantHistoryStatus').textContent(), /Conversation history saved to your account/);
    assert.match(await page.locator('#assistantHistoryStatus').textContent(), /AI usage recorded/);
    await page.evaluate(() => setAppLanguage('km'));
    assert.match(await page.locator('#assistantHistoryStatus').textContent(), /ប្រវត្តិសន្ទនាត្រូវបានរក្សាទុកក្នុងគណនី/);
    await page.evaluate(() => setAppLanguage('km'));
    assert.match(await page.locator('#fullPlayerLanguage').textContent(), /បាន Sync ដោយស្វ័យប្រវត្តិ/);
    assert.match(await page.locator('#fullPlayerSyncHint').textContent(), /បានទាញយកការកំណត់ Sync/);
    const playbackAfterLanguageSwitch = await page.evaluate(() => ({
      time: miniAudio.currentTime,
      activeLine: document.querySelector('#fullPlayerLyricsContent .lyric-line.active')?.textContent
    }));
    assert.deepEqual(playbackAfterLanguageSwitch, playbackBeforeLanguageSwitch,
      'Changing UI language must not reset playback time or the active lyric line.');
    const fullPlayerMetrics = await page.locator('#fullPlayer').evaluate(el => ({
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
      controlsBottom: el.querySelector('.full-player-controls')?.getBoundingClientRect().bottom,
      viewportHeight: window.innerHeight
    }));
    assert.ok(fullPlayerMetrics.scrollHeight <= fullPlayerMetrics.clientHeight + 2,
      'Full Player must fit in the mobile viewport without requiring page scrolling.');
    assert.ok(fullPlayerMetrics.controlsBottom <= fullPlayerMetrics.viewportHeight + 1,
      'Full Player playback controls must remain visible above the Android navigation area.');
    assert.equal(await page.locator('#miniPlayer').evaluate(el => el.hidden), true,
      'Mini Player must be hidden while Full Player is open.');
    await page.locator('#fullPlayerClose').click();
    assert.equal(await page.locator('#fullPlayer').evaluate(el => el.classList.contains('active')), false,
      'Close must return from Full Player.');
    assert.equal(await page.locator('#miniPlayer').evaluate(el => el.hidden), false,
      'Mini Player must return after closing Full Player.');

    // An empty/stale player must not open as if a song were playing.
    await page.evaluate(() => {
      if (typeof currentMiniJob !== 'undefined') currentMiniJob = null;
      if (typeof miniAudio !== 'undefined') miniAudio.removeAttribute('src');
      if (typeof openFullPlayer === 'function') openFullPlayer();
    });
    assert.equal(await page.locator('#fullPlayer').evaluate(el => el.classList.contains('active')), false,
      'Full Player must stay closed when no song is selected.');

    await page.locator('#appBottomNavigation button[data-view="create"]').click();
    await page.waitForFunction(() => document.getElementById('create')?.classList.contains('active'));
    assert.equal(await page.locator('#builder').isVisible(), true,
      'Create Music must open directly to the generation form.');
    for (const selector of ['#chooseCreation', '#creationAssistPanel', '#lyricsAssistant', '#songDescriptionBuilder']) {
      assert.equal(await page.locator(selector).isVisible(), false,
        selector + ' must stay hidden so creative AI tools remain in the single AI Chat view.');
    }
    const originalSingabilityLyrics = '[Verse 1]\\nភ្លៀងធ្លាក់លើបេះដូង\\n[Chorus]\\nខ្ញុំនៅតែនឹកអូន';
    await page.locator('#lyrics').fill(originalSingabilityLyrics);
    await page.locator('#appBottomNavigation button[data-view="assistant"]').click();
    await page.locator('#assistantChatInput').fill('Please check whether these Khmer lyrics are natural and singable.');
    await page.locator('#assistantChatSend').click();
    await page.waitForFunction(() => document.querySelectorAll('#assistantChatMessages .assistant-chat-message').length >= 3);
    assert.equal(assistantRequests.at(-1).action, 'companion_chat',
      'Khmer Singability requests must use the shared companion chat endpoint.');
    assert.equal(assistantRequests.at(-1).lyrics, originalSingabilityLyrics,
      'The shared chat must receive the original Lyrics as context.');
    await page.locator('#appBottomNavigation button[data-view="create"]').click();
    assert.equal(await page.locator('#lyrics').inputValue(), originalSingabilityLyrics,
      'AI chat analysis must never overwrite the original Lyrics.');

    // Account/Admin interface translations must follow the selected UI language only.
    await page.evaluate(() => applyAccountAdminLanguage('km'));
    assert.match(await page.locator('#adminDashboard > .result-title').textContent(), /ផ្ទាំងគ្រប់គ្រង/);
    assert.match(await page.locator('#adminCreditCostPanel h3').textContent(), /ការកំណត់តម្លៃ Credit/);
    await page.evaluate(() => applyAccountAdminLanguage('en'));
    assert.match(await page.locator('#adminDashboard > .result-title').textContent(), /Admin Dashboard/);
    assert.match(await page.locator('#adminCreditCostPanel h3').textContent(), /Credit Cost Settings/);

    assert.deepEqual(pageErrors, [], 'The app raised uncaught browser errors: ' + pageErrors.join(' | '));
    console.log('Browser tests passed: five-tab navigation, Community Post Studio owner/member actions, Mini/Full Player viewport fit, Favorite API persistence, Account/Admin language switching, AI tools, and all three Create Studio paths.');
  } finally {
    await assistantContext?.close().catch(() => {});
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
