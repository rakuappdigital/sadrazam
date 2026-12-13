// Şaka penceresi (mektup DEVAM, 1/40) ile ferman kuyruğu çakışması — 12 Aralık 2026.
// Eskiden şaka penceresi açıkken kuyruktaki pencere (ör. Öteki Oda gecesi) üstüne açılıyordu (t_ot'ta yakalandı).
// node t_funny.js [engine]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium';
(async () => {
  const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3' } });
  const G = (f, ...a) => page.evaluate(f, ...a);
  await L.begin(page);
  for (let i = 0; i < 20 && await G(() => _ysModalOpen()); i++) { await G(() => document.querySelectorAll('#ferman-overlay button').forEach(b => b.click())); await page.waitForTimeout(500); }

  // 1) Doğrudan: şaka penceresi açıkken kuyruğa iş girer
  await G(() => { window.__ran = 0; const r = Math.random; Math.random = () => 0; window.__shown = maybeShowFunnyConfirmEasterEgg(() => { window.__proceed = 1; }); Math.random = r; _fermanEnqueue({ kind: 'call', fn: () => { window.__ran = (window.__ran || 0) + 1; window.__funnyOpenAtRun = !!document.getElementById('funny-confirm-overlay'); } }); });
  await page.waitForTimeout(1500);
  const a = await G(() => ({ shown: window.__shown, ran: window.__ran, funny: !!document.getElementById('funny-confirm-overlay'), q: _fermanQueue.length }));
  L.ok(a.shown === true && a.funny, 'şaka penceresi açıldı', a);
  L.ok(a.ran === 0 && a.q === 1, 'şaka penceresi açıkken kuyruktaki pencere AÇILMADI, sırada bekliyor', a);
  await G(() => document.getElementById('funny-confirm-btn').click());
  await page.waitForTimeout(1500);
  const b = await G(() => ({ ran: window.__ran, proceed: window.__proceed, funny: !!document.getElementById('funny-confirm-overlay'), q: _fermanQueue.length, at: window.__funnyOpenAtRun }));
  L.ok(b.proceed === 1 && !b.funny, 'şaka penceresi kapandı, asıl işlem sürdü', b);
  L.ok(b.ran === 1 && b.q === 0 && b.at === false, 'kapandıktan sonra kuyruk bir kez ilerledi', b);

  // 2) Gerçek yol: mektup kartında DEVAM → şaka penceresi; aynı anda kuyruğa bir pencere girer (yerine geçen #oteki-ov: gece takvim koşulu ister)
  const m = await G(() => { const c = allCards.find(x => x.type === 'letter'); if (!c) return null; forcedQueue.unshift({ ...c }); return c.id; });
  await G(() => decide('left')); await page.waitForTimeout(1800);
  const onLetter = await G(() => !!(currentCard && currentCard.type === 'letter'));
  L.ok(!!m && onLetter, 'mektup kartı ekranda', m);
  await G(() => { const r = Math.random; Math.random = () => 0; handleLetterDevam(); Math.random = r; _fermanEnqueue({ kind: 'call', fn: () => { const w = document.createElement('div'); w.id = 'oteki-ov'; w.dataset.funnyOpen = document.getElementById('funny-confirm-overlay') ? '1' : '0'; document.body.appendChild(w); } }); });
  await page.waitForTimeout(1500);
  const c = await G(() => ({ funny: !!document.getElementById('funny-confirm-overlay'), oteki: !!document.getElementById('oteki-ov') }));
  L.ok(c.funny && !c.oteki, 'mektup şakası açıkken Öteki Oda gecesi üstüne açılmadı', c);
  await G(() => document.getElementById('funny-confirm-btn').click());
  let d = null; for (let i = 0; i < 12; i++) { await page.waitForTimeout(400); d = await G(() => ({ funny: !!document.getElementById('funny-confirm-overlay'), oteki: !!document.getElementById('oteki-ov'), fo: document.getElementById('oteki-ov')?.dataset.funnyOpen })); if (d.oteki) break; }
  L.ok(d && !d.funny && d.oteki && d.fo === '0', 'şaka kapanınca kuyruktaki pencere açıldı (tek pencere)', d);
  await G(() => document.getElementById('oteki-ov')?.remove());

  console.log('errs', JSON.stringify(errs));
  L.ok(errs.length === 0, 'sayfa hatası yok', errs);
  const f = L.sum(); await browser.close(); process.exit(f ? 1 : 0);
})();
