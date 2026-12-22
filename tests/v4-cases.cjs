/* اختبار اللي اتضاف في دفتر 4.0: الشيكات بميعادها، العملة الأجنبية، طلب الملفات بالكلام، والأسئلة عن الناس.
   التشغيل: node tests/v4-cases.cjs      (التاريخ متثبّت على الثلاثاء 22 ديسمبر 2026 عشان المواعيد ما تتغيّرش)
   الإجابات المتوقعة مكتوبة بالإيد؛ جزء من الجمل متولّد من ضرب الصيغة في الميعاد. */
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const BANK = 'النقدية بالبنك', CASH = 'النقدية بالصندوق', AR = 'العملاء', AP = 'الموردون', NRV = 'أوراق القبض', NPY = 'أوراق الدفع', SALES = 'إيرادات المبيعات', INV = 'المخزون';
const C = [], add = (t, x) => C.push({ t, ...x });
const DUE = [['يستحق 15 يناير', '2027-01-15'], ['يستحق يوم 10/2', '2027-02-10'], ['بعد شهر', '2027-01-22'], ['بعد 45 يوم', '2027-02-05'], ['بعد اسبوعين', '2027-01-05'], ['بعد شهرين', '2027-02-22'], ['بعد 3 شهور', '2027-03-22'], ['يستحق آخر الشهر', '2026-12-31'], ['يستحق بكره', '2026-12-23'], ['يستحق بعد بكره', '2026-12-24'], ['يستحق أول الشهر الجاي', '2027-01-01'], ['تاريخه 5/1/2027', '2027-01-05'], ['يستحق الخميس الجاي', '2026-12-24'], ['ميعاده 20 مارس', '2027-03-20'], ['يستحق بعد اسبوع', '2026-12-29'], ['يستحق بعد 10 ايام', '2027-01-01'], ['بعد ستين يوم', '2027-02-20'], ['بعد تلات شهور', '2027-03-22'], ['يتصرف يوم 3 فبراير', '2027-02-03']];
const F = [
  ['استلمت من كريم شيك بـ 3000', { [NRV]: 3000, [AR]: -3000 }, 'chqin', 'كريم'],
  ['خدت شيك من كريم بـ 12500', { [NRV]: 12500, [AR]: -12500 }, 'chqin', 'كريم'],
  ['بعت بضاعة لكريم بـ 8000 بشيك', { [NRV]: 8000, [SALES]: -8000 }, 'chqin', 'كريم'],
  ['دفعت لشركة الدلتا 6000 بشيك', { [AP]: 6000, [NPY]: -6000 }, 'chqout', 'الدلتا'],
  ['كتبت شيك لشركة الدلتا بـ 9000', { [AP]: 9000, [NPY]: -9000 }, 'chqout', 'الدلتا'],
  ['اشتريت بضاعة بـ 15000 بشيك', { [INV]: 15000, [NPY]: -15000 }, 'chqout', ''],
  ['دفعت إيجار المحل 5000 بشيك', { 'مصروف إيجار': 5000, [NPY]: -5000 }, 'chqout', ''],
];
for (const [t, l, k, p] of F) for (const [w, d] of DUE) add(`${t} ${w}`, { l, k, due: d, p });
/* من غير ميعاد: البنك على طول ومعاه تنبيه */
for (const [t, l] of [['استلمت من كريم شيك بـ 3000', { [BANK]: 3000, [AR]: -3000 }], ['دفعت لشركة الدلتا 6000 بشيك', { [AP]: 6000, [BANK]: -6000 }], ['بعت بضاعة لكريم بـ 8000 بشيك', { [BANK]: 8000, [SALES]: -8000 }], ['استلمت من كريم 4000 شيك', { [BANK]: 4000, [AR]: -4000 }]]) add(t, { l, warn: true });
add('اشتريت بضاعة ب 12000، 5000 كاش والباقي شيك بعد شهرين', { l: { [INV]: 12000, [CASH]: -5000, [NPY]: -7000 }, due: '2027-02-22', k: 'chqout' });
/* تحصيل ورفض. المفتوح: محمد علي 20000، شركة الأمل 5000، مصنع النور 7000 عليك، ومحمد عبد الله 20000 من البيانات التجريبية */
const DONE = (id, n) => ({ k: 'chqdone', s: id, l: { [BANK]: n, [NRV]: -n } }), BAD = (id, n) => ({ k: 'chqbad', s: id, l: { [AR]: n, [NRV]: -n } });
for (const t of ['شيك شركة الأمل اتحصل', 'الشيك بتاع شركة الامل اتحصل', 'حصلت شيك شركة الأمل', 'شيك الامل دخل البنك', 'شيك الـ 5000 اتحصل', 'الشيك ابو 5000 اتحصل']) add(t, DONE('C2', 5000));
for (const t of ['شيك محمد علي اتحصل', 'الشيك بتاع محمد علي اتحصل', 'حصلت شيك محمد علي']) add(t, DONE('C1', 20000));
for (const t of ['شيك محمد علي اترفض', 'الشيك بتاع محمد علي رجع بدون رصيد', 'شيك محمد علي ارتد', 'شيك محمد علي رجع من غير رصيد']) add(t, BAD('C1', 20000));
for (const t of ['الشيك بتاع شركة الامل اترفض', 'شيك شركة الأمل مرفوض', 'شيك الأمل ارتد']) add(t, BAD('C2', 5000));
for (const t of ['شيك مصنع النور اتصرف', 'الشيك بتاع مصنع النور اتصرف', 'شيك النور نزل من البنك']) add(t, { k: 'chqdone', s: 'C3', l: { [NPY]: 7000, [BANK]: -7000 } });
add('شيك مصنع النور ارتد', { k: 'chqbad', s: 'C3', l: { [NPY]: 7000, [AP]: -7000 } });
for (const t of ['الشيك بتاع محمد اترفض', 'شيك محمد اتحصل', 'حصلت شيك محمد في البنك']) add(t, { say: /شيكين ينطبق/ });
for (const t of ['شيك سامي اترفض', 'الشيك بتاع سامي اتحصل']) add(t, { say: /مش لاقي شيك مفتوح باسم «سامي»/ });
/* عملة أجنبية */
for (const [w, n] of [['دولار', 'الدولار'], ['ريال', 'الريال'], ['يورو', 'اليورو'], ['درهم', 'الدرهم']]) {
  add(`بعت ب 100 ${w} كاش سعر ${n} 50`, { l: { [CASH]: 5000, [SALES]: -5000 } });
  add(`بعت ب 100 ${w} كاش ${n} ب 13.5`, { l: { [CASH]: 1350, [SALES]: -1350 } });
  add(`بعت لكريم بضاعة ب 200 ${w} على الحساب سعر ${n} 20`, { l: { [AR]: 4000, [SALES]: -4000 } });
  add(`اشتريت بضاعة ب 1000 ${w} من البنك سعر ${n} 12`, { l: { [INV]: 12000, [BANK]: -12000 } });
  add(`دفعت ايجار ${40} ${w} كاش سعر ${n} 50`, { l: { 'مصروف إيجار': 2000, [CASH]: -2000 } });
  for (const t of [`بعت ب 100 ${w} كاش`, `اشتريت بضاعة ب 1000 ${w} كاش`, `دفعت ايجار 40 ${w}`]) add(t, { q: 'fx' });
}
/* طلب ملف بالكلام */
const DOC = (kind, party, x = {}) => ({ doc: { kind, party, ...x } });
for (const v of ['اعملي', 'اعمليلي', 'عايز', 'جهزلي', 'محتاج', 'طلعلي']) {
  add(`${v} فاتورة لمحمد ب 3500`, DOC('invoice', 'محمد', { price: 3500 }));
  add(`${v} كشف حساب لشركة النور`, DOC('statement', 'شركة النور'));
  add(`${v} عرض سعر لمدام هناء 2 كرسي ب 500`, DOC('quote', 'مدام هناء', { qty: 2, price: 500 }));
  add(`${v} خطاب لشركة النور بخصوص تأخير التوريد`, DOC('letter', 'شركة النور', { subject: 'تأخير التوريد' }));
  add(`${v} ايصال استلام لاحمد ب 1000`, DOC('receipt', 'احمد', { amount: 1000 }));
  add(`${v} عقد توريد مع شركة النور`, DOC('contract', 'شركة النور'));
  add(`${v} قائمة الدخل اكسل`, DOC('income', undefined, { fmt: 'xlsx' }));
}
add('اكتبلي خطاب لمحمد بدوي عن تأخير الشحنة', DOC('letter', 'محمد بدوي', { subject: 'تأخير الشحنة' }));
add('عايز شنطة المحاسب', DOC('bag')); add('اعملي فاتورة', DOC('invoice'));
/* شكلهم طلب ملف وهم عمليات */
add('دفعت فاتورة الكهربا 400 كاش', { l: { 'مصروف كهرباء ومياه': 400, [CASH]: -400 } });
add('جبت بضاعة بفاتورة ب 3000 كاش', { l: { [INV]: 3000, [CASH]: -3000 } });
add('بعت فاتورة لكريم ب 3500 كاش', { l: { [CASH]: 3500, [SALES]: -3500 } });
add('فاتورة النت 300 كاش', { l: { 'مصروف إنترنت واتصالات': 300, [CASH]: -300 } });
/* أسئلة */
for (const t of ['كام على شركة الامل؟', 'على شركة الأمل كام', 'شركة الامل عليها كام', 'حساب شركة الامل كام', 'كام فاضل على شركة الأمل']) add(t, { ans: /الأمل.*عليه ليك 9,800/ });
for (const t of ['كام على سوسو؟', 'سوسو عليه كام', 'حساب سوسو كام']) add(t, { ans: /مش لاقي حد اسمه «سوسو»/ });
for (const t of ['مين اتأخر في الدفع؟', 'مين متأخر عليا', 'مين لسه ما دفعش', 'اسماء المتأخرين']) add(t, { ans: /متأخر عليك بـ 9,800/ });
for (const t of ['ايه الشيكات اللي عندي', 'الشيكات', 'الشيكات المفتوحة']) add(t, { ans: /4 شيكات مفتوحة/ });
for (const t of ['كام على الموردين', 'كام عليا للموردين']) add(t, { ans: /^عليك للموردين/ });
add('كام عليا لشركة الدلتا', { ans: /عليك لـ شركة الدلتا.*32,000/ });
add('كام في الدرج', { ans: /98,870/ }); add('كام في البنك', { ans: /86,515/ });

