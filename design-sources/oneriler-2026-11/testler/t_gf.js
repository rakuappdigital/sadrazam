// Günün Fermanı (13 Aralık 2026 · GF-F menü, bildirimden GF-E) — gunferman.js
// node t_gf.js [engine] [lang]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// Menü: kart var mı, hiçbir düğmeyi örtüyor mu, en alttaki düğmeye kaydırarak ulaşılıyor mu
async function menuCheck(w, h) {
  const { browser, page, errs } = await L.open({ engine, w, h, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_lang: lang } });
  await page.waitForTimeout(1200);
  const r = await page.evaluate(() => {
    const p = document.getElementById('gf-peek'); if (!p) return { peek: false };
    const pr = p.getBoundingClientRect();
    const sc = document.getElementById('intro-screen');
    const ids = ['btn-play', 'progress-trigger', 'btn-akcesystem', 'btn-invite-friend', 'btn-daily-gift', 'btn-settings', 'btn-full-version'];
    const blocked = [];
    for (const id of ids) {
      const b = document.getElementById(id); if (!b || !b.getClientRects().length) continue;
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const t = document.elementFromPoint(x, y);
      if (!t || !(t === b || b.contains(t))) blocked.push(id + '→' + (t ? (t.id || t.className) : 'null'));
    }
    sc.scrollTop = 0;
    return { peek: true, vis: innerHeight - pr.top, top: Math.round(pr.top), blocked, sw: document.documentElement.scrollWidth, iw: innerWidth };
  });
  L.ok(r.peek, `${w}x${h} ${lang}: menüde ferman kartı var`, r);
  L.ok(r.peek && r.vis >= 40 && r.vis <= 110, `${w}x${h} ${lang}: kart alttan bakıyor (görünen ${Math.round(r.vis)}px)`, r);
  L.ok(r.peek && r.blocked.length === 0, `${w}x${h} ${lang}: hiçbir menü düğmesi örtülmüyor (kaydırınca hepsine dokunuluyor)`, r);
  L.ok(r.sw <= r.iw, `${w}x${h} ${lang}: yatay taşma yok`, r);
  await page.screenshot({ path: `/tmp/claude-501/gf_${engine}_${lang}_${w}x${h}.png` }).catch(() => {});
  L.ok(errs.length === 0, `${w}x${h} ${lang}: sayfa hatası yok`, errs);
  await browser.close();
}

