// MM-2 menü düğmesi "mum mühür" (16 Aralık 2026): #header-wrap içinde, kaftan köşesinin sağdaki eşi.
// Her genişlik × dil: düğme yuvarlak ve ekranda, gerçek dokunuş düğmeye düşer ve menüyü açar, Devam Et kapatır,
// en uzun ay adında bile başlığa / kaftana / güç barlarına binmez, kaftan ile aynı yatay bantta, sayfa hatası yok.
// node t_mm.js [engine] [port]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', port = +(process.argv[3] || 8791);
(async () => {
  for (const lang of ['tr', 'en']) for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    const tag = `${lang} ${w}x${h}`;
    const { browser, page, errs } = await L.open({ engine, w, h, port, ls: { sadrazam_lang: lang, sadrazam_tutorial_done: '1', sadrazam_games_played: '3' } });
    await L.begin(page);
    // açılıştaki ferman / ipucu pencerelerini kapat (yoksa haklı olarak düğmenin üstündeler)
    for (let i = 0; i < 6; i++) { const any = await page.evaluate(() => { const o = document.querySelector('#ferman-overlay:not(.hidden), .ip-box'); if (!o) return false; o.querySelectorAll('button').forEach(b => b.click()); return true; }); if (!any) break; await page.waitForTimeout(700); }
    // en uzun başlığı bul
    const g = await page.evaluate(() => {
      let worst = null, wl = 0;
      for (let m = 0; m < 12; m++) { hicriMonth = m; updateYearLabel(); const t = yearLabel.textContent.length; if (t > wl) { wl = t; worst = m; } }
      hicriMonth = worst; updateYearLabel(); try { _fitYearLabel(); } catch (e) {}
      const R = (s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
      const y = document.getElementById('year-label'); const rg = document.createRange(); rg.selectNodeContents(y); const tb = rg.getBoundingClientRect();
      const btn = document.getElementById('game-menu-btn'); const cs = getComputedStyle(btn);
      return { btn: R('#game-menu-btn'), kf: R('#kf-badge'), year: { l: tb.left, r: tb.right, t: tb.top, b: tb.bottom }, stats: R('#stats-bar'), inWrap: btn.parentElement.id, radius: cs.borderRadius, vw: innerWidth, title: y.textContent };
    });
    const b = g.btn, k = g.kf;
    L.ok(!!b && g.inWrap === 'header-wrap' && g.radius === '50%', `${tag}: düğme #header-wrap içinde, yuvarlak`, g);
    L.ok(b && b.l >= 0 && b.r <= g.vw && b.t >= 0 && b.w >= 38, `${tag}: düğme ekranın içinde, en az 38px`, b);
    L.ok(b && k && Math.abs((g.vw - b.r) - k.l) <= 3 && Math.abs((b.t + b.h / 2) - (k.t + k.h / 2)) <= 3, `${tag}: kaftanın aynası (kenar boşluğu ve dikey orta aynı)`, { kfL: k && k.l, btnR: b && g.vw - b.r });
    L.ok(b && g.year.r <= b.l - 4, `${tag}: en uzun başlık ("${g.title}") düğmeye binmiyor`, { yearR: g.year.r, btnL: b && b.l });
    L.ok(b && k && k.r <= g.year.l, `${tag}: başlık kaftana binmiyor`, { kfR: k && k.r, yearL: g.year.l });
    L.ok(b && g.stats && b.t >= g.stats.b - 0.5, `${tag}: düğme güç barlarına binmiyor`, { btnT: b && b.t, statsB: g.stats && g.stats.b });
    // gerçek dokunuş
    const cx = b.l + b.w / 2, cy = b.t + b.h / 2;
    const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest('#game-menu-btn'); }, [cx, cy]);
    L.ok(hit, `${tag}: düğmenin ortası düğmenin kendisi (üstünde başka öğe yok)`);
    await page.mouse.click(cx, cy); await page.waitForTimeout(600);
    const open = await page.evaluate(() => !!document.getElementById('game-menu-overlay'));
    L.ok(open, `${tag}: dokununca oyun menüsü açılıyor`);
    await page.evaluate(() => document.getElementById('gm-resume')?.click()); await page.waitForTimeout(700);
    const closed = await page.evaluate(() => !document.getElementById('game-menu-overlay'));
    L.ok(closed, `${tag}: Devam Et menüyü kapatıyor`);
    L.ok(errs.length === 0, `${tag}: sayfa hatası yok`, errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
