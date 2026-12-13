// Kart sığdırma (_fitCard, 13 Aralık 2026): kartın altına eklenen satırlar (yatıştırma çipi, ilişki satırı, Kader zarı paneli,
// uzun metin, kenar sekmesindeki uzun seçenek) ortalanmış #game sütununu ekrandan uzun yapıyor, güç adları üstten / eşya çubuğu
// alttan kesiliyordu. Ölçüt: (1) hiçbir kartta üst etiketler yukarı kaymaz, eşya çubuğu ekran içinde; (2) aynı sayfada aynı kart sığdırma KAPALIYKEN
// zaten sığıyorsa, açıkken yerleşim ±1 px aynı ve sığdırma sınıfı YOK; (3) sayfa hatası yok.
// node t_fit.js [engine] [lang]
const L = require('./lib.js');
const fs = require('fs');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'en';
const key = lang === 'en' ? 'text_en' : 'text';
const all = JSON.parse(fs.readFileSync(__dirname + '/../../../data/cards.json')).cards.filter(c => c.type !== 'padisah_ziyaret');
const pick = new Set();
all.filter(c => c.type === 'chance' || c.type === 'negotiation').forEach(c => pick.add(c.id));
all.filter(c => !c.type && (c.is_crisis || c.category === 'crisis')).slice(0, 14).forEach(c => pick.add(c.id));
all.filter(c => !c.type && c[key]).sort((a, b) => b[key].length - a[key].length).slice(0, 24).forEach(c => pick.add(c.id));
all.filter(c => !c.type && c[key] && c[key].length < 120).slice(0, 10).forEach(c => pick.add(c.id));
['avcı_ittifak_teklifi', 'derviş_ihanet_uyarısı', 'event_kuraklık', 'rakip_devrilme_1'].forEach(id => all.some(c => c.id === id) && pick.add(id));
const IDS = [...pick];

async function measure(port, w, h) {
  const { browser, page, errs } = await L.open({ engine, w, h, port, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '6', sadrazam_lang: lang, sadrazam_full_unlocked: '1' } });
  await L.begin(page);
  if (process.env.FITLOG) { page.on('console', m => /^FIT /.test(m.text()) && console.log(m.text())); await page.evaluate(() => { window.__fitLog = 1; }); }
  const out = await page.evaluate(async (ids) => {
    const hide = () => document.querySelectorAll('#ferman-overlay, .info-panel-overlay, #coach-overlay, #notice-strip').forEach(e => e.classList.add('hidden'));
    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    const cd = document.getElementById('card'), ca = document.getElementById('card-area');
    const strip = () => { cd.classList.remove('fit-t', 'fit-i', 'fit-c'); cd.style.removeProperty('--fit-txt'); cd.style.removeProperty('--fit-img'); ca.classList.remove('fit-s'); };
    const m = () => { const st = document.querySelector('#stats-bar .stat-label').getBoundingClientRect(), ib = document.getElementById('item-bar').getBoundingClientRect();
      const im = document.getElementById('card-image'), ct = document.getElementById('card-text');
      return { top: st.top, ib: ib.bottom, ih: innerHeight, imH: im.getClientRects().length ? im.offsetHeight : 0, ctH: ct ? ct.offsetHeight : 0,
        fit: /fit-/.test(cd.className) || ca.classList.contains('fit-s'), over: _fitCardOver() }; };
    const orig = window._fitCard, res = {};
    for (const id of ids) {
      hide();
      const c = allCards.find(x => x.id === id); if (!c) continue;
      if (window.__fitLog) console.log('FIT ' + id);
      window._fitCard = () => {}; // A: sığdırma kapalı (eski davranış), aynı sayfa/aynı kart durumu
      try { forcedQueue.unshift(c); isAnimating = false; isPaywalled = false; dealNext(); } catch (e) { res[id] = { err: String(e) }; window._fitCard = orig; continue; }
      await wait(420); hide(); strip(); await wait(60);
      if (!currentCard || currentCard.id !== id) { window._fitCard = orig; continue; }
      const A = m();
      window._fitCard = orig; _fitCard(true); await wait(360); hide(); // B: sığdırma açık
      res[id] = { A, B: m() };
    }
    return res;
  }, IDS);
  await browser.close();
  return { out, errs };
}

(async () => {
  for (const [w, h] of [[320, 568], [390, 844]]) {
    const tag = `${w}x${h} ${engine} ${lang}`;
    const N = await measure(8791, w, h);
    const got = Object.entries(N.out).filter(([, r]) => r && r.A);
    L.ok(got.length >= IDS.length * 0.9, `${tag}: kartlar açıldı (${got.length}/${IDS.length})`);
    const topBase = Math.max(...got.map(([, r]) => r.A.top));
    const over = (r) => r.top < topBase - 1 || r.ib > r.ih + 0.5;
    const bad = got.filter(([, r]) => over(r.B));
    L.ok(bad.length === 0, `${tag}: taşan kart yok` + (bad.length ? ' → ' + bad.slice(0, 6).map(([id, r]) => `${id} top ${r.B.top.toFixed(1)} ib ${r.B.ib.toFixed(1)}`).join(', ') : ''));
    let same = 0, fixed = 0; const diff = [];
    for (const [id, { A, B }] of got) {
      if (over(A) || A.over > 0) { fixed++; continue; } // A.over: oyunun kendi ölçüsü (yarım piksellik taşma da sayılır)
      if (!B.fit && ['top', 'ib', 'imH', 'ctH'].every(k => Math.abs(A[k] - B[k]) <= 1)) same++;
      else diff.push(`${id} (fit ${B.fit}, img ${A.imH}→${B.imH}, txt ${A.ctH}→${B.ctH})`);
    }
    L.ok(diff.length === 0, `${tag}: zaten sığan ${same} kart aynen; taşan ${fixed} kart sığdırıldı` + (diff.length ? ' → ' + diff.slice(0, 5).join(', ') : ''));
    if (w === 320) L.ok(fixed > 0, `${tag}: ölçüm anlamlı (sığdırma gereken kart var: ${fixed})`);
    L.ok(N.errs.length === 0, `${tag}: sayfa hatası yok` + (N.errs.length ? ' → ' + N.errs[0] : ''));
  }
  process.exit(L.sum() ? 1 : 0);
})();
