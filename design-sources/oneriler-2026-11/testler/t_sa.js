// S-A Hüküm Fermanı + emanet teklifi + kazanılan kozmetik: uçtan uca (gerçek oyun, gerçek tıklama)
const L = require('./lib.js');
(async () => {
  const [engine, lang, mode, w, h] = process.argv.slice(2);
  const ls = { sadrazam_lang: lang || 'tr', sadrazam_akce: '6' };
  if (mode === 'vet') Object.assign(ls, { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' });
  const W = +w || 390, H = +h || 844;
  const { browser, page, errs, bad } = await L.open({ engine, ls, w: W, h: H });
  const G = (f, ...a) => page.evaluate(f, ...a);
  await L.begin(page);
  const em0 = await G(() => _emanet && { ..._emanet });
  L.ok(!!em0, 'saltanat başında emanet verildi', em0);
  // tam boy çiniler (CINI_FULLART_KEYS) kart yüzüne değil kart ARKASINA uygulanır — orada ara (6 Aralık 2026)
  const applied = await G(() => _emanet.t === 'bar' ? document.getElementById('game').classList.contains('bar-sedef') : _emanet.t === 'toz' ? _tozOn()
    : CINI_FULLART_KEYS.includes(_emanet.k) ? document.getElementById('card-back').classList.contains('frame-' + _emanet.k) : document.getElementById('card').classList.contains('frame-' + _emanet.k));
  L.ok(applied, 'emanet oyun ekranına uygulandı');
  const owned0 = await G(() => JSON.stringify(_cosmGet()));
  L.ok(!/"bar":true|"toz":true|ciniOwn/.test(owned0), 'emanet kalıcı kayda yazılmadı (yalnız ödünç)', owned0);
  // kaydet / yeniden yükle: emanet korunuyor mu
  await L.playUntil(page, s => s.cp >= 6, 60);
  await G(() => saveGameState());
  const r = await L.playUntil(page, s => s.limit || s.over, 700, 300);
  const st = await G(() => ({ cp: cardsPlayed, year, limit: !!document.getElementById('free-limit-overlay'), over: isGameOver }));
  if (!st.limit) { console.log('NOT: saltanat 2. yıldan önce bitti (rastgele oyun), bu koşu S-A için geçersiz', JSON.stringify(st), r.last); console.log('errs', JSON.stringify(errs)); await browser.close(); process.exit(3); }
  await page.waitForTimeout(900);
  await page.screenshot({ path: `out/sa_${engine}_${lang}_${mode}_${W}.png` });
  const geo = await G(() => { const b = document.getElementById('paywall-declined-box').getBoundingClientRect(); const q = (id) => { const e = document.getElementById(id); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { top: Math.round(r.top), bottom: Math.round(r.bottom), hit: !!t && (t === e || e.contains(t)) }; };
    return { box: [Math.round(b.top), Math.round(b.bottom)], vh: innerHeight, end: q('free-limit-end-btn'), full: q('free-limit-full-btn'), sw: document.documentElement.scrollWidth, title: document.getElementById('paywall-declined-title').textContent, earned: _earnedNow, kaft: _kaftanKey(), badge: document.querySelector('#kf-badge img').getAttribute('src'), txt: document.getElementById('paywall-declined-box').innerText }; });
  L.ok(geo.box[0] >= 0 && geo.box[1] <= geo.vh, 'pencere ekrana sığıyor', geo.box);
  L.ok(geo.end.hit && geo.full.hit, 'iki düğmeye de ulaşılıyor', [geo.end, geo.full]);
  L.ok(geo.sw <= W, 'yatay taşma yok', geo.sw);
  L.ok(!!geo.earned && geo.earned.id === 'kaftan' && geo.kaft === 'zumrut' && /zumrut/.test(geo.badge), '2. yıl ödülü: Zümrüt kaftan verildi, giyildi, köşede görünüyor', [geo.earned, geo.kaft, geo.badge]);
  if (lang === 'en') L.ok(!/[ğĞşŞıİ]/.test(geo.txt.replace(/Kanunî|Süleyman|Sokollu|Şemsi|Şeyhülislam|Kethüda|Paşa|Ağa|Hürrem|Rüstem|İbrahim|Yeniçeri|Kütahya|İznik|Hünkâr/g, '')), 'EN pencerede Türkçe sızıntı yok', geo.txt.slice(0, 400));
  console.log('--- pencere metni ---\n' + geo.txt + '\n---');
  // emanet teklifi: 6 akçe var → 3 akçeye al
  const hasOffer = await G(() => !!document.querySelector('#sx-emanet .em-buy'));
  L.ok(hasOffer, 'özet ekranında emanet teklifi var');
  if (hasOffer) {
    const EP = await G(() => EMANET_PRICE);
    await G((ep) => { const b = getAkceBalance(); if (b < ep + 1) { addAkce(ep + 1 - b); updateAkceUI(); } }, EP); // oyun içinde harcanmış olabilir — teklifi alacak kadar akçe
    const a0 = await G(() => getAkceBalance());
    await page.click('#sx-emanet .em-buy'); await page.waitForTimeout(300);
    const after = await G(() => ({ a: getAkceBalance(), own: _emanetOwned(), btn: !!document.querySelector('#sx-emanet .em-buy'), msg: document.querySelector('#sx-emanet .em-msg').textContent, c: _cosmGet() }));
    L.ok(after.a === a0 - EP && after.own && !after.btn, `emanet ${EP} akçeye kalıcı alındı (akçe düştü, düğme kalktı)`, [a0, after]);
  }
  // Tam Sürüm → ödeme ekranı → vazgeç → özet geri gelir, saltanat bitmez
  await G(() => document.getElementById('free-limit-full-btn').scrollIntoView());
  await page.click('#free-limit-full-btn'); await page.waitForTimeout(900);
  const pw = await G(() => ({ pw: document.getElementById('paywall-screen').classList.contains('visible'), fl: !!document.getElementById('free-limit-overlay') }));
  L.ok(pw.pw && !pw.fl, 'Tam Sürüm düğmesi ödeme ekranını açıyor', pw);
  await G(() => document.getElementById('paywall-quit-btn').click()); await page.waitForTimeout(900);
  const back = await G(() => ({ fl: !!document.getElementById('free-limit-overlay'), over: isGameOver, pw: document.getElementById('paywall-screen').classList.contains('visible'), paywalled: isPaywalled, dn: !!document.getElementById('paywall-declined-overlay') }));
  L.ok(back.fl && !back.over && !back.pw && back.paywalled && !back.dn, 'ödeme ekranından vazgeçince özet geri geliyor, saltanat bitmiyor', back);
  // emanet artık alındı: teklif yeniden çıkmamalı
  L.ok(await G(() => !document.querySelector('#sx-emanet .em-buy')), 'alınmış emanet için teklif yeniden çıkmıyor');
  // Yeni Saltanat → ölüm sahnesi → oyun sonu ekranı
  const seals0 = await G(() => _defterGet().seals), gp0 = await G(() => +localStorage.getItem('sadrazam_games_played') || 0);
  await G(() => document.getElementById('free-limit-end-btn').scrollIntoView());
  { const p = await G(() => { const r = document.getElementById('free-limit-end-btn').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await page.mouse.click(p[0], p[1]); }
  let over = false;
  for (let i = 0; i < 60 && !over; i++) { await page.waitForTimeout(500); over = await G(() => { document.getElementById('death-scene')?.click(); document.querySelector('#simulated-ad-overlay button')?.click(); return document.getElementById('gameover-screen').classList.contains('visible'); }); }
  const go = await G(() => ({ over: isGameOver, cause: _deathCause, paywalled: isPaywalled, gp: +localStorage.getItem('sadrazam_games_played'), fl: !!document.getElementById('free-limit-overlay'), cosm: document.getElementById('gameover-cosm')?.className, unvan: !!document.getElementById('gameover-unvan') }));
  L.ok(over && go.over && go.cause === 'free_limit' && !go.paywalled && !go.fl, 'Yeni Saltanat: saltanat free_limit ile bitti, oyun sonu ekranı açıldı', go);
  L.ok(go.gp === gp0 + 1 && go.unvan, 'oyun sayacı arttı, unvan çizildi', [gp0, go]);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `out/go_${engine}_${lang}_${mode}_${W}.png` });
  // yeniden başlat → yeni saltanatta emanet: az önce alınan tür bir daha verilmemeli
  await G(() => { try { restartGame(); } catch (e) { console.error('restart', e); } }); await page.waitForTimeout(1500);
  await G(() => document.querySelectorAll('#starter-offer button, .ip-box button, #rating-prompt button').forEach(b => b.click()));
  await L.begin(page);
  const em1 = await G(() => ({ em: _emanet, cp: cardsPlayed, year, over: isGameOver, split: _reignSplit, earned: _earnedNow }));
  L.ok(!em1.over && em1.cp < 3 && em1.year === 1, 'yeni saltanat başladı', em1);
  L.ok(!em1.em || !(em1.em.t === em0.t && (em0.t !== 'cini')), 'satın alınan emanet türü yeniden ödünç verilmedi', [em0, em1.em]);
  L.ok(em1.split === 0 && em1.earned === null, 'saltanat sayaçları sıfırlandı', em1);
  console.log('errs', JSON.stringify(errs), 'bad', JSON.stringify(bad.slice(0, 5)));
  L.ok(errs.length === 0, 'sayfa hatası yok', errs);
  const f = L.sum(); await browser.close(); process.exit(f ? 1 : 0);
})();
