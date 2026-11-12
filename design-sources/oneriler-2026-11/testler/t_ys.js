const L = require('./lib.js');
(async () => {
  const [engine, lang] = process.argv.slice(2);
  const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_lang: lang || 'tr', sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' } });
  const G = (f, ...a) => page.evaluate(f, ...a);
  await G(() => _setFullVersionUnlocked(true));
  await L.begin(page);
  await L.playUntil(page, s => s.cp >= 4, 40);
  await G(() => { year = 2; advanceYear(); });
  let txt = null; for (let i = 0; i < 20 && !txt; i++) { await page.waitForTimeout(400); txt = await G(() => document.getElementById('yil-sonu')?.innerText || null); }
  await page.waitForTimeout(1500); await page.screenshot({ path: `out/ys2_${engine}_${lang}.png` });
  const st = await G(() => ({ year, c: _cosmGet(), badge: document.querySelector('#kf-badge img').getAttribute('src'), earned: _earnedNow }));
  L.ok(!!txt && /İKİ YIL|TWO YEARS/i.test(txt), 'Yıl Sonu ekranında ödül satırı var', txt);
  L.ok(st.year === 3 && st.c.kaftanOwn.includes('zumrut') && /zumrut/.test(st.badge), 'kaftan verildi, köşede hemen göründü', st);
  // ikinci kez verilmez
  await G(() => { document.querySelectorAll('#yil-sonu button').forEach(b => b.click()); });
  const again = await G(() => { const it = { endedYear: 2, stations: [] }; _earnY2(it); return it.stations.length; });
  L.ok(again === 0, 'ödül ikinci kez verilmiyor');
  console.log('errs', JSON.stringify(errs)); L.sum(); await browser.close();
})();
