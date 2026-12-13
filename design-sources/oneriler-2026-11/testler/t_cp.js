// CP-B (13 Aralık 2026): Ferman / Dönem / Arz başlığın altında halkalı yuvarlak rozetler; dokununca ayrıntı.
// node t_cp.js [engine] [lang]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
const EN = lang === 'en';

async function calm(page) {
  for (let i = 0; i < 30; i++) {
    const busy = await page.evaluate(() => {
      const vis = (s) => [...document.querySelectorAll(s)].some(e => e.getClientRects().length && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden');
      if (isAnimating || !currentCard) return 'anim';
      if (vis('#ferman-overlay:not(.hidden), #coach-overlay:not(.hidden), #yil-sonu, .info-panel-overlay, #divan-oturumu, #sultan-event-overlay:not(.hidden)')) return 'win';
      return '';
    });
    if (!busy) return true;
    await L.step(page); await page.waitForTimeout(450);
  }
  return false;
}
const center = (page, sel) => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
const topIs = (page, sel) => page.$eval(sel, e => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const ok = !!t && (t === e || e.contains(t)); if (!ok) console.log('USTTE', t && (t.id || String(t.className && t.className.baseVal != null ? t.className.baseVal : t.className)), t && t.closest('[id]') && t.closest('[id]').id); return ok; });

