// DP-F (13 Aralık 2026): Dönem Hikâyesi — gerçek takvimli olay (Ramazan 2027), saltanat başına bir bölüm, 6. bölümde ödül.
// node t_dp.js [engine] [lang]
const L = require('./lib.js');
const fs = require('fs');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
const EN = lang === 'en';
const BASE = { sadrazam_lang: lang, sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1', sadrazam_full_unlocked: '1' };
const IN_EVENT = '2027-02-20T12:00:00';

const vis = (G, sel) => G((sel) => { const e = document.querySelector(sel); return !!e && e.getClientRects().length > 0; }, sel);

async function playToDp(page, max = 140) {
  const r = await L.playUntil(page, async () => page.evaluate(() => !!(currentCard && currentCard._dp) && !isAnimating), max);
  return r.ok;
}
async function swipe(page, dir) {
  const c = await page.$eval('#card', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await page.mouse.move(c[0], c[1]); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(c[0] + (dir === 'right' ? 1 : -1) * i * 30, c[1]);
  await page.mouse.up();
  await page.waitForTimeout(900);
}
// Kartı gerçekten kaydırmaya hazır mı (üstte pencere yok)
async function calm(page) {
  for (let i = 0; i < 20; i++) {
    const ok = await page.evaluate(() => { if (isAnimating || !currentCard || !currentCard._dp) return false; const c = document.getElementById('card').getBoundingClientRect(); const e = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return !!(e && e.closest('#card')); });
    if (ok) return true;
    await page.evaluate(() => { document.querySelectorAll('#coach-overlay button, #ferman-overlay button, #yil-sonu button').forEach(b => b.getClientRects().length && b.click()); });
    await page.waitForTimeout(400);
  }
  return false;
}

(async () => {
  fs.mkdirSync('out', { recursive: true });

  // ── 1) Olay dışında: hiçbir şey yok
  {
    const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, __dp_now: '2027-01-15T12:00:00' } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await page.waitForTimeout(500);
    L.ok(!(await vis(G, '#dp-panel')), 'olay dışında menüde panel yok');
    await L.begin(page);
    // Rastgele ölüm 20. karttan önce oyunu bitirmesin (kontrol yalnız dönem kartının gelmediği)
    const keep = () => page.evaluate(() => { ['saray', 'yeniçeri', 'ulema', 'hazine'].forEach(k => { stats[k] = 50; }); if (typeof health === 'number') health = Math.max(health, 80); if (typeof sultanSabir === 'number') sultanSabir = Math.max(sultanSabir, 60); });
    await L.playUntil(page, async s => { await keep(); return s.cp >= 30; }, 160);
    const any = await G(() => ({ cp: cardsPlayed, dp: forcedQueue.some(x => x && x._dp) || !!(currentCard && currentCard._dp), cls: document.getElementById('card').classList.contains('dp-card'), st: localStorage.getItem('sadrazam_donem') }));
    L.ok(any.cp >= 20 && !any.dp && !any.cls && !any.st, 'olay dışında dönem kartı gelmez, ilerleme yazılmaz', any);
    L.ok(errs.length === 0, 'sayfa hatası yok (olay dışı)', errs);
    await browser.close();
  }

  // ── 2) Olay içinde, yeni oyuncu (hiç saltanat bitirmemiş): panel yok
  {
    const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, sadrazam_games_played: '0', __dp_now: IN_EVENT } });
    await page.waitForTimeout(500);
    L.ok(!(await vis((f, ...a) => page.evaluate(f, ...a), '#dp-panel')), 'hiç oynamamış oyuncuya panel yok');
    await browser.close();
  }

  // ── 3) Olay içinde: menü paneli, 1. bölüm, kart görünümü, aynı saltanatta ikinci bölüm yok
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const { browser, page, errs } = await L.open({ engine, w, h, ls: { ...BASE, __dp_now: IN_EVENT } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await page.waitForTimeout(700);
    const m = await G(() => {
      const p = document.getElementById('dp-panel'); if (!p) return null;
      const r = p.getBoundingClientRect(), seg = document.getElementById('mode-seg').getBoundingClientRect();
      const play = document.getElementById('btn-play').getBoundingClientRect();
      const hit = document.elementFromPoint(play.x + play.width / 2, play.y + play.height / 2);
      const kids = [...p.querySelectorAll('.dp-k,.dp-left,.dp-t,.dp-f')].filter(e => e.getClientRects().length).map(e => ({ c: e.className, over: e.scrollWidth > e.clientWidth + 1, t: e.textContent }));
      const intro = document.getElementById('intro-screen');
      return { y: r.top, b: r.bottom, w: r.width, segB: seg.bottom, playHit: !!hit && hit.closest('#btn-play') !== null, pips: p.querySelectorAll('.dp-pip').length, on: p.querySelectorAll('.dp-pip.on').length, cur: p.querySelector('.dp-pip.cur')?.textContent, kids, txt: p.textContent, introOver: intro.scrollWidth > intro.clientWidth + 1 };
    });
    L.ok(m && m.y >= m.segB - 1 && m.pips === 6 && m.on === 0 && m.cur === '1', `${w}x${h}: panel mod sekmelerinin altında, 6 bölüm, sıradaki 1`, m);
    L.ok(m && m.playHit && !m.introOver, `${w}x${h}: OYNA dokunulabilir, menü yatay taşmıyor`, m);
    L.ok(m && m.kids.every(k => !k.over || /dp-t|dp-f/.test(k.c)), `${w}x${h}: başlık satırı taşmıyor`, m && m.kids);
    L.ok(m && (EN ? /RAMADAN TALE/.test(m.txt) && /days left/.test(m.txt) : /RAMAZAN HİKÂYESİ/.test(m.txt) && /18 gün kaldı/.test(m.txt)), `${w}x${h}: panel metni doğru dilde, kalan gün`, m && m.txt);
    await page.screenshot({ path: `out/dp_menu_${engine}_${lang}_${w}.png` });
    // Menüdeki her düğmeye (kaydırarak) ulaşılabiliyor mu — panel ve Günün Fermanı kartı birlikteyken
    const reach = await G(async () => {
      const ids = ['btn-play', 'progress-trigger', 'btn-akcesystem', 'btn-daily-gift', 'btn-settings'];
      const out = [];
      for (const id of ids) {
        const e = document.getElementById(id); if (!e || !e.getClientRects().length) { out.push({ id, skip: true }); continue; }
        e.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 120));
        const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        out.push({ id, hit: !!t && (t === e || e.contains(t)), who: t && (t.id || t.className) });
      }
      document.getElementById('btn-play').scrollIntoView({ block: 'center' });
      return out;
    });
    L.ok(reach.every(x => x.skip || x.hit), `${w}x${h}: menüdeki düğmelere kaydırarak ulaşılıyor (panel + ferman kartı)`, reach);

    await L.begin(page);
    const got = await playToDp(page);
    L.ok(got, `${w}x${h}: 1. bölüm kartı geldi`);
    if (got) {
      await calm(page);
      const c = await G(() => {
        const card = document.getElementById('card'), tab = document.getElementById('dp-tab');
        const tr = tab && tab.getBoundingClientRect();
        const other = ['#investigate-btn', '#tahkik-btn', '#sd-echo'].map(s => document.querySelector(s)).filter(e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => { const r = e.getBoundingClientRect(); return { id: e.id, l: r.left, r: r.right, t: r.top, b: r.bottom }; });
        const overlap = tr ? other.filter(o => !(o.r <= tr.left || o.l >= tr.right || o.b <= tr.top || o.t >= tr.bottom)) : [];
        const img = document.getElementById('card-image').getBoundingClientRect();
        return { onImg: tr ? (tr.top >= img.top - 1 && tr.bottom <= img.bottom + 1) : false, id: currentCard.id, n: currentCard._dp.n, cls: card.classList.contains('dp-card'), tab: tab && tab.textContent, trunc: tab ? tab.scrollWidth > tab.clientWidth + 1 : null, overlap, yc: (cardsPlayed % CARDS_PER_YEAR), txt: document.getElementById('card-text').textContent, name: document.getElementById('card-char-name').textContent, cw: Math.round(card.getBoundingClientRect().width) };
      });
      L.ok(c.id === 'dp_ramazan27_1' && c.n === 1 && c.cls, `${w}x${h}: kart çerçeveli (dp-card), bölüm 1`, c);
      L.ok(c.tab && (EN ? /^RAMADAN( TALE)? · CH(APTER|\.) 1$/.test(c.tab) : /^RAMAZAN( HİKÂYESİ)? · BÖLÜM 1$/.test(c.tab)) && !c.trunc, `${w}x${h}: sekme yazısı tam (gerekirse kısa) ve doğru dilde`, c);
      L.ok(c.onImg, `${w}x${h}: sekme portrenin üstünde (alt ortada)`, c);
      L.ok(c.overlap.length === 0, `${w}x${h}: sekme büyüteç/Tahkik/yankı rozetine binmiyor`, c.overlap);
      L.ok(c.yc >= 6, `${w}x${h}: yılın 6. kartından sonra geldi`, c.yc);
      L.ok(EN ? /Ramadan has begun/.test(c.txt) && c.name === "People's Representative" : /Ramazan başladı/.test(c.txt) && c.name === 'Halk Temsilcisi', `${w}x${h}: kart metni ve adı doğru dilde`, c);
      // Kart arkasının 2 sn'lik dönüşü bitsin (yarıda yakalanırsa kartın ortasında ince desenli şerit görünür)
      await page.waitForFunction(() => { const b = document.getElementById('card-back'); return (!b || getComputedStyle(b).visibility === 'hidden') && getComputedStyle(document.getElementById('card-image')).opacity > 0.9; }, null, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(400);
      await page.screenshot({ path: `out/dp_card_${engine}_${lang}_${w}.png` });
      const fav0 = await G(() => JSON.stringify(_favHist));
      await swipe(page, 'right');
      const after = await G(() => ({ p: Donem.prog('ramazan27'), cls: document.getElementById('card').classList.contains('dp-card'), tab: !!document.getElementById('dp-tab'), fav: JSON.stringify(_favHist), cur: currentCard && currentCard.id }));
      L.ok(after.p.n === 1 && after.p.c[0] === 'R', `${w}x${h}: karar verilince bölüm 1 tamamlandı`, after);
      L.ok(!after.cls && !after.tab, `${w}x${h}: sonraki kartta çerçeve/sekme kalktı`, after);
      L.ok(after.fav === fav0, `${w}x${h}: dönem kartı Kayırma Dengesi'ne sayılmadı`, [fav0, after.fav]);
      // Aynı saltanatta 2. bölüm gelmez (bir sonraki yıl dahil)
      await L.playUntil(page, async s => s.year >= 2 && s.cp % 24 >= 10, 140);
      const again = await G(() => ({ y: year, q: forcedQueue.some(x => x && x._dp) || !!(currentCard && currentCard._dp), p: Donem.prog('ramazan27').n }));
      L.ok(!again.q && again.p === 1, `${w}x${h}: aynı saltanatta ikinci bölüm gelmedi`, again);
    }
    L.ok(errs.length === 0, `${w}x${h}: sayfa hatası yok`, errs);
    await browser.close();
  }

  // ── 4) Yeni saltanat → 2. bölüm; karar vermeden kayıt/yükleme → yeniden gelir, bir kez sayılır
  {
    const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, __dp_now: IN_EVENT, sadrazam_donem: JSON.stringify({ ramazan27: { n: 1, c: ['L'] } }) } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await page.waitForTimeout(600);
    const m = await G(() => ({ on: document.querySelectorAll('#dp-panel .dp-pip.on').length, t: document.querySelector('#dp-panel .dp-t')?.textContent }));
    L.ok(m.on === 1 && (EN ? /Chapter 2: A Shadow at Sahur/.test(m.t) : /Bölüm 2: Sahurdaki Gölge/.test(m.t)), 'menü: 1 bölüm dolu, sıradaki 2. bölüm', m);
    await L.begin(page);
    const got = await playToDp(page);
    L.ok(got && await G(() => currentCard.id === 'dp_ramazan27_2'), 'yeni saltanatta 2. bölüm geldi');
    if (got) {
      await G(() => saveGameState());
      await page.reload(); await page.waitForTimeout(8800); await L.splashGone(page);
      const has = await G(() => !!_getResumableSave());
      L.ok(has, 'kayıt bulundu');
      await G(() => _resumeSavedGame(_getResumableSave())); await page.waitForTimeout(2500);
      const back = await playToDp(page, 40);
      L.ok(back && await G(() => currentCard.id === 'dp_ramazan27_2' && Donem.prog('ramazan27').n === 1), 'kayıttan dönünce karar verilmemiş 2. bölüm yeniden geldi');
      if (back) {
        await calm(page); await swipe(page, 'left');
        await L.playUntil(page, s => s.cp % 24 >= 20, 60);
        const p = await G(() => ({ p: Donem.prog('ramazan27'), q: forcedQueue.some(x => x && x._dp) }));
        L.ok(p.p.n === 2 && p.p.c.join('') === 'LL' && !p.q, '2. bölüm bir kez sayıldı, üçüncüsü bu saltanatta yok', p);
      }
    }
    L.ok(errs.length === 0, 'sayfa hatası yok (kayıt)', errs);
    await browser.close();
  }

  // ── 5) Son bölüm → ödül (13 Aralık 2026'dan beri Hattat Kaftanı; zaten varsa 10 akçe); Paşalık'ta gelmez
  for (const owned of [false, true]) {
    const cos = owned ? { kaftanOwn: ['hunkar', 'lacivert', 'zumrut', 'hattat'], kaftanSel: 'zumrut' } : {};
    const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, __dp_now: IN_EVENT, sadrazam_akce: '5', sadrazam_cosmetics: JSON.stringify(cos), sadrazam_donem: JSON.stringify({ ramazan27: { n: 5, c: ['L', 'R', 'L', 'R', 'L'] } }) } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await L.begin(page);
    const got = await playToDp(page);
    L.ok(got && await G(() => currentCard.id === 'dp_ramazan27_6'), `${owned ? 'kaftanlar var' : 'kaftan yok'}: 6. bölüm geldi`);
    if (got) {
      const a0 = await G(() => getAkceBalance());
      await calm(page); await swipe(page, 'right');
      const r = await G(() => ({ p: Donem.prog('ramazan27'), own: (_cosmGet().kaftanOwn || []), sel: _cosmGet().kaftanSel, akce: getAkceBalance(), note: document.getElementById('notice-strip')?.textContent || '' }));
      if (!owned) L.ok(r.p.n === 6 && r.own.includes('hattat') && r.p.got && r.p.got.k === 'hattat' && r.sel === 'hattat', 'ödül: Hattat Kaftanı verildi ve giydirildi (ilk kaftanı)', r);
      else L.ok(r.p.n === 6 && r.akce === a0 + 10 && r.p.got && r.p.got.t === 'akce' && r.sel === 'zumrut', 'ödül: Hattat Kaftanı zaten varsa 10 akçe, seçim değişmedi', [a0, r]);
      L.ok(EN ? /COMPLETE/.test(r.note) : /TAMAMLANDI/.test(r.note), 'tamamlandı bildirimi gösterildi', r.note);
      // tekrar gelmez
      await L.playUntil(page, s => s.year >= 2 && s.cp % 24 >= 10, 140);
      L.ok(await G(() => !forcedQueue.some(x => x && x._dp) && Donem.prog('ramazan27').n === 6), 'tamamlanan hikâye bir daha gelmez');
      // menü: tamamlandı
      await G(() => { Donem.render(); });
      const m = await G(() => ({ cls: document.getElementById('dp-panel')?.className, on: document.querySelectorAll('#dp-panel .dp-pip.on').length, f: document.querySelector('#dp-panel .dp-f')?.textContent }));
      L.ok(/(^| )done( |$)/.test(m.cls || '') && m.on === 6, 'menü paneli: 6/6 tamamlandı', m);
    }
    L.ok(errs.length === 0, 'sayfa hatası yok (ödül)', errs);
    await browser.close();
  }

  // ── 6) Paşalık modunda dönem kartı yok
  {
    const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, ls: { ...BASE, __dp_now: IN_EVENT } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await page.waitForTimeout(600);
    await G(() => document.querySelector('#mode-seg .mode-opt[data-mode="btn-pasa-mode"]').click());
    await L.begin(page);
    const pasa = await G(() => isPasaMode);
    await L.playUntil(page, s => s.cp >= 20, 90);
    const r = await G(() => ({ pasa: isPasaMode, q: forcedQueue.some(x => x && x._dp) || !!(currentCard && currentCard._dp), n: Donem.prog('ramazan27').n }));
    L.ok(pasa && !r.q && r.n === 0, 'Paşalık modunda dönem kartı gelmez', r);
    L.ok(errs.length === 0, 'sayfa hatası yok (Paşalık)', errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
