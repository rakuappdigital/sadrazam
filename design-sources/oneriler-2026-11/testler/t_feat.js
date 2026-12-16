// G-A hediye · D-A baklavalar · K1/K2 Market satın alma · toz zerreleri · sürüm · eski kayıt uyumu
const L = require('./lib.js');
(async () => {
  const [engine, lang] = process.argv.slice(2);
  const { browser, page, errs, bad } = await L.open({ engine, ls: { sadrazam_lang: lang || 'tr', sadrazam_akce: '45', /* KF-B: bar 18 + toz 12 */ sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' } });
  const G = (f, ...a) => page.evaluate(f, ...a);
  const tap = async (sel) => { const p = await G((sel) => { const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, hit: !!t && (t === e || e.contains(t)) }; }, sel); if (!p || !p.hit) return false; await page.mouse.click(p.x, p.y); return true; };
  // ── sürüm
  // Ölçüm (analytics.js) sürümü menü yazısından okur; Xcode sürümüyle aynı olmalı (tools/surum.sh)
  const XV = (require('fs').readFileSync(__dirname + '/../../../ios/App/App.xcodeproj/project.pbxproj', 'utf8').match(/MARKETING_VERSION = ([0-9.]+);/) || [])[1];
  const ver = await G(() => { const m = (document.getElementById('intro-footer')?.textContent || '').match(/v(\d+(?:\.\d+)+)/); return m && m[1]; });
  L.ok(!!XV && ver === XV, 'ölçümün okuduğu sürüm = Xcode sürümü (' + XV + ')', ver);
  // ── G-A
  const a0 = await G(() => getAkceBalance());
  await G(() => showDailyGift()); await page.waitForTimeout(500);
  const btnTxt = await G(() => document.getElementById('dg-claim')?.textContent);
  L.ok(!!btnTxt && !/reklam|watch ad/i.test(btnTxt), 'hediye düğmesi reklam istemiyor', btnTxt);
  L.ok(await tap('#dg-claim'), 'hediye düğmesine dokunulabiliyor'); await page.waitForTimeout(400);
  const g1 = await G(() => ({ a: getAkceBalance(), st: getDailyGiftStatus(), ad: !!document.getElementById('simulated-ad-overlay'), dbl: document.getElementById('dg-dbl')?.textContent, claim: !!document.getElementById('dg-claim'), msg: document.getElementById('dg-msg').textContent, badge: document.getElementById('btn-daily-gift')?.classList.contains('ready') }));
  L.ok(g1.a === a0 + 1 && g1.st.claimed && !g1.ad && !g1.claim, 'hediye reklamsız, tek dokunuşla alındı (+1)', g1);
  L.ok(!!g1.dbl && g1.st.dbl === 1, 'ikiye katlama düğmesi çıktı', g1);
  await page.screenshot({ path: `out/gift_${engine}_${lang}.png` });
  // pencereyi kapat-aç: hediye ikinci kez alınamaz, katlama hâlâ duruyor
  await tap('#dg-close'); await page.waitForTimeout(400);
  await G(() => showDailyGift()); await page.waitForTimeout(400);
  const g2 = await G(() => ({ claim: !!document.getElementById('dg-claim'), dbl: !!document.getElementById('dg-dbl'), a: getAkceBalance() }));
  L.ok(!g2.claim && g2.dbl && g2.a === a0 + 1, 'yeniden açınca hediye tekrar alınamıyor, katlama duruyor', g2);
  L.ok(await tap('#dg-dbl'), 'katlama düğmesine dokunulabiliyor');
  let done = false; for (let i = 0; i < 30 && !done; i++) { await page.waitForTimeout(500); done = await G(() => !document.getElementById('simulated-ad-overlay') && getDailyGiftStatus().dbl === 0); }
  const g3 = await G(() => ({ a: getAkceBalance(), st: getDailyGiftStatus(), dbl: !!document.getElementById('dg-dbl'), msg: document.getElementById('dg-msg')?.textContent, pend: localStorage.getItem('sadrazam_daily_gift_pending') }));
  L.ok(g3.a === a0 + 2 && !g3.dbl && g3.st.dbl === 0 && !g3.pend, 'reklam bitince ikiye katlandı (+1 daha), düğme kalktı', g3);
  const again = await G(() => [_doubleDailyGift(), _claimDailyGift(), getAkceBalance()]);
  L.ok(again[0] === 0 && again[1] === 0 && again[2] === a0 + 2, 'aynı gün ikinci katlama / ikinci hediye yok', again);
  // ertesi gün: seri 2. gün, ödül 1; katlama kurtarma (bekleyen kayıt) bir kez
  const nd = await G(() => { const o = JSON.parse(localStorage.getItem('sadrazam_daily_gift')); o.last = _dateKeyOffset(-1); o.dbl = o.last; localStorage.setItem('sadrazam_daily_gift', JSON.stringify(o)); const s1 = getDailyGiftStatus(); const got = _claimDailyGift();
    localStorage.setItem('sadrazam_daily_gift_pending', JSON.stringify({ day: _todayKey(), at: Date.now(), k: 'dbl' })); const r1 = _recoverPendingDailyGift(); const r2 = _recoverPendingDailyGift(); return { s1, got, r1, r2, a: getAkceBalance() }; });
  L.ok(nd.s1.day === 2 && !nd.s1.claimed && nd.got === 1 && nd.r1 === 1 && nd.r2 === 0 && nd.a === a0 + 4, 'ertesi gün seri sürüyor; yarıda kalan katlama bir kez kurtarılıyor', nd);
  // eski sürümden kalan bekleyen kayıt (k yok) + eski biçim kayıt (amt/dbl yok)
  const old = await G(() => { localStorage.setItem('sadrazam_daily_gift', JSON.stringify({ last: _dateKeyOffset(-1), streak: 2 })); localStorage.setItem('sadrazam_daily_gift_pending', JSON.stringify({ day: _todayKey(), at: Date.now() })); const a = getAkceBalance(); const r = _recoverPendingDailyGift(); return { r, d: getAkceBalance() - a, st: getDailyGiftStatus() }; });
  L.ok(old.r === 2 && old.d === 2 && old.st.claimed && old.st.day === 3, 'eski biçim kayıt + eski bekleyen hediye doğru işleniyor (3. gün, +2)', old);
  const old2 = await G(() => { localStorage.setItem('sadrazam_daily_gift', JSON.stringify({ last: _todayKey(), streak: 4 })); return [getDailyGiftStatus(), _doubleDailyGift()]; });
  L.ok(old2[0].claimed && old2[0].dbl === 0 && old2[1] === 0, 'eski sürümde bugün alınmış hediye sonradan katlanamıyor', old2);
  await G(() => document.getElementById('daily-gift-overlay')?.remove());
  // ── Market: Sedef barlar + Altın Toz satın alma (gerçek dokunuş)
  await G(() => showAkceScreen()); await page.waitForTimeout(500);
  await tap('.market-tab[data-tab="cosm"]'); await page.waitForTimeout(400);
  const rows = await G(() => [...document.querySelectorAll('.mc-cosm')].map(r => r.dataset.id + ':' + (r.querySelector('.mc-buy') ? 'buy' : '-') + ':' + r.querySelector('.mc-ico img')?.naturalWidth));
  L.ok(rows.some(r => /^bar:buy:[1-9]/.test(r)) && rows.some(r => /^toz:buy:[1-9]/.test(r)), 'Market kozmetik sekmesinde iki yeni satır, ikonları yüklü', rows);
  const b0 = await G(() => getAkceBalance()), CP = await G(() => COSMETICS.bar.price + COSMETICS.toz.price);
  L.ok(await tap('.mc-cosm[data-id="bar"] .mc-buy'), 'Sedef barlar SATIN AL düğmesine dokunulabiliyor'); await page.waitForTimeout(300);
  L.ok(await tap('.mc-cosm[data-id="toz"] .mc-buy'), 'Altın Toz SATIN AL düğmesine dokunulabiliyor'); await page.waitForTimeout(300);
  await page.screenshot({ path: `out/market_${engine}_${lang}.png` });
  const b1 = await G(() => ({ a: getAkceBalance(), c: _cosmGet(), bar: _barOn(), toz: _tozOn(), opts: [...document.querySelectorAll('.mc-cosm[data-id="bar"] .mc-opt, .mc-cosm[data-id="toz"] .mc-opt')].map(o => o.textContent + (o.classList.contains('on') ? '*' : '')) }));
  L.ok(b1.a === b0 - CP && b1.c.bar === true && b1.c.toz === true && b1.bar && b1.toz && b1.opts.length === 4, `ikisi de alındı (${CP} akçe), takılı; aç/kapa seçenekleri geldi`, b1);
  await tap('.mc-cosm[data-id="bar"] .mc-opt[data-k="off"]'); await page.waitForTimeout(200);
  L.ok(await G(() => !_barOn() && _tozOn()), 'barlar "Sade"ye alınınca kapanıyor, toz etkilenmiyor');
  await tap('.mc-cosm[data-id="bar"] .mc-opt[data-k="on"]'); await page.waitForTimeout(200);
  await G(() => { document.getElementById('akce-screen').classList.remove('visible'); try { hideAkceScreen(); } catch (e) {} });
  // ── oyuna gir: sahip olunanlar uygulanıyor, emanet onları ezmiyor
  await L.begin(page);
  const inG = await G(() => ({ bar: document.getElementById('game').classList.contains('bar-sedef'), em: _emanet, pips: document.querySelectorAll('#stats-bar .fv-pips').length, badge: document.querySelector('#kf-badge img').getAttribute('src'), bv: document.getElementById('kf-badge').getClientRects().length }));
  L.ok(inG.bar && inG.pips === 4 && inG.bv === 1 && /kaftan-basit/.test(inG.badge), 'oyunda sedef barlar, 4 bar altında baklava, kaftan köşesi (sade)', inG);
  L.ok(!inG.em || inG.em.t === 'cini', 'sahip olunan türler emanet olarak verilmedi', inG.em);
  // ── D-A: gerçek kararlarla baklavalar
  const mk = (fav) => G((fav) => { const c = allCards.find(c => !c.type && !c.arz && !c.era && !c.oteki && c.character !== '1-sultan' && !c.knot_of && _favOf(c.right_effects) === fav && !(c.right_flags_set || []).length && !c.triggers_on_right); forcedQueue.unshift({ ...c }); return c.id; }, fav);
  const pips = () => G(() => { const o = {}; document.querySelectorAll('#stats-bar .stat').forEach(s => { const p = s.querySelector('.fv-pips'); const n = p ? [...p.children].filter(i => i.classList.contains('on')).length : null; o[s.dataset.stat] = p ? (p.classList.contains('hot') ? n + 'H' : n) : null; }); return o; });
  const decideRight = async () => { for (let i = 0; i < 30; i++) { const s = await L.step(page); if (s === 'decide' || /^btn|^top|letter/.test(s)) break; await page.waitForTimeout(250); } };
  // kuyruktaki kart ekrana gelsin diye: önce mevcut kartı geç
  await G(() => { _favHist = []; _favMark(null); });
  await mk('saray'); await L.playUntil(page, s => false, 1); await page.waitForTimeout(700);
  for (let i = 0; i < 20; i++) { if (await G(() => !isAnimating && currentCard && !currentCard.type && !_ysModalOpen())) break; await L.step(page); await page.waitForTimeout(300); }
  await G(() => { _favHist = []; _favMark(null); });
  const p0 = await pips();
  L.ok(p0.saray === 0 && p0.hazine === 0 && p0.saglik == null, 'başlangıçta baklavalar boş (sıhhat barında yok)', p0);
  const swipe = async (dir) => { const r = await G(() => { const b = document.getElementById('card').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); const s = dir === 'right' ? 1 : -1; await page.mouse.move(r[0], r[1]); await page.mouse.down(); let dust = 0; for (let i = 1; i <= 14; i++) { await page.mouse.move(r[0] + s * i * 12, r[1]); await page.waitForTimeout(16); dust = Math.max(dust, await G(() => document.querySelectorAll('.km-dust').length)); } await page.mouse.up(); await page.waitForTimeout(120); dust = Math.max(dust, await G(() => document.querySelectorAll('.km-dust').length)); await page.waitForTimeout(1300); return dust; };
  const ready = async () => { for (let i = 0; i < 25; i++) { await G(() => document.getElementById('cv-preview')?.remove()); /* L.step yedek dokunuşu kaftan köşesine basıp önizleme açabiliyor (9 Ara 2026) */ if (await G(() => !document.querySelector('.info-panel-overlay') && !isAnimating && currentCard && !currentCard.type && !document.getElementById('card').classList.contains('no-swipe') && !_ysModalOpen() && !document.getElementById('coach-overlay') && !(document.getElementById('curse-overlay') && !document.getElementById('curse-overlay').classList.contains('hidden')))) return true; await L.step(page); await page.waitForTimeout(350); } return false; };
  // 1. kayırma (gerçek kaydırma, toz zerreleri sayılır)
  await G(() => { forcedQueue.length = 0; }); const id1 = await mk('saray'); await G(() => { const c = forcedQueue.shift(); currentCard = c; }); // ekrandaki kartı bilinen kartla değiştir
  await G(() => { _favHist = []; _favMark(null); });
  const cp0 = await G(() => cardsPlayed);
  const dust1 = await swipe('right');
  const s1 = await G(() => ({ cp: cardsPlayed, hist: _favHist.slice(), anim: isAnimating })), p1 = await pips();
  L.ok(s1.cp === cp0 + 1 && !s1.anim, 'gerçek kaydırma kartı oynattı, oyun donmadı', s1);
  L.ok(dust1 > 0, 'Altın Toz: kaydırırken zerreler çıktı', dust1);
  L.ok(p1.saray === 1 && !String(p1.saray).includes('H'), '1. kayırmada Saray altında 1 baklava', [p1, s1.hist]);
  await page.waitForTimeout(1200);
  L.ok(await G(() => document.querySelectorAll('.km-dust').length === 0 && _dustLive === 0), 'zerreler temizlendi (birikme yok)');
  // 2. kayırma → kızarır. ready() rastgele kart oynatabilir (L.step) ve o kartlar da kayırma sayılır — geçmiş
  // kaydırmadan hemen önce beklenen duruma sabitlenir (7 Aralık 2026: WebKit'te ara sıra erken "bölünme" görülüyordu)
  await ready(); await G(() => { _favHist = ['saray']; });
  await G(() => { const c = allCards.find(c => !c.type && !c.arz && !c.era && !c.oteki && c.character !== '1-sultan' && !c.knot_of && _favOf(c.right_effects) === 'saray' && c.id !== currentCard.id && !c.triggers_on_right); currentCard = { ...c }; });
  await swipe('right'); const p2 = await pips();
  await page.screenshot({ path: `out/pips_${engine}_${lang}.png`, clip: { x: 0, y: 0, width: 390, height: 110 } });
  L.ok(p2.saray === '2H' && await G(() => document.querySelector('.stat[data-stat="saray"]').classList.contains('fav-warn')), '2. kayırmada 2 baklava ve kırmızı uyarı', p2);
  // 3. kayırma → Divan Bölündü, baklavalar sıfırlanır, sayaç artar
  await ready(); await G(() => { _favHist = ['saray', 'saray']; }); const sp0 = await G(() => _reignSplit);
  await G(() => { const c = allCards.find(c => !c.type && !c.arz && !c.era && !c.oteki && c.character !== '1-sultan' && !c.knot_of && _favOf(c.right_effects) === 'saray' && c.id !== currentCard.id && !c.triggers_on_right); currentCard = { ...c }; });
  await swipe('right'); const p3 = await pips(); const sp1 = await G(() => ({ sp: _reignSplit, hist: _favHist, cursed: cursedEver }));
  L.ok(sp1.sp === sp0 + 1 && sp1.cursed && p3.saray === 0, '3. kayırmada Divan bölündü, baklavalar sıfırlandı, sayaç arttı', [p3, sp1]);
  // ── kayıt / yükleme: emanet, bölünme sayacı, baklavalar, erken gece durumu
  await ready();
  const sv = await G(() => { _favHist = ['hazine', null, 'hazine']; _emanet = { t: 'cini', k: 'lale', said: 1 }; saveGameState(); const raw = localStorage.getItem('sadrazam_save') || Object.keys(localStorage).filter(k => /save/i.test(k)).map(k => k).join(','); return { split: _reignSplit, keys: Object.keys(localStorage).filter(k => /save|kayit/i.test(k)) }; });
  await page.reload(); await page.waitForTimeout(8800); await L.splashGone(page);
  const hasSave = await G(() => !!_getResumableSave()); L.ok(hasSave, 'kayıt bulundu'); await G(() => _resumeSavedGame(_getResumableSave())); await page.waitForTimeout(2500);
  const ld = await G(() => ({ inGame: getComputedStyle(document.getElementById('game')).display !== 'none' && !!currentCard, em: _emanet, split: _reignSplit, hist: _favHist, frame: document.getElementById('card').className, vis: [...document.querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => b.textContent.trim().slice(0, 16)).slice(0, 8) }));
  if (ld.inGame) {
    const pl = await pips();
    L.ok(ld.em && ld.em.t === 'cini' && ld.em.k === 'lale' && /frame-lale/.test(ld.frame), 'kayıttan dönünce emanet (Lale çini) duruyor ve takılı', ld);
    L.ok(ld.split === sv.split && pl.hazine === '2H', 'kayıttan dönünce bölünme sayacı ve baklavalar doğru', [ld, pl]);
  } else L.ok(false, 'kayıttan devam edilemedi (test akışı)', ld);
  console.log('errs', JSON.stringify(errs), 'bad', JSON.stringify(bad.slice(0, 5)));
  L.ok(errs.length === 0 && bad.length === 0, 'sayfa hatası / 404 yok', [errs, bad]);
  const f = L.sum(); await browser.close(); process.exit(f ? 1 : 0);
})();
