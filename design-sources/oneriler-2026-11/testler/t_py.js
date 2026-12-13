// PY-A (13 Aralık 2026): Hikâye kartı — ölüm sahnesi tam ekran + yıl, sultan, sebep (1080×1920).
// node t_py.js [engine] [lang]
const L = require('./lib.js');
const fs = require('fs');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
(async () => {
  fs.mkdirSync('out', { recursive: true });
  const { browser, page, errs } = await L.open({ engine, w: 390, h: 844, ls: { sadrazam_lang: lang, sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_paywall_declined: '1' } });
  const G = (f, ...a) => page.evaluate(f, ...a);
  await L.begin(page);
  await L.playUntil(page, s => s.cp >= 3, 60);

  // 1) Gerçek ölüm akışı → Paylaş menüsünde Hikâye seçeneği
  await G(() => { stats.hazine = 0; updateStatUI(); checkGameOver(); });
  let over = false;
  for (let i = 0; i < 80 && !over; i++) {
    await page.waitForTimeout(500);
    over = await G(() => { const sc = [...document.querySelectorAll('#second-chance-overlay button')].filter(b => b.getClientRects().length); const no = sc.find(b => /ghost/.test(b.className)) || sc[sc.length - 1]; if (no) no.click(); document.getElementById('death-scene')?.click(); document.querySelector('#execution-overlay')?.click(); return document.getElementById('gameover-screen').classList.contains('visible'); });
  }
  L.ok(over, 'oyun sonu ekranı açıldı');
  await page.waitForTimeout(900);
  await G(() => document.querySelectorAll('.ach-toast,#achievement-toast').forEach(e => e.remove()));
  const sb = await G(() => { const e = document.getElementById('share-btn'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await page.mouse.click(sb[0], sb[1]);
  await page.waitForTimeout(400);
  const menu = await G(() => { const b = document.getElementById('share-story'); if (!b) return null; const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { txt: b.textContent, hit: t === b, first: b.parentElement.querySelector('.share-opt') === b, others: ['share-wp', 'share-x', 'share-ferman', 'share-cancel'].every(id => document.getElementById(id)) }; });
  L.ok(menu && menu.hit && menu.first, 'Paylaş menüsünde Hikâye ilk seçenek ve dokunulabilir', menu);
  L.ok(menu && menu.others, 'eski seçenekler (WhatsApp, X, Ferman, İptal) yerinde', menu);
  L.ok(menu && (lang === 'en' ? /Story/.test(menu.txt) : /Hikâye/.test(menu.txt)), 'Hikâye düğmesi doğru dilde', menu && menu.txt);

  // Dokun → paylaşım. (a) Yerel paylaşım sayfası (iPhone yolu, taklit) (b) paylaşım yoksa indirme yedeği
  const tapStory = async () => {
    const st = await G(() => { const b = document.getElementById('share-story'); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await page.mouse.click(st[0], st[1]);
  };
  await G(() => { window.__sh = null; Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => { window.__sh = { n: d.files.length, name: d.files[0].name, type: d.files[0].type, size: d.files[0].size, title: d.title }; } }); Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d) => !!(d && d.files) }); });
  await tapStory();
  await page.waitForFunction(() => window.__sh, null, { timeout: 8000 }).catch(() => {});
  const sh = await G(() => window.__sh);
  L.ok(sh && sh.n === 1 && sh.name === 'sadrazam-hikaye.png' && sh.type === 'image/png' && sh.size > 200000, 'Hikâye kartı yerel paylaşım sayfasına PNG olarak gitti', sh);
  L.ok(await G(() => !document.getElementById('share-menu')), 'menü kapandı');
  // (b) paylaşım yok → indirme
  await G(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined }); window.__dl = null; const o = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { window.__dl = { name: this.download, href: this.href }; return; } return o.call(this); }; });
  await G(() => showShareMenu()); await page.waitForTimeout(450);
  await tapStory();
  await page.waitForFunction(() => window.__dl, null, { timeout: 8000 }).catch(() => {});
  const dl = await G(() => window.__dl);
  L.ok(dl && dl.name === 'sadrazam-hikaye.png', 'paylaşım yoksa yedek yol: indirme', dl);
  L.ok(await G(() => !document.getElementById('share-menu')), 'menü kapandı');

  // 2) Kart içeriği: gerçek ölüm sebebi
  const real = await G(async () => { const cv = await _storyCanvas(); return { w: cv.width, h: cv.height, m: cv._storyMeta, url: cv.toDataURL('image/png') }; });
  L.ok(real.w === 1080 && real.h === 1920, 'boyut 1080×1920', [real.w, real.h]);
  L.ok(real.m.img && real.m.sceneKey === 'hazine_0', 'ölüm sahnesi görseli çizildi (hazine_0)', real.m);
  L.ok(real.m.top > 260, 'yazı bloğu üstteki oyun adına binmiyor', real.m.top);
  fs.writeFileSync(`out/py_${engine}_${lang}_hazine.png`, Buffer.from(real.url.split(',')[1], 'base64'));

  // 3) Her sebep + takma ad + bilinmeyen + uzun sebep metni + uzun sultan adı
  const causes = ['saray_0', 'saray_100', 'yeniceri_0', 'yeniceri_100', 'ulema_0', 'ulema_100', 'hazine_100', 'saglik', 'azil', 'sultan_guc', 'padisah_red', 'sehzade', 'free_limit', 'emeklilik', 'yanlis_oda', 'bilinmeyen_x'];
  const res = await G(async (causes) => {
    const out = [];
    const keepY = year, keepS = selectedSultan, el = document.getElementById('gameover-reason'), keepR = el.textContent;
    for (const c of causes) {
      _deathCause = c; year = 37;
      el.textContent = 'Uzun bir ölüm sebebi metni '.repeat(14);
      const cv = await _storyCanvas();
      // görsel alanı (üst-orta) düz koyu değil mi
      const px = cv.getContext('2d').getImageData(200, 500, 680, 300).data;
      let mn = 255, mx = 0; for (let i = 0; i < px.length; i += 4 * 97) { const v = px[i] + px[i + 1] + px[i + 2]; mn = Math.min(mn, v); mx = Math.max(mx, v); }
      out.push({ c, sk: cv._storyMeta.sceneKey, img: cv._storyMeta.img, top: Math.round(cv._storyMeta.top), lines: cv._storyMeta.lines, title: cv._storyMeta.title, spread: mx - mn });
    }
    year = keepY; selectedSultan = keepS; el.textContent = keepR;
    return out;
  }, causes);
  for (const r of res) {
    const okSk = r.c === 'yanlis_oda' ? r.sk === 'sultan_guc' : r.c === 'bilinmeyen_x' ? r.sk === 'saray_0' : r.sk === r.c;
    L.ok(okSk && r.img && r.spread > 60, `${r.c}: sahne ${r.sk} çizildi`, r);
    L.ok(r.lines <= 4 && r.top > 260 && r.title, `${r.c}: uzun sebep ≤4 satır, üst boşluk korunuyor`, r);
  }
  const yo = res.find(r => r.c === 'yanlis_oda');
  L.ok(yo && (lang === 'en' ? yo.title === 'The Wrong Room' : yo.title === 'Yanlış Oda'), 'takma adlı sebepte başlık kendi adı', yo && yo.title);

  // Uzun metinli örnek görüntüsü
  const long = await G(async () => { _deathCause = 'sultan_guc'; year = 12; document.getElementById('gameover-reason').textContent = 'Gece yarısı kapınız çalındı. İki cellat, iki ayrı emirle geldi; biri Sultan\'dan, öteki Valide\'den. Hangisinin önce geldiği tartışıldı.'; const cv = await _storyCanvas(); return cv.toDataURL('image/png'); });
  fs.writeFileSync(`out/py_${engine}_${lang}_uzun.png`, Buffer.from(long.split(',')[1], 'base64'));

  L.ok(errs.length === 0, 'sayfa hatası yok', errs);
  console.log('errs', JSON.stringify(errs));
  // 4) Görsel yüklenemezse de kart üretilir (bu adım bilerek 404 üretir; ondan sonra yalnız pageerror sayılır)
  const e0 = errs.length;
  const nofile = await G(async () => { const k = DEATH_SCENE_KEYS.slice(); DEATH_SCENE_KEYS.length = 0; DEATH_SCENE_KEYS.push('yok_boyle'); DEATH_SCENE_ALIAS.zz = 'yok_boyle'; _deathCause = 'zz'; const cv = await _storyCanvas(); DEATH_SCENE_KEYS.length = 0; k.forEach(x => DEATH_SCENE_KEYS.push(x)); delete DEATH_SCENE_ALIAS.zz; return { w: cv.width, img: cv._storyMeta.img }; });
  L.ok(nofile.w === 1080 && nofile.img === false, 'görsel yoksa koyu zeminle yine üretilir', nofile);

  const late = errs.slice(e0).filter(e => !/404/.test(e));
  L.ok(late.length === 0, 'görselsiz kartta sayfa hatası yok', late);
  await browser.close();
  process.exit(L.sum() ? 1 : 0);
})();
