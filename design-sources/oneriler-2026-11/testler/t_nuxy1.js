// Ç-A + EN-B + başlık sığdırma (6 Aralık 2026) testi.
// node t_nuxy1.js [engine]
// Ç-A: yeni oyuncunun ilk yılında 7–13. kartlar sade; Tarih Düğümü 14, Divan Oturumu 18 (tanıdık konu),
// Sultan mektubu 23; Pargalı sayfası ilk yılda yok. Deneyimli oyuncuda Divan Oturumu yine 13. kartta.
const L = require('./lib.js');
const engine = process.argv[2];
const SPECIAL = (id, t) => /^asir_/.test(id) || /^divan_oturumu_/.test(id) || /^sultan_mektup_/.test(id) || /^pargali_/.test(id) || t === 'divan' || t === 'letter' || t === 'easter';

async function yearOne(ls) {
  const { browser, page, errs } = await L.open({ engine, ls });
  await page.evaluate(() => { window.__log = []; const o = getNextCard; getNextCard = function () { const fq = forcedQueue.slice(), sch = scheduledCards.filter(x => cardsPlayed >= x.afterCardsPlayed).map(x => x.cardId); const c = o.apply(this, arguments); if (c) window.__log.push({ card: cardsPlayed + 1, id: c.id, t: c.type || '', issue: c._issue, year, fq: fq.some(x => x === c || (x && x.id === c.id)) || sch.includes(c.id) }); return c; }; });
  await L.begin(page);
  const first = await page.evaluate(() => ({ text: document.getElementById('card-text')?.textContent || '', id: currentCard && currentCard.id, nux: _nuxGame }));
  const r = await L.playUntil(page, s => s.year >= 2 || s.over, 400, 300);
  const out = await page.evaluate(() => ({ log: window.__log, over: isGameOver, year, pages: (() => { try { return JSON.parse(localStorage.getItem('sadrazam_pargali_pages') || '[]'); } catch (e) { return []; } })() }));
  await browser.close();
  return { first, r, ...out, errs };
}

