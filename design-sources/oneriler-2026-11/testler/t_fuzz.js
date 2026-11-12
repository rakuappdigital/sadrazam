// Rastgele gerçek oyun: hata, takılma, 404 (ayar kombinasyonlarıyla)
const L = require('./lib.js');
(async () => {
  const [engine, lang, sfx, mode, w, h] = process.argv.slice(2);
  const ls = { sadrazam_sfx: sfx || 'off', sadrazam_music: 'off', sadrazam_lang: lang || 'tr', sadrazam_akce: '6' };
  if (mode === 'vet') Object.assign(ls, { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' });
  const { browser, page, errs, bad } = await L.open({ engine, ls, w: +w || 390, h: +h || 844 });
  await L.begin(page);
  const lg = await page.evaluate(() => window.LANG);
  const r = await L.playUntil(page, s => s.limit || s.over, 700, 300);
  const st = await page.evaluate(() => ({ cp: cardsPlayed, year, over: isGameOver, limit: !!document.getElementById('free-limit-overlay'), anim: isAnimating, em: _emanet, ot: OtekiOda._state, sw: document.documentElement.scrollWidth, earned: localStorage.getItem('sadrazam_earned_y2') }));
  console.log(JSON.stringify({ engine, lang: lg, sfx, mode, r: { ok: r.ok, last: r.last, stuck: r.stuck, max: r.max }, st: { ...st, ot: { n: st.ot.n, early: st.ot.early, traps: st.ot.traps.length, hist: st.ot.hist } } }));
  console.log('errs', JSON.stringify(errs), 'bad', JSON.stringify(bad.slice(0, 5)));
  await page.screenshot({ path: `out/fuzz_${engine}_${lang}_${mode}.png` });
  await browser.close();
})();