const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  let browser, bad = 0;
  try {
    browser = await chromium.launch(); const ctx = await browser.newContext({ timezoneId: 'Africa/Cairo', serviceWorkers: 'block' }), pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.clock.install({ time: new Date('2026-12-22T10:00:00+02:00') });
    await pg.goto(`http://localhost:${srv.address().port}/`); await pg.waitForFunction(() => window.__daftar);
    await pg.click('#onbNext'); await pg.clock.runFor(900); await pg.fill('#oBiz', 'اختبار'); await pg.click('#oSample'); await pg.clock.runFor(1500);
    await pg.evaluate(() => window.__daftar.brainLoad());
    const outs = await pg.evaluate(ts => {
      const D = window.__daftar, S = D.S, mk = (id, party, amt, due, kind) => S.entries.push({ ...D.normalize({ date: '2026-12-01', description: 'شيك - ' + party, party, due, kind, lines: kind === 'chqin' ? [{ account: 'أوراق القبض', debit: amt, credit: 0 }, { account: 'العملاء', debit: 0, credit: amt }] : [{ account: 'الموردون', debit: amt, credit: 0 }, { account: 'أوراق الدفع', debit: 0, credit: amt }] }), id });
      mk('C1', 'محمد علي', 20000, '2027-01-15', 'chqin'); mk('C2', 'شركة الأمل', 5000, '2026-12-30', 'chqin'); mk('C3', 'مصنع النور', 7000, '2026-12-25', 'chqout'); D.refresh();
      return ts.map(t => { const ans = D.answerQ(t), r = D.parseLocal(t), e = r.entries[0]; const net = {}; if (e) for (const l of e.lines) net[l.account] = (net[l.account] || 0) + l.debit - l.credit; return { ans: ans ? String(ans.text || ans) : '', n: r.entries.length, net, due: e && (e._due || e.due) || '', k: e && (e._kind || e.kind) || '', s: e && (e._settles || e.settles) || '', p: e && (e._party || e.party || '') + ' ' + e.description, warn: !!(e && e._warn), q: r.questions.map(q => q.qkind), doc: r.doc || null, say: r.say || '' }; });
    }, C.map(c => c.t));
    C.forEach((c, i) => {
      const o = outs[i], F = []; const ck = (ok, m) => { if (!ok) F.push(m); };
      if (c.l) { ck(o.n === 1 && !o.q.length, `قيود ${o.n} أسئلة ${o.q}`); const a = Object.keys(c.l), b = Object.keys(o.net).filter(k => Math.abs(o.net[k]) > 0.004); ck(a.length === b.length && a.every(k => Math.abs((o.net[k] || 0) - c.l[k]) < 0.01), JSON.stringify(o.net)); ck((c.due || '') === o.due || c.s, `ميعاد ${o.due}`); if (c.k) ck(o.k === c.k, `نوع ${o.k}`); if (c.s) ck(o.s === c.s, `شيك ${o.s}`); if (c.p) ck(o.p.includes(c.p), `اسم ${o.p}`); if (c.warn) ck(o.warn, 'من غير تنبيه'); }
      if (c.q) ck(o.q.includes(c.q) && !o.n, `سؤال ${o.q} قيود ${o.n}`);
      if (c.say) ck(c.say.test(o.say) && !o.n, `رد «${o.say}»`);
      if (c.ans) ck(c.ans.test(o.ans.replace(/\n/g, ' ')), `إجابة «${o.ans}»`);
      if (c.doc) { const d = o.doc || {}, l = (d.lines || [])[0] || {}; ck(d.kind === c.doc.kind && (d.party || undefined) === c.doc.party && !o.n, JSON.stringify(d)); for (const k of ['subject', 'amount', 'fmt']) if (c.doc[k]) ck(d[k] === c.doc[k], k + ' ' + d[k]); for (const k of ['qty', 'price']) if (c.doc[k]) ck(+l[k] === c.doc[k], k + ' ' + l[k]); }
      if (F.length) { bad++; console.log('✗', c.t, '→', F.join(' · ').slice(0, 260)); }
    });
    if (errs.length) { bad++; console.log('أخطاء في الصفحة:', errs); }
    console.log(`TOTAL   ${C.length - bad}/${C.length}`);
  } catch (e) { console.error(e); bad++; } finally { if (browser) await browser.close(); srv.close(); process.exitCode = bad ? 1 : 0; }
});
