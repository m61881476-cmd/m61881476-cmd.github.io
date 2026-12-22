/* اختبار النسخة الاحتياطية: بياخد نسخة، يمسح البيانات، يسترجع، ويتأكد إن كل حاجة رجعت زي ما كانت.
   وكمان إن استرجاع نسخة قديمة (قبل 3.0.1) ما بيمسحش الأصناف والملفات اللي على الجهاز.
   التشغيل:  node tests/backup-roundtrip.cjs */
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
});
const KEYS = ['entries', 'accounts', 'rules', 'seq', 'items', 'docs', 'parties', 'counts'];
let failed = 0; const check = (name, ok) => { console.log(ok ? 'ok  ' : 'FAIL', name); if (!ok) failed++; };
srv.listen(0, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'daftar-bk-')); let browser;
  try {
    browser = await chromium.launch(); const pg = await (await browser.newContext({ serviceWorkers: 'block' })).newPage();
    const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForFunction(() => window.__daftar);
    await pg.click('#onbNext'); await pg.waitForTimeout(500); await pg.fill('#oBiz', 'اختبار'); await pg.click('#oSample'); await pg.waitForTimeout(1200);
    const snap = () => pg.evaluate(ks => { const S = window.__daftar.S; return JSON.parse(JSON.stringify(Object.fromEntries(ks.map(k => [k, S[k]])))); }, KEYS);
    const nav = v => pg.evaluate(v => { const b = document.createElement('button'); b.dataset.go = v; document.querySelector('#app').append(b); b.click(); b.remove(); }, v);
    await pg.evaluate(() => {
      const S = window.__daftar.S;
      S.items.push({ id: 'i1', name: 'زيت', unit: 'كرتونة', price: 200 }); S.docs.push({ id: 'd1', title: 'عقد' }); S.counts.push({ id: 'c1', at: 1 });
      S.parties['شركة الأمل'] = { phone: '01000000000' }; S.rules.push({ kw: 'بنزينة', account: 'مصروف نقل' });
    });
    const before = await snap();
    await nav('prefs'); await pg.waitForTimeout(400);
    await pg.locator('#setRoot .set-row', { hasText: 'البيانات' }).filter({ hasText: 'قيد' }).click(); await pg.waitForTimeout(500);
    await pg.locator('#setRoot button', { hasText: 'خد نسخة احتياطية' }).first().click(); await pg.waitForTimeout(400);
    const [d] = await Promise.all([pg.waitForEvent('download'), pg.click('#bDown')]); const file = path.join(dir, 'new.json'); await d.saveAs(file);
    const restore = async f => { await pg.setInputFiles('#jsonInput', f); await pg.waitForTimeout(500); await pg.locator('#dlg button', { hasText: 'استرجع' }).click(); await pg.waitForTimeout(800); };
    await pg.evaluate(() => { const S = window.__daftar.S; S.entries.length = 5; S.items = []; S.docs = []; S.counts = []; S.parties = {}; S.rules = []; });
    await restore(file);
    const after = await snap();
    for (const k of KEYS) check(`نسخة جديدة: ${k}`, JSON.stringify(after[k]) === JSON.stringify(before[k]));
    const old = JSON.parse(fs.readFileSync(file, 'utf8')); old.version = 3; for (const k of ['items', 'docs', 'parties', 'counts']) delete old[k];
    const oldFile = path.join(dir, 'old.json'); fs.writeFileSync(oldFile, JSON.stringify(old));
    await restore(oldFile);
    const kept = await snap();
    for (const k of ['entries', 'items', 'docs', 'parties', 'counts']) check(`نسخة قديمة: ${k}`, JSON.stringify(kept[k]) === JSON.stringify(before[k]));
    check('مفيش أخطاء في الصفحة ' + errs.join(' | '), !errs.length);
  } catch (e) { console.error(e); failed++; }
  finally { if (browser) await browser.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); process.exitCode = failed ? 1 : 0; }
});
