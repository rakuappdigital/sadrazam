// last_exit ölçümü (2 Aralık 2026): kararda konum cihaza yazılır, sonraki oturumda bir kez gönderilir.
const L = require('./lib.js');
(async () => {
  const { browser, ctx, page, errs } = await L.open({ ls: { sadrazam_an_test: '1' } });
  const sent = [];
  await ctx.route(/telemetrydeck/, async r => { try { JSON.parse(r.request().postData() || '[]').forEach(e => sent.push(e)); } catch (e) {} await r.fulfill({ status: 200, body: '{}' }); });
  await L.begin(page);
  for (let i = 0; i < 6; i++) { await L.step(page); await page.waitForTimeout(450); }
  const last = await page.evaluate(() => ({ l: JSON.parse(localStorage.getItem('sadrazam_an_last') || 'null'), cp: cardsPlayed }));
  L.ok(last.l && last.l.cp >= 1 && last.l.year === 1, 'kararda konum cihaza yazıldı', last);
  await page.reload(); await page.waitForTimeout(9000); await L.splashGone(page);
  await page.evaluate(() => Analytics.flush(false)); await page.waitForTimeout(1500);
  const le = sent.filter(e => e.type === 'last_exit');
  L.ok(le.length === 1 && le[0].payload.cp === String(last.l.cp) && le[0].payload.alive === '1', 'yeni oturumda last_exit gönderildi (cp + kayıt var)', le.map(e => e.payload));
  const left = await page.evaluate(() => localStorage.getItem('sadrazam_an_last'));
  L.ok(left === null, 'gönderilince anahtar silindi');
  await page.reload(); await page.waitForTimeout(9000); await L.splashGone(page); await page.evaluate(() => Analytics.flush(false)); await page.waitForTimeout(1500);
  L.ok(sent.filter(e => e.type === 'last_exit').length === 1, 'kart oynanmadan açılan oturumda tekrar gönderilmez');
  L.ok(!errs.length, 'hata yok', errs);
  await browser.close(); process.exit(L.sum() ? 1 : 0);
})();
