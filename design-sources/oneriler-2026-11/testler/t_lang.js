// L-B ilk açılış dil seçimi (langpick.js) testi — 7 Aralık 2026. node t_lang.js [engine] [çıktıKlasörü]
// Gerçek ilk kurulum: lib.open({ noSeed }) hiçbir sadrazam_ kaydı yazmaz (yoksa oyun "eski oyuncu" sanar).
const L = require('./lib.js');
const engine = process.argv[2], OUT = process.argv[3] || null;
const ST = () => ({ pick: !!document.getElementById('lang-pick'), fade: (() => { const f = document.getElementById('lp-fade'); return f ? getComputedStyle(f).opacity : null; })(),
  on: document.querySelector('#lang-pick .lp-half.on')?.dataset.lang || null, LANG: window.LANG, saved: localStorage.getItem('sadrazam_lang'), flag: localStorage.getItem('sadrazam_lang_pick'),
  play: document.getElementById('btn-play')?.innerText.trim(), splash: !!document.getElementById('ls-splash') });

(async () => {
  // ── 1) İngilizce telefon, yeni kurulum → açılıştan sonra dil ekranı, İngilizce işaretli; Türkçe seçilir ──
  {
    const { browser, page, errs } = await L.open({ engine, noSeed: true, locale: 'en-US' });
    await page.waitForTimeout(1200);
    const a = await page.evaluate(ST);
    L.ok(a.pick && !a.splash && a.on === 'en' && a.flag === '1' && a.LANG === 'en', 'yeni kurulum (EN telefon): açılıştan sonra dil ekranı, English işaretli', a);
    const imgs = await page.evaluate(() => [...document.querySelectorAll('#lang-pick .lp-half')].map(b => getComputedStyle(b).backgroundImage.includes('oda-')));
    L.ok(imgs.every(Boolean), 'iki kapı da oda görseliyle', imgs);
    if (OUT) await page.screenshot({ path: `${OUT}/lang_ekran_${engine || 'chromium'}.png`, scale: 'css' });
    const box = await page.evaluate(() => { const r = document.querySelector('#lang-pick .lp-tr').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await page.mouse.click(box[0], box[1]);
    await page.waitForTimeout(250);
    const mid = await page.evaluate(ST);
    L.ok(mid.fade === '1' || parseFloat(mid.fade) > 0.3, 'dokununca ekran kararıyor', mid);
    await page.waitForTimeout(1300);
    const b = await page.evaluate(ST);
    L.ok(!b.pick && b.fade === null && b.LANG === 'tr' && b.saved === 'tr' && b.flag === null && /OYNA/.test(b.play), 'Türkçe seçildi: ana menü Türkçe, işaret kalktı, karartma kalktı', b);
    if (OUT) await page.screenshot({ path: `${OUT}/lang_menu_${engine || 'chromium'}.png`, scale: 'css' });
    // menü çalışıyor: OYNA ile oyun başlar
    await L.begin(page);
    L.ok(await page.evaluate(() => !!currentCard), 'dil seçiminden sonra oyun başlıyor (Türkçe)');
    L.ok(await page.evaluate(() => /[ğüşıöçİ]/i.test(document.getElementById('card-text')?.textContent || '')), 'kart metni Türkçe');
    // yeniden açılış: tekrar sorulmaz
    await page.reload(); await page.waitForTimeout(9800); await L.splashGone(page);
    const c = await page.evaluate(ST);
    L.ok(!c.pick && c.LANG === 'tr', 'yeniden açılışta dil ekranı çıkmıyor, Türkçe kaldı', c);
    L.ok(!errs.length, 'hata yok (1)', errs);
    await browser.close();
  }
  // ── 2) Türkçe telefon: Türkçe işaretli; English seçilir → İngilizce menü ──
  {
    const { browser, page, errs } = await L.open({ engine, noSeed: true, locale: 'tr-TR' });
    await page.waitForTimeout(1200);
    const a = await page.evaluate(ST);
    L.ok(a.pick && a.on === 'tr' && a.LANG === 'tr', 'yeni kurulum (TR telefon): Türkçe işaretli', a);
    await page.evaluate(() => document.querySelector('#lang-pick .lp-en').click());
    await page.waitForTimeout(1500);
    const b = await page.evaluate(ST);
    L.ok(!b.pick && b.LANG === 'en' && b.saved === 'en' && /PLAY/i.test(b.play), 'English seçildi: menü İngilizce', b);
    L.ok(!errs.length, 'hata yok (2)', errs);
    await browser.close();
  }
  // ── 3) Seçmeden kapatıp açarsa yine sorulur; çift dokunuş tek seçim ──
  {
    const { browser, page, errs } = await L.open({ engine, noSeed: true, locale: 'de-DE' });
    await page.waitForTimeout(1200);
    L.ok((await page.evaluate(ST)).pick, 'Almanca telefon: dil ekranı çıktı (English işaretli)');
    await page.reload(); await page.waitForTimeout(9800); await L.splashGone(page);
    const a = await page.evaluate(ST);
    L.ok(a.pick && a.flag === '1', 'seçmeden kapatıp açınca yine soruluyor', a);
    await page.evaluate(() => { const t = document.querySelector('#lang-pick .lp-tr'), e = document.querySelector('#lang-pick .lp-en'); t.click(); e.click(); t.click(); });
    await page.waitForTimeout(1500);
    const b = await page.evaluate(ST);
    L.ok(!b.pick && b.LANG === 'tr' && b.saved === 'tr', 'çoklu dokunuşta ilk seçim (Türkçe) geçerli', b);
    L.ok(!errs.length, 'hata yok (3)', errs);
    await browser.close();
  }
  // ── 4) Eski oyuncu (kayıtlı dil var) ve veri olan kurulum: hiç sorulmaz ──
  {
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_lang: 'en' } });
    await page.waitForTimeout(1200);
    const a = await page.evaluate(ST);
    L.ok(!a.pick && a.flag === null && a.LANG === 'en', 'kayıtlı dili olan oyuncuya sorulmuyor', a);
    await browser.close();
    const o2 = await L.open({ engine }); // sfx/müzik kaydı var → eski kurulum gibi
    await o2.page.waitForTimeout(1200);
    const b = await o2.page.evaluate(ST);
    L.ok(!b.pick && b.flag === null, 'verisi olan kurulumda sorulmuyor', b);
    L.ok(!errs.length && !o2.errs.length, 'hata yok (4)', [errs, o2.errs]);
    await o2.browser.close();
  }
  // ── 5) iOS ilk kurulum: yedek (vault) ve ölçüm kendi kayıtlarını dil kontrolünden ÖNCE yazar → yine yeni oyuncu ──
  // (11 Aralık 2026: simülatörde sadrazam_vault_t yüzünden dil seçimi atlanıyor, dil Türkçe'ye kilitleniyordu)
  {
    const pre = () => { try { if (!sessionStorage.getItem('__pre')) { sessionStorage.setItem('__pre', '1'); localStorage.setItem('sadrazam_vault_t', String(Date.now())); localStorage.setItem('sadrazam_tdid', 'x-test'); localStorage.setItem('sadrazam_an_last', '{}'); } } catch (e) {} };
    const { browser, page, errs } = await L.open({ engine, noSeed: true, locale: 'en-US', initScript: pre });
    await page.waitForTimeout(1200);
    const a = await page.evaluate(ST);
    L.ok(a.pick && a.on === 'en' && a.LANG === 'en' && a.flag === '1', 'sistem kayıtları (vault/ölçüm) varken yeni kurulum: dil ekranı çıktı, English işaretli', a);
    L.ok(!errs.length, 'hata yok (5)', errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
