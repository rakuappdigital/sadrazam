// donem.js — Dönem Hikâyesi (13 Aralık 2026 · kullanıcı seçimi DP-F)
//
// Gerçek takvimdeki bir olay boyunca (ilki Ramazan 2027) 6 bölümlük kısa bir hikâye. Her saltanatta bir bölüm gelir
// (yılın içinde, AT_CARD. karttan sonraki ilk kararda; çerçeveli kart, üstte "RAMAZAN HİKÂYESİ · BÖLÜM n").
// Altıncı bölüm verilince olaya özel ödül (yalnız o olayda kazanılır).
//  - Kim: en az bir saltanat bitirmiş (games_played ≥ 1), Talim / ilk oyun (NUX) değil; yalnız Sadrazam modu.
//  - İlerleme kalıcı: localStorage "sadrazam_donem" = { <olay>: { n: bitirilen bölüm, c: [seçimler], got: ödül } }.
//    "sadrazam_" öneki: Anahtar Zinciri yedeğine girer (vault.js).
//  - Saltanat başına bir bölüm: kayıtta save.dp = { ev, shown } (bölüm verildiyse true). Kart kayda yalnız kimlikle
//    yazıldığı için kayıttan dönülünce henüz karar verilmemiş bölüm yeniden kuyruğa girer.
//  - Kart sentetik (cards.json'da DEĞİL): _noCurse (Kayırma Dengesi'ne sayılmaz), _dp {ev, n}.
// game.js kancaları (hepsi try/catch): decide enjeksiyon bloğu → tick(), decide → onDecide(card, dir),
// dealNext → decorate(card), saveGameState → save(), loadGameState → load(), startGame → reset().
// Test için tarih: localStorage "__dp_now" (ISO tarih; "sadrazam_" öneki YOK — yedeğe girmesin).
const Donem = (() => {
  const KEY = "sadrazam_donem";
  const AT_CARD = 6;          // yılın bu kartından sonra (yılın başı Yıl Sonu/ferman ile kalabalık)
  const FALLBACK_AKCE = 10;   // ödül kaftanların hepsine sahipse

  // ── Olaylar ──────────────────────────────────────────────────────────────
  // from/to: yerel tarih, ikisi de dahil. Ramazan 1448: ~8 Şubat – 9 Mart 2027 (Bayram 10 Mart).
  const EVENTS = [
    {
      id: "ramazan27", from: "2027-02-08", to: "2027-03-09",
      tt: ["Ramazan Hikâyesi", "Ramadan Tale"], sh: ["Ramazan", "Ramadan"],
      sub: ["Kadir Gecesi'nin Sırrı", "The Secret of the Night of Power"],
      reward: { kaftan: ["hunkar", "lacivert", "zumrut"], hattat: true,
                hattatTxt: ["ödül: Hattat Kaftanı", "reward: Calligrapher's Kaftan"] },
      rewardTxt: ["son bölümde Hünkâr Kaftanı", "Imperial Kaftan in the last chapter"],
      ch: [
        { ttl: ["Kayıp Mushaf", "The Lost Manuscript"], ch: "15-halk_temsilcisi", nm: ["Halk Temsilcisi", "People's Representative"],
          tx: ["Paşam, Ramazan başladı. Süleymaniye'deki yaşlı hattatın yazdığı Mushaf kayboldu; halk iftar sofrasında bundan başka bir şey konuşmuyor.",
               "Pasha, Ramadan has begun. The old calligrapher's Qur'an has vanished from the Süleymaniye; at every iftar table, people speak of nothing else."],
          L: ["Sade iftar, sessiz arama", "A plain iftar, a quiet search", { hazine: 4, ulema: -3 }],
          R: ["Görkemli sofra, açık arama", "A grand table, an open search", { saray: 3, ulema: 4, hazine: -7 }] },
        { ttl: ["Sahurdaki Gölge", "A Shadow at Sahur"], ch: "sakabasi", nm: ["Sakabaşı", "Chief Water Carrier"],
          tx: ["Paşam, sahur vakti su taşırken bir adam gördük: sırtında bezle sarılı bir kitap, Galata'ya iniyordu.",
               "Pasha, carrying water before dawn we saw a man with a cloth-wrapped book on his back, heading down to Galata."],
          L: ["Bekçiler gizlice izlesin", "Let the watchmen follow quietly", { saray: -3, hazine: 2 }],
          R: ["Bostancılar kapıları tutsun", "Have the guards seal the gates", { "yeniçeri": 4, hazine: -5 }] },
        { ttl: ["Teravih Söylentisi", "A Rumour at Tarawih"], ch: "kahveci", nm: ["Kahveci", "Coffee Seller"],
          tx: ["Paşam, teravihten sonra kahvede herkes aynı şeyi fısıldıyor: Mushaf'ın son sayfasında Kadir Gecesi açılacak bir sır varmış.",
               "Pasha, after tarawih prayers the whole coffeehouse whispers the same thing: the manuscript's last page hides a secret meant for the Night of Power."],
          L: ["Söylentiyi sustur", "Silence the rumour", { saray: 3, ulema: -4 }],
          R: ["Bırak konuşsunlar, dinle", "Let them talk, and listen", { ulema: 3, saray: -4 }] },
        { ttl: ["Medrese Talebesi", "The Student"], ch: "medrese-ogrencisi", nm: ["Medrese Talebesi", "Madrasa Student"],
          tx: ["Paşam, Mushaf'ı ben aldım. Hocamın yazısını ölmeden önce bir kez kendi elimle çoğaltmak istedim. Cezamı verin.",
               "Pasha, I took the manuscript. I wished to copy my master's hand once, by my own hand, before he dies. Give me my punishment."],
          L: ["Cezasını ver", "Punish him", { saray: 4, ulema: -5 }],
          R: ["Bağışla, yazmayı bitirsin", "Pardon him; let him finish", { ulema: 5, saray: -4 }] },
        { ttl: ["Kadir Gecesi", "The Night of Power"], ch: "28-kadi", nm: ["Kadı", "Judge"],
          tx: ["Paşam, Kadir Gecesi son sayfayı açtık. Sır değil, vasiyet: hattat bütün malını Ramazan'da yetimlere aş verecek bir vakfa bırakmış.",
               "Pasha, on the Night of Power we opened the last page. No secret, but a will: the calligrapher left everything to a foundation that feeds orphans each Ramadan."],
          L: ["Vakfı hazine desteklesin", "Let the treasury back it", { ulema: 5, hazine: -6 }],
          R: ["Vakıf sarayın himayesine", "Place it under the palace", { saray: 5, ulema: -4 }] },
        { ttl: ["Bayram Sabahı", "Eid Morning"], ch: "3-seyhulislam", nm: ["Şeyhülislam", "Grand Mufti"],
          tx: ["Paşam, bayram namazından sonra yaşlı hattat seni sordu. Mushaf yerine döndü; hattat sana bir kaftan dikmiş, kendi elinden.",
               "Pasha, after the Eid prayer the old calligrapher asked for you. The manuscript is back in its place, and he has had a kaftan sewn for you by his own hand."],
          L: ["Kaftanı törenle giy", "Wear it with ceremony", { saray: 4, hazine: -4 }],
          R: ["Sessizce teşekkür et", "Thank him quietly", { ulema: 4, saray: -3 }] },
      ],
    },
  ];

  const en = () => window.LANG === "en";
  const E = () => (en() ? 1 : 0);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const up = (s) => String(s).toLocaleUpperCase(en() ? "en" : "tr");
  const an = (t, p) => { try { if (typeof _an === "function") _an(t, p || {}); } catch (e) {} };

  function now() {
    try { const o = localStorage.getItem("__dp_now"); if (o) { const d = new Date(o); if (!isNaN(d)) return d; } } catch (e) {}
    return new Date();
  }
  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  function active(d) { const k = dayKey(d || now()); return EVENTS.find(ev => k >= ev.from && k <= ev.to) || null; }
  const evById = (id) => EVENTS.find(ev => ev.id === id) || null;
  function daysLeft(ev, d) {
    const n = d || now(), [y, m, dd] = ev.to.split("-").map(Number);
    const end = Date.UTC(y, m - 1, dd), cur = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
    return Math.max(0, Math.round((end - cur) / 864e5)) + 1; // bugün dahil
  }

  const getAll = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
  const putAll = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  function prog(id) { const p = getAll()[id]; return { n: Math.max(0, Math.min(6, +(p && p.n) || 0)), c: Array.isArray(p && p.c) ? p.c.slice(0, 6) : [], got: (p && p.got) || null }; }
  function setProg(id, p) { const o = getAll(); o[id] = p; putAll(o); }

  function gamesPlayed() { try { return parseInt(localStorage.getItem("sadrazam_games_played") || "0", 10) || 0; } catch (e) { return 0; } }
  function eligible() {
    try {
      if (window.Talim && window.Talim.active) return false;
      if (typeof _nuxEligible === "function" && _nuxEligible()) return false;
    } catch (e) {}
    return gamesPlayed() >= 1;
  }

  // ── Saltanat durumu (kayıtla) ───────────────────────────────────────────
  let R = null; // { ev, shown }
  const save = () => (R ? { ...R } : null);
  function load(o) { R = (o && typeof o === "object" && evById(o.ev)) ? { ev: o.ev, shown: !!o.shown } : null; }
  const reset = () => { R = null; };

  function makeCard(ev, n) {
    const c = ev.ch[n - 1];
    return {
      id: `dp_${ev.id}_${n}`, character: c.ch, character_name: c.nm[0], character_name_en: c.nm[1],
      text: c.tx[0], text_en: c.tx[1],
      left_text: c.L[0], left_text_en: c.L[1], right_text: c.R[0], right_text_en: c.R[1],
      left_effects: { ...c.L[2] }, right_effects: { ...c.R[2] },
      left_flags_set: [], right_flags_set: [], required_flags: [], excluded_flags: [],
      weight: 1, category: "event", _noCurse: true, _dp: { ev: ev.id, n },
    };
  }
  const queued = () => { try { return forcedQueue.some(x => x && x._dp) || !!(currentCard && currentCard._dp); } catch (e) { return true; } };

  // decide enjeksiyon bloğu: koşullar tutuyorsa bu saltanatın bölümünü kuyruğa koy
  function tick() {
    try {
      if (!eligible() || isPasaMode || isChallengeMode || isGameOver) return;
      if (cardsPlayed % CARDS_PER_YEAR < AT_CARD) return;
    } catch (e) { return; }
    const ev = active(); if (!ev) return;
    if (R && R.ev === ev.id && R.shown) return;
    const p = prog(ev.id); if (p.n >= 6) return;
    if (queued()) return;
    R = { ev: ev.id, shown: false };
    forcedQueue.unshift(makeCard(ev, p.n + 1));
    an("dp_queue", { ev: ev.id, n: p.n + 1 });
  }

  // Hattat Kaftanı açıksa (game.js _hattatOn — demo bayrağı) olayın ödülü odur; değilse eski sıra (ilk sahip olunmayan kaftan)
  function hattatOn(ev) { try { return !!ev.reward.hattat && typeof _hattatOn === "function" && _hattatOn(); } catch (e) { return false; } }
  function rewardList(ev) { return hattatOn(ev) ? ["hattat"] : (ev.reward.kaftan || []); }
  function rewardTxt(ev) { return hattatOn(ev) ? ev.reward.hattatTxt : ev.rewardTxt; }
  function grantReward(ev) {
    const e = E();
    let got = null;
    try {
      const k = rewardList(ev).find(x => !_kaftanOwnedK(x));
      if (k) {
        const o = _cosmGet(), own = Array.isArray(o.kaftanOwn) ? o.kaftanOwn : [], had = _kaftanAny();
        // Hattat Kaftanı: son bölümde "Kaftanı törenle giy" (sol) seçilirse ya da başka kaftan yoksa hemen giyilir
        const p = prog(ev.id), wear = !had || (k === "hattat" && p.c[p.c.length - 1] === "L");
        own.push(k); o.kaftanOwn = own; if (wear) o.kaftanSel = k; _cosmSet(o);
        const NM = { hattat: (typeof HATTAT_NM !== "undefined" ? HATTAT_NM : ["Hattat Kaftanı", "Calligrapher's Kaftan"]), hunkar: ["Hünkâr Kaftanı", "Imperial Kaftan"], lacivert: ["Lacivert Kaftan", "Navy Kaftan"], zumrut: ["Zümrüt Kaftan", "Emerald Kaftan"] };
        got = { t: "kaftan", k, nm: NM[k] };
        try { _applyCosmetics(); } catch (er) {}
      }
    } catch (er) {}
    if (!got) { try { addAkce(FALLBACK_AKCE); updateAkceUI(); } catch (er) {} got = { t: "akce", nm: [`${FALLBACK_AKCE} akçe`, `${FALLBACK_AKCE} akce`] }; }
    an("dp_reward", { ev: ev.id, t: got.t, k: got.k || "" });
    try { _notifyTap(`<b>${esc(up(ev.tt[e]))} · ${e ? "COMPLETE" : "TAMAMLANDI"}</b><span>${e ? `Your reward: ${esc(got.nm[1])}. Yours for good.` : `Ödülün: ${esc(got.nm[0])}. Artık senin.`}</span>`, 5200); } catch (er) {}
    return got;
  }

  function onDecide(card, dir) {
    if (!card || !card._dp) return;
    const ev = evById(card._dp.ev); if (!ev) return;
    const p = prog(ev.id);
    if (card._dp.n !== p.n + 1) return; // eski/çift kart: ilerleme yalnız sırayla
    p.n++; p.c.push(dir === "left" ? "L" : "R");
    if (p.n >= 6 && !p.got) { setProg(ev.id, p); p.got = grantReward(ev); }
    setProg(ev.id, p);
    R = { ev: ev.id, shown: true };
    an("dp_chapter", { ev: ev.id, n: p.n, d: dir === "left" ? "L" : "R" });
    if (p.n < 6) {
      const e = E();
      try { _notify(e ? `<b>${esc(up(ev.tt[1]))}</b> · Chapter ${p.n} of 6 · the next comes in your next reign` : `<b>${esc(up(ev.tt[0]))}</b> · Bölüm ${p.n}/6 · sıradaki bir sonraki saltanatında`, 3000, "info"); } catch (er) {}
    }
    try { render(); } catch (er) {}
  }

  // dealNext: kart çerçevesi + üst sekme (her kartta çağrılır; dönem kartı değilse temizler)
  function decorate(c) {
    const card = document.getElementById("card"); if (!card) return;
    let tab = document.getElementById("dp-tab");
    const ev = c && c._dp ? evById(c._dp.ev) : null;
    if (!ev) { card.classList.remove("dp-card"); tab?.remove(); return; }
    if (!tab) { tab = document.createElement("div"); tab.id = "dp-tab"; tab.setAttribute("aria-hidden", "true"); card.appendChild(tab); }
    const full = en() ? `${up(ev.tt[1])} · CHAPTER ${c._dp.n}` : `${up(ev.tt[0])} · BÖLÜM ${c._dp.n}`;
    const short = en() ? `${up(ev.sh[1])} · CH. ${c._dp.n}` : `${up(ev.sh[0])} · BÖLÜM ${c._dp.n}`;
    tab.textContent = full;
    card.classList.add("dp-card");
    // Portrenin alt ortasına (köşelerde büyüteç / Tahkik / yankı rozeti var); sığmazsa kısa yazı
    const place = () => {
      if (!card.classList.contains("dp-card") || !tab.isConnected) return;
      const img = document.getElementById("card-image");
      const ib = img && img.getClientRects().length ? img.offsetTop + img.offsetHeight : 0;
      tab.textContent = full;
      if (tab.scrollWidth > tab.clientWidth + 1) tab.textContent = short;
      tab.style.top = ib > 40 ? `${Math.round(ib - tab.offsetHeight - 8)}px` : "";
    };
    _place = place;
    place(); requestAnimationFrame(place); setTimeout(place, 120);
  }
  // Kart ekrana sığdırılınca (game.js _fitCard) portre kısalır → sekmeyi yeniden yerleştir
  let _place = null;
  document.addEventListener("sadrazam:cardfit", () => { try { _place && _place(); } catch (er) {} });

  // ── Ana menü paneli ─────────────────────────────────────────────────────
  function render() {
    const host = document.getElementById("intro-buttons"); if (!host) return;
    let p = document.getElementById("dp-panel");
    const ev = active();
    if (!ev || !eligible()) { p?.remove(); return; }
    const e = E(), pr = prog(ev.id), next = Math.min(6, pr.n + 1), done = pr.n >= 6;
    if (!p) {
      p = document.createElement("div"); p.id = "dp-panel"; p.setAttribute("role", "group");
      const seg = document.getElementById("mode-seg");
      if (seg && seg.parentNode === host) seg.after(p); else host.appendChild(p);
    }
    const left = daysLeft(ev);
    const ttl = done ? (e ? "Tale complete" : "Hikâye tamamlandı") : `${e ? "Chapter" : "Bölüm"} ${next}: ${esc(ev.ch[next - 1].ttl[e])}`;
    const pips = [1, 2, 3, 4, 5, 6].map(i => `<span class="dp-pip${i <= pr.n ? " on" : ""}${!done && i === next ? " cur" : ""}">${i}</span>`).join("");
    const rt = rewardTxt(ev);
    const foot = done
      ? (e ? `Reward earned: ${esc((pr.got && pr.got.nm && pr.got.nm[1]) || rt[1])}` : `Ödül alındı: ${esc((pr.got && pr.got.nm && pr.got.nm[0]) || rt[0])}`)
      : (e ? `One chapter each reign · ${rt[1]}` : `Her saltanatta bir bölüm · ${rt[0]}`);
    // Hattat Kaftanı önizlemesi: kazanılana kadar altın çizgili siluet, sonra gerçek görsel
    const rw = hattatOn(ev) ? `<img class="dp-rw${pr.got && pr.got.k === "hattat" ? "" : " sil"}" src="${KAFTAN_IMG.hattat}" alt="">` : "";
    p.className = (done ? "done" : "") + (rw ? " has-rw" : "");
    p.setAttribute("aria-label", `${ev.tt[e]} · ${pr.n}/6`);
    p.innerHTML = rw + `<div class="dp-h"><span class="dp-k">${esc(up(ev.tt[e]))}</span><span class="dp-left">${e ? `${left} day${left === 1 ? "" : "s"} left` : `${left} gün kaldı`}</span></div>
      <div class="dp-t">${ttl}</div><div class="dp-pips">${pips}</div><div class="dp-f">${foot}</div>`;
  }
  function menuVisible() {
    const intro = document.getElementById("intro-screen");
    return !!intro && intro.style.display !== "none" && getComputedStyle(intro).display !== "none";
  }
  function refresh() { try { if (menuVisible()) render(); } catch (e) {} }
  function init() {
    const intro = document.getElementById("intro-screen");
    if (intro && window.MutationObserver) new MutationObserver(refresh).observe(intro, { attributes: true, attributeFilter: ["style"] });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    try { // dil değişince menü paneli de yeni dilde (setLang → applyI18nHTML)
      const o = window.applyI18nHTML;
      if (typeof o === "function" && !o._dp) { const w = function () { const r = o.apply(this, arguments); refresh(); return r; }; w._dp = true; window.applyI18nHTML = w; }
    } catch (e) {}
    refresh();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  return { tick, onDecide, decorate, save, load, reset, render, refresh, active, prog, EVENTS, _makeCard: makeCard };
})();
window.Donem = Donem;
