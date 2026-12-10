// Af Fermanı (9 Aralık 2026 · İ-A Ö-B AM-B MK-A F-B KF-B) testi. node t_af.js [engine] [çıktıKlasörü]
// Mağaza taklit edilir: _rcReady + window.RevenueCatPurchases + _akceProducts (gerçek akış processAkceTransactions'tan geçer).
const L = require('./lib.js');
const engine = process.argv[2], OUT = process.argv[3] || null;
const AFP = { 10: [19.99, '₺19,99'], 25: [39.99, '₺39,99'], 60: [69.99, '₺69,99'] };
// sayfaya mağaza taklidi kur
const STORE = (page, opts = {}) => page.evaluate(([AFP, opts]) => {
  window.__txs = window.__txs || []; window.__buyCalls = 0;
  AF_PACKS.forEach(p => { const v = AFP[p.amount]; _akceProducts[p.productId] = { identifier: p.productId, price: v[0], priceString: v[1], currencyCode: 'TRY' }; });
  _rcReady = true;
  window.RevenueCatPurchases = {
    purchaseStoreProduct: async ({ product }) => {
      window.__buyCalls++;
      await new Promise(r => setTimeout(r, 150));
      if (window.__cancelNext) { window.__cancelNext = false; const e = new Error('cancel'); e.userCancelled = true; throw e; }
      window.__txs.push({ transactionIdentifier: 'tx' + (window.__txs.length + 1) + '_' + Date.now(), productIdentifier: product.identifier });
      return { customerInfo: { nonSubscriptionTransactions: window.__txs.slice() } };
    },
    getCustomerInfo: async () => ({ customerInfo: { nonSubscriptionTransactions: window.__txs.slice() } }),
  };
}, [AFP, opts]);
const vis = (sel) => (s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; })(sel);
// öğe gerçekten en üstte mi (dokunulabilir mi)
const HIT = (sel) => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length) return 'yok'; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect();
  if (b.top < 0 || b.bottom > innerHeight + 1) return 'ekran dışı ' + Math.round(b.top) + '-' + Math.round(b.bottom);
  const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!t && (t === e || e.contains(t)) ? true : (t ? (t.id || t.className) : 'yok'); };
const tap = async (page, sel) => { const ok = await page.evaluate(HIT, sel); if (ok !== true) return ok; const b = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); await page.mouse.click(b[0], b[1]); return true; };
const closeFerman = async (page) => { for (let i = 0; i < 10 && await page.evaluate(() => !!document.getElementById('ferman-overlay')); i++) { await page.evaluate(() => document.querySelectorAll('#ferman-overlay button').forEach(b => b.click())); await page.waitForTimeout(600); } };
const die = (page) => page.evaluate(() => { triggerGameOver('Test ölümü', 'hazine_0'); });
const SC = () => ({ ov: !!document.getElementById('second-chance-overlay'), card: !!document.getElementById('second-chance-af-btn'),
  txt: document.getElementById('second-chance-af-btn')?.innerText.replace(/\s+/g, ' ').trim() || null, empty: document.getElementById('second-chance-af-btn')?.classList.contains('empty'),
  af: getAfBalance(), over: isGameOver, market: document.getElementById('akce-screen').classList.contains('visible'),
  tab: document.querySelector('#market-tabs .market-tab.on')?.dataset.tab, afSec: (() => { const e = document.getElementById('market-af'); return !!e && e.getClientRects().length > 0; })() });

