// Ana menü (13 Aralık 2026): AL-B kısık altın + Günün Fermanı kartı varken sürüm yazısı mühre binmiyor.
// node t_menu.js [engine] [lang]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
(async () => {
  for (const [w, h] of [[430, 932], [390, 844], [375, 667], [320, 568]]) {
    for (const gf of [true, false]) {
      const ls = { sadrazam_tutorial_done: '1', sadrazam_games_played: gf ? '3' : '0', sadrazam_lang: lang };
      const { browser, page, errs } = await L.open({ engine, w, h, ls });
      await page.waitForTimeout(2200);
      const r = await page.evaluate(() => {
        const cs = (s, p) => { const e = document.querySelector(s); return e ? getComputedStyle(e, p || null) : null; };
        const sc = document.getElementById('intro-screen'); sc.scrollTop = 99999;
        const f = document.getElementById('intro-footer'), rg = document.createRange(); rg.selectNodeContents(f); const vr = rg.getBoundingClientRect();
        const seal = document.querySelector('#gf-peek .gf-seal');
        return { tugra: +cs('#intro-tugra img').opacity, kandil: cs('.kandil').filter, on: cs('.mode-opt.on').color, off: cs('.mode-opt:not(.on)').borderColor,
          market: cs('#btn-akcesystem').borderColor, playBg: cs('#btn-play').backgroundImage, peek: !!document.getElementById('gf-peek'),
          over: seal ? vr.bottom > seal.getBoundingClientRect().top : false, sw: document.documentElement.scrollWidth, iw: innerWidth };
      });
      const tag = `${w}x${h} ${lang} ${gf ? 'ferman' : 'yeni'}`;
      L.ok(Math.abs(r.tugra - 0.45) < 0.01 && r.kandil === 'opacity(0.45)', `${tag}: tuğra ve kandiller yarı saydam`, r);
      L.ok(r.on === 'rgb(243, 222, 154)' && r.off === 'rgba(232, 200, 74, 0.22)' && r.market === 'rgba(232, 200, 74, 0.22)', `${tag}: yalnız seçili sekme parlak`, r);
      L.ok(/linear-gradient/.test(r.playBg), `${tag}: OYNA eskisi gibi altın`, r.playBg);
      L.ok(r.peek === gf, `${tag}: ferman kartı ${gf ? 'var' : 'yok'}`, r);
      L.ok(!r.over, `${tag}: sürüm yazısı mühre binmiyor`, r);
      L.ok(r.sw <= r.iw, `${tag}: yatay taşma yok`, r);
      L.ok(errs.length === 0, `${tag}: sayfa hatası yok`, errs);
      await browser.close();
    }
  }
  process.exit(L.sum() ? 1 : 0);
})();
