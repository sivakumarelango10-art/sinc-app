// Sharing posts, stories, profiles and links into chats, and what the other person sees, against the LOCAL stack.
// Usage: node scripts/web-local.mjs build && node scripts/web-local.mjs start, then: node tests/e2e/chat-sharing.mjs
// (CHROMIUM=<path> uses an installed browser, SHOTS=<folder> saves screenshots)
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { checker, member, ok, openAs, sessionOf, signedIn, sql, tooWide, WEB } from './admin-people.mjs';

const { check, done } = checker();
const [ada, ben, author] = await Promise.all([member('qa_share_ada', 'Ada Lund'), member('qa_share_ben', 'Ben Okafor'), member('qa_share_author', 'Maximiliana Featherstonehaugh-Cholmondeley')]);
const everyone = `('${ada.id}', '${ben.id}', '${author.id}')`;
const cleanUp = () => sql(`
  update public.profiles set community_terms_accepted_at = now(), is_private = false, role = 'Product designer' where id in ${everyone};
  delete from public.blocked_users where blocker_user_id in ${everyone} or blocked_user_id in ${everyone};
  delete from public.posts where user_id in ${everyone}; delete from public.updates where user_id in ${everyone};
  delete from public.conversations where id in (select conversation_id from public.conversation_members where user_id in ${everyone});`);
