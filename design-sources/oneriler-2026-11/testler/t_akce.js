// M-A "Hazine Kesesi" akçe ekranı (6 Aralık 2026) testi. node t_akce.js [engine]
// Mağaza fiyatları taklit edilir (_akceProducts); kıyaslar gerçek fiyattan hesaplanmalı.
const L = require('./lib.js');
const engine = process.argv[2];
const TR = { 10: [9.99, '₺9,99'], 20: [17.99, '₺17,99'], 50: [39.99, '₺39,99'], 100: [59.99, '₺59,99'], 200: [99.99, '₺99,99'] };
const US = { 10: [0.99, '$0.99'], 20: [1.49, '$1.49'], 50: [2.49, '$2.49'], 100: [4.99, '$4.99'], 200: [8.49, '$8.49'] };

async function open(opts) {
  const o = await L.open({ engine, w: opts.w, h: opts.h, ls: Object.assign({ sadrazam_akce: '12', sadrazam_tutorial_done: '1', sadrazam_games_played: '3' }, opts.ls || {}) });
  if (opts.prices) await o.page.evaluate(([P, cur]) => {
    AKCE_PACKS.forEach(p => { const v = P[p.amount]; if (v) _akceProducts[p.productId] = { price: v[0], priceString: v[1], currencyCode: cur }; });
  }, [opts.prices, opts.cur]);
  await o.page.evaluate(() => { window.__buy = []; purchaseAkcePack = function (a) { window.__buy.push(a); }; });
  await o.page.click('#intro-wallet'); await o.page.waitForTimeout(1200);
  await o.page.evaluate(() => updateAkcePriceUI()); await o.page.waitForTimeout(300);
  return o;
}
const state = (page) => page.evaluate(() => {
  const g = document.getElementById('akce-pack-grid'), b = g.querySelector('[data-amount="200"]');
  const vis = (e) => !!(e && e.getClientRects().length);
  const rest = [...document.querySelectorAll('#akce-pack-grid-rest .akce-pack-btn')];
  const clipped = [...document.querySelectorAll('#akce-pack-grid .price-in, #akce-pack-grid .pack-per, #akce-pack-grid .hero-cmp, #akce-pack-grid .hero-per')]
    .filter(e => vis(e) && e.scrollWidth > e.clientWidth + 1).map(e => e.className + ':' + e.textContent);
  return {
    feat: g.classList.contains('mkt-featured'), first: g.firstElementChild && g.firstElementChild.dataset.amount,
    rest: rest.map(x => x.dataset.amount), restChip: rest.map(x => x.querySelector('.pack-value').textContent), restPer: rest.map(x => x.querySelector('.pack-per').textContent),
    restPrice: rest.map(x => x.querySelector('.price-in').textContent),
    rib: b.querySelector('.best-ribbon').textContent, title: vis(b.querySelector('.hero-title')) ? b.querySelector('.hero-title').textContent : null,
    cmp: b.querySelector('.hero-cmp') ? b.querySelector('.hero-cmp').textContent : '', per: b.querySelector('.hero-per') ? b.querySelector('.hero-per').textContent : '',
    flag: (() => { const f = b.querySelector('.hero-flag'); if (!f || !vis(f)) return null; const r = f.getBoundingClientRect(), rb = b.querySelector('.best-ribbon').getBoundingClientRect();
      return { t: f.innerText.replace(/\s+/g, ' ').trim(), overlapRibbon: r.top < rb.bottom - 1 && r.left < rb.right && r.right > rb.left }; })(),
    chip: (() => { const c = document.querySelector('#akce-pack-grid-rest [data-amount="100"] .pack-value'); if (!c || !vis(c)) return null; const cs = getComputedStyle(c); return { bg: cs.backgroundImage.includes('gradient'), color: cs.color, font: cs.fontFamily }; })(),
    price: b.querySelector('.price-in').textContent, heroVis: [...b.querySelectorAll('.hero-body, .hero-per, .hs')].some(vis),
    crest: getComputedStyle(document.getElementById('market-crest')).display, text: vis(document.getElementById('akce-text')),
    order: [...g.querySelectorAll('.akce-pack-btn')].map(x => x.dataset.amount), sw: document.documentElement.scrollWidth, iw: innerWidth, clipped,
  };
});

