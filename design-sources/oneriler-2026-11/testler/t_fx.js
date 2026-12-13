// FX-B (13 Aralık 2026): karar verilince barda önce taralı dilim (artış yeşil / düşüş kırmızı), sonra yeni değere kayar.
// node t_fx.js [engine] [lang]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
const MAP = { saray: 'saray', 'yeniçeri': 'yeniceri', ulema: 'ulema', hazine: 'hazine' };

async function calm(page) {
  for (let i = 0; i < 30; i++) {
    const ok = await page.evaluate(() => {
      if (isAnimating || !currentCard || currentCard.type || document.getElementById('card').classList.contains('no-swipe')) return false;
      const c = document.getElementById('card').getBoundingClientRect();
      const e = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2);
      return !!(e && e.closest('#card'));
    });
    if (ok) return true;
    await L.step(page); await page.waitForTimeout(500);
  }
  return false;
}
async function swipe(page, dir) {
  const c = await page.$eval('#card', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await page.mouse.move(c[0], c[1]); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(c[0] + (dir === 'right' ? 1 : -1) * i * 30, c[1]);
  await page.mouse.up();
}

(async () => {
  for (const [w, h, reduced] of [[390, 844, false], [320, 568, false], [390, 844, true]]) {
    const tag = `${w}x${h} ${engine} ${lang}${reduced ? ' hareketi-azalt' : ''}`;
    const { browser, page, errs } = await L.open({ engine, w, h, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_lang: lang } });
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
    await L.begin(page);
    let checked = 0, good = 0;
    const bad = [];
    for (let round = 0; round < 6 && checked < 3; round++) {
      if (!(await calm(page))) continue;
      const before = await page.evaluate(() => ({ saray: stats.saray, 'yeniçeri': stats['yeniçeri'], ulema: stats.ulema, hazine: stats.hazine, cp: cardsPlayed }));
      await swipe(page, round % 2 ? 'right' : 'left');
      await page.waitForFunction((c0) => cardsPlayed !== c0, before.cp, { timeout: 2500, polling: 30 }).catch(() => {});
      await page.waitForTimeout(120);
      const mid = await page.evaluate((MAP) => {
        const o = {};
        for (const [k, id] of Object.entries(MAP)) {
          const g = document.querySelector(`.stat[data-stat="${id}"] .fx-ghost`);
          o[k] = { v: stats[k], g: g ? { cls: g.className, l: parseFloat(g.style.left), w: parseFloat(g.style.width), op: +getComputedStyle(g).opacity, disp: getComputedStyle(g).display } : null };
        }
        return { o, cp: cardsPlayed };
      }, MAP);
      if (mid.cp === before.cp) continue; // karar gerçekleşmedi (özel kart) — sayma
      checked++;
      let ok = true;
      for (const k of Object.keys(MAP)) {
        const d = Math.round(mid.o[k].v) - Math.round(before[k]), g = mid.o[k].g;
        if (reduced) { if (g && g.disp !== 'none') { ok = false; bad.push({ k, d, g, why: 'reduced' }); } continue; }
        if (!d) { if (g) { ok = false; bad.push({ k, d, g, why: 'değişmedi ama dilim var' }); } continue; }
        const lo = Math.min(before[k], mid.o[k].v);
        if (!g || !g.cls.includes(d > 0 ? ' p' : ' m') || Math.abs(g.l - Math.max(0, lo)) > 1 || Math.abs(g.w - Math.max(2, Math.abs(d))) > 1.5) { ok = false; bad.push({ k, d, before: before[k], after: mid.o[k].v, g }); }
      }
      if (ok) good++;
      await page.waitForTimeout(1900);
      const after = await page.evaluate((MAP) => Object.entries(MAP).map(([k, id]) => ({ k, g: !!document.querySelector(`.stat[data-stat="${id}"] .fx-ghost`), w: parseFloat(document.getElementById('fill-' + id).style.width), v: stats[k] })), MAP);
      if (after.some(a => a.g)) bad.push({ why: 'dilim 2 sn sonra hâlâ duruyor', after });
      if (after.some(a => Math.abs(a.w - a.v) > 0.01)) bad.push({ why: 'bar son değerde değil', after });
    }
    L.ok(checked >= 2, `${tag}: en az 2 karar ölçüldü (${checked})`);
    L.ok(good === checked && bad.length === 0, `${tag}: ${reduced ? 'dilim gösterilmez' : 'değişen her güçte doğru renk ve konumda dilim, sonra temizlenir'}`, bad.slice(0, 3));
    // karar dışı güncelleme: dilim yok
    await page.waitForTimeout(1500);
    await page.evaluate(() => { stats.ulema = Math.max(5, stats.ulema - 12); updateStatUI(); });
    await page.waitForTimeout(150);
    L.ok(await page.evaluate(() => !document.querySelector('.fx-ghost')), `${tag}: karar dışı değişimde dilim yok`);
    L.ok(errs.length === 0, `${tag}: sayfa hatası yok`, errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