cleanUp();

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const errors = [];
const open = async (person, path, options = {}) => {
  const context = await openAs(browser, await signedIn(person), { viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'], ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text().slice(0, 300)));
  await page.goto(WEB + path);
  return page;
};
const until = async (read, expected) => {
  for (let i = 0; ; i++) {
    const now = await read();
    if (String(now) === String(expected)) return;
    assert.ok(i < 40, `still ${now}, not ${expected}`);
    await new Promise((r) => setTimeout(r, 250));
  }
};
// The blurred copy behind a picture and the buttons shown on hover are cut off on purpose.
const sticksOut = async (page) => {
  await page.addStyleTag({ content: '.chat-tools, .post-picture-backdrop { display: none !important; }' });
  return tooWide(page);
};
const shot = async (page, name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/share-${name}.png` });
const picture = async (width, height, text, from, to) => {
  const p = await browser.newPage({ viewport: { width, height } });
  await p.setContent(`<body style="margin:0;display:grid;place-items:center;height:100vh;background:linear-gradient(135deg,${from},${to});color:#fff;font:700 ${Math.round(Math.min(width, height) / 7)}px sans-serif">${text}`);
  const buffer = await p.screenshot({ type: 'jpeg', quality: 80 });
  await p.close();
  return buffer;
};

// ── What there is to share ────────────────────────────────────────────────────
const db = await signedIn(author);
const put = async (bucket, path, file, contentType) => {
  ok(await db.storage.from(bucket).upload(path, file, { contentType }));
  return path;
};
async function post(content, files = [], extra = {}) {
  const id = randomUUID();
  const media = await Promise.all(files.map(async ([file, type, size], i) => ({
    media_type: type, display_order: i, layout_type: files.length > 1 ? 'carousel' : 'single',
    media_url: await put('post-media', `posts/${author.id}/${id}/${randomUUID()}${size ? `_${size}` : ''}.${type === 'video' ? 'webm' : 'jpg'}`, file, type === 'video' ? 'video/webm' : 'image/jpeg'),
  })));
  ok(await db.from('posts').insert({ id, user_id: author.id, content, ...(media.length && { image_url: JSON.stringify(media), post_type: media[0].media_type }), ...extra }));
  return id;
}
async function story(content, file) {
  const id = randomUUID();
  ok(await db.from('updates').insert({ id, user_id: author.id, category_id: 'tech', content, media_type: file ? 'image' : 'none', media_url: file ? await put('updates-media', `updates/${author.id}/${id}/story.jpg`, file, 'image/jpeg') : null }));
  return id;
}
const clip = (name) => readFileSync(new URL(`./fixtures/${name}.webm`, import.meta.url));
const [wide, tall, square, storyPicture] = await Promise.all([picture(1200, 675, 'Launch day', '#c2410c', '#7c2d12'), picture(900, 1125, 'Portrait', '#0f766e', '#134e4a'), picture(900, 900, 'Square', '#4338ca', '#1e1b4b'), picture(720, 1280, 'Story', '#be185d', '#500724')]);
const LONG = 'We are opening the doors to the first ten students today. Come along, ask anything you like, and see how the lessons work before you decide. '.repeat(4);
const posts = Object.fromEntries(await Promise.all(Object.entries({
  photo: () => post(LONG, [[wide, 'image', '1200x675']]),
  carousel: () => post('Three from the workshop', [[tall, 'image', '900x1125'], [square, 'image', '900x900'], [wide, 'image', '1200x675']]),
  reel: () => post('Twelve seconds of colour', [[clip('reel'), 'video', '360x640']]),
  video: () => post('The whole talk', [[clip('long'), 'video', '640x360']]),
  old: () => post('From before sizes were kept', [[wide, 'image']]),
  text: () => post('Good work is mostly patience.\n\nThe rest is asking the right person early.'),
  code: () => post('The one line that fixed it', [], { code_snippet: 'const ready = await load();\nif (!ready) return retry();', code_language: 'ts', post_type: 'code' }),
  deleted: () => post('Soon gone', [[square, 'image', '900x900']]),
}).map(async ([name, make]) => [name, await make()])));
const [live, words] = await Promise.all([story('Backstage', storyPicture), story('We ship on Friday')]);

const sender = await signedIn(ada);
const chat = ok(await sender.rpc('get_or_create_direct_conversation', { p_other_user_id: ben.id }));
const group = ok(await sender.rpc('create_group_conversation', { p_name: 'Design crew', p_member_ids: [ben.id, author.id] }));
const say = async (content, conversation_id = chat) => ok(await sender.from('messages').insert({ conversation_id, sender_id: ada.id, content, client_id: randomUUID() }).select('id').single()).id;
await say('Have a look at these');
const messages = (like, where = chat) => sql(`select count(*) from public.messages where conversation_id = '${where}' and content like '%${like}%'`);

try {
  const [a, b] = await Promise.all([open(ada, `/post/${posts.photo}`), open(ben, `/messages/${chat}`)]);
  const sheet = (p, kind = 'post') => p.getByRole('dialog', { name: `Share ${kind}` });
  const tile = (p, name, kind) => sheet(p, kind).getByRole('button', { name });
  const startShare = (p) => p.locator('.feed-post-card').getByRole('button', { name: /^Share(,|$)/ }).click();
  const card = (p, name) => p.getByRole('article', { name });

  // ── Sending ───────────────────────────────────────────────────────────────
  await check('the sheet shows recent chats first, finds people, and sends to several with a message', async () => {
    await startShare(a);
    await tile(a, /Ben Okafor/).waitFor();
    await tile(a, /Design crew/).waitFor();
    await tile(a, /Ben Okafor/).click();
    await sheet(a).getByLabel('Search people and groups').fill('Maximiliana');
    await tile(a, /Maximiliana/).click();
    await sheet(a).getByLabel('Search people and groups').fill('');
    await tile(a, /Design crew/).click();
    assert.equal(await sheet(a).locator('[aria-pressed=true]').count(), 3);
    await tile(a, /Maximiliana/).click();
    await sheet(a).getByLabel('Add a message').fill('This is the one I meant');
    await shot(a, 'sheet');
    // Pressing twice quickly is still one message.
    await sheet(a).getByRole('button', { name: 'Send to 2' }).dblclick();
    await a.getByText('Sent to Ben Okafor and Design crew').or(a.getByText('Sent to Design crew and Ben Okafor')).waitFor();
    await sheet(a).waitFor({ state: 'detached' });
    for (const where of [chat, group]) {
      assert.equal(messages(posts.photo, where), '1');
      assert.equal(messages('This is the one I meant', where), '1');
    }
    await until(() => sql(`select count(*) from public.post_shares where post_id = '${posts.photo}' and recipient_id = '${ben.id}'`), 1);
  });
  await check('when sending fails nothing says it was sent, and trying again sends one copy', async () => {
    await a.goto(`${WEB}/post/${posts.text}`);
    await a.route('**/rest/v1/messages*', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
    await startShare(a);
    await tile(a, /Ben Okafor/).click();
    await sheet(a).getByRole('button', { name: 'Send', exact: true }).click();
    await sheet(a).getByRole('alert').waitFor();
    assert.equal(await a.getByText(/^Sent to/).count(), 0);
    await shot(a, 'failed');
    await a.unroute('**/rest/v1/messages*');
    await sheet(a).getByRole('button', { name: 'Try again' }).click();
    await a.getByText('Sent to Ben Okafor').waitFor();
    assert.equal(messages(posts.text), '1');
  });
  await check('carousel, reel, long video, code and older posts are shared the same way', async () => {
    for (const name of ['carousel', 'reel', 'video', 'old', 'code', 'deleted']) {
      await a.goto(`${WEB}/post/${posts[name]}`);
      await startShare(a);
      await tile(a, /Ben Okafor/).click();
      await sheet(a).getByRole('button', { name: 'Send', exact: true }).click();
      await sheet(a).waitFor({ state: 'detached' });
      assert.equal(messages(posts[name]), '1', name);
    }
  });
  await check('a story is shared from its viewer and a profile from its page', async () => {
    await a.goto(`${WEB}/story/${live}`);
    await a.getByRole('button', { name: 'Story options' }).click();
    await a.getByRole('menuitem', { name: 'Share story' }).click();
    await tile(a, /Ben Okafor/, 'story').click();
    // Keys typed in the message belong to the message, not to the story behind it.
    await sheet(a, 'story').getByLabel('Add a message').pressSequentially('my own m ');
    await sheet(a, 'story').getByRole('button', { name: 'Send', exact: true }).click();
    await sheet(a, 'story').waitFor({ state: 'detached' });
    assert.equal(messages(live), '1');
    await a.goto(`${WEB}/profile/${author.id}`);
    await a.getByRole('button', { name: 'Share profile' }).click();
    await tile(a, /Ben Okafor/, 'profile').click();
    await sheet(a, 'profile').getByRole('button', { name: 'Send', exact: true }).click();
    await sheet(a, 'profile').waitFor({ state: 'detached' });
    assert.equal(messages(`/profile/${author.id}`), '1');
  });

  // ── Receiving ─────────────────────────────────────────────────────────────
  await check('the other person sees each one, live, with who made it and what it is', async () => {
    for (const type of ['Photo', '3 photos', 'Reel', 'Video', 'Text post', 'Code']) {
      const one = card(b, `${type} by ${author.name}`).first();
      await one.scrollIntoViewIfNeeded();
      await one.getByText('@qa_share_author').waitFor();
      await one.getByText('View post').waitFor();
    }
    await card(b, `Story by ${author.name}`).getByText(/h left|24h/).waitFor();
    await b.locator('.share-card.is-profile').getByText('Product designer').waitFor();
    assert.equal(await b.getByText('shared_post').count(), 0);
    assert.equal(await b.locator('.chat-row').filter({ hasText: 'Ada Lund' }).getByText('Shared a profile').count(), 1);
  });
  await check('pictures keep their shape and videos show their length without playing', async () => {
    const shape = (one) => one.locator('.share-card-media').evaluate((el) => +(el.clientWidth / el.clientHeight).toFixed(2));
    await until(() => shape(card(b, `Photo by ${author.name}`).first()), 1.78);
    const old = card(b, `Photo by ${author.name}`).filter({ hasText: 'From before' });
    await old.scrollIntoViewIfNeeded();
    await until(() => shape(old), 1.78);
    const reel = card(b, `Reel by ${author.name}`);
    await reel.scrollIntoViewIfNeeded();
    await reel.getByText('0:12').waitFor();
    assert.equal(await shape(reel), 0.56);
    const long = card(b, `Video by ${author.name}`);
    await long.scrollIntoViewIfNeeded();
    await long.getByText('2:30').waitFor();
    await card(b, `Story by ${author.name}`).scrollIntoViewIfNeeded();
    await until(() => shape(card(b, `Story by ${author.name}`)), 0.56);
    assert.equal(await b.locator('.share-card video').evaluateAll((all) => all.every((v) => v.paused && !v.autoplay)), true);
  });
  const viewer = b.locator('dialog.media-viewer');
  await check('a photo opens, a carousel opens with every picture, and play plays', async () => {
    await card(b, `Photo by ${author.name}`).first().getByRole('button', { name: /^Open photo/ }).click();
    await viewer.locator('img').waitFor();
    await b.keyboard.press('Escape');
    await viewer.waitFor({ state: 'detached' });
    await card(b, `3 photos by ${author.name}`).getByRole('button', { name: /^Open photo 1 of 3/ }).click();
    await viewer.getByText('1/3').waitFor();
    await viewer.getByRole('button', { name: 'Next photo' }).click();
    await viewer.getByText('2/3').waitFor();
    await b.keyboard.press('Escape');
    await card(b, `Reel by ${author.name}`).getByRole('button', { name: /^Play the video/ }).click();
    await until(() => viewer.locator('video').evaluate((v) => v.currentTime > 0.3), true);
    await viewer.getByRole('button', { name: 'Close' }).click();
  });
  const inView = (one) => one.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
  await check('the post and its author open, and going back returns to the same message', async () => {
    const one = card(b, `3 photos by ${author.name}`);
    await one.getByRole('button', { name: /View post/ }).click();
    await b.waitForURL(`**/post/${posts.carousel}`);
    await b.getByRole('button', { name: /back/i }).first().click();
    await b.waitForURL(`**/messages/${chat}`);
    await one.waitFor();
    await until(() => inView(one), true);
    await one.getByRole('button', { name: /^Open the profile/ }).click();
    await b.waitForURL(`**/profile/${author.id}`);
    await b.goBack();
    await b.waitForURL(`**/messages/${chat}`);
    await until(() => inView(one), true);
    await b.locator('.share-card.is-profile').click();
    await b.waitForURL(`**/profile/${author.id}`);
    await b.goBack();
    await one.waitFor();
  });
  await check('a story opens over the chat and closes back into it', async () => {
    await card(b, `Story by ${author.name}`).getByRole('button', { name: /^Open story/ }).click();
    await b.getByRole('button', { name: 'Close stories' }).click();
    await card(b, `Story by ${author.name}`).waitFor();
    assert.equal(new URL(b.url()).pathname, `/messages/${chat}`);
  });
  await check('copy link, reply, react and forward work on a shared post', async () => {
    const row = b.locator('.chat-msg').filter({ has: card(b, `Reel by ${author.name}`) });
    const act = async (name) => {
      await row.scrollIntoViewIfNeeded();
      await row.hover();
      await row.getByRole('button', { name: 'More options' }).click();
      await b.getByRole('menuitem', { name }).click();
    };
    await act('Copy link');
    await until(() => b.evaluate(() => navigator.clipboard.readText()), `${WEB}/post/${posts.reel}`);
    await act('React with ❤️');
    await row.locator('.chat-reactions').waitFor();
    await act('Forward');
    await b.getByRole('dialog', { name: 'Forward to' }).getByRole('button', { name: /Design crew/ }).click();
    await b.getByRole('button', { name: 'Forward', exact: true }).click();
    await until(() => messages(posts.reel, group), 1);
    await act('Reply');
    await b.locator('.chat-composer textarea').fill('Love this one');
    await b.keyboard.press('Enter');
    await b.locator('.chat-quote').getByText('Shared a post').waitFor();
  });
  await check('a pasted link to a post becomes the post, and words stay above it', async () => {
    await say(`${WEB}/post/${posts.text}`);
    await say(`Remember this? ${WEB}/post/${posts.text}`);
    await until(() => card(b, `Text post by ${author.name}`).count(), 3);
    await b.locator('.chat-text').getByText('Remember this?').waitFor();
  });

  // ── Links to other websites ───────────────────────────────────────────────
  await check('a link shows what the page says about itself', async () => {
    await b.route('**/api/link-preview', (r) => r.fulfill({ json: { preview: { title: 'How we teach <b>design</b>', description: 'A short read.', site: 'example.com', image: `data:image/jpeg;base64,${wide.toString('base64')}` } } }));
    await say('Worth reading: https://example.com/teaching');
    const link = b.locator('a.share-card.is-link');
    await link.getByText('How we teach <b>design</b>').waitFor();
    assert.equal(await link.getAttribute('href'), 'https://example.com/teaching');
    await b.unroute('**/api/link-preview');
  });
  await check('the preview server answers members only and never reads inside addresses', async () => {
    const ask = (url, token) => fetch(`${WEB}/api/link-preview`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify({ url }) });
    const token = (await sessionOf(sender)).access_token;
    assert.equal((await ask('https://example.com')).status, 401);
    for (const url of ['http://127.0.0.1:54321/', 'http://localhost:3100/', 'http://169.254.169.254/latest/meta-data/', 'file:///etc/passwd']) assert.deepEqual(await (await ask(url, token)).json(), { preview: null }, url);
    assert.equal((await ask('x'.repeat(3000), token)).status, 400);
  });

  // ── React, reply and more, shown while pointing at a message ───────────────
  const clientOf = { [ada.id]: sender, [ben.id]: await signedIn(ben) };
  const photo = async (by, where, content = '') => {
    const path = ok(await clientOf[by.id].storage.from('chat-attachments').upload(`${where}/${by.id}/${randomUUID()}.jpg`, wide, { contentType: 'image/jpeg' })).path;
    ok(await clientOf[by.id].from('messages').insert({ conversation_id: where, sender_id: by.id, content, client_id: randomUUID(), attachments: [{ path, name: 'launch.jpg', mime: 'image/jpeg', size: wide.length, width: 1200, height: 675 }] }));
  };
  await photo(ada, chat, 'Two words');
  await photo(ada, group);
  await say('No picture here: https://example.com/words-only');
  await say(`${WEB}/post/${randomUUID()}`);
  await say(LONG);
  await say(`${WEB}/post/${posts.text}`);
  await say(`${WEB}/profile/${author.id}`, group);
  await say(LONG, group);
  /** Points at every message and returns what is wrong with its buttons. */
  const misplaced = async (p, touch) => {
    const rows = p.locator('.chat-msg');
    const wrong = [];
    for (let i = 0; i < (await rows.count()); i++) {
      const row = rows.nth(i);
      // With a finger there is nothing to point with, but a keyboard may be connected.
      if (touch && !(await row.locator('.share-card, .chat-media-grid').count())) continue;
      await row.locator('.chat-tools').evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await p.waitForTimeout(60);
      const at = await row.locator('.share-card, .chat-media-grid, .chat-bubble').last().boundingBox();
      if (touch) await row.getByRole('button', { name: 'Reply', exact: true }).focus();
      else await p.mouse.move(at.x + at.width / 2, Math.min(Math.max(at.y + at.height / 2, 120), p.viewportSize().height - 120));
      await p.waitForTimeout(160);
      const problem = await row.evaluate((el) => {
        const buttons = [...el.querySelectorAll('.chat-tools button')];
        const box = (x) => x.getBoundingClientRect();
        const card = el.querySelector('.share-card:not(.share-card-wait), .chat-media-grid');
        const bubble = el.querySelector('.chat-bubble');
        const room = box(el.closest('.chat-stream'));
        const meets = (x, y) => x.left < y.right - 1 && x.right > y.left + 1 && x.top < y.bottom - 1 && x.bottom > y.top + 1;
        if (buttons.length !== 3) return `${buttons.length} buttons`;
        if (card && box(card).right > box(bubble).right + 0.5) return 'the card leaves its bubble';
        for (const b of buttons) {
          const r = box(b);
          const name = b.getAttribute('aria-label');
          if (r.left < room.left || r.right > room.right) return `${name} leaves the chat`;
          if (card && (r.left < box(card).left || r.right > box(card).right || r.top < box(card).top || r.bottom > box(card).bottom)) return `${name} leaves the card`;
          if (!card && meets(r, box(bubble))) return `${name} covers the words`;
          if (!b.contains(document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2))) return `${name} cannot be pressed`;
          if (getComputedStyle(b.parentElement).opacity !== '1') return `${name} is not shown`;
        }
        // Names, titles and labels on the card stay readable.
        for (const text of card?.querySelectorAll('strong, strong + small, small:first-child, .share-card-badge, .chat-avatar, .is-link > span > *, .is-notice > span > *') ?? []) {
          const range = document.createRange();
          range.selectNodeContents(text);
          const shown = text.matches('.chat-avatar') ? [box(text)] : [...range.getClientRects()].map((r) => ({ left: r.left, top: r.top, bottom: r.bottom, right: Math.min(r.right, box(text).right) }));
          if (shown.some((r) => meets(box(el.querySelector('.chat-tools')), r))) return `covers ${text.className || text.tagName}`;
        }
        return null;
      });
      if (problem) wrong.push(`${(await row.locator('.share-card').first().getAttribute('aria-label', { timeout: 200 }).catch(() => null)) ?? (await row.innerText()).slice(0, 30)}: ${problem}`);
    }
    return wrong;
  };
  await Promise.all([[320, 700, 'light'], [390, 844, 'light'], [768, 1024, 'dark'], [1280, 900, 'light'], [360, 740, 'dark', true]].map(([width, height, colorScheme, touch]) =>
    check(`the buttons of a message stay on its card at ${width}px${touch ? ' with a keyboard on a phone' : ''}, sent and received`, async () => {
      const found = await Promise.all([[ada, chat], [ben, chat], [ben, group]].map(async ([person, where]) => {
        const p = await open(person, '/messages', { viewport: { width, height }, colorScheme, hasTouch: !!touch, isMobile: !!touch });
        await p.route('**/api/link-preview', (r) => r.fulfill({ json: { preview: { title: 'How we teach design to people who never drew', description: 'A short read.', site: 'example.com', image: r.request().postData().includes('words-only') ? null : `data:image/jpeg;base64,${wide.toString('base64')}` } } }));
        await p.goto(`${WEB}/messages/${where}`);
        await p.locator('.chat-msg').last().waitFor();
        const who = `${person === ada ? 'sent' : 'received'}${where === group ? ' in a group' : ''}`;
        const wrong = (await misplaced(p, touch)).map((w) => `${who}: ${w}`);
        for (const [name, one] of Object.entries({ post: p.locator('article.share-card').first(), profile: p.locator('.share-card.is-profile'), photo: p.locator('.chat-media-grid'), notice: p.locator('.share-card.is-notice'), link: p.locator('.share-card.is-link').last() })) {
          if (!process.env.SHOTS || !(await one.count())) continue;
          await one.evaluate((el) => el.scrollIntoView({ block: 'center' }));
          await one.hover();
          await p.waitForTimeout(250);
          await shot(p, `tools-${width}-${who.replaceAll(' ', '-')}-${name}`);
        }
        await p.context().close();
        return wrong;
      }));
      assert.equal(found.flat().join('\n'), '');
    })));

  // ── What can no longer be seen ────────────────────────────────────────────
  await check('deleted, ended and private content say so and show nothing', async () => {
    await say(`Shared a story\n${WEB}/story/${words}`);
    await card(b, `Story by ${author.name}`).getByText('We ship on Friday').waitFor();
    await say(`Shared a story\n${WEB}/story/${randomUUID()}?until=2026-01-01T00:00:00.000Z`);
    await b.getByText('This story has ended').waitFor();
    sql(`delete from public.posts where id = '${posts.deleted}'; delete from public.updates where id = '${words}'; update public.profiles set is_private = true where id = '${author.id}';`);
    await b.reload();
    await b.locator('.chat-room .share-card').first().waitFor();
    await until(() => b.locator('.chat-room .share-card.is-loading').count(), 0);
    assert.equal(await b.locator('.chat-room article.share-card').count(), 0, 'nothing of a private member is shown');
    assert.ok((await b.getByText('Post unavailable').count()) >= 8);
    assert.equal(await b.getByText('Story unavailable').count(), 2);
    await shot(b, 'unavailable');
    sql(`update public.profiles set is_private = false where id = '${author.id}'`);
  });
  await check('a card that does not load can be tried again', async () => {
    await b.route('**/rest/v1/posts*', (r) => r.abort());
    await b.reload();
    await b.getByText('This post did not load').first().waitFor({ timeout: 20_000 });
    await b.unroute('**/rest/v1/posts*');
    await b.getByRole('button', { name: 'Try again' }).last().click();
    await card(b, `Text post by ${author.name}`).last().waitFor();
  });
  await check('ordinary messages are as before', async () => {
    await b.locator('.chat-composer textarea').fill('Plain words, 1 < 2');
    await b.keyboard.press('Enter');
    const row = b.locator('.chat-msg').filter({ hasText: 'Plain words, 1 < 2' });
    await row.locator('.chat-ticks').waitFor();
    assert.equal(await row.locator('.share-card').count(), 0);
  });

  // ── Sizes and themes ──────────────────────────────────────────────────────
  await Promise.all([[360, 740, 'dark'], [390, 844, 'light'], [768, 1024, 'light'], [1440, 900, 'dark']].map(([width, height, colorScheme]) =>
    check(`fits at ${width}px, ${colorScheme}`, async () => {
      const person = width === 768 ? ada : ben;
      const p = await open(person, `/messages/${chat}`, { viewport: { width, height }, colorScheme, hasTouch: width < 800, isMobile: width < 800 });
      for (const name of [`Photo by ${author.name}`, `3 photos by ${author.name}`, `Reel by ${author.name}`, `Story by ${author.name}`]) {
        const one = card(p, name).first();
        await one.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await p.waitForTimeout(500);
        const r = await one.boundingBox();
        assert.ok(r.width >= 200 && r.width <= 342, `${name} is ${r.width} wide`);
        await shot(p, `${width}-${colorScheme}-${name.split(' by')[0].replace(' ', '-')}`);
      }
      assert.deepEqual(await sticksOut(p), []);
      await p.goto(`${WEB}/post/${posts.photo}`);
      await startShare(p);
      await tile(p, person === ada ? /Ben Okafor/ : /Ada Lund/).click();
      await p.waitForTimeout(300);
      assert.deepEqual(await sticksOut(p), []);
      await shot(p, `${width}-${colorScheme}-sheet`);
      await p.context().close();
    })));
  await check('no errors in the console', () => assert.deepEqual(errors, []));
} finally {
  cleanUp();
  await browser.close();
}
process.exit(done() ? 1 : 0);
