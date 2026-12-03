// P3-C Mühürle-yarın-devam + B-B/B-C bildirim sorusu (2 Aralık 2026) uçtan uca testi.
// node t_seal.js [shotDir]   (sunucu: repo kökünde python3 -m http.server 8791)
const L = require('./lib.js');
const SHOT = process.argv[2] || null;
const shot = async (page, n) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };

// iOS LocalNotifications taklidi (tarayıcıda eklenti yok) — yalnız Notif'in kullandığı çağrılar
const MOCK = () => {
  window.__perm = 'prompt'; window.__sched = []; window.__reqs = 0;
  const C = window.Capacitor || (window.Capacitor = {});
  C.isNativePlatform = () => true;
  C.Plugins = C.Plugins || {};
  C.Plugins.LocalNotifications = {
    checkPermissions: async () => ({ display: window.__perm }),
    requestPermissions: async () => { window.__reqs++; window.__perm = window.__denyNext ? 'denied' : 'granted'; return { display: window.__perm }; },
    schedule: async (o) => { window.__sched = o.notifications; },
    getPending: async () => ({ notifications: [] }), cancel: async () => {}, addListener: () => {},
  };
};
// Yıl sınırına atla: son karttan bir önceki duruma getirip bir karar ver, yıl dönümü akışını oynat
async function toYearEnd(page, cp) {
  await page.evaluate((cp) => { cardsPlayed = cp; }, cp);
  for (let i = 0; i < 40; i++) {
    const s = await page.evaluate(() => ({ cp: cardsPlayed, ys: !!document.getElementById('yil-sonu'), pw: document.getElementById('paywall-screen')?.classList.contains('visible'), fl: !!document.getElementById('free-limit-overlay') }));
    if (s.ys || s.pw || s.fl || s.cp > cp) return s;
    await L.step(page); await page.waitForTimeout(350);
  }
  return null;
}
async function closeYearEnd(page) {
  await page.evaluate(() => document.querySelector('#yil-sonu')?.classList.add('s7'));
  await page.waitForTimeout(200);
  await page.evaluate(() => document.querySelector('#yil-sonu .ys-a7')?.click());
  await page.waitForTimeout(900);
}
// paywall / özet çıkana kadar pencereleri kapat (ferman vb.)
async function untilLimit(page, max = 30) {
  for (let i = 0; i < max; i++) {
    const s = await page.evaluate(() => ({ pw: document.getElementById('paywall-screen')?.classList.contains('visible'), fl: !!document.getElementById('free-limit-overlay'), ys: !!document.getElementById('yil-sonu') }));
    if (s.pw || s.fl) return s;
    if (s.ys) await closeYearEnd(page); else { await page.evaluate(() => { document.querySelectorAll('#ferman-overlay button, .ip-box > button').forEach(b => { if (!/haber|notify/i.test(b.textContent)) try { b.click(); } catch (e) {} }); }); await page.waitForTimeout(500); }
  }
  return null;
}