(async () => {
  const lang = engine === 'webkit' ? 'en' : 'tr', en = lang === 'en';
  // ── 1) Menü + market (Af hiç yok) ──
  {
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '4', sadrazam_akce: '40', sadrazam_lang: lang } });
    const w0 = await page.evaluate(() => ({ afHidden: document.querySelector('#intro-wallet .iw-af').hidden, afVis: (() => { const e = document.querySelector('#intro-wallet .iw-af'); return e.getClientRects().length > 0; })(), txt: document.getElementById('intro-wallet').innerText.replace(/\s+/g, ' ') }));
    L.ok(w0.afHidden && !w0.afVis, 'hiç Af almamış oyuncunun cüzdanında Af bölümü yok', w0);
    // KF-B: kozmetik fiyatları
    const kf = await page.evaluate(() => ({ bar: COSMETICS.bar.price, toz: COSMETICS.toz.price, kedi: COSMETICS.kedi.price, cini: CINI_FRAMES.map(f => f.price), oda: ODA_ROOMS.map(r => r.price), kaftan: COSMETICS.kaftan.opts.map(o => o[3]), kalem: COSMETICS.kalem.opts.map(o => o[3]), tugra: COSMETICS.tugra.opts.map(o => o[3]), muhur: COSMETICS.muhur.opts.map(o => o[3]), em: EMANET_PRICE, items: Object.values(ITEMS).map(i => i.price).filter(Boolean), sc: SECOND_CHANCE_AKCE_COST }));
    L.ok(kf.bar === 18 && kf.toz === 12 && kf.kedi === 12 && kf.cini.every(p => p === 12) && kf.oda.join() === '18,22,22,25' && kf.kaftan.join() === '8,8,18' && kf.kalem.join() === '8,8,8' && kf.tugra.every(p => p === 8) && kf.muhur.join() === '12,12,12,18' && kf.em === 8,
      'KF-B: kozmetik fiyatları 1,5 kat (eşlemeye göre)', kf);
    L.ok(kf.items.join() === '7,5,7,7,5' && kf.sc === 3, 'eşya fiyatları ve İkinci Şans (3 akçe) değişmedi', kf);
    // market AF sekmesi — mağaza yok (web): satırlar var, fiyat "…"
    await page.evaluate(() => showAkceScreen()); await page.waitForTimeout(500);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#market-tabs .market-tab')].map(b => ({ t: b.dataset.tab, txt: b.innerText.trim(), fit: b.scrollWidth <= b.clientWidth + 1 })));
    L.ok(tabs.length === 4 && tabs[3].t === 'af' && tabs[3].txt === (en ? 'PARDON' : 'AF') && tabs.every(x => x.fit), 'Market\'te 4 sekme, sonuncusu AF, yazılar sığıyor', tabs);
    L.ok(await tap(page, '.market-tab[data-tab="af"]') === true, 'AF sekmesine dokunulabiliyor'); await page.waitForTimeout(400);
    const m0 = await page.evaluate(() => ({ sec: (() => { const e = document.getElementById('market-af'); return e.getClientRects().length > 0; })(), akce: document.getElementById('market-akce').getClientRects().length > 0,
      rows: [...document.querySelectorAll('#af-pack-list .af-pack')].map(b => ({ a: b.dataset.amount, name: b.querySelector('.af-name').textContent, price: b.querySelector('.af-price').textContent, per: b.querySelector('.af-per').textContent, best: b.classList.contains('best'), flag: b.querySelector('.af-flag')?.textContent || null })),
      own: document.getElementById('af-own').textContent }));
    L.ok(m0.sec && !m0.akce && m0.rows.length === 3 && m0.rows.map(r => r.a).join() === '10,25,60', 'AF sekmesi açıldı: 10 / 25 / 60', m0);
    L.ok(m0.rows[1].best && m0.rows[1].flag && !m0.rows[0].best && !m0.rows[2].best, 'ortadaki (25) "en çok seçilen"', m0.rows);
    L.ok(m0.rows.every(r => r.price === '…' && r.per === ''), 'mağaza yokken fiyat "…", tane fiyatı gizli', m0.rows);
    L.ok(m0.rows[0].name === (en ? '10 Royal Pardons' : '10 Af Fermanı') && m0.own === (en ? 'You hold: 0 pardons' : 'Elindeki: 0 Af'), 'adlar ve "elindeki" doğru dilde', m0);
    // mağaza gelince fiyatlar ve tane fiyatı
    await STORE(page); await page.evaluate(() => updateAfPriceUI()); await page.waitForTimeout(200);
    const m1 = await page.evaluate(() => [...document.querySelectorAll('#af-pack-list .af-pack')].map(b => [b.querySelector('.af-price').textContent, b.querySelector('.af-per').textContent]));
    L.ok(m1[0][0] === '₺19,99' && m1[1][0] === '₺39,99' && m1[2][0] === '₺69,99' && /2,00/.test(m1[0][1]) && /1,60/.test(m1[1][1]) && /1,17/.test(m1[2][1]), 'mağaza fiyatları ve tane fiyatı (₺2,00 / ₺1,60 / ₺1,17)', m1);
    if (OUT) await page.screenshot({ path: `${OUT}/af_market_${engine || 'chromium'}.png` });
    // her satır dokunulabilir
    for (const a of [10, 25, 60]) L.ok(await page.evaluate(HIT, `#af-pack-list .af-pack[data-amount="${a}"]`) === true, `${a}'luk satıra dokunulabiliyor`);
    // vazgeçilen satın alma
    await page.evaluate(() => { window.__cancelNext = true; });
    await tap(page, '#af-pack-list .af-pack[data-amount="25"]'); await page.waitForTimeout(700);
    const c = await page.evaluate(() => ({ af: getAfBalance(), st: document.getElementById('af-status').textContent, dis: [...document.querySelectorAll('#af-pack-list .af-pack')].some(b => b.disabled), key: localStorage.getItem('sadrazam_af') }));
    L.ok(c.af === 0 && c.st === '' && !c.dis && c.key === null, 'vazgeçilen satın alma: Af eklenmedi, düğmeler açık', c);
    // gerçek satın alma (25) + çift dokunuş tek alım
    const calls0 = await page.evaluate(() => window.__buyCalls);
    await page.evaluate(() => { const b = document.querySelector('#af-pack-list .af-pack[data-amount="25"]'); b.click(); b.click(); });
    await page.waitForTimeout(1200);
    const b = await page.evaluate((c0) => ({ af: getAfBalance(), calls: window.__buyCalls - c0, led: JSON.parse(localStorage.getItem('sadrazam_af_ledger') || '{}'), st: document.getElementById('af-status').textContent, own: document.getElementById('af-own').textContent, akce: getAkceBalance() }), calls0);
    L.ok(b.af === 25 && b.calls === 1 && Object.values(b.led).join() === '25' && b.akce === 40, '25 Af alındı: bir kez, defterde, akçe değişmedi', b);
    L.ok(/25/.test(b.st) && b.own === (en ? 'You hold: 25 pardons' : 'Elindeki: 25 Af'), 'onay ve "elindeki 25"', b);
    // aynı işlem listesi tekrar gelirse (RevenueCat dinleyicisi) iki kez sayılmaz
    const dup = await page.evaluate(() => { processAkceTransactions({ nonSubscriptionTransactions: window.__txs.slice() }); localStorage.setItem('sadrazam_akce_tx_processed', '[]'); processAkceTransactions({ nonSubscriptionTransactions: window.__txs.slice() }); return [getAfBalance(), getAkceBalance()]; });
    L.ok(dup[0] === 25 && dup[1] === 40, 'aynı Af işlemi tekrar bildirilince iki kez eklenmedi (işlem listesi silinse bile defterden)', dup);
    // menüye dön: cüzdanda "25 AF | 40 AKÇE"
    await page.evaluate(() => hideAkceScreen()); await page.waitForTimeout(400);
    const w1 = await page.evaluate(() => ({ vis: document.querySelector('#intro-wallet .iw-af').getClientRects().length > 0, n: document.querySelector('#intro-wallet .af-balance-display').textContent, a: document.querySelector('#intro-wallet .akce-balance-display').textContent, wr: (() => { const r = document.getElementById('intro-wallet').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; })() }));
    L.ok(w1.vis && w1.n === '25' && w1.a === '40' && w1.wr[0] >= 0 && w1.wr[1] <= 390, 'menü cüzdanı: 25 AF | 40 AKÇE, ekrana sığıyor', w1);
    if (OUT) await page.screenshot({ path: `${OUT}/af_menu_${engine || 'chromium'}.png` });
    // cüzdanın Af kısmı → AF sekmesi; akçe kısmı → AKÇE sekmesi
    await tap(page, '#intro-wallet .iw-af'); await page.waitForTimeout(600);
    const t1 = await page.evaluate(() => ({ vis: document.getElementById('akce-screen').classList.contains('visible'), tab: document.querySelector('#market-tabs .market-tab.on').dataset.tab }));
    await page.evaluate(() => hideAkceScreen()); await page.waitForTimeout(300);
    await tap(page, '#intro-wallet .akce-balance-display'); await page.waitForTimeout(700);
    const t2 = await page.evaluate(() => ({ vis: document.getElementById('akce-screen').classList.contains('visible'), tab: document.querySelector('#market-tabs .market-tab.on').dataset.tab }));
    await page.evaluate(() => hideAkceScreen()); await page.waitForTimeout(300);
    L.ok(t1.vis && t1.tab === 'af' && t2.vis && t2.tab === 'akce', 'cüzdan: Af kısmı AF sekmesini, akçe kısmı AKÇE sekmesini açıyor', [t1, t2]);
    // ── 2) Ölüm: elinde Af var → MÜHÜRLE → oyun sürer ──
    await L.begin(page); await closeFerman(page);
    await page.evaluate(() => { _secondChanceOfferedThisGame = false; });
    await die(page); await page.waitForTimeout(900);
    const d1 = await page.evaluate(SC);
    L.ok(d1.ov && d1.card && !d1.empty && d1.txt.includes(en ? 'you hold 25' : 'elinde 25') && d1.txt.includes(en ? 'SEAL' : 'MÜHÜRLE'), 'ölüm ekranında Af kartı: elinde 25 · MÜHÜRLE', d1);
    const hits = await page.evaluate((h) => ['#second-chance-af-btn', '#second-chance-ad-btn', '#second-chance-akce-btn', '#second-chance-decline-btn'].map(s => (new Function('return ' + h))()(s)), HIT.toString());
    L.ok(hits.every(x => x === true), 'Af kartı, reklam, akçe ve vazgeç düğmelerinin hepsine dokunulabiliyor', hits);
    if (OUT) await page.screenshot({ path: `${OUT}/af_olum_${engine || 'chromium'}.png` });
    const cp0 = await page.evaluate(() => cardsPlayed), ak0 = await page.evaluate(() => getAkceBalance());
    L.ok(await tap(page, '#second-chance-af-btn') === true, 'Af kartına dokunuldu');
    await page.waitForTimeout(3200);
    const d2 = await page.evaluate(() => ({ af: getAfBalance(), over: isGameOver, ov: !!document.getElementById('second-chance-overlay'), card: !!currentCard, akce: getAkceBalance(), stats: Object.values(stats).every(v => v > 0 && v < 100) }));
    L.ok(d2.af === 24 && !d2.over && !d2.ov && d2.card && d2.akce === ak0 && d2.stats, 'Af kullanıldı: 24 kaldı, akçe harcanmadı, oyun sürüyor, barlar güvenli', d2);
    for (let i = 0; i < 6; i++) { await L.step(page); await page.waitForTimeout(400); }
    L.ok(await page.evaluate((c) => cardsPlayed > c && !isGameOver, cp0), 'kurtulduktan sonra kartlar oynanıyor');
    L.ok(!errs.length, 'hata yok (1-2)', errs);
    await browser.close();
  }
  // ── 3) Ölüm: elinde Af yok → karta dokun → Market AF sekmesi → al → ölüm ekranına dön → MÜHÜRLE ──
  {
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '4', sadrazam_akce: '0', sadrazam_lang: lang } });
    await STORE(page);
    await L.begin(page); await closeFerman(page);
    await die(page); await page.waitForTimeout(900);
    const e1 = await page.evaluate(SC);
    L.ok(e1.ov && e1.card && e1.empty && e1.txt.includes(en ? 'none left' : 'elinde yok') && e1.txt.includes(en ? 'GET' : 'AL'), 'Af yok: kart "elinde yok · AL"', e1);
    if (OUT) await page.screenshot({ path: `${OUT}/af_olum_bos_${engine || 'chromium'}.png` });
    L.ok(await tap(page, '#second-chance-af-btn') === true, 'boş Af kartına dokunuldu'); await page.waitForTimeout(700);
    const e2 = await page.evaluate(SC);
    L.ok(!e2.ov && e2.market && e2.tab === 'af' && e2.afSec && e2.over && e2.af === 0 && (await page.evaluate(() => window.__buyCalls)) === 0, 'satın alma başlamadı; Market AF sekmesinde açıldı, oyun bekliyor', e2);
    // önce satın almadan kapat → teklif geri gelir, hâlâ "elinde yok"
    L.ok(await tap(page, '#akce-x') === true, 'Market kapat düğmesine dokunulabiliyor'); await page.waitForTimeout(800);
    const e3 = await page.evaluate(SC);
    L.ok(e3.ov && !e3.market && e3.empty && e3.over, 'almadan kapatınca ölüm ekranına dönüldü, kart hâlâ "elinde yok"', e3);
    // tekrar → 10 Af al → Market kendiliğinden kapanır → kart MÜHÜRLE
    await tap(page, '#second-chance-af-btn'); await page.waitForTimeout(700);
    L.ok(await tap(page, '#af-pack-list .af-pack[data-amount="10"]') === true, '10\'luk satıra dokunuldu');
    await page.waitForTimeout(2200);
    const e4 = await page.evaluate(SC);
    L.ok(e4.ov && !e4.market && e4.card && !e4.empty && e4.af === 10 && e4.txt.includes(en ? 'you hold 10' : 'elinde 10'), 'aldıktan sonra Market kapandı, ölüm ekranında "elinde 10 · MÜHÜRLE"', e4);
    await tap(page, '#second-chance-af-btn'); await page.waitForTimeout(3200);
    const e5 = await page.evaluate(() => ({ af: getAfBalance(), over: isGameOver, ov: !!document.getElementById('second-chance-overlay'), card: !!currentCard }));
    L.ok(e5.af === 9 && !e5.over && !e5.ov && e5.card, 'Af kullanıldı (9 kaldı), oyun sürüyor', e5);
    // aynı oyunda ikinci ölüm: İkinci Şans bir daha sunulmaz (kural aynen)
    await page.evaluate(() => { const r = document.getElementById('second-chance-rescue-overlay'); r && r.remove(); });
    await die(page); await page.waitForTimeout(900);
    const e6 = await page.evaluate(() => ({ ov: !!document.getElementById('second-chance-overlay'), af: getAfBalance(), over: isGameOver }));
    L.ok(!e6.ov && e6.af === 9 && e6.over, 'aynı saltanatta ikinci ölümde teklif yok, Af düşmedi', e6);
    L.ok(!errs.length, 'hata yok (3)', errs);
    await browser.close();
  }
  // ── 4) Web (mağaza yok) + Af yok: kart görünmez, eski pencere aynen ──
  {
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '4', sadrazam_akce: '5', sadrazam_lang: lang } });
    await L.begin(page); await closeFerman(page);
    await die(page); await page.waitForTimeout(900);
    const f = await page.evaluate(() => ({ ov: !!document.getElementById('second-chance-overlay'), card: !!document.getElementById('second-chance-af-btn'), btns: [...document.querySelectorAll('#second-chance-box > button')].map(b => b.id) }));
    L.ok(f.ov && !f.card && f.btns.join() === 'second-chance-ad-btn,second-chance-akce-btn,second-chance-decline-btn', 'mağaza yok + Af yok: kart yok, eski üç düğme aynen', f);
    // akçe yolu hâlâ çalışıyor (ölümden hemen önceki bakiyeden 3 düşer)
    const a0 = await page.evaluate(() => { localStorage.setItem('sadrazam_akce', '5'); updateAkceUI(); return getAkceBalance(); });
    await tap(page, '#second-chance-akce-btn'); await page.waitForTimeout(3200);
    const g = await page.evaluate(() => ({ akce: getAkceBalance(), over: isGameOver, af: localStorage.getItem('sadrazam_af') }));
    L.ok(a0 === 5 && g.akce === 2 && !g.over && g.af === null, 'akçeyle İkinci Şans eskisi gibi (5 → 2), Af kaydı oluşmadı', g);
    L.ok(!errs.length, 'hata yok (4)', errs);
    await browser.close();
  }
  // ── 5) Küçük ekran 320×568: ölüm ekranı ve Market AF sekmesi sığıyor, her düğmeye ulaşılıyor ──
  {
    const { browser, page, errs } = await L.open({ engine, w: 320, h: 568, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '4', sadrazam_akce: '1', sadrazam_af: '3', sadrazam_lang: lang } });
    await STORE(page);
    const w = await page.evaluate(() => { const r = document.getElementById('intro-wallet').getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), vis: document.querySelector('#intro-wallet .iw-af').getClientRects().length > 0 }; });
    L.ok(w.vis && w.l >= 0 && w.r <= 320, '320 px: cüzdan (Af + akçe) ekrana sığıyor', w);
    await page.evaluate(() => showAkceScreen('af')); await page.waitForTimeout(500);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#market-tabs .market-tab')].map(b => b.scrollWidth <= b.clientWidth + 1));
    L.ok(tabs.every(Boolean), '320 px: dört sekme yazısı sığıyor', tabs);
    const rows = await page.evaluate((h) => [10, 25, 60].map(a => (new Function('return ' + h))()(`#af-pack-list .af-pack[data-amount="${a}"]`)), HIT.toString());
    const ov = await page.evaluate(() => [...document.querySelectorAll('#af-pack-list .af-pack')].map(b => { const n = b.querySelector('.af-name'); return n.scrollWidth <= n.clientWidth + 1 && b.scrollWidth <= b.clientWidth + 1; }));
    L.ok(rows.every(x => x === true) && ov.every(Boolean), '320 px: üç satıra dokunulabiliyor, yazı taşmıyor', [rows, ov]);
    if (OUT) await page.screenshot({ path: `${OUT}/af_market320_${engine || 'chromium'}.png` });
    await page.evaluate(() => hideAkceScreen()); await page.waitForTimeout(300);
    await L.begin(page); await closeFerman(page);
    await die(page); await page.waitForTimeout(900);
    const hits = await page.evaluate((h) => ['#second-chance-af-btn', '#second-chance-ad-btn', '#second-chance-akce-btn', '#second-chance-decline-btn'].map(s => (new Function('return ' + h))()(s)), HIT.toString());
    const fit = await page.evaluate(() => { const b = document.getElementById('second-chance-af-btn'); return [...b.querySelectorAll('.sc-af-t, .sc-af-go')].every(e => e.scrollWidth <= e.clientWidth + 1) && b.scrollWidth <= b.clientWidth + 1; });
    L.ok(hits.every(x => x === true), '320×568: ölüm ekranındaki dört seçeneğe de ulaşılıyor', hits);
    L.ok(fit, '320×568: Af kartında yazı taşmıyor');
    if (OUT) await page.screenshot({ path: `${OUT}/af_olum320_${engine || 'chromium'}.png` });
    L.ok(!errs.length, 'hata yok (5)', errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
