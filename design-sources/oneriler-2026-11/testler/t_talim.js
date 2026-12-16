// Çaylaklık / Talim Odası (talim.js, 11 Aralık 2026) testi. node t_talim.js [engine] [çıktıKlasörü]
// Gerçek ilk kurulum (noSeed + talim): dil seçimi → çizgi roman → 8 dava → mühür töreni → ilk saltanat.
const L = require('./lib.js');
const engine = process.argv[2], OUT = process.argv[3] || null;
const lang = engine === 'webkit' ? 'en' : 'tr', EN = lang === 'en';
const ST = () => ({ step: window.Talim ? Talim._step() : -1, sub: window.Talim ? Talim._sub() : '', mode: window.Talim ? Talim._mode() : '', on: document.body.classList.contains('talim-on'),
  comic: !!document.getElementById('talim-comic'), panel: document.querySelector('#talim-panel .tp-t')?.textContent || '', top: !!document.querySelector('#talim-panel.top'),
  s: Object.assign({}, stats), cp: cardsPlayed, mus: _activeMusicTarget, menuPlaying: !!(_music.menu.audio && !_music.menu.audio.paused), gamePlaying: !!(_music.game.audio && !_music.game.audio.paused),
  talimSrc: _music.talim.audio ? _music.talim.audio.src.split('/').pop() : null, card: document.getElementById('card-text').textContent, name: document.getElementById('card-char-name').textContent,
  done: localStorage.getItem('sadrazam_talim'), items: playerItems.slice(), akce: localStorage.getItem('sadrazam_akce'), stash: localStorage.getItem('sadrazam_item_stash'),
  gp: localStorage.getItem('sadrazam_games_played'), ach: localStorage.getItem('sadrazam_achievements'), death: !!document.getElementById('death-scene'), sc: !!document.querySelector('#second-chance-overlay.talim-sc') });
const swipe = async (page, dir) => {
  const r = await page.evaluate(() => { const b = document.getElementById('card').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
  const s = dir === 'right' ? 1 : -1;
  await page.mouse.move(r[0], r[1]); await page.mouse.down();
  for (let i = 1; i <= 12; i++) { await page.mouse.move(r[0] + s * i * 14, r[1]); await page.waitForTimeout(14); }
  await page.mouse.up(); await page.waitForTimeout(900);
};
const waitStep = async (page, n, ms = 6000) => { for (let i = 0; i < ms / 200; i++) { const st = await page.evaluate(ST); if (st.step === n && st.mode === 'card') return st; await page.waitForTimeout(200); } return page.evaluate(ST); };
const tapEl = async (page, sel) => { const b = await page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, hit: !!t && (t === e || e.contains(t)) }; }, sel); if (!b || !b.hit) return b; await page.mouse.click(b.x, b.y); return true; };
const toRoom = async (page) => {
  await page.waitForTimeout(1200);
  await page.evaluate((l) => document.querySelector(`#lang-pick .lp-${l}`).click(), lang); await page.waitForTimeout(1700);
  for (let i = 0; i < 4; i++) { await page.mouse.click(195, 420); await page.waitForTimeout(650); }
  return waitStep(page, 1);
};

