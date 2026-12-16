// langpick.js — L-B "İki Kapı" ilk açılış dil seçimi (7 Aralık 2026, kullanıcı seçimi).
// Yalnız yeni kurulumda (translations.js 'sadrazam_lang_pick' = '1' yazar; eski oyuncular görmez) ve seçim yapılana kadar.
// Akış: açılış sahneleri biter → ekran 0,5 sn kararır → üstte Arz Odası "TÜRKÇE", altta Boğaz Köşkü "ENGLISH" →
// dokununca tık sesi → 0,5 sn kararma → seçilen dil uygulanır → ana menü. Cihaz dili önceden işaretli gelir.
// Seçim yapılmazsa da translations.js'in cihaz diline göre seçtiği dil geçerlidir (ekran yalnız onay/değişiklik içindir).
(function () {
  const KEY = "sadrazam_lang_pick";
  const FADE = 500;
  let pending = false;
  try { pending = localStorage.getItem(KEY) === "1"; } catch (e) { return; }
  if (!pending) return;

  // Oda görselleri ekran açılmadan hazır olsun
  ["assets/oda/oda-arz-on.jpg", "assets/oda/oda-bogaz-on.jpg"].forEach((src) => { try { const i = new Image(); i.src = src; } catch (e) {} });

  let shown = false, chosen = false;
  const fade = (on) => new Promise((res) => {
    let f = document.getElementById("lp-fade");
    if (!f) { f = document.createElement("div"); f.id = "lp-fade"; document.body.appendChild(f); void f.offsetWidth; }
    f.classList.toggle("on", on);
    setTimeout(res, FADE);
  });
  // Açılış sahnesi hâlâ tam opakken altına ANINDA siyah perde (14 Aralık 2026): eskiden sahne solarken perde de aynı anda
  // koyulaşıyordu, ikisinin arasından ana menü ~0,4 sn %30'a varan oranda görünüyordu.
  const coverNow = () => {
    let f = document.getElementById("lp-fade");
    if (!f) { f = document.createElement("div"); f.id = "lp-fade"; document.body.appendChild(f); }
    f.style.transition = "none"; f.classList.add("on"); void f.offsetWidth; f.style.transition = "";
  };

  async function show() {
    if (shown) return;
    try { if (localStorage.getItem(KEY) !== "1") return; } catch (e) { return; } // bu arada yedekten geri yüklendiyse
    shown = true;
    if (document.getElementById("ls-splash")) { coverNow(); await new Promise((r) => setTimeout(r, FADE)); } // açılış siyaha söner
    else await fade(true);
    const cur = window.LANG === "en" ? "en" : "tr";
    const ov = document.createElement("div");
    ov.id = "lang-pick";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-label", "Dil seçimi · Choose your language");
    ov.innerHTML =
      `<button type="button" class="lp-half lp-tr${cur === "tr" ? " on" : ""}" data-lang="tr" aria-label="Türkçe"><b>TÜRKÇE</b><span>Divan'a hoş geldin</span></button>` +
      `<div class="lp-mid" aria-hidden="true"><img src="assets/tugra/tugra-kanuni.png" alt=""></div>` +
      `<button type="button" class="lp-half lp-en${cur === "en" ? " on" : ""}" data-lang="en" aria-label="English"><b>ENGLISH</b><span>Welcome to the Divan</span></button>`;
    document.body.appendChild(ov);
    ov.querySelectorAll(".lp-half").forEach((b) => b.addEventListener("click", () => pick(b.dataset.lang, b, ov)));
    await fade(false); // dil ekranı açılır
  }

  async function pick(lang, btn, ov) {
    if (chosen) return;
    chosen = true;
    try { if (window.playButtonTap) window.playButtonTap(); } catch (e) {}
    ov.querySelectorAll(".lp-half").forEach((b) => b.classList.toggle("on", b === btn));
    btn.classList.add("press");
    setTimeout(() => btn.classList.remove("press"), 140);
    await fade(true);
    try {
      const prev = window.LANG;
      if (typeof window.setLang === "function") window.setLang(lang); else { window.LANG = lang; localStorage.setItem("sadrazam_lang", lang); }
      try { if (typeof _settUpdateUI === "function") _settUpdateUI(); } catch (e) {}
      try { if (typeof _sealMenuRefresh === "function") _sealMenuRefresh(); } catch (e) {}
      try { if (typeof updateDailyGiftBadge === "function") updateDailyGiftBadge(); } catch (e) {}
      localStorage.removeItem(KEY);
      try { if (typeof _an === "function") _an("lang_pick", { lang, prev, dev: String(navigator.language || "").slice(0, 5) }); } catch (e) {}
    } catch (e) {}
    ov.remove();
    // Çaylaklık (talim.js, 11 Aralık 2026): yeni oyuncuda ekran karanlıkken çizgi roman başlar; menü arada görünmez.
    // Talim kararmayı kendisi kaldırır. Talim yoksa ya da başlatılamazsa eski akış: ana menü.
    try { if (window.Talim && window.Talim.shouldStart() && window.Talim.start({ fromBlack: true })) return; } catch (e) {}
    await fade(false); // ana menü
    document.getElementById("lp-fade")?.remove();
  }

  if (window.__sadrazamSplashEnded) show();
  else document.addEventListener("sadrazam:splash-end", show, { once: true });
  // Güvence: açılış olayı hiç gelmezse (açılış sahnesi yoksa) yine de sor
  setTimeout(() => { if (!shown && !document.getElementById("ls-splash")) show(); }, 9000);
  window.__langPick = { show, pick: (l) => { const b = document.querySelector(`#lang-pick .lp-half[data-lang="${l}"]`); if (b) b.click(); } };
})();
