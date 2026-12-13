// YZ-B (13 Aralık 2026): 320 genişlikte portre yüze odaklı, kart yazısı 14,5 px.
// En uzun metinli kartlar zorla açılır; yerleşim eski sürümle (8792, varsa) ±1 px aynı olmalı — yeni taşma YOK.
// (320×568'de bazı uzun kartlarda 2–16 px taşma eski sürümde de var; bu test onu değil, YZ-B'nin bir şey eklemediğini ölçer.)
// node t_yz.js [engine] [lang]
const L = require('./lib.js');
const fs = require('fs'), http = require('http');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
const key = lang === 'en' ? 'text_en' : 'text';
const cards = JSON.parse(fs.readFileSync(__dirname + '/../../../data/cards.json')).cards.filter(c => !c.type && !c.knot_of && c[key]);
const IDS = cards.sort((a, b) => b[key].length - a[key].length).slice(0, 14).map(c => c.id).concat(['ramazan_ayi_1']);
const up = (port) => new Promise(r => http.get(`http://localhost:${port}/index.html`, (res) => { res.resume(); r(res.statusCode === 200); }).on('error', () => r(false)));

async function measure(port, w, h) {
  const { browser, page, errs } = await L.open({ engine, w, h, port, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '6', sadrazam_lang: lang } });
  await L.begin(page);
  const out = {};
  for (const id of IDS) {
    out[id] = await page.evaluate(async (id) => {
      document.querySelectorAll('#ferman-overlay, .info-panel-overlay, #coach-overlay').forEach(e => e.classList.add('hidden'));
      const c = allCards.find(x => x.id === id); if (!c) return null;
      forcedQueue.unshift(c); isAnimating = false; dealNext();
      await new Promise(r => setTimeout(r, 450));
      const st = document.querySelector('#stats-bar .stat-label').getBoundingClientRect(), ib = document.getElementById('item-bar').getBoundingClientRect();
      const t = document.getElementById('card-text'), cd = document.getElementById('card');
      return { cur: currentCard && currentCard.id, top: st.top, ib: ib.bottom, fs: getComputedStyle(t).fontSize, pos: getComputedStyle(document.getElementById('card-image')).objectPosition,
        plain: !cd.classList.contains('has-chips') && !cd.classList.contains('letter-card') && !cd.classList.contains('negot-card') && !cd.classList.contains('knot-card'),
        sw: document.documentElement.scrollWidth, iw: innerWidth };
    }, id);
  }
  await browser.close();
  return { out, errs };
}

(async () => {
  const base = await up(8792);
  for (const [w, h] of [[320, 568], [390, 844]]) {
    const tag = `${w}x${h} ${engine} ${lang}`;
    const N = await measure(8791, w, h);
    const ok = Object.entries(N.out).filter(([id, r]) => r && r.cur === id);
    L.ok(ok.length >= IDS.length - 1, `${tag}: uzun kartlar açıldı (${ok.length}/${IDS.length})`);
    const plain = ok.filter(([, r]) => r.plain);
    const wantFs = w === 320 ? '14.5px' : '13px', wantPos = w === 320 ? '50% 18%' : '50% 0%';
    L.ok(plain.length && plain.every(([, r]) => r.fs === wantFs), `${tag}: yazı ${wantFs}`, plain.filter(([, r]) => r.fs !== wantFs).map(([i, r]) => i + ':' + r.fs));
    L.ok(plain.length && plain.every(([, r]) => r.pos === wantPos), `${tag}: portre ${w === 320 ? 'yüze odaklı' : 'eskisi gibi'} (${wantPos})`, plain.filter(([, r]) => r.pos !== wantPos).map(([i, r]) => i + ':' + r.pos));
    L.ok(ok.every(([, r]) => r.sw <= r.iw), `${tag}: yatay taşma yok`);
    if (base) {
      const O = await measure(8792, w, h);
      // 13 Aralık 2026 (_fitCard): eski sürümde TAŞAN kart (etiket tabandan yukarıda ya da eşya çubuğu ekran dışında) yenide
      // tabana/ekrana oturduysa fark değil düzeltmedir — t_fit ayrıntılı ölçer. Yeni taşma ya da sığan kartta kayma hâlâ hata.
      const oTop = Math.max(...Object.values(O.out).filter(o => o && o.top !== undefined).map(o => o.top));
      const nTop = Math.max(...ok.map(([, r]) => r.top));
      const oldOver = (o) => o.top < oTop - 1 || o.ib > h + 0.5, newFits = (r) => r.top >= nTop - 1 && r.ib <= h + 0.5;
      const diff = ok.filter(([id, r]) => { const o = O.out[id]; return o && o.cur === id && !(oldOver(o) && newFits(r)) && (Math.abs(o.top - r.top) > 1.5 || Math.abs(o.ib - r.ib) > 1.5); })
        .map(([id, r]) => `${id}: eski ${Math.round(O.out[id].top)}/${Math.round(O.out[id].ib)} yeni ${Math.round(r.top)}/${Math.round(r.ib)}`);
      L.ok(diff.length === 0, `${tag}: yerleşim eski sürümle aynı (yeni taşma yok)`, diff);
    } else console.log('NOT: 8792 (eski sürüm) yok — karşılaştırma atlandı');
    L.ok(N.errs.length === 0, `${tag}: sayfa hatası yok`, N.errs);
  }
  process.exit(L.sum() ? 1 : 0);
})();
