// Başlık (ay · yıl · mevsim) hiçbir ayda "…" ile kesilmemeli; yeni oyuncu ilk yılında yıl çubuğu (#year-prog) YOK (16 Aralık 2026).
// Eski _fitYearLabel 1 px payla ölçüyordu: 320 EN'de "Jumada I 927 · Winter" vb. 3 ay kesikti (eski kodda kırmızı).
// node t_baslik.js [engine] [port]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', port = +(process.argv[3] || 8791);
(async () => {
  for (const lang of ['tr', 'en']) for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    const { browser, page, errs } = await L.open({ engine, w, h, port, ls: { sadrazam_lang: lang, sadrazam_tutorial_done: '1', sadrazam_games_played: '3' } });
    await L.begin(page);
    const out = await page.evaluate(() => { const r = [];
      for (let m = 0; m < 12; m++) { hicriMonth = m; updateYearLabel(); try { _fitYearLabel(); } catch (e) {}
        const y = document.getElementById('year-label'); const rg = document.createRange(); rg.selectNodeContents(y);
        if (rg.getBoundingClientRect().width > y.getBoundingClientRect().width + 0.01) r.push(y.textContent); }
      return r; });
    L.ok(out.length === 0, `${lang} ${w}x${h}: 12 ayın hiçbirinde başlık kesik değil`, out);
    L.ok(errs.length === 0, `${lang} ${w}x${h}: sayfa hatası yok`, errs);
    await browser.close();
  }
  // yeni oyuncu ilk yılı: yıl çubuğu çizilmiyor, 18. kart bildirimi mantığı duruyor
  {
    const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, port, ls: { sadrazam_lang: 'tr', sadrazam_games_played: '0' } });
    await L.begin(page);
    for (let i = 0; i < 4; i++) { await L.step(page); await page.waitForTimeout(800); }
    const r = await page.evaluate(() => ({ nux: typeof _nuxGame !== 'undefined' && _nuxGame, y1: document.getElementById('game').classList.contains('nux-y1'), yp: !!document.getElementById('year-prog') }));
    L.ok(r.nux && r.y1 && !r.yp, 'yeni oyuncunun 1. yılında yıl çubuğu yok', r);
    L.ok(errs.length === 0, 'sayfa hatası yok (yeni oyuncu)', errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
