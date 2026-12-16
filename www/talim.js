// talim.js — Çaylaklık: ilk açılış öğreticisi (11 Aralık 2026). game.js ve langpick.js'ten SONRA yüklenir.
// Kullanıcı seçimleri: HK-2 "Boş Kalan Koltuk" çizgi romanı · ÇK-A Kâtip'in Talimi · RG-B kâtip konuşur · UH-A Market'ten
// hediye · AT-A mum ışığı odası · AL-B kâtibe söyle (atlama) · SD-A selefin defteri · SN-A parşömen şerh.
// KURALLAR: yalnız yeni oyuncu (_nuxEligible), TEK KEZ (bitince/atlanınca "done", yedeğe girer); gerçek oyuna HİÇBİR etki yok
// (decide/activateItem/flyOff kancaları talimi game.js'in kayıt/sayaç/başarım/ölçüm kodundan tamamen ayırır; ekranda kullanılan
// küreseller — stats, cardsPlayed, scheduledCards, _favHist, playerItems — startGame'de sıfırlanır); gerçek isim/tarih yok;
// talim boyunca YALNIZ sadrazam.m4a çalar (game.js playTalimMusic / stopTalimMusic), ayarlara girilemez.
(function () {
  "use strict";
  const KEY = "sadrazam_talim";            // JSON ilerleme ya da "done"
  const OFF = "__talim_test_off";          // yalnız testler (sadrazam_ öneki YOK: yedeğe ve "eski oyuncu" tespitine karışmasın): talim hiç başlamaz (eski yeni-oyuncu yolu aynen)
  const en = () => window.LANG === "en";
  const t = (o) => (o == null ? "" : typeof o === "string" ? o : (en() && o.en != null ? o.en : o.tr));
  const FX0 = () => ({ saray: 50, "yeniçeri": 50, ulema: 50, hazine: 50 });
  const KATIP_IMG = "assets/characters/hazine-katibi.jpg";

  // ── Çizgi roman (4 kare) ──
  const KARELER = [
    { img: "assets/talim/kare1.jpg", tr: "Eski sadrazam dengeyi bozdu. Koltuğu bir gecede boşaldı.", en: "The old Grand Vizier broke the balance. His seat was empty by morning." },
    { img: "assets/talim/kare2.jpg", tr: "Padişah yeni bir sadrazam arıyor: ne fazla güçlü ne fazla zayıf biri.", en: "The Sultan seeks a new Grand Vizier: neither too strong nor too weak." },
    { img: "assets/talim/kare3.jpg", tr: "Seçilen sensin. Dört gücü dengede tutamazsan, sıradaki boş koltuk seninki olur.", en: "You are the one chosen. Fail to balance the four powers, and the next empty seat is yours." },
    { img: "assets/talim/kare4.jpg", tr: "Mühür seni bekliyor. Ama önce yaşlı Divan Kâtibi seni Talim Odası'na çağırıyor.", en: "The seal awaits you. But first, the old Divan Scribe calls you to the Practice Room." },
  ];

  // ── Sekiz dava (selefin defterinden) ──
  const K = [
    { n: 1, img: "assets/talim/kart1.jpg", name: { tr: "Kışla Kethüdası", en: "Barracks Steward" },
      text: { tr: "Kışlanın çatısı akıyor, Paşam. Kethüda bir kova suyla gelmiş: “Damlayan yağmur değil, ocağın sabrı.”", en: "The barracks roof is leaking, Pasha. The steward came with a bucket: “It isn't rain dripping, it's the Corps' patience.”" },
      left: { tr: "Bahara kadar bekleyin", en: "Wait until spring", fx: { "yeniçeri": -6, hazine: 3 } },
      right: { tr: "Hemen tamir ettirin", en: "Repair it now", fx: { "yeniçeri": 5, hazine: -4 } }, lock: "left",
      say: { tr: "Devletlü efendim, Paşam. Her iş önünüze bir kartla gelir. Bunu tamir ettirin: kartı <b>sağa</b> kaydırın.", en: "My lord Pasha. Every matter comes to you as a card. Have this one repaired: swipe the card <b>right</b>." },
      lockMsg: { tr: "Önce benim dediğimi deneyelim, Paşam: <b>sağa</b>.", en: "Let's try it my way first, Pasha: <b>right</b>." },
      note: { tr: ["Bahara kadar bekleyin.", "sola", "O kış kışla ilk kez homurdandı."], en: ["Wait until spring.", "left", "That winter the barracks grumbled for the first time."] } },
    { n: 2, img: "assets/talim/kart2.jpg", name: { tr: "Medrese Müderrisi", en: "Madrasa Professor" },
      text: { tr: "Medresede kandil yağı bitti, Paşam. Talebeler ay ışığında okuyor. Müderris: “İlim karanlıkta kalırsa fetva da karanlık çıkar.”", en: "The madrasa's lamp oil has run out, Pasha. Students read by moonlight. The professor: “Learning left in the dark gives dark rulings.”" },
      left: { tr: "İdare etsinler", en: "Let them make do", fx: { ulema: -5, hazine: 4 } },
      right: { tr: "Yağı Hazine versin", en: "The Treasury pays for oil", fx: { ulema: 5, hazine: -4 } }, lock: "right", ring: "bars",
      say: { tr: "Üstteki dört çubuk Divan'ın dört gücü. Bu kez <b>sola</b> kaydırın: Hazine artar, Ulema eksilir.", en: "The four bars above are the Divan's four powers. Swipe <b>left</b> this time: Treasury rises, Clergy falls." },
      lockMsg: { tr: "Bu kez <b>sola</b>, Paşam; barları izleyin.", en: "<b>Left</b> this time, Pasha; watch the bars." },
      react: { tr: "Gördünüz mü? Bu Divan'da bedava karar yoktur.", en: "You see? In this Divan no decision is free." } },
    { n: 3, img: "assets/talim/kart3.jpg", name: { tr: "Ocak Aşçıbaşısı", en: "Corps Head Cook" },
      text: { tr: "Ocak yine bahşiş istiyor, Paşam. Aşçıbaşı büyük kazanın başında bekliyor: “Ya bahşiş, ya kazan.”", en: "The Corps wants a bonus again, Pasha. The head cook waits by the great cauldron: “A bonus, or the cauldron.”" },
      left: { tr: "Ocağa haddini bildirin", en: "Put the Corps in its place", fx: { "yeniçeri": -8, saray: 4 } },
      right: { tr: "Bahşişi verin", en: "Pay the bonus", fx: { "yeniçeri": 15 } }, lock: "left", ring: "ordu",
      say: { tr: "Bu davada Ordu, selefinizin günündeki gibi çok güçlü. Onun yaptığını <b>bilerek</b> yapın: <b>sağa</b>.", en: "In this case the Army is as strong as in your predecessor's day. Do what he did, <b>on purpose</b>: <b>right</b>." },
      lockMsg: { tr: "Bu sefer bilerek yanlış yapıyoruz, Paşam: <b>sağa</b>.", en: "This time we do it wrong on purpose, Pasha: <b>right</b>." },
      say2: { tr: "Şimdi doğrusunu yapın: ocağa haddini bildirin, <b>sola</b> kaydırın.", en: "Now do it right: put the Corps in its place, swipe <b>left</b>." },
      lockMsg2: { tr: "Aynı hatayı iki kez yapmayalım, Paşam: <b>sola</b>.", en: "Let's not make the same mistake twice, Pasha: <b>left</b>." },
      note: { tr: ["Verin istediklerini.", "sağa", "O gece kazan kalktı."], en: ["Give them what they want.", "right", "That night the cauldron was overturned."] } },
    { n: 4, img: "assets/talim/kart4.jpg", name: { tr: "Kervan Başı", en: "Caravan Master" },
      text: { tr: "Halep kervanı Kara Geçit'te bekliyor, Paşam; geçen ay iki kervan orada soyuldu. Derbentlere asker istiyorlar.", en: "The Aleppo caravan waits at the Black Pass, Pasha; two caravans were robbed there last month. They ask for guards at the passes." },
      left: { tr: "Kendi başlarının çaresine baksınlar", en: "Let them fend for themselves", fx: { hazine: 4, saray: -2 } },
      right: { tr: "Derbentlere asker koyun", en: "Post guards at the passes", fx: { hazine: -5, "yeniçeri": 3 } }, lock: null,
      say: { tr: "Ben olsam sağa kaydırırdım ama karar sizin. Bu kararın yankısı birkaç dava sonra döner.", en: "I'd swipe right, but it's your call. This decision echoes back a few cases later." },
      react: { tr: "Üstteki kum saatine bakın: o kararın sonucu yolda.", en: "Look at the hourglass above: that decision's result is on its way." },
      note: { tr: ["Kendi başlarının çaresine baksınlar.", "sola", "Kervan Kara Geçit'te soyuldu."], en: ["Let them fend for themselves.", "left", "The caravan was robbed at the Black Pass."] } },
    { n: 5, img: "assets/talim/kart5.jpg", name: { tr: "Saray Kâhyası", en: "Palace Steward" },
      text: { tr: "Sarayda düğün var, Paşam. Kâhya kırk gün kırk gece donanma istiyor; Hazine defteri iki geceyi zor kaldırır.", en: "There is a palace wedding, Pasha. The steward wants forty days and forty nights of festivities; the Treasury ledger can barely bear two." },
      left: { tr: "Sade tutulsun", en: "Keep it simple", fx: { saray: -4, hazine: 3 } },
      right: { tr: "Görkemli olsun", en: "Make it grand", fx: { saray: 6, hazine: -5 } }, lock: null,
      say: { tr: "Selefiniz Saray'ı bir kez kayırmıştı. Bir kez daha kayırırsanız öbür güçler kıskanır. Ben sade tutardım.", en: "Your predecessor favored the Palace once. Favor it again and the other powers grow jealous. I'd keep it simple." },
      reactR: { tr: "Saray'ın baklavaları kızardı: bir kez daha kayırırsanız Divan bölünür.", en: "The Palace's diamonds turned red: favor it once more and the Divan splits." },
      reactL: { tr: "Dengeyi gördünüz, Paşam. Kayırmak kolay, toparlamak zor.", en: "You saw the balance, Pasha. Favoring is easy; mending is hard." },
      note: { tr: ["Görkemli olsun.", "sağa", "Ertesi hafta Divan bölündü."], en: ["Make it grand.", "right", "The next week the Divan split."] } },
    { n: 6, img: "assets/talim/kart6.jpg", name: { tr: "Müneccimbaşı", en: "Chief Astrologer" },
      text: { tr: "Paşam, yıldızlar zor günler gösteriyor. Size bir usturlap ayırdım; Market'te sizi bekliyor.", en: "Pasha, the stars foretell hard days. I set aside an astrolabe for you; it awaits you in the Market." },
      button: { tr: "MARKET'E UĞRA", en: "VISIT THE MARKET" },
      say: { tr: "Müneccimbaşı size bir armağan bıraktı. Market'e uğrayalım; bu seferlik bedeli yok.", en: "The Chief Astrologer left you a gift. Let's visit the Market; this time it's free." },
      sayMarket: { tr: "Müneccim Usturlabı bu sefer hediye. <b>HEDİYE</b>'ye dokunun.", en: "The Astrolabe is a gift this time. Tap <b>GIFT</b>." } },
    { n: 7, img: "assets/talim/kart7.jpg", name: { tr: "Serhat Beyi", en: "Frontier Lord" },
      text: { tr: "Sınırdan haber var, Paşam: komşu bey kale burçlarına yeni toplar dizmiş. Sınırı mı güçlendirelim, elçi mi gönderelim?", en: "News from the frontier, Pasha: the neighboring lord has lined new cannons on his ramparts. Strengthen the border, or send an envoy?" },
      left: { tr: "Sınırı güçlendirin", en: "Strengthen the border", fx: { "yeniçeri": 6, hazine: -7 } },
      right: { tr: "Barış elçisi gönderin", en: "Send a peace envoy", fx: { saray: 4, "yeniçeri": -5, ulema: 2 } }, lock: "both", ring: "slot",
      say: { tr: "Aşağıdaki <b>usturlaba</b> dokunun; her seçeneğin bedeli kartta görünür.", en: "Tap the <b>astrolabe</b> below; each choice's cost shows on the card." },
      lockMsg: { tr: "Önce usturlaba dokunun, Paşam.", en: "Tap the astrolabe first, Pasha." },
      sayUsed: { tr: "Kartı biraz kaydırın, bedeli görün. Kararı artık siz verin, Paşam.", en: "Drag the card a little to see the cost. The decision is yours now, Pasha." } },
    { n: 8, img: "assets/talim/kart8.jpg", name: { tr: "Kervan Başı", en: "Caravan Master" },
      variants: {
        right: { text: { tr: "Kervan sağ salim geldi, Paşam; gümrük kesesi dolu. Fazlası nereye gitsin?", en: "The caravan arrived safely, Pasha; the customs purse is full. Where should the surplus go?" },
          left: { tr: "Hazine'ye konsun", en: "Into the Treasury", fx: { hazine: 6 } }, right: { tr: "Askere ikramiye", en: "A bonus for the troops", fx: { "yeniçeri": 4, hazine: 2 } } },
        left: { text: { tr: "Kervan soyuldu, Paşam. Tüccarlar tazminat istiyor; Saray da kızgın.", en: "The caravan was robbed, Pasha. The merchants demand compensation; the Palace is angry too." },
          left: { tr: "Ödemeyin", en: "Don't pay", fx: { saray: -5 } }, right: { tr: "Ödeyin", en: "Pay", fx: { hazine: -6, saray: 3 } } } },
      lock: null,
      say: { tr: "Dördüncü davanızın sonucu geldi. Bu Divan hiçbir kararı unutmaz.", en: "The result of your fourth case has come. This Divan forgets no decision." },
      end: { tr: "Talim bitti, Paşam. Selefinizin defterini kapatıyorum; mühür sizi bekliyor.", en: "Practice is over, Pasha. I'm closing your predecessor's ledger; the seal awaits you." },
      endBtn: { tr: "DİVAN'A ÇIK", en: "TO THE DIVAN" } },
  ];
  // 14 Aralık 2026: atlama seçeneği her yerde aynı adla ("Eğitimi atla") ve ne olacağını söyleyerek (eskiden "Bunları biliyorum, kâtip"
  // süs yazısı gibi duruyordu; "Hikâyeyi geç" tüm eğitimi atlıyormuş gibi okunuyordu; "Divan'a çık" oyuna başlamak demek olduğunu söylemiyordu).
  const SKIP = { link: { tr: "Eğitimi atla ›", en: "Skip tutorial ›" },
    reply: { tr: "Eğitimi atlayıp oyuna hemen başlamak ister misiniz, Paşam? Kuralları sonra ana menüdeki <b>Nasıl Oynanır</b>'da bulabilirsiniz.", en: "Skip the tutorial and start the game now, Pasha? You can read the rules later under <b>How to Play</b> in the main menu." },
    stay: { tr: "Eğitime devam", en: "Keep learning" }, go: { tr: "Oyuna başla", en: "Start the game" } };
  const COMIC = { skip: { tr: "Hikâyeyi atla ›", en: "Skip story ›" }, enter: { tr: "EĞİTİME BAŞLA", en: "START TUTORIAL" },
    skipAll: { tr: "Eğitimi atla, oyuna başla", en: "Skip tutorial, start playing" } };

  // ── Durum ──
  let S = null, active = false, comicOn = false, gaveUp = false, finishing = false, cur = null, sub = "a", busy = false, mode = "card";
  function load() { try { const v = localStorage.getItem(KEY); if (!v) return null; if (v === "done") return "done"; const o = JSON.parse(v); return o && typeof o === "object" ? o : null; } catch (e) { return null; } }
  function save() { if (!S || finishing) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function isDone() { return load() === "done"; }
  function off() { try { return localStorage.getItem(OFF) === "1"; } catch (e) { return false; } }
  function shouldStart() {
    if (gaveUp || active || off() || isDone()) return false;
    try { return typeof _nuxEligible === "function" && _nuxEligible(); } catch (e) { return false; }
  }
  const an = (e, o) => { try { if (typeof _an === "function") _an("talim", Object.assign({ e, s: S ? S.s : 0 }, o || {})); } catch (x) {} };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ── Kalem cızırtısı (yazı yazılırken, ses efektleri kapalıysa sessiz) ──
  let AC = null;
  function scratch() {
    try {
      if (localStorage.getItem("sadrazam_sfx") === "off") return;
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      if (!AC) AC = new C();
      if (AC.state === "suspended") AC.resume().catch(() => {});
      const len = Math.floor(AC.sampleRate * 0.035), buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const src = AC.createBufferSource(); src.buffer = buf;
      const f = AC.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 3200 + Math.random() * 1400; f.Q.value = 1.4;
      const g = AC.createGain(); g.gain.value = 0.045;
      src.connect(f); f.connect(g); g.connect(AC.destination); src.start();
    } catch (e) {}
  }

  // ── Kararma ──
  function fade(on) {
    return new Promise((res) => {
      let f = $("talim-fade");
      if (!f) { f = document.createElement("div"); f.id = "talim-fade"; document.body.appendChild(f); void f.offsetWidth; }
      f.classList.toggle("on", on);
      setTimeout(res, 500);
    });
  }

  // ── Başlat ──
  function start(opts) {
    opts = opts || {};
    if (active || comicOn) return true;
    try {
      const st = load();
      S = (st && st !== "done") ? st : { s: 0, cp: 0, st: null, k4: null, k4at: 0, gift: false, used: false };
      comicOn = !S.s;
      try { if (typeof playTalimMusic === "function") playTalimMusic(); } catch (e) {}
      an(S.s ? "resume" : "start");
      if (!S.s) showComic(!!opts.fromBlack); else enterRoom(!!opts.fromBlack);
      return true;
    } catch (e) {
      console.warn("[talim] başlatılamadı", e);
      gaveUp = true; active = false; comicOn = false;
      try { $("lp-fade")?.remove(); } catch (x) {}
      try { if (typeof playMenuMusic === "function") playMenuMusic(); } catch (x) {}
      return false;
    }
  }

  // ── Çizgi roman ──
  function showComic(fromBlack) {
    KARELER.forEach((k) => { try { const i = new Image(); i.src = k.img; } catch (e) {} });
    const ov = document.createElement("div");
    ov.id = "talim-comic";
    ov.setAttribute("role", "dialog");
    ov.innerHTML = `<div class="tc-shade"></div>
      <div class="tc-cap"><p class="tc-txt"></p><div class="tc-dots">${KARELER.map(() => "<i></i>").join("")}</div><div class="tc-tap"></div></div>
      <button type="button" class="tc-skip"></button>`;
    document.body.appendChild(ov);
    let i = -1, lock = false;
    const show = (n) => {
      i = n;
      const k = KARELER[n];
      // Kareler üst üste biner (14 Aralık 2026): yeni kare eskisinin ÜSTÜNDE belirir, eskisi altta kalır → arada siyah kare yok.
      const img = document.createElement("div"); img.className = "tc-img";
      img.style.backgroundImage = `url('${k.img}')`;
      ov.insertBefore(img, ov.querySelector(".tc-shade"));
      void img.offsetWidth; img.classList.add("on");
      const olds = [...ov.querySelectorAll(".tc-img")].filter((e) => e !== img);
      setTimeout(() => olds.forEach((e) => e.remove()), 1200);
      ov.querySelector(".tc-txt").textContent = t(k);
      ov.querySelectorAll(".tc-dots i").forEach((d, j) => d.classList.toggle("on", j <= n));
      const lastK = n === KARELER.length - 1;
      ov.querySelector(".tc-tap").textContent = lastK ? "" : (en() ? "Tap to continue" : "Devam etmek için dokun");
      ov.classList.toggle("last", lastK); // son karede iki açık seçenek: eğitime başla / eğitimi atla
      if (lastK && !ov.querySelector(".tc-choice")) {
        const ch = document.createElement("div"); ch.className = "tc-choice";
        ch.innerHTML = `<button type="button" class="tc-go"></button><button type="button" class="tc-all"></button>`;
        ch.querySelector(".tc-go").textContent = t(COMIC.enter); ch.querySelector(".tc-all").textContent = t(COMIC.skipAll);
        ov.querySelector(".tc-cap").appendChild(ch);
      }
      an("comic", { k: n + 1 });
    };
    ov.querySelector(".tc-skip").textContent = t(COMIC.skip);
    const next = () => {
      if (lock) return;
      lock = true; setTimeout(() => { lock = false; }, 450);
      try { if (window.playButtonTap) window.playButtonTap(); } catch (e) {}
      if (i < KARELER.length - 1) show(i + 1); else endComic();
    };
    ov.addEventListener("click", (e) => {
      if (e.target.closest(".tc-skip")) { e.stopPropagation(); an("comic_skip", { k: i + 1 }); endComic(); return; }
      if (e.target.closest(".tc-all")) { e.stopPropagation(); skipFromComic(); return; }
      if (e.target.closest(".tc-go")) { e.stopPropagation(); try { if (window.playButtonTap) window.playButtonTap(); } catch (x) {} endComic(); return; }
      next(); // son karede boşluğa dokunmak eskisi gibi eğitime girer
    });
    show(0);
    // Karanlıktan geliyorsa kaplama anında opak (perdenin altında): eskiden perde açılırken kaplama da aynı anda beliriyordu,
    // ikisinin arasından ana menü görünüyordu.
    if (fromBlack) { ov.style.transition = "none"; ov.classList.add("on"); void ov.offsetWidth; ov.style.transition = ""; }
    else requestAnimationFrame(() => ov.classList.add("on"));
    if (fromBlack) { const f = $("lp-fade"); if (f) { f.classList.remove("on"); setTimeout(() => f.remove(), 520); } }
    function skipFromComic() {
      if (!comicOn || finishing) return;
      comicOn = false;
      try { if (window.playButtonTap) window.playButtonTap(); } catch (x) {}
      an("skip", { from: "comic" });
      finish(true);
    }
    async function endComic() {
      if (!comicOn) return;
      comicOn = false;
      S.s = 1; save();
      await fade(true);
      ov.remove();
      enterRoom(false, true);
    }
  }

  // ── Talim Odası ──
  function enterRoom(fromBlack, afterComic) {
    active = true; finishing = false;
    document.body.classList.add("talim-on");
    try { introScreen.style.display = "none"; } catch (e) {}
    try { gameScreen.classList.remove("hidden", "night-mode"); } catch (e) {}
    if (!$("talim-cand")) { const c = document.createElement("div"); c.id = "talim-cand"; c.setAttribute("aria-hidden", "true"); gameScreen.insertBefore(c, gameScreen.firstChild); }
    isGameOver = false; isAnimating = false;
    stats = Object.assign(FX0(), S.st || {});
    cardsPlayed = S.cp || 0;
    _favHist = [];
    playerItems = [null, null, null];
    if (S.gift && !S.used && S.s <= 7) playerItems[0] = "usturlap";
    document.body.classList.toggle("talim-items", !!(S.gift && S.s >= 7));
    scheduledCards = (S.k4 && S.s < 8) ? [{ cardId: "talim_kervan", afterCardsPlayed: S.k4at + 4, src: k4Src() }] : [];
    try { updateItemBar(); } catch (e) {}
    try { updateStatUI(); } catch (e) {}
    try { ensureFateBar(); updateFateBar(); } catch (e) {}
    try { _favPips(); } catch (e) {}
    buildChrome();
    const go = () => showStep(S.s || 1);
    if (fromBlack) { const f = $("lp-fade"); if (f) { f.classList.remove("on"); setTimeout(() => f.remove(), 520); } go(); }
    else if (afterComic) { go(); fade(false).then(() => $("talim-fade")?.remove()); }
    else { fade(true).then(() => { go(); fade(false).then(() => $("talim-fade")?.remove()); }); }
    window.addEventListener("resize", place);
  }
  function k4Src() {
    const c = K[3], side = S.k4 === "left" ? c.left : c.right;
    return side ? { tr: side.tr, en: side.en } : null;
  }

  function buildChrome() {
    if (!$("talim-seals")) { const s = document.createElement("div"); s.id = "talim-seals"; s.setAttribute("aria-hidden", "true"); s.innerHTML = K.map(() => "<i></i>").join(""); document.body.appendChild(s); }
    if (!$("talim-panel")) {
      const p = document.createElement("div"); p.id = "talim-panel"; p.setAttribute("aria-live", "polite");
      p.innerHTML = `<img src="${KATIP_IMG}" alt=""><div class="tp-b"><div class="tp-h"><div class="tp-n"></div><button type="button" class="tp-skip tp-skipall" hidden></button></div><div class="tp-t"></div><div class="tp-x"></div></div>`;
      p.addEventListener("click", (e) => { if (!e.target.closest("button, .tp-skip")) typeNow(); });
      p.querySelector(".tp-skipall").addEventListener("click", (e) => { e.stopPropagation(); askSkip(); });
      document.body.appendChild(p);
    }
    $("talim-panel").querySelector(".tp-skipall").textContent = t(SKIP.link);
    setHead();
  }
  function place() {
    if (!active) return;
    const hr = $("header-row"), sb = $("stats-bar"), seals = $("talim-seals"), p = $("talim-panel");
    if (hr && seals) { const r = hr.getBoundingClientRect(); seals.style.top = Math.round(r.top + r.height / 2 - 11) + "px"; }
    if (p && sb) {
      if (p.classList.contains("top")) { p.style.top = Math.round(sb.getBoundingClientRect().bottom + 6) + "px"; p.style.bottom = "auto"; }
      else { p.style.top = "auto"; p.style.bottom = "0px"; }
    }
    placeRing(); placeLock();
  }
  // Başlık: kim konuşuyor + kaçıncı ders (sağda sabit "Eğitimi atla ›")
  function setHead() {
    const p = $("talim-panel"); if (!p) return;
    const n = Math.max(1, Math.min(K.length, (S && S.s) || 1));
    p.querySelector(".tp-n").innerHTML = (en() ? "DIVAN SCRIBE" : "DİVAN KÂTİBİ") + ` <span>· <em>${en() ? "LESSON" : "DERS"} </em>${n}/${K.length}</span>`;
  }
  function pill(on) { const b = document.querySelector("#talim-panel .tp-skipall"); if (b) b.hidden = !on; }
  function setSeals(n) { const s = $("talim-seals"); if (s) [...s.children].forEach((x, j) => x.classList.toggle("on", j < n)); }

  // ── Kâtibin sözü (harf harf) ──
  let typeT = null, typeFull = "";
  function say(html, extra) {
    const p = $("talim-panel"); if (!p) return;
    const tx = p.querySelector(".tp-t"), x = p.querySelector(".tp-x");
    clearInterval(typeT);
    typeFull = html;
    const toks = []; const re = /(<b>.*?<\/b>)/g; let last = 0, m;
    while ((m = re.exec(html))) { if (m.index > last) toks.push({ s: html.slice(last, m.index), b: false }); toks.push({ s: m[1].slice(3, -4), b: true }); last = m.index + m[1].length; }
    if (last < html.length) toks.push({ s: html.slice(last), b: false });
    const total = toks.reduce((a, k) => a + k.s.length, 0);
    let n = 0;
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = () => { let left = n, out = ""; for (const k of toks) { if (left <= 0) break; const part = k.s.slice(0, left); left -= part.length; out += k.b ? `<b>${esc(part)}</b>` : esc(part); } tx.innerHTML = out; };
    x.innerHTML = ""; if (extra) x.appendChild(extra);
    if (reduce) { n = total; draw(); return; }
    typeT = setInterval(() => { n = Math.min(total, n + 1); draw(); if (n % 3 === 0) scratch(); if (n >= total) clearInterval(typeT); }, 22);
  }
  function typeNow() { clearInterval(typeT); const p = $("talim-panel"); if (!p) return; const toks = typeFull; p.querySelector(".tp-t").innerHTML = toks.replace(/<(?!\/?b>)/g, "&lt;"); }
  // Eski satır içi bağlantının yerinde artık başlıktaki sabit düğme var; çağıran yerler aynı kaldı (null = ek öğe yok).
  function skipLink() { pill(true); return null; }
  function askSkip() {
    if (busy || finishing) return;
    const keep = { say: typeFull, panelTop: $("talim-panel").classList.contains("top"), x: $("talim-panel").querySelector(".tp-x").firstChild }; // x: o anki düğme (ör. 6. dersin Market düğmesi) vazgeçince geri gelsin
    pill(false);
    const box = document.createElement("div"); box.className = "tp-btns";
    box.innerHTML = `<button type="button" class="tp-b2"></button><button type="button" class="tp-b1"></button>`;
    box.querySelector(".tp-b2").textContent = t(SKIP.stay); box.querySelector(".tp-b1").textContent = t(SKIP.go);
    box.querySelector(".tp-b2").addEventListener("click", (e) => { e.stopPropagation(); say(keep.say, keep.x || null); pill(!!cur && cur.n < K.length); an("skip_cancel"); });
    box.querySelector(".tp-b1").addEventListener("click", (e) => { e.stopPropagation(); an("skip"); finish(true); });
    say(t(SKIP.reply), box);
  }

  // ── Vurgu halkası, kilit ──
  let ringOn = null, lockOn = null;
  function ring(what) { ringOn = what; let r = $("talim-ring"); if (!what) { r?.remove(); card.classList.toggle("talim-glow", false); return; } if (what === "card") { r?.remove(); card.classList.add("talim-glow"); return; } card.classList.remove("talim-glow"); if (!r) { r = document.createElement("div"); r.id = "talim-ring"; document.body.appendChild(r); } placeRing(); }
  function placeRing() {
    const r = $("talim-ring"); if (!r || !ringOn || ringOn === "card") return;
    const el = ringOn === "bars" ? $("stats-bar") : ringOn === "ordu" ? document.querySelector('.stat[data-stat="yeniceri"]') : ringOn === "slot" ? $("item-slot-0") : null;
    if (!el) return; const b = el.getBoundingClientRect();
    Object.assign(r.style, { left: (b.left - 4) + "px", top: (b.top - 4) + "px", width: (b.width + 8) + "px", height: (b.height + 8) + "px" });
  }
  function lockSide(dir) { lockOn = dir; let l = $("talim-lock"); if (!dir || dir === "both") { l?.remove(); return; } if (!l) { l = document.createElement("div"); l.id = "talim-lock"; l.innerHTML = "<span></span>"; document.body.appendChild(l); } l.querySelector("span").textContent = en() ? "LOCKED" : "KİLİTLİ"; placeLock(); }
  function placeLock() {
    const l = $("talim-lock"); if (!l || !lockOn || lockOn === "both") return;
    const el = $(lockOn === "left" ? "swipe-hint-left" : "swipe-hint-right"); if (!el) return; const b = el.getBoundingClientRect();
    Object.assign(l.style, { left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px" });
  }

  // ── Selefin kararı (SN-A parşömen şerh) ──
  function addNote(note) {
    card.querySelectorAll(".talim-sn").forEach((e) => e.remove());
    if (!note) return;
    const n = en() ? note.en : note.tr;
    const d = document.createElement("div"); d.className = "talim-sn";
    d.innerHTML = `<div class="h">${en() ? "YOUR PREDECESSOR'S DECISION" : "SELEFİNİZİN KARARI"}</div><div class="k">“${esc(n[0])}” <b>→ ${esc(n[1])}</b></div><div class="s">${esc(n[2])}</div>`;
    card.appendChild(d);
    // Kısa portrede (küçük ekran) şerh portreyi örtmesin: tek satır (söz + yön), açıklama gizli
    const pos = () => { const im = cardImage; d.classList.toggle("compact", im.offsetHeight > 0 && im.offsetHeight < 230); d.classList.toggle("tiny", im.offsetHeight > 0 && im.offsetHeight < 130); d.style.bottom = Math.max(6, card.clientHeight - (im.offsetTop + im.offsetHeight) + 8) + "px"; };
    pos(); setTimeout(pos, 80); setTimeout(pos, 500);
  }

  // ── Kart çizimi (gerçek kart bileşenleri) ──
  function renderCard(c, v) {
    try { _hideConsequenceStamp(); } catch (e) {}
    card.classList.remove("letter-card", "negot-card", "no-swipe", "has-easter-choices");
    card.querySelectorAll(".talim-sn").forEach((e) => e.remove());
    const L = v ? v.left : c.left, R = v ? v.right : c.right;
    currentCard = { id: "talim_" + c.n, character: "talim", left_effects: L ? L.fx : {}, right_effects: R ? R.fx : {} };
    cardImage.style.visibility = "hidden";
    const im = new Image(); im.onload = () => { cardImage.src = c.img; cardImage.style.visibility = ""; }; im.onerror = () => { cardImage.style.visibility = "hidden"; }; im.src = c.img;
    charName.textContent = t(c.name);
    cardText.textContent = t(v ? v.text : c.text);
    if (L && R) { _setSideTabs(t(L), t(R)); choiceLeft.textContent = t(L); choiceRight.textContent = t(R); }
    else { _setSideTabs(null); card.classList.add("no-swipe"); }
    choiceLeft.style.opacity = choiceRight.style.opacity = "0";
    overlayL.style.opacity = overlayR.style.opacity = "0";
    try { animateCardIn(); } catch (e) {}
  }

  function showStep(n) {
    if (finishing) return;
    if (n > K.length) { finish(false); return; }
    S.s = n; S.st = Object.assign({}, stats); S.cp = cardsPlayed; save();
    setHead(); pill(n < K.length);
    an("step");
    setSeals(n - 1);
    mode = "card"; sub = "a"; busy = false;
    const c = K[n - 1]; cur = c;
    const p = $("talim-panel"); if (p) p.classList.toggle("top", c.ring === "slot");
    lockSide(null); ring(null);
    if (n === 3) { S.snap = Object.assign({}, stats); stats["yeniçeri"] = 88; S.st = Object.assign({}, stats); save(); try { updateStatUI(); } catch (e) {} }
    if (n === 5) { _favHist = ["saray"]; try { _favPips(); } catch (e) {} }
    if (n === 6 && S.gift) { showStep(7); return; } // hediye alınmışsa (yarıda kapatıldıysa) tekrar verilmez
    if (n === 7) { document.body.classList.add("talim-items"); if (!S.used && !playerItems.includes("usturlap")) playerItems[0] = "usturlap"; try { updateItemBar(); } catch (e) {} }
    if (n === 8) {
      const v = c.variants[S.k4 === "left" ? "left" : "right"];
      renderCard(c, v);
      try { _playConsequenceStamp(currentCard, { src: k4Src(), at: S.k4at || 0 }); } catch (e) {}
      say(t(c.say), null); ring("card");
    } else {
      renderCard(c);
      if (c.note) addNote(c.note);
      if (n === 6) {
        const b = document.createElement("button"); b.type = "button"; b.className = "tp-b1"; b.textContent = t(c.button);
        b.addEventListener("click", (e) => { e.stopPropagation(); openMarket(); });
        const box = document.createElement("div"); box.className = "tp-btns"; box.appendChild(b); skipLink();
        say(t(c.say), box); ring(null);
      } else {
        say(t(c.say), skipLink());
        ring(c.ring === "bars" ? "bars" : c.ring === "ordu" ? "ordu" : c.ring === "slot" ? (S.used ? "card" : "slot") : "card");
        if (n === 7 && S.used) usturlapOn(true);
      }
    }
    lockSide(c.lock === "left" || c.lock === "right" ? c.lock : null);
    if (n === 7 && S.used) lockSide(null);
    setTimeout(place, 60); setTimeout(place, 480);
  }

  // ── Kanca: yön serbest mi ──
  function allow(dir) {
    if (!cur || busy || mode !== "card") return false;
    if (cur.n === 7 && !S.used) return false;
    if (cur.n === 3) return sub === "a" ? dir === "right" : dir === "left";
    return cur.lock !== dir;
  }
  function locked() {
    if (!cur) return;
    const msg = cur.n === 3 && sub === "b" ? cur.lockMsg2 : cur.lockMsg;
    if (msg) say(t(msg), cur.n < 8 ? skipLink() : null);
    const l = $("talim-lock"); if (l) { l.classList.remove("shake"); void l.offsetWidth; l.classList.add("shake"); }
    try { Haptics.snapBack(); } catch (e) {}
  }

  // ── Kanca: karar ──
  function apply(fx) { for (const k of Object.keys(fx || {})) stats[k] = (stats[k] == null ? 50 : stats[k]) + fx[k]; }
  function decide(dir) {
    if (!cur || busy || mode !== "card") return;
    const c = cur, n = c.n;
    const side = n === 8 ? c.variants[S.k4 === "left" ? "left" : "right"][dir] : c[dir];
    busy = true;
    lockSide(null); ring(null);
    card.querySelectorAll(".talim-sn").forEach((e) => e.remove());
    apply(side && side.fx);
    cardsPlayed++;
    if (n === 3 && sub === "a" && dir === "right") { wrongTurn(); return; }
    clampStats();
    try { updateStatUI(); } catch (e) {}
    an("decide", { d: dir });
    if (n === 4) { S.k4 = dir; S.k4at = cardsPlayed; scheduledCards = [{ cardId: "talim_kervan", afterCardsPlayed: cardsPlayed + 4, src: k4Src() }]; }
    try { updateFateBar(); } catch (e) {}
    if (n === 5 && dir === "right") { _favHist.push("saray"); try { _favPips(); } catch (e) {} }
    if (n === 8) { scheduledCards = []; try { updateFateBar(); } catch (e) {} }
    setSeals(n);
    S.st = Object.assign({}, stats); S.cp = cardsPlayed; S.s = n + 1; save();
    const react = n === 2 ? c.react : n === 4 ? c.react : n === 5 ? (dir === "right" ? c.reactR : c.reactL) : null;
    if (n === 8) { ending(); return; }
    if (react) { say(t(react), null); setTimeout(() => showStep(n + 1), 2300); }
    else setTimeout(() => showStep(n + 1), 450);
  }
  function clampStats() { for (const k of Object.keys(stats)) stats[k] = Math.max(1, Math.min(99, stats[k])); }

  // ── 3. dava: bilerek yanlış → düşüş → İkinci Şans tanıtımı → geri sar ──
  function wrongTurn() {
    mode = "fall";
    const shown = Object.assign({}, stats); stats["yeniçeri"] = 100;
    try { updateStatUI(); } catch (e) {}
    an("fall");
    const ink = document.createElement("div"); ink.id = "talim-ink"; document.body.appendChild(ink);
    requestAnimationFrame(() => ink.classList.add("on"));
    say(t({ tr: "İşte böyle düşülür, Paşam: bir güç <b>taşarsa</b> da görevden düşersiniz.", en: "This is how one falls, Pasha: a power that <b>overflows</b> brings you down too." }), null);
    const reason = en() ? "The Corps took its bonus, then wanted more. The cauldron was overturned." : "Ocak bahşişini aldı, sonra daha fazlasını istedi. Kazan kalktı.";
    setTimeout(() => {
      ink.classList.remove("on"); setTimeout(() => ink.remove(), 700);
      let done = false;
      const after = () => { if (done) return; done = true; secondChanceDemo(); };
      try { _playDeathScene(reason, "yeniceri_100", after, after); } catch (e) { after(); }
    }, 1100);
    void shown;
  }
  function secondChanceDemo() {
    const ov = document.createElement("div"); ov.id = "second-chance-overlay"; ov.className = "talim-sc";
    const E = en();
    ov.innerHTML = `<div id="second-chance-box">
      <div id="second-chance-icon">⏳</div>
      <div id="second-chance-title">${E ? "SECOND CHANCE" : "İKİNCİ ŞANS"}</div>
      <div id="second-chance-text">${E ? "In the real Divan, when you fall there are three ways to carry on." : "Gerçek Divan'da düştüğünüzde saltanatı sürdürmenin üç yolu var."}</div>
      <div class="sc-af tsc-demo">${typeof AF_ICON_SVG === "function" ? AF_ICON_SVG(42) : ""}<span class="sc-af-txt"><span class="sc-af-t">${E ? "Royal Pardon" : "Af Fermanı"}</span><span class="sc-af-s">${E ? "the Sultan forgives" : "Sultan affeder"}</span></span></div>
      <div class="second-chance-btn tsc-demo">🎬 ${E ? "Watch Ad" : "Reklam İzle"}</div>
      <div class="second-chance-btn tsc-demo">🪙 ${E ? "Use 3 Akce" : "3 Akçe Kullan"}</div>
      <button type="button" class="second-chance-btn tsc-ok">${E ? "GOT IT · TURN THE PAGE BACK" : "ANLADIM · DEFTERİ GERİ ÇEVİR"}</button>
    </div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("visible"));
    say(t({ tr: "Gerçek Divan'da düşünce üç yol var: <b>Af Fermanı</b>, reklam ya da akçe. Talimde gerek yok; defteri geri çeviriyorum.", en: "In the real Divan, a fall leaves three ways: a <b>Royal Pardon</b>, an ad or akce. Not in practice; I'm turning the page back." }), null);
    let ok = false;
    ov.querySelector(".tsc-ok").addEventListener("click", () => {
      if (ok) return; ok = true;
      try { if (window.playButtonTap) window.playButtonTap(); } catch (e) {}
      ov.remove(); rewind();
    });
  }
  function rewind() {
    an("rewind");
    stats = Object.assign({}, S.snap || FX0()); stats["yeniçeri"] = 88;
    cardsPlayed = Math.max(0, cardsPlayed - 1);
    try { updateStatUI(); } catch (e) {}
    card.classList.remove("talim-turn"); void card.offsetWidth; card.classList.add("talim-turn");
    setTimeout(() => card.classList.remove("talim-turn"), 900);
    const c = K[2];
    renderCard(c); addNote(c.note);
    sub = "b"; mode = "card"; busy = false;
    S.st = Object.assign({}, stats); S.cp = cardsPlayed; save();
    say(t(c.say2), skipLink());
    lockSide("right"); ring("card");
    setTimeout(place, 60); setTimeout(place, 480);
  }

  // ── 6. dava: Market'ten hediye ──
  function openMarket() {
    if (busy || S.gift) return;
    busy = true; mode = "market";
    try { if (window.playButtonTap) window.playButtonTap(); } catch (e) {}
    document.body.classList.add("talim-market");
    try { showAkceScreen(); _marketTab("items"); renderMarketItems(); } catch (e) { console.warn("[talim] market", e); }
    setTimeout(() => {
      const b = document.querySelector('#market-items-list .mi-buy[data-id="usturlap"]');
      if (!b) { takeGift(); return; } // Market çizilemediyse hediye yine verilir (talim kilitlenmesin)
      const row = b.closest(".mi-row"); if (row) { row.classList.add("talim-gift-row"); row.scrollIntoView({ block: "center" }); }
      b.innerHTML = `<s>${esc(String(_itemPrice("usturlap")))}</s> ${en() ? "GIFT" : "HEDİYE"}`;
      b.classList.add("talim-gift");
      b.onclick = (e) => { e.stopPropagation(); takeGift(); };
      $("talim-panel").classList.add("top"); place();
      say(t(K[5].sayMarket), null);
    }, 80);
    busy = false;
  }
  function takeGift() {
    if (S.gift) return;
    S.gift = true; save();
    an("gift");
    try { if (window.playSelectConfirm) window.playSelectConfirm(); } catch (e) {}
    try { hideAkceScreen(); } catch (e) {}
    document.body.classList.remove("talim-market");
    playerItems = ["usturlap", null, null];
    document.body.classList.add("talim-items");
    try { updateItemBar(); } catch (e) {}
    cardsPlayed++; setSeals(6);
    S.s = 7; S.cp = cardsPlayed; save();
    mode = "card";
    setTimeout(() => showStep(7), 350);
  }

  // ── Kanca: eşya kutusu ──
  function usturlapOn(silent) {
    const c = K[6];
    choiceLeft.innerHTML = esc(t(c.left)) + getEffectPreviewHTML(c.left.fx);
    choiceRight.innerHTML = esc(t(c.right)) + getEffectPreviewHTML(c.right.fx);
    card.classList.add("talim-preview");
    if (!silent) say(t(c.sayUsed), skipLink());
  }
  function useItem(slot) {
    if (!cur || cur.n !== 7 || S.used || playerItems[slot] !== "usturlap" || mode !== "card") return;
    S.used = true; save();
    an("item");
    try { if (window.playSelectConfirm) window.playSelectConfirm(); } catch (e) {}
    playerItems[slot] = null;
    try { updateItemBar(); } catch (e) {}
    usturlapOn(false);
    $("talim-panel").classList.remove("top"); place();
    ring("card"); lockSide(null);
  }

  // ── Son ──
  function ending() {
    mode = "end"; pill(false);
    const c = K[7];
    const b = document.createElement("button"); b.type = "button"; b.className = "tp-b1"; b.textContent = t(c.endBtn);
    b.addEventListener("click", (e) => { e.stopPropagation(); finish(false); });
    const box = document.createElement("div"); box.className = "tp-btns"; box.appendChild(b);
    setTimeout(() => { say(t(c.end), box); }, 500);
    setSeals(8);
  }
  async function finish(skipped) {
    if (finishing) return;
    finishing = true; mode = "end";
    clearInterval(typeT);
    try { localStorage.setItem(KEY, "done"); } catch (e) {}
    an(skipped ? "skip_done" : "done", { cp: cardsPlayed });
    try { if (typeof stopTalimMusic === "function") stopTalimMusic(); } catch (e) {}
    await fade(true);
    cleanup();
    let ok = false;
    try { ok = typeof _nuxStart === "function" && _nuxStart(); } catch (e) { console.warn("[talim] _nuxStart", e); }
    if (!ok) { try { introScreen.style.display = ""; gameScreen.classList.add("hidden"); if (typeof playMenuMusic === "function") playMenuMusic(); } catch (e) {} }
    else { try { introScreen.style.display = "none"; } catch (e) {} } // çizgi romandan atlanınca menü hâlâ açıktı (OYNA yolu da gizler)
    setTimeout(() => { fade(false).then(() => $("talim-fade")?.remove()); }, 250);
  }
  function cleanup() {
    active = false; comicOn = false; cur = null;
    window.removeEventListener("resize", place);
    ["talim-panel", "talim-seals", "talim-ring", "talim-lock", "talim-ink", "talim-cand", "talim-comic"].forEach((id) => $(id)?.remove());
    document.querySelectorAll("#second-chance-overlay.talim-sc").forEach((e) => e.remove());
    document.body.classList.remove("talim-on", "talim-items", "talim-market");
    card.classList.remove("talim-glow", "talim-turn", "talim-preview", "no-swipe");
    card.querySelectorAll(".talim-sn").forEach((e) => e.remove());
    try { _hideConsequenceStamp(); } catch (e) {}
    scheduledCards = []; _favHist = []; playerItems = [null, null, null];
    currentCard = null; cardsPlayed = 0; stats = FX0();
    try { updateFateBar(); _favPips(); updateItemBar(); } catch (e) {}
    try { if ($("akce-screen")?.classList.contains("visible")) hideAkceScreen(); } catch (e) {}
  }

  // ── Tetik: dil seçimi yoksa (ya da yarıda kalan talim) açılış bitince ──
  function onSplashEnd() {
    let lp = false; try { lp = localStorage.getItem("sadrazam_lang_pick") === "1"; } catch (e) {}
    if (lp || active || comicOn || !shouldStart()) return; // dil ekranı açılacaksa talimi o başlatır
    // Açılış sahnesi solarken altında ANINDA siyah perde (14 Aralık 2026): eskiden ana menü arada görünüyordu.
    let f = $("lp-fade");
    if (!f) { f = document.createElement("div"); f.id = "lp-fade"; document.body.appendChild(f); }
    f.style.transition = "none"; f.classList.add("on"); void f.offsetWidth; f.style.transition = "";
    setTimeout(() => {
      if (active || comicOn) return;
      if (!shouldStart() || !start({ fromBlack: true })) { const g = $("lp-fade"); if (g) { g.classList.remove("on"); setTimeout(() => g.remove(), 520); } }
    }, 500);
  }
  if (window.__sadrazamSplashEnded) onSplashEnd();
  else document.addEventListener("sadrazam:splash-end", onSplashEnd, { once: true });

  window.Talim = {
    get active() { return active; },
    shouldStart, start, isDone, allow, locked, decide, useItem,
    holdsMusic() { return active || comicOn || shouldStart(); },
    _state: () => (S ? JSON.parse(JSON.stringify(S)) : null), _step: () => (cur ? cur.n : 0), _sub: () => sub, _mode: () => mode,
  };
})();
