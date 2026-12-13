// notifications.js — yerel bildirimler (8 Ekim 2026)
// @capacitor/local-notifications — sunucu yok; bildirimler cihazda zamanlanır, uygulama kapalıyken de gelir.
// Web/tarayıcıda hiçbir şey yapmaz. game.js'ten SONRA yüklenir (getDailyGiftStatus vb. kullanır).
//
// Kurallar:
//  - Günde EN FAZLA 2 bildirim (8 Ekim 2026, kullanıcı seçimi):
//      10:00  hediye + Günün Sorusu (hangisi bekliyorsa; ikisi birden tek bildirimde)
//             13 Aralık 2026: en az bir saltanat bitirmiş oyuncuda bunun yerine Günün Fermanı (kind:"ferman")
//      19:30  (31 Ekim 2026, kullanıcı onayı) tam 2 gün sessizlikte BİR KEZ "özledik" mesajı
//             (MISSED, kind:"missed2"), ondan sonra 3 günde bir "çağrı" mesajı (CALLS,
//             kind:"call3") — eskiden her oynanmayan akşam aynı havuzdan mesaj gidiyordu,
//             artık aradaki günler (1, 3, 4, 6) sessiz. O gün oynandıysa hiç gitmez.
//      21:00  seri uyarısı (N-E1): seri 3+ gündeyse ve o gün hediye alınmadıysa 19:30'un YERİNE
//      Pazar 19:30 haftalık özet (N-E4): o hafta en az bir saltanat oynandıysa 19:30'un YERİNE
//  - Plan uygulama her açıldığında / öne geldiğinde baştan kurulur (bekleyenler silinir, 7 gün yeniden yazılır).
//    Böylece oyuncu o gün oynadıysa "geri dön" bildirimi gitmez, hediyesini aldıysa hediye hatırlatması gitmez.
//  - İzin: önce oyun içi yumuşak soru (_notifAsk), "Evet" denirse iOS izni. Reddedilirse bir daha sorulmaz;
//    Ayarlar → Bildirimler'den açılabilir (iOS izni kapalıysa uyarı).
//  - Bildirime dokununca uygulama açılır (iOS varsayılanı); hediye bildirimiyse ana menüde hediye penceresi açılır.
const Notif = (() => {
  const KEY = "sadrazam_notif";            // "on" | "off" | yok (henüz sorulmadı)
  const ASKED = "sadrazam_notif_asked";    // (eski) yumuşak soru gösterildi mi — "1" ise 1 gösterim sayılır
  // 2 Aralık 2026: "Şimdilik hayır" artık kalıcı değil. Soru EN ÇOK 3 kez gösterilir (ilk + 2 tekrar), iki
  // gösterim arası en az 20 saat (mühür anı "seal" hariç: en güçlü gerekçe). iOS izni reddedilmişse ya da
  // oyuncu Ayarlar'dan kapattıysa hiç sorulmaz. Veri: yeni oyuncuların yalnız %19'una soruluyordu.
  const SHOWN = "sadrazam_notif_shown";    // yumuşak sorunun gösterilme sayısı
  const LAST = "sadrazam_notif_last";      // son gösterim (ms)
  const USER_OFF = "sadrazam_notif_user_off"; // Ayarlar'dan kapatıldı
  const MAX_SHOWN = 3, GAP_MS = 20 * 3600e3;
  let _perm = null;                        // init'te: "granted" | "denied" | "prompt" | ...
  const ID_BASE = 7100;                    // 7100–7139: bizim bildirimlerimiz (iOS sınırı 64)
  const DAYS = 7;
  const GIFT_HOUR = [10, 0], CALL_HOUR = [19, 30];
  // 31 Ekim 2026 (kullanıcı onayı): eskiden her oynanmayan akşam aynı CALLS havuzundan tek tip
  // mesaj gidiyordu (pratikte her gün). Artık iki ayrı, daha seyrek parça:
  //  - MISSED: tam 2 gün sessizlikte BİR KEZ, daha yumuşak/hüzünlü "özledik" tonu.
  //  - CALLS: ondan sonra 3 günde bir, daha canlı/davet edici "çağrı" (akçe/sultan teması).
  // bkz. plan() içindeki d===2 / (d-2)%3===0 dallanması.
  const MISSED = [
    ["Divan'da yerin boş duruyor Sadrazam. İki gündür haber yok.", "Your seat in the Divan stands empty, Grand Vizier. No word in two days."],
    ["Mühür masada bekliyor. Dönmeni istiyoruz.", "The seal waits on the desk. We want you back."],
    ["Kâtipler fermanları sana getiremiyor artık. Nerelerdesin?", "The scribes can no longer bring you the decrees. Where have you been?"],
    ["Saray sessiz. Senin sesin eksik Paşam.", "The palace is quiet. Your voice is missing, Pasha."],
    ["İki gündür Divan'a uğramadın. Umarız her şey yolundadır.", "You haven't visited the Divan in two days. We hope all is well."],
  ];
  const CALLS = [
    ["Bedava akçen hazır, almadan harcanmayacak — gel al.", "Your free akce is ready and waiting — come claim it."],
    ["Hünkâr seni çağırıyor. Divan'a dön, Sadrazam.", "The Sultan summons you. Return to the Divan, Grand Vizier."],
    ["Hazineden bugün sana bir pay ayrıldı. Gelip almaz mısın?", "The treasury has set aside a share for you today. Won't you come claim it?"],
    ["Yeni bir ferman imza bekliyor. Sende mi kaldı mühür?", "A new decree awaits your signature. Do you still have the seal?"],
    ["Topkapı'da bir şeyler değişti. Bir bak, hoşuna gidecek.", "Something has changed at Topkapi. Take a look, you'll like it."],
  ];
  const STREAK_HOUR = [21, 0];
  const plugin = () => {
    try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins.LocalNotifications : null; } catch (e) { return null; }
  };
  const en = () => window.LANG === 'en';
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const enabled = () => get(KEY) === "on";

  async function permission() {
    const p = plugin(); if (!p) return "web";
    try { const r = await p.checkPermissions(); return r?.display || "prompt"; } catch (e) { return "denied"; }
  }
  async function request() {
    const p = plugin(); if (!p) return false;
    try { const r = await p.requestPermissions(); return r?.display === "granted"; } catch (e) { return false; }
  }

  // Önümüzdeki 7 günün planı (saf fonksiyon — test edilebilir).
  // st: { gift: getDailyGiftStatus(), trivia: bugün cevaplandı mı, week: {wk,games,best}, best: rekor yıl }
  function plan(now, st) {
    const out = [], E = en() ? 1 : 0, gift = st.gift;
    // Mühür açılınca (P3-C): en öncelikli — günde 2 sınırında önce bu sayılır
    if (st.seal && st.seal.at > now.getTime()) {
      const sn = st.seal.name || "";
      out.push({ at: new Date(st.seal.at), extra: { kind: "seal" }, title: ["Divan: Mühür açıldı", "Divan: The seal is open"][E],
        body: [`${sn ? sn + " · " : ""}Mühürlü saltanatın ${st.seal.year}. yılını bekliyor. Kaldığın yerden devam et.`,
               sn ? `${sn}'s reign awaits its year ${st.seal.year}. Continue where you left off.` : `Your reign awaits its year ${st.seal.year}. Continue where you left off.`][E] });
    }
    // Saatler verilen "now"a göre (9 Ekim 2026: eskiden gerçek saatten hesaplanıyordu; oyunda fark yoktu, testte tarih değişince sapıyordu)
    const at = (dayOffset, [h, m]) => { const d = new Date(now.getTime()); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d; };
    const nextDay = gift.claimed ? (gift.day % DAILY_GIFT_DAYS) + 1 : 1; // yarın gelirse serinin günü
    const T = { gift: ["Divan Hediyesi", "Divan Gift"], trivia: ["Günün Sorusu", "Question of the Day"], call: ["Divan: Sadrazam", "Divan: Grand Vizier"] };
    for (let d = 0; d < DAYS; d++) {
      // ── Sabah: hediye + soru ──
      let mAt = null, kind = null, amt = 0;
      if (d === 0) {
        const gP = !gift.claimed, tP = !st.trivia;
        if (gP || tP) {
          const t10 = at(0, GIFT_HOUR), t2 = new Date(now.getTime() + 2 * 3600 * 1000);
          mAt = t10 > now ? t10 : t2; if (mAt.getHours() >= 21 || mAt.getDate() !== now.getDate()) mAt = null;
          kind = gP && tP ? "both" : gP ? "gift" : "trivia"; amt = gift.reward;
        }
      } else { mAt = at(d, GIFT_HOUR); kind = "both"; amt = d === 1 ? _dailyGiftReward(nextDay) : 0; }
      // 13 Aralık 2026 (kullanıcı isteği): Günün Fermanı sabah bildirimi olarak gider (hediye/soru bildiriminin yerine;
      // günde 2 sınırı korunur, hediye bekliyorsa metinde söylenir). Dokununca saray ulağı (gunferman.js, GF-E).
      // Bugünkü ferman yerine getirildiyse bugün eski hediye/soru bildirimi aynen.
      const gf = st.gf;
      if (gf && (d > 0 || !gf.doneToday)) {
        if (d === 0 && !mAt) {
          const t10 = at(0, GIFT_HOUR), t2 = new Date(now.getTime() + 2 * 3600 * 1000);
          mAt = t10 > now ? t10 : t2; if (mAt.getHours() >= 21 || mAt.getDate() !== now.getDate()) mAt = null;
        }
        if (mAt) {
          const giftWait = d > 0 || !gift.claimed;
          out.push({ at: mAt, extra: { kind: "ferman" }, title: [`Günün Fermanı: ${gf.title(mAt, 0)}`, `Decree of the Day: ${gf.title(mAt, 1)}`][E],
            body: [`${gf.text(mAt, 0)}. Ödül: ${gf.reward(0)}.${giftWait ? " Hediyen de hazır." : ""}`, `${gf.text(mAt, 1)}. Reward: ${gf.reward(1)}.${giftWait ? " Your gift is ready too." : ""}`][E] });
          mAt = null;
        }
      }
      if (mAt) {
        const body = kind === "trivia" ? ["Günün sorusu hazır, Divan seni bekliyor!", "The question of the day is ready, the Divan awaits!"][E]
          : kind === "gift" ? (amt ? [`Hediyen hazır: bugün +${amt} akçe. Seriyi bozma!`, `Your gift is ready: +${amt} akce today. Keep the streak!`][E] : ["Hazineden bugünün akçesi seni bekliyor. Seriyi bozma!", "Today's akce from the treasury awaits you. Keep the streak!"][E])
          : (amt ? [`Hediyen (+${amt} akçe) ve günün sorusu hazır. Divan seni bekliyor!`, `Your gift (+${amt} akce) and the question of the day are ready. The Divan awaits!`][E] : ["Günün hediyesi ve sorusu hazır. Divan seni bekliyor!", "Today's gift and question of the day are ready. The Divan awaits!"][E]);
        out.push({ at: mAt, extra: { kind }, title: T[kind === "trivia" ? "trivia" : "gift"][E], body });
      }
      // ── Akşam: seri uyarısı / haftalık özet / geri çağırma ──
      if (d === 0) {
        if (!gift.claimed && gift.day >= 4) { const t = at(0, STREAK_HOUR); if (t > now) out.push({ at: t, extra: { kind: "streak" }, title: T.gift[E], body: [`Bugün gelmezsen ${gift.day - 1} günlük serin bozulur. Hediyen seni bekliyor.`, `Miss today and your ${gift.day - 1}-day streak breaks. Your gift is waiting.`][E] }); }
        continue; // bugün oynandı: geri çağırma yok
      }
      if (d === 1 && gift.claimed && gift.day >= 3) {
        out.push({ at: at(1, STREAK_HOUR), extra: { kind: "streak" }, title: T.gift[E], body: [`Bugün gelmezsen ${gift.day} günlük serin bozulur. Hediyen seni bekliyor.`, `Miss today and your ${gift.day}-day streak breaks. Your gift is waiting.`][E] });
        continue;
      }
      const ev = at(d, CALL_HOUR);
      const w = st.week || {};
      if (ev.getDay() === 0 && w.games > 0 && _weekKey(ev) === w.wk) {
        const rec = st.best > 0 ? [` Rekorun ${st.best} yıl; kırmaya ne dersin?`, ` Your record is ${st.best} years; care to beat it?`][E] : "";
        out.push({ at: ev, extra: { kind: "week" }, title: T.call[E], body: [`Bu hafta ${w.games} saltanat, en uzunu ${w.best} yıl.`, `This week: ${w.games} reign${w.games > 1 ? "s" : ""}, the longest ${w.best} year${w.best === 1 ? "" : "s"}.`][E] + rec });
        continue;
      }
      // d===2: tam 2 gün sessizlikte BİR KEZ "özledik" mesajı. Ondan sonra 3 günde bir
      // (d=5, d=8, …) daha canlı "çağrı" mesajı. Aradaki günler (1, 3, 4, 6) sessiz —
      // eskiden her akşam bir mesaj gidiyordu, kullanıcı bunu azalttı (31 Ekim 2026).
      if (d === 2) {
        const i = Math.floor(ev.getTime() / 864e5) % MISSED.length;
        out.push({ at: ev, extra: { kind: "missed2" }, title: T.call[E], body: MISSED[i][E] });
      } else if (d > 2 && (d - 2) % 3 === 0) {
        const i = Math.floor(ev.getTime() / 864e5) % CALLS.length;
        out.push({ at: ev, extra: { kind: "call3" }, title: T.call[E], body: CALLS[i][E] });
      }
    }
    // Günde en fazla 2 (güvence) ve yalnız gelecekteki anlar
    const perDay = {};
    return out.filter(n => n.at > now).filter(n => { const k = n.at.toDateString(); perDay[k] = (perDay[k] || 0) + 1; return perDay[k] <= 2; })
      .map((n, i) => ({ id: ID_BASE + i, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true }, extra: n.extra }));
  }
  function state() {
    let best = 0; try { best = parseInt(localStorage.getItem("sadrazam_best_year") || "0", 10) || 0; } catch (e) {}
    let trivia = true; try { trivia = _triviaAnsweredToday(); } catch (e) {}
    let week = null; try { week = _weekGet(); } catch (e) {}
    let seal = null; try { seal = typeof _sealNotifInfo === "function" ? _sealNotifInfo() : null; } catch (e) {}
    let gf = null; try { gf = window.GunFerman ? GunFerman.notifInfo() : null; } catch (e) {}
    return { gift: getDailyGiftStatus(), trivia, week, best, seal, gf };
  }

  async function cancelOurs() {
    const p = plugin(); if (!p) return;
    try {
      const pend = await p.getPending();
      const ids = (pend?.notifications || []).filter(n => n.id >= ID_BASE && n.id < ID_BASE + 40).map(n => ({ id: n.id }));
      if (ids.length) await p.cancel({ notifications: ids });
    } catch (e) {}
  }
  let _busy = null;
  async function reschedule() {
    const p = plugin(); if (!p) return 0;
    if (_busy) return _busy; // üst üste çağrılar tek iş
    _busy = (async () => {
      try {
        await cancelOurs();
        if (!enabled() || (await permission()) !== "granted") return 0;
        const list = plan(new Date(), state());
        if (list.length) await p.schedule({ notifications: list });
        return list.length;
      } catch (e) { console.warn("[notif]", e); return 0; }
      finally { setTimeout(() => { _busy = null; }, 0); }
    })();
    return _busy;
  }

  function shownCount() {
    const n = parseInt(get(SHOWN) || "", 10);
    return Number.isFinite(n) ? n : (get(ASKED) === "1" ? 1 : 0);
  }
  // Şu an yumuşak soru sorulabilir mi (reason: "y1" | "seal" | "menu" | "gift")
  function canAsk(reason) {
    if (!plugin()) return false;
    const k = get(KEY);
    if (k === "on" || get(USER_OFF) === "1") return false;
    if (_perm === "denied") return false;            // iOS penceresi bir daha çıkmaz; Ayarlar'dan açılır
    if (k === "off" && _perm !== "prompt" && _perm !== "prompt-with-rationale") return false; // izin durumu bilinmiyor/verilmiş ama kapalı
    if (shownCount() >= MAX_SHOWN) return false;
    const last = parseInt(get(LAST) || "0", 10) || 0;
    if (reason !== "seal" && last && Date.now() - last < GAP_MS) return false;
    return true;
  }
  // Yumuşak soru: oyun içinde, iOS sorusundan önce. host verilirse o öğenin içine satır içi kutu olarak
  // (Yıl Sonu töreni B-B, mühür penceresi B-C), verilmezse ayrı pencere olarak açılır.
  function ask(reason, host, opt) {
    if (!canAsk(reason)) return false;
    if (!host) {
      if (document.querySelector("#notif-ask, #starter-offer, #rating-overlay, #katib-overlay, #resume-ask, #full-owned, #seal-ov, #seal-swap")) return false;
      if (reason === "menu" && document.getElementById("daily-gift-overlay")) return false;
    }
    const n = shownCount() + 1;
    set(SHOWN, String(n)); set(LAST, String(Date.now())); set(ASKED, "1");
    try { window._an && _an("notif_ask", { reason: reason || "", n }); } catch (e) {}
    const E = en(), gift = opt && opt.gift > 0 ? opt.gift : 0;
    let title, text, yes;
    if (reason === "y1") {
      title = gift ? (E ? `TOMORROW IN THE DIVAN · ${gift} AKCE AWAIT YOU` : `YARIN DİVAN'DA · ${gift} AKÇE SENİ BEKLİYOR`) : (E ? "THE DIVAN MEETS AGAIN TOMORROW" : "DİVAN YARIN YİNE TOPLANIYOR");
      text = E ? "Shall we tell you when your gift is ready and when the Sultan calls?" : "Hediyen hazır olunca ve Sultan seni çağırınca haber verelim mi?";
      yes = E ? "YES, NOTIFY ME" : "EVET, HABER VER";
    } else if (reason === "seal") {
      title = E ? "WHEN THE SEAL OPENS" : "MÜHÜR AÇILINCA";
      text = E ? "Shall we tell you when the seal opens?" : "Mühür açılınca haber verelim mi?";
      yes = E ? "YES, NOTIFY ME" : "EVET, HABER VER";
    } else {
      title = E ? "SHALL THE DIVAN CALL YOU?" : "DİVAN SENİ ÇAĞIRSIN MI?";
      text = E ? "We will remind you when your daily gift is ready and when the Divan needs you. At most twice a day." : "Günlük hediyen hazır olduğunda ve Divan sana ihtiyaç duyduğunda haber verelim. Günde en fazla iki kez.";
      yes = E ? "YES, NOTIFY ME" : "EVET, HABER VER";
    }
    const no = E ? "Not now" : "Şimdilik hayır";
    let box, close;
    if (host) {
      box = document.createElement("div");
      box.className = "na-inline";
      box.innerHTML = `<div class="na-t">${title}</div><p>${text}</p><div class="na-row"><button type="button" class="na-yes">${yes}</button><button type="button" class="na-no">${no}</button></div>`;
      host.appendChild(box);
      close = (msg) => { if (!box.isConnected) return; if (msg) { box.classList.add("done"); box.innerHTML = `<p class="na-msg">${msg}</p>`; } else box.remove(); };
    } else {
      box = document.createElement("div");
      box.id = "notif-ask"; box.className = "info-panel-overlay";
      box.innerHTML = `<div class="ip-box na-box">
        <div class="ip-title">${title}</div><div class="ip-div"></div>
        <p>${text}</p>
        <button type="button" class="na-yes">${yes}</button>
        <button type="button" class="na-no">${no}</button></div>`;
      document.body.appendChild(box);
      requestAnimationFrame(() => box.classList.add("on"));
      close = () => { box.classList.remove("on"); setTimeout(() => box.remove(), 250); };
    }
    box.querySelector(".na-yes").onclick = async (e) => {
      e.stopPropagation();
      const ok = await request();
      set(KEY, ok ? "on" : "off");
      _perm = ok ? "granted" : "denied";
      close(host ? (ok ? (E ? "We will let you know." : "Haber vereceğiz.") : (E ? "Notifications are off in Settings." : "Bildirimler cihaz Ayarları'nda kapalı.")) : null);
      try { window._an && _an("notif_permission", { ok: ok ? 1 : 0, reason: reason || "", n }); } catch (e2) {}
      if (ok) reschedule();
      try { if (typeof _settUpdateUI === "function") _settUpdateUI(); } catch (e2) {}
    };
    box.querySelector(".na-no").onclick = (e) => {
      e.stopPropagation();
      close(null);
      try { window._an && _an("notif_permission", { ok: 0, soft: 1, reason: reason || "", n }); } catch (e2) {}
    };
    return true;
  }

  // Ayarlar anahtarı
  async function setEnabled(on) {
    set(USER_OFF, on ? "" : "1");
    if (!plugin()) { set(KEY, on ? "on" : "off"); return on; }
    if (on) {
      // Doğrudan requestPermissions çağır: zaten izin verilmişse anında "granted" döner (soru
      // çıkmaz), zaten reddedilmişse anında "denied" döner (soru çıkmaz, aşağıda Ayarlar'a
      // yönlendirilir), henüz sorulmadıysa sistem izni sorusu çıkar. checkPermissions() üzerinden
      // önce "prompt" mu diye bakıp SADECE o zaman request() çağırmak riskliydi: checkPermissions
      // kendi içinde hata fırlatırsa (bazı cihaz/ortamlarda olabiliyor) kod izni hiç SORMADAN
      // "denied" kabul edip Ayarlar'a yönlendiriyordu — kullanıcı bildirimi Ayarlar'dan hiç
      // açamıyor gibi görünüyordu. requestPermissions zaten her durumda güvenli/idempotent.
      const perm = (await request()) ? "granted" : "denied";
      _perm = perm;
      if (perm !== "granted") {
        set(KEY, "off");
        try { showItemToast(en() ? "Notifications are turned off in Settings › Divan: Sadrazam." : "Bildirimler cihazın Ayarlar'ında, Divan: Sadrazam bölümünde kapalı."); } catch (e) {}
        return false;
      }
    }
    set(KEY, on ? "on" : "off");
    await reschedule();
    return on;
  }

  // Bildirime dokunuldu: uygulama zaten açıldı (iOS). Hediye/soru bildirimiyse ana menüde ilgili pencere açılır.
  // Oyun ekranındaysa (kayıtlı oyuna dönmüş vb.) pencere açılmaz; HEDİYE düğmesindeki nokta bekler.
  function onTap(action) {
    const kind = action?.notification?.extra?.kind;
    try { window._an && _an("notif_open", { kind: kind || "" }); } catch (e) {}
    if (kind === "seal") { setTimeout(() => { try { _sealMenuRefresh(); } catch (e) {} }, 600); return; }
    if (kind === "ferman") { try { if (window.GunFerman) GunFerman.fromNotif(); } catch (e) {} return; } // GF-E: saray ulağı
    if (!["gift", "streak", "trivia", "both"].includes(kind)) return;
    const tryOpen = (n) => {
      try {
        const intro = document.getElementById("intro-screen");
        const onMenu = intro && intro.style.display !== "none" && !document.getElementById("brand-splash"); // açılış logosu kalkınca
        if (onMenu) {
          const gP = !getDailyGiftStatus().claimed, tP = !_triviaAnsweredToday();
          if (kind === "trivia") { if (tP) showTrivia(); return; }
          if (gP || tP) { if (!document.getElementById("daily-gift-overlay")) showDailyGift(); if (kind === "both" && tP && !gP) setTimeout(() => showTrivia(), 350); }
          return;
        }
      } catch (e) {}
      if (n > 0) setTimeout(() => tryOpen(n - 1), 700);
    };
    setTimeout(() => tryOpen(8), 600);
  }

  function init() {
    const p = plugin(); if (!p) return;
    try { p.addListener("localNotificationActionPerformed", onTap); } catch (e) {}
    permission().then(r => { _perm = r; }).catch(() => {});
    reschedule();
    // Öne gelince ve arka plana geçerken planı tazele (o gün oynandı / hediye alındı bilgisi işlensin)
    document.addEventListener("visibilitychange", () => { reschedule(); });
  }

  return { init, ask, canAsk, reschedule, setEnabled, enabled, permission, plan, state, CALLS, MISSED, _tap: onTap }; // _tap: test için
})();
window.Notif = Notif;
Notif.init();
