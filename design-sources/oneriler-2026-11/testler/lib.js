// Ortak test yardımcıları: sessiz tarayıcı, oyuna giriş, otomatik oyuncu
const pwPath = '/Users/mac/Projects/simsar-emlak/node_modules/playwright';
const PW = require(pwPath);
exports.open = async (opts = {}) => {
  const eng = opts.engine || 'chromium';
  const browser = await PW[eng].launch(eng === 'chromium' ? { args: ['--mute-audio'] } : {});
  const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: eng === 'chromium', ...(opts.locale ? { locale: opts.locale } : {}) });
  await ctx.route(/telemetrydeck/, r => r.abort());
  const page = await ctx.newPage();
  page.on('dialog', d => d.dismiss().catch(() => {}));
  const errs = [], bad = [];
  page.on('pageerror', e => { errs.push(String(e)); try { const at = String(e.stack || '').split('\n').filter(l => /\bat\b|@/.test(l)).slice(0, 3).join(' | '); if (at) console.log('  [sayfa hatası yeri] ' + String(e).slice(0, 120) + ' :: ' + at.replace(/http:\/\/localhost:\d+\//g, '')); } catch (x) {} });
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  page.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) bad.push(r.status() + ' ' + r.url()); });
  // talim (Çaylaklık, 11 Aralık 2026) varsayılan KAPALI: eski yeni-oyuncu yolu aynen sınansın; t_talim opts.talim ile açar
  const ls = opts.noSeed ? (opts.talim ? {} : { __talim_test_off: '1' }) : Object.assign({ sadrazam_sfx: 'off', sadrazam_music: 'off' }, opts.talim ? {} : { __talim_test_off: '1' }, opts.ls || {}); // noSeed: gerçek ilk kurulum (t_lang)
  // yalnız İLK yüklemede yaz (yeniden yüklemede oyunun kendi kaydı ezilmesin)
  await page.addInitScript((ls) => { try { if (!sessionStorage.getItem('__seeded')) { sessionStorage.setItem('__seeded', '1'); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); } } catch (e) {}
    // testte ses hoparlöre gitmesin: kazanç sıfır, ses kodu çalışsın
    try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { const o = AC.prototype.createGain; AC.prototype.createGain = function () { const g = o.call(this); try { g.gain.value = 0; Object.defineProperty(g.gain, 'value', { set() {}, get() { return 0; } }); g.gain.setValueAtTime = g.gain.linearRampToValueAtTime = g.gain.exponentialRampToValueAtTime = () => g.gain; } catch (e) {} return g; }; }
      const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; this.volume = 0; return play.call(this); }; } catch (e) {} }, ls);
  if (opts.initScript) await page.addInitScript(opts.initScript); // ör. yerel eklenti taklidi (t_vault)
  await page.goto('http://localhost:' + (opts.port || process.env.PORT || 8791) + '/index.html');
  await page.waitForTimeout(8600);
  // açılış sahnesi ~8,2 sn'de kalkar; makine yüklüyken gecikebilir → kalkana kadar bekle (en çok 12 sn daha; menüye erken dokunup sahneyi ölçmesin)
  await page.waitForFunction(() => !document.getElementById('ls-splash'), null, { timeout: 12000 }).catch(() => {});
  await page.evaluate(() => { try { localStorage.setItem('sadrazam_coach', JSON.stringify(Object.keys(COACH_TIPS))); } catch (e) {} });
  return { browser, ctx, page, errs, bad };
};
// ana menüden ilk karta kadar
exports.begin = async (page, o = {}) => {
  if (!o.noClick) { await page.click('#btn-play'); await page.waitForTimeout(900); } // noClick: OYNA'ya başka yoldan basıldı (t_gf)
  for (let i = 0; i < 40; i++) {
    const st = await page.evaluate(() => {
      const g = document.getElementById('game');
      if (g && getComputedStyle(g).display !== 'none' && typeof currentCard !== 'undefined' && currentCard && !document.getElementById('culus-overlay')) return 'in';
      const c = document.querySelector('#culus-overlay button'); if (c && c.getClientRects().length) { c.click(); return 'culus'; }
      if (document.getElementById('culus-overlay')) { document.getElementById('culus-overlay').click(); return 'culus-wait'; }
      const V = (e) => e.getClientRects().length;
      const sc = [...document.querySelectorAll('.sultan-card')].filter(V); if (sc.length && !sc.some(c => c.classList.contains('selected'))) { sc[0].click(); return 'sultan'; }
      const ac = [...document.querySelectorAll('.advisor-card')].filter(V); if (ac.length && ac.filter(c => c.classList.contains('selected')).length < 2) { ac.filter(c => !c.classList.contains('selected') && !c.disabled)[0].click(); return 'advisor'; }
      page_dialog_guard: ;
      const bs = [...document.querySelectorAll('.intro-btn.primary, #miras-overlay button, #paywall-quit-btn, #paywall-declined-btn')].filter(b => b.getClientRects().length && !b.disabled);
      if (bs.length) { bs[0].click(); return 'btn:' + (bs[0].id || bs[0].textContent.trim().slice(0, 14)); }
      return 'wait';
    });
    if (st === 'in') break;
    await page.waitForTimeout(600);
  }
  await page.waitForTimeout(1200);
};
// Bir adım: pencere varsa kapat, yoksa karar ver. Dönen: durum
const STEP = () => {
  if (document.getElementById('free-limit-overlay')) return 'limit';
  if (typeof isGameOver !== 'undefined' && isGameOver) { if (document.getElementById('gameover-screen')?.classList.contains('visible')) return 'over'; document.getElementById('death-scene')?.click(); return 'dying'; }
  const vis = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const ot = document.getElementById('oteki-ov');
  if (ot) { const b = [...ot.querySelectorAll('.ot-go, .ot-c')].filter(vis); if (b.length) { b[Math.floor(Math.random() * b.length)].click(); return 'oteki-click'; } return 'oteki-wait'; }
  // 12 Aralık 2026: mektup DEVAM şaka penceresi (1/40) en üstte — gerçek oyuncu önce onu kapatır; eskiden otomatik oyuncu
  // arkadan handleLetterDevam()'ı yeniden çağırıyor, pencere açık kalıp sonraki pencereleri örtüyordu.
  const tops = ['#funny-confirm-overlay.visible #funny-confirm-btn', '#paywall-screen.visible #paywall-quit-btn', '#paywall-declined-btn', '#coach-overlay button', '#yil-sonu button', '#ferman-overlay button', '#lutuf-overlay button', '#dip-summit button', '#divan-oturumu button', '#divan-overlay button', '#sultan-event-overlay button', '#ending-overlay button', '#miras-overlay button', '.info-panel-overlay button', '.ip-box button', '#item-unlock-overlay button', '#item-info-popup button', '#item-confirm-popup button', '#second-chance-overlay button', '#stat-boost button', '#rating-prompt button', '#katib-overlay button', '#curse-overlay'];
  for (const s of tops) {
    const bs = [...document.querySelectorAll(s)].filter(b => vis(b) && !b.disabled && !/reklam|watch ad|satın|buy|akçe|akce|\d+\s*₺/i.test(b.textContent || ''));
    const all = [...document.querySelectorAll(s)].filter(b => vis(b) && !b.disabled);
    const pick = bs.length ? bs[bs.length - 1] : all[all.length - 1];
    if (pick) { pick.click(); return 'win:' + s; }
  }
  if (typeof isAnimating !== 'undefined' && isAnimating) return 'anim';
  if (!currentCard) return 'nocard';
  const t = currentCard.type;
  if (document.getElementById('funny-confirm-overlay')) return 'funny-wait';
  if (t === 'letter') { handleLetterDevam(); return 'letter'; }
  const inCard = [...document.querySelectorAll('#negotiation-panel button, #easter-choices button, #card button, #card-area button, #kader-row button, #chance-coin')].filter(b => vis(b) && !b.disabled && !['investigate-btn', 'tahkik-btn', 'letter-devam-btn', 'sd-echo'].includes(b.id) && !/reklam|watch ad|akçe|akce/i.test(b.textContent || ''));
  if (t === 'negotiation' || t === 'easter' || t === 'chance' || t === 'divan' || document.getElementById('card').classList.contains('no-swipe')) {
    if (inCard.length) { inCard[Math.floor(Math.random() * inCard.length)].click(); return 'btn:' + t; }
    const dv = document.getElementById('letter-devam-btn'); if (vis(dv)) { dv.click(); return 'devam'; }
    // genel yedek: gerçekten en üstte duran, satın alma/menü olmayan bir düğme
    const topBtns = [...document.querySelectorAll('button, [role=button]')].filter(b => { if (!vis(b) || b.disabled) return false; if (/^(game-menu-btn|investigate-btn|tahkik-btn|sd-echo)$/.test(b.id) || /^gm-/.test(b.id)) return false; if (/reklam|watch ad|satın|buy|akçe|akce/i.test(b.textContent || '')) return false; const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && (e === b || b.contains(e)); });
    const modalBtns = topBtns.filter(b => !b.closest('#game'));
    const pool = modalBtns.length ? modalBtns : topBtns;
    if (pool.length) { const b = pool[Math.floor(Math.random() * pool.length)]; b.click(); return 'top:' + (b.id || b.className || b.textContent.trim().slice(0, 12)); }
    return 'special-wait:' + t;
  }
  decide(Math.random() < 0.5 ? 'left' : 'right'); return 'decide';
};
exports.step = (page) => page.evaluate(STEP);
// until(state) true dönene ya da max adım dolana kadar oyna
exports.playUntil = async (page, until, max = 400, wait = 330) => {
  let last = '', stuck = 0, lastCp = -1;
  for (let i = 0; i < max; i++) {
    const s = await page.evaluate(() => ({ cp: cardsPlayed, year, over: isGameOver, limit: !!document.getElementById('free-limit-overlay') }));
    if (await until(s)) return { ok: true, s, i };
    last = await exports.step(page);
    if (last === 'limit' || last === 'over') return { ok: false, s, last, i };
    if (s.cp === lastCp) stuck++; else { stuck = 0; lastCp = s.cp; }
    if (stuck > 60) return { ok: false, s, last, stuck: true, i };
    await page.waitForTimeout(wait);
  }
  return { ok: false, last, max: true };
};
let pass = 0, fail = 0; const fails = [];
exports.ok = (c, name, extra) => { if (c) pass++; else { fail++; fails.push(name); } console.log((c ? 'PASS ' : 'FAIL ') + name + (extra !== undefined && !c ? '  → ' + JSON.stringify(extra) : '')); };
exports.sum = () => { console.log(`\n== ${pass} geçti, ${fail} kaldı ==` + (fails.length ? '\n' + fails.join('\n') : '')); return fail; };
// Sabit beklemeden sonra açılış sahnesi hâlâ duruyorsa (makine yüklü) kalkana kadar bekle, sonra `extra` ms (dil seçimi/menü yerleşsin)
exports.splashGone = async (page, extra = 1200) => {
  const still = await page.evaluate(() => !!document.getElementById('ls-splash')).catch(() => false);
  if (!still) return;
  await page.waitForFunction(() => !document.getElementById('ls-splash'), null, { timeout: 12000 }).catch(() => {});
  await page.waitForTimeout(extra);
};
