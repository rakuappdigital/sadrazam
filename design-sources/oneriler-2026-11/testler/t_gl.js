// GL-B güç açıklamaları (13 Aralık 2026): bara/Sıhhat satırına dokun → #stat-gloss; düşük bar → takviye (G-A) aynen.
// node t_gl.js [engine] [lang]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
const SHOT = '/tmp/claude-501/gl_';

// Oyun ekranında hiçbir pencere açık değil ve dokunulabilir normal bir kart var
async function calm(page) {
  for (let i = 0; i < 30; i++) {
    const busy = await page.evaluate(() => {
      const vis = (s) => [...document.querySelectorAll(s)].some(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none');
      if (isAnimating) return 'anim';
      if (vis('#ferman-overlay:not(.hidden), #coach-overlay:not(.hidden), #yil-sonu, .info-panel-overlay, #item-unlock-overlay:not(.hidden), #divan-oturumu, #sultan-event-overlay:not(.hidden), #curse-overlay:not(.hidden)')) return 'win';
      // tepedeki eleman gerçekten bar mı (görünmez bir pencere örtmesin)
      const s = document.querySelector('.stat[data-stat="saray"]').getBoundingClientRect();
      const e = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
      return e && e.closest('#stats-bar') ? '' : 'covered';
    });
    if (!busy) return true;
    await L.step(page); await page.waitForTimeout(500);
  }
  return false;
}

(async () => {
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const { browser, page, errs } = await L.open({ engine, w, h, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_lang: lang } });
    await L.begin(page);
    L.ok(await calm(page), `${w} ${lang}: oyun ekranı boş`);
    const tap = async (sel) => { const b = await page.$eval(sel, e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await page.mouse.click(b[0], b[1]); await page.waitForTimeout(350); };
    const G = () => page.evaluate(() => { const g = document.getElementById('stat-gloss'); if (!g) return null; const r = g.getBoundingClientRect(); return { k: g.dataset.k, cls: g.className, l: r.left, r: r.right, t: r.top, b: r.bottom, iw: innerWidth, ih: innerHeight, txt: g.innerText }; });

    // her güç
    for (const k of ['saray', 'yeniceri', 'ulema', 'hazine']) {
      await tap(`.stat[data-stat="${k}"]`);
      const g = await G();
      L.ok(g && g.k === k, `${w} ${lang}: ${k} → açıklama açılır`, g);
      L.ok(g && g.l >= 0 && g.r <= g.iw && g.b <= g.ih && g.t >= 0, `${w} ${lang}: ${k} kutusu ekranda`, g);
      L.ok(g && /0'a düşmek|Falling to 0/.test(g.txt) && /DÜŞERSE|IF IT FALLS/.test(g.txt) && /TAŞARSA|IF IT OVERFLOWS/.test(g.txt), `${w} ${lang}: ${k} satırları tam`, g && g.txt);
      if (k === 'yeniceri') await page.screenshot({ path: `${SHOT}${engine}_${lang}_${w}_ordu.png` });
    }
    // dil sızıntısı
    const g4 = await G();
    L.ok(g4 && (lang === 'en' ? !/[ğışçöüİ]|Saltanat/.test(g4.txt) : /Hazine|HAZİNE/.test(g4.txt)), `${w} ${lang}: doğru dil`, g4 && g4.txt);
    // aynı bara ikinci dokunuş kapatır
    await tap('.stat[data-stat="hazine"]');
    L.ok(!(await G()), `${w} ${lang}: aynı bara ikinci dokunuş kapatır`);
    // Sıhhat: yukarı açılır, toparlanma satırı, "0'a/100'e" satırı yok
    await tap('#health-bar-row');
    const hs = await G();
    L.ok(hs && hs.k === 'saglik' && /TOPARLANIR|RECOVERY/.test(hs.txt) && !/TAŞARSA|OVERFLOWS|0'a düşmek|Falling to 0/.test(hs.txt), `${w} ${lang}: Sıhhat açıklaması (toparlanma)`, hs);
    L.ok(hs && hs.t >= 0 && hs.b <= hs.ih && hs.l >= 0 && hs.r <= hs.iw, `${w} ${lang}: Sıhhat kutusu ekranda`, hs);
    await page.screenshot({ path: `${SHOT}${engine}_${lang}_${w}_saglik.png` });
    // karta dokunup kaydırınca kapanır ve oyun normal ilerler
    const cp0 = await page.evaluate(() => cardsPlayed);
    const c = await page.$eval('#card', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await page.mouse.move(c[0], c[1]); await page.mouse.down();
    L.ok(!(await G()), `${w} ${lang}: karta dokununca kutu kapanır`);
    for (let i = 1; i <= 8; i++) await page.mouse.move(c[0] + i * 25, c[1]);
    await page.mouse.up(); await page.waitForTimeout(1200);
    L.ok(await page.evaluate((c0) => cardsPlayed > c0 || !!document.querySelector('#ferman-overlay:not(.hidden), #yil-sonu, .info-panel-overlay'), cp0), `${w} ${lang}: kaydırma normal çalışıyor`);
    // düşük bar: takviye (G-A) açılır, açıklama açılmaz
    await calm(page);
    await page.evaluate(() => { stats.hazine = 10; updateStatUI(); });
    await page.waitForTimeout(300);
    L.ok(await page.evaluate(() => document.querySelector('.stat[data-stat="hazine"]').classList.contains('boostable')), `${w} ${lang}: hazine 10 → takviyeye açık`);
    await tap('.stat[data-stat="hazine"]');
    const bo = await page.evaluate(() => ({ boost: !!document.getElementById('boost-overlay'), gloss: !!document.getElementById('stat-gloss') }));
    L.ok(bo.boost && !bo.gloss, `${w} ${lang}: düşük bar → takviye penceresi (açıklama değil)`, bo);
    await page.screenshot({ path: `${SHOT}${engine}_${lang}_${w}_boost.png` });
    // etiket: düşük barda "+" ötekilerinde "i"
    const lab = await page.evaluate(() => ['saray', 'hazine'].map(k => getComputedStyle(document.querySelector(`.stat[data-stat="${k}"] .stat-label`), '::after').content));
    L.ok(lab[0] === '"i"' && lab[1] === '"+"', `${w} ${lang}: etikette (i), takviyede (+)`, lab);
    // etiketler taşmıyor
    const ov = await page.evaluate(() => [...document.querySelectorAll('#stats-bar .stat')].map(s => { const l = s.querySelector('.stat-label'); return l.scrollWidth - s.clientWidth; }));
    L.ok(ov.every(x => x <= 0), `${w} ${lang}: etiketler bara sığıyor`, ov);
    L.ok(errs.length === 0, `${w} ${lang}: sayfa hatası yok`, errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
