// Yerleşim karşılaştırması: eski sürüm (8792) ↔ yeni (8791). Kart ve ana öğelerin kutuları aynı kalmalı.
const PW = require('/Users/mac/Projects/simsar-emlak/node_modules/playwright');
// YZ-B (13 Aralık 2026): ≤340 genişlikte kart yazısı 14,5 px — kart/portre/yazı kutusu dikeyde kayıp uzayabilir (bilinçli).
// Yalnız y ve yükseklik farkı kabul; x ve genişlik aynı olmalı (portrede yükseklik de). Barlar, başlık, eşya kutuları birebir.
const yzOk = (W, k, o, n) => { if (W > 340 || !['card', 'img', 'text'].includes(k)) return false; const A = String(o).split(','), B = String(n).split(','); return A[0] === B[0] && A[2] === B[2] && (k !== 'img' || A[3] === B[3]); };
// MM-2 (16 Aralık 2026): menü düğmesi mum mühür olarak sağ köşeye taşındı → başlık satırı (hrow), yazı (year) ve düğme (menu)
// konumu BİLEREK değişti. Yalnız satırın yüksekliği ve dikey konumu aynı kalmalı; kesilme t_baslik, düğme t_mm'de ölçülür.
const mmOk = (k, o, n) => { if (!['hrow', 'menu', 'year'].includes(k)) return false; if (k === 'menu') return true; const A = String(o).split(','), B = String(n).split(','); return k === 'hrow' ? A[1] === B[1] && A[3] === B[3] : Math.abs(A[1] - B[1]) <= 1; };
const run = async (port, W, H, lang) => {
  const b = await PW.chromium.launch({ args: ['--mute-audio'] }); const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.route(/telemetrydeck/, r => r.abort()); const page = await ctx.newPage();
  await page.addInitScript((lang) => { for (const [k, v] of Object.entries({ sadrazam_sfx: 'off', sadrazam_music: 'off', sadrazam_lang: lang, sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1', sadrazam_season_fx: 'off' })) localStorage.setItem(k, v); let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }, lang);
  await page.goto(`http://localhost:${port}/index.html`); await page.waitForTimeout(8600); await page.waitForFunction(() => !document.getElementById("ls-splash"), null, { timeout: 12000 }).catch(() => {});
  await page.evaluate(() => localStorage.setItem('sadrazam_coach', JSON.stringify(Object.keys(COACH_TIPS))));
  await page.click('#btn-play'); await page.waitForTimeout(800);
  for (let i = 0; i < 40; i++) { const st = await page.evaluate(() => { const g = document.getElementById('game'); if (g && getComputedStyle(g).display !== 'none' && currentCard && !document.getElementById('culus-overlay')) return 'in'; const c = document.querySelector('#culus-overlay button'); if (c && c.getClientRects().length) { c.click(); return 1; } if (document.getElementById('culus-overlay')) { document.getElementById('culus-overlay').click(); return 1; } const V = e => e.getClientRects().length; const sc = [...document.querySelectorAll('.sultan-card')].filter(V); if (sc.length && !sc.some(c => c.classList.contains('selected'))) { sc[0].click(); return 1; } const ac = [...document.querySelectorAll('.advisor-card')].filter(V); if (ac.length && ac.filter(c => c.classList.contains('selected')).length < 2) { ac.filter(c => !c.classList.contains('selected'))[0].click(); return 1; } const bs = [...document.querySelectorAll('.intro-btn.primary, #miras-overlay button')].filter(V); if (bs.length) bs[0].click(); return 1; }); if (st === 'in') break; await page.waitForTimeout(600); }
  await page.waitForTimeout(2500);
  const out = [];
  for (const label of ['Şaban 927 · Kış']) {
    await page.evaluate(() => { document.querySelectorAll('#ferman-overlay button, .ip-box button').forEach(b => b.click()); });
    await page.waitForTimeout(600);
    await page.evaluate(() => { const c = allCards.find(c => c.id === 'koylu_topraktan_kacti') || allCards.find(c => !c.type && !c.arz && c.text.length > 140); forcedQueue.length = 0; forcedQueue.unshift(c); stats.saray = stats['yeniçeri'] = stats.ulema = stats.hazine = 50; updateStatUI(); _ferman = null; try { _renderFermanChip(); } catch (e) {} dealNext(); });
    await page.waitForTimeout(2500);
    out.push(await page.evaluate((label) => { yearLabel.textContent = label; if (typeof _fitYearLabel === 'function') _fitYearLabel();
      const r = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)].join(','); };
      return { id: currentCard.id, chip: !!document.getElementById('ferman-chip')?.getClientRects().length, stats: r('#stats-bar'), track: r('.stat-track'), fate: r('#fate-bar'), hrow: r('#header-row'), menu: r('#game-menu-btn'), year: r('#year-label'), area: r('#card-area'), card: r('#card'), img: r('#card-image'), text: r('#card-text'), items: r('#item-bar'), tabL: r('#swipe-hint-left'), sw: document.documentElement.scrollWidth }; }, label));
  }
  await b.close(); return out;
};
(async () => {
  let diff = 0;
  for (const [W, H] of [[390, 844], [375, 667], [320, 568]]) for (const lang of ['tr', 'en']) {
    const [a, n] = await Promise.all([run(8792, W, H, lang), run(8791, W, H, lang)]);
    for (let i = 0; i < 1; i++) { const d = Object.keys(a[i]).filter(k => String(a[i][k]) !== String(n[i][k]) && !yzOk(W, k, a[i][k], n[i][k]) && !mmOk(k, a[i][k], n[i][k])); if (d.length) diff++; console.log(`${W}x${H} ${lang} ${i ? 'uzun' : 'kısa'} tarih:`, d.length ? 'FARK ' + d.map(k => `${k}: ${a[i][k]} → ${n[i][k]}`).join(' | ') : 'aynı', i === 0 ? `(kart ${n[i].card})` : ''); }
  }
  console.log('fark sayısı', diff);
})();
