const { open } = require('./pw.js'); const { CSS } = require('./harness.js');
(async () => {
  const { browser, page, errs } = await open({ ls: { sadrazam_tutorial_done: '1', sadrazam_games_played: '2', sadrazam_akce: '3' } });
  await page.waitForTimeout(8800); await page.addStyleTag({ content: CSS });
  await page.screenshot({ path: 'out/cur_menu.png' });
  const anchor = await page.evaluate(() => { const t = document.getElementById('progress-trigger'); let e = t; while (e.parentElement && e.parentElement.children.length < 3) e = e.parentElement; return (e.id || e.className) + ' <- ' + (e.parentElement.id || e.parentElement.className); });
  console.log(anchor);
  const ins = (html) => page.evaluate((html) => { document.getElementById('gx')?.remove(); const t = document.getElementById('progress-trigger'); let e = t; while (e.parentElement && e.parentElement.children.length < 3) e = e.parentElement; const d = document.createElement('div'); d.id = 'gx'; d.innerHTML = html; e.insertAdjacentElement('beforebegin', d); }, html);
  await ins(`<div class="gx-band"><div class="sl">G</div><div class="tx"><div class="k">GÜNÜN FERMANI · 14 SA KALDI</div><div class="t">Hazineyi 60'ın üstünde tutarak 1. yılı bitir</div><div class="s">Herkese aynı deste · ödül 2 akçe + 1 mühür</div></div><div class="go">OYNA</div></div>`);
  await page.waitForTimeout(400); await page.screenshot({ path: 'out/g_b.png' });
  await ins(`<div class="gx-week"><div class="hd"><span>DİVAN HEDİYESİ · 3. GÜN</span><i>bugün +2 akçe · dokun, al</i></div><div class="dg-seals">${[1,1,2,2,3,4,5].map((a, i) => `<div class="dg-seal${i < 2 ? ' done' : ''}${i === 2 ? ' today' : ''}${i === 6 ? ' last' : ''}"><span class="dg-amt">+${a}</span><span class="dg-day">Gün ${i + 1}</span></div>`).join('')}</div></div>`);
  await page.waitForTimeout(400); await page.screenshot({ path: 'out/g_c.png' });
  console.log(errs); await browser.close();
})();
