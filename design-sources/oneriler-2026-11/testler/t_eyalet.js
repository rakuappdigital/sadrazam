// Yıl sonunda dağıtılan Eyalet Divanı / Dönüm Noktası penceresi, Yıl Sonu / 2. yıl sınırı (Hüküm Fermanı özeti) ile
// çakışmamalı ve saltanat bitince ana menüde açık kalmamalı (13 Aralık 2026, t_sa'da yakalandı: eyalet penceresi menüde
// OYNA'yı örtüyordu). node t_eyalet.js [engine] [port]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', port = +(process.argv[3] || 8791);
const OV = '#eyalet-overlay, #donum-overlay';
// Rastgele ölüm testi bozmasın: güçleri ortada tut
const keep = (page) => page.evaluate(() => { ['saray', 'yeniçeri', 'ulema', 'hazine'].forEach(k => { stats[k] = 50; }); if (typeof health === 'number') health = Math.max(health, 80); if (typeof sultanSabir === 'number') sultanSabir = Math.max(sultanSabir, 60); });
// Yalnız pencereleri kapat (karar verme); özel kart gelirse normal karta kadar o kartı geç ama yıl sınırını aşma
async function settle(page) {
  const G = (f, ...a) => page.evaluate(f, ...a);
  // otomatik oyuncu rastgele bir bedelli düğmeye basıp Market'i açmış olabilir: kapat (gerçek oyuncu kapatır)
  const mk = await G(() => { const v = !!document.querySelector('#akce-screen.visible'); if (v) document.getElementById('akce-x').click(); return v; });
  if (mk) console.log('not: otomatik oyunda açılmış Market kapatıldı');
  for (let i = 0; i < 30; i++) {
    const st = await G(() => ({ anim: isAnimating, modal: _ysModalOpen() || !!document.querySelector('#coach-overlay, .info-panel-overlay, #katib-overlay'), cur: !!currentCard, type: currentCard && currentCard.type, letter: currentCard && currentCard.character === '1-sultan' }));
    if (!st.anim && !st.modal && st.cur && !st.type && !st.letter) return;
    if (st.modal) { await G(() => { const b = [...document.querySelectorAll('#coach-overlay button, .info-panel-overlay button, #katib-overlay .kn-close, #yil-sonu button, #ferman-overlay .fm-btn')].filter(b => b.getClientRects().length && !/akçe|akce|reklam/i.test(b.textContent) && !b.classList.contains('fm-af')).pop(); b && b.click(); }); }
    await page.waitForTimeout(400);
  }
}
(async () => {
  for (const kind of ['eyalet_trigger', 'donum']) {
    const { browser, page, errs } = await L.open({ engine, port, ls: { sadrazam_lang: 'tr', sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await L.begin(page);
    // 2. yılın son kararına kadar oyna
    const r = await L.playUntil(page, async s => { await keep(page); return s.year === 2 && s.cp % 24 >= 4; }, 500, 200);
    if (!r.ok) { console.log('NOT: 2. yıl sonuna gelinemedi', JSON.stringify(r)); await browser.close(); process.exit(3); }
    await settle(page);
    await G(() => { cardsPlayed = 24 * year - 1; }); // yılın son kararı (deterministik)
    const pre = await G(() => ({ cp: cardsPlayed, y: year }));
    if (pre.cp % 24 !== 23 || pre.y !== 2) { console.log('NOT: konum kaydı', JSON.stringify(pre)); await browser.close(); process.exit(3); }
    // Sıradaki kart pencereli olay kartı olsun
    // yılın son kararından sonra dağıtılan İLK kart pencereli olay kartı olsun (getNextCard bir kez)
    await G((kind) => { const c = kind === 'donum' ? getDonumCard() : { id: 'eyalet_tetik_t', type: 'easter', easter_type: 'eyalet_trigger' }; const o = getNextCard; window.getNextCard = function () { window.getNextCard = o; return c; }; decide('right'); }, kind);
    // Yıl Sonu → sınır özeti akışını oynat: pencereli olay kartına DOKUNMADAN (gerçek oyuncu üstteki pencereyle uğraşır)
    let seen = [];
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(500);
      const st = await G((OV) => {
        const ov = document.querySelector(OV);
        const top = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.querySelector('button'); if (!b) return null; const rr = b.getBoundingClientRect(); const t = document.elementFromPoint(rr.left + rr.width / 2, rr.top + rr.height / 2); return !!t && (t === b || b.contains(t)); };
        return { ov: !!ov, ys: !!document.getElementById('yil-sonu'), ysTop: top('#yil-sonu'), lim: !!document.getElementById('free-limit-overlay'), pay: !!document.querySelector('#paywall-screen.visible'), pw: isPaywalled, cp: cardsPlayed };
      }, OV);
      seen.push(st);
      if (st.ys) { await G(() => { const b = [...document.querySelectorAll('#yil-sonu button')].filter(b => b.getClientRects().length && !/akçe|akce|reklam|\bad\b|af /i.test(b.textContent) && !b.classList.contains('fm-af')).pop(); b && b.click(); }); continue; }
      if (st.pay) { await G(() => document.getElementById('paywall-quit-btn')?.click()); continue; }
      if (st.lim) break;
      await G(() => { const f = document.querySelector('#ferman-overlay .fm-btn') || document.querySelector('#ferman-overlay button'); if (f) f.click(); });
    }
    const last = seen[seen.length - 1];
    const ysCovered = seen.some(s => s.ys && s.ov && s.ysTop === false);
    L.ok(last.lim, `${kind}: 2. yıl sınırında özet açıldı`, last);
    L.ok(!ysCovered, `${kind}: olay penceresi Yıl Sonu'nun düğmesini örtmedi`, seen.filter(s => s.ys));
    L.ok(!(last.lim && last.ov), `${kind}: özet açıkken arkada olay penceresi açık değil`, last);
    // YENİ SALTANAT → ölüm ekranı → menü: olay penceresi kalmamalı, OYNA'ya dokunulabilmeli
    // Güvenlik ağı: herhangi bir yoldan açık kalmış olay penceresi saltanat bitince temizlenmeli (t_sa'daki durum)
    await G((kind) => { if (kind === 'donum') showDonumEkrani(); else showEyaletEkrani(); }, kind);
    await G(() => document.getElementById('free-limit-end-btn').click());
    for (let i = 0; i < 30; i++) {
      await page.waitForTimeout(500);
      const over = await G(() => { document.getElementById('death-scene')?.click(); return document.getElementById('gameover-screen').classList.contains('visible'); });
      if (over) break;
    }
    const pre2 = await G(() => ({ akce: !!document.querySelector('#akce-screen.visible'), go: document.getElementById('gameover-screen').classList.contains('visible'), from: document.getElementById('akce-screen').className }));
    console.log('restart öncesi', JSON.stringify(pre2));
    await G(() => document.getElementById('restart-btn').click());
    await page.waitForTimeout(1200);
    const menu = await G((OV) => { const b = document.getElementById('btn-play').getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { ov: !!document.querySelector(OV), hit: !!t && !!t.closest('#btn-play'), who: t && (t.id || t.className) }; }, OV);
    L.ok(!menu.ov && menu.hit, `${kind}: menüde olay penceresi yok, OYNA dokunulabilir`, menu);
    L.ok(errs.length === 0, `${kind}: sayfa hatası yok`, errs);
    await browser.close();
  }
  // Tam Sürüm alındıysa: bekletilen olay kartı kaybolmaz, sınırdan sonra gelir
  {
    const { browser, page, errs } = await L.open({ engine, port, ls: { sadrazam_lang: 'tr', sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_full_unlocked: '1' } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await L.begin(page);
    const r = await L.playUntil(page, async s => { await keep(page); return s.year === 1 && s.cp % 24 >= 4; }, 300, 200);
    await settle(page);
    await G(() => { cardsPlayed = 24 * year - 1; });
    const pre = await G(() => cardsPlayed % 24);
    if (!r.ok || pre !== 23) { console.log('NOT: 1. yıl sonu', pre); await browser.close(); process.exit(3); }
    await G(() => { const c = { id: 'eyalet_tetik_t', type: 'easter', easter_type: 'eyalet_trigger' }; const o = getNextCard; window.getNextCard = function () { window.getNextCard = o; return c; }; decide('right'); });
    let got = null;
    for (let i = 0; i < 40 && !got; i++) {
      await page.waitForTimeout(500);
      const st = await G(() => ({ ov: !!document.getElementById('eyalet-overlay'), ys: !!document.getElementById('yil-sonu'), modal: _ysModalOpen() }));
      if (st.ov) { got = st; break; }
      await G(() => { const b = [...document.querySelectorAll('#yil-sonu button')].filter(b => b.getClientRects().length && !/akçe|akce|reklam|\bad\b|af /i.test(b.textContent) && !b.classList.contains('fm-af')).pop() || document.querySelector('#ferman-overlay .fm-btn') || document.querySelector('#ferman-overlay button'); b && b.click(); });
    }
    L.ok(got && !got.ys && !got.modal, 'Tam Sürüm: eyalet penceresi Yıl Sonu kapandıktan sonra açıldı (kaybolmadı)', got);
    L.ok(errs.length === 0, 'sayfa hatası yok (Tam Sürüm)', errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