(async () => {
  // ── TR, gerçek fiyatlar ──
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const { browser, page, errs } = await open({ prices: TR, cur: 'TRY', w, h });
    const s = await state(page);
    L.ok(s.feat && s.first === '200', `TR ${w}: 200 en üstte öne çıkan kese`, s);
    L.ok(JSON.stringify(s.rest) === '["10","20","50","100"]', `TR ${w}: altta 10 · 20 · 50 · 100`, s.rest);
    L.ok(s.title === 'HAZİNE KESESİ' && /EN AVANTAJLI · YARI FİYATINA AKÇE/.test(s.rib), `TR ${w}: başlık ve şerit`, [s.title, s.rib]);
    L.ok(s.cmp === "10'luk keselerle ₺199,80 · burada ₺99,99", `TR ${w}: kıyas gerçek fiyattan (20 × ₺9,99)`, s.cmp);
    L.ok(s.per === "akçe başına ₺0,50 · 10'luk kesede ₺1,00", `TR ${w}: akçe başına satırı`, s.per);
    L.ok(s.price === '₺99,99 · SATIN AL', `TR ${w}: 200 düğmesi`, s.price);
    L.ok(JSON.stringify(s.restChip) === '["","+%11","+%25","+%67"]', `TR ${w}: değer rozetleri (20 ₺17,99 → +%11)`, s.restChip);
    L.ok(JSON.stringify(s.restPer) === '["₺1,00/akçe","₺0,90/akçe","₺0,80/akçe","₺0,60/akçe"]', `TR ${w}: akçe başı fiyatlar`, s.restPer);
    L.ok(JSON.stringify(s.restPrice) === '["₺9,99","₺17,99","₺39,99","₺59,99"]', `TR ${w}: küçük kese fiyatları`, s.restPrice);
    L.ok(s.crest === 'none' && !s.text, `TR ${w}: Market amblemi ve uzun açıklama gizli`, s);
    L.ok(s.flag && s.flag.t === '2 KAT AKÇE' && !s.flag.overlapRibbon, `TR ${w}: R-C flama "2 KAT AKÇE", şeritle çakışmıyor`, s.flag);
    L.ok(s.chip && s.chip.bg && s.chip.color === 'rgb(242, 214, 112)' && /Alegreya SC/.test(s.chip.font), `TR ${w}: rozet bordo sancak, altın yazı, Alegreya SC`, s.chip);
    L.ok(s.sw <= s.iw && !s.clipped.length, `TR ${w}: taşma / kesik yazı yok`, { sw: s.sw, clipped: s.clipped });
    // dokununca doğru kese satın alınır (DOM taşındı, dinleyici aynı)
    await page.evaluate(() => { document.querySelector('[data-amount="200"]').click(); document.querySelector('#akce-pack-grid-rest [data-amount="20"]').click(); document.querySelector('#akce-pack-grid-rest [data-amount="100"]').click(); });
    L.ok(JSON.stringify(await page.evaluate(() => window.__buy)) === '[200,20,100]', `TR ${w}: dokunuş doğru keseyi satın alır`, await page.evaluate(() => window.__buy));
    // Eşyalar sekmesinde amblem geri gelir
    await page.click('#market-tabs [data-tab="items"]'); await page.waitForTimeout(200);
    L.ok(await page.evaluate(() => getComputedStyle(document.getElementById('market-crest')).display !== 'none'), `TR ${w}: diğer sekmede Market amblemi görünür`);
    // ekranı kapat-aç: kahraman tekrar eklenmez, sıra bozulmaz
    await page.click('#market-tabs [data-tab="akce"]');
    await page.evaluate(() => { updateAkcePriceUI(); updateAkcePriceUI(); });
    const r2 = await page.evaluate(() => ({ heroes: document.querySelectorAll('.hero-body').length, stacks: document.querySelectorAll('.hero-stack').length, heads: document.querySelectorAll('#akce-rest-head').length, foots: document.querySelectorAll('#akce-foot').length }));
    L.ok(r2.heroes === 1 && r2.stacks === 1 && r2.heads === 1 && r2.foots === 1, `TR ${w}: tekrar çizimde öğeler çoğalmıyor`, r2);
    L.ok(!errs.length, `TR ${w}: hata yok`, errs);
    await browser.close();
  }
  // ── EN, dolar ──
  {
    const { browser, page, errs } = await open({ prices: US, cur: 'USD', ls: { sadrazam_lang: 'en' } });
    const s = await state(page);
    L.ok(s.title === 'TREASURY PURSE' && /BEST VALUE · HALF-PRICE AKCE/.test(s.rib), 'EN: başlık ve şerit', [s.title, s.rib]);
    L.ok(s.cmp === 'With 10-akce purses $19.80 · here $8.49' && s.price === '$8.49 · BUY', 'EN: kıyas ve düğme', [s.cmp, s.price]);
    L.ok(s.flag && s.flag.t === '2.3× MORE AKCE', 'EN: flama gerçek orandan (aşağı yuvarlanmış 2.3×)', s.flag);
    L.ok(JSON.stringify(s.rest) === '["10","20","50","100"]' && s.restPer[0] === '$0.099/akce', 'EN: sıra ve akçe başı', s);
    L.ok(s.sw <= s.iw && !s.clipped.length && !errs.length, 'EN: taşma / hata yok', { clipped: s.clipped, errs });
    await browser.close();
  }
  // ── fiyat yok (web / simülatör / mağaza geç yanıt): tasarım yine M-A — 200 üstte büyük mühürle, fiyat "…" ──
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const { browser, page, errs } = await open({ w, h });
    const s = await state(page);
    const seal = await page.evaluate(() => Math.round(document.querySelector('#akce-pack-grid [data-amount="200"] .ferman').getBoundingClientRect().width));
    L.ok(s.feat && s.first === '200' && JSON.stringify(s.rest) === '["10","20","50","100"]', `fiyatsız ${w}: 200 üstte, altta 10 · 20 · 50 · 100`, s);
    L.ok(s.title === 'HAZİNE KESESİ' && s.rib === 'EN AVANTAJLI' && s.price === '…' && s.cmp === '' && s.per === '' && s.flag === null, `fiyatsız ${w}: başlık var, fiyat "…", kıyas satırları ve flama gizli`, s);
    L.ok(seal >= 100, `fiyatsız ${w}: 200'ün mührü büyük (${seal}px)`, seal);
    L.ok(s.sw <= s.iw && !s.clipped.length, `fiyatsız ${w}: taşma yok`, s.clipped);
    L.ok(!errs.length, `fiyatsız ${w}: hata yok`, errs);
    await browser.close();
  }
  // ── 200 avantajlı değilse (ör. fiyat hatası): öne çıkarılmaz ──
  {
    const P = Object.assign({}, TR, { 200: [199.99, '₺199,99'] });
    const { browser, page, errs } = await open({ prices: P, cur: 'TRY' });
    const s = await state(page);
    L.ok(!s.feat && !s.heroVis && s.price === '₺199,99' && s.flag === null, '200 avantajlı değilse öne çıkmaz, kahraman ve flama gizli', s);
    L.ok(!errs.length, 'avantajsız: hata yok', errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
