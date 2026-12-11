// Visual check: screenshots every route at several widths and reports horizontal overflow
// and console errors. Signed-in routes use the test account in .env.local (SINC_TEST_EMAIL);
// the session is issued with the admin API (magic link + verify), so no password is typed.
//
//   node tests/visual/capture.mjs --out reports/visual/after [--widths 1440,390] [--only /profile]
//
// Local development only: refuses any base URL that is not localhost.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { createClient } from '@supabase/supabase-js';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const BASE = arg('base', 'http://localhost:3100');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('capture.mjs only runs against localhost');
const OUT = arg('out', 'reports/visual/latest');
const WIDTHS = arg('widths', '1920,1440,1280,1024,768,430,390,375,360').split(',').map(Number);
// Comma-separated route prefixes. In Git Bash set MSYS_NO_PATHCONV=1, or /login is rewritten to a Windows path.
const ONLY = arg('only', '').split(',').filter(Boolean);

const readEnv = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
const envText = readEnv('.env') + '\n' + readEnv('.env.local');
const env = (k) => (envText.match(new RegExp(`^${k}\\s*=\\s*"?([^"\\r\\n]+)"?`, 'm')) || [])[1];
const url = env('NEXT_PUBLIC_SUPABASE_URL');
const pub = env('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') || env('NEXT_PUBLIC_SUPABASE_ANON_KEY');
const secret = env('SUPABASE_SECRET_KEY');
const ref = new URL(url).hostname.split('.')[0];

async function sessionFor(email) {
  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
  if (error) throw error;
  const c = createClient(url, pub, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: v, error: e2 } = await c.auth.verifyOtp({ type: 'magiclink', token_hash: data.properties.hashed_token });
  if (e2) throw e2;
  return { session: v.session, client: c };
}

const { session, client } = await sessionFor(env('SINC_TEST_EMAIL'));
const other = await sessionFor(env('SINC_TEST_EMAIL_2'));
const { data: post } = await client.from('posts').select('id').eq('user_id', session.user.id).limit(1).maybeSingle();
const { data: conv } = await client.rpc('get_or_create_direct_conversation', { p_other_user_id: other.session.user.id });

const signedIn = [
  '/', '/domains', '/domains/tech', '/domains/tech/chat/general', '/messages', conv ? `/messages/${conv}` : null,
  '/notifications', '/search', '/saved', '/settings', post ? `/post/${post.id}` : null,
  '/profile', `/profile/${other.session.user.id}`, '/profile/menu', '/profile/details', '/profile/experience',
  '/profile/education', '/profile/projects', '/profile/certifications', '/profile/achievements',
  '/profile/item-updates', '/profile/create-post', '/profile/saved-posts',
].filter(Boolean);
const signedOut = ['/login', '/signup', '/forgot-password', '/privacy', '/terms'];

fs.mkdirSync(OUT, { recursive: true });
// Use Playwright's bundled browser when installed, otherwise the system Chrome.
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const results = [];
const slug = (r) => (r === '/' ? 'home' : r.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-').slice(0, 60));

for (const [auth, routes] of [[true, signedIn], [false, signedOut]]) {
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: width >= 1024 ? 900 : 844 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await context.addInitScript(([key, value, signed]) => {
      try {
        localStorage.setItem('sincWelcomeSeen', '1');
        sessionStorage.setItem('sincIntroSeen', '1');
        sessionStorage.setItem('sinc_tab_initialized', '1');
        if (signed) localStorage.setItem(key, value);
      } catch (_) {}
    }, [`sb-${ref}-auth-token`, JSON.stringify(session), auth]);
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 160)));
    page.on('response', async (res) => {
      if (res.status() < 400) return;
      const u = new URL(res.url());
      let detail = '';
      try { detail = (await res.text()).slice(0, 200); } catch (_) {}
      errors.push(`HTTP ${res.status()} ${u.pathname}${u.search.slice(0, 160)} ${detail}`);
    });
    for (const route of routes) {
      if (ONLY.length && !ONLY.some((o) => route.startsWith(o))) continue;
      errors.length = 0;
      try {
        await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 45000 });
      } catch (e) {
        // Record the failure and keep going, so one slow page doesn't lose the whole run.
        results.push({ route, width, landedOn: null, overflowX: 0, errors: [`navigation failed: ${e.message.split('\n')[0]}`] });
        continue;
      }
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(700);
      const m = await page.evaluate(() => ({
        overflowX: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
        path: location.pathname,
      }));
      const file = path.join(OUT, `${slug(route)}@${width}.png`);
      await page.screenshot({ path: file });
      results.push({ route, width, landedOn: m.path, overflowX: m.overflowX, errors: [...new Set(errors)] });
    }
    await context.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
const bad = results.filter((r) => r.overflowX > 1 || r.errors.length || r.landedOn !== r.route.split('?')[0]);
console.log(`captured ${results.length} screenshots in ${OUT}`);
for (const r of bad) console.log(`${r.route} @${r.width}: overflowX=${r.overflowX}${r.landedOn !== r.route ? ' landed=' + r.landedOn : ''}${r.errors.length ? ' errors=' + r.errors.join(' | ') : ''}`);
process.exit(0);
