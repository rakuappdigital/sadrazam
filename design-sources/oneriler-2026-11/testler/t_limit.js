// 2. yıl sınırı ekranları üstünde başka pencere kalmaması (8 Aralık 2026). node t_limit.js [engine]
// Hatalar: (1) sınırda dealNext arkada kart dağıtıyordu → Şehzade Meydanı gibi kendi penceresi olan olay özetin ÜSTÜNE
// çıkıyordu; (2) Kritik An kutusu (z 700) özet / ödeme ekranı düğmelerini örtüyordu. İkisi de t_sa'da ara sıra yakalandı.
const L = require('./lib.js');
const engine = process.argv[2];
const closeFerman = async (page) => { for (let i = 0; i < 10 && await page.evaluate(() => !!document.getElementById('ferman-overlay')); i++) { await page.evaluate(() => document.querySelectorAll('#ferman-overlay button').forEach(b => b.click())); await page.waitForTimeout(600); } };
const hits = (ids) => ids.map(id => { const e = document.getElementById(id); if (!e || !e.getClientRects().length) return id + ':yok'; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return (!!t && (t === e || e.contains(t))) ? true : id + ':' + (t ? (t.id || t.className) : 'yok'); });

(async () => {
  // ── 1) Sırada Şehzade Meydanı olayı varken 2. yıl biter (ret sonrası → Hüküm Fermanı özeti) ──
  for (const declined of ['1', '']) {
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: declined } });
    await L.begin(page); await closeFerman(page);
    // sıradaki kart sade bir karar kartı olsun, sonra Şehzade olayı kuyruğa
    await page.evaluate(() => {
      year = 2; cardsPlayed = 47; forcedQueue.length = 0; _ferman = null; // 2. yılın son kartı
      forcedQueue.push({ id: 'sehzade_meydan_test', type: 'easter', easter_type: 'sehzade_meydan', character: 'sehzade-kart', character_name: 'Şehzade', text: 'test', button: null, stat_effect: null, _sehzade_power: 90 });
    });
    for (let i = 0; i < 20; i++) { if (await page.evaluate(() => !isAnimating && currentCard && !currentCard.type && !document.getElementById('card').classList.contains('no-swipe'))) break; await page.waitForTimeout(300); }
    await page.evaluate(() => decide('left'));
    let st = null;
    for (let i = 0; i < 40; i++) {
      st = await page.evaluate(() => ({ fl: !!document.getElementById('free-limit-overlay'), pw: document.getElementById('paywall-screen').classList.contains('visible'), ys: !!document.getElementById('yil-sonu'), sm: !!document.getElementById('sehzade-meydan-overlay') }));
      if (st.fl || st.pw) break;
      if (st.ys) { await page.evaluate(() => { document.getElementById('yil-sonu').classList.add('s7'); document.querySelector('#yil-sonu .ys-a7')?.click(); }); await page.waitForTimeout(900); continue; }
      await page.evaluate(() => document.querySelectorAll('#ferman-overlay button, .ip-box > button').forEach(b => { if (!/haber|notify/i.test(b.textContent)) b.click(); }));
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(1200);
    const r = await page.evaluate((h) => ({ sm: !!document.getElementById('sehzade-meydan-overlay'), q: forcedQueue.map(c => c.id), cp: cardsPlayed, year,
      hits: (new Function('return ' + h))()(document.getElementById('free-limit-overlay') ? ['free-limit-end-btn', 'free-limit-seal-btn', 'free-limit-full-btn'] : ['paywall-buy-btn', 'paywall-seal-btn', 'paywall-quit-btn']) }), hits.toString());
    const where = declined ? 'Hüküm Fermanı özeti' : 'ödeme ekranı';
    L.ok(st && (st.fl || st.pw), `${where} açıldı`, st);
    L.ok(!r.sm && r.cp === 48 && r.year === 2, `${where}: arkada kart dağıtılmadı, Şehzade olayı üstte açılmadı`, r);
    L.ok(r.q.includes('sehzade_meydan_test'), `${where}: olay kartı kaybolmadı, sırada bekliyor`, r.q);
    L.ok(r.hits.every(x => x === true), `${where}: üç düğmeye de dokunulabiliyor`, r.hits);
    L.ok(!errs.length, `${where}: hata yok`, errs);
    await browser.close();
  }
  // ── 2) Kritik An kutusu açıkken sınır ekranları; sınırdan çıkınca kutu geri gelir ──
  for (const kind of ['ozet', 'paywall']) {
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: kind === 'ozet' ? '1' : '' } });
    await L.begin(page); await closeFerman(page);
    await page.evaluate(() => { stats.hazine = 9; updateStatUI(); maybeShowCriticalOffer(); });
    await page.waitForTimeout(700);
    const before = await page.evaluate(() => { const c = document.getElementById('critical-offer'); return !!c && c.getClientRects().length > 0; });
    await page.evaluate((kind) => { year = 2; cardsPlayed = 48; isPaywalled = true; if (kind === 'ozet') showFreeLimitPopup(); else showPaywallScreen(false); }, kind);
    await page.waitForTimeout(900);
    const r = await page.evaluate((args) => { const [kind, h] = args; const c = document.getElementById('critical-offer');
      return { co: !!c && c.getClientRects().length > 0, hits: (new Function('return ' + h))()(kind === 'ozet' ? ['free-limit-end-btn', 'free-limit-seal-btn', 'free-limit-full-btn'] : ['paywall-buy-btn', 'paywall-seal-btn', 'paywall-quit-btn']) }; }, [kind, hits.toString()]);
    L.ok(before, `${kind}: Kritik An kutusu önceden açık`);
    L.ok(!r.co && r.hits.every(x => x === true), `${kind}: kutu gizli, üç düğmeye de dokunulabiliyor`, r);
    await page.evaluate(() => { document.getElementById('free-limit-overlay')?.remove(); hidePaywallScreen(); isPaywalled = false; });
    await page.waitForTimeout(300);
    L.ok(await page.evaluate(() => { const c = document.getElementById('critical-offer'); return !!c && c.getClientRects().length > 0; }), `${kind}: sınırdan çıkınca kutu geri geliyor`);
    L.ok(!errs.length, `${kind}: hata yok`, errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