(async () => {
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const tag = `${w}x${h} ${engine} ${lang}`;
    const { browser, page, errs } = await L.open({ engine, w, h, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_lang: lang } }); page.on('console', m => { if (/USTTE/.test(m.text())) console.log(m.text()); });
    await L.begin(page);
    L.ok(await calm(page), `${tag}: oyun ekranı boş`);
    // Ferman rozeti
    let f = await page.evaluate(() => {
      const c = document.getElementById('ferman-chip'), row = document.getElementById('cp-row');
      const d0 = _ferman && _ferman.demands[0];
      return { inRow: !!c && c.parentNode === row, on: row && row.classList.contains('on'), letter: c && c.querySelector('.cp-b b')?.textContent, em: c && c.querySelector('em')?.textContent,
        t: d0 && d0.t, want: d0 && (d0.t === 'target' || d0.t === 'keep') ? String(Math.round(stats[d0.k])) : null, dash: c && c.querySelector('svg .p')?.getAttribute('stroke-dasharray'),
        frac: d0 && d0.t === 'target' ? Math.min(1, stats[d0.k] / d0.X) : null, aria: c && c.getAttribute('aria-label') };
    });
    L.ok(f.inRow && f.on, `${tag}: ferman rozeti başlığın altındaki satırda`, f);
    L.ok(f.letter === (EN ? 'D' : 'F'), `${tag}: ferman harfi ${EN ? 'D' : 'F'}`, f);
    L.ok(f.want === null || f.em === f.want, `${tag}: rozetteki değer güncel güç değeri`, f);
    L.ok(f.frac === null || Math.abs(parseFloat(f.dash) - f.frac * 100.53) < 0.2, `${tag}: halka ilerlemesi doğru`, f);
    L.ok(/Ferman|Decree/.test(f.aria || ''), `${tag}: erişilebilir ad var`, f.aria);
    // karar sonrası değer güncellenir
    await page.evaluate(() => { const d0 = _ferman.demands[0]; if (d0.t === 'target' || d0.t === 'keep') { stats[d0.k] = Math.max(5, Math.min(95, stats[d0.k] + 7)); } _fermanTrack(); });
    f = await page.evaluate(() => { const c = document.getElementById('ferman-chip'), d0 = _ferman.demands[0]; return { em: c.querySelector('em').textContent, want: (d0.t === 'target' || d0.t === 'keep') ? String(Math.round(stats[d0.k])) : null }; });
    L.ok(f.want === null || f.em === f.want, `${tag}: değer karardan sonra yenilenir`, f);
    // dokun → ferman penceresi
    L.ok(await topIs(page, '#ferman-chip'), `${tag}: ferman rozeti dokunulabilir (üstte bir şey yok)`);
    let c = await center(page, '#ferman-chip'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(700);
    L.ok(await page.evaluate(() => !!document.querySelector('#ferman-overlay:not(.hidden)') || !!document.querySelector('.ferman-overlay, [id^=ferman-ov]')), `${tag}: dokununca ferman penceresi açılır`);
    await calm(page);
    // Arz rozeti
    const arz = await page.evaluate(async () => {
      const c = allCards.find(x => x.arz === true && !x.type); forcedQueue.unshift(c); isAnimating = false; dealNext();
      await new Promise(r => setTimeout(r, 600));
      const a = document.getElementById('arz-chip'), row = document.getElementById('cp-row');
      return { id: currentCard.id, want: c.id, inRow: a && a.parentNode === row, hidden: a && a.classList.contains('hidden'), vis: a && a.getClientRects().length > 0,
        letter: a && a.querySelector('.cp-b b')?.textContent, em: a && a.querySelector('em')?.textContent, pct: Math.round(_arzChance() * 100) };
    });
    if (arz.id === arz.want) {
      L.ok(arz.inRow && !arz.hidden && arz.vis, `${tag}: Arz kartında rozet satırda görünür`, arz);
      L.ok(arz.letter === (EN ? 'P' : 'A') && arz.em === (EN ? `${arz.pct}%` : `%${arz.pct}`), `${tag}: Arz harfi ve yüzdesi`, arz);
      L.ok(await topIs(page, '#arz-chip'), `${tag}: Arz rozeti dokunulabilir`);
      c = await center(page, '#arz-chip'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(400);
      L.ok(await page.evaluate(() => /ARZ|PETITION/.test(document.getElementById('notice-strip')?.innerText || '') || [...document.querySelectorAll('.cag-toast')].some(e => /ARZ|PETITION/.test(e.innerText))), `${tag}: Arz rozetine dokununca açıklama`);
      // Arz olmayan karta geçince gizlenir
      const gone = await page.evaluate(async () => {
        const c = allCards.find(x => !x.arz && !x.type && x.left_effects && !x.knot_of && x.character !== '1-sultan' && !x.min_year); forcedQueue.unshift(c); isAnimating = false; dealNext();
        await new Promise(r => setTimeout(r, 600)); const a = document.getElementById('arz-chip'); return { id: currentCard.id, want: c.id, hidden: !a || a.classList.contains('hidden') || !a.getClientRects().length };
      });
      L.ok(gone.id !== gone.want || gone.hidden, `${tag}: Arz olmayan kartta Arz rozeti yok`, gone);
    } else L.ok(false, `${tag}: Arz kartı açılamadı`, arz);
    await calm(page);
    // Dönem rozeti (III. Murad sayacı; test için geçici)
    const era = await page.evaluate(() => {
      const keep = selectedSultan; window.__keepSultan = keep;
      selectedSultan = Object.assign({}, keep || {}, { id: 'murad3' }); _eraState.m = 85; _renderEraChip();
      const e = document.getElementById('era-chip'), row = document.getElementById('cp-row'), fc = document.getElementById('ferman-chip');
      const r = { inRow: e && e.parentNode === row, after: !!fc && fc.nextElementSibling === e, letter: e && e.querySelector('.cp-b b')?.textContent, em: e && e.querySelector('em')?.textContent, hot: e && e.querySelector('.cp-b').classList.contains('hot') };
      return r;
    });
    L.ok(era.inRow && era.after && era.letter === (EN ? 'E' : 'D') && era.em === '85' && era.hot, `${tag}: dönem rozeti fermanın yanında, sıcak (85)`, era);
    L.ok(await topIs(page, '#era-chip'), `${tag}: dönem rozeti dokunulabilir`);
    c = await center(page, '#era-chip'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(400);
    L.ok(await page.evaluate(() => /85/.test(document.getElementById('notice-strip')?.innerText || '')), `${tag}: dönem rozetine dokununca ayrıntı`);
    await page.screenshot({ path: `/tmp/claude-501/cp_${engine}_${lang}_${w}.png` });
    // rozetler üst üste binmiyor, ekranda
    const geo = await page.evaluate(() => [...document.querySelectorAll('#cp-row > *')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)]; }));
    const overlap = geo.some((a, i) => geo.some((b, j) => i < j && a[0] < b[1] && b[0] < a[1]));
    L.ok(!overlap && geo.every(g => g[0] >= 0 && g[1] <= w), `${tag}: rozetler ayrık ve ekranda`, geo);
    // dönem kalkınca satır yine düzgün
    await page.evaluate(() => { selectedSultan = window.__keepSultan; _renderEraChip(); });
    L.ok(await page.evaluate(() => !document.getElementById('era-chip') && document.getElementById('cp-row').classList.contains('on')), `${tag}: dönem kalkınca satırda yalnız ferman kalır`);
    // dokunuş ayrıntısı öteki bildirimleri kaybetmez
    const nq = await page.evaluate(() => { _notifyFlush(); _notify('AAA-bir', 3000); _notify('BBB-iki', 3000); _notifyTap('TAP-ayrinti', 2000);
      const cur = _nCur && _nCur.html, q = _NQ.map(x => x.html); return { cur, q, strip: document.querySelector('#notice-strip .ns-body').innerHTML }; });
    L.ok(nq.cur === 'TAP-ayrinti' && nq.strip === 'TAP-ayrinti' && nq.q[0] === 'AAA-bir' && nq.q[1] === 'BBB-iki', `${tag}: dokunuş ayrıntısı hemen gösterilir, öteki bildirimler sırada kalır`, nq);
    L.ok(errs.length === 0, `${tag}: sayfa hatası yok`, errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
