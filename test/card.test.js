'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const {
  parseIsoDate,
  calculateLoveDuration,
  formatLoveCounterDisplay
} = require('../lib/love-counter.js');
const {
  computeStoryCompletion,
  evaluateStage,
  sliceBeatText
} = require('../lib/story-timeline.js');
const { createServer, resolveStaticRoute } = require('../server.js');

const ROOT = path.resolve(__dirname, '..');

function requestOnce(server, method, urlPath) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const req = http.request(
      { hostname: '127.0.0.1', port: addr.port, method, path: urlPath },
      res => {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks)
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

test('LoveCounter: happy path from 2024-04-04 to Christmas Eve 2026 (inclusive & exclusive)', () => {
  // 2026-12-24 12:00:00+07:00
  const christmasEve = new Date('2026-12-24T12:00:00+07:00');
  const inclusive = calculateLoveDuration('2024-04-04', christmasEve, { inclusive: true });
  assert.equal(inclusive.isBeforeStart, false);
  assert.equal(inclusive.elapsedDays, 994);
  assert.equal(inclusive.totalDays, 995);
  assert.equal(inclusive.years, 2);
  assert.equal(inclusive.months, 8);
  assert.equal(inclusive.days, 20);
  assert.deepEqual(inclusive.nextMilestone, { targetDays: 1000, daysLeft: 5, isToday: false });

  const formatted = formatLoveCounterDisplay(inclusive, '04.04.2024');
  assert.equal(formatted.headline, '995 ngày bên nhau');
  assert.equal(formatted.detail, 'từ 04.04.2024 · 2 năm 8 tháng 20 ngày');
  assert.equal(formatted.milestoneNote, 'Còn 5 ngày nữa chạm mốc 1.000 ngày');

  const exclusive = calculateLoveDuration('2024-04-04', christmasEve, { inclusive: false });
  assert.equal(exclusive.totalDays, 994);
});

test('LoveCounter: Vietnam UTC+7 midnight rollover shifts exactly 1 day', () => {
  // 2026-12-23T16:59:59Z == 2026-12-23 23:59:59+07:00
  const beforeMidnightVn = new Date('2026-12-23T16:59:59Z');
  // 2026-12-23T17:00:00Z == 2026-12-24 00:00:00+07:00
  const atMidnightVn = new Date('2026-12-23T17:00:00Z');

  const d1 = calculateLoveDuration('2024-04-04', beforeMidnightVn, { inclusive: true, timezoneOffsetMinutes: 420 });
  const d2 = calculateLoveDuration('2024-04-04', atMidnightVn, { inclusive: true, timezoneOffsetMinutes: 420 });
  assert.equal(d1.totalDays, 994);
  assert.equal(d2.totalDays, 995);
  assert.equal(d2.hours, 0);
  assert.equal(d2.minutes, 0);
  assert.equal(d2.seconds, 0);
});

test('LoveCounter: exact 1000-day milestone and start day boundary', () => {
  const startDay = new Date('2024-04-04T09:00:00+07:00');
  const dStart = calculateLoveDuration('2024-04-04', startDay, { inclusive: true });
  assert.equal(dStart.totalDays, 1);
  assert.equal(dStart.years, 0);
  assert.equal(dStart.months, 0);
  assert.equal(dStart.days, 0);

  // Day 1000 inclusive is 2026-12-29
  const day1000 = new Date('2026-12-29T08:00:00+07:00');
  const d1000 = calculateLoveDuration('2024-04-04', day1000, { inclusive: true });
  assert.equal(d1000.totalDays, 1000);
  assert.deepEqual(d1000.nextMilestone, { targetDays: 1000, daysLeft: 0, isToday: true });
  assert.match(formatLoveCounterDisplay(d1000).milestoneNote, /tròn 1\.000 ngày/);
});

test('LoveCounter: leap year, month-end borrow, before-start clamp, and invalid input', () => {
  // 2024-04-04 -> 2025-03-03 (Feb 2025 has 28 days: 10m 27d)
  const mar3 = calculateLoveDuration('2024-04-04', new Date('2025-03-03T10:00:00+07:00'));
  assert.equal(mar3.years, 0);
  assert.equal(mar3.months, 10);
  assert.equal(mar3.days, 27);

  // Leap year 2028-02-29
  const leapDay = calculateLoveDuration('2024-04-04', new Date('2028-02-29T10:00:00+07:00'));
  assert.equal(leapDay.years, 3);
  assert.equal(leapDay.months, 10);
  assert.equal(leapDay.days, 25);

  // Before start clamps cleanly to 0
  const before = calculateLoveDuration('2024-04-04', new Date('2024-04-03T23:59:59+07:00'));
  assert.equal(before.isBeforeStart, true);
  assert.equal(before.totalDays, 0);

  // Invalid dates rejected
  assert.equal(parseIsoDate('2024-02-30'), null);
  assert.equal(parseIsoDate('not-a-date'), null);
  assert.throws(() => calculateLoveDuration('2024-02-30', new Date()), RangeError);
  assert.throws(() => calculateLoveDuration('2024-04-04', NaN), RangeError);
});

test('Server: serves allowlisted static files, handles HEAD/405, and blocks path traversal', async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

  try {
    const home = await requestOnce(server, 'GET', '/');
    assert.equal(home.status, 200);
    assert.match(home.headers['content-type'], /text\/html/);
    assert.equal(home.headers['x-robots-tag'], 'noindex, nofollow');
    assert.ok(home.body.length > 1000);

    const robotsRes = await requestOnce(server, 'GET', '/robots.txt');
    assert.equal(robotsRes.status, 200);
    assert.match(robotsRes.headers['content-type'], /text\/plain/);
    assert.equal(robotsRes.headers['x-robots-tag'], 'noindex, nofollow');
    assert.match(robotsRes.body.toString('utf8'), /Allow:\s*\//);
    assert.doesNotMatch(robotsRes.body.toString('utf8'), /Disallow:/);

    const head = await requestOnce(server, 'HEAD', '/');
    assert.equal(head.status, 200);
    assert.equal(head.body.length, 0);
    assert.equal(Number(head.headers['content-length']), home.body.length);

    const cfgRes = await requestOnce(server, 'GET', '/config.js');
    assert.equal(cfgRes.status, 200);
    assert.match(cfgRes.headers['content-type'], /application\/javascript/);

    const libRes = await requestOnce(server, 'GET', '/lib/love-counter.js');
    assert.equal(libRes.status, 200);
    assert.match(libRes.headers['content-type'], /application\/javascript/);

    const timelineRes = await requestOnce(server, 'GET', '/lib/story-timeline.js');
    assert.equal(timelineRes.status, 200);
    assert.match(timelineRes.headers['content-type'], /application\/javascript/);

    const postRes = await requestOnce(server, 'POST', '/');
    assert.equal(postRes.status, 405);
    assert.equal(postRes.headers.allow, 'GET, HEAD');

    // Adversarial traversal and non-allowlisted paths
    for (const badPath of [
      '/server.js',
      '/package.json',
      '/_headers',
      '/README.md',
      '/.git/HEAD',
      '/assets/../../package.json',
      '/assets/%2e%2e/%2e%2e/package.json',
      '/assets/..\\..\\package.json',
      '/assets/script.js'
    ]) {
      const res = await requestOnce(server, 'GET', badPath);
      assert.equal(res.status, 404, 'Expected 404 for ' + badPath);
    }

    // Malformed percent-encoding
    const malformed = resolveStaticRoute('/assets/%E0%A4%A.jpg');
    assert.equal(malformed.status, 400);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('Server: serves future photo assets under /assets/ with proper MIME type and blocks traversal/symlinks', async () => {
  const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'merry-xmas-test-'));
  const photoDir = path.join(tmpDir, 'assets', 'photos');
  const outsideDir = path.join(tmpDir, 'outside');
  await fsp.mkdir(photoDir, { recursive: true });
  await fsp.mkdir(outsideDir, { recursive: true });
  const fakeJpg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
  const secretJpg = Buffer.from([0xff, 0xd8, 0x00, 0xd9]);
  await fsp.writeFile(path.join(photoDir, 'sample.jpg'), fakeJpg);
  await fsp.writeFile(path.join(tmpDir, 'outside.jpg'), secretJpg);
  await fsp.writeFile(path.join(outsideDir, 'secret.jpg'), secretJpg);

  // Directory symlink/junction inside assets pointing outside assets
  const linkType = process.platform === 'win32' ? 'junction' : 'dir';
  await fsp.symlink(outsideDir, path.join(tmpDir, 'assets', 'escape-dir'), linkType);

  const server = createServer({ rootDir: tmpDir });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

  try {
    const okRes = await requestOnce(server, 'GET', '/assets/photos/sample.jpg');
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers['content-type'], 'image/jpeg');
    assert.equal(okRes.headers['x-robots-tag'], 'noindex, nofollow');
    assert.equal(Number(okRes.headers['content-length']), fakeJpg.length);
    assert.deepEqual(okRes.body, fakeJpg);

    const headAsset = await requestOnce(server, 'HEAD', '/assets/photos/sample.jpg');
    assert.equal(headAsset.status, 200);
    assert.equal(headAsset.body.length, 0);
    assert.equal(Number(headAsset.headers['content-length']), fakeJpg.length);

    const missingRes = await requestOnce(server, 'GET', '/assets/photos/missing.jpg');
    assert.equal(missingRes.status, 404);

    // Literal and percent-encoded traversal targeting an existing allowlisted .jpg outside assets
    for (const escapePath of [
      '/assets/../outside.jpg',
      '/assets/%2e%2e/outside.jpg',
      '/assets/photos/../../outside.jpg',
      '/assets/escape-dir/secret.jpg'
    ]) {
      const res = await requestOnce(server, 'GET', escapePath);
      assert.equal(res.status, 404, 'Expected 404 for ' + escapePath);
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
    await fsp.rm(tmpDir, { recursive: true, force: true });
  }
});

test('StoryTimeline: extends beyond 14.5s for late beats and long final messages', () => {
  // Beat starting after 14.5s
  const lateBeats = [
    [0, 'Mở đầu'],
    [15.5, 'Một dòng nhật ký thêm vào sau 14.5 giây 🎄']
  ];
  const lateTl = computeStoryCompletion(lateBeats, { charsPerSec: 26, messageDoneAt: 13.14 });
  assert.ok(lateTl.storyDoneAt > 17.0, 'storyDoneAt should cover late beat typing + cursor hold');
  assert.equal(lateTl.textDoneAt, lateTl.storyDoneAt);
  assert.equal(sliceBeatText(lateTl.beats[1], 14.5, 26), null);
  assert.equal(sliceBeatText(lateTl.beats[1], lateTl.textDoneAt, 26), lateBeats[1][1]);

  // Long final message starting at 12.45s (130 chars -> 5s typing -> finishes > 17.45s)
  const longFinal = 'Chúc em một mùa Giáng sinh thật ấm áp, bình an, lúc nào cũng mỉm cười thật tươi và cùng anh đi qua thật nhiều mùa đông nữa nhé em yêu ❄';
  const longTl = computeStoryCompletion([[12.45, longFinal]], { charsPerSec: 26, messageDoneAt: 13.14 });
  assert.ok(longTl.storyDoneAt > 17.5, 'storyDoneAt should cover long final message');
  assert.ok(longTl.textDoneAt > 17.5, 'textDoneAt should not stop at 14.5s');
  // Mid-way at 14.5s it is still typing (not yet finished)
  const mid = sliceBeatText(longTl.beats[0], 14.5, 26);
  assert.ok(mid.length < longFinal.length);
  // At completion it renders the entire string intact
  assert.equal(sliceBeatText(longTl.beats[0], longTl.textDoneAt, 26), longFinal);

  // Empty beats still wait for message reveal (13.14s)
  const emptyTl = computeStoryCompletion([], { charsPerSec: 26, messageDoneAt: 13.14 });
  assert.equal(emptyTl.storyDoneAt, 0);
  assert.equal(emptyTl.textDoneAt, 13.14);

  // Surrogate pair emoji is never split mid-character
  const emojiTl = computeStoryCompletion([[1.0, 'A🎄B']], { charsPerSec: 26 });
  const twoChars = sliceBeatText(emojiTl.beats[0], 1.0 + 1 / 26, 26);
  assert.equal(twoChars, 'A🎄');
});

test('StoryTimeline mobile stanzas: shows all stanzas past 5.1s and hands off cleanly to message', () => {
  const configSrc = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(configSrc, sandbox);
  const tl = computeStoryCompletion(sandbox.window.CARD_CONFIG.story.beats, { charsPerSec: 26 });

  // 4 timed stanzas: opening couplet, waiting/done, thanks, closing
  assert.equal(tl.stanzas.length, 4);

  // Regression: after "Đợi xíu nhé..." (old code faded opacity to 0 at 3.75..5.1s), mobile must still show stanza 1..3
  const s0 = evaluateStage(tl, 2.0, true);
  assert.equal(s0.activeStanzaIndex, 0);
  assert.equal(s0.storyOpacity, 1);
  assert.equal(s0.messageOpacity, 0);

  const s1 = evaluateStage(tl, 5.9, true);
  assert.equal(s1.activeStanzaIndex, 1);
  assert.equal(s1.storyOpacity, 1);
  assert.equal(s1.messageOpacity, 0);

  const s2 = evaluateStage(tl, 9.5, true);
  assert.equal(s2.activeStanzaIndex, 2);
  assert.equal(s2.storyOpacity, 1);
  assert.equal(s2.messageOpacity, 0);

  const s3 = evaluateStage(tl, 13.3, true);
  assert.equal(s3.activeStanzaIndex, 3);
  assert.equal(s3.storyOpacity, 1);
  assert.equal(s3.storyDone, true);
  assert.equal(s3.messageOpacity, 0);
  assert.equal(s3.interactive, false);
  assert.equal(s3.finished, false);

  // After final stanza fades out, story is invisible and message becomes interactive
  const afterFade = evaluateStage(tl, tl.mobileStoryFadeEnd + 0.01, true);
  assert.equal(afterFade.storyOpacity, 0);
  assert.ok(afterFade.messageOpacity > 0);

  const mobileEnd = evaluateStage(tl, tl.mobileTextDoneAt, true);
  assert.equal(mobileEnd.storyOpacity, 0);
  assert.equal(mobileEnd.messageOpacity, 1);
  assert.equal(mobileEnd.detailsOpacity, 1);
  assert.equal(mobileEnd.interactive, true);
  assert.equal(mobileEnd.finished, true);

  // Desktop stays full-column and finishes earlier at textDoneAt
  const desktopEnd = evaluateStage(tl, tl.textDoneAt, false);
  assert.equal(desktopEnd.activeStanzaIndex, null);
  assert.equal(desktopEnd.storyOpacity, 1);
  assert.equal(desktopEnd.interactive, true);
  assert.equal(desktopEnd.finished, true);

  // Adversarial: empty / blank-only beats still reveal message on mobile
  const blankTl = computeStoryCompletion([[0, ''], [3.0, '   ']], { charsPerSec: 26 });
  assert.equal(blankTl.stanzas.length, 0);
  assert.equal(blankTl.beats[0].stanza, -1);
  assert.equal(evaluateStage(blankTl, 13.2, true).interactive, true);

  // Adversarial: single stanza without blank breaks and late beat past 14.5s
  const lateMobileTl = computeStoryCompletion([[0, 'Intro'], [16.0, 'Late line on mobile']], { charsPerSec: 26 });
  assert.equal(lateMobileTl.stanzas.length, 1);
  assert.equal(evaluateStage(lateMobileTl, 16.5, true).storyOpacity, 1);
  assert.equal(evaluateStage(lateMobileTl, 16.5, true).messageOpacity, 0);
  assert.equal(evaluateStage(lateMobileTl, lateMobileTl.mobileTextDoneAt, true).interactive, true);

  // Adversarial: rapid consecutive stanza transition fades to 0 before next stanza starts
  const fastGapTl = computeStoryCompletion([[1.0, 'A'], [1.05, ''], [1.12, 'B']], { charsPerSec: 26 });
  assert.equal(fastGapTl.stanzas.length, 2);
  assert.equal(evaluateStage(fastGapTl, 1.11, true).storyOpacity, 0);

  // Custom shorter messageDoneAt stays smooth and finishes title reveal completely on desktop & mobile
  const customMsgTl = computeStoryCompletion([[0, 'Hi']], { messageStartAt: 10.88, messageDoneAt: 11.88 });
  assert.ok(customMsgTl.mobileMessageDoneAt - customMsgTl.mobileMessageStartAt <= 1.001);
  const midCustomDesktop = evaluateStage(customMsgTl, 11.69, false);
  assert.ok(midCustomDesktop.detailsOpacity > 0 && midCustomDesktop.detailsOpacity < 1);
  assert.equal(evaluateStage(customMsgTl, customMsgTl.textDoneAt, false).titleProgress, 1);
  assert.equal(evaluateStage(customMsgTl, customMsgTl.mobileTextDoneAt, true).titleProgress, 1);
});

test('Personalization sanity: no template leftovers or hardcoded upstream URLs', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const configSrc = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8');
  const readmeSrc = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const robotsSrc = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  const headersSrc = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8');

  assert.doesNotMatch(html, /phamtuan812\.github\.io/i);
  assert.doesNotMatch(html, /Tạo thiệp/);
  assert.doesNotMatch(html, /Quynh Anh/);
  assert.match(html, /<meta\s+name="robots"\s+content="noindex,\s*nofollow">/i);
  assert.match(html, /#letter-dialog|id="letter-dialog"/);
  assert.match(html, /id="open-gift"/);
  assert.match(configSrc, /2024-04-04/);
  assert.match(configSrc, /Nguyệt/);
  assert.match(configSrc, /Nhỏ/);
  assert.match(configSrc, /Hù/);

  assert.equal(fs.existsSync(path.join(ROOT, 'card-preview.jpg')), false);
  assert.doesNotMatch(readmeSrc, /phamtuan812|Minh Châu|card-preview\.jpg/i);
  assert.match(robotsSrc, /Allow:\s*\//);
  assert.doesNotMatch(robotsSrc, /Disallow:/);
  assert.match(headersSrc, /X-Robots-Tag:\s*noindex,\s*nofollow/i);

  const sandbox = { window: {} };
  vm.runInNewContext(configSrc, sandbox);
  const cfg = sandbox.window.CARD_CONFIG;
  assert.ok(cfg && cfg.story && Array.isArray(cfg.story.beats) && cfg.story.beats.length > 0);
  for (let i = 1; i < cfg.story.beats.length; i++) {
    assert.ok(
      cfg.story.beats[i][0] >= cfg.story.beats[i - 1][0],
      'story.beats must be chronologically ordered at index ' + i
    );
  }
  assert.ok(cfg.letter && Array.isArray(cfg.letter.paragraphs) && cfg.letter.paragraphs.length > 0);
  assert.doesNotMatch(cfg.letter.paragraphs.join(' '), /gần chạm mốc 1\.000 ngày/i);
});

test('GitHub Pages readiness: relative asset URLs, .nojekyll, and Pages workflow', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const configSrc = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

  assert.equal(Object.keys(pkg.dependencies || {}).length, 0);
  assert.equal(Object.keys(pkg.devDependencies || {}).length, 0);

  const scriptSrcs = [...html.matchAll(/<script\b[^>]*\bsrc=['"]([^'"]+)['"]/gi)].map(m => m[1]);
  const mediaSrcs = [...html.matchAll(/<(?:img|audio|source)\b[^>]*\bsrc=['"]([^'"]+)['"]/gi)].map(m => m[1]);
  const linkHrefs = [...html.matchAll(/<link\b[^>]*\bhref=['"]([^'"]+)['"]/gi)].map(m => m[1]);

  assert.ok(scriptSrcs.length >= 3, 'Expected local script tags in index.html');
  for (const url of [...scriptSrcs, ...mediaSrcs, ...linkHrefs]) {
    assert.ok(
      url.startsWith('./') || url.startsWith('data:'),
      'GitHub Pages subpath requires relative (./) or data: URL, got: ' + url
    );
  }

  const sandbox = { window: {} };
  vm.runInNewContext(configSrc, sandbox);
  const photos = (sandbox.window.CARD_CONFIG && sandbox.window.CARD_CONFIG.photos) || [];
  for (const item of photos) {
    if (item && typeof item.src === 'string') {
      assert.ok(
        !item.src.startsWith('/'),
        'Configured photo src must be relative for GitHub Pages subpath, got: ' + item.src
      );
    }
  }

  assert.equal(fs.existsSync(path.join(ROOT, '.nojekyll')), true);

  const workflowPath = path.join(ROOT, '.github', 'workflows', 'pages.yml');
  assert.equal(fs.existsSync(workflowPath), true);
  const workflow = fs.readFileSync(workflowPath, 'utf8');
  assert.match(workflow, /branches:\s*\n\s*-\s*main/);
  assert.match(workflow, /run:\s*npm test/);
  assert.match(workflow, /actions\/deploy-pages@v4/);
  assert.match(workflow, /cp index\.html config\.js robots\.txt \.nojekyll _site\//);
  assert.doesNotMatch(workflow, /server\.js/);
});
