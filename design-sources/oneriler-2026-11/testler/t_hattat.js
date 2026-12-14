// Hattat Kaftanı (13 Aralık 2026, kullanıcı onayıyla AÇIK; __hattat_demo=0 kapatır): Ramazan Hikâyesi'nin 6. bölüm ödülü, satılmaz, +5 Ulema.
// (1) Bayrak KAPALI: hiçbir yerde görünmez, sahiplik sayılmaz, ödül eskisi gibi (Hünkâr); (2) açık (__hattat_demo=1): Market'te
// 4. kutu SATILMAZ, önizlemede satın alma yok, menü panelinde siluet, 6. bölümde kazanılır + giyilir (sol seçim), +5 Ulema, köşe
// rozeti, kazanınca panelde gerçek görsel. SHOTS=<klasör> verilirse ekran görüntüsü alır (öneri sayfası için).
// node t_hattat.js [engine] [lang]
const L = require('./lib.js');
const fs = require('fs');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
const SHOTS = process.env.SHOTS || '';
const BASE = { sadrazam_lang: lang, sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1', sadrazam_full_unlocked: '1', __dp_now: '2027-03-08T12:00:00', sadrazam_akce: '40' };
const FIVE = JSON.stringify({ ramazan27: { n: 5, c: ['L', 'R', 'L', 'R', 'L'] } });
const shot = async (page, name, clip) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true });
  await page.evaluate(() => { try { getSelection().removeAllRanges(); } catch (e) {} }); await page.screenshot({ path: `${SHOTS}/${lang}_${name}.png`, ...(clip ? { clip } : {}) }); };

