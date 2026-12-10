// Kalıcı yedek (vault.js + VaultPlugin.swift) testi — 6 Aralık 2026. node t_vault.js [engine]
// Yerel eklenti taklidi: anahtar zinciri yerine localStorage'da "__mv:" önekli (oyunun "sadrazam_" kayıtlarından ayrı)
// tutulur; "uygulamayı sil" = yalnız sadrazam_* kayıtlarını ve sessionStorage'ı silmek. Taklit veri silinmez (anahtar zinciri gibi).
const L = require('./lib.js');
const engine = process.argv[2];
const MOCK = () => {
  const S = Storage.prototype, g = S.getItem, s = S.setItem, r = S.removeItem;
  // "uygulamayı sil": bir sonraki yüklemede, hiçbir betik çalışmadan (eski sayfanın kapanırken yaptığı kayıtlar dahil) sadrazam_* sil
  if (g.call(localStorage, '__uninstall_next') === '1') {
    r.call(localStorage, '__uninstall_next');
    const ks = []; for (let i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i));
    ks.filter(k => k.startsWith('sadrazam_')).forEach(k => r.call(localStorage, k)); sessionStorage.clear();
  }
  // bir sonraki yüklemenin başında uygulanacak kurulum (eski sayfa kapanırken yazdıkları ezmesin): { set: {k: v}, del: [k] }
  const nx = g.call(localStorage, '__apply_next');
  if (nx) { r.call(localStorage, '__apply_next'); try { const o = JSON.parse(nx); (o.del || []).forEach(k => r.call(localStorage, k)); Object.entries(o.set || {}).forEach(([k, v]) => s.call(localStorage, k, v)); } catch (e) {} sessionStorage.clear(); }
  const K = (k, sync) => '__mv:' + k + (sync ? ':s' : '');
  window.__vaultCalls = [];
  window.__vaultMock = {
    get: async ({ key, sync }) => {
      const f = parseInt(g.call(localStorage, '__mv_fail') || '0', 10); // anahtar zinciri kilitli taklidi
      if (f > 0) { s.call(localStorage, '__mv_fail', String(f - 1)); throw new Error('errSecInteractionNotAllowed'); }
      const v = g.call(localStorage, K(key, sync)); return v === null ? {} : { value: v }; },
    set: async ({ key, value, sync }) => { window.__vaultCalls.push(key + (sync ? ':s' : '')); s.call(localStorage, K(key, sync), value); },
    remove: async ({ key, sync }) => { r.call(localStorage, K(key, sync)); },
  };
};
const UNINSTALL = () => { localStorage.setItem('__uninstall_next', '1'); };
const VAULT = (key, sync) => JSON.parse(localStorage.getItem('__mv:' + key + (sync ? ':s' : '')) || 'null');
const ST = () => ({ status: window.SadrazamVault && SadrazamVault.status(), akce: localStorage.getItem('sadrazam_akce'), ledger: localStorage.getItem('sadrazam_akce_ledger'), af: localStorage.getItem('sadrazam_af'), afl: localStorage.getItem('sadrazam_af_ledger'),
  gp: localStorage.getItem('sadrazam_games_played'), cosm: localStorage.getItem('sadrazam_cosmetics'), save: !!localStorage.getItem('sadrazam_save'), tdid: localStorage.getItem('sadrazam_tdid'),
  notif: localStorage.getItem('sadrazam_notif'), pend: localStorage.getItem('sadrazam_paid_pending'), t: localStorage.getItem('sadrazam_vault_t') });
const waitReady = async (page) => { for (let i = 0; i < 60; i++) { const s = await page.evaluate(() => window.SadrazamVault && SadrazamVault.status()).catch(() => null); if (s && s !== 'init') return s; await page.waitForTimeout(250); } return null; };