(async () => {
  for (const [w, h] of [[390, 844], [375, 667], [320, 568]]) await menuCheck(w, h);

  // Hiç oynamamış oyuncu: kart yok
  {
    const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '0', sadrazam_lang: lang } });
    await page.waitForTimeout(800);
    const x = await page.evaluate(() => ({ peek: !!document.getElementById('gf-peek'), el: GunFerman.eligible(), info: GunFerman.notifInfo() }));
    L.ok(!x.peek && !x.el && x.info === null, 'ilk saltanatını bitirmemiş oyuncuda ferman yok (menü + bildirim)', x);
    L.ok(errs.length === 0, 'yeni oyuncu: sayfa hatası yok', errs);
    await browser.close();
  }

  const { browser, page, errs } = await L.open({ engine, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_lang: lang, sadrazam_akce: '10' } });
  const G = (f, ...a) => page.evaluate(f, ...a);
  await page.waitForTimeout(1000);

  // Dokununca sayfa açılır, içerik doğru, "Sonra bakarım" kapatır
  { const b = await G(() => { const r = document.getElementById('gf-peek').getBoundingClientRect(); return { x: r.left + r.width / 2, y: innerHeight - 20 }; });
    await page.mouse.click(b.x, b.y); await page.waitForTimeout(600);
    const s = await G(() => { const ov = document.getElementById('gf-sheet'); const g = GunFerman._goalOf(new Date()); return { open: !!ov, txt: ov ? ov.innerText : '', goal: GunFerman._goalText(g, window.LANG === 'en' ? 1 : 0), go: !!ov?.querySelector('.gf-go') }; });
    L.ok(s.open && s.txt.includes(s.goal) && s.go, 'karta dokununca alttan sayfa açıldı, günün emri ve OYNA düğmesi var', s);
    const lat = await G(() => { const r = document.querySelector('#gf-sheet .gf-later').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.click(lat.x, lat.y); await page.waitForTimeout(500);
    L.ok(await G(() => !document.getElementById('gf-sheet')), '"Sonra bakarım" sayfayı kapattı'); }

  // Yukarı çekince açılır (dokunmatik sürükleme taklidi)
  { const b = await G(() => { const r = document.getElementById('gf-peek').getBoundingClientRect(); return { x: r.left + r.width / 2, y: innerHeight - 25 }; });
    await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.mouse.move(b.x, b.y - 20, { steps: 3 }); await page.mouse.move(b.x, b.y - 70, { steps: 5 }); await page.mouse.up();
    await page.waitForTimeout(600);
    L.ok(await G(() => !!document.getElementById('gf-sheet')), 'yukarı çekince sayfa açıldı');
    await G(() => document.querySelector('#gf-sheet .gf-dim').click()); await page.waitForTimeout(500);
    L.ok(await G(() => !document.getElementById('gf-sheet')), 'karartmaya dokununca kapandı'); }

  // Bildirimden: saray ulağı (Notif._tap → GunFerman.fromNotif)
  { await G(() => Notif._tap({ notification: { extra: { kind: 'ferman' } } })); await page.waitForTimeout(1600);
    const u = await G(() => { const o = document.getElementById('gf-ulak'); return { open: !!o, name: o?.querySelector('.gfu-name')?.textContent, go: !!o?.querySelector('.gf-go'), por: o ? getComputedStyle(o.querySelector('.gfu-por')).backgroundImage : '' }; });
    L.ok(u.open && u.go && /uzak-haber/.test(u.por), 'bildirime dokununca saray ulağı tam ekran açıldı (GF-E)', u);
    const fit = await G(() => { const b = document.querySelector('#gf-ulak .gf-go').getBoundingClientRect(); return b.bottom <= innerHeight && b.top >= 0; });
    L.ok(fit, 'ulak penceresinde KABUL düğmesi ekranda');
    await G(() => document.querySelector('#gf-ulak .gf-later').click()); await page.waitForTimeout(600);
    L.ok(await G(() => !document.getElementById('gf-ulak') && !!document.getElementById('gf-peek')), 'ulak kapandı, menüde kart duruyor (GF-F)'); }

  // KABUL ET → oyun başlar (Sadrazam modu)
  { await G(() => { document.querySelector('#mode-seg .mode-opt[data-mode="btn-pasa-mode"]').click(); });
    await G(() => GunFerman.showUlak()); await page.waitForTimeout(500);
    await G(() => document.querySelector('#gf-ulak .gf-go').click()); await page.waitForTimeout(1500);
    const m = await G(() => ({ sel: document.querySelector('#mode-seg .mode-opt.on')?.dataset.mode, intro: getComputedStyle(document.getElementById('intro-screen')).display }));
    L.ok(m.sel === 'btn-start', 'KABUL ET Sadrazam modunu seçip OYNA\'ya bastı', m); }
  await L.begin(page, { noClick: true });
  for (let i = 0; i < 20 && await G(() => _ysModalOpen()); i++) { await G(() => document.querySelectorAll('#ferman-overlay button').forEach(b => b.click())); await page.waitForTimeout(500); }
  L.ok(await G(() => !!currentCard && getComputedStyle(document.getElementById('game')).display !== 'none'), 'oyun başladı');

  // İzleme: ilk kararla başlar, kayıtla saklanır
  for (let i = 0; i < 3; i++) { await L.step(page); await page.waitForTimeout(400); }
  const w1 = await G(() => { saveGameState(); const s = JSON.parse(localStorage.getItem('sadrazam_save') || '{}'); return { W: GunFerman._W(), saved: s.gf }; });
  L.ok(!!w1.W && w1.W.n >= 1 && w1.W.d === today(), 'ilk kararla izleme başladı (bugünün emri)', w1.W);
  L.ok(!!w1.saved && w1.saved.g === w1.W.g, 'izleme kayda yazıldı', w1.saved);

  // Yıl kapanışı: başarı → +2 akçe, +1 mühür, Yıl Sonu satırı; aynı gün ikinci kez ödül yok
  const run = async (W, st) => G(({ W, st }) => {
    GunFerman.load(Object.assign({ y: year, sp: _reignSplit }, W)); Object.assign(stats, st); updateStatUI();
    const a0 = getAkceBalance(), s0 = _defterGet().seals;
    const it = { stations: [] }; _ysCur = it; GunFerman.yearClose(it); _ysCur = null;
    return { da: getAkceBalance() - a0, ds: _defterGet().seals - s0, st: it.stations, done: JSON.parse(localStorage.getItem('sadrazam_gf') || '{}').done, W: GunFerman._W() };
  }, { W, st });
  const base = { saray: 50, 'yeniçeri': 50, ulema: 50, hazine: 50 };
  const mm = (o) => ({ mn: { ...base, ...o }, mx: { ...base, ...o } });
  let r = await run({ d: today(), g: 'hazine60', n: 5, ...mm({}) }, { ...base, hazine: 70 });
  L.ok(r.da === 0 && r.st.length === 0 && !r.done && r.W === null, '8 karardan az izlenen yıl değerlendirilmez', r);
  r = await run({ d: today(), g: 'hazine60', n: 12, ...mm({}) }, { ...base, hazine: 55 });
  L.ok(r.da === 0 && r.st.length === 1 && /tutmadı|not met/.test(r.st[0]) && !r.done, 'şart tutmayınca ödül yok, Yıl Sonu\'nda "tutmadı" satırı', r);
  r = await run({ d: today(), g: 'hazine60', n: 12, ...mm({}) }, { ...base, hazine: 61 });
  L.ok(r.da >= 2 && r.ds >= 1 && /YERİNE GETİRİLDİ|FULFILLED/.test(r.st[0] || '') && r.done === today(), 'şart tuttu: +2 akçe, +1 mühür, Yıl Sonu satırı, gün işaretlendi', r);
  r = await run({ d: today(), g: 'hazine60', n: 12, ...mm({}) }, { ...base, hazine: 90 });
  L.ok(r.da === 0 && r.st.length === 0, 'aynı gün ikinci kez ödül YOK', r);
  L.ok(await G(() => { GunFerman.reset(); GunFerman.track(); return GunFerman._W() === null; }), 'bugünkü ferman bitince yeni izleme başlamaz');

  // Şart türleri (yargı)
  const J = await G(() => {
    const b = { saray: 50, 'yeniçeri': 50, ulema: 50, hazine: 50 }, w = (mn, mx, sp) => ({ mn: { ...b, ...mn }, mx: { ...b, ...mx }, sp: sp ?? _reignSplit });
    const g = (id) => GunFerman._GOALS.find(x => x.id === id), J = (id, st, ww) => { Object.assign(stats, b, st); return GunFerman._judge(g(id), ww); };
    return {
      hiOk: J('saray60', { saray: 61 }, w()), hiNo: J('saray60', { saray: 60 }, w()), orduOk: J('ordu60', { 'yeniçeri': 75 }, w()),
      floorOk: J('floor30', {}, w({ ulema: 30 })), floorNo: J('floor30', {}, w({ ulema: 29 })),
      capOk: J('cap75', {}, w({}, { hazine: 75 })), capNo: J('cap75', {}, w({}, { hazine: 76 })),
      splitOk: J('nosplit', {}, w()), splitNo: J('nosplit', {}, w({}, {}, _reignSplit - 1)),
      bandOk: J('band', { saray: 40, hazine: 65 }, w()), bandNo: J('band', { saray: 39 }, w()),
      eight: GunFerman._GOALS.length, uniq: new Set(GunFerman._GOALS.map(x => x.id)).size,
      seq: Array.from({ length: 30 }, (_, i) => GunFerman._goalOf(new Date(2027, 0, 1 + i)).id).every((id, i, a) => i === 0 || id !== a[i - 1]),
    };
  });
  L.ok(J.hiOk && !J.hiNo && J.orduOk, 'tür "60 üstü" doğru yargılanıyor', J);
  L.ok(J.floorOk && !J.floorNo && J.capOk && !J.capNo, 'tür "30 altına düşme / 75 üstüne çıkma" doğru', J);
  L.ok(J.splitOk && !J.splitNo && J.bandOk && !J.bandNo, 'tür "Divanı bölme / 40–65 arası" doğru', J);
  L.ok(J.eight === 8 && J.uniq === 8 && J.seq, '8 farklı emir, art arda iki gün aynısı gelmiyor', J);

  // Paşalık modunda izleme yok
  L.ok(await G(() => { localStorage.removeItem('sadrazam_gf'); GunFerman.reset(); const p = isPasaMode; isPasaMode = true; GunFerman.track(); const w = GunFerman._W(); isPasaMode = p; return w === null; }), 'Paşalık modunda izlenmez');

  // Bildirim planı
  const N = await G(() => {
    const st = Notif.state(); const now = new Date(); now.setHours(8, 0, 0, 0);
    const list = Notif.plan(now, st);
    const first = list[0];
    const doneSt = { ...st, gf: { ...st.gf, doneToday: true } };
    const list2 = Notif.plan(now, doneSt);
    const per = {}; list.forEach(n => { const k = new Date(n.schedule.at).toDateString(); per[k] = (per[k] || 0) + 1; });
    const noGf = Notif.plan(now, { ...st, gf: null });
    return { k: first?.extra?.kind, t: first?.title, b: first?.body, h: new Date(first?.schedule.at).getHours(), d1: list.filter(n => n.extra.kind === 'ferman').length,
      k2: list2[0]?.extra?.kind, k2t: new Date(list2[0]?.schedule.at).getDate() === now.getDate(), max: Math.max(...Object.values(per)), noGf: noGf.filter(n => n.extra.kind === 'ferman').length, noGfK: noGf[0]?.extra?.kind };
  });
  L.ok(N.k === 'ferman' && N.h === 10 && /Fermanı|Decree/.test(N.t) && /akçe|akce/.test(N.b), 'sabah 10:00 bildirimi Günün Fermanı (başlıkta emrin adı, metinde ödül)', N);
  L.ok(N.d1 >= 7, 'önümüzdeki 7 sabahın hepsi ferman bildirimi', N);
  L.ok(N.k2 !== 'ferman', 'bugünkü ferman yerine getirildiyse bugün ferman bildirimi gitmez', N);
  L.ok(N.max <= 2, 'günde en fazla 2 bildirim kuralı korunuyor', N);
  L.ok(N.noGf === 0 && ['both', 'gift', 'trivia'].includes(N.noGfK), 'ferman yoksa (yeni oyuncu) eski hediye bildirimi aynen', N);

  L.ok(errs.length === 0, 'sayfa hatası yok', errs);
  await browser.close();
  process.exit(L.sum() ? 1 : 0);
})();