async function openMarketKaftan(page) {
  await page.evaluate(() => { const b = document.getElementById('btn-akcesystem'); b && b.click(); });
  await page.waitForTimeout(700);
  await page.evaluate(() => { const t = [...document.querySelectorAll('#market-tabs button, #market-tabs [data-tab]')].find(b => /kozmet|cosmet/i.test(b.textContent)); t && t.click(); });
  await page.waitForTimeout(600);
  await page.evaluate(() => { const r = document.querySelector('.mc-cosm[data-id="kaftan"]'); r && r.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(300);
}
async function playToDp(page) {
  const keep = () => page.evaluate(() => { ['saray', 'yeniçeri', 'ulema', 'hazine'].forEach(k => { stats[k] = 50; }); if (typeof health === 'number') health = Math.max(health, 80); if (typeof sultanSabir === 'number') sultanSabir = Math.max(sultanSabir, 60); });
  const r = await L.playUntil(page, async () => { await keep(); return page.evaluate(() => !!(currentCard && currentCard._dp) && !isAnimating); }, 140);
  return r.ok;
}
async function calm(page) {
  for (let i = 0; i < 20; i++) {
    const ok = await page.evaluate(() => { if (isAnimating || !currentCard || !currentCard._dp) return false; const c = document.getElementById('card').getBoundingClientRect(); const e = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return !!(e && e.closest('#card')); });
    if (ok) return true;
    await page.evaluate(() => { document.querySelectorAll('#coach-overlay button, #ferman-overlay button, #yil-sonu button').forEach(b => b.getClientRects().length && b.click()); });
    await page.waitForTimeout(400);
  }
  return false;
}
async function swipe(page, dir) {
  const c = await page.$eval('#card', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await page.mouse.move(c[0], c[1]); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(c[0] + (dir === 'right' ? 1 : -1) * i * 30, c[1]);
  await page.mouse.up(); await page.waitForTimeout(900);
}

(async () => {
  // ── 1) Bayrak KAPALI
  {
    const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, __hattat_demo: '0', sadrazam_donem: FIVE, sadrazam_cosmetics: JSON.stringify({ kaftan: true, kaftanOwn: ['hattat'] }) } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    const st = await G(() => ({ on: _hattatOn(), own: _kaftanOwnedK('hattat'), key: _kaftanKey(), rw: !!document.querySelector('#dp-panel .dp-rw'), foot: (document.querySelector('#dp-panel .dp-f') || {}).textContent || '' }));
    L.ok(!st.on && !st.own && st.key !== 'hattat', 'kapalı: eski "kaftan:true" ve kaftanOwn içindeki hattat sahiplik SAYILMAZ', st);
    L.ok(!st.rw && !/Hattat|Calligrapher/.test(st.foot), 'kapalı: Ramazan panelinde Hattat yok', st);
    await openMarketKaftan(page);
    const mk = await G(() => ({ tiles: document.querySelectorAll('.mc-cosm[data-id="kaftan"] .cf-tile').length, gift: !!document.querySelector('.mc-gift, .cf-tile.gift') }));
    L.ok(mk.tiles === 3 && !mk.gift, 'kapalı: Market kaftan satırı eskisi gibi (3 kutu, satılmaz kutu yok)', mk);
    await G(() => showCosmVariantPreview('kaftan', 'zumrut')); await page.waitForTimeout(400);
    const pv = await G(() => ({ sw: document.querySelectorAll('#cv-preview .kp-sw .sw').length, h: !!document.querySelector('#cv-preview .sw[data-k="hattat"]') }));
    L.ok(pv.sw === 4 && !pv.h, 'kapalı: önizleme şeridi eskisi gibi (sade + 3)', pv);
    await browser.close();
    // 6. bölüm ödülü eskisi gibi (ilk sahip olunmayan: Hünkâr)
    const b2 = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, __hattat_demo: '0', sadrazam_donem: FIVE } });
    await L.begin(b2.page);
    const got = await playToDp(b2.page) && await calm(b2.page);
    if (got) await swipe(b2.page, 'left');
    const r = await b2.page.evaluate(() => ({ dp: JSON.parse(localStorage.getItem('sadrazam_donem') || '{}').ramazan27, cos: JSON.parse(localStorage.getItem('sadrazam_cosmetics') || '{}') }));
    L.ok(got && r.dp && r.dp.n === 6 && r.dp.got && r.dp.got.k === 'hunkar' && !(r.cos.kaftanOwn || []).includes('hattat'), 'kapalı: 6. bölüm ödülü eskisi gibi Hünkâr Kaftanı', r);
    L.ok(errs.length === 0 && b2.errs.length === 0, 'kapalı: sayfa hatası yok', [...errs, ...b2.errs]);
    await b2.browser.close();
  }

  // ── 2) Bayrak AÇIK (demo)
  {
    const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, sadrazam_donem: FIVE, sadrazam_cosmetics: JSON.stringify({ kaftanOwn: ['zumrut'], kaftanSel: 'zumrut' }) } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await page.waitForTimeout(400);
    L.ok(await G(() => _hattatOn() && localStorage.getItem('__hattat_demo') === null), 'varsayılan: bayrak açık (anahtar yokken)');
    const p0 = await G(() => { const i = document.querySelector('#dp-panel .dp-rw'); return { rw: !!i, sil: !!i && i.classList.contains('sil'), foot: (document.querySelector('#dp-panel .dp-f') || {}).textContent || '', r: (() => { const p = document.getElementById('dp-panel'); if (!p || !i) return null; const a = p.getBoundingClientRect(), b = i.getBoundingClientRect(); return { inside: b.left >= a.left && b.right <= a.right && b.top >= a.top && b.bottom <= a.bottom }; })() }; });
    L.ok(p0.rw && p0.sil && p0.r && p0.r.inside, 'açık: Ramazan panelinde ödül silueti, panelin içinde', p0);
    L.ok(/Hattat|Calligrapher/.test(p0.foot), 'açık: panel altı ödülü Hattat Kaftanı diye yazar', p0.foot);
    await shot(page, '1_menu_panel', await G(() => { const r = document.getElementById('dp-panel').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top - 90), width: innerWidth, height: Math.min(innerHeight - Math.max(0, r.top - 90), r.height + 180) }; }));
    await openMarketKaftan(page);
    const mk = await G(() => { const t = document.querySelector('.mc-cosm[data-id="kaftan"] .cf-tile[data-k="hattat"]'); return { tiles: document.querySelectorAll('.mc-cosm[data-id="kaftan"] .cf-tile').length, locked: !!t && t.classList.contains('locked'), p: t ? t.querySelector('.cf-p').textContent : '', gift: !!document.querySelector('.mc-gift') }; });
    L.ok(mk.tiles === 4 && mk.locked && /SATILMAZ|NOT SOLD/.test(mk.p) && mk.gift, 'açık: Market\'te 4. kutu kilitli "satılmaz" + açıklama', mk);
    await shot(page, '2_market_row', await G(() => { const r = document.querySelector('.mc-cosm[data-id="kaftan"]').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top - 8), width: innerWidth, height: r.height + 16 }; }));
    await G(() => document.querySelector('.mc-cosm[data-id="kaftan"] .cf-tile[data-k="hattat"]').click()); await page.waitForTimeout(500);
    const pv = await G(() => ({ buy: !!document.querySelector('#cv-preview .cp-buy'), wear: !!document.querySelector('#cv-preview .cp-wear'), price: (document.querySelector('#cv-preview .cp-price') || {}).textContent || '', gift: !!document.querySelector('#cv-preview .kp-gift'), locked: !!document.querySelector('#cv-preview .kp-img.locked') }));
    L.ok(!pv.buy && !pv.wear && pv.gift && pv.locked && /satılmaz|never sold/.test(pv.price), 'açık: önizlemede satın alma/giy yok, "satılmaz"', pv);
    await shot(page, '3_preview_locked');
    const ak0 = await G(() => getAkceBalance());
    await G(() => { const b = document.querySelector('#cv-preview .cp-close'); b && b.click(); }); await page.waitForTimeout(300);
    await G(() => { const s = document.getElementById('akce-screen'); const x = s && s.querySelector('.akce-close, #akce-back, #btn-akce-back, .close-btn'); if (x) x.click(); else if (s) s.style.display = 'none'; }); await page.waitForTimeout(400);
    await browser.close();

    // 6. bölüm → kazan + giy (sol: "Kaftanı törenle giy"), sonra yeni saltanatta +5 Ulema + köşe rozeti
    const b2 = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, sadrazam_donem: FIVE, sadrazam_cosmetics: JSON.stringify({ kaftanOwn: ['zumrut'], kaftanSel: 'zumrut' }) } });
    const P = b2.page, H = (f, ...a) => P.evaluate(f, ...a);
    await L.begin(P);
    const got = await playToDp(P) && await calm(P);
    for (let i = 0; i < 12 && await H(() => { const b = document.getElementById('card-back'); return !!b && getComputedStyle(b).visibility !== 'hidden'; }); i++) await P.waitForTimeout(250);
    await H(() => { const n = document.getElementById('notice-strip'); n && n.classList.add('hidden'); });
    if (got) await shot(P, '4_chapter6_card');
    const ak1 = await H(() => getAkceBalance());
    if (got) await swipe(P, 'left');
    await P.waitForTimeout(500);
    const notice = await H(() => (document.getElementById('notice-strip') || {}).textContent || '');
    for (let i = 0; i < 12 && await H(() => { const b = document.getElementById('card-back'); return !!b && getComputedStyle(b).visibility !== 'hidden'; }); i++) await P.waitForTimeout(250);
    if (got) await shot(P, '5_reward_notice');
    const r = await H(() => ({ dp: JSON.parse(localStorage.getItem('sadrazam_donem') || '{}').ramazan27, cos: JSON.parse(localStorage.getItem('sadrazam_cosmetics') || '{}'), key: _kaftanKey(), badge: (document.querySelector('#kf-badge img') || {}).getAttribute && document.querySelector('#kf-badge img').getAttribute('src'), ak: getAkceBalance() }));
    L.ok(got && r.dp && r.dp.n === 6 && r.dp.got && r.dp.got.k === 'hattat', 'açık: 6. bölümde Hattat Kaftanı kazanıldı', r.dp);
    L.ok(r.cos.kaftanOwn.includes('hattat') && r.cos.kaftanSel === 'hattat' && r.key === 'hattat', 'açık: sol seçimle hemen giyildi', r.cos);
    L.ok(/hattat/.test(r.badge || ''), 'açık: köşe rozetinde Hattat Kaftanı', r.badge);
    L.ok(r.ak === ak1, 'açık: ödül akçe vermez/almaz', { ak1, ak: r.ak });
    L.ok(/Hattat|Calligrapher/.test(notice), 'açık: ödül bildirimi Hattat Kaftanı der', notice);
    await shot(P, '6_badge', { x: 0, y: 0, width: 390, height: 160 });
    // yeni saltanat: +5 Ulema
    const u = await H(() => { const s0 = selectedSultan.stats.ulema; startGame(); return { want: Math.min(100, (s0 ?? 50) + 5), got: stats.ulema }; });
    L.ok(u.got === u.want, 'açık: Hattat Kaftanı saltanatı +5 Ulema ile başlatır', u);
    // ölüm ekranı / defter görseli (_kaftanImg)
    const img = await H(() => _kaftanImg());
    L.ok(/item-kaftan-hattat/.test(img), 'açık: ölüm ekranı/Defter görseli Hattat', img);
    L.ok(b2.errs.length === 0 && errs.length === 0, 'açık: sayfa hatası yok', [...errs, ...b2.errs]);
    await b2.browser.close();

    // Menü paneli kazanıldıktan sonra gerçek görsel; Market'te giyili
    const b3 = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, sadrazam_donem: JSON.stringify({ ramazan27: { n: 6, c: ['L', 'R', 'L', 'R', 'L', 'L'], got: { t: 'kaftan', k: 'hattat', nm: ['Hattat Kaftanı', "Calligrapher's Kaftan"] } } }), sadrazam_cosmetics: JSON.stringify({ kaftanOwn: ['zumrut', 'hattat'], kaftanSel: 'hattat' }) } });
    await b3.page.waitForTimeout(400);
    const p1 = await b3.page.evaluate(() => { const i = document.querySelector('#dp-panel .dp-rw'); return { rw: !!i, sil: !!i && i.classList.contains('sil') }; });
    L.ok(p1.rw && !p1.sil, 'açık: kazanınca panelde gerçek görsel', p1);
    await shot(b3.page, '7_menu_done', await b3.page.evaluate(() => { const r = document.getElementById('dp-panel').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top - 90), width: innerWidth, height: Math.min(innerHeight - Math.max(0, r.top - 90), r.height + 180) }; }));
    await openMarketKaftan(b3.page);
    const mk3 = await b3.page.evaluate(() => { const t = document.querySelector('.mc-cosm[data-id="kaftan"] .cf-tile[data-k="hattat"]'); return { on: !!t && t.classList.contains('on'), locked: !!t && t.classList.contains('locked') }; });
    L.ok(mk3.on && !mk3.locked, 'açık: Market\'te giyili (TAKILI)', mk3);
    await shot(b3.page, '8_market_owned', await b3.page.evaluate(() => { const r = document.querySelector('.mc-cosm[data-id="kaftan"]').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top - 8), width: innerWidth, height: r.height + 16 }; }));
    // 320×568: panel + siluet sığıyor mu
    await b3.browser.close();
    const b4 = await L.open({ engine, w: 320, h: 568, ls: { ...BASE, sadrazam_donem: FIVE } });
    await b4.page.waitForTimeout(400);
    const s4 = await b4.page.evaluate(() => { const p = document.getElementById('dp-panel'), i = p && p.querySelector('.dp-rw'); if (!p || !i) return null; const a = p.getBoundingClientRect(), b = i.getBoundingClientRect(), k = p.querySelector('.dp-left').getBoundingClientRect(); return { inside: b.left >= a.left - 0.5 && b.right <= a.right + 0.5 && b.top >= a.top - 0.5 && b.bottom <= a.bottom + 0.5, overlap: k.right > b.left + 0.5, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    L.ok(s4 && s4.inside && !s4.overlap && s4.sw <= s4.iw, '320×568: siluet panelde, yazıya binmiyor', s4);
    await shot(b4.page, '9_menu_320');
    L.ok(b4.errs.length === 0, '320: sayfa hatası yok', b4.errs);
    await b4.browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