(async () => {
  const { browser, page, errs } = await L.open({ engine, initScript: MOCK });
  // ── 1) ilk açılış: yedek yazılır ──
  const s1 = await waitReady(page);
  await page.waitForTimeout(600);
  const v1 = await page.evaluate(() => ({ full: !!localStorage.getItem('__mv:sadrazam_vault_full'), sync: !!localStorage.getItem('__mv:sadrazam_vault_full:s') || !!localStorage.getItem('__mv:sadrazam_vault_sync:s'), dev: localStorage.getItem('__mv:sadrazam_vault_dev') }));
  L.ok((s1 === 'saved' || s1 === 'ready') && v1.full && v1.sync && v1.dev, 'ilk açılış: cihaz + iCloud yedeği ve cihaz kimliği yazıldı', [s1, v1]);

  // ── 2) oyna + satın alma: akçe ve defter hemen yedeğe ──
  await L.begin(page);
  for (let i = 0; i < 5; i++) { await L.step(page); await page.waitForTimeout(350); }
  await page.evaluate(() => {
    localStorage.setItem('sadrazam_akce', '7');
    processAkceTransactions({ nonSubscriptionTransactions: [{ transactionIdentifier: 'tx100', productIdentifier: 'com.rakuappdigital.sadrazam.akce100' }] });
    processAkceTransactions({ nonSubscriptionTransactions: [{ transactionIdentifier: 'tx100', productIdentifier: 'com.rakuappdigital.sadrazam.akce100' }] }); // aynı işlem ikinci kez
    processAkceTransactions({ nonSubscriptionTransactions: [{ transactionIdentifier: 'txAF', productIdentifier: 'com.rakuappdigital.sadrazam.af25' }] }); // Af Fermanı (9 Aralık 2026)
    processAkceTransactions({ nonSubscriptionTransactions: [{ transactionIdentifier: 'txAF', productIdentifier: 'com.rakuappdigital.sadrazam.af25' }] });
    spendAf(1);
    const o = _cosmGet(); o.kaftanOwn = ['hunkar']; o.kaftanSel = 'hunkar'; _cosmSet(o);
    localStorage.setItem('sadrazam_notif', 'on');                // cihaza özgü — geri gelmemeli
    localStorage.setItem('sadrazam_paid_pending', '{"cost":5}'); // yarım akış — geri gelmemeli
    saveGameState();
  });
  await page.waitForTimeout(900);
  const before = await page.evaluate(ST);
  const full2 = await page.evaluate(() => JSON.parse(localStorage.getItem('__mv:sadrazam_vault_full')));
  const sync2 = await page.evaluate(() => JSON.parse(localStorage.getItem('__mv:sadrazam_vault_sync:s')));
  L.ok(before.akce === '107' && JSON.parse(before.ledger).tx100 === 100, 'satın alma: +100 akçe bir kez, defterde', before);
  L.ok(before.af === '24' && JSON.parse(before.afl).txAF === 25 && !('txAF' in JSON.parse(before.ledger)), 'Af: +25 bir kez, ayrı defterde; biri harcandı (24)', before);
  L.ok(full2 && full2.data.sadrazam_af === '24' && sync2 && sync2.data.sadrazam_af === '24', 'Af bakiyesi cihaz ve iCloud yedeğinde', full2 && full2.data.sadrazam_af);
  L.ok(full2 && full2.data.sadrazam_akce === '107' && full2.data.sadrazam_save && !('sadrazam_notif' in full2.data) && !('sadrazam_paid_pending' in full2.data), 'cihaz yedeği güncel (akçe, saltanat var; bildirim/yarım akış yok)', full2 && Object.keys(full2.data));
  L.ok(sync2 && sync2.data.sadrazam_akce === '107' && !('sadrazam_save' in sync2.data) && sync2.omit.includes('sadrazam_save'), 'iCloud yedeği güncel, süren saltanat hariç', sync2 && sync2.omit);

  // ── 3) uygulamayı sil + yeniden yükle → her şey geri gelir ──
  await page.evaluate(UNINSTALL);
  await page.reload(); await page.waitForTimeout(2500);
  const s3 = await waitReady(page);
  const after = await page.evaluate(ST);
  L.ok(after.akce === '107' && after.ledger === before.ledger && after.gp === before.gp && after.cosm === before.cosm && after.save && after.tdid === before.tdid,
    'sil-yükle: akçe, defter, oyun sayısı, kozmetik, süren saltanat ve ölçüm kimliği geri geldi', { before, after, s3 });
  L.ok(after.notif === null && after.pend === null, 'sil-yükle: bildirim izni ve yarım akış geri gelmedi', after);
  L.ok(after.af === '24' && after.afl === before.afl, 'sil-yükle: Af bakiyesi (24) ve Af defteri geri geldi', after);
  const sd = await page.evaluate(() => ({ due: localStorage.getItem('sadrazam_vault_sync_due'), inBackup: 'sadrazam_vault_sync_due' in (JSON.parse(localStorage.getItem('__mv:sadrazam_vault_full')).data) }));
  L.ok(sd.due === '1' && !sd.inBackup, 'sil-yükle: App Store eşitleme bayrağı kondu (yedeğe girmez)', sd);
  // eşitleme geçmiş bir akçe işlemini yeniden gösterirse (işlem listesi silinmiş olsa bile) defter sayesinde iki kez eklenmez
  const dd = await page.evaluate(() => { localStorage.setItem('sadrazam_akce_tx_processed', '[]'); const a0 = getAkceBalance();
    processAkceTransactions({ nonSubscriptionTransactions: [{ transactionIdentifier: 'tx100', productIdentifier: 'com.rakuappdigital.sadrazam.akce100' }, { transactionIdentifier: 'txAF', productIdentifier: 'com.rakuappdigital.sadrazam.af25' }] }); return [a0, getAkceBalance(), getAfBalance()]; });
  L.ok(dd[0] === dd[1] && dd[2] === 24, 'defterdeki işlemler tekrar bildirilince akçe ve Af iki kez eklenmedi', dd);
  const resumed = await page.evaluate(() => !!_getResumableSave());
  L.ok(resumed, 'sil-yükle: süren saltanat devam ettirilebilir');
  // tekrar açılışta yeniden geri yükleme / döngü yok
  await page.reload(); await page.waitForTimeout(2000);
  const s4 = await waitReady(page);
  L.ok(s4 !== 'restored' && (await page.evaluate(ST)).akce === '107', 'ikinci açılışta tekrar geri yükleme yok', s4);

  // ── 4) mevcut oyuncu güncelliyor (verisi var, yedek yok): veri korunur, yedek yazılır ──
  await page.evaluate(() => { const del = Object.keys(localStorage).filter(k => k.startsWith('__mv:')).concat(['sadrazam_vault_t']); localStorage.setItem('__apply_next', JSON.stringify({ del, set: { sadrazam_akce: '55' } })); });
  await page.reload(); await page.waitForTimeout(1500); await waitReady(page); await page.waitForTimeout(500);
  const up = await page.evaluate(() => ({ akce: localStorage.getItem('sadrazam_akce'), full: JSON.parse(localStorage.getItem('__mv:sadrazam_vault_full') || 'null') }));
  L.ok(up.akce === '55' && up.full && up.full.data.sadrazam_akce === '55', 'güncelleme: yerel veri korundu, yedek yazıldı', { akce: up.akce, fullAkce: up.full && up.full.data.sadrazam_akce });

  // ── 5) başka cihazın daha yeni iCloud yedeği VERİSİ OLAN kurulumun üstüne yazılmaz ──
  await page.evaluate(() => { const o = { v: 1, t: Date.now() + 999999, dev: 'baska', data: { sadrazam_akce: '999', sadrazam_games_played: '50' }, omit: [] }; localStorage.setItem('__apply_next', JSON.stringify({ set: { '__mv:sadrazam_vault_sync:s': JSON.stringify(o) } })); });
  await page.reload(); await page.waitForTimeout(1500); await waitReady(page);
  L.ok((await page.evaluate(() => localStorage.getItem('sadrazam_akce'))) === '55', 'verisi olan kurulum başka cihazın yedeğiyle ezilmedi');

  // ── 6) defter birleştirme: bu cihazın daha yeni tam yedeği geri yüklenirken yedekte olmayan alım korunur ──
  await page.evaluate(() => {
    const dev = localStorage.getItem('__mv:sadrazam_vault_dev');
    localStorage.setItem('__apply_next', JSON.stringify({ set: { sadrazam_vault_t: '1000', sadrazam_akce: '50', sadrazam_akce_ledger: JSON.stringify({ tx100: 100, tx50: 50 }), sadrazam_af: '35', sadrazam_af_ledger: JSON.stringify({ txA1: 25, txA2: 10 }),
      '__mv:sadrazam_vault_full': JSON.stringify({ v: 1, t: 2000, dev, data: { sadrazam_akce: '20', sadrazam_akce_ledger: JSON.stringify({ tx100: 100 }), sadrazam_akce_tx_processed: '["tx100","txA1"]', sadrazam_af: '5', sadrazam_af_ledger: JSON.stringify({ txA1: 25 }), sadrazam_games_played: '4' } }) } }));
  });
  await page.reload(); await page.waitForTimeout(2500); await waitReady(page);
  const m = await page.evaluate(ST);
  L.ok(m.akce === '70' && JSON.parse(m.ledger).tx50 === 50 && m.gp === '4', 'defter birleşti: yedekte olmayan 50 akçelik alım bakiyeye eklendi (20 + 50), iki kez sayılmadı', m);
  L.ok(m.af === '15' && JSON.parse(m.afl).txA2 === 10 && Object.keys(JSON.parse(m.afl)).length === 2, 'Af defteri birleşti: yedekte olmayan 10 Af eklendi (5 + 10), 25\'lik iki kez sayılmadı', m);

  // ── 7) yeni telefon: yalnız iCloud yedeği var → geri yüklenir ──
  await page.evaluate(() => {
    const mine = { v: 1, t: Date.now(), dev: 'eskitelefon', data: { sadrazam_akce: '321', sadrazam_games_played: '9', sadrazam_tutorial_done: '1', sadrazam_cosmetics: '{"kaftanOwn":["zumrut"]}' }, omit: ['sadrazam_save'] };
    const del = Object.keys(localStorage).filter(k => k.startsWith('__mv:'));
    localStorage.setItem('__apply_next', JSON.stringify({ del, set: { '__mv:sadrazam_vault_sync:s': JSON.stringify(mine) } }));
  });
  await page.evaluate(UNINSTALL);
  await page.reload(); await page.waitForTimeout(2500); await waitReady(page);
  const nt = await page.evaluate(ST);
  L.ok(nt.akce === '321' && nt.gp === '9' && /zumrut/.test(nt.cosm), 'yeni telefon: iCloud yedeğinden akçe, oyun sayısı ve kozmetik geldi', nt);

  // ── 8) geri yüklenmiş oyunda oynanabiliyor, hata yok ──
  await L.begin(page);
  for (let i = 0; i < 4; i++) { await L.step(page); await page.waitForTimeout(350); }
  const pl = await page.evaluate(() => ({ card: !!currentCard, over: isGameOver, cp: cardsPlayed, ov: [...document.querySelectorAll('body > div[id]')].filter(e => e.getClientRects().length && getComputedStyle(e).position === 'fixed').map(e => e.id).slice(0, 6), intro: document.getElementById('intro-screen').style.display }));
  L.ok(pl.card && !pl.over, 'geri yüklenmiş kurulumda oyun oynanıyor', pl);
  L.ok(!errs.length, 'sayfa/konsol hatası yok', errs);
  await browser.close();

  // ── 10) anahtar zinciri ilk okumalarda kilitli: yedeğe DOKUNULMAZ, açılınca doğru geri yüklenir ──
  {
    const { browser, page, errs } = await L.open({ engine, initScript: MOCK });
    await waitReady(page); await page.waitForTimeout(500);
    await page.evaluate(() => {
      const dev = localStorage.getItem('__mv:sadrazam_vault_dev');
      const snap = { v: 1, t: Date.now(), dev, data: { sadrazam_akce: '777', sadrazam_games_played: '6', sadrazam_tutorial_done: '1' } };
      localStorage.setItem('__apply_next', JSON.stringify({ set: { '__mv:sadrazam_vault_full': JSON.stringify(snap), '__mv_fail': '3' } }));
      localStorage.setItem('__uninstall_next', '1');
    });
    await page.reload(); await page.waitForTimeout(1200);
    const mid = await page.evaluate(() => ({ st: SadrazamVault.status(), calls: window.__vaultCalls.slice(), full: JSON.parse(localStorage.getItem('__mv:sadrazam_vault_full')).data.sadrazam_akce }));
    L.ok(mid.st === 'retry' && mid.calls.length === 0 && mid.full === '777', 'kilitli: yedeğe hiç yazılmadı, yedek sağlam', mid);
    for (let i = 0; i < 20; i++) { await page.waitForTimeout(500); const a = await page.evaluate(() => localStorage.getItem('sadrazam_akce')).catch(() => null); if (a === '777') break; }
    await page.waitForTimeout(1500);
    const fin = await page.evaluate(() => ({ akce: localStorage.getItem('sadrazam_akce'), gp: localStorage.getItem('sadrazam_games_played'), st: SadrazamVault.status() }));
    L.ok(fin.akce === '777' && fin.gp === '6', 'kilit açılınca yedek geri yüklendi', fin);
    L.ok(!errs.filter(e => !/anahtar zinciri okunamadı/.test(e)).length, 'kilitli senaryo: hata yok', errs);
    await browser.close();
  }
  // ── 9) web (eklenti yok): hiçbir şey yapmaz ──
  {
    const { browser, page, errs } = await L.open({ engine });
    const s = await page.evaluate(() => window.SadrazamVault && SadrazamVault.status());
    L.ok(s === 'web' && !errs.length, 'web: yedek devre dışı, hata yok', [s, errs]);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
