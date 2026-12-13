// gunferman.js — Günün Fermanı (13 Aralık 2026 · kullanıcı seçimi GF-F, bildirimden gelince GF-E)
//
// Her gün herkese aynı emir (tarihten türetilir, sunucu yok). Oyuncu, Sadrazam modunda oynadığı bir yılı bu
// şartla kapatırsa 2 akçe + 1 Defter mührü alır; günde bir kez.
//  - İzleme: o gün verilen ilk kararla başlar ve o yılın kapanışında değerlendirilir (_advanceYearInner'in kapanış
//    bloğu, pasif hazine kesintisinden ÖNCE). İzlenen kısım en az MIN_DEC karar değilse değerlendirilmez, sıradaki
//    yıl izlenir. Tutmazsa aynı gün yeni yılda yeniden denenir. İzleme kayıtla saklanır (save.gf).
//  - Menü (GF-F): ana menünün altından bakan ferman kartı; dokununca / yukarı çekince alttan açılan sayfa.
//  - Bildirim (GF-E): sabah bildirimi Günün Fermanı'nı duyurur (notifications.js); dokununca saray ulağı tam ekran.
//  - Paşalık, Meydan Okuma, Talim ve hiç oynamamış oyuncu (ilk saltanat öncesi) dışında.
// game.js'e kancalar (hepsi try/catch): decide → track(), _advanceYearInner kapanış → yearClose(_ysCur),
// saveGameState → save(), loadGameState → load(), startGame → reset().
const GunFerman = (() => {
  const KEY = "sadrazam_gf";   // { done: "YYYY-MM-DD" (son yerine getirilen gün), n: toplam }
  const AKCE = 2, MIN_DEC = 8;
  const SN = { saray: ["Saray", "Palace"], "yeniçeri": ["Ordu", "Army"], ulema: ["Ulema", "Clergy"], hazine: ["Hazine", "Treasury"] };
  // Sıra bilerek karışık: art arda iki gün aynı türden emir gelmez.
  const GOALS = [
    { id: "hazine60", t: "hi", k: "hazine", v: 60, tt: ["Hazine Fermanı", "Treasury Decree"], q: ["Paşam, bu yıl kese ağzı açık kalmasın; hazine dolu kapansın.", "Pasha, let the purse stay full; close this year with the treasury strong."] },
    { id: "floor30", t: "floor", v: 30, tt: ["Denge Fermanı", "Decree of Balance"], q: ["Paşam, bu yıl hiçbir kapı kapanmasın; kimse dibe vurmasın.", "Pasha, let no door close this year; let no one hit bottom."] },
    { id: "saray60", t: "hi", k: "saray", v: 60, tt: ["Saray Fermanı", "Palace Decree"], q: ["Paşam, saray bu yıl sana güvensin.", "Pasha, let the palace trust you this year."] },
    { id: "nosplit", t: "nosplit", tt: ["Birlik Fermanı", "Decree of Unity"], q: ["Paşam, bu yıl Divan tek ses olsun; kimse kayrılmasın.", "Pasha, let the Divan speak with one voice this year; favour no one."] },
    { id: "ordu60", t: "hi", k: "yeniçeri", v: 60, tt: ["Ordu Fermanı", "Army Decree"], q: ["Paşam, Ocak'ın kazanı bu yıl dolu kalsın.", "Pasha, let the Janissaries' cauldron stay full this year."] },
    { id: "cap75", t: "cap", v: 75, tt: ["Ölçü Fermanı", "Decree of Measure"], q: ["Paşam, bu yıl kimse fazla güçlenmesin.", "Pasha, let no one grow too strong this year."] },
    { id: "ulema60", t: "hi", k: "ulema", v: 60, tt: ["Ulema Fermanı", "Clergy Decree"], q: ["Paşam, ulemanın duası bu yıl seninle olsun.", "Pasha, let the clergy's prayers be with you this year."] },
    { id: "band", t: "band", lo: 40, hi: 65, tt: ["Terazi Fermanı", "Decree of the Scales"], q: ["Paşam, terazinin dört kefesi bu yıl eşit dursun.", "Pasha, let all four pans of the scales sit level this year."] },
  ];
  const MONTHS = [["Ocak", "January"], ["Şubat", "February"], ["Mart", "March"], ["Nisan", "April"], ["Mayıs", "May"], ["Haziran", "June"], ["Temmuz", "July"], ["Ağustos", "August"], ["Eylül", "September"], ["Ekim", "October"], ["Kasım", "November"], ["Aralık", "December"]];

  const en = () => window.LANG === "en";
  const E = () => (en() ? 1 : 0);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const up = (s) => s.toLocaleUpperCase(en() ? "en" : "tr");
  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dayNum = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); // yaz saatinden bağımsız
  const goalOf = (d) => GOALS[((dayNum(d) % GOALS.length) + GOALS.length) % GOALS.length];
  const goalById = (id) => GOALS.find(g => g.id === id) || null;
  function goalText(g, e) {
    if (g.t === "hi") return [`Bir yılı ${SN[g.k][0]} ${g.v}'ın üstünde kapat`, `Close a year with ${SN[g.k][1]} above ${g.v}`][e];
    if (g.t === "floor") return [`Hiçbir gücü ${g.v}'un altına düşürmeden bir yıl kapat`, `Close a year without letting any power fall below ${g.v}`][e];
    if (g.t === "cap") return [`Hiçbir gücü ${g.v}'in üstüne çıkarmadan bir yıl kapat`, `Close a year without letting any power rise above ${g.v}`][e];
    if (g.t === "nosplit") return ["Divan'ı hiç bölmeden bir yıl kapat", "Close a year without dividing the Divan"][e];
    return [`Bir yılı dört gücü ${g.lo} ile ${g.hi} arasında kapat`, `Close a year with all four powers between ${g.lo} and ${g.hi}`][e];
  }
  const rewardText = (e) => [`${AKCE} akçe + 1 mühür`, `${AKCE} akce + 1 seal`][e];

  const get = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
  const put = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const doneFor = (k) => get().done === k;
  const doneToday = () => doneFor(dayKey(new Date()));
  function gamesPlayed() { try { return parseInt(localStorage.getItem("sadrazam_games_played") || "0", 10) || 0; } catch (e) { return 0; } }
  // Ferman oyuncuya görünür mü: en az bir saltanat bitirmiş, Talim/ilk oyun akışında değil
  function eligible() {
    try {
      if (window.Talim && (window.Talim.active || (typeof window.Talim.isDone === "function" && !window.Talim.isDone() && gamesPlayed() === 0))) return false;
      if (typeof _nuxEligible === "function" && _nuxEligible()) return false;
    } catch (e) {}
    return gamesPlayed() >= 1;
  }
  function leftText(now) {
    const n = now || new Date(), mid = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 0, 0);
    const m = Math.max(0, Math.round((mid - n) / 60000)), h = Math.floor(m / 60), mm = m % 60;
    return en() ? (h ? `${h} h ${mm} min` : `${mm} min`) : (h ? `${h} sa ${mm} dk` : `${mm} dk`);
  }
  const leftShort = () => { const n = new Date(), h = Math.floor((new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 3600e3); return h >= 1 ? (en() ? `${h} H` : `${h} SA`) : (en() ? "< 1 H" : "< 1 SA"); };
  const dateLabel = (d) => en() ? `${MONTHS[d.getMonth()][1].toUpperCase()} ${d.getDate()}` : `${d.getDate()} ${MONTHS[d.getMonth()][0].toLocaleUpperCase("tr")}`;
  const sealSVG = (cls) => { try { return _imperialSealSVG(cls); } catch (e) { return ""; } };
  const an = (t, p) => { try { if (typeof _an === "function") _an(t, p || {}); } catch (e) {} };

  // ── Saltanat içi izleme (kayıtla saklanır) ──────────────────────────────
  let W = null; // { d: gün, g: emir id, y: yıl, n: karar, mn: {}, mx: {}, sp: başlangıçtaki bölünme sayısı }
  const trackable = () => { try { return eligible() && !isPasaMode && !isChallengeMode && !isGameOver; } catch (e) { return false; } };
  function track() {
    if (!trackable()) return;
    if (W && W.y !== year) W = null; // yıl kapanışı görülmeden yıl değişti (eski kayıt vb.)
    if (!W) {
      const now = new Date(), k = dayKey(now);
      if (doneFor(k)) return;
      const g = goalOf(now);
      W = { d: k, g: g.id, y: year, n: 0, mn: {}, mx: {}, sp: _reignSplit || 0 };
      Object.keys(SN).forEach(s => { W.mn[s] = stats[s]; W.mx[s] = stats[s]; });
      try { _notify(`<b>${en() ? "DECREE OF THE DAY" : "GÜNÜN FERMANI"}</b> · ${esc(goalText(g, E()))}`, 3400, "info"); } catch (e) {}
      an("gf_watch", { g: g.id, y: year });
    }
    W.n++;
    Object.keys(SN).forEach(s => { const v = stats[s]; if (typeof v === "number") { W.mn[s] = Math.min(W.mn[s], v); W.mx[s] = Math.max(W.mx[s], v); } });
  }
  function judge(g, w) {
    const ks = Object.keys(SN);
    if (g.t === "hi") return stats[g.k] > g.v;
    if (g.t === "floor") return ks.every(s => w.mn[s] >= g.v);
    if (g.t === "cap") return ks.every(s => w.mx[s] <= g.v);
    if (g.t === "nosplit") return (_reignSplit || 0) === w.sp;
    return ks.every(s => stats[s] >= g.lo && stats[s] <= g.hi);
  }
  // Yıl kapanışı (biten yıl hâlâ "year"; pasif kesintiden önce)
  function yearClose(item) {
    if (!W || W.y !== year) return;
    const w = W, g = goalById(w.g); W = null;
    if (!g || isGameOver || w.n < MIN_DEC) return;
    if (doneFor(w.d)) return;
    const e = E(), ok = judge(g, w);
    an("gf_result", { g: g.id, ok: ok ? 1 : 0, y: year, n: w.n });
    if (!ok) {
      if (item && Array.isArray(item.stations)) item.stations.push([`Günün Fermanı bu yıl tutmadı: ${goalText(g, 0).toLocaleLowerCase("tr")}. Yeni yılda yeniden dene.`, `The decree of the day was not met this year: ${goalText(g, 1).toLowerCase()}. Try again next year.`][e]);
      return;
    }
    const o = get(); o.done = w.d; o.n = (o.n || 0) + 1; put(o);
    try { addAkce(AKCE); } catch (err) {}
    try { const d = _defterGet(); d.seals++; _defterSet(d); _defterClaimIhsan(); } catch (err) {}
    try { updateAkceUI(); } catch (err) {}
    if (item && Array.isArray(item.stations)) item.stations.unshift([`GÜNÜN FERMANI YERİNE GETİRİLDİ · ${g.tt[0].toLocaleUpperCase("tr")} · +${AKCE} akçe, +1 mühür`, `DECREE OF THE DAY FULFILLED · ${g.tt[1].toUpperCase()} · +${AKCE} akce, +1 seal`][e]);
    try { if (window.Notif) Notif.reschedule(); } catch (err) {}
  }
  const save = () => (W ? { ...W, mn: { ...W.mn }, mx: { ...W.mx } } : null);
  function load(o) {
    W = null;
    if (!o || typeof o !== "object" || !goalById(o.g) || typeof o.y !== "number" || !o.mn || !o.mx) return;
    W = { d: String(o.d || ""), g: o.g, y: o.y, n: +o.n || 0, mn: { ...o.mn }, mx: { ...o.mx }, sp: +o.sp || 0 };
  }
  const reset = () => { W = null; };

  // ── Ana menü: alttan bakan ferman kartı (GF-F) ─────────────────────────
  function menuVisible() {
    const intro = document.getElementById("intro-screen");
    return !!intro && intro.style.display !== "none" && getComputedStyle(intro).display !== "none";
  }
  function render() {
    const intro = document.getElementById("intro-screen"); if (!intro) return;
    let p = document.getElementById("gf-peek");
    if (!eligible()) { p?.remove(); intro.classList.remove("gf-on"); return; }
    const now = new Date(), g = goalOf(now), e = E(), done = doneToday();
    if (!p) {
      p = document.createElement("button"); p.type = "button"; p.id = "gf-peek";
      intro.appendChild(p);
      let y0 = null;
      p.addEventListener("pointerdown", (ev) => { y0 = ev.clientY; });
      p.addEventListener("pointermove", (ev) => { if (y0 !== null && y0 - ev.clientY > 28) { y0 = null; openSheet("swipe"); } });
      p.addEventListener("pointerup", () => { y0 = null; });
      p.addEventListener("click", () => openSheet("tap"));
    }
    intro.classList.add("gf-on");
    p.classList.toggle("done", done);
    p.setAttribute("aria-label", `${en() ? "Decree of the day" : "Günün Fermanı"}: ${goalText(g, e)}`);
    p.innerHTML = `<span class="gf-seal" aria-hidden="true">${sealSVG("gf-svg")}</span>`
      + `<span class="gf-k">${en() ? "DECREE OF THE DAY" : "GÜNÜN FERMANI"} · ${done ? (en() ? "FULFILLED" : "YERİNE GETİRİLDİ") : leftShort()}</span>`
      + `<span class="gf-t">${esc(goalText(g, e))}</span>`
      + `<span class="gf-s">${done ? (en() ? "a new decree tomorrow" : "yarın yeni ferman") : (en() ? `pull up · reward ${rewardText(1)}` : `yukarı çek · ödül ${rewardText(0)}`)}</span>`;
  }
  function bodyHTML(btn, ctx) {
    const now = new Date(), g = goalOf(now), e = E(), done = doneToday();
    return `<div class="gf-kick">${en() ? "DECREE OF THE DAY" : "GÜNÜN FERMANI"} · ${dateLabel(now)}</div>
      <h4 class="gf-h">${esc(up(g.tt[e]))}</h4>
      <p class="gf-q">“${esc(g.q[e])}”</p>
      <div class="gf-row"><div><b>${en() ? "GOAL" : "HEDEF"}</b>${esc(goalText(g, e))}</div><div><b>${en() ? "REWARD" : "ÖDÜL"}</b>${rewardText(e)}</div><div><b>${en() ? "TIME" : "SÜRE"}</b>${done ? "—" : leftText(now)}</div></div>
      <div class="gf-note">${done ? (en() ? "Fulfilled today. A new decree comes tomorrow." : "Bugün yerine getirildi. Yarın yeni ferman gelir.")
        : (en() ? "Counts in a year you play in Sadrazam mode, from your first decision today to the year's end. Once a day." : "Bugün Sadrazam modunda oynadığın bir yılda, ilk kararından yıl sonuna kadar sayılır. Günde bir kez.")}</div>
      ${done ? "" : `<button type="button" class="gf-go" data-ctx="${ctx}">${btn}</button>`}
      <button type="button" class="gf-later">${done ? (en() ? "Close" : "Kapat") : (en() ? "Later" : "Sonra bakarım")}</button>`;
  }
  function play() {
    try {
      const sel = document.querySelector('#mode-seg .mode-opt[data-mode="btn-start"]');
      if (sel && !sel.classList.contains("on")) sel.click();
    } catch (e) {}
    try { document.getElementById("btn-play")?.click(); } catch (e) {}
  }
  function wire(root, close, ctx) {
    root.querySelector(".gf-later").onclick = (ev) => { ev.stopPropagation(); close(); };
    const go = root.querySelector(".gf-go");
    if (go) go.onclick = (ev) => { ev.stopPropagation(); an("gf_play", { from: ctx }); close(); setTimeout(play, 260); };
  }
  function openSheet(how) {
    if (document.getElementById("gf-sheet") || !menuVisible()) return;
    if (window.playButtonTap) try { playButtonTap(); } catch (e) {}
    an("gf_open", { how: how || "" });
    const ov = document.createElement("div");
    ov.id = "gf-sheet";
    ov.innerHTML = `<div class="gf-dim"></div><div class="gf-panel" role="dialog" aria-modal="true"><div class="gf-grab"></div><div class="gf-pseal" aria-hidden="true">${sealSVG("gf-svg")}</div>${bodyHTML(en() ? "PLAY WITH THIS DECREE" : "BU FERMANLA OYNA", "sheet")}</div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("on"));
    const close = () => { if (!ov.isConnected) return; ov.classList.remove("on"); setTimeout(() => ov.remove(), 280); };
    ov.querySelector(".gf-dim").onclick = close;
    // aşağı çekince kapanır
    const panel = ov.querySelector(".gf-panel"); let y0 = null;
    panel.addEventListener("pointerdown", (ev) => { y0 = ev.clientY; });
    panel.addEventListener("pointermove", (ev) => { if (y0 !== null && ev.clientY - y0 > 60) { y0 = null; close(); } });
    panel.addEventListener("pointerup", () => { y0 = null; });
    wire(ov, close, "sheet");
  }
  // ── Bildirimden gelince: saray ulağı (GF-E) ────────────────────────────
  function showUlak() {
    if (document.getElementById("gf-ulak") || !eligible()) return false;
    document.getElementById("gf-sheet")?.remove();
    an("gf_ulak", { done: doneToday() ? 1 : 0 });
    const ov = document.createElement("div");
    ov.id = "gf-ulak";
    ov.innerHTML = `<div class="gfu-por" aria-hidden="true"></div><div class="gfu-name">${en() ? "PALACE COURIER" : "SARAY ULAĞI"}</div>
      <div class="gfu-say">${en() ? "“Pasha! Our Sultan has an order for today.”" : "“Paşam! Padişahımızın bugünkü emri var.”"}</div>
      <div class="gf-panel gfu-box" role="dialog" aria-modal="true">${bodyHTML(en() ? "ACCEPT THE ORDER" : "EMRİ KABUL ET", "ulak")}</div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("on"));
    const close = () => { if (!ov.isConnected) return; ov.classList.remove("on"); setTimeout(() => { ov.remove(); render(); }, 300); };
    wire(ov, close, "ulak");
    return true;
  }
  // Bildirime dokunuldu: menü açılıp üstünde başka bir şey kalmayınca ulak gelir (açılış sahnesi ~7 sn sürebilir)
  function fromNotif() {
    let n = 0;
    const tryOpen = () => {
      n++;
      try {
        if (menuVisible() && !document.getElementById("brand-splash") && !document.getElementById("ls-splash")) {
          const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
          const intro = document.getElementById("intro-screen");
          if (top && intro && intro.contains(top) && !document.querySelector("#progress-sheet.on, #gf-sheet")) {
            if (doneToday()) { try { if (!getDailyGiftStatus().claimed) showDailyGift(); } catch (e) {} return; }
            showUlak(); return;
          }
        }
      } catch (e) {}
      if (n < 40) setTimeout(tryOpen, 500);
    };
    setTimeout(tryOpen, 400);
  }

  // Bildirim planı için (notifications.js): günün emri metni + bugün yerine getirildi mi
  function notifInfo() {
    if (!eligible()) return null;
    return { doneToday: doneToday(), text: (d, e) => goalText(goalOf(d), e), title: (d, e) => goalOf(d).tt[e], reward: rewardText };
  }

  // Menü tazeleme: açılınca, dil değişince, dakikada bir (sayaç)
  function refresh() { try { if (menuVisible()) render(); } catch (e) {} }
  function init() {
    const intro = document.getElementById("intro-screen");
    if (intro && window.MutationObserver) new MutationObserver(refresh).observe(intro, { attributes: true, attributeFilter: ["style"] }); // "class" DEĞİL: render() intro'ya gf-on yazar → sonsuz döngü
    setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
    document.addEventListener("click", (ev) => { const t = ev.target && ev.target.closest && ev.target.closest("#sett-lang-tr, #sett-lang-en, #lang-pick button"); if (t) setTimeout(refresh, 50); }, true);
    refresh();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  return { track, yearClose, save, load, reset, render: refresh, openSheet, showUlak, fromNotif, notifInfo, eligible, doneToday,
    _goalOf: goalOf, _goalText: goalText, _GOALS: GOALS, _judge: judge, _W: () => W, MIN_DEC, AKCE };
})();
window.GunFerman = GunFerman;
