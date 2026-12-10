// Divan Oturumu atlanmıyor (10 Aralık 2026). node t_divan.js [engine]   (PORT=8793 ile eski sürüm)
// Hata: yılın 12. kartı mektup/olay/pazarlık/şans kartı olunca cardsPlayed decide() dışında artıyor, "tam 12. kart"
// kontrolü hiç çalışmıyor → o yıl Divan Oturumu gelmiyordu.
const L = require('./lib.js');
const engine = process.argv[2];
const closeFerman = async (page) => { for (let i = 0; i < 10 && await page.evaluate(() => !!document.getElementById('ferman-overlay')); i++) { await page.evaluate(() => document.querySelectorAll('#ferman-overlay button').forEach(b => b.click())); await page.waitForTimeout(600); } };
const ready = async (page) => { for (let i = 0; i < 30; i++) { if (await page.evaluate(() => !isAnimating && currentCard && !document.getElementById('ferman-overlay') && !document.getElementById('yil-sonu'))) return true; await page.waitForTimeout(250); } return false; };
const LETTER = { id: 'test_mektup', type: 'letter', character: '1-sultan', character_name: 'Sultan', character_name_en: 'Sultan', text: 'test', text_en: 'test', right_effects: {}, left_effects: {}, right_flags_set: [], left_flags_set: [], required_flags: [], excluded_flags: [], weight: 1, min_year: 1 };
(async () => {
  for (const at of [12, 13]) { // 12. kart mektup (eskiden atlanıyordu) · 13. kart mektup (eskiden de çalışıyordu)
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '4', sadrazam_lang: 'tr' } });
    await L.begin(page); await closeFerman(page); await ready(page);
    const log = await page.evaluate(([at, LETTER]) => {
      window.__ids = []; const o = getNextCard; getNextCard = function () { const c = o.apply(this, arguments); if (c) window.__ids.push((cardsPlayed + 1) + ':' + c.id); return c; };
      cardsPlayed = at - 2; _divanYear = 0; forcedQueue.length = 0; forcedQueue.push({ ...LETTER }); // sıradaki kart (at.) mektup
      return cardsPlayed;
    }, [at, LETTER]);
    // şu anki kartı oyna → at. kart mektup gelir
    await page.evaluate(() => decide('right')); await page.waitForTimeout(1400); await closeFerman(page);
    let st = await page.evaluate(() => ({ id: currentCard && currentCard.id, cp: cardsPlayed, t: currentCard && currentCard.type }));
    L.ok(st.id === 'test_mektup', `${at}. kart mektup olarak geldi`, st);
    await page.evaluate(() => handleLetterDevam()); await page.waitForTimeout(1400); await closeFerman(page); await ready(page);
    // birkaç normal kart oyna, Divan Oturumu bu yıl gelmeli
    let dv = null;
    for (let i = 0; i < 14 && !dv; i++) {
      dv = await page.evaluate(() => (window.__ids.find(x => /divan_oturumu_/.test(x)) || null));
      if (dv) break;
      await L.step(page); await page.waitForTimeout(900); await closeFerman(page);
    }
    const fin = await page.evaluate(() => ({ ids: window.__ids.slice(), year, cp: cardsPlayed, dy: _divanYear }));
    L.ok(!!dv && fin.dy === 1, `${at}. kart mektup olunca Divan Oturumu yine geldi (bu yıl)`, fin);
    const n = parseInt((dv || '0').split(':')[0], 10);
    L.ok(n >= 13 && n <= 17, `Divan Oturumu 13–17. kartta (önünde kuyrukta kart olabilir) (${n})`, fin.ids);
    L.ok(!errs.length, `hata yok (${at})`, errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