(async () => {
  // ── yeni oyuncu: iki koşu TR, bir koşu EN ──
  for (const lang of ['tr', 'tr', 'en']) {
    const y = await yearOne({ sadrazam_lang: lang });
    const y1 = y.log.filter(x => x.year === 1);
    const at = (re) => (y1.find(x => re.test(x.id)) || {}).card;
    const spec = y1.filter(x => SPECIAL(x.id, x.t)).map(x => x.card + ':' + x.id);
    if (y.over && y.year < 2) { console.log(`NOT: ${lang} koşusu 1. yılda öldü (rastgele) — konumlar kısmi`, spec); }
    L.ok(y.first.nux === true && y.first.id === 'nux_katip_1', `${lang}: yeni oyuncu saltanatı (kâtip kartı)`, y.first);
    if (lang === 'en') L.ok(/^Istanbul, 1520\. Suleiman has just taken the throne/.test(y.first.text) && /Swipe the card right or left to decide/.test(y.first.text), 'EN-B: ilk kart sahneyi kuruyor, kaydırma talimatı duruyor', y.first.text);
    else L.ok(/^Hoş geldiniz, Paşam/.test(y.first.text), 'TR ilk kart değişmedi', y.first.text.slice(0, 40));
    const mid = y1.filter(x => x.card >= 7 && x.card <= 13 && SPECIAL(x.id, x.t));
    L.ok(!mid.length, `${lang}: 7–13. kartlarda kaydırmasız özel biçim yok`, mid);
    if (!y.over) {
      // 10 Aralık 2026: o yuvaya önceki bir kararın gecikmeli sonucu (kuyruktan gelen kart) düşerse giriş bir kart kayar —
      // tasarım gereği (sonuç önce gelir). Yalnız bu durumda +1 kabul; rastgele kart araya girerse yine HATA.
      const slot = (n) => y1.find(x => x.card === n);
      const okAt = (c, n) => c === n || (c === n + 1 && !!slot(n) && slot(n).fq && !SPECIAL(slot(n).id, slot(n).t));
      L.ok(okAt(at(/^asir_.*intro/), 14), `${lang}: Tarih Düğümü girişi 14. kartta (önünde gecikmeli sonuç varsa 15)`, [spec, slot(14)]);
      const dv = y1.find(x => /^divan_oturumu_/.test(x.id));
      // 12 Aralık 2026: Divan "17. karttan sonraki ilk KARARDA" kuyruğa girer (10 Aralık kuralı). İki meşru +1 kayma:
      // (a) 18. yuvaya kuyruktan/zamanlamadan gelen kart düştü (vadesi gelen sonuç forcedQueue'nun ÖNÜNE girer, türü ne olursa olsun),
      // (b) 17. kart karar kartı değildi (mektup/olay/şans/pazarlık/Padişah — decide'ın enjeksiyon bloğu çalışmaz).
      // Desteden rastgele bir karar kartı araya girerse yine HATA.
      const NODEC = (x) => !!x && ['letter', 'easter', 'chance', 'negotiation', 'padisah_ziyaret'].includes(x.t);
      const dvOk = dv && (dv.card === 18 || (dv.card === 19 && ((slot(18) && slot(18).fq) || NODEC(slot(17)))));
      L.ok(dvOk && dv.issue === 3, `${lang}: Divan Oturumu 18. kartta, vakıf konusu (Şeyhülislam/Yeniçeri/Defterdar)`, [dv, slot(16), slot(17), slot(18)]);
      // 23. kartta kuyruğa girer; önde başka zorunlu kart (ör. Öteki Oda erken gecesi) varsa bir kart kayabilir
      const m1 = at(/^sultan_mektup_1$/);
      L.ok(m1 === 23 || m1 === 24, `${lang}: Sultan'ın ilk mektubu yılın sonunda (23–24. kart)`, spec);
      L.ok(!y1.some(x => /^pargali_/.test(x.id)), `${lang}: ilk yılda Pargalı sayfası yok (2. yılda başlar)`, { spec, pages: y.pages });
    }
    console.log(`   ${lang} özel kartlar: ${spec.join('  ')}`);
    L.ok(!y.errs.length, `${lang}: hata yok`, y.errs);
  }
  // ── deneyimli oyuncu: eski takvim ──
  {
    const y = await yearOne({ sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' });
    const y1 = y.log.filter(x => x.year === 1);
    const dv = y1.find(x => /^divan_oturumu_/.test(x.id));
    L.ok(y.first.nux === false, 'deneyimli: yeni oyuncu saltanatı değil', y.first);
    // kuyrukta önde zorunlu kart varsa birkaç kart kayabilir — kural: 12. karttan sonra kuyruğa girer, konu rastgele
    if (!y.over) L.ok(dv && dv.card >= 13 && dv.card <= 17, 'deneyimli: Divan Oturumu eski takvimde (13. karttan itibaren)', dv);
    else console.log('NOT: deneyimli koşu 1. yılda öldü');
    L.ok(!y.errs.length, 'deneyimli: hata yok', y.errs);
  }
  // ── başlık: her ay, dar ekranlar, iki dil ──
  for (const lang of ['tr', 'en']) for (const [w, h] of [[320, 568], [360, 740]]) {
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_lang: lang }, w, h });
    await L.begin(page);
    const r = await page.evaluate(() => { const out = []; const y = document.getElementById('year-label');
      for (let m = 0; m < 12; m++) for (const cp of [0, 6, 12, 18]) { hicriMonth = m; cardsPlayed = cp; updateYearLabel(); out.push({ t: y.textContent, ov: y.scrollWidth - y.clientWidth, fs: parseFloat(y.style.fontSize || getComputedStyle(y).fontSize) }); }
      return out; });
    const bad = r.filter(x => x.ov > 1);
    L.ok(!bad.length, `başlık ${lang} ${w}px: 12 ay × 4 mevsim sığıyor (en küçük ${Math.min(...r.map(x => x.fs))}px)`, bad.slice(0, 4));
    if (lang === 'tr') L.ok(r.every(x => !/Jumada|Rabi/.test(x.t)), `başlık tr ${w}px: Türkçe ay adları`);
    const dropped = r.filter(x => !/·/.test(x.t));
    console.log(`   ${lang} ${w}px: kısaltılan ${r.filter(x => /Bahar|Güz|Jumada I|Rabi I|Dhul/.test(x.t)).length}, mevsimsiz ${dropped.length}` + (dropped.length ? ' → ' + [...new Set(dropped.map(x => x.t))].join(', ') : ''));
    await browser.close();
  }
  // ilk kartta başlık sığdırılmış mı (eskiden ölçülmüyordu; yıl çubuğu sonradan ekleniyordu) + EN talimat görünür mü
  for (const lang of ['en', 'tr']) for (const [w, h] of [[320, 568], [390, 844]]) {
    const { browser, page } = await L.open({ engine, ls: { sadrazam_lang: lang }, w, h });
    await L.begin(page); await page.waitForTimeout(1800);
    const r = await page.evaluate((lang) => {
      const y = document.getElementById('year-label'), t = document.getElementById('card-text');
      let sw = null;
      if (lang === 'en') { const tn = [...t.childNodes].find(n => n.nodeType === 3 && /Swipe/.test(n.textContent)) || t.firstChild;
        const i = tn.textContent.indexOf('decide.'); if (i >= 0) { const rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + 7); sw = Math.round(rg.getBoundingClientRect().bottom - t.getBoundingClientRect().bottom); } }
      return { t: y.textContent, ov: y.scrollWidth - y.clientWidth, sw };
    }, lang);
    L.ok(r.ov <= 1, `ilk kartta ${lang} başlık ${w}px kesilmiyor`, r);
    if (lang === 'en') L.ok(r.sw !== null && r.sw <= 0, `EN ${w}px: kaydırma talimatı ilk bakışta görünür`, r);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