(async () => {
  // ── 1) Paywall yolu (ilk ret yok) ─────────────────────────────
  {
    const { browser, page, errs, bad } = await L.open({ engine: process.env.ENGINE });
    await page.evaluate(MOCK);
    await L.begin(page);
    const y1 = await toYearEnd(page, 23);
    await page.waitForTimeout(4000);
    const na = await page.evaluate(() => { const b = document.querySelector('#yil-sonu .ys-na .na-inline'); return b ? b.innerText : null; });
    L.ok(y1 && y1.ys, '1. yıl sonu ekranı açıldı', y1);
    L.ok(na && /YARIN DİVAN'DA · \d+ AKÇE/.test(na), 'B-B: yıl sonu içinde satır içi bildirim sorusu (yarınki akçe)', na);
    await page.evaluate(() => document.querySelector('#yil-sonu')?.classList.add('s7')); await page.waitForTimeout(500);
    await shot(page, 'seal_1_bb');
    await page.evaluate(() => document.querySelector('#yil-sonu .na-no').click());
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({ box: !!document.querySelector('#yil-sonu .na-inline'), shown: localStorage.getItem('sadrazam_notif_shown'), key: localStorage.getItem('sadrazam_notif'), ys: !!document.getElementById('yil-sonu') }));
    L.ok(!after.box && after.shown === '1' && after.key === null && after.ys, '"Şimdilik hayır": kutu kapandı, tören sürüyor, izin "off" yazılmadı (kalıcı değil)', after);
    const can = await page.evaluate(() => ({ menu: Notif.canAsk('menu'), seal: Notif.canAsk('seal') }));
    L.ok(!can.menu && can.seal, '20 saat aralık: menüde yeniden sorulmaz, mühür anında sorulur', can);
    await closeYearEnd(page);

    // 2. yıl sonu → paywall + mühür düğmesi
    await page.evaluate(() => { cardsPlayed = 47; });
    const before = await page.evaluate(() => ({ ft: _fermanTotalThisGame }));
    let s2 = await toYearEnd(page, 47);
    s2 = await untilLimit(page);
    const pw = await page.evaluate(() => ({ pw: document.getElementById('paywall-screen').classList.contains('visible'), seal: !document.getElementById('paywall-seal-btn').classList.contains('hidden'), txt: document.getElementById('paywall-seal-btn').innerText, year, cp: cardsPlayed }));
    L.ok(pw.pw && pw.seal && /MÜHÜRLE, YARIN DEVAM ET/.test(pw.txt) && /3\. yılı/.test(pw.txt), 'P3-C: 2. yıl paywall\'unda mühür düğmesi', pw);
    await page.evaluate(() => { document.getElementById('paywall-panel').scrollTop = 1e4; }); await page.waitForTimeout(300);
    await shot(page, 'seal_2_paywall');
    const ftClosed = await page.evaluate(() => _fermanTotalThisGame);

    await page.click('#paywall-seal-btn');
    await page.waitForTimeout(1200);
    const sealed = await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('sadrazam_sealed') || 'null');
      return { o: o && { y: o.save.year, cp: o.save.cardsPlayed, b: o.save.sealB, yc: o.save.yc, inH: Math.round((o.at - Date.now()) / 36e5) }, save: localStorage.getItem('sadrazam_save'), menu: introScreen.style.display !== 'none', game: !document.getElementById('game').classList.contains('hidden'),
        ov: !!document.getElementById('seal-ov'), cd: document.querySelector('#seal-ov .seal-cd')?.textContent, ask: document.querySelector('#seal-ov .na-inline')?.innerText || null, over: isGameOver }; });
    L.ok(sealed.o && sealed.o.y === 2 && sealed.o.cp === 48 && sealed.o.b === 1 && sealed.o.yc === 2 && sealed.o.inH >= 8 && sealed.o.inH <= 25, 'Mühür kaydı: 2. yıl, 48 kart, sealB=1, kapanış işaretli, 8–25 saat sonra', sealed.o);
    L.ok(sealed.save === null && sealed.menu && !sealed.game, 'Ana kayıt silindi, ana menüye dönüldü', sealed);
    L.ok(sealed.ov && /\d\d : \d\d/.test(sealed.cd || ''), 'Mühür penceresi + sayaç', sealed.cd);
    L.ok(sealed.ask && /Mühür açılınca haber verelim mi/.test(sealed.ask), 'B-C: mühür penceresinde bildirim sorusu', sealed.ask);
    await page.waitForTimeout(600);
    await shot(page, 'seal_3_ov');
    await page.evaluate(() => document.querySelector('#seal-ov .na-yes').click());
    await page.waitForTimeout(800);
    const nres = await page.evaluate(() => ({ key: localStorage.getItem('sadrazam_notif'), reqs: window.__reqs, msg: document.querySelector('#seal-ov .na-msg')?.textContent, sched: (window.__sched || []).map(n => n.extra.kind), first: window.__sched && window.__sched[0] && { k: window.__sched[0].extra.kind, at: +new Date(window.__sched[0].schedule.at), body: window.__sched[0].body }, sAt: JSON.parse(localStorage.getItem('sadrazam_sealed')).at }));
    L.ok(nres.key === 'on' && nres.reqs === 1 && /Haber vereceğiz/.test(nres.msg || ''), 'Evet → iOS izni istendi, açık, kutuda teşekkür', nres);
    L.ok(nres.first && nres.first.k === 'seal' && nres.first.at === nres.sAt && /Mühürlü saltanatın 3\. yılını/.test(nres.first.body), 'Mühür bildirimi açılma anına, ilk sırada zamanlandı', nres.first);
    // menüde gecikmeli "menu" sorusu çıkmamalı (izin açık)
    await page.waitForTimeout(1800);
    L.ok(!(await page.$('#notif-ask')), 'Menüde ikinci (pencere) soru çıkmadı');
    await page.evaluate(() => document.querySelector('#seal-ov .seal-close').click());
    await page.waitForTimeout(500);
    const ban = await page.evaluate(() => { const b = document.getElementById('seal-banner'); return b && { t: b.innerText, open: b.classList.contains('open'), vis: b.getClientRects().length > 0 }; });
    L.ok(ban && ban.vis && !ban.open && /MÜHÜRLÜ SALTANAT/.test(ban.t) && /3\. yıla \d\d : \d\d/.test(ban.t), 'Menü şeridi: kapalı mühür + sayaç', ban);
    await shot(page, 'seal_4_menu');
    // kapalıyken dokun → pencere (soru yok, izin açık)
    await page.click('#seal-banner'); await page.waitForTimeout(500);
    const ov2 = await page.evaluate(() => ({ ov: !!document.getElementById('seal-ov'), ask: !!document.querySelector('#seal-ov .na-inline'), t: document.querySelector('#seal-ov .ip-title')?.textContent }));
    L.ok(ov2.ov && !ov2.ask && /MÜHÜRLÜ SALTANAT/.test(ov2.t), 'Kapalı mühre dokununca bilgi penceresi (soru yok)', ov2);
    await page.evaluate(() => document.querySelector('#seal-ov .seal-close').click()); await page.waitForTimeout(400);

    // mühür açılır (zaman ileri)
    await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('sadrazam_sealed')); o.at = Date.now() - 1000; localStorage.setItem('sadrazam_sealed', JSON.stringify(o)); _sealMenuRefresh(); });
    const ban2 = await page.evaluate(() => { const b = document.getElementById('seal-banner'); return { t: b.innerText, open: b.classList.contains('open') }; });
    L.ok(ban2.open && /MÜHÜR AÇILDI/.test(ban2.t) && /3\. yıla devam et/.test(ban2.t), 'Mühür açıldı: şerit "3. yıla devam et"', ban2);
    await shot(page, 'seal_5_open');
    await page.click('#seal-banner');
    await page.waitForTimeout(3500);
    const res = await page.evaluate(() => ({ year, cp: cardsPlayed, pw: isPaywalled, over: isGameOver, card: !!currentCard, b: _sealBonus, key: localStorage.getItem('sadrazam_sealed'), ys: !!document.getElementById('yil-sonu'), ft: _fermanTotalThisGame, banner: !!document.getElementById('seal-banner'), game: !document.getElementById('game').classList.contains('hidden') }));
    L.ok(res.year === 3 && res.cp === 48 && !res.pw && !res.over && res.b === 1 && res.game, 'Mühür açılınca aynı saltanat 3. yıla geçti', res);
    L.ok(res.key === null && !res.banner, 'Mühür kaydı ve şerit kalktı', res);
    L.ok(!res.ys, 'Yıl Sonu ekranı ikinci kez gösterilmedi', res);
    L.ok(res.ft === ftClosed, 'Ferman kapanışı iki kez sayılmadı', { before: ftClosed, after: res.ft });
    await shot(page, 'seal_6_resumed');
    // 3. yılda kart oyna, sonra 3. yıl sonu: paywall yine, mühür seçeneği YOK
    for (let i = 0; i < 6; i++) { await L.step(page); await page.waitForTimeout(400); }
    const sv = await page.evaluate(() => JSON.parse(localStorage.getItem('sadrazam_save') || 'null'));
    L.ok(sv && sv.sealB === 1 && sv.year === 3, 'Kayıtta sealB=1, yıl 3 (uygulama kapanırsa bonus korunur)', sv && { b: sv.sealB, y: sv.year });
    await toYearEnd(page, 71);
    const s3 = await untilLimit(page);
    const pw3 = await page.evaluate(() => ({ pw: document.getElementById('paywall-screen').classList.contains('visible'), seal: !document.getElementById('paywall-seal-btn').classList.contains('hidden'), year }));
    L.ok(s3 && pw3.pw && !pw3.seal && pw3.year === 3, '3. yıl sonunda paywall yine geldi, mühür seçeneği yok', pw3);
    await page.click('#paywall-quit-btn'); await page.waitForTimeout(900);
    const fl = await page.evaluate(() => ({ fl: !!document.getElementById('free-limit-overlay'), seal: !!document.getElementById('free-limit-seal-btn'), full: document.getElementById('free-limit-full-btn')?.textContent }));
    L.ok(fl.fl && !fl.seal && /4\. yıldan/.test(fl.full || ''), 'Hüküm Fermanı (3. yıl): mühür yok, "Tam Sürüm · 4. yıldan devam et"', fl);
    L.ok(!errs.length, 'Senaryo 1: konsol/sayfa hatası yok', errs);
    L.ok(!bad.length, 'Senaryo 1: kırık istek yok', bad);
    await browser.close();
  }
  // ── 2) Ret sonrası yol: Hüküm Fermanı özetinde mühür + başka saltanat varken açma ──
  {
    const { browser, page, errs, bad } = await L.open({ engine: process.env.ENGINE, ls: { sadrazam_paywall_declined: '1', sadrazam_notif_shown: '3' } });
    await page.evaluate(MOCK);
    await L.begin(page);
    await toYearEnd(page, 23); await page.waitForTimeout(3000);
    const noBB = await page.evaluate(() => !!document.querySelector('#yil-sonu .na-inline'));
    L.ok(!noBB, '3 gösterim dolunca B-B sorulmaz');
    await closeYearEnd(page);
    await toYearEnd(page, 47);
    const s = await untilLimit(page);
    const fl = await page.evaluate(() => ({ fl: !!document.getElementById('free-limit-overlay'), seal: document.getElementById('free-limit-seal-btn')?.innerText, full: document.getElementById('free-limit-full-btn')?.textContent }));
    L.ok(s && fl.fl && /MÜHÜRLE/.test(fl.seal || '') && /3\. yıldan/.test(fl.full || ''), 'Ret sonrası: Hüküm Fermanı özetinde mühür düğmesi', fl);
    await page.evaluate(() => { const o = document.getElementById('free-limit-overlay'); o.scrollTop = 1e4; }); await page.waitForTimeout(300);
    await shot(page, 'seal_7_summary');
    await page.evaluate(() => document.getElementById('free-limit-seal-btn').click());
    await page.waitForTimeout(1300);
    const r = await page.evaluate(() => ({ k: !!localStorage.getItem('sadrazam_sealed'), ov: !!document.getElementById('seal-ov'), ask: !!document.querySelector('#seal-ov .na-inline') }));
    L.ok(r.k && r.ov && !r.ask, 'Özetten mühürlendi; 3 gösterim dolu → soru yok', r);
    await page.evaluate(() => document.querySelector('#seal-ov .seal-close').click()); await page.waitForTimeout(400);
    // yeni bir saltanat başlat, birkaç kart oyna (ana kayıt oluşsun), menüye dön
    await L.begin(page);
    for (let i = 0; i < 4; i++) { await L.step(page); await page.waitForTimeout(400); }
    const ns = await page.evaluate(() => ({ y: year, avail: _sealAvailable() }));
    await page.evaluate(() => { saveGameState(); isGameOver = true; restartGame(); });
    await page.waitForTimeout(800);
    // L.begin "resume-ask"e girmez: menüdeyiz; kayıt silinmiş olabilir (restartGame clearSave) → yeniden kur
    await page.evaluate(() => { localStorage.setItem('sadrazam_save', JSON.stringify({ v: 3, selectedSultanId: SULTANS[1].id, year: 1, cardsPlayed: 3, stats: { saray: 50, 'yeniçeri': 50, ulema: 50, hazine: 50 }, hicriYear: 930, hicriMonth: 0 })); });
    await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('sadrazam_sealed')); o.at = Date.now() - 1; localStorage.setItem('sadrazam_sealed', JSON.stringify(o)); _sealMenuRefresh(); });
    await page.click('#seal-banner'); await page.waitForTimeout(500);
    const sw = await page.evaluate(() => ({ sw: !!document.getElementById('seal-swap'), t: document.querySelector('#seal-swap p')?.textContent }));
    L.ok(sw.sw, 'Başka süren saltanat varken: "İKİ SALTANAT" uyarısı', sw);
    await shot(page, 'seal_8_swap');
    await page.click('#seal-swap .ss-yes'); await page.waitForTimeout(3500);
    const rr = await page.evaluate(() => ({ year, cp: cardsPlayed, sid: selectedSultan && selectedSultan.id, b: _sealBonus, pw: isPaywalled, over: isGameOver }));
    L.ok(rr.year === 3 && rr.cp === 48 && rr.b === 1 && !rr.pw && !rr.over, 'Ret sonrası yolda da mühürlü saltanat 3. yıla geçti (DECLINED sınırı +1)', rr);
    L.ok(ns.avail === false, 'Mühürlü saltanat varken yeni saltanatta mühür seçeneği kapalı (tek yuva)', ns);
    L.ok(!errs.length, 'Senaryo 2: konsol/sayfa hatası yok', errs);
    L.ok(!bad.length, 'Senaryo 2: kırık istek yok', bad);
    await browser.close();
  }
  // ── 3) Bildirim kuralları (birim) ──
  {
    const { browser, page, errs } = await L.open({ engine: process.env.ENGINE });
    await page.evaluate(MOCK);
    const u = await page.evaluate(async () => {
      const R = {}, ls = localStorage;
      const reset = () => ['sadrazam_notif', 'sadrazam_notif_asked', 'sadrazam_notif_shown', 'sadrazam_notif_last', 'sadrazam_notif_user_off'].forEach(k => ls.removeItem(k));
      reset(); R.fresh = Notif.canAsk('menu');
      reset(); ls.setItem('sadrazam_notif_asked', '1'); ls.setItem('sadrazam_notif', 'off'); R.legacyUnknown = Notif.canAsk('menu');
      // iOS açılışı: init izni okur (prompt = iOS sorusu hiç gösterilmemiş) → eski "Şimdilik hayır" deyene yeniden sorulabilir
      window.__perm = 'prompt'; Notif.init(); await new Promise(r => setTimeout(r, 100));
      R.legacyPrompt = Notif.canAsk('menu');
      reset(); ls.setItem('sadrazam_notif_shown', '2'); R.two = Notif.canAsk('menu');
      reset(); ls.setItem('sadrazam_notif_shown', '3'); R.three = Notif.canAsk('seal');
      reset(); ls.setItem('sadrazam_notif_last', String(Date.now() - 21 * 3600e3)); ls.setItem('sadrazam_notif_shown', '1'); R.after21h = Notif.canAsk('menu');
      reset(); ls.setItem('sadrazam_notif_user_off', '1'); R.userOff = Notif.canAsk('seal');
      reset(); ls.setItem('sadrazam_notif', 'on'); R.on = Notif.canAsk('seal');
      reset(); window.__denyNext = true; Notif.ask('menu'); document.querySelector('#notif-ask .na-yes').click(); await new Promise(r => setTimeout(r, 400));
      R.deniedKey = ls.getItem('sadrazam_notif'); ls.removeItem('sadrazam_notif_last'); R.afterDenied = Notif.canAsk('seal');
      const p = Notif.plan(new Date(2026, 11, 2, 15, 0), { gift: { claimed: true, day: 2, reward: 0 }, trivia: true, week: null, best: 0, seal: { at: +new Date(2026, 11, 3, 0, 0), name: 'Yavuz Sultan Selim', year: 3 } });
      R.plan = p.slice(0, 3).map(n => [n.extra.kind, new Date(n.schedule.at).getHours(), n.body]);
      R.perDayOk = (() => { const c = {}; p.forEach(n => { const k = new Date(n.schedule.at).toDateString(); c[k] = (c[k] || 0) + 1; }); return Object.values(c).every(v => v <= 2); })();
      return R;
    });
    L.ok(u.fresh === true, 'Hiç sorulmamış oyuncuya sorulur', u);
    L.ok(u.legacyUnknown === false, 'Eski "hayır" (off) + iOS izin durumu bilinmiyorken sorulmaz', u);
    L.ok(u.legacyPrompt === true, 'Eski "hayır" deyip iOS izni hiç sorulmamış oyuncuya yeniden sorulur', u);
    L.ok(u.two === true && u.three === false, 'En çok 3 gösterim', u);
    L.ok(u.after21h === true, '20 saat sonra yeniden sorulabilir', u);
    L.ok(u.userOff === false && u.on === false, 'Ayarlar\'dan kapatan / zaten açık olana sorulmaz', u);
    L.ok(u.deniedKey === 'off' && u.afterDenied === false, 'iOS izni reddedilince bir daha sorulmaz', u);
    L.ok(u.plan[0][0] === 'seal' && u.plan[0][1] === 0 && /Yavuz Sultan Selim · Mühürlü saltanatın 3\. yılını/.test(u.plan[0][2]) && u.perDayOk, 'Plan: mühür bildirimi önce, günde ≤2', u.plan);
    L.ok(!errs.length, 'Senaryo 3: hata yok', errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
