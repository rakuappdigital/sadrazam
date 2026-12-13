// Ölüm ekranı emanet teklifi (akçe yetersiz → Market, sonra satın alma) · Tam Sürüm oyuncusu: 2. yıl ödülü Yıl Sonu'nda,
// ücretsiz pencere YOK · hareketi azalt: toz yok · sahip olunan her şey varken emanet yok
const L = require('./lib.js');
(async () => {
  const [engine, lang] = process.argv.slice(2);
  const { browser, ctx, page, errs, bad } = await L.open({ engine, ls: { sadrazam_lang: lang || 'tr', sadrazam_akce: '1', sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' } });
  const G = (f, ...a) => page.evaluate(f, ...a);
  const tapEl = async (sel) => { const p = await G((sel) => { const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, hit: !!t && (t === e || e.contains(t)) }; }, sel); if (!p || !p.hit) return false; await page.mouse.click(p.x, p.y); return true; };
  await L.begin(page);
  await L.playUntil(page, s => s.cp >= 5, 60);
  const em = await G(() => _emanet && { ..._emanet });
  // bildirim bir kez gösterildi mi
  L.ok(em && em.said === 1, 'emanet bildirimi ilk karttan sonra bir kez gösterildi', em);
  // ölüm: gerçek akış (güç 0 → oyun sonu), İkinci Şans'ı reddet
  await G(() => { stats.hazine = 0; updateStatUI(); checkGameOver(); });
  let over = false; for (let i = 0; i < 80 && !over; i++) { await page.waitForTimeout(500); over = await G(() => { const sc = [...document.querySelectorAll('#second-chance-overlay button')].filter(b => b.getClientRects().length); const no = sc.find(b => /ghost/.test(b.className)) || sc[sc.length - 1]; if (no) no.click(); document.getElementById('death-scene')?.click(); document.querySelector('#execution-overlay')?.click(); return document.getElementById('gameover-screen').classList.contains('visible'); }); }
  L.ok(over, 'oyun sonu ekranı açıldı');
  await page.waitForTimeout(800);
  const off = await G(() => { const el = document.getElementById('gameover-cosm'); return el ? { cls: el.className, offer: !!el.querySelector('.em-offer'), name: el.querySelector('.em-n')?.textContent, btn: !!el.querySelector('.em-buy'), w: Math.round(el.getBoundingClientRect().width) } : null; });
  L.ok(off && off.offer && off.btn && /go-emanet/.test(off.cls), 'ölüm ekranında emanet teklifi var', off);
  await G(() => document.getElementById('gameover-cosm').scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
  await page.screenshot({ path: `out/go_emanet_${engine}_${lang}.png` });
  // Altın Toz emaneti kararlarda %4,5 ihtimalle +1 akçe verir → bakiye 1'den büyük olabilir; dokunuştan hemen önceki bakiye esas
  const A0 = await G(() => getAkceBalance());
  L.ok(A0 < (await G(() => EMANET_PRICE)), 'bakiye emanet bedelinden az (teklif yetersiz akçe yolunu sınar)', A0);
  L.ok(await tapEl('#gameover-cosm .em-buy'), 'teklif düğmesine dokunulabiliyor'); await page.waitForTimeout(900);
  const EP = await G(() => EMANET_PRICE); // emanet bedeli oyundan (sabit yazma)
  const poor = await G(() => ({ a: getAkceBalance(), own: _emanetOwned(), msg: document.querySelector('#gameover-cosm .em-msg').textContent, market: document.getElementById('akce-screen').classList.contains('visible') }));
  L.ok(poor.a === A0 && !poor.own && new RegExp(String(EP)).test(poor.msg) && poor.market, 'akçe yetmeyince: akçe düşmedi, uyarı yazıldı, Market açıldı', poor);
  await G(() => { addAkce(EMANET_PRICE); updateAkceUI(); const x = document.querySelector('#akce-screen .market-close, #akce-close, #akce-screen button[aria-label]'); try { hideAkceScreen(); } catch (e) { document.getElementById('akce-screen').classList.remove('visible'); } }); await page.waitForTimeout(500);
  const mk = await G(() => document.getElementById('akce-screen').classList.contains('visible'));
  if (mk) await G(() => { [...document.querySelectorAll('#akce-screen button')].filter(b => b.getClientRects().length && /kapat|close/i.test(b.textContent))[0]?.click(); }); await page.waitForTimeout(500);
  L.ok(await tapEl('#gameover-cosm .em-buy'), 'Market kapandıktan sonra teklif düğmesine yeniden dokunulabiliyor'); await page.waitForTimeout(400);
  const rich = await G(() => ({ a: getAkceBalance(), own: _emanetOwned(), btn: !!document.querySelector('#gameover-cosm .em-buy'), c: _cosmGet() }));
  L.ok(rich.a === A0 && rich.own && !rich.btn, `akçe gelince emanet ${EP} akçeye kalıcı alındı`, rich);
  // ── Tam Sürüm oyuncusu: her kozmetik türünden bir şeyi var → emanet yok; 2. yıl sonunda ücretsiz pencere yok, ödül Yıl Sonu'nda
  await G(() => { try { restartGame(); } catch (e) {} }); await page.waitForTimeout(1200);
  await G(() => { document.querySelectorAll('#starter-offer button, .ip-box button, #rating-prompt button').forEach(b => b.click()); _setFullVersionUnlocked(true); const o = _cosmGet(); o.bar = true; o.barSel = 'off'; o.toz = true; o.tozSel = 'on'; o.ciniOwn = ['iznik']; o.ciniSel = 'off'; o.kaftanOwn = ['hunkar']; o.kaftanSel = 'hunkar'; _cosmSet(o); localStorage.removeItem('sadrazam_earned_y2'); });
  await L.begin(page);
  const fv = await G(() => ({ em: _emanet, bar: document.getElementById('game').classList.contains('bar-sedef'), frame: document.getElementById('card').className, badge: document.querySelector('#kf-badge img').getAttribute('src') }));
  L.ok(fv.em === null && !fv.bar && !/frame-/.test(fv.frame) && /hunkar/.test(fv.badge), 'her türe sahip oyuncuda emanet yok; "kapalı" seçimleri ezilmedi; köşede Hünkâr kaftan', fv);
  // hareketi azalt → toz çıkmaz
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const dustRM = await (async () => { for (let i = 0; i < 25; i++) { if (await G(() => !isAnimating && currentCard && !currentCard.type && !document.getElementById('card').classList.contains('no-swipe') && !_ysModalOpen())) break; await L.step(page); await page.waitForTimeout(350); } const r = await G(() => { const b = document.getElementById('card').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); await page.mouse.move(r[0], r[1]); await page.mouse.down(); let d = 0; for (let i = 1; i <= 12; i++) { await page.mouse.move(r[0] + i * 12, r[1]); await page.waitForTimeout(16); d = Math.max(d, await G(() => document.querySelectorAll('.km-dust').length)); } await page.mouse.up(); await page.waitForTimeout(1200); return d; })();
  L.ok(dustRM === 0, '"hareketi azalt" açıkken toz zerresi çıkmıyor', dustRM);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // 2. yılın sonuna kadar oyna: Yıl Sonu'nda ödül satırı; ücretsiz pencere/ödeme ekranı yok; 3. yıla geçilir
  let ys2 = null, sawLimit = false;
  for (let i = 0; i < 700; i++) {
    const s = await G(() => ({ cp: cardsPlayed, year, over: isGameOver, limit: !!document.getElementById('free-limit-overlay') || document.getElementById('paywall-screen').classList.contains('visible'), ys: document.getElementById('yil-sonu') ? document.getElementById('yil-sonu').innerText : null }));
    if (s.limit) sawLimit = true;
    if (s.ys && s.year >= 2 && /İKİ YIL|TWO YEARS/.test(s.ys)) { ys2 = s.ys; await page.screenshot({ path: `out/ys2_${engine}_${lang}.png` }); }
    if (s.over) break;
    if (s.year >= 3) {
      // Yıl Sonu ekranı yıl ilerledikten ~350ms sonra açılır (_fermanKick) — yarışı önlemek için bekle (6 Aralık 2026)
      if (!ys2) for (let k = 0; k < 15; k++) { const t = await G(() => document.getElementById('yil-sonu') ? document.getElementById('yil-sonu').innerText : null); if (t && /İKİ YIL|TWO YEARS/.test(t)) { ys2 = t; break; } await page.waitForTimeout(200); }
      break;
    }
    await L.step(page); await page.waitForTimeout(300);
  }
  const end = await G(() => ({ year, over: isGameOver, c: _cosmGet(), key: localStorage.getItem('sadrazam_earned_y2'), kaft: _kaftanKey() }));
  // rastgele ölüm: 3. yıldan önce YA DA tam 2. yılın son kartında (ölüm yıl sonu töreninden önce işlenir → ödül verilmez, doğru)
  if (end.over && (end.year < 3 || (!ys2 && end.key === null))) console.log('NOT: Tam Sürüm oyunu 3. yıldan önce ya da 2. yıl sınırında bitti (rastgele ölüm) — 2. yıl adımları atlandı', JSON.stringify({ year: end.year }));
  else {
    L.ok(!sawLimit && end.year >= 3, 'Tam Sürüm oyuncusu 3. yıla geçti; ücretsiz pencere/ödeme ekranı çıkmadı', end);
    L.ok(!!ys2, 'Yıl Sonu ekranında 2. yıl ödül satırı göründü', ys2 && ys2.slice(0, 200));
    L.ok(end.key === '1' && end.c.kaftanOwn.includes('zumrut') && end.c.kaftanOwn.includes('hunkar') && end.kaft === 'hunkar', 'Zümrüt kaftan eklendi; oyuncunun giydiği Hünkâr kaftan değişmedi', end);
  }
  console.log('errs', JSON.stringify(errs), 'bad', JSON.stringify(bad.slice(0, 5)));
  L.ok(errs.length === 0 && bad.length === 0, 'sayfa hatası / 404 yok', [errs, bad]);
  const f = L.sum(); await browser.close(); process.exit(f ? 1 : 0);
})();
