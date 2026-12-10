// vault.js — kalıcı yedek (6 Aralık 2026). index.html'de TÜM oyun betiklerinden ÖNCE yüklenir.
//
// Sorun: ilerleme, kozmetikler ve parayla alınmış akçe yalnız WebView localStorage'ındaydı. Uygulama silinince
// (ya da iOS web verisini temizleyince) hepsi gidiyordu; tüketilebilir akçe App Store'dan geri yüklenemez.
// Çözüm: "sadrazam_" ile başlayan bütün kayıtlar iOS Anahtar Zinciri'ne yedeklenir (ios/App/App/VaultPlugin.swift):
//   - K_FULL (yalnız bu cihaz, tam kayıt)  → uygulama silinip yeniden yüklenince geri gelir
//   - K_SYNC (iCloud Anahtar Zinciri, süren saltanat kaydı hariç) → yeni telefona taşınır
//
// Geri yükleme KURALI (veri kaybını önlemek için tutucu):
//   1) Yerel kurulum BOŞSA (ilk açılış ya da web verisi silinmiş): en yeni yedekten geri yükle.
//   2) Yerelde veri VARSA başka bir yedeğin üstüne asla yazılmaz (iki cihaz birbirinin ilerlemesini silemez).
//      Tek istisna: bu cihazın kendi tam yedeği yerelden yeniyse (yerel veri kısmen silinmiş).
// Satın alma defteri (sadrazam_akce_ledger = { işlemNo: miktar }): geri yüklemede birleştirilir — yedekte olmayan
// bir satın alma varsa miktarı bakiyeye eklenir; işlem numarası tekilleştirildiği için hiçbir alım iki kez sayılmaz.
//
// Web'de (eklenti yok) hiçbir şey yapmaz; localStorage zaten kalıcı.
(function () {
  const PREFIX = "sadrazam_";
  const META_T = "sadrazam_vault_t";              // yerel verinin son değişme anı (ms) — yedeğe girmez
  const LEDGER = "sadrazam_akce_ledger";
  const PROCESSED = "sadrazam_akce_tx_processed";
  const AKCE = "sadrazam_akce";
  const AF = "sadrazam_af", AF_LEDGER = "sadrazam_af_ledger"; // Af Fermanı (9 Aralık 2026): akçeyle aynı defter mantığı
  const BOOKS = [[LEDGER, AKCE], [AF_LEDGER, AF]];             // [defter, bakiye]
  const K_FULL = "sadrazam_vault_full", K_SYNC = "sadrazam_vault_sync", K_DEV = "sadrazam_vault_dev";
  // Yedeğe GİRMEYENLER: cihaza/kuruluma özgü durum. Bildirim izni iOS'ta yeniden yüklemede sıfırlanır — kayıtta "açık"
  // kalırsa oyuncuya bir daha sorulmaz. Yarım kalmış (_pending) ödül/ödeme akışları geri yüklenirse iki kez işlenebilir.
  const SYNC_DUE = "sadrazam_vault_sync_due";      // geri yüklemeden sonra App Store satın almaları eşitlenecek (game.js)
  const EXCLUDE = new Set([META_T, SYNC_DUE, "sadrazam_notif", "sadrazam_notif_asked", "sadrazam_notif_shown", "sadrazam_notif_last",
    "sadrazam_notif_user_off", "sadrazam_web_access", "sadrazam_an_test", "sadrazam_an_last"]);
  const isExcluded = (k) => typeof k !== "string" || k.indexOf(PREFIX) !== 0 || EXCLUDE.has(k) || /_pending$/.test(k);
  const SYNC_OMIT = ["sadrazam_save"];             // iCloud kopyası küçük kalsın: süren saltanat yalnız cihaz yedeğinde
  const SYNC_MAX = 96 * 1024;
  const URGENT = /^sadrazam_(akce|akce_ledger|akce_tx_processed|af|af_ledger|full_unlocked|noads|cosmetics|starter_bought|sealed)$/;
  // "Bu kurulumda oyun verisi var mı" — ayarlar (ses, dil) tek başına sayılmaz
  const DATA_KEYS = ["sadrazam_games_played", "sadrazam_akce", "sadrazam_tutorial_done", "sadrazam_full_unlocked", "sadrazam_save",
    "sadrazam_defter", "sadrazam_achievements", "sadrazam_cosmetics", "sadrazam_nux_v1", "sadrazam_daily_gift", "sadrazam_sealed", LEDGER, AF, AF_LEDGER];

  let ls = null;
  try { ls = window.localStorage; } catch (e) { return; }
  if (!ls) return;
  const _set = Storage.prototype.setItem, _rem = Storage.prototype.removeItem, _get = Storage.prototype.getItem;
  const get = (k) => { try { return _get.call(ls, k); } catch (e) { return null; } };
  const put = (k, v) => { try { _set.call(ls, k, v); return true; } catch (e) { return false; } };
  const del = (k) => { try { _rem.call(ls, k); } catch (e) {} };
  const keys = () => { const out = []; try { for (let i = 0; i < ls.length; i++) out.push(ls.key(i)); } catch (e) {} return out; };
  const parse = (s) => { try { const o = JSON.parse(s); return o && typeof o === "object" ? o : null; } catch (e) { return null; } };
  const valid = (s) => !!(s && s.v === 1 && typeof s.t === "number" && s.t > 0 && s.data && typeof s.data === "object");

  // Oyun betikleri çalışmadan ÖNCEKİ durum (ilk açılışta oyun kendi varsayılanlarını yazar — "boş mu" kararı ondan önce)
  const initialT = parseFloat(get(META_T)) || 0;
  const hadData = DATA_KEYS.some((k) => get(k) !== null);

  const plugin = () => {
    try {
      if (window.__vaultMock) return window.__vaultMock; // yalnız testler
      return window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() ? window.Capacitor.Plugins.Vault || null : null;
    } catch (e) { return null; }
  };

  let ready = false, restoring = false, dirty = false, timer = null, dev = null, lastFull = "", lastSync = "", status = "init";

  // localStorage değişikliklerini izle (oyun kodu hiç değişmeden): her "sadrazam_" yazımı yedeği kirli işaretler
  try {
    Storage.prototype.setItem = function (k, v) { _set.call(this, k, v); if (this === ls || this === window.localStorage) changed(k); };
    Storage.prototype.removeItem = function (k) { _rem.call(this, k); if (this === ls || this === window.localStorage) changed(k); };
  } catch (e) {}

  function changed(k) {
    if (restoring || isExcluded(k)) return;
    dirty = true;
    if (!ready) return; // karar verilmeden yedeğe yazma; zaman damgası da karardan sonra
    put(META_T, String(Date.now()));
    schedule(URGENT.test(k) ? 250 : 2000);
  }
  function schedule(ms) {
    if (timer && ms >= 2000) return;
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; flush(); }, ms);
  }

  function snapshot() {
    const data = {};
    for (const k of keys()) if (!isExcluded(k)) { const v = get(k); if (v !== null) data[k] = v; }
    const t = parseFloat(get(META_T)) || Date.now();
    const full = { v: 1, t, dev, data };
    const sdata = Object.assign({}, data), omit = [];
    for (const k of SYNC_OMIT) if (k in sdata) { delete sdata[k]; omit.push(k); }
    // iCloud kopyası çok büyürse en büyük (satın almayla ilgisi olmayan) kayıtlar cihaz yedeğinde kalır
    let size = JSON.stringify(sdata).length;
    if (size > SYNC_MAX) {
      const big = Object.keys(sdata).filter((k) => !URGENT.test(k)).sort((a, b) => sdata[b].length - sdata[a].length);
      for (const k of big) { if (size <= SYNC_MAX) break; size -= sdata[k].length + k.length + 6; delete sdata[k]; omit.push(k); }
    }
    return { full, sync: { v: 1, t, dev, data: sdata, omit } };
  }

  async function flush() {
    const p = plugin();
    if (!p || !ready || !dirty) return;
    dirty = false;
    let s;
    try { s = snapshot(); } catch (e) { dirty = true; return; }
    const f = JSON.stringify(s.full), y = JSON.stringify(s.sync);
    try {
      if (f !== lastFull) { await p.set({ key: K_FULL, value: f, sync: false }); lastFull = f; }
      if (y !== lastSync) { await p.set({ key: K_SYNC, value: y, sync: true }); lastSync = y; }
      status = "saved";
    } catch (e) { dirty = true; status = "error"; schedule(5000); }
  }

  function restore(snap) {
    restoring = true;
    try {
      const localBooks = BOOKS.map(([lk]) => parse(get(lk)) || {});
      const omit = new Set(Array.isArray(snap.omit) ? snap.omit : []);
      for (const k of keys()) if (!isExcluded(k) && !omit.has(k)) del(k);
      for (const k of Object.keys(snap.data)) if (!isExcluded(k) && typeof snap.data[k] === "string") put(k, snap.data[k]);
      // Satın alma defterleri birleştir (akçe + Af): yedekte olmayan alımlar bakiyeye eklenir (her işlem bir kez)
      let processed = []; try { processed = JSON.parse(get(PROCESSED) || "[]"); } catch (e) {}
      if (!Array.isArray(processed)) processed = [];
      const seen = new Set(processed);
      let anyAdd = false;
      BOOKS.forEach(([lk, bk], i) => {
        const ledger = parse(get(lk)) || {};
        let add = 0;
        for (const tx of Object.keys(localBooks[i])) {
          const amt = parseInt(localBooks[i][tx], 10);
          if (!(tx in ledger) && !seen.has(tx) && amt > 0) { ledger[tx] = amt; processed.push(tx); seen.add(tx); add += amt; }
        }
        if (add > 0) { put(bk, String((parseInt(get(bk) || "0", 10) || 0) + add)); put(lk, JSON.stringify(ledger)); anyAdd = true; }
      });
      if (anyAdd) put(PROCESSED, JSON.stringify(processed.slice(-200)));
      put(META_T, String(snap.t));
      // Tam Sürüm / Reklamsız gibi kalıcı satın almalar App Store'dan sessizce eşitlensin (RevenueCat yeni kurulumu tanımaz)
      put(SYNC_DUE, "1");
    } finally { restoring = false; }
  }

  // Okuma: zaman aşımlı. Başarısız/zaman aşımı = "bilinmiyor" (yedek YOK sayılmaz) — öyle sayılsaydı yeni yedek yazılıp
  // gerçek yedek ezilebilirdi (ör. telefon yeniden başlayıp kilit açılmadan arka planda açılış: anahtar zinciri kilitli).
  function readKey(p, key, sync) {
    return new Promise((res) => {
      const to = setTimeout(() => res({ ok: false }), 5000);
      Promise.resolve().then(() => p.get({ key, sync })).then((r) => { clearTimeout(to); res({ ok: true, value: r && typeof r.value === "string" ? r.value : null }); },
        () => { clearTimeout(to); res({ ok: false }); });
    });
  }
  let tries = 0;
  async function init() {
    const p = plugin();
    if (!p) { status = "web"; ready = true; return; }
    tries++;
    const [rf, rs, rd] = await Promise.all([readKey(p, K_FULL, false), readKey(p, K_SYNC, true), readKey(p, K_DEV, false)]);
    if (!rf.ok || !rs.ok || !rd.ok) {
      status = "retry";
      try { console.warn("[vault] anahtar zinciri okunamadı, yedeğe dokunulmadı (deneme " + tries + ")"); } catch (e) {}
      if (tries < 6) setTimeout(init, 2000 * tries);
      return;
    }
    const full = parse(rf.value), sync = parse(rs.value);
    dev = rd.value || null;
    if (!dev) { dev = "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); try { await p.set({ key: K_DEV, value: dev, sync: false }); } catch (e) {} }
    const cands = [full, sync].filter(valid).sort((a, b) => b.t - a.t);
    let pick = null;
    if (!hadData) pick = cands[0] || null;                                                  // boş kurulum → en yeni yedek
    else if (initialT > 0 && valid(full) && full.dev === dev && full.t > initialT) pick = full; // bu cihazın daha yeni tam yedeği
    let again = false; try { again = sessionStorage.getItem("__sadrazam_vault_restored") === "1"; } catch (e) {}
    if (pick && !again) {
      restore(pick);
      try { sessionStorage.setItem("__sadrazam_vault_restored", "1"); } catch (e) {}
      status = "restored";
      try { console.log("[vault] geri yüklendi: " + Object.keys(pick.data).length + " kayıt, " + (pick === full ? "cihaz" : "icloud") + " yedeği"); } catch (e) {}
      location.reload();
      return;
    }
    ready = true;
    status = "ready";
    if (initialT === 0 || dirty) { put(META_T, String(Date.now())); dirty = true; }
    await flush();
    try { console.log("[vault] hazır, yedek " + (status === "saved" ? "yazıldı" : status)); } catch (e) {}
  }

  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  window.addEventListener("pagehide", () => { flush(); });
  window.SadrazamVault = { flush, status: () => status, _snapshot: snapshot };
  init();
})();
