// Yakın tekrar ölçümü (5 Aralık 2026): N saltanat oynanır, aynı kartın 30 kart içinde yeniden gelmesi sayılır.
// node t_repeat.js [engine] [saltanat] [port]
const L = require('./lib.js');
const [engine, nGames, port] = process.argv.slice(2);
(async () => {
  let reps = [], total = 0, ram = 0;
  for (let g = 0; g < (+nGames || 3); g++) {
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' }, port });
    await page.evaluate(() => { window.__log = []; const o = getNextCard; getNextCard = function () { const c = o.apply(this, arguments); if (c) window.__log.push([cardsPlayed, c.id]); return c; }; });
    await L.begin(page);
    await L.playUntil(page, s => s.limit || s.over, 700, 250);
    const log = await page.evaluate(() => window.__log);
    const last = {};
    for (const [cp, id] of log) { if (last[id] !== undefined && cp - last[id] < 30) reps.push(id + '@' + last[id] + '→' + cp); last[id] = cp; if (id === 'ramazan_ayi_1') ram++; }
    total += log.length;
    if (errs.length) console.log('errs', errs);
    await browser.close();
  }
  console.log(JSON.stringify({ engine: engine || 'chromium', kart: total, yakinTekrar: reps.length, ramazan: ram, ornek: reps.slice(0, 8) }));
})();
