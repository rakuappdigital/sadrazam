// EK-F (13 Aralık 2026): Market'te "Akçe, Af, Mühür ne işe yarar ⓘ" — kapalı başlar, dokununca 3 satır açılır.
// node t_ek.js [engine] [lang]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', lang = process.argv[3] || 'tr';
(async () => {
  for (const [w, h] of [[390, 844], [320, 568]]) {
    const tag = `${w}x${h} ${engine} ${lang}`;
    const { browser, page, errs } = await L.open({ engine, w, h, ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '3', sadrazam_lang: lang } });
    await page.waitForTimeout(1500);
    await page.click('#btn-akcesystem'); await page.waitForTimeout(700);
    const st = () => page.evaluate(() => {
      const q = document.getElementById('ek-q'), o = document.getElementById('ek-open'), t = document.getElementById('market-tabs');
      const qr = q.getBoundingClientRect(), tr = t.getBoundingClientRect(), orr = o.getBoundingClientRect();
      const e = document.elementFromPoint(qr.left + qr.width / 2, qr.top + qr.height / 2);
      return { qH: Math.round(q.querySelector('span').getBoundingClientRect().height), qVis: qr.height > 0, qTop: e && (e === q || q.contains(e)), above: qr.bottom <= tr.top + 1, open: !o.hidden && orr.height > 0, rows: o.querySelectorAll('div').length,
        txt: o.innerText, qtxt: q.innerText, l: orr.left, r: orr.right, iw: innerWidth, sw: document.documentElement.scrollWidth, exp: q.getAttribute('aria-expanded') };
    });
    let s = await st();
    L.ok(s.qVis && s.qTop && s.above, `${tag}: soru satırı sekmelerin üstünde, dokunulabilir`, s);
    L.ok(!s.open && s.exp === 'false', `${tag}: kapalı başlar`, s);
    L.ok(s.qH <= 20, `${tag}: soru tek satır (${s.qH}px)`, s);
    L.ok(lang === 'en' ? /Akce, Pardons & Seals/.test(s.qtxt) : /Akçe, Af, Mühür/.test(s.qtxt), `${tag}: soru metni doğru dilde`, s.qtxt);
    const qb = await page.$eval('#ek-q', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await page.mouse.click(qb[0], qb[1]); await page.waitForTimeout(300);
    s = await st();
    L.ok(s.open && s.rows === 3 && s.exp === 'true', `${tag}: dokununca 3 satır açılır`, s);
    L.ok(lang === 'en' ? /Purchase only/.test(s.txt) && !/[çğışöü]/.test(s.txt.replace(/Akce/g, '')) : /Yalnız satın alınır/.test(s.txt), `${tag}: açıklama doğru dilde`, s.txt);
    L.ok(s.l >= 0 && s.r <= s.iw && s.sw <= s.iw, `${tag}: taşma yok`, s);
    // sekmeler hâlâ çalışıyor
    const tb = await page.$eval('#market-tabs .market-tab[data-tab="af"]', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await page.mouse.click(tb[0], tb[1]); await page.waitForTimeout(400);
    L.ok(await page.evaluate(() => document.querySelector('#market-tabs .market-tab[data-tab="af"]').classList.contains('on')), `${tag}: AF sekmesine geçilebiliyor`);
    await page.evaluate(() => { document.getElementById('akce-screen').scrollTop = 0; });
    const qb2 = await page.$eval('#ek-q', e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await page.mouse.click(qb2[0], qb2[1]); await page.waitForTimeout(300);
    s = await st();
    L.ok(!s.open && s.exp === 'false', `${tag}: ikinci dokunuş kapatır`, s);
    await page.screenshot({ path: `/tmp/claude-501/ek_${engine}_${lang}_${w}.png` });
    L.ok(errs.length === 0, `${tag}: sayfa hatası yok`, errs);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
