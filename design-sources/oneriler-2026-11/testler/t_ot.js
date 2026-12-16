// Ö · erken gece: zamanlama, kısa akış, tuzak 2. yılda, kayıt, uyu, 4. yıl gecesi aynen
const L = require('./lib.js');
(async () => {
  const [engine, lang, mode, path] = process.argv.slice(2); // path: play | sleep
  const ls = { sadrazam_lang: lang || 'tr', sadrazam_akce: '4' };
  if (mode === 'vet') Object.assign(ls, { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' });
  const { browser, page, errs, bad } = await L.open({ engine, ls });
  const G = (f, ...a) => page.evaluate(f, ...a);
  const tapEl = async (sel) => { const p = await G((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, hit: !!t && (t === e || e.contains(t)) }; }, sel); if (!p || !p.hit) return false; await page.mouse.click(p.x, p.y); return true; };
  await L.begin(page);
  // geceye kadar oyna (gece penceresi açılınca dur)
  let seenAt = null;
  for (let i = 0; i < 400; i++) {
    const s = await G(() => ({ cp: cardsPlayed, year, ov: !!document.getElementById('oteki-ov'), over: isGameOver, early: OtekiOda._state.early }));
    if (s.ov) { seenAt = s; break; }
    if (s.over || s.year > 1) { seenAt = s; break; }
    await L.step(page); await page.waitForTimeout(300);
  }
  if (!seenAt || seenAt.over) { console.log('NOT: saltanat geceden önce bitti, koşu geçersiz', JSON.stringify(seenAt)); await browser.close(); process.exit(3); }
  L.ok(seenAt.ov && seenAt.year === 1 && seenAt.cp >= 19 && seenAt.cp <= 23, 'gece 1. yılın sonunda (20.–24. kart) açıldı', seenAt);
  const before = await G(() => ({ st: { ...stats }, sabir: sultanSabir, cp: cardsPlayed, hp: typeof health !== 'undefined' ? health : null }));
  // kafes yazısı ≥2 sn, sonra açıklama
  await page.waitForTimeout(1200);
  L.ok(await G(() => !document.querySelector('#oteki-ov .ot-go')), 'kafes yazısı sürerken açıklama henüz yok');
  let intro = null; for (let i = 0; i < 20 && !intro; i++) { await page.waitForTimeout(400); intro = await G(() => { const b = document.querySelector('#oteki-ov .ot-box'); return b ? { k: b.querySelector('.ot-k').textContent, li: [...b.querySelectorAll('li')].map(l => l.textContent), go: !!b.querySelector('.ot-go'), skip: !!b.querySelector('.ot-skip') } : null; }); }
  await page.waitForTimeout(500); await page.screenshot({ path: `out/ot_intro_${engine}_${lang}_${mode}.png` });
  L.ok(intro && /İLK FISILTI|FIRST WHISPER/.test(intro.k) && intro.li.length === 3 && intro.go && intro.skip, 'açıklama penceresi: İLK FISILTI, 3 madde, TAMAM + uyu', intro);
  L.ok(intro && !intro.li.some(t => /ferman şeridi|decree ribbon/i.test(t)), 'kısa gecede ferman şeridinden söz edilmiyor');
  let expect = null;
  if (path === 'sleep') {
    L.ok(await tapEl('#oteki-ov .ot-skip'), '"Bu gece uyu" düğmesine dokunulabiliyor');
  } else {
    L.ok(await tapEl('#oteki-ov .ot-go'), 'TAMAM düğmesine dokunulabiliyor'); await page.waitForTimeout(700);
    const c1 = await G(() => ({ k: document.querySelector('#oteki-ov .ot-top .ot-k')?.textContent, n: document.querySelectorAll('#oteki-ov .ot-c').length, x: OtekiOda._ctx(), txt: document.querySelector('#oteki-ov .ot-text')?.textContent }));
    L.ok(c1.k && /1\/2/.test(c1.k) && c1.n === 2, 'gece kartı 1/2 (toplam iki kart)', c1);
    await page.screenshot({ path: `out/ot_card_${engine}_${lang}_${mode}.png` });
    expect = await G(() => { const x = OtekiOda._ctx(); const P = { "5-valide-sultan": "valide", "2-yeniceri": "yeniceri", "3-seyhulislam": "seyhulislam", "4-defterdar": "defterdar", "14-casuslar_basi": "casus" }; return { fav: x.fav, friend: P[x.friend] }; });
    L.ok(await tapEl('#oteki-ov .ot-c.L'), '1. kart: sol seçenek (gücü kışkırt)'); await page.waitForTimeout(800);
    const c2 = await G(() => document.querySelector('#oteki-ov .ot-top .ot-k')?.textContent);
    L.ok(c2 && /2\/2/.test(c2), 'ikinci kart 2/2', c2);
    L.ok(await tapEl('#oteki-ov .ot-c.R'), '2. kart: sağ seçenek (iftira)');
  }
  let closed = false; for (let i = 0; i < 30 && !closed; i++) { await page.waitForTimeout(400); closed = await G(() => !document.getElementById('oteki-ov')); }
  L.ok(closed, 'gece kendi kendine şafakla kapandı');
  const after = await G(() => ({ st: { ...stats }, sabir: sultanSabir, cp: cardsPlayed, S: JSON.parse(JSON.stringify(OtekiOda._state)), queued: OtekiOda._queued, due: OtekiOda.due(), early: OtekiOda._earlyNow() }));
  L.ok(JSON.stringify(after.st) === JSON.stringify(before.st) && after.sabir === before.sabir && after.cp === before.cp, 'gecede güçler, sabır ve kart sayısı değişmedi', [before, after.st, after.cp]);
  const t = after.S.traps[0];
  L.ok(after.S.early === true && after.S.n === 0 && after.S.lastYear === 0 && after.S.traps.length === 1 && after.S.hist.length === 1 && after.S.hist[0].n === 0, 'durum: erken gece yazıldı, gece sayacı ve 4 yıllık takvim değişmedi, tek tuzak', after.S);
  L.ok(t && t.night === 0 && t.s === 1 && t.st === true && t.at >= 26 && t.at <= 39, 'tuzak 1. kademe, damgalı, 2. yılın 3.–16. kartına kuruldu', t);
  if (path === 'sleep') L.ok(t && /^oteki_(saray|ordu|ulema|hazine)_f$/.test(t.id), 'uyuyunca Kethüda hafif (fısıltı) güç tuzağı kurdu', t);
  else { const FID = { saray: 'saray', 'yeniçeri': 'ordu', ulema: 'ulema', hazine: 'hazine' }; L.ok(t && t.id === `oteki_${FID[expect.fav]}_i` && t.m === 'i', 'seçimler tuzağa doğru yansıdı (kayrılan güç + iftira)', [t, expect]); }
  L.ok(!after.due && !after.early, 'aynı saltanatta erken gece bir daha gelmez');
  // kaydet → yeniden yükle → tuzak (night 0) korunuyor
  await G(() => saveGameState());
  await page.reload(); await page.waitForTimeout(8800); await L.splashGone(page);
  await G(() => _resumeSavedGame(_getResumableSave())); await page.waitForTimeout(2500);
  const ld = await G(() => JSON.parse(JSON.stringify(OtekiOda._state)));
  L.ok(ld.early === true && ld.traps.length === 1 && ld.traps[0].night === 0 && ld.traps[0].id === t.id && ld.traps[0].at === t.at && ld.hist[0].n === 0, 'kayıttan dönünce erken gece durumu ve tuzak aynen', ld);
  // tuzak gelene kadar oyna
  let trapSeen = null;
  for (let i = 0; i < 500; i++) {
    const s = await G(() => ({ cp: cardsPlayed, year, over: isGameOver, limit: !!document.getElementById('free-limit-overlay'), trap: currentCard && currentCard._oteki ? { id: currentCard.id, l: currentCard.left_effects, r: currentCard.right_effects, stamp: !!document.querySelector('#card-stamp.oteki, #card-stamp-chip.oteki'), busy: isAnimating || _ysModalOpen() } : null, ov2: !!document.getElementById('oteki-ov') }));
    if (s.trap && !s.trap.busy) { trapSeen = s; break; }
    if (s.over || s.limit) { trapSeen = s; break; }
    if (s.trap) { // tuzak ekranda ama pencere/animasyon var: karar VERME, yalnız pencere kapat ya da bekle
      await G(() => { for (const q of ['#coach-overlay button', '#yil-sonu button', '#ferman-overlay button', '.ip-box button', '#item-unlock-overlay button', '#lutuf-overlay button']) { const b = [...document.querySelectorAll(q)].filter(b => b.getClientRects().length); if (b.length) { b[b.length - 1].click(); return; } } });
      await page.waitForTimeout(400); continue; }
    await L.step(page); await page.waitForTimeout(300);
  }
  console.log('son durum', JSON.stringify(await G(() => ({ S: OtekiOda._state, cp: cardsPlayed, fq: forcedQueue.map(c => c && c.id) }))));
  if (trapSeen && (trapSeen.over) && !trapSeen.trap) { console.log('NOT: saltanat tuzak gelmeden bitti (rastgele ölüm), tuzak adımları atlandı', JSON.stringify(trapSeen)); }
  else {
    L.ok(trapSeen && trapSeen.trap && trapSeen.year === 2 && trapSeen.cp >= t.at && trapSeen.cp < 48, 'tuzak kartı 2. yılda, vadesinde ve ücretsiz sınırdan önce geldi', [trapSeen, t.at]);
    if (trapSeen && trapSeen.trap) {
      await page.waitForTimeout(1500); await page.screenshot({ path: `out/ot_trap_${engine}_${lang}_${mode}.png` });
      const src = await G((id) => { const c = allCards.find(c => c.id === id); return { beat: c.oteki.beat, l: c.left_effects, r: c.right_effects }; }, trapSeen.trap.id);
      L.ok(JSON.stringify(src.l) === JSON.stringify(trapSeen.trap.l) || Object.keys(src.l).every(k => (src.l[k] || 0) === (trapSeen.trap.l[k] || 0)), '1. kademe: etkiler kartın taban değerleri', [src.l, trapSeen.trap.l]);
      const seals0 = await G(() => _defterGet().seals), y0 = await G(() => year);
      await G((d) => decide(d), src.beat); await page.waitForTimeout(1500);
      const res = await G(() => ({ S: JSON.parse(JSON.stringify(OtekiOda._state)), seals: _defterGet().seals, year }));
      const want = t.m === 'i' ? 2 : 1;
      // 12 Aralık 2026: tuzak kartı yılın son kartıysa aynı kararla yıl kapanır, Yıl Sonu kendi mührünü de ekler → o durumda en az +want.
      const sealsOk = res.year === y0 ? res.seals === seals0 + want : res.seals >= seals0 + want;
      L.ok(res.S.traps.length === 0 && res.S.hist[0].beat === 1 && sealsOk, `tuzak bozuldu: Defter'e +${want} mühür, tuzak listeden çıktı`, [res, seals0]);
    }
  }
  // 4. yıl: tam gece aynen (1. kademe, 3 kart, tam açıklama) — durumu ileri sararak
  const y4 = await G(() => { _setFullVersionUnlocked(true); const keep = { year, cp: cardsPlayed, over: isGameOver, traps: OtekiOda._state.traps }; /* 10 Ara 2026: rastgele oyun bitmiş ya da tuzak beklese de yalnız takvim kuralı ölçülür */ isGameOver = false; OtekiOda._state.traps = []; year = 4; cardsPlayed = 3 * CARDS_PER_YEAR + 6; const r = { due: OtekiOda.due(), early: OtekiOda._earlyNow(), x: OtekiOda._ctx(), n: OtekiOda._cards(OtekiOda._ctx()).length, over: isGameOver, q: OtekiOda._queued, traps: OtekiOda._state.traps.map(t => t.id + '@' + t.at), lastYear: OtekiOda._state.lastYear, fq: forcedQueue.map(c => c && (c.id || c.kind)), fk: (typeof _fermanQueue !== 'undefined' ? _fermanQueue.map(q => q.kind) : null) }; year = keep.year; cardsPlayed = keep.cp; isGameOver = keep.over; OtekiOda._state.traps = keep.traps; _setFullVersionUnlocked(false); return r; });
  L.ok(y4.due && !y4.early && y4.x.tier === 1 && y4.n === 3 && !y4.x.early, '4. yıl gecesi yerinde: 1. kademe, 3 kart', y4);
  console.log('errs', JSON.stringify(errs), 'bad', JSON.stringify(bad.slice(0, 5)));
  L.ok(errs.length === 0 && bad.length === 0, 'sayfa hatası / 404 yok', [errs, bad]);
  const f = L.sum(); await browser.close(); process.exit(f ? 1 : 0);
})();
