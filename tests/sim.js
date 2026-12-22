// End-to-end simulation: opens every tab, chat, AI, news and checks layout on phone and desktop.
// Requires Node with 'playwright' and Chrome/Chromium. See tests/README.md
const { chromium } = require('playwright');
const path = require('path');
const SITE = process.env.SITE_URL || 'http://localhost:8765/index.html';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const fs = require('fs');
// event dates are relative to today: hardcoded dates expire and the cards move to past events
const FUT = n => { const d = new Date(Date.now() + n * 864e5), z = x => String(x).padStart(2, '0'); return { day: String(d.getDate()), iso: h => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${h}` }; };
const D3 = FUT(3), D4 = FUT(4), D3UTC = new Date(D3.iso('20:00')).toISOString().slice(0, 10).replace(/-/g, '');
fs.mkdirSync(require('path').join(__dirname,'screenshots'),{recursive:true});
const SUP = 'https://kvhfeeqgsifuajhnaotm.supabase.co';
const SESSION = { access_token: 'tok', refresh_token: 'ref', token_type: 'bearer', expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 86400, user: { id: 'u-test', aud: 'authenticated', role: 'authenticated', email: 't@t.it' } };
const DB = {
  members: [
    { id: 'u-test', handle: 'Tester', role: 'member', approved: true, avatar: null, spec: null, ship: null, bio: null, fleet: [], hangar: null, created_at: '2026-01-01T00:00:00Z' },
    { id: 'u-two', handle: 'Altro', role: 'member', approved: true, avatar: null, spec: null, ship: null, bio: null, fleet: [], hangar: null, created_at: '2026-01-02T00:00:00Z' }],
  stock: [{ user_id: 'u-two', item_id: 'x1', name: 'Stileron', cat: 'Materiali', qty: 1, updated_at: '2026-01-03T00:00:00Z' }],
  bp: [], plans: [], logs: [], photos: [], ai_usage: [],
  chat: [{ id: 1, user_id: 'u-two', body: 'Ciao a tutti', created_at: '2026-01-03T10:00:00Z' }],
  news: [{ rsi_id: 1, channel: 'Comm-Link', title: 'Notizia di prova', url: 'https://robertsspaceindustries.com/comm-link/1', published_at: '2026-12-01T00:00:00Z' }],
};
const seq = { chat: 100 };
const log = { requests: [], errors: [], results: [] };
const ok = (name, cond, extra = '') => { log.results.push({ name, pass: !!cond, extra }); };

async function mockSupabase(route) {
  const req = route.request(); const url = new URL(req.url()); const path = url.pathname; const method = req.method();
  const accept = req.headers()['accept'] || ''; const prefer = req.headers()['prefer'] || '';
  let body = null; try { body = req.postDataJSON(); } catch (e) {}
  log.requests.push(method + ' ' + path + (url.search ? '?' + url.search.slice(1, 80) : ''));
  const json = (status, data) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data === undefined ? null : data) });
  if (path.startsWith('/functions/v1/')) {
    const mode = body && body.mode;
    return json(200, mode === 'chat' ? { text: 'Risposta di prova dal mock.', quota: { used: 1, limit: 40 } } : { text: 'Briefing di prova.', quota: { used: 2, limit: 40 } });
  }
  if (path.startsWith('/storage/')) return json(200, { Key: 'hangar/x.jpg' });
  if (path.startsWith('/auth/')) return json(200, SESSION.user);
  if (path.startsWith('/rest/v1/rpc/')) {
    const fn = path.split('/').pop();
    if (fn === 'ai_bump') return json(200, 1);
    return json(200, null);
  }
  if (path.startsWith('/rest/v1/')) {
    const table = path.split('/').pop(); const rows = DB[table] || [];
    const wantObj = accept.includes('pgrst.object');
    if (method === 'GET') {
      const eqs = [...url.searchParams.entries()].filter(([k, v]) => v.startsWith('eq.')).map(([k, v]) => [k, v.slice(3)]);
      let out = rows.filter(r => eqs.every(([k, v]) => String(r[k]) === v));
      if (wantObj) return json(out.length ? 200 : 406, out[0] || { message: 'no rows' });
      return json(200, out);
    }
    if (method === 'POST' || method === 'PATCH' || method === 'PUT') {
      const items = Array.isArray(body) ? body : [body];
      const saved = items.map(it => { const row = Object.assign({}, it);
        if (!row.id && table !== 'stock' && table !== 'bp') { seq[table] = (seq[table] || 100) + 1; row.id = seq[table]; }
        if (table === 'news') row.id = row.id || 1;
        DB[table] = DB[table] || []; DB[table].push(row); return row; });
      const rep = prefer.includes('return=representation');
      if (!rep) return json(201, null);
      return wantObj ? json(201, saved[0]) : json(201, saved);
    }
    if (method === 'DELETE') {
      const eqs = [...url.searchParams.entries()].filter(([k, v]) => v.startsWith('eq.')).map(([k, v]) => [k, v.slice(3)]);
      DB[table] = (DB[table] || []).filter(r => !eqs.every(([k, v]) => String(r[k]) === v));
      return json(204, null);
    }
  }
  return json(200, []);
}

async function run() {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  const jsdelivr = fs.readFileSync(path.join(__dirname, 'fake-supabase.js'));
  for (const [label, vp, mobile] of [['mobile360', { width: 360, height: 780 }, true], ['mobile390', { width: 390, height: 844 }, true], ['desktop', { width: 1280, height: 860 }, false]]) {
    const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile });
    await ctx.addInitScript(([key, val]) => { localStorage.setItem(key, val); }, ['sb-kvhfeeqgsifuajhnaotm-auth-token', JSON.stringify(SESSION)]);
    await ctx.route(/^(?!http:\/\/localhost).*$/, r => r.abort());
    await ctx.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: jsdelivr }));
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.route(/media\.starcitizen\.tools|api\.star-citizen\.wiki|starcitizen\.tools/, r => r.fulfill({ status: 404, body: '{}' }));
    const page = await ctx.newPage();
    page.on('dialog', d => d.dismiss());
    page.on('pageerror', e => log.errors.push(label + ' pageerror: ' + e.message));
    page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(SITE.replace(/\/index\.html$/, ''))) log.errors.push(label + ' HTTP ' + r.status() + ' ' + r.url()); });
    page.on('console', m => { if (m.type() === 'error' && !/WebSocket|realtime|Failed to load resource|net::ERR/.test(m.text())) log.errors.push(label + ' console: ' + m.text().slice(0, 160)); });
    await page.goto(SITE.replace(/index\.html$/,'') + 'index.html#/home', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1800);

    // 0) catalog preload matches the URL the app fetches (same version)
    const pre = await page.evaluate(() => { const l = document.querySelector('link[rel=preload][as=fetch]'); return l ? [l.getAttribute('href'), 'catalog.json?v=' + VER.rev, l.crossOrigin] : null; });
    ok(label + ': catalog preload uses the current version', !!pre && pre[0] === pre[1] && pre[2] === 'anonymous', JSON.stringify(pre));
    // 1) layout: no horizontal scrolling
    const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    ok(label + ': no horizontal scrolling', sw[0] <= sw[1] + 1, sw.join('/'));
    // 2) version
    const ver = await page.textContent('#ver');
    ok(label + ': BETA version with number and date', /BETA/.test(ver) && /Versione \d+\.\d+\.\d+ · \d{2}\/\d{2}\/\d{4}/.test(ver) && !/ALPHA/.test(ver), ver.trim());
    // 3) chat button
    const inHeader = await page.evaluate(m => m ? !!document.querySelector('#tabbar .tbchat') && !!document.querySelector('#usr #chatfab') : !!document.querySelector('#usr #chatfab'), mobile);
    ok(label + ': chat button ' + (mobile ? 'in the bottom bar' : 'in the header'), inHeader);
    if (mobile) {
      // 3b) bottom bar: Home, Hangar, Craft, Events, Chat, More; the More menu leads to the other sections
      const tb = await page.$$eval('#tabbar button', bs => bs.map(b => b.textContent.trim()).join(','));
      ok(label + ': bottom bar with Home, 4 main items and More', /^Home,Magazzino,Craft,Eventi,Chat\d*,Altro\d*$/.test(tb), tb);
      const fit = [];
      for (const w of [320, vp.width]) { await page.setViewportSize({ width: w, height: vp.height }); await page.waitForTimeout(250);
        fit.push(await page.evaluate(() => ({ w: innerWidth, out: [...document.querySelectorAll('#tabbar button')].some(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1; }),
          cut: [...document.querySelectorAll('#tabbar button span:not(.bdg)')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent),
          on: document.querySelector('#tabbar button.on')?.textContent }))); }
      ok(label + ': bottom bar labels not clipped (also at 320 px), Home highlighted', fit.every(f => !f.out && !f.cut.length && f.on === 'Home'), JSON.stringify(fit));
      // 3c) Home AI box readable on mobile
      const aiq = await page.evaluate(() => { const i = document.querySelector('.aiqw input'); if (!i) return null; const b = document.querySelector('.aiqw button'), q = document.querySelector('.aiqw .aiqc'), br = document.querySelector('.brf'),
          c = getComputedStyle(i), cx = document.createElement('canvas').getContext('2d'); cx.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
        return { text: Math.ceil(cx.measureText(i.placeholder).width), room: Math.floor(i.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)),
          below: b.getBoundingClientRect().top >= i.getBoundingClientRect().bottom, gap: br ? Math.round(br.getBoundingClientRect().top - q.getBoundingClientRect().bottom) : null }; });
      ok(label + ': Home AI box: full placeholder, button below, gap before briefing', !!aiq && aiq.text <= aiq.room && aiq.below && aiq.gap >= 10, JSON.stringify(aiq));
      await page.locator('.aiqw').evaluate(e => e.scrollIntoView({ block: 'center' })); await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-home-ia.png` }); await page.evaluate(() => window.scrollTo(0, 0));
      await page.locator('#tabbar .tbmore').click(); await page.waitForTimeout(200);
      const menu = await page.evaluate(() => { const m = document.querySelector('#tbm'); return m && !m.hidden ? m.innerText : ''; });
      await page.locator('#tbm button', { hasText: 'Membri' }).click().catch(() => {}); await page.waitForTimeout(500);
      const onMem = await page.evaluate(() => location.hash === '#/mem' && document.querySelector('#tbm').hidden && document.querySelector('#tabbar .tbmore').classList.contains('on'));
      ok(label + ': More menu lists Members, Database, Utility (no Home) and opens Members', !/\bHome\b/.test(menu) && /Database/.test(menu) && /Utility/.test(menu) && onMem, menu.replace(/\s+/g, ' ').slice(0, 60));
      await page.goto(SITE.replace(/index\.html$/,'') + 'index.html#/home', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1200);
    }
    await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-home.png`, fullPage: false });

    // 4) every tab opens without errors
    const tabLabels = mobile ? await page.$$eval('#tabbar button', bs => bs.map(b => (b.querySelector('span') || b).textContent.trim())) : await page.$$eval('#nav button', bs => bs.map(b => b.textContent.trim()));
    for (const t of tabLabels) {
      const sel = (mobile ? '#tabbar button' : '#nav button');
      await page.locator(sel, { hasText: t }).first().click().catch(() => {});
      await page.waitForTimeout(500);
      const n = await page.evaluate(() => document.querySelector('main') ? document.querySelector('main').innerText.trim().length : 0);
      const txt = await page.evaluate(() => document.querySelector('main') ? document.querySelector('main').innerText : '');
      const isErr = /Impossibile|non riesco|Errore|non è ancora|non raggiungibile/i.test(txt);
      ok(label + ': tab "' + t + '" renders without errors', n > 20 && !isErr, 'caratteri=' + n + (isErr ? ' ERRORE NEL TESTO' : ''));
      if (label === 'mobile390') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-${t.replace(/\W+/g, '_')}.png` });
    }

    // close the chat opened by the tab tour
    await page.evaluate(() => { if (CH.open) chatToggle(false); tbMenu(false); });
    // 5) news from the database
    await page.goto(SITE.replace(/index\.html$/,'') + 'index.html#/news', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(900);
    const newsCards = await page.locator('.nw').count();
    ok(label + ': news loaded from the database', newsCards >= 1, 'cards=' + newsCards);
    // 5a) undated news, shared fetch, fallback images retried
    const nw = await page.evaluate(async () => { const SIM = window.__SIM, rows = SIM.db.news.slice();
      SIM.db.news.push({ rsi_id: 2, channel: 'Comm-Link', title: 'Senza data', url: 'https://robertsspaceindustries.com/comm-link/2', published_at: null }); sessionStorage.removeItem(NK);
      const n = () => SIM.log.filter(x => x.op === 'select' && x.table === 'news').length, a = n(); await Promise.all([newsGet(), newsGet()]); const reads = n() - a;
      await go('news'); await new Promise(r => setTimeout(r, 400)); const txt = [...document.querySelectorAll('.nw')].map(e => e.textContent).find(t => t.includes('Senza data')) || '';
      BNP = null; for (const k in WC) if (/\|(800|1400)$/.test(k)) delete WC[k]; await bnPool(); const retry = BNP === null;
      SIM.db.news = rows; sessionStorage.removeItem(NK); return { reads, txt, retry }; });
    ok(label + ': undated news without 1970, single fetch, fallback images retried', nw.reads === 1 && !!nw.txt && !/1970/.test(nw.txt) && nw.retry, JSON.stringify(nw));

    // 5b) events: tab, create, RSVP
    await page.goto(SITE.replace(/index\.html$/,'') + 'index.html#/ev', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(900);
    const evTxt = await page.textContent('main');
    ok(label + ': Events tab shows its title', /Eventi di mining e hauling/.test(evTxt));
    const evBefore = await page.evaluate(() => window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'events').length);
    if (mobile) {
      const hid = await page.evaluate(() => { const f = document.querySelector('#evf'), b = document.querySelector('main .evnew'); return !!f && !!b && getComputedStyle(f).display === 'none' && getComputedStyle(b).display !== 'none'; });
      ok(label + ': on mobile the event form sits behind the New event button', hid);
      await page.locator('main .evnew').click(); await page.waitForTimeout(200);
    } else {
      const vis = await page.evaluate(() => getComputedStyle(document.querySelector('#evf')).display !== 'none' && getComputedStyle(document.querySelector('main .evnew')).display === 'none');
      ok(label + ': on desktop the event form stays open', vis);
    }
    await page.locator('main input[type=text]').first().fill('Test mining sim');
    await page.locator('main input[type=datetime-local]').first().fill(D3.iso('20:00'));
    // the mobile bottom bar is fixed: scroll the button to the centre before clicking
    await page.locator('main button', { hasText: /Crea evento/ }).first().evaluate(b => b.scrollIntoView({ block: 'center' }));
    await page.locator('main button', { hasText: /Crea evento/ }).first().click();
    await page.waitForTimeout(500);
    const evAfter = await page.evaluate(() => window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'events').length);
    ok(label + ': creating an event inserts into events', evAfter === evBefore + 1, 'insert=' + (evAfter - evBefore));
    await page.locator('main button', { hasText: /Parteciper/ }).first().click().catch(() => {});
    await page.waitForTimeout(300);
    const rsvpOps = await page.evaluate(() => window.__SIM.log.filter(x => x.table === 'event_rsvp').length);
    ok(label + ': RSVP upserts into event_rsvp', rsvpOps >= 1, 'ops=' + rsvpOps);
    // date badge, compact answers, crew and calendar
    await page.evaluate(async () => { M[me.id].fleet = ['Prospector']; window.__SIM.db.event_rsvp.forEach(r => { r.ship = null; r.role = null; }); await evT(); });
    const card = page.locator('main .evc', { hasText: 'Test mining sim' });
    ok(label + ': event card with date badge and three counters', await card.locator('.evd b').textContent() === D3.day && await card.locator('.rsvc').count() === 3);
    await card.locator('.rsvc').first().click();
    ok(label + ': tapping a counter shows the names', await card.locator('.rsn:not([hidden])').count() === 1);
    await card.locator('select[id^=crew-ship]').selectOption('Prospector'); await page.waitForTimeout(400);
    await card.locator('select[id^=crew-role]').selectOption('Mining'); await page.waitForTimeout(400);
    const crew = await card.locator('.crew').textContent();
    ok(label + ': crew with filled and missing roles', /Mining[^]*\(Prospector\)/.test(crew) && /Scorta\s*manca/.test(crew), crew);
    // 0.25.0: seats per role, waitlist, form field only sent when filled
    const seats = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, out = {};
      const ev = { id: 'ev-seat', kind: 'hauling', title: 'Posti', seats: { Trasporto: 1 } }, rs = [{ member_id: 'u-two', role: 'Trasporto', role_at: '2026-12-01T10:00:00Z' }, { member_id: 'u-test', role: 'Trasporto', role_at: '2026-12-01T11:00:00Z' }, { member_id: 'u-test', role: null }].slice(0, 2);
      const s = crewSplit(ev, rs, 'Trasporto'); out.split = s.inn.map(r => r.member_id).join() + '|' + s.wait.map(r => r.member_id).join();
      out.line = crewLine(ev, rs).textContent; out.none = crewSplit({ id: 'x', kind: 'hauling' }, rs, 'Trasporto').wait.length;
      const f = document.querySelector('#evf'), set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
      const ins = () => db.events.length, n0 = ins(); set(f.querySelector('input[type=text]'), 'Con posti'); set(f.querySelector('input[type=datetime-local]'), new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 11) + '20:00'); set(f.querySelector('input[aria-label="Posti Mining"]'), '3');
      f.querySelector('.btn').click(); await w(600); const e1 = db.events.slice(n0).pop(); out.seats = e1 && e1.seats;
      await go('ev'); await w(500); const f2 = document.querySelector('#evf'); set(f2.querySelector('input[type=text]'), 'Senza posti'); set(f2.querySelector('input[type=datetime-local]'), new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 11) + '20:00'); f2.querySelector('.btn').click(); await w(600);
      const e2 = db.events.slice(-1)[0]; out.noSeats = !!e2 && e2.title === 'Senza posti' && !('seats' in e2); db.events = db.events.filter(e => !/posti/i.test(e.title)); await evT(); return out; });
    ok(label + ': event seats per role fill in order, extra answers wait, empty seats are not sent', seats.split === 'u-two|u-test' && /Trasporto\s*1\/1[^]*in attesa: /.test(seats.line) && seats.none === 0 && seats.seats && seats.seats.Mining === 3 && seats.noSeats, JSON.stringify(seats));
    const [dl] = await Promise.all([page.waitForEvent('download'), card.locator('.evics').click()]);
    const ics = require('fs').readFileSync(await dl.path(), 'utf8');
    ok(label + ': Add to calendar downloads a valid .ics', /BEGIN:VEVENT\r\n/.test(ics) && /SUMMARY:Mining: Test mining sim\r\n/.test(ics) && new RegExp('DTSTART:' + D3UTC + 'T\\d{6}Z').test(ics) && ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75), dl.suggestedFilename());
    const esc = await page.evaluate(() => icsText({ id: 'x', kind: 'hauling', title: 'A, B; C\\D', starts_at: '2026-12-20T19:00:00Z', description: 'riga1\nriga2' }));
    ok(label + ': calendar file escapes commas, semicolons and newlines', esc.includes('SUMMARY:Hauling: A\\, B\\; C\\\\D') && esc.replace(/\r\n /g, '').includes('riga1\\nriga2'));
    ok(label + ': Google Calendar link with dates', new RegExp('calendar\\.google\\.com.*dates=' + D3UTC + 'T').test(await card.locator('a.evgc').getAttribute('href')));
    await page.screenshot({ path: __dirname + '/screenshots/' + label + '-eventi.png', fullPage: true });
    // armor sets and empty states
    await page.evaluate(() => go('set')); await page.waitForTimeout(1200);
    await page.selectOption('#set-s', 'Palatino');
    const set = await page.evaluate(() => ({ t: document.querySelector('#set-out').textContent, n: ARM.length, x: document.documentElement.scrollWidth - innerWidth }));
    ok(label + ': Palatino set sums the materials of all four pieces', /Laranite/.test(set.t) && /0,24/.test(set.t) && /Savrilium/.test(set.t) && set.n > 30, JSON.stringify(set).slice(0, 300));
    ok(label + ': Armor sets without horizontal scrolling', set.x <= 1, 'x=' + set.x);
    await page.screenshot({ path: __dirname + '/screenshots/' + label + '-set.png', fullPage: true });
    const vuoti = await page.evaluate(async () => { const keep = window.__SIM.db.events, goals = window.__SIM.db.craft_goals; window.__SIM.db.events = []; await go('ev'); await new Promise(r => setTimeout(r, 500));
      const e = document.querySelector('main .empty button'); const out = { ev: e && e.textContent }; e && e.click(); out.focus = document.activeElement && document.activeElement.closest('#evf') != null;
      window.__SIM.db.craft_orders = []; window.__SIM.db.craft_goals = []; OR = null; await go('ord'); await new Promise(r => setTimeout(r, 700)); out.ord = [...document.querySelectorAll('main .empty button')].map(b => b.textContent);
      window.__SIM.db.events = keep; if (goals) window.__SIM.db.craft_goals = goals; return out; });
    ok(label + ': empty states suggest the first step in Events, Orders and Goals', vuoti.ev === 'Crea il primo evento' && vuoti.focus && vuoti.ord.length === 2, JSON.stringify(vuoti));
    await page.screenshot({ path: __dirname + '/screenshots/' + label + '-vuoti.png', fullPage: true });
    await page.goto(SITE.replace(/index\.html$/,'') + 'index.html#/ev', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(700);
    // a refresh keeps the draft and never draws over another tab; the countdown is a button
    const evr = await page.evaluate(async () => {
      const i = document.querySelector('#evf input[type=text]'); i.value = 'Bozza';
      await evT();
      const kept = document.querySelector('#evf input[type=text]').value;
      const before = document.querySelector('main').textContent, was = tab;
      tab = 'org'; await evT(); tab = was;
      const b = document.querySelector('#evcd');
      const g = b && b.querySelector('button.evgo');
      return { kept, same: document.querySelector('main').textContent === before, role: g && g.tagName, ti: g && g.tabIndex, live: b && b.getAttribute('aria-live') };
    });
    ok(label + ': refreshing Events keeps the draft being typed', evr.kept === 'Bozza', JSON.stringify(evr));
    ok(label + ': Events does not redraw over another tab', evr.same);
    ok(label + ': countdown is keyboard reachable and not announced every second', evr.role === 'BUTTON' && evr.ti === 0 && !evr.live, JSON.stringify(evr));

    // 6) hangar search
    await page.locator(mobile ? '#tabbar button' : '#nav button', { hasText: /Magazzino/ }).first().click().catch(() => {});
    await page.waitForTimeout(500);
    const search = page.locator('input[type=search], input[placeholder*="Cerca"]').first();
    if (await search.count()) { await search.fill('Stil'); await page.waitForTimeout(300);
      const txt = await page.textContent('main'); ok(label + ': hangar search finds Stileron', /Stileron/.test(txt)); await search.fill(''); }

    // 6b) Craft Planner: predicted quality with mixed-quality lots
    await page.evaluate(async () => {
      const add = (lab, q, u) => window.__SIM.db.stock.push({ user_id: u, item_id: 'm:' + lab, name: lab.split('|')[0], cat: 'Materiali', qty: q, updated_at: '2026-12-01T00:00:00Z' });
      add('Tungsten|Q 964 · S', 1.8, 'u-test'); add('Tungsten|Q 662 · D', 2, 'u-two'); add('Ouratite|Q 912 · A', 1, 'u-two'); add('Lindinium|Q 954 · S', 0.4, 'u-test'); add('Beryl|Q 955 · S', 0.2, 'u-two');
      await load(['stock']); await go('craft');
    });
    await page.waitForTimeout(1200);
    await page.locator('#c-f').fill('Bolt'); await page.waitForTimeout(300);
    const qb = page.locator('main .qb').first();
    const qbTxt = (await qb.count()) ? await qb.textContent() : '';
    ok(label + ': Craft Planner shows predicted quality', /Q 9\d\d/.test(qbTxt), qbTxt.trim());
    // direct click: on desktop hovering already opens the table, which can cover the button and make a mouse click fail
    await qb.evaluate(b => b.click()).catch(() => {}); await page.waitForTimeout(300);
    const pop = await page.evaluate(() => { const p = document.querySelector('.qpop'); if (!p) return null; const r = p.getBoundingClientRect(); return { t: p.innerText, ok: r.left >= 0 && r.right <= innerWidth + 1 }; });
    ok(label + ': quality table with pieces, slots and stats fits the screen', !!pop && pop.ok && /× 1/.test(pop.t) && /Integrità \+19%/.test(pop.t) && /474 HP/.test(pop.t), pop ? pop.t.slice(0, 60).replace(/\s+/g, ' ') : 'nessuna tabella');
    // slot cells must not inherit the link card style (.sl): thin threshold marks, inline quality value
    const sc = await page.evaluate(() => { const td = document.querySelector('.qpop td.qsn'); if (!td) return null; const i = td.querySelector('.qmb i'), b = td.querySelector(':scope > b, span > b'), cs = getComputedStyle(i);
      return { cells: document.querySelectorAll('.qpop td.sl').length, w: cs.width, h: cs.height, mark: cs.backgroundColor, val: b ? getComputedStyle(b).display : '' }; });
    ok(label + ': quality bars in the slot cells show thin 500/700/900 marks', !!sc && sc.cells === 0 && sc.w === '2px' && sc.h === '6px' && sc.mark !== 'rgba(0, 0, 0, 0)' && sc.val === 'inline', JSON.stringify(sc));
    // 0.25.0: the seven products that used to have no predicted quality now match their blueprint
    const seven = await page.evaluate(async () => { await qLoad(); const names = ['Arbor MH1', 'Arbor MH2', 'Helix I', 'Helix II', 'Abrade Scraper', 'Cinch Scraper', 'Geist ASD Core'];
      return names.map(n => { const r = CAT.c.find(x => x[0] === n), sl = r && qSlots(r), qm = r && QM[qKey(n)], st = qm && qStats(qm, qm.s.map(() => ({ q: 1000, qx: 1000 }))); return [n, !!sl, !!qm && qm.s.length === r[6].length, st ? st.length : 0]; }); });
    ok(label + ': all 90 products have predicted quality (laser, scraper and Geist core included)', seven.every(x => x[1] && x[2] && x[3] > 0), JSON.stringify(seven));
    // 6b1) the quality window does not open on mouse hover
    if (!mobile) { await page.evaluate(() => qClose()); await page.locator('main .qb:not(.qsb)').first().hover(); await page.waitForTimeout(300);
      ok(label + ': quality window opens only on click, not on hover', !(await page.evaluate(() => !!document.querySelector('.qpop')))); }
    // 6b2) quality simulator: one slider for all parts, one per part, live stats
    await page.evaluate(() => { qClose(); const b = document.querySelector('main .qsb'); if (b) b.click(); }); await page.waitForTimeout(500);
    const qsim = await page.evaluate(async () => { const m = document.querySelector('.dmc.qsim'); if (!m) return null; const r = m.getBoundingClientRect(), rg = [...m.querySelectorAll('input[type=range]')], set = (i, v) => { rg[i].value = v; rg[i].dispatchEvent(new Event('input')); };
      const t0 = m.textContent; set(0, 1000); const t1 = m.querySelector('.qst').innerText, n1 = [...m.querySelectorAll('.qsr input[type=number]')].map(x => x.value).join(',');
      set(1, 0); const t2 = m.querySelector('.qst').innerText, g2 = rg[0].value; const best = [...m.querySelectorAll('button')].find(x => /Lotti migliori/.test(x.textContent)); if (best) best.click();
      const t3 = m.querySelector('.qst').innerText; document.querySelector('#dm .dmh button').click(); await new Promise(r => setTimeout(r, 100));
      return { fit: r.left >= 0 && r.right <= innerWidth + 1, n: rg.length, parts: /Case/.test(t0) && /Injector Nozzles/.test(t0) && /Containment Matrix/.test(t0), t1: /\+20,00%/.test(t1) && /-20,00%/.test(t1), n1, t2: /-20,00%/.test(t2) && /Integrità/.test(t2), g2, t3: /474 HP/.test(t3) && /\+18,56%/.test(t3), closed: !document.querySelector('.qsim') }; });
    ok(label + ': quality simulator, global and per-part sliders update the stats', !!qsim && qsim.fit && qsim.n === 4 && qsim.parts && qsim.t1 && qsim.n1 === '1000,1000,1000,1000' && qsim.t2 && qsim.g2 === '667' && qsim.t3 && qsim.closed, JSON.stringify(qsim));
    await page.keyboard.press('Escape');
    await page.locator('#c-f').fill('Fierell'); await page.waitForTimeout(300);
    await page.locator('main .qb').first().evaluate(b => b.click()).catch(() => {}); await page.waitForTimeout(300);
    const pip = await page.evaluate(() => { const p = document.querySelector('.qpop'); return p ? p.innerText : ''; });
    ok(label + ': power plant shows extra pips (16 → 18)', /\+2 pip/.test(pip) && /18 pip/.test(pip), pip.slice(0, 80).replace(/\s+/g, ' '));
    const meter = await page.evaluate(() => { const p = document.querySelector('.qpop'); return p ? [p.querySelectorAll('.qm').length, p.querySelectorAll('.qmb i').length, (p.querySelector('.qm small') || {}).textContent] : null; });
    ok(label + ': quality bars with 500/700/900 thresholds per piece and slot', !!meter && meter[0] >= 4 && meter[1] === meter[0] * 3 && /mancano \d+ a Q \d00|fascia più alta/.test(meter[2]), JSON.stringify(meter));
    await page.keyboard.press('Escape');
    // 6d) group orders: publish, suggested lots across members, loan request in chat
    await page.evaluate(() => go('ord')); await page.waitForTimeout(800);
    const bi = await page.evaluate(() => CAT.c.findIndex(r => r[0] === 'Bolt'));
    // the new-order draft survives a redraw and a tab change
    await page.selectOption('#o-p', String(bi)); await page.fill('#o-n', '3'); await page.fill('#o-note', 'bozza di prova');
    const draft = await page.evaluate(async () => { const w = () => new Promise(r => setTimeout(r, 500)), read = () => [document.querySelector('#o-p').value, document.querySelector('#o-n').value, document.querySelector('#o-note').value, document.querySelector('#o-dc').checked];
      document.querySelector('#o-dc').click(); ordRe(); await w(); const redraw = read(); await go('home'); await go('ord'); await w(); return { redraw, back: read() }; });
    ok(label + ': new-order draft kept across redraws and tab changes', [draft.redraw, draft.back].every(d => d[0] === String(bi) && d[1] === '3' && d[2] === 'bozza di prova' && d[3] === false), JSON.stringify(draft));
    await page.locator('#o-dc').evaluate(b => b.click()); await page.fill('#o-note', ''); await page.fill('#o-n', '1');
    await page.locator('main form button[type=submit]').click(); await page.waitForTimeout(600);
    const ord = await page.evaluate(() => { const c = document.querySelector('main .ord'); return c ? c.innerText : ''; });
    const cleared = await page.evaluate(() => [document.querySelector('#o-p').value, document.querySelector('#o-n').value, document.querySelector('#o-note').value]);
    ok(label + ': new-order draft cleared after publishing', cleared.join('|') === '|1|', JSON.stringify(cleared));
    const insO = await page.evaluate(() => window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'craft_orders').length);
    ok(label + ': group order published with suggested lots and quality', insO >= 1 && /Bolt/.test(ord) && /Altro · Q 912/.test(ord) && /Tu · Q 964/.test(ord) && /Q 9\d\d/.test(ord), ord.slice(0, 80).replace(/\s+/g, ' '));
    const chB = await page.evaluate(() => window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'chat').length);
    await page.locator('main .ord button', { hasText: 'Chiedi in chat' }).first().click().catch(() => {}); await page.waitForTimeout(500);
    const ask = await page.evaluate(() => { const c = window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'chat'); return c.length ? c[c.length - 1].values.body : ''; });
    const chA = await page.evaluate(() => window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'chat').length);
    ok(label + ': loan request sent in chat to the right member', chA === chB + 1 && /^@Altro/.test(ask) && /Ouratite Q 912/.test(ask), ask.slice(0, 90));
    if (label === 'mobile390' || label === 'desktop') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-ordini.png`, fullPage: true });
    // 6d2) Discord announcement, who can craft, blueprint coverage, global search
    const dsc = await page.evaluate(() => window.__SIM.log.filter(x => x.op === 'invoke' && x.table === 'order-discord' && x.values && x.values.event === 'new').length);
    ok(label + ': order announced on Discord via order-discord', dsc >= 1, 'chiamate: ' + dsc);
    const canC = await page.evaluate(() => { const c = document.querySelector('main .ord .bpo'); return c ? c.innerText : ''; });
    ok(label + ': order shows who owns the blueprint', /Può craftarlo|Nessun membro ha ancora/.test(canC), canC.slice(0, 60));
    await page.evaluate(() => go('bp')); await page.waitForTimeout(700);
    const cov = await page.evaluate(() => { const c = document.querySelector('main .bpc'); return c ? { t: c.innerText.slice(0, 120).replace(/\s+/g, ' '), bars: c.querySelectorAll('.cvb').length, w: document.documentElement.scrollWidth <= window.innerWidth + 1 } : null; });
    ok(label + ': squad blueprint coverage with bars and no overflow', !!cov && /Copertura della squadriglia: \d+ blueprint su \d+/.test(cov.t) && cov.bars >= 3 && cov.w, cov ? cov.t : 'assente');
    if (label === 'mobile390' || label === 'desktop') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-copertura.png` });
    await page.keyboard.press('Control+k'); await page.waitForTimeout(300);
    await page.fill('#gsi', 'Bolt'); await page.waitForTimeout(300);
    const gs = await page.evaluate(() => { const o = document.querySelector('.gso'); const r = [...document.querySelectorAll('.gso .gsr')].find(b => /^Bolt/.test(b.innerText)); return o ? { t: o.innerText.slice(0, 80).replace(/\s+/g, ' '), has: !!r, db: /in Oggetti/.test(o.innerText) } : null; });
    ok(label + ': global search (Ctrl+K) finds recipes and offers the Database', !!gs && gs.has && gs.db && /ricette del craft planner/i.test(gs.t), gs ? gs.t : 'assente');
    if (label === 'mobile390' || label === 'desktop') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-ricerca.png` });
    await page.locator('.gso .gsr', { hasText: /^Bolt/ }).first().click().catch(() => {}); await page.waitForTimeout(700);
    const gsGo = await page.evaluate(() => ({ tab: typeof tab !== 'undefined' ? tab : '', f: (document.querySelector('#c-f') || {}).value, closed: !document.querySelector('#gsi') }));
    ok(label + ': search result opens the Craft Planner filtered', gsGo.tab === 'craft' && gsGo.f === 'Bolt' && gsGo.closed, JSON.stringify(gsGo));
    // 6e) pip tier alert: a better lot moves the Fierell Cascade up a tier
    const pipN = await page.evaluate(async () => { localStorage.setItem('bhpip_' + me.id, JSON.stringify({})); localStorage.removeItem('bhpipn_' + me.id);
      await pipCheck(); const base = JSON.parse(localStorage.getItem('bhpip_' + me.id)); const k = Object.keys(base).find(x => /Fierell/.test(x)); if (!k) return 'nessun power plant craftabile';
      base[k] -= 1; localStorage.setItem('bhpip_' + me.id, JSON.stringify(base)); await go('home'); await new Promise(r => setTimeout(r, 900));
      const c = document.querySelector('.pipn'); return c ? c.innerText : 'nessun avviso'; });
    ok(label + ': alert when a new lot raises the pip tier', /Fierell/.test(pipN) && /\(\+1\)/.test(pipN), pipN.slice(0, 80).replace(/\s+/g, ' '));
    if (label === 'mobile390' || label === 'desktop') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-pip.png` });
    await page.evaluate(async () => { window.__SIM.db.stock = window.__SIM.db.stock.filter(r => !String(r.item_id).startsWith('m:')); await load(['stock']); });
    // 6c) JS-300 power pip tiers (game data): Voltage Regulator +1 from Q700, +2 from Q900; Stator Cores +1 from Q900
    const pipCase = await page.evaluate(async () => { await qLoad(); const m = QM.js300, f = (a, b, c) => { const x = qStats(m, [{ q: a }, { q: b }, { q: c }]).find(e => e.k === 'itemresource_powergeneration'); return x.v; };
      return [f(874, 677, 636), f(874, 700, 636), f(874, 900, 899), f(874, 900, 900), f(200, 200, 200)].join(','); });
    ok(label + ': JS-300 pips by quality tier (17,18,19,20,14)', pipCase === '17,18,19,20,14', pipCase);

    // 6f) game database: switching section while a list loads must not mix filters and results
    await page.route(/data\/ships-index\.json/, async r => { await new Promise(s => setTimeout(s, 900)); await r.continue(); });
    await page.evaluate(async () => { delete DBD['ships-index.json']; S.k = 'it'; await go('db'); }); await page.waitForTimeout(700);
    await page.evaluate(() => { const b = t => [...document.querySelectorAll('main .chips button')].find(x => x.textContent === t); b('Navi e veicoli').click(); b('Componenti nave').click(); });
    await page.waitForTimeout(1800);
    const race = await page.evaluate(() => ({ inputs: document.querySelectorAll('main input[type=search]').length, count: (document.querySelector('main .dbg').previousElementSibling || {}).textContent }));
    ok(label + ': database, switching section while loading leaves no duplicate filters', race.inputs === 1 && /componenti$/.test(race.count), JSON.stringify(race));
    await page.unroute(/data\/ships-index\.json/);
    // 6g) database: global search also resets vehicle type and available-only filters
    const reset = await page.evaluate(async () => { S.sh.k = 'ground'; S.bp.d = '1'; openDb('sh', 'Aurora'); await new Promise(r => setTimeout(r, 700));
      const n = document.querySelectorAll('main .dbc').length; openDb('bp', ''); await new Promise(r => setTimeout(r, 700)); return { navi: n, k: S.sh.k, d: S.bp.d }; });
    ok(label + ': database, global search does not inherit hidden filters', reset.navi > 0 && reset.k === '' && reset.d === '', JSON.stringify(reset));

    // 6h) quantum fuel use at full precision (game data)
    const fuel = await page.evaluate(async () => { await qLoad(); return [QM.colossus.b.quantum_fuelrequirement, QM.bolt.b.quantum_fuelrequirement, qFmt('quantum_fuelrequirement', QM.colossus.b.quantum_fuelrequirement)].join(' '); });
    ok(label + ': exact quantum fuel use (Colossus 0.005488, Bolt 0.01962)', fuel === '0.005488 0.01962 5,49', fuel);

    // 6i) 5.0 LIVE data: no leftover note about the test build, FR-86 base shield from game data
    const live = await page.evaluate(async () => { await qLoad(); return [typeof qLive, QM.fr86.live === undefined, QM.fr86.b.shield_maxhealth, document.documentElement.innerHTML.includes('viene dalla versione di prova')]; });
    ok(label + ': 5.0 LIVE data, no test-build note (FR-86 126,720 HP)', live[0] === 'undefined' && live[1] && live[2] === 126720 && !live[3], JSON.stringify(live));
    const bpl = await page.evaluate(() => ['Model-K2 Rifle', 'BoreMax', 'Verdict LMG'].every(n => CAT.b.some(r => r[1] === n)));
    ok(label + ': 5.0 blueprints can be marked as owned', bpl);

    // 6g) Craft Planner card header on mobile
    await page.evaluate(async () => { const add = (lab, q, u) => window.__SIM.db.stock.push({ user_id: u, item_id: 'm:' + lab, name: lab.split('|')[0], cat: 'Materiali', qty: q, updated_at: '2026-12-01T00:00:00Z' });
      add('Tungsten|Q 964 · S', 1.8, 'u-test'); add('Tungsten|Q 662 · D', 2, 'u-two'); add('Ouratite|Q 912 · A', 1, 'u-two'); await load(['stock']); await go('craft'); });
    await page.waitForTimeout(900); await page.locator('#c-f').fill('Bolt'); await page.waitForTimeout(300);
    const head = await page.evaluate(() => { const tr = document.querySelectorAll('main table.cpl tr')[1]; if (!tr) return null; const t = i => tr.children[i].getBoundingClientRect().top; return { name: t(0), cr: t(6), q: t(7), cls: t(3), meta: /S2 · B · Militare/.test((tr.querySelector('.cmeta') || {}).offsetParent ? tr.querySelector('.cmeta').textContent : ''), w: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    ok(label + (mobile ? ': Craft Planner, craftable count and quality next to the name' : ': Craft Planner, table unchanged on desktop'), !!head && head.w && (mobile ? Math.abs(head.cr - head.name) < 24 && head.cls === 0 && head.meta : Math.abs(head.cr - head.name) < 4), JSON.stringify(head));
    if (label !== 'mobile360') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-craft.png` });
    // 6h) reserved lots: excluded from predicted quality and other orders, then released
    await page.evaluate(async () => { window.__SIM.db.craft_orders = []; window.__SIM.db.craft_reservations = []; RSV = []; OR = null; await go('ord'); });
    await page.waitForTimeout(800);
    const bolt = await page.evaluate(() => CAT.c.findIndex(r => r[0] === 'Bolt'));
    for (let i = 0; i < 2; i++) { await page.selectOption('#o-p', String(bolt)); await page.fill('#o-n', '1'); await page.locator('main form button[type=submit]').click(); await page.waitForTimeout(600); }
    const qBefore = await page.evaluate(() => (qPools().Tungsten || []).filter(x => x.q === 964).reduce((a, x) => a + x.left, 0));
    await page.locator('main .ord .rsvb').first().evaluate(b => b.click()); await page.waitForTimeout(700);
    const rs = await page.evaluate(() => ({ rows: (window.__SIM.db.craft_reservations || []).map(r => [r.user_id, r.item_id, r.qty]), first: document.querySelectorAll('main .ord')[0].innerText, second: document.querySelectorAll('main .ord')[1].innerText,
      q: (qPools().Tungsten || []).filter(x => x.q === 964).reduce((a, x) => a + x.left, 0), full: ST.filter(r => r.item_id === 'm:Tungsten|Q 964 · S').reduce((a, r) => a + +r.qty, 0) }));
    ok(label + ': own lots reserved, shown on the order with expiry', rs.rows.length >= 1 && rs.rows.every(r => r[0] === 'u-test') && /prenotato/.test(rs.first) && /Lotti prenotati per questo ordine/.test(rs.first) && /fino al/.test(rs.first), JSON.stringify(rs.rows));
    const used = rs.rows.filter(r => r[1] === 'm:Tungsten|Q 964 · S').reduce((a, r) => a + r[2], 0);
    ok(label + ': reserved lot excluded from other orders and predicted quality, hangar intact', used > 0 && Math.abs(qBefore - rs.q - used) < 1e-6 && rs.full === 1.8, [qBefore, rs.q, used, rs.full].join(' / '));
    if (label !== 'mobile360') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-prenotati.png`, fullPage: true });
    await page.locator('main .ord button', { hasText: 'Annulla prenotazione' }).first().evaluate(b => b.click()); await page.waitForTimeout(700);
    const freed = await page.evaluate(() => [(window.__SIM.db.craft_reservations || []).length, (qPools().Tungsten || []).filter(x => x.q === 964).reduce((a, x) => a + x.left, 0)]);
    ok(label + ': cancelling the reservation frees the lot', freed[0] === 0 && Math.abs(freed[1] - qBefore) < 1e-6, freed.join(' / '));
    const expd = await page.evaluate(async () => { window.__SIM.db.craft_reservations = [{ id: 1, order_id: window.__SIM.db.craft_orders[0].id, user_id: 'u-test', item_id: 'm:Tungsten|Q 964 · S', qty: 1, expires_at: '2020-01-01T00:00:00Z' }]; await resLoad(); const n = RSV.length; window.__SIM.db.craft_reservations = []; RSV = []; return n; });
    ok(label + ': expired reservations are ignored', expd === 0, String(expd));
    // 6i) mining expedition from missing materials
    await page.selectOption('#o-p', String(bolt)); await page.fill('#o-n', '50'); await page.locator('main form button[type=submit]').click(); await page.waitForTimeout(700);
    await page.locator('main .ord button', { hasText: 'Organizza spedizione di mining' }).first().evaluate(b => b.click()); await page.waitForTimeout(900);
    const trip = await page.evaluate(() => ({ t: (document.querySelector('#tr-t') || {}).value, l: (document.querySelector('#tr-l') || {}).value, n: (document.querySelector('#tr-n') || {}).value }));
    ok(label + ': expedition prefilled with materials, quantities, quality and locations', /Mining per «Bolt × 50»/.test(trip.t || '') && /mancano [\d.,]+ SCU/.test(trip.n || '') && /Dove: /.test(trip.n || '') && (trip.l || '').length > 3, (trip.l || '') + ' | ' + (trip.n || '').slice(0, 160).replace(/\n/g, ' '));
    if (label !== 'mobile360') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-spedizione.png` });
    await page.fill('#tr-d', D4.iso('21:00')); await page.locator('#tr-n').evaluate(n => n.form.requestSubmit()); await page.waitForTimeout(900);
    const evi = await page.evaluate(() => { const e = window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'events').pop(); return { k: e && e.values.kind, t: e && e.values.title, tab }; });
    ok(label + ': expedition creates a Mining event and opens Events', evi.k === 'mining' && /Mining per/.test(evi.t) && evi.tab === 'ev', JSON.stringify(evi));
    // 6j) database on mobile: search on top, Filters button and removable pills
    await page.evaluate(async () => { S.k = 'it'; await go('db'); }); await page.waitForTimeout(1500);
    const dbm = await page.evaluate(() => { const bar = document.querySelector('main .dbbar'); if (!bar) return null; const s = bar.querySelector('input[type=search]'), sel = bar.querySelector('.row>select'), bt = bar.querySelector('.fbt'), ch = bar.querySelector(':scope>.chips');
      return { search: s.getBoundingClientRect().top, chips: ch ? ch.getBoundingClientRect().top : null, chH: ch ? ch.getBoundingClientRect().height : 0, sel: sel ? getComputedStyle(sel).display : '', bt: bt ? getComputedStyle(bt).display : '', w: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    ok(label + (mobile ? ': database, search on top, one-row categories, dropdowns behind Filters' : ': database unchanged on desktop'), !!dbm && dbm.w && (mobile ? dbm.sel === 'none' && dbm.bt !== 'none' && (dbm.chips == null || (dbm.search < dbm.chips && dbm.chH < 56)) : dbm.sel !== 'none' && dbm.bt === 'none'), JSON.stringify(dbm));
    if (mobile) {
      await page.locator('main .fbt').click(); await page.waitForTimeout(200);
      const picked = await page.evaluate(() => { const s = document.querySelector('main .dbbar .row>select'); s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); return s.options[1].textContent; });
      await page.waitForTimeout(400);
      const pill = await page.evaluate(() => [[...document.querySelectorAll('main .fpl .chip')].map(x => x.textContent).join('|'), document.querySelector('main .fbt').textContent]);
      ok(label + ': selected filter becomes a removable pill', pill[0] === picked + ' ×' && pill[1] === 'Filtri (1)', pill.join(' / '));
      if (label === 'mobile390') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-database.png` });
      await page.locator('main .fpl .chip').click(); await page.waitForTimeout(400);
      const gone = await page.evaluate(() => [document.querySelectorAll('main .fpl .chip').length, document.querySelector('main .dbbar .row>select').selectedIndex]);
      ok(label + ': tapping the pill clears the filter', gone[0] === 0 && gone[1] === 0, gone.join(' / '));
    }
    await page.evaluate(async () => { window.__SIM.db.stock = window.__SIM.db.stock.filter(r => !String(r.item_id).startsWith('m:')); window.__SIM.db.craft_orders = []; OR = null; await load(['stock']); });

    // 6k) exact craftable count despite floating point rounding
    const exact = await page.evaluate(async () => { window.__SIM.db.stock = window.__SIM.db.stock.filter(r => !String(r.item_id).startsWith('m:'));
      [['Stileron', 1.05], ['Beryl', 0.42], ['Savrilium', 0.72]].forEach(([m, q]) => window.__SIM.db.stock.push({ user_id: 'u-test', item_id: 'm:' + m + '|Q 1000 · Perfect', name: m, cat: 'Materiali', qty: q, updated_at: '2026-12-01T00:00:00Z' }));
      await load(['stock']); await go('craft'); const f = document.querySelector('#c-f'); f.value = 'JS-300'; f.dispatchEvent(new Event('input'));
      const tr = document.querySelectorAll('main table.cpl tr')[1]; return [tr && tr.children[0].textContent, tr && tr.children[6].textContent, craftN({ a: 0.1 }, { a: 0.3 }), craftN({ a: 0.14 }, { a: 0.419 })]; });
    ok(label + ': with stock for exactly 3 pieces the Craft Planner shows 3', /JS-300/.test(exact[0]) && exact[1] === '3' && exact[2] === 3 && exact[3] === 2, exact.join(' / '));
    // 6l) late responses do not pull the user back to orders; double tap on Mark as done
    await page.evaluate(async () => { window.__SIM.db.craft_orders = [{ id: 'o-race', user_id: 'u-test', product: 'JS-300', spec: 'S1 · A', qty: 1, note: '', status: 'open', created_at: '2026-12-09T00:00:00Z' }]; OR = null; await go('ord'); });
    await page.waitForTimeout(700);
    const ordRace = await page.evaluate(async () => { const n = () => window.__SIM.log.filter(x => x.op === 'update' && x.table === 'craft_orders').length, a = n(), b = [...document.querySelectorAll('main .ord button')].find(x => x.textContent === 'Segna come fatto');
      if (!b) return null; b.click(); b.click(); const moved = go('craft'); await moved; await new Promise(r => setTimeout(r, 700)); return [n() - a, tab, !!document.querySelector('main #c-f'), !!document.querySelector('main .ord')]; });
    ok(label + ': double tap saves once and the chosen tab stays open', !!ordRace && ordRace[0] === 1 && ordRace[1] === 'craft' && ordRace[2] && !ordRace[3], JSON.stringify(ordRace));
    await page.evaluate(async () => { window.__SIM.db.stock = window.__SIM.db.stock.filter(r => !String(r.item_id).startsWith('m:')); window.__SIM.db.craft_orders = []; OR = null; await load(['stock']); });

    // 6b3) every predicted quality and Simula pill in the Craft Planner has the same width
    await page.locator('#c-f').fill(''); await page.waitForTimeout(400);
    const pills = await page.evaluate(() => { const w = [...document.querySelectorAll('main table.cpl td .qb')].filter(b => b.offsetParent).map(b => Math.round(b.getBoundingClientRect().width)), bare = [...document.querySelectorAll('main table.cpl td .qb')].filter(b => !b.closest('.qbw')).length; return { n: w.length, widths: [...new Set(w)], bare, rows: document.querySelectorAll('main table.cpl tr').length - 1 }; });
    ok(label + ': all quality and Simula pills share one width, in every row', pills.n > 20 && pills.widths.length === 1 && pills.bare === 0, JSON.stringify(pills));
    // 6m) bottom bar, sticky headers, craft goals and in-game comparison
    await page.evaluate(async () => { const add = (lab, q, u) => window.__SIM.db.stock.push({ user_id: u, item_id: 'm:' + lab, name: lab.split('|')[0], cat: 'Materiali', qty: q, updated_at: '2026-12-01T00:00:00Z' });
      add('Tungsten|Q 964 · S', 1.8, 'u-test'); add('Tungsten|Q 662 · D', 2, 'u-two'); add('Ouratite|Q 912 · A', 1, 'u-two'); window.__SIM.db.craft_goals = []; window.__SIM.db.craft_observations = []; await load(['stock']); await go('craft'); });
    await page.waitForTimeout(900);
    const tb = await page.evaluate(() => { const b = document.querySelector('#tabbar button.on'), t = document.querySelector('#tabbar'); return b && getComputedStyle(t).display !== 'none' ? { w: b.getBoundingClientRect().width, bg: getComputedStyle(t).backgroundColor, vw: innerWidth } : null; });
    if (tb) ok(label + ': bottom bar active item at least 56 px wide with solid background', tb.w >= 55.5 && !/\/|rgba/.test(tb.bg), JSON.stringify(tb));
    const brandT = await page.evaluate(() => { const b = document.querySelector('.brand'), tt = b.querySelector('.tt'), c = getComputedStyle(b), bad = document.createElement('span'); bad.className = 'bad'; document.body.append(bad); const col = getComputedStyle(bad).color; bad.remove(); const ac = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim();
      return b.offsetParent ? { visible: getComputedStyle(tt).display !== 'none', one: b.getBoundingClientRect().height < parseFloat(c.fontSize) * 1.7, fit: b.scrollWidth <= b.clientWidth + 1, col, ac } : null; });
    const badAc = await page.evaluate(() => { const r = getComputedStyle(document.documentElement); return [r.getPropertyValue('--bad').trim(), r.getPropertyValue('--ac').trim()]; });
    const darkMq = await page.evaluate(() => [...document.styleSheets].some(sh => { try { return [...sh.cssRules].some(r => r.media && /prefers-color-scheme:\s*dark/.test(r.media.mediaText)); } catch (e) { return false; } }));
    const csMeta = await page.evaluate(() => { const m = document.querySelector('meta[name="color-scheme"]'), a = m.content; document.querySelector('#th').click(); const b = m.content, cs = getComputedStyle(document.documentElement).colorScheme; document.querySelector('#th').click(); return [a, b, cs, m.content]; });
    ok(label + ': color-scheme meta set to only and following the theme', csMeta[0] === 'only dark' && csMeta[1] === 'only light' && /only/.test(csMeta[2]) && csMeta[3] === 'only dark', csMeta.join(' / '));
    ok(label + ': prefers-color-scheme:dark rule for forced dark mode browsers', darkMq);
    ok(label + ': palette: red for errors and out of stock, orange as accent', ['#ff6b7a', '#c42b3d'].includes(badAc[0]) && ['#ff8a2b', '#d9600a'].includes(badAc[1]), badAc.join(' / '));
    if (brandT) ok(label + ': full site title on one line; missing labels in red', brandT.visible && brandT.one && brandT.fit && /255, 107, 122|196, 43, 61/.test(brandT.col), JSON.stringify(brandT));
    if (!mobile) {
      await page.evaluate(() => window.scrollTo(0, 700)); await page.waitForTimeout(250);
      const stky = await page.evaluate(() => { const th = document.querySelector('main table.cpl th'); return { top: th.getBoundingClientRect().top, hh: document.querySelector('header').offsetHeight, vw: innerWidth, sy: scrollY }; });
      ok(label + ': Craft Planner headers stay fixed while scrolling', stky.vw < 1100 || (stky.sy > 300 && stky.top >= 0 && stky.top <= stky.hh + 4), JSON.stringify(stky));
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    await page.locator('#c-f').fill('Bolt'); await page.waitForTimeout(300);
    await page.locator('main table.cpl .gst').first().evaluate(b => b.click()); await page.waitForTimeout(500);
    const star = await page.evaluate(() => ({ n: (window.__SIM.db.craft_goals || []).length, on: !!document.querySelector('main table.cpl .gst.on'), p: (window.__SIM.db.craft_goals || [])[0] && window.__SIM.db.craft_goals[0].product }));
    ok(label + ': the star adds the product to the goals', star.n === 1 && star.on && star.p === 'Bolt', JSON.stringify(star));
    await page.evaluate(async () => { await go('ord'); }); await page.waitForTimeout(900);
    const gl = await page.evaluate(() => { const c = document.querySelector('main .gl'); return c ? c.innerText : ''; });
    ok(label + ': Group orders show the goal, who can craft it and ores to find', /Obiettivi di craft/.test(gl) && /Bolt/.test(gl) && /Minerali da cercare/.test(gl) && /craftabili ora: [1-9]/.test(gl) && /tutti gli obiettivi/.test(gl), gl.slice(0, 90).replace(/\s+/g, ' '));
    await page.evaluate(async () => { await go('craft'); }); await page.waitForTimeout(800); await page.locator('#c-f').fill('Bolt'); await page.waitForTimeout(300);
    await page.locator('main .qb').first().evaluate(b => b.click()); await page.waitForTimeout(500);
    await page.locator('.qpop .qob button').first().evaluate(b => b.click()); await page.waitForTimeout(700);
    await page.fill('#ob-q', '950'); await page.fill('#ob-t', 'Integrità 470'); await page.locator('#ob-q').evaluate(n => n.form.requestSubmit()); await page.waitForTimeout(900);
    const obs = await page.evaluate(() => { const l = window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'craft_observations').pop(), m = document.querySelector('.dmb'); return { v: l && l.values, t: m ? m.innerText : '' }; });
    ok(label + ': in-game result is saved next to the estimate and shown', !!obs.v && obs.v.obs_q === 950 && obs.v.product === 'Bolt' && obs.v.est_q > 800 && /gioco Q 950/.test(obs.t) && /Integrità 470/.test(obs.t), JSON.stringify(obs.v) + ' | ' + obs.t.slice(0, 40).replace(/\s+/g, ' '));
    // custom mix: each part gets its own quality and the saved estimate follows it
    await page.locator('.obq input[type=number]').first().fill('300'); await page.locator('.obq input[type=number]').first().evaluate(n => n.dispatchEvent(new Event('change', { bubbles: true })));
    await page.fill('#ob-q', '400'); await page.locator('#ob-q').evaluate(n => n.form.requestSubmit()); await page.waitForTimeout(900);
    const mix = await page.evaluate(() => (window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'craft_observations').pop() || {}).values);
    ok(label + ': in-game result accepts a custom quality per part', !!mix && /Q 300/.test(mix.lots) && mix.obs_q === 400 && mix.est_q > 0 && mix.est_q < 950, JSON.stringify(mix));
    await page.evaluate(() => closeModal());
    await page.evaluate(async () => { window.__SIM.db.craft_goals = []; window.__SIM.db.craft_observations = []; window.__SIM.db.stock = window.__SIM.db.stock.filter(r => !String(r.item_id).startsWith('m:')); await load(['stock']); });

    // 7) chat: open, send, message visible
    const before = await page.evaluate(() => window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'chat').length);
    await page.locator(mobile ? '#tabbar .tbchat' : '#chatfab').click();
    await page.waitForTimeout(400);
    const open = await page.evaluate(() => { const p = document.querySelector('#chatp'); return !!p && !p.hidden && p.getBoundingClientRect().height > 100; });
    ok(label + ': chat opens', open);
    await page.fill('#chati', 'Messaggio di prova ' + label);
    await page.locator('#chatp form button[type=submit]').click();
    await page.waitForTimeout(900);
    const after = await page.evaluate(() => window.__SIM.log.filter(x => x.op === 'insert' && x.table === 'chat').length);
    ok(label + ': chat message sent', after > before);
    const shown = await page.textContent('#chatl');
    ok(label + ': message appears in chat', shown.includes('Messaggio di prova ' + label));
    await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-chat.png` });
    // 7b) chat: no duplicates when realtime arrives first, draft kept, badge preserved
    const chatFix = await page.evaluate(async () => {
      const m = CH.msgs[CH.msgs.length - 1], n = CH.msgs.length; CH.rt = true; chatAdd(m); const dup = CH.msgs.length - n;
      const i = document.querySelector('#chati'); i.value = 'primo'; const p = chatSend(); i.value = 'secondo, scritto durante l’invio'; await p; const kept = i.value; i.value = '';
      const seen = CH.seen, all = CH.msgs; CH.msgs = []; chatBadge(); const same = CH.seen === seen && seen > 0; CH.msgs = all;
      const a = chatLoad(); chatSet(CH.msgs.slice(0, -1)); const len = CH.msgs.length; await a; const stale = CH.msgs.length === len; CH.rt = false; await chatLoad();
      return { dup, kept, same, stale };
    });
    ok(label + ': chat without duplicates, draft kept', chatFix.dup === 0 && /^secondo/.test(chatFix.kept), JSON.stringify(chatFix));
    ok(label + ': chat, empty list keeps read state and stale fetches are ignored', chatFix.same && chatFix.stale, JSON.stringify(chatFix));
    // 7c) mining data: every mineable recipe material has locations
    const noOre = await page.evaluate(async () => { const O = (await dget('mining.json')).ores; return [...new Set(CAT.c.flatMap(r => r[6].map(x => x[0])))].filter(n => { const k = oreKey(O, n); return !k || !(O[k].belts || []).length; }); });
    // Sadaryx and Carinite have no deposits in the source data: the only allowed exceptions
    ok(label + ': recipe materials have mining locations (including Aluminum, Stileron, Pressurized Ice)', noOre.every(n => n === 'Sadaryx' || n === 'Carinite'), noOre.join(', '));
    await page.locator('#chatp .x').first().click().catch(() => {});
    // 7d) Where to find: signatures with the possible cluster multipliers only (game data)
    const sigT = await page.evaluate(async () => { const O = (await dget('mining.json')).ores, all = Object.values(O).flatMap(o => o.belts), out = { noSig: all.filter(b => !b.sig).length };
      document.querySelectorAll('.dm').forEach(() => closeModal()); await oreInfo('taranite'); await new Promise(r => setTimeout(r, 300));
      const rows = [...document.querySelectorAll('.dm .sgr')].map(r => r.innerText.replace(/\s+/g, ' ')); out.tar = rows.find(r => /Roccia di Taranite/.test(r)) || ''; out.sti = rows.find(r => /Roccia di Stileron/.test(r)) || '';
      out.col = [...document.querySelectorAll('.dm th')].some(t => t.textContent === 'Signature'); closeModal(); await oreInfo('aphorite'); await new Promise(r => setTimeout(r, 300));
      out.aph = (document.querySelector('.dm .sgx') || {}).innerText || ''; closeModal(); out.w = document.documentElement.scrollWidth <= innerWidth + 1; return out; });
    ok(label + ': Where to find signatures: Taranite up to ×4, Stileron up to ×2, table column', sigT.noSig === 0 && /×4 14\.220/.test(sigT.tar) && !/×5/.test(sigT.tar) && /×2 6\.370/.test(sigT.sti) && !/×3/.test(sigT.sti) && sigT.col && sigT.w, JSON.stringify(sigT).slice(0, 400));
    if (!mobile) { const orl = await page.evaluate(async () => { await oreInfo('beryl'); await new Promise(r => setTimeout(r, 300)); const d = document.querySelector('.dmc'), c = [...d.querySelectorAll('table.orl td, table.orl th')].filter(x => x.getClientRects().length);
        const o = { n: c.length, wrap: c.filter(x => x.offsetHeight > 36).length, over: d.scrollWidth > d.clientWidth + 1 }; closeModal(); return o; });
      ok(label + ': Where to find on desktop, table rows without wraps', orl.n > 0 && !orl.wrap && !orl.over, JSON.stringify(orl)); }
    ok(label + ': hand-mining deposit signature (3,000) with its note', /×1\s+3\.000/.test(sigT.aph) && /uguale per tutti i minerali/.test(sigT.aph), sigT.aph.replace(/\s+/g, ' ').slice(0, 200));

    // 8) AI assistant: question and answer
    await page.locator('#as').click().catch(() => {});
    await page.waitForTimeout(500);
    const aiInput = page.locator('.asm').locator('..').locator('input').first();
    const aiOpen = (await page.locator('.asm').count()) > 0 || (await page.locator('[role=dialog]').count()) > 0;
    ok(label + ': AI assistant opens', aiOpen);
    if (aiOpen) {
      const inp = page.locator('input[maxlength="1500"]').first();
      if (await inp.count()) { await inp.fill('Dove mino il Taranite?'); await inp.press('Enter'); await page.waitForTimeout(1200);
        const reply = await page.textContent('body'); ok(label + ': AI answers', /Risposta di prova dal mock/.test(reply)); }
      else ok(label + ': AI question field present', false);
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    }
    // 8b) a question typed while the AI answers stays in the field; one briefing at a time
    const aiFix = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), keep = sb.functions.invoke; let free, calls = 0;
      const gate = new Promise(r => free = r); sb.functions.invoke = async () => { calls++; await gate; return { data: { text: 'Fatto.', quota: { used: 1, limit: 40 } }, error: null }; };
      const inp = () => document.querySelector('.dm input[maxlength="1500"]'), send = t => { inp().value = t; inp().closest('form').requestSubmit(); };
      openAs(); await w(150); send('prima domanda'); await w(80); send('scritta durante'); const kept = inp().value; closeModal();
      openAs('dalla home'); await w(150); const fromHome = inp().value; free(); await w(150); closeModal();
      const one = calls; let free2; const gate2 = new Promise(r => free2 = r); sb.functions.invoke = async () => { calls++; await gate2; return { data: { text: 'Briefing lento.', quota: { used: 2, limit: 40 } }, error: null }; };
      localStorage.removeItem('bhbrief_' + me.id); const a = briefingCard(); [...a.querySelectorAll('button')].find(b => /Genera/.test(b.textContent)).click(); await w(150);
      const b = briefingCard(); await w(150); free2(); await w(300);
      const out = { kept, fromHome, one, brief: calls - one, shown: /Briefing lento/.test(a.textContent) && /Briefing lento/.test(b.textContent) };
      sb.functions.invoke = keep; localStorage.removeItem('bhbrief_' + me.id); return out; });
    ok(label + ': AI, questions typed during an answer are kept', aiFix.kept === 'scritta durante' && aiFix.fromHome === 'dalla home' && aiFix.one === 1, JSON.stringify(aiFix));
    ok(label + ': AI, a single briefing request even when the tab redraws', aiFix.brief === 1 && aiFix.shown, JSON.stringify(aiFix));
    // 8c) hangar delete, loans, loot split, mobile
    const delRes = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, K = CAT.s.find(x => x.id === 'm').i.filter(i => i[4] === 'Hephaestanite')[3][0], qty = () => (db.stock.find(r => r.user_id === 'u-test' && r.item_id === K) || {}).qty || 0;
      document.querySelectorAll('.dm').forEach(() => closeModal()); db.stock.push({ user_id: 'u-test', item_id: K, name: 'Hephaestanite · di prova', cat: 'Materiali', qty: 3 }); delete LT.stock; await go('org'); await w(500);
      const btn = () => [...document.querySelectorAll('main .it')].find(x => x.textContent.includes('Hephaestanite'))?.querySelector('.del');
      const out = { has: !!btn(), altrui: ![...document.querySelectorAll('main .it')].find(x => /Altro: /.test(x.textContent) && !/Tester: /.test(x.textContent))?.querySelector('.del') };
      btn().click(); await w(300); out.deleted = qty(); document.querySelector('.toast button').click(); await w(300); out.back = qty();
      await go('ms'); await w(500); const sel = document.querySelector('#m-sec'); sel.value = 'm'; sel.onchange(); document.querySelector('#m-f').value = 'Hephaestanite'; document.querySelector('#m-f').oninput();
      const line = document.querySelector('details .it'); line.querySelector('.qc select, select').value = K; line.querySelector('input').value = '2'; line.querySelector('.btn').click(); await w(900); out.added = qty(); const tb = document.querySelector('.toast button'); if (!tb) return { ...out, toast: (document.querySelector('.toast') || {}).textContent, line: line.textContent.slice(0, 200) };
      tb.click(); await w(400); out.undoAdd = qty();
      [...document.querySelectorAll('main .card > .it')].find(x => x.textContent.includes('Hephaestanite')).querySelector('.del').click(); await w(400); out.gone = qty(); out.jump = document.querySelector('.jump')?.textContent || '';
      document.querySelector('.toast button').click(); await w(400); out.back2 = qty(); return out; });
    ok(label + ': squad hangar delete only on own entries, with Undo', delRes.has && delRes.altrui && delRes.deleted === 0 && delRes.back === 3, JSON.stringify(delRes));
    ok(label + ': My hangar, undo add and delete with restore', delRes.added === 5 && delRes.undoAdd === 3 && delRes.gone === 0 && delRes.back2 === 3, JSON.stringify(delRes));
    const loan = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, K = CAT.s.find(x => x.id === 'm').i.filter(i => i[4] === 'Hephaestanite')[3][0];
      db.loans = []; delete LT.stock; await go('pres'); await w(600); const f = id => document.querySelector(id); f('#p-it').value = K; f('#p-to').value = 'u-two'; f('#p-q').value = '9'; f('main form').requestSubmit(); await w(300);
      const out = { troppo: db.loans.length }; f('#p-q').value = '2'; f('main form').requestSubmit(); await w(700); out.n = db.loans.length; out.libero = (stockFree().find(r => r.user_id === 'u-test' && r.item_id === K) || {}).qty; out.txt = document.querySelector('main').innerText.includes('a Altro');
      const use = [...document.querySelectorAll('main .it button')].find(b => b.textContent === 'Usato'); use.click(); out.chiede = use.textContent; use.click(); await w(700);
      out.resta = (db.stock.find(r => r.user_id === 'u-test' && r.item_id === K) || {}).qty; out.stato = db.loans[0].status; out.x = document.documentElement.scrollWidth - innerWidth; return out; });
    ok(label + ': loan recorded, committed, then Used removes it from the hangar', loan.troppo === 0 && loan.n === 1 && loan.libero === 1 && loan.txt && /Togliere/.test(loan.chiede) && loan.resta === 1 && loan.stato === 'used' && loan.x <= 1, JSON.stringify(loan));
    if (label !== 'mobile360') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-prestiti.png`, fullPage: true });
    const haul = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, K = CAT.s.find(x => x.id === 'm').i.filter(i => i[4] === 'Taranite')[3][0];
      db.hauls = []; db.haul_shares = []; db.events = [{ id: 'ev-h', kind: 'mining', title: 'Uscita di prova', starts_at: new Date(Date.now() - 36e5).toISOString(), created_by: 'u-test' }]; db.event_rsvp = [{ event_id: 'ev-h', member_id: 'u-test', status: 'yes', role: null }, { event_id: 'ev-h', member_id: 'u-two', status: 'yes', role: null }];
      await go('ev'); await w(700); [...document.querySelectorAll('main .evc button')].find(b => b.textContent === 'Dividi il bottino').click(); await w(300);
      const ms = document.querySelector('.hl select'); ms.value = 'Taranite'; ms.onchange({ target: ms }); const q = document.querySelectorAll('.hl select')[1]; q.value = K; q.onchange({ target: q });
      const n = document.querySelector('.hl input'); n.value = '10.01'; n.oninput({ target: n });
      const out = { quote: [...document.querySelectorAll('#h-quote input')].map(i => +i.value), x: document.documentElement.scrollWidth - innerWidth }; document.querySelector('#h-ok').scrollIntoView(); return out; });
    if (label !== 'mobile360') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-bottino.png` });
    const haul2 = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, K = CAT.s.find(x => x.id === 'm').i.filter(i => i[4] === 'Taranite')[3][0]; document.querySelector('#h-ok').click(); await w(900);
      return { stock: db.stock.filter(r => r.item_id === K).map(r => r.qty).sort(), storico: /Storico bottini/.test(document.querySelector('main').textContent) && /bottino diviso/.test(document.querySelector('main').textContent), modal: !!document.querySelector('#dm') }; });
    ok(label + ': loot split evenly, added to hangars and saved to history', haul.quote.join(',') === '5.01,5' && haul.x <= 1 && haul2.stock.join(',') === '5,5.01' && haul2.storico && !haul2.modal, JSON.stringify([haul, haul2]));
    if (label !== 'mobile360') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-storico.png`, fullPage: true });
    await page.evaluate(async () => { await go('set'); }); await page.waitForTimeout(900); await page.selectOption('#set-s', 'Palatino');
    const arm = await page.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; }; return { list: v('.armm'), table: v('.armt'), rows: document.querySelectorAll('.am').length, x: document.documentElement.scrollWidth - innerWidth }; });
    ok(label + (mobile ? ': Armor sets, one row per material with a bar' : ': Armor sets, table on desktop'), arm.rows > 2 && arm.x <= 1 && arm.list === mobile && arm.table !== mobile, JSON.stringify(arm));
    if (label === 'mobile390') await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-set-righe.png` });
    if (mobile) {
      await page.evaluate(async () => { await go('home'); window.scrollTo(0, 0); }); await page.waitForTimeout(900);
      const hm = await page.evaluate(() => ({ btn: Math.max(...[...document.querySelectorAll('.hero .row .btn')].map(b => b.getBoundingClientRect().bottom)), bar: document.querySelector('#tabbar').getBoundingClientRect().top }));
      ok(label + ': Home, both hangar buttons visible without scrolling', hm.btn <= hm.bar, JSON.stringify(hm));
      await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-home-compatta.png` });
    }

    // compact Home, countdown, item types, Tonight, Since last visit
    if (!mobile) {
      await page.evaluate(async () => { await go('home'); window.scrollTo(0, 0); }); await page.waitForTimeout(900);
      const hd = await page.evaluate(() => ({ h: innerHeight, stats: document.querySelector('.hero .stats').getBoundingClientRect().bottom, btn: Math.max(...[...document.querySelectorAll('.hero .row .btn')].map(b => b.getBoundingClientRect().bottom)), ai: (document.querySelector('.hero .aiqw') || document.querySelector('.hero .row')).getBoundingClientRect().bottom }));
      ok(label + ': Home, counters, buttons and assistant visible without scrolling', hd.stats <= hd.h && hd.btn <= hd.h && hd.ai <= hd.h, JSON.stringify(hd));
      await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-home-021.png` });
    }
    const cd = await page.evaluate(async () => { const SIM = window.__SIM; window.__keepEv = SIM.db.events;
      SIM.db.events = [{ id: 'ev-cd', kind: 'mining', title: 'Uscita di prova con un titolo molto lungo per stare su una riga', starts_at: new Date(Date.now() + 2 * 864e5).toISOString(), created_by: 'u-two', created_at: '2026-01-01T00:00:00Z' }];
      sessionStorage.removeItem('bhevx'); EV.hid = null; await go('home'); await evNext();
      const b = document.querySelector('#evcd'), x = b.querySelector('.evx'), shown = () => getComputedStyle(b).display !== 'none';
      return { h: b.getBoundingClientRect().height, go: b.querySelector('.evgo').getBoundingClientRect().height, x: getComputedStyle(x).display !== 'none', shown: shown(), wide: document.documentElement.scrollWidth - innerWidth }; });
    if (mobile) {
      await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-conto.png` });
      const cx = await page.evaluate(async () => { const b = document.querySelector('#evcd'), shown = () => getComputedStyle(b).display !== 'none';
        b.querySelector('.evx').click(); const off = !shown(); await evNext(); const still = !shown();
        window.__SIM.db.events[0].id = 'ev-cd2'; await evNext(); return { off, still, back: shown() }; });
      ok(label + ': countdown on one line, × hides it, another event brings it back', cd.shown && cd.x && cd.go <= 30 && cd.h <= 52 && cd.wide <= 1 && cx.off && cx.still && cx.back, JSON.stringify({ cd, cx }));
    } else ok(label + ': no countdown × on desktop', cd.shown && !cd.x, JSON.stringify(cd));
    await page.evaluate(async () => { window.__SIM.db.events = window.__keepEv; sessionStorage.removeItem('bhevx'); EV.hid = null; await evNext(); });

    const tp = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)); S.k = 'it'; S.it.g = ''; S.it.t = ''; await go('db'); await w(1800);
      const sel = document.querySelector('main select[aria-label="Tipo preciso"]'); if (!sel) return { err: 'manca il menu' };
      const names = [...sel.querySelectorAll('option')].map(o => o.textContent);
      return { groups: sel.querySelectorAll('optgroup').length, n: names.length, raw: names.filter(t => /_|^Char|AIModule|Weapon|[a-z][A-Z]/.test(t) && t !== 'mobiGlas'), helmet: names.includes('Caschi'), val: [...sel.options].some(o => o.value === 'Char_Armor_Helmet') }; });
    ok(label + ': Database Items, types translated and grouped', tp.groups > 5 && tp.n > 50 && tp.raw.length === 0 && tp.helmet && tp.val, JSON.stringify(tp));

    const tn = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), SIM = window.__SIM, db = SIM.db, keep = db.events; db.events = []; db.tonight = [];
      await go('home'); await w(700); const card = () => document.querySelector('main .card.tn'), out = { empty: !card().hidden && /Ancora nessuno/.test(card().textContent) };
      card().querySelector('input[type=time]').value = '21:30'; card().querySelector('select').value = 'mining'; card().querySelector('form').requestSubmit(); await w(500);
      out.row = db.tonight.map(r => [r.user_id, r.from_time, r.activity, r.day === tnDay()]); card().querySelector('form').requestSubmit(); await w(500); out.one = db.tonight.length;
      out.alone = !card().querySelector('.tnm');
      db.tonight.push({ user_id: 'u-two', day: tnDay(), from_time: '22:00', activity: 'any' }); await tnPaint(card()); out.tip = (card().querySelector('.tnm') || {}).textContent;
      card().querySelector('.tnm button').click(); await w(200); const f = document.querySelector('.ov form, dialog form, .modal form') || [...document.querySelectorAll('form')].find(x => x.querySelector('input[type=datetime-local]'));
      out.when = f.querySelector('input[type=datetime-local]').value.slice(11); f.requestSubmit(); await w(700); out.ev = db.events.map(e => [e.kind, e.title]); out.tab = tab;
      await go('home'); await w(700); out.done = /c’è già/.test(card().textContent);
      [...card().querySelectorAll('button')].find(b => b.textContent === 'Non ci sono più').click(); await w(500); out.left = db.tonight.map(r => r.user_id);
      out.night = tnMatch([{ activity: 'craft', from_time: '23:00' }, { activity: 'craft', from_time: '00:30' }]).at;
      SIM.missing = ['tonight']; await go('home'); await w(700); out.off = card().hidden; SIM.missing = []; db.tonight = []; db.events = keep; return out; });
    ok(label + ': Tonight: one tap, overlap and event proposal', tn.empty && tn.row.length === 1 && tn.row[0][1] === '21:30' && tn.row[0][2] === 'mining' && tn.row[0][3] && tn.one === 1 && tn.alone && /Siete in 2 per Mining dalle 22:00/.test(tn.tip) && tn.when === '22:00' && tn.ev.length === 1 && tn.ev[0][0] === 'mining' && tn.tab === 'ev' && tn.done && tn.left.join() === 'u-two' && tn.night === '00:30' && tn.off, JSON.stringify(tn));
    await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)); window.__SIM.db.tonight = [{ user_id: 'u-two', day: tnDay(), from_time: '21:00', activity: 'hauling' }, { user_id: 'u-test', day: tnDay(), from_time: '21:30', activity: 'hauling' }]; await go('home'); await w(700); document.querySelector('main .card.tn').scrollIntoView({ block: 'center' }); });
    await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-stasera.png` });

    const sn = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), SIM = window.__SIM, db = SIM.db, keep = { events: db.events, orders: db.craft_orders, chat: db.chat, loans: db.loans }, k = 'bhvisit:' + me.id, out = {};
      localStorage.removeItem(k); VIS.id = null; await go('home'); await w(700); out.first = !document.querySelector('main .since');
      const now = new Date().toISOString();
      db.events = [{ id: 'ev-s', kind: 'hauling', title: 'Carico nuovo', starts_at: new Date(Date.now() + 864e5).toISOString(), created_by: 'u-two', created_at: now }];
      db.craft_orders = [{ id: 'o-s', user_id: 'u-two', product: 'JS-300', spec: '', qty: 2, note: '', status: 'open', created_at: now }]; OR = null;
      db.chat = [{ id: 901, user_id: 'u-two', body: '@Tester, mi presti il Tungsten?', created_at: now }]; db.loans = [];
      localStorage.setItem(k, JSON.stringify({ seen: Date.now() - 36e5, since: null })); VIS.id = null; await go('home'); await w(900);
      const box = document.querySelector('main .since'); out.rows = box && !box.hidden ? [...box.querySelectorAll('li button')].map(b => b.textContent) : [];
      out.wide = document.documentElement.scrollWidth - innerWidth; window.__snKeep = keep; return out; });
    await page.evaluate(() => { const b = document.querySelector('main .since'); if (b) b.scrollIntoView({ block: 'center' }); });
    await page.screenshot({ path: `${path.join(__dirname,'screenshots')}/${label}-visita.png` });
    const sn2 = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, keep = window.__snKeep;
      [...document.querySelectorAll('main .since li button')].find(b => /Nuovo ordine/.test(b.textContent)).click(); await w(500); const t = tab;
      db.events = keep.events; db.craft_orders = keep.orders; db.chat = keep.chat; db.loans = keep.loans; db.tonight = []; OR = null; localStorage.removeItem('bhvisit:' + me.id); VIS.id = null; await go('home'); await w(400); return t; });
    ok(label + ': Since last visit lists news and each row opens its tab', sn.first && sn.rows.some(r => /ti chiede un prestito/.test(r)) && sn.rows.some(r => /Nuovo evento Hauling: Carico nuovo/.test(r)) && sn.rows.some(r => /Nuovo ordine di Altro: JS-300 × 2/.test(r)) && sn.wide <= 1 && sn2 === 'ord', JSON.stringify({ sn, sn2 }));
    // roles 0.22.0: an admin edits another member's hangar but not roles or backups; the owner can
    const rl = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, out = {}, setR = (id, r) => { M[id].role = r; if (id === me.id) me.role = r; },
      btns = () => [...document.querySelectorAll('main .mc')].filter(c => /Altro/.test(c.textContent)).flatMap(c => [...c.querySelectorAll('button')].map(b => b.textContent));
      setR('u-test', 'admin'); nav(); viewM = ''; await go('mem'); await w(300); out.adm = btns(); out.navMt = !!document.querySelector('#nav [data-g="mt"], #tbm') && G.filter(x => x[0] === 'mt' && isOwn(me)).length;
      await go('mt'); await w(200); out.mt = /riservata al proprietario/.test(document.querySelector('main').textContent);
      await go('mem'); viewM = 'u-two'; msub = 'st'; memT(); await w(200);
      const eb = [...document.querySelectorAll('main button')].find(b => /Modifica il magazzino di Altro/.test(b.textContent)); if (eb) eb.click(); await w(400);
      out.tab = tab; out.h2 = (document.querySelector('main h2') || {}).textContent;
      const add = [...document.querySelectorAll('main button')].find(b => b.textContent === 'Aggiungi'); if (add) add.click(); await w(900);
      out.other = (db.stock || []).some(r => r.user_id === 'u-two'); out.mineSame = myStock().length;
      await go('ms'); await w(200); out.back = (document.querySelector('main h2') || {}).textContent;
      setR('u-two', 'admin'); viewM = ''; await go('mem'); await w(200); out.admOnAdm = btns();
      setR('u-test', 'owner'); viewM = ''; await go('mem'); await w(200); out.own = btns(); out.pill = [...document.querySelectorAll('main .mc .pill')].map(p => p.textContent);
      setR('u-two', 'member'); setR('u-test', 'member'); (db.stock || []).forEach((r, i, a) => { if (r.user_id === 'u-two') a.splice(i, 1); }); delete LT.stock; nav(); viewM = ''; await go('home'); await w(200); return out; });
    ok(label + ': ruoli, l’admin modifica il magazzino di un altro membro', rl.tab === 'ms' && rl.h2 === 'Magazzino di Altro' && rl.other && rl.back === 'Il mio magazzino', JSON.stringify(rl));
    ok(label + ': ruoli, solo il proprietario gestisce admin e manutenzione', rl.mt && !rl.adm.includes('Rendi admin') && rl.adm.includes('Revoca') && !rl.admOnAdm.includes('Revoca') && rl.own.includes('Togli admin') && rl.own.includes('Revoca') && rl.pill.includes('proprietario'), JSON.stringify(rl));
    // 0.23.0: quality tier bars in the squad hangar, stat bars in component details
    const gx = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, out = {};
      for (const [k, q] of [['m:Provite|Q 950 · S', 2], ['m:Provite|Q 720 · C', 5], ['m:Provite|Q 300 · F', 1], ['m:Unico|Q 600 · D', 3]]) await stockSet(k, k.slice(2).replace('|', ' · '), 'Materiali', q);
      await go('org'); await w(300); const h = [...document.querySelectorAll('main .mqh')].find(e => /Provite/.test(e.textContent));
      out.head = !!h && /totale 8/.test(h.textContent) && h.querySelectorAll('.qdist i').length === 3 && /Q 900\+: 2/.test(h.textContent) && /sotto Q 500: 1/.test(h.textContent);
      const one = [...document.querySelectorAll('main .stkrow')].find(e => /Unico/.test(e.textContent)), tg = one && one.querySelector('.qtag'); out.one = !!tg && tg.textContent === 'Q 600 · D' && !one.querySelector('.qdist') && !/Unico · Q/.test(one.textContent);
      const C = await dget('components-index.json'), r = C.items.find(x => x[1] === 'JS-300'); await compDetail(C, r); await w(200);
      const b = [...document.querySelectorAll('.cmp')]; out.bars = b.length; out.best = b.some(e => e.textContent === 'il migliore'); out.note = !!document.querySelector('.cmpn');
      out.wide = document.documentElement.scrollWidth <= innerWidth + 1; closeModal();
      db.stock = db.stock.filter(r => !/^m:(Provite|Unico)/.test(r.item_id)); delete LT.stock; await go('home'); await w(200); return out; });
    ok(label + ': barre ed etichette qualità nel magazzino di squadriglia', gx.head && gx.one, JSON.stringify(gx));
    ok(label + ': confronto a barrette nei componenti', gx.bars >= 3 && gx.best && gx.note && gx.wide, JSON.stringify(gx));
    // 0.22.3: typed quantities survive a redraw, "0" + Enter deletes, late renders do not replace another tab
    const fx = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, out = {}, q = k => (db.stock.find(r => r.user_id === 'u-test' && r.item_id === k) || {}).qty,
      inp = n => document.querySelector('main input[aria-label="Quantità ' + n + '"]'), type = (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      for (const [k, n] of [['t:a', 'Prova A'], ['t:b', 'Prova B']]) await stockSet(k, n, 'Materiali', 5);
      await go('ms'); await w(300); type(inp('Prova A'), '9'); stockRedraw(); out.shown = inp('Prova A').value; await w(800); out.saved = q('t:a');
      type(inp('Prova B'), '0'); inp('Prova B').dispatchEvent(new Event('change', { bubbles: true })); await w(800); out.zero = q('t:b') === undefined;
      me.role = M[me.id].role = 'owner'; await go('home'); tab = 'mt'; const p = mtT(); tab = 'home'; await p; await w(400); out.late = !/Area di manutenzione/.test(document.querySelector('main').textContent);
      me.role = M[me.id].role = 'member'; db.stock = db.stock.filter(r => !String(r.item_id).startsWith('t:')); delete LT.stock; nav(); await go('home'); await w(200); return out; });
    ok(label + ': magazzino, la quantità digitata resta dopo un ridisegno e «0» + Invio cancella', fx.shown === '9' && fx.saved === 9 && fx.zero, JSON.stringify(fx));
    ok(label + ': manutenzione non sovrascrive la scheda aperta nel frattempo', fx.late, JSON.stringify(fx));
    // a save that ends after the user changed tab must not redraw over the new one
    const lr = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, out = {}, keep = { p: db.plans, f: db.photos }, from = sb.from.bind(sb);
      sb.from = t => { const b = from(t), del = b.delete.bind(b); b.delete = () => { const x = del(), then = x.then.bind(x); x.then = (a, c) => w(300).then(() => then(a, c)); return x; }; return b; };
      db.plans = [{ id: 'pl-late', user_id: 'u-test', item_id: 'x1', name: 'Stileron', cat: 'Materiali', qty: 1, note: '', created_at: '2026-12-01T00:00:00Z' }]; delete LT.plans; await load(['plans']);
      await go('use'); await w(200); [...document.querySelectorAll('main button')].find(b => b.textContent === 'Annulla').click(); await go('log'); await w(700); out.use = document.querySelector('main h2').textContent;
      db.photos = [{ id: 'ph-late', user_id: 'u-two', path: 'u-two/late.jpg', caption: 'Tardi', created_at: '2026-12-01T00:00:00Z' }]; delete LT.photos; await load(['photos']); me.role = M[me.id].role = 'admin';
      await go('mem'); openM('u-two'); msub = 'ph'; memberV('u-two'); const x = document.querySelector('main .pc .x'); x.click(); x.click(); await go('log'); await w(700); out.mem = document.querySelector('main h2').textContent;
      sb.from = from; me.role = M[me.id].role = 'member'; db.plans = keep.p; db.photos = keep.f; delete LT.plans; delete LT.photos; await load(['plans', 'photos']); msub = 'st'; nav(); await go('home'); await w(200); return out; });
    ok(label + ': a late save does not replace the tab opened in the meantime', lr.use === 'Log utilizzi' && lr.mem === 'Log utilizzi', JSON.stringify(lr));
    // 0.27.0: refinery timers, craftable goal, decimal comma, event counts under the answers
    const rf = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, out = {}, keep = { s: db.stock.map(r => ({ ...r })), g: db.craft_goals, o: db.craft_orders, e: db.events, r: db.event_rsvp }, main = () => document.querySelector('main');
      db.refinery_jobs = []; await go('ms'); await w(500); const p = main().querySelector('.rfp'), set = (l, v) => { p.querySelector('[aria-label="' + l + '"]').value = v; };
      p.open = true; p.querySelector('[aria-label="Materiale in raffineria"]').value = 'Tungsten'; p.querySelector('[aria-label="Materiale in raffineria"]').onchange(); set('Quantità in raffineria', '1.5'); set('Ore', '2'); p.querySelector('form .btn').click(); await w(500);
      const j = db.refinery_jobs[0]; out.saved = !!j && j.qty === 1.5 && Math.abs(new Date(j.ready_at) - Date.now() - 72e5) < 6e4; out.wait = !p.querySelector('.rfget') && /pronto tra 2 h/.test(p.textContent);
      await go('home'); await w(500); out.hidden = main().querySelector('.rfh').hidden;
      j.ready_at = new Date(Date.now() - 1000).toISOString(); await go('home'); await w(500); const h = main().querySelector('.rfh'); out.ready = !h.hidden && /×1,5/.test(h.textContent);
      const have = () => db.stock.filter(r => r.user_id === 'u-test' && r.item_id === j.item_id).reduce((a, r) => a + +r.qty, 0), before = have(); h.querySelector('.rfget').click(); await w(700); out.got = Math.abs(have() - before - 1.5) < 1e-9 && !db.refinery_jobs.length && h.hidden;
      db.craft_orders = []; db.craft_goals = [{ id: 'g-rf', user_id: 'u-test', product: 'Bolt', spec: 'S2 · B', created_at: '2026-12-01T00:00:00Z' }];
      for (const [m, q] of [['Tungsten', 5], ['Ouratite', 2]]) db.stock.push({ user_id: 'u-two', item_id: 'm:' + m + '|Q 700 · C', name: m + ' · Q 700 · C', cat: 'Materiali', qty: q }); delete LT.stock; await load(['stock']); await go('home'); await w(600);
      const g = main().querySelector('.gready'); out.goal = !g.hidden && /Bolt · S2 · B ora si può craftare/.test(g.textContent); if (out.goal) { g.querySelector('button').click(); await w(700); const s = main().querySelector('#o-p'); out.order = tab === 'ord' && s && CAT.c[+s.value][0] === 'Bolt'; }
      db.craft_orders = [{ id: 'o-rf', user_id: 'u-test', product: 'Bolt', spec: 'S2 · B', qty: 1, note: '', status: 'open', created_at: '2026-12-01T00:00:00Z' }]; await go('home'); await w(600); out.once = main().querySelector('.gready').hidden;
      await go('org'); await w(300); out.comma = /×|totale/.test(main().textContent) && !/totale \d+\.\d/.test(main().textContent) && /1,5|totale \d+,\d/.test(main().textContent);
      db.events = [{ id: 'ev-rf', kind: 'mining', title: 'Conteggi', starts_at: new Date(Date.now() + 864e5).toISOString(), created_by: 'u-two' }]; db.event_rsvp = [{ event_id: 'ev-rf', member_id: 'u-two', status: 'yes' }];
      await go('ev'); await w(600); const c = [...main().querySelectorAll('.evc')].find(x => /Conteggi/.test(x.textContent)), a = [...c.querySelectorAll('.rsvpb .evans')].map(e => e.getBoundingClientRect().left), n = [...c.querySelectorAll('.rsvc')], l = n.map(e => e.getBoundingClientRect().left);
      out.cols = a.length === 3 && l.length === 3 && a.every((x, i) => Math.abs(x - l[i]) < 2);
      n[0].click(); await w(100); const list = document.getElementById(n[0].getAttribute('aria-controls')); out.names = !!list && !list.hidden && list.textContent.trim().length > 0 && n[0].getAttribute('aria-expanded') === 'true';
      out.wide = document.documentElement.scrollWidth - innerWidth;
      Object.assign(db, { stock: keep.s, craft_goals: keep.g, craft_orders: keep.o, events: keep.e, event_rsvp: keep.r }); delete LT.stock; await load(['stock']); OD = odNew(); await go('home'); await w(200); return out; });
    ok(label + ': refinery timer saved, ready on Home, added to the hangar once', rf.saved && rf.wait && rf.hidden && rf.ready && rf.got, JSON.stringify(rf));
    ok(label + ': craftable starred recipe on Home opens a prefilled order, hidden once ordered', rf.goal && rf.order && rf.once, JSON.stringify(rf));
    ok(label + ': quantities use the decimal comma', rf.comma, JSON.stringify(rf));
    ok(label + ': event names open from the counters, no sideways scroll' + (mobile ? ', counters under the answers' : ''), (!mobile || rf.cols) && rf.names && rf.wide <= 1, JSON.stringify(rf));
    // full audit 0.25.1: seats read by the Events tab, emptied quantity kept, blueprint owners by alias, global search empty line
    const au = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, out = {};
      const keepEv = db.events, keepRs = db.event_rsvp;
      db.events = [{ id: 'ev-au', kind: 'hauling', title: 'Posti visibili', starts_at: new Date(Date.now() + 864e5).toISOString(), created_by: 'u-two', seats: { Trasporto: 2 } }];
      db.event_rsvp = [{ event_id: 'ev-au', member_id: 'u-two', status: 'yes', role: 'Trasporto', role_at: '2026-12-01T10:00:00Z' }];
      await go('ev'); await w(600); const c = [...document.querySelectorAll('main .evc')].find(x => /Posti visibili/.test(x.textContent)); out.seats = c ? (c.querySelector('.rl i') || {}).textContent : null;
      db.events = keepEv; db.event_rsvp = keepRs;
      await stockSet('t:vuoto', 'Prova vuoto', 'Materiali', 4); await go('ms'); await w(400); const i = document.querySelector('main input[aria-label="Quantità Prova vuoto"]');
      i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); await w(900); out.kept = (db.stock.find(r => r.item_id === 't:vuoto') || {}).qty; i.dispatchEvent(new Event('change', { bubbles: true })); out.back = i.value;
      db.stock = db.stock.filter(r => r.item_id !== 't:vuoto'); delete LT.stock;
      const arb = CAT.b.find(r => r[1] === 'Arbor MH1 Mining Laser'); BP.push({ user_id: 'u-two', bp_id: arb[0] }); out.owners = bpOwnersOfName('Arbor MH1', 'S1'); BP.pop();
      gsOpen(); const gi = document.querySelector('#gsi'); gi.value = 'zzqxw'; gi.oninput(); out.none = /Nessun risultato nel sito/.test(document.querySelector('#gso').textContent); closeModal();
      await go('home'); await w(200); return out; });
    // 0.26.0: loan reminder, repeat event, phone layout of the event card, mineral signatures
    const nf = await page.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), db = window.__SIM.db, out = {}, keep = { l: db.loans, e: db.events, r: db.event_rsvp };
      const ago = d => new Date(Date.now() - d * 864e5).toISOString(), L = (id, a, b, d, n) => ({ id, lender_id: a, borrower_id: b, item_id: 't:' + id, name: n, cat: 'Materiali', qty: 2, note: '', order_id: null, status: 'open', created_at: ago(d) });
      db.loans = [L('l1', 'u-test', 'u-two', 10, 'Vecchio mio'), L('l2', 'u-two', 'u-test', 9, 'Vecchio suo'), L('l3', 'u-test', 'u-two', 2, 'Recente'), L('l4', 'u-two', 'u-three', 30, 'Di altri')];
      await go('home'); await w(600); const c = document.querySelector('main .lrem'); out.txt = c && !c.hidden ? c.textContent : ''; if (c && !c.hidden) c.querySelector('button').click(); await w(400); out.tab = tab;
      db.loans = []; await go('home'); await w(500); out.none = document.querySelector('main .lrem').hidden;
      const start = new Date(Date.now() + 864e5); start.setHours(21, 30, 0, 0);
      db.events = [{ id: 'ev-rp', kind: 'hauling', title: 'Da ripetere', location: 'Stanton', description: 'Portate le navi', starts_at: start.toISOString(), created_by: 'u-two', seats: { Trasporto: 2 } }];
      db.event_rsvp = [{ event_id: 'ev-rp', member_id: 'u-test', status: 'yes' }];
      await go('ev'); await w(600); const card = [...document.querySelectorAll('main .evc')].find(x => /Da ripetere/.test(x.textContent));
      const top = sel => new Set([...card.querySelectorAll(sel)].map(e => Math.round(e.getBoundingClientRect().top))).size;
      await evNext(); await w(300); const cd = document.querySelector('#evcd .evr'); out.bar = cd ? getComputedStyle(cd).display : 'missing'; out.wide = document.documentElement.scrollWidth - innerWidth;
      out.rows = [top('.rsvpb > .evans'), top('.crp > select')];
      card.querySelector('.evrep').click(); await w(300); const f = document.querySelector('#evf'), v = s => (f.querySelector(s) || {}).value, d = new Date(v('input[type=datetime-local]'));
      out.form = [v('select'), v('input[type=text]'), v('input[aria-label="Luogo"]'), v('textarea'), v('input[aria-label="Posti Trasporto"]'), Math.round((d - start) / 864e5), d.getHours(), d.getMinutes()].join('|');
      out.open = getComputedStyle(f).display !== 'none'; out.saved = db.events.length; EV.form = null;
      db.loans = keep.l; db.events = keep.e; db.event_rsvp = keep.r; await go('home'); await w(200);
      const M2 = (await dget('mining.json')).ores; out.sig = ['aphorite', 'dolivine', 'beradom'].map(k => M2[k].signatures.join('/')).join(); return out; });
    ok(label + ': loan reminder after 7 days, only for the two people involved', /Da restituire a .*Vecchio suo/.test(nf.txt) && /deve ancora restituirti: Vecchio mio/.test(nf.txt) && !/Recente|Di altri|null/.test(nf.txt) && nf.tab === 'pres' && nf.none, JSON.stringify(nf));
    ok(label + ': Repeat event fills the form one week later without creating it', nf.form === 'hauling|Da ripetere|Stanton|Portate le navi|2|7|21|30' && nf.open && nf.saved === 1, JSON.stringify(nf));
    if (mobile) ok(label + ': RSVP answers and crew selects each on one row', nf.rows[0] === 1 && nf.rows[1] === 1, JSON.stringify(nf.rows));
    ok(label + ': event card styles leave the countdown bar alone, no sideways scroll', !/grid|missing/.test(nf.bar) && nf.wide <= 1, JSON.stringify([nf.bar, nf.wide]));
    ok(label + ': Aphorite, Dolivine and Beradom show the game signature', nf.sig === '3000,3000,4000', nf.sig);
    const apo = await page.evaluate(() => [nrm('l’Oro'), nrm("l'Oro"), nrm('dell‘acqua')]);
    ok(label + ': search treats curly apostrophes like plain ones', apo.join('|') === 'oro|oro|acqua', apo.join('|'));
    ok(label + ': audit, seats shown on the Events tab, an emptied quantity is not a delete, blueprint owners by alias, search says when nothing matches', au.seats === ' 1/2' && au.kept === 4 && au.back === '4' && au.owners.includes('u-two') && au.none, JSON.stringify(au));
    await ctx.close();
  }

  // 9) the public file must not contain a prerendered page (names, photos, squad numbers)
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const stat = html.slice(html.indexOf('</head><body>'), html.indexOf('<footer>'));
  ok('public file: empty header and content, no member data', /<main id="app"><p class="mu">Caricamento…<\/p><\/main>/.test(stat) && !/data:image|class="un"|class="stat"/.test(stat) && stat.length < 3000, 'caratteri=' + stat.length);

  // 10) logged out: login screen
  const anon = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
  await anon.addInitScript(() => { window.__SIM_ANON = true; });
    await anon.route(/cdn\.jsdelivr\.net\/npm\/@supabase/, r => r.fulfill({ status: 200, contentType: 'application/javascript', body: jsdelivr }));
  await anon.route(/fonts\.(googleapis|gstatic)\.com|media\.starcitizen|star-citizen\.wiki/, r => r.abort());
  const ap = await anon.newPage(); await ap.goto(SITE.replace(/index\.html$/,'') + 'index.html#/home', { waitUntil: 'domcontentloaded' }); await ap.waitForTimeout(1500);
  const loginTxt = await ap.textContent('main');
  ok('anonymous: shows Discord login', /Accedi con Discord/.test(loginTxt));
  await anon.close();
  await browser.close();

  const failed = log.results.filter(r => !r.pass);
  if (failed.length) process.exitCode = 1;
  console.log(JSON.stringify({ total: log.results.length, passed: log.results.length - failed.length, failed, errors: [...new Set(log.errors)].slice(0, 20), requests: 'see window.__SIM.log' }, null, 2));
}
run().catch(e => { console.error('SIM FAILED', e); process.exit(1); });
