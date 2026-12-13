// SD-D (13 Aralık 2026): Görünüm Sade / Ayrıntılı.
// node t_sd.js [engine] [lang]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
const EN = lang === 'en';
const center = (page, sel) => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
const topIs = (page, sel) => page.$eval(sel, e => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const ok = !!t && (t === e || e.contains(t)); if (!ok) console.log('USTTE ' + (t && (t.id || String(t.className && t.className.baseVal != null ? t.className.baseVal : t.className))) + ' / ' + (t && t.closest('[id]') && t.closest('[id]').id) + ' rect ' + [r.x, r.y, r.width, r.height].map(Math.round)); return ok; });
async function calm(page) {
  for (let i = 0; i < 30; i++) {
    const busy = await page.evaluate(() => {
      const vis = (s) => [...document.querySelectorAll(s)].some(e => e.getClientRects().length && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden');
      if (isAnimating || !currentCard) return 'anim';
      return vis('#ferman-overlay:not(.hidden), #coach-overlay:not(.hidden), #yil-sonu, .info-panel-overlay, #divan-oturumu, #sultan-event-overlay:not(.hidden), #katib-overlay') ? 'win' : '';
    });
    if (!busy) return true;
    await L.step(page); await page.waitForTimeout(450);
  }
  return false;
}
// Tahkik'e uygun bir hain adayı kartı aç (büyüteç + Tahkik birlikte)
const dealBoth = (page) => page.evaluate(async () => {
  _tahkikLeft = Math.max(_tahkikLeft, 2); isInvestigating = false;
  const c = allCards.find(x => !x.type && !x.knot_of && TRAITOR_CANDIDATES.includes(x.character) && _tahkikEligible(x) && x !== currentCard);
  if (!c) return null;
  forcedQueue.unshift(c); isAnimating = false; dealNext(); await new Promise(r => setTimeout(r, 700));
  const vis = (id) => { const e = document.getElementById(id); return !!e && !e.classList.contains('hidden'); };
  return { id: currentCard.id, want: c.id, inv: vis('investigate-btn'), tk: vis('tahkik-btn'), both: document.getElementById('card').classList.contains('sd-both'),
    tkDisp: getComputedStyle(document.getElementById('tahkik-btn')).display };
});

(async () => {
  // 1) Bugünkü oyuncu: Ayrıntılı (ekranı değişmez) + sayılar
  {
    const tag = `${engine} ${lang} eski oyuncu`;
    const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_lang: lang } });
    await L.begin(page); await calm(page);
    const r = await page.evaluate(() => ({ v: localStorage.getItem('sadrazam_view'), det: document.getElementById('game').classList.contains('view-detay'),
      nums: [...document.querySelectorAll('#stats-bar .stat')].map(s => [getComputedStyle(s.querySelector('.st-num')).display, s.querySelector('.st-num').textContent]),
      want: [stats.saray, stats['yeniçeri'], stats.ulema, stats.hazine].map(x => String(Math.round(x))) }));
    L.ok(r.v === 'detay' && r.det, `${tag}: varsayılan Ayrıntılı`, r);
    L.ok(r.nums.every((n, i) => n[0] === 'block' && n[1] === r.want[i]), `${tag}: barların altında güncel sayılar`, r);
    const both = await dealBoth(page);
    L.ok(both && both.id === both.want && both.inv && both.tk && !both.both && both.tkDisp !== 'none', `${tag}: Ayrıntılı'da Tahkik ve büyüteç ayrı ayrı (bugünkü gibi)`, both);
    L.ok(errs.length === 0, `${tag}: sayfa hatası yok`, errs);
    await browser.close();
  }
  // 2) Yeni oyuncu: Sade
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const tag = `${w}x${h} ${engine} ${lang} sade`;
    const { browser, page, errs } = await L.open({ engine, w, h, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '0', sadrazam_lang: lang } }); page.on('console', m => { if (/USTTE/.test(m.text())) console.log(m.text()); });
    await L.begin(page); await calm(page);
    let r = await page.evaluate(() => ({ v: localStorage.getItem('sadrazam_view'), sade: document.getElementById('game').classList.contains('view-sade'),
      num: getComputedStyle(document.querySelector('#stats-bar .st-num')).display }));
    L.ok(r.v === 'sade' && r.sade && r.num === 'none', `${tag}: yeni oyuncu Sade başlar, sayı yok`, r);
    // yankı rozeti
    r = await page.evaluate(() => {
      const c = allCards.find(x => x.weight === 1 && !x.type);
      scheduledCards.push({ cardId: c.id, afterCardsPlayed: cardsPlayed + 6 }); updateFateBar();
      const b = document.getElementById('sd-echo'), cd = document.getElementById('card').getBoundingClientRect(), br = b && b.getBoundingClientRect();
      const th = document.querySelector('#fate-bar .fate-thread');
      return { txt: b && b.textContent, vis: !!b && !b.classList.contains('hidden') && getComputedStyle(b).display !== 'none', inCard: br && br.left >= cd.left && br.right <= cd.right && br.top >= cd.top,
        thread: th && getComputedStyle(th).visibility, n: scheduledCards.length };
    });
    L.ok(r.vis && r.inCard && r.txt === (EN ? `${r.n} ${r.n === 1 ? 'ECHO' : 'ECHOES'} ON THE WAY` : `${r.n} YANKI YOLDA`), `${tag}: yankılar kartın köşesinde tek rozet`, r);
    L.ok(r.thread === 'hidden', `${tag}: şeritteki iplikler gizli (yer tutar)`, r);
    L.ok(await topIs(page, '#sd-echo'), `${tag}: yankı rozeti dokunulabilir`);
    let c = await center(page, '#sd-echo'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(600);
    L.ok(await page.evaluate(() => !!document.getElementById('katib-overlay')), `${tag}: yankı rozetine dokununca Kâtibin Notu`);
    await page.evaluate(() => { document.querySelector('#katib-overlay .kn-close')?.click(); });
    await page.waitForTimeout(400); await calm(page);
    // Tahkik + büyüteç tek ikon
    let both = await dealBoth(page);
    L.ok(both && both.id === both.want && both.inv && both.both && both.tkDisp === 'none', `${tag}: Tahkik + büyüteç tek ikon`, both);
    L.ok(await topIs(page, '#investigate-btn'), `${tag}: ikon dokunulabilir`);
    c = await center(page, '#investigate-btn'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(400);
    r = await page.evaluate(() => { const p = document.getElementById('sd-pick'); if (!p) return null; const b = p.getBoundingClientRect(); return { n: p.querySelectorAll('button').length, l: b.left, r: b.right, t: b.top, bt: b.bottom, iw: innerWidth, ih: innerHeight, inv: isInvestigating, txt: p.innerText }; });
    L.ok(r && r.n === 2 && !r.inv, `${tag}: dokununca iki seçenek açılır (Soruştur / Tahkik)`, r);
    L.ok(r && r.l >= 0 && r.r <= r.iw && r.bt <= r.ih, `${tag}: seçim kutusu ekranda`, r);
    await page.screenshot({ path: `/tmp/claude-501/sd_${engine}_${lang}_${w}.png` });
    const tk0 = await page.evaluate(() => _tahkikLeft);
    c = await center(page, '#sd-pick button[data-k="tk"]'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(500);
    r = await page.evaluate(() => ({ left: _tahkikLeft, card: _tahkikCard === currentCard, pick: !!document.getElementById('sd-pick'), both: document.getElementById('card').classList.contains('sd-both') }));
    L.ok(r.left === tk0 - 1 && r.card && !r.pick && !r.both, `${tag}: Tahkik seçilince Tahkik çalışır, ikon tekleşir`, { tk0, ...r });
    await calm(page);
    both = await dealBoth(page);
    c = await center(page, '#investigate-btn'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(400);
    c = await center(page, '#sd-pick button[data-k="inv"]'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(500);
    r = await page.evaluate(() => ({ inv: isInvestigating, left: _tahkikLeft }));
    L.ok(r.inv, `${tag}: Soruştur seçilince soruşturma açılır`, r);
    c = await center(page, '#investigate-btn'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(500);
    L.ok(await page.evaluate(() => !isInvestigating && !document.getElementById('sd-pick')), `${tag}: soruşturmadayken ikon doğrudan geri döner`);
    // dışarı dokununca seçim kapanır
    await calm(page); await dealBoth(page);
    c = await center(page, '#investigate-btn'); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(300);
    await page.mouse.click(10, h - 10); await page.waitForTimeout(300);
    L.ok(await page.evaluate(() => !document.getElementById('sd-pick') && !isInvestigating), `${tag}: dışarı dokununca seçim kapanır, bir şey olmaz`);
    // Sade: ferman rozetinde sayı yok
    L.ok(await page.evaluate(() => { const e = document.querySelector('#ferman-chip em'); return !e || getComputedStyle(e).display === 'none'; }), `${tag}: ferman rozetinde sayı yok`);
    // Ayarlar: Ayrıntılı'ya geç, kalıcı
    await page.evaluate(() => { document.querySelectorAll('#sd-pick').forEach(e => e.remove()); showSettingsOverlay(); });
    await page.waitForTimeout(400);
    const sel = '#sett-view-detay';
    await page.$eval(sel, e => e.scrollIntoView({ block: 'center' }));
    L.ok(await topIs(page, sel), `${tag}: Ayarlar'da Görünüm satırına ulaşılıyor`);
    c = await center(page, sel); await page.mouse.click(c[0], c[1]); await page.waitForTimeout(300);
    r = await page.evaluate(() => ({ v: localStorage.getItem('sadrazam_view'), det: document.getElementById('game').classList.contains('view-detay'),
      act: document.getElementById('sett-view-detay').classList.contains('active'), lbl: document.getElementById('sett-view-sade').textContent + '/' + document.getElementById('sett-view-detay').textContent,
      both: document.getElementById('card').classList.contains('sd-both'), echo: getComputedStyle(document.getElementById('sd-echo')).display, thread: getComputedStyle(document.querySelector('#fate-bar .fate-thread')).visibility }));
    L.ok(r.v === 'detay' && r.det && r.act, `${tag}: Ayarlar'dan Ayrıntılı'ya geçilir ve kaydedilir`, r);
    L.ok(r.lbl === (EN ? 'Simple/Detailed' : 'Sade/Ayrıntılı'), `${tag}: Ayarlar metni doğru dilde`, r.lbl);
    L.ok(!r.both && r.echo === 'none' && r.thread === 'visible', `${tag}: Ayrıntılı'da yankılar şeritte, ikonlar ayrı`, r);
    L.ok(await page.evaluate(() => { const b = document.getElementById('sett-close'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }), `${tag}: Ayarlar KAPAT düğmesine ulaşılıyor`);
    // yalnız Tahkik varken (büyüteç yok) yankı rozeti Tahkik düğmesiyle çakışmaz
    await page.evaluate(() => { document.getElementById('sett-close')?.click(); _setView('sade'); });
    await calm(page);
    const ov = await page.evaluate(async () => {
      _tahkikLeft = Math.max(_tahkikLeft, 2);
      const c = allCards.find(x => !x.type && !x.knot_of && !TRAITOR_CANDIDATES.includes(x.character) && !x.investigate_text && _tahkikEligible(x) && x !== currentCard);
      if (!c) return null;
      if (!scheduledCards.length) scheduledCards.push({ cardId: allCards.find(x => x.weight === 1 && !x.type).id, afterCardsPlayed: cardsPlayed + 6 });
      forcedQueue.unshift(c); isAnimating = false; dealNext(); await new Promise(r => setTimeout(r, 1500));
      const t = document.getElementById('tahkik-btn'), e = document.getElementById('sd-echo');
      const a = t.getBoundingClientRect(), b = e.getBoundingClientRect();
      return { id: currentCard.id, want: c.id, tk: !t.classList.contains('hidden'), echo: !e.classList.contains('hidden') && getComputedStyle(e).display !== 'none',
        overlap: a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom };
    });
    L.ok(ov && ov.id === ov.want && ov.tk && ov.echo && !ov.overlap, `${tag}: yalnız Tahkik varken yankı rozeti onunla çakışmaz`, ov);
    await page.screenshot({ path: `/tmp/claude-501/sd2_${engine}_${lang}_${w}.png` });
    L.ok(errs.length === 0, `${tag}: sayfa hatası yok`, errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