(async () => {
  // ── A) Baştan sona ──
  {
    const { browser, page, errs } = await L.open({ engine, noSeed: true, talim: true, locale: EN ? 'en-US' : 'tr-TR' });
    await page.waitForTimeout(1200);
    const a0 = await page.evaluate(ST);
    L.ok(!a0.menuPlaying && a0.mus === null, 'dil seçiminden önce menü müziği çalmıyor', a0);
    await page.evaluate((l) => document.querySelector(`#lang-pick .lp-${l}`).click(), lang); await page.waitForTimeout(1700);
    const a1 = await page.evaluate(ST);
    L.ok(a1.comic && !a1.on && a1.mus === 'talim' && a1.talimSrc === 'sadrazam.m4a' && !a1.menuPlaying, 'dil seçilince çizgi roman açıldı, yalnız sadrazam.m4a çalıyor', a1);
    const cap = await page.evaluate(() => document.querySelector('#talim-comic .tc-txt').textContent);
    L.ok(EN ? /Grand Vizier/.test(cap) : /sadrazam/.test(cap), 'çizgi roman yazısı doğru dilde', cap);
    L.ok(await page.evaluate(() => !document.getElementById('lp-fade')), 'dil ekranının karartması kalktı');
    if (OUT) await page.screenshot({ path: `${OUT}/talim_comic_${engine || 'chromium'}.png` });
    for (let i = 0; i < 4; i++) { await page.mouse.click(195, 420); await page.waitForTimeout(650); }
    let s = await waitStep(page, 1); await page.waitForTimeout(2600); s = await page.evaluate(ST);
    L.ok(s.on && !s.comic && s.step === 1 && /^(Devletlü efendim|My lord Pasha)/.test(s.panel || '') && s.panel.length > 60, 'dört kareden sonra Talim Odası, 1. dava, kâtip konuşuyor', s);
    const hid = await page.evaluate(() => ['year-label', 'game-menu-btn', 'ferman-chip'].map(id => { const e = document.getElementById(id); return !e || getComputedStyle(e).visibility === 'hidden'; }));
    L.ok(hid.every(Boolean), 'talimde tarih, menü ve ferman rozeti görünmüyor', hid);
    const intro = await page.evaluate(() => getComputedStyle(document.getElementById('intro-screen')).display);
    L.ok(intro === 'none', 'ana menü arada hiç görünmedi', intro);
    if (OUT) await page.screenshot({ path: `${OUT}/talim_k1_${engine || 'chromium'}.png` });
    // 1: sol kilitli
    await swipe(page, 'left'); s = await page.evaluate(ST);
    L.ok(s.step === 1 && s.cp === 0 && s.s['yeniçeri'] === 50, '1. dava: kilitli tarafa (sol) kaydırınca kart geri döndü, hiçbir şey değişmedi', s);
    await swipe(page, 'right'); s = await waitStep(page, 2);
    L.ok(s.step === 2 && s.s['yeniçeri'] === 55 && s.s.hazine === 46, '1. dava sağa: Ordu 55, Hazine 46, 2. davaya geçildi', s);
    // 2: sağ kilitli, sol
    await swipe(page, 'right'); s = await page.evaluate(ST);
    L.ok(s.step === 2 && s.s.ulema === 50, '2. dava: kilitli taraf (sağ) çalışmadı', s);
    await swipe(page, 'left'); s = await waitStep(page, 3, 7000);
    L.ok(s.step === 3 && s.s.ulema === 45 && s.s.hazine === 50 && s.s['yeniçeri'] === 88, '2. dava sola: Ulema 45, Hazine 50; 3. davada Ordu selefin gününde (88)', s);
    if (OUT) await page.screenshot({ path: `${OUT}/talim_k3_${engine || 'chromium'}.png` });
    // 3: bilerek yanlış
    await swipe(page, 'left'); s = await page.evaluate(ST);
    L.ok(s.step === 3 && s.s['yeniçeri'] === 88, '3. dava: önce doğru taraf (sol) kilitli', s);
    await swipe(page, 'right'); await page.waitForTimeout(1800);
    s = await page.evaluate(ST);
    L.ok(s.death && s.mode === 'fall', 'bilerek yanlış: Ordu taştı, gerçek düşüş sahnesi açıldı', s);
    const yr = await page.evaluate(() => { const e = document.querySelector('#death-scene .ds-yr'); return e ? getComputedStyle(e).display : 'yok'; });
    L.ok(yr === 'none' || yr === 'yok', 'düşüş sahnesinde tarih satırı gizli', yr);
    if (OUT) await page.screenshot({ path: `${OUT}/talim_dusus_${engine || 'chromium'}.png` });
    await page.waitForTimeout(1300); await page.mouse.click(195, 400); await page.waitForTimeout(1200);
    s = await page.evaluate(ST);
    L.ok(s.sc && !s.death, 'İkinci Şans talim penceresi açıldı (Af Fermanı / reklam / akçe tanıtımı)', s);
    const scBtns = await page.evaluate(() => [...document.querySelectorAll('#second-chance-overlay.talim-sc button')].map(b => b.className));
    L.ok(scBtns.length === 1 && /tsc-ok/.test(scBtns[0]), 'talim penceresinde yalnız "Anladım" düğmesi var (satın alma/reklam yok)', scBtns);
    if (OUT) await page.screenshot({ path: `${OUT}/talim_sc_${engine || 'chromium'}.png` });
    L.ok(await tapEl(page, '#second-chance-overlay .tsc-ok') === true, '"Anladım · defteri geri çevir" dokunulabiliyor');
    s = await waitStep(page, 3);
    L.ok(s.step === 3 && s.sub === 'b' && s.s['yeniçeri'] === 88 && s.cp === 2 && !s.sc, 'defter geri çevrildi: Ordu yine 88, kart sayısı geri alındı', s);
    await swipe(page, 'right'); s = await page.evaluate(ST);
    L.ok(s.step === 3 && s.s['yeniçeri'] === 88, 'ikinci denemede yanlış taraf (sağ) kilitli', s);
    await swipe(page, 'left'); s = await waitStep(page, 4);
    L.ok(s.step === 4 && s.s['yeniçeri'] === 80 && s.s.saray === 54, '3. dava doğrusu (sol): Ordu 80, Saray 54', s);
    // 4: gecikmeli sonuç
    await swipe(page, 'right'); s = await waitStep(page, 5, 7000);
    const fate = await page.evaluate(() => document.querySelectorAll('#fate-bar .fate-thread').length);
    L.ok(s.step === 5 && fate === 1, '4. dava: kum saati ipliği belirdi', [s.step, fate]);
    // 5: kayırma
    await swipe(page, 'right'); s = await waitStep(page, 6, 7000);
    const hot = await page.evaluate(() => !!document.querySelector('.stat[data-stat="saray"] .fv-pips.hot'));
    L.ok(s.step === 6 && hot && s.s.saray === 60, '5. dava görkemli: Saray baklavaları kızardı', [s.step, hot, s.s.saray]);
    // 6: Market hediyesi
    const akce0 = s.akce, stash0 = s.stash;
    L.ok(await tapEl(page, '#talim-panel .tp-b1') === true, '6. dava: "Market\'e uğra" dokunulabiliyor'); await page.waitForTimeout(900);
    const mk = await page.evaluate(() => ({ vis: document.getElementById('akce-screen').classList.contains('visible'), tab: document.querySelector('#market-tabs .market-tab.on')?.dataset.tab, btn: document.querySelector('#market-items-list .mi-buy[data-id="usturlap"]')?.textContent }));
    L.ok(mk.vis && mk.tab === 'items' && /HEDİYE|GIFT/.test(mk.btn || ''), 'Market Eşyalar sekmesinde açıldı, Usturlap düğmesinde HEDİYE', mk);
    if (OUT) await page.screenshot({ path: `${OUT}/talim_market_${engine || 'chromium'}.png` });
    L.ok(await tapEl(page, '#market-items-list .mi-buy[data-id="usturlap"]') === true, 'HEDİYE düğmesine dokunulabiliyor');
    s = await waitStep(page, 7);
    L.ok(s.step === 7 && s.items[0] === 'usturlap' && s.akce === akce0 && s.stash === stash0 && s.top, 'hediye: Usturlap kutuda, akçe ve sandık değişmedi; kâtip üstte', s);
    // 7: Usturlap
    await swipe(page, 'left'); s = await page.evaluate(ST);
    L.ok(s.step === 7 && s.cp === 6, '7. dava: usturlap kullanılmadan kart kaydırılamıyor', s);
    L.ok(await tapEl(page, '#item-slot-0') === true, 'Usturlap kutusuna dokunulabiliyor'); await page.waitForTimeout(600);
    const pv = await page.evaluate(() => ({ l: document.querySelectorAll('#choice-left .fx-chip').length, r: document.querySelectorAll('#choice-right .fx-chip').length, item: playerItems[0] }));
    L.ok(pv.l === 2 && pv.r === 3 && pv.item === null, 'Usturlap kullanıldı: iki seçeneğin bedeli kartta, kutu boşaldı', pv);
    await swipe(page, 'left'); s = await waitStep(page, 8);
    L.ok(s.step === 8 && /sağ salim|arrived safely/.test(s.card), '8. dava: 4. kararın sonucu (askerli kervan sağ salim) geldi', s);
    await page.waitForTimeout(1500);
    const stamp = await page.evaluate(() => document.getElementById('card-stamp').classList.contains('go'));
    L.ok(stamp, 'sonuç kartında SONUÇ mührü');
    if (OUT) await page.screenshot({ path: `${OUT}/talim_k8_${engine || 'chromium'}.png` });
    await swipe(page, 'left'); await page.waitForTimeout(900);
    const seals = await page.evaluate(() => document.querySelectorAll('#talim-seals i.on').length);
    L.ok(seals === 8, 'sekiz mührün hepsi doldu', seals);
    const endBtn = await page.evaluate(() => document.querySelector('#talim-panel .tp-b1')?.textContent);
    L.ok(/DİVAN'A ÇIK|TO THE DIVAN/.test(endBtn || ''), 'kâtip talimi kapattı, "Divan\'a çık" düğmesi', endBtn);
    const before = await page.evaluate(ST);
    L.ok(before.gp === null && before.ach === null, 'talim boyunca oyun sayısı ve başarım yazılmadı', before);
    await tapEl(page, '#talim-panel .tp-b1'); await page.waitForTimeout(3500);
    const g = await page.evaluate(() => ({ done: localStorage.getItem('sadrazam_talim'), on: document.body.classList.contains('talim-on'), nux: _nuxGame, tut: localStorage.getItem('sadrazam_tutorial_done'),
      fq: forcedQueue.map(c => c.id), panel: !!document.getElementById('talim-panel'), sched: scheduledCards.length, fav: _favHist.length, items: playerItems.slice(), talimPlaying: !!(_music.talim.audio && !_music.talim.audio.paused) }));
    L.ok(g.done === 'done' && !g.on && !g.panel && g.nux && g.tut === '1', 'talim bitti: işaret "done", ilk saltanat (yeni oyuncu yolu) başladı', g);
    L.ok(!g.fq.some(id => /nux_katip/.test(id)) && g.sched === 0 && g.fav === 0 && g.items.every(x => x === null), 'gerçek saltanatta kâtip kartları yok; iplik, kayırma, eşya talimden taşınmadı', g);
    L.ok(!g.talimPlaying, 'talim müziği sustu', g);
    // gerçek oyunda Market'te Usturlap normal fiyatında (hediye tek seferlik)
    for (let i = 0; i < 12 && await page.evaluate(() => !currentCard); i++) { await L.step(page); await page.waitForTimeout(400); }
    await page.evaluate(() => { showAkceScreen(); _marketTab('items'); renderMarketItems(); }); await page.waitForTimeout(500);
    const pb = await page.evaluate(() => document.querySelector('#market-items-list .mi-buy[data-id="usturlap"]')?.textContent || '');
    L.ok(!/HEDİYE|GIFT/.test(pb) && /\d/.test(pb), 'gerçek Market\'te Usturlap normal fiyatında (hediye bir daha yok)', pb);
    await page.evaluate(() => { try { hideAkceScreen(); } catch (e) {} });
    // yeniden açılış: talim yok
    await page.reload(); await page.waitForTimeout(9800); await L.splashGone(page);
    const r = await page.evaluate(ST);
    L.ok(!r.comic && !r.on && r.done === 'done', 'yeniden açılışta talim bir daha gösterilmiyor', r);
    L.ok(!errs.length, 'hata yok (A)', errs);
    await browser.close();
  }
  // ── B) Yarıda kapatıp açma → kaldığı davadan sürer ──
  {
    const { browser, page, errs } = await L.open({ engine, noSeed: true, talim: true, locale: EN ? 'en-US' : 'tr-TR' });
    let s = await toRoom(page);
    await swipe(page, 'right'); await waitStep(page, 2);
    await swipe(page, 'left'); s = await waitStep(page, 3, 7000);
    await page.reload(); await page.waitForTimeout(9800); await L.splashGone(page);
    s = await waitStep(page, 3);
    L.ok(s.on && !s.comic && s.step === 3 && s.s.ulema === 45 && s.s['yeniçeri'] === 88 && s.mus === 'talim', 'yeniden açılınca çizgi roman atlandı, 3. davadan barlarla birlikte sürdü', s);
    L.ok(!errs.length, 'hata yok (B)', errs);
    await browser.close();
  }
  // ── C) Kâtibe söyle: atla ──
  {
    const { browser, page, errs } = await L.open({ engine, noSeed: true, talim: true, locale: EN ? 'en-US' : 'tr-TR' });
    await toRoom(page);
    const hd = await page.evaluate(() => ({ n: document.querySelector('#talim-panel .tp-n').textContent, b: document.querySelector('#talim-panel .tp-skipall').textContent, vis: !document.querySelector('#talim-panel .tp-skipall').hidden }));
    L.ok(hd.vis && /^(Eğitimi atla|Skip tutorial)/.test(hd.b) && /(DERS|LESSON) 1\/8/.test(hd.n), 'başlıkta "Eğitimi atla ›" düğmesi ve ders sayısı (1/8)', hd);
    L.ok(await tapEl(page, '#talim-panel .tp-skip') === true, '"Eğitimi atla" dokunulabiliyor'); await page.waitForTimeout(400);
    const q = await page.evaluate(() => ({ b: [...document.querySelectorAll('#talim-panel .tp-btns button')].map(b => b.textContent), pill: !document.querySelector('#talim-panel .tp-skipall').hidden, t: document.querySelector('#talim-panel .tp-t').textContent }));
    L.ok(q.b.length === 2 && /Eğitime devam|Keep learning/.test(q.b[0]) && /Oyuna başla|Start the game/.test(q.b[1]) && !q.pill, 'kâtip soruyor: "Eğitime devam" / "Oyuna başla"; soru açıkken atla düğmesi gizli', q);
    if (OUT) await page.screenshot({ path: `${OUT}/talim_atla_${engine || 'chromium'}.png` });
    await tapEl(page, '#talim-panel .tp-btns .tp-b2'); await page.waitForTimeout(400);
    L.ok(await page.evaluate(() => Talim.active && Talim._step() === 1 && !document.querySelector('#talim-panel .tp-skipall').hidden), '"Eğitime devam" ile kaldığı yerde kaldı, atla düğmesi geri geldi');
    await tapEl(page, '#talim-panel .tp-skip'); await page.waitForTimeout(300);
    await tapEl(page, '#talim-panel .tp-btns .tp-b1'); await page.waitForTimeout(3500);
    const g = await page.evaluate(() => ({ done: localStorage.getItem('sadrazam_talim'), on: document.body.classList.contains('talim-on'), nux: _nuxGame, items: playerItems.slice(), fq: forcedQueue.map(c => c.id) }));
    L.ok(g.done === 'done' && !g.on && g.nux && g.items.every(x => x === null) && !g.fq.some(id => /nux_katip/.test(id)), 'atlayınca ilk saltanat başladı, Usturlap verilmedi', g);
    L.ok(!errs.length, 'hata yok (C)', errs);
    await browser.close();
  }
  // ── F) Çizgi romanın son karesinden doğrudan oyuna ──
  {
    const { browser, page, errs } = await L.open({ engine, noSeed: true, talim: true, locale: EN ? 'en-US' : 'tr-TR' });
    await page.waitForTimeout(1200);
    await page.evaluate((l) => document.querySelector(`#lang-pick .lp-${l}`).click(), lang); await page.waitForTimeout(1700);
    const sk = await page.evaluate(() => document.querySelector('#talim-comic .tc-skip').textContent);
    L.ok(/Hikâyeyi atla|Skip story/.test(sk), 'çizgi romanda "Hikâyeyi atla ›" (yalnız hikâye)', sk);
    for (let i = 0; i < 3; i++) { await page.mouse.click(195, 420); await page.waitForTimeout(650); }
    await page.waitForTimeout(600);
    const ch = await page.evaluate(() => ({ go: document.querySelector('#talim-comic .tc-go')?.textContent, all: document.querySelector('#talim-comic .tc-all')?.textContent, skipVis: getComputedStyle(document.querySelector('#talim-comic .tc-skip')).display !== 'none' }));
    L.ok(/EĞİTİME BAŞLA|START TUTORIAL/.test(ch.go || '') && /Eğitimi atla, oyuna başla|Skip tutorial, start playing/.test(ch.all || '') && !ch.skipVis, 'son karede iki açık seçenek: eğitime başla / eğitimi atla', ch);
    L.ok(await tapEl(page, '#talim-comic .tc-all') === true, '"Eğitimi atla, oyuna başla" dokunulabiliyor'); await page.waitForTimeout(3500);
    const g = await page.evaluate(() => ({ done: localStorage.getItem('sadrazam_talim'), comic: !!document.getElementById('talim-comic'), on: document.body.classList.contains('talim-on'), nux: _nuxGame, intro: getComputedStyle(document.getElementById('intro-screen')).display, items: playerItems.slice() }));
    L.ok(g.done === 'done' && !g.comic && !g.on && g.nux && g.intro === 'none' && g.items.every(x => x === null), 'romandan atlayınca ilk saltanat başladı, ana menü kapalı', g);
    await L.begin(page, { noClick: true });
    L.ok(await page.evaluate(() => !!currentCard), 'ilk kart geldi');
    L.ok(!errs.length, 'hata yok (F)', errs);
    await browser.close();
  }
  // ── G) Geçişlerde arkadaki ana menü hiç görünmüyor (açılış → dil → roman → eğitim → atla → mühür) ──
  {
    const PROBE = () => { window.__leak = 0; const IDS = ['brand-splash', 'ls-splash', 'lp-fade', 'talim-fade', 'lang-pick', 'talim-comic'];
      const tick = () => { try { const intro = document.getElementById('intro-screen'); if (intro && getComputedStyle(intro).display !== 'none' && !document.getElementById('culus-overlay')) { let v = 1; for (const id of IDS) { const e = document.getElementById(id); if (e) { const cs = getComputedStyle(e); if (cs.display !== 'none') v *= 1 - +cs.opacity; } } window.__leak = Math.max(window.__leak, v); } } catch (e) {} requestAnimationFrame(tick); };
      requestAnimationFrame(tick); };
    const { browser, page, errs } = await L.open({ engine, noSeed: true, talim: true, locale: EN ? 'en-US' : 'tr-TR', initScript: PROBE });
    const l1 = await page.evaluate(() => window.__leak);
    L.ok(l1 <= 0.02, 'açılış → dil seçimi: ana menü görünmedi', l1);
    await page.waitForTimeout(1200);
    await page.evaluate((l) => document.querySelector(`#lang-pick .lp-${l}`).click(), lang); await page.waitForTimeout(2200);
    const l2 = await page.evaluate(() => window.__leak);
    L.ok(l2 <= 0.02, 'dil seçimi → çizgi roman: ana menü görünmedi', l2);
    for (let i = 0; i < 4; i++) { await page.mouse.click(195, 420); await page.waitForTimeout(650); }
    await waitStep(page, 1);
    await tapEl(page, '#talim-panel .tp-skip'); await page.waitForTimeout(400);
    await tapEl(page, '#talim-panel .tp-btns .tp-b1'); await page.waitForTimeout(3500);
    const l3 = await page.evaluate(() => window.__leak);
    L.ok(l3 <= 0.02, 'roman → eğitim → atla → mühür töreni: ana menü görünmedi', l3);
    L.ok(!errs.length, 'hata yok (G)', errs);
    await browser.close();
  }
  // ── H) 6. derste "Eğitimi atla" → "Eğitime devam": Market düğmesi geri geliyor ──
  {
    const { browser, page, errs } = await L.open({ engine, noSeed: true, talim: true, locale: EN ? 'en-US' : 'tr-TR', initScript: () => { if (!sessionStorage.getItem('__h6')) { sessionStorage.setItem('__h6', '1'); localStorage.setItem('sadrazam_talim', JSON.stringify({ s: 6, cp: 5, st: null, k4: 'right', k4at: 3, gift: false, used: false })); } } });
    let s = await waitStep(page, 6, 8000); await page.waitForTimeout(2500);
    const b0 = await page.evaluate(() => document.querySelector('#talim-panel .tp-btns .tp-b1')?.textContent || '');
    await tapEl(page, '#talim-panel .tp-skip'); await page.waitForTimeout(400);
    await tapEl(page, '#talim-panel .tp-btns .tp-b2'); await page.waitForTimeout(500);
    const b1 = await page.evaluate(() => document.querySelector('#talim-panel .tp-btns .tp-b1')?.textContent || '');
    L.ok(s.step === 6 && b0 && b1 === b0, '6. ders: vazgeçince Market düğmesi yerinde', [s.step, b0, b1]);
    L.ok(await tapEl(page, '#talim-panel .tp-btns .tp-b1') === true, 'Market düğmesine yine dokunulabiliyor'); await page.waitForTimeout(900);
    L.ok(await page.evaluate(() => document.getElementById('akce-screen').classList.contains('visible')), 'Market açıldı');
    L.ok(!errs.length, 'hata yok (H)', errs);
    await browser.close();
  }
  // ── D) Eski oyuncu / verisi olan kurulum: talim hiç yok ──
  {
    const { browser, page, errs } = await L.open({ engine, talim: true, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_lang: lang } });
    await page.waitForTimeout(800);
    const s = await page.evaluate(ST);
    L.ok(!s.comic && !s.on && s.done === null, 'oynamış oyuncuya talim gösterilmiyor', s);
    L.ok(!errs.length, 'hata yok (D)', errs);
    await browser.close();
  }
  // ── E) 320×568: kâtip paneli kartın metnini örtmüyor, düğmelere ulaşılıyor ──
  {
    const { browser, page, errs } = await L.open({ engine, w: 320, h: 568, noSeed: true, talim: true, locale: EN ? 'en-US' : 'tr-TR' });
    await toRoom(page); await page.waitForTimeout(1500);
    const m = await page.evaluate(() => { const ct = document.getElementById('card-text').getBoundingClientRect(), p = document.getElementById('talim-panel').getBoundingClientRect(), sk = document.querySelector('#talim-panel .tp-skip').getBoundingClientRect();
      return { textBottom: Math.round(ct.bottom), panelTop: Math.round(p.top), skipIn: sk.bottom <= innerHeight + 1, w: document.documentElement.scrollWidth }; });
    L.ok(m.panelTop >= m.textBottom - 4 && m.skipIn && m.w <= 320, '320×568: panel kart metninin altında, atla bağlantısı ekranda', m);
    if (OUT) await page.screenshot({ path: `${OUT}/talim_320_${engine || 'chromium'}.png` });
    L.ok(!errs.length, 'hata yok (E)', errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
