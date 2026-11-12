const { enter, play, queueNormal, settle } = require('./harness.js');
const { execFileSync } = require('child_process');
const fs = require('fs');
const FF = process.env.HOME + '/Library/Caches/ms-playwright/ffmpeg-1013/ffmpeg-mac';
const V = process.argv[2];
(async () => {
  const dir = 'vid_' + V; fs.rmSync(dir, { recursive: true, force: true });
  const t0 = Date.now();
  const { browser, ctx, page, errs } = await enter({ video: dir });
  await play(page, 6);
  await queueNormal(page, 5); await play(page, 1); await settle(page);
  await page.evaluate((V) => {
    const card = document.getElementById('card');
    const mk = (dir) => {
      const s = document.createElement('div'); const side = dir === 'right' ? 'l' : 'r'; // damga, sürüklenen yönün tersindeki köşede
      if (V === 'wax') { s.className = 'km-stamp km-wax ' + side; s.innerHTML = `<img src="assets/icons/item-muhur-klasik.png"><b>${dir === 'right' ? 'OLUR' : 'OLMAZ'}</b>`; }
      else { s.className = 'km-stamp km-ink ' + side; s.innerHTML = `<img src="assets/tugra/tugra-kanuni.png"><span>${dir === 'right' ? 'BUYRULDU' : 'REDDOLUNDU'}</span>`; if (dir !== 'right') s.style.fontSize = '14px'; }
      s.classList.remove('l', 'r'); s.classList.add(dir === 'right' ? 'l' : 'r'); s.classList.add(dir === 'right' ? 'ok' : 'no');
      if (V === 'ink') { s.style.color = dir === 'right' ? '#1d5a2c' : '#8a1717'; }
      if (V === 'wax') { s.querySelector('b').style.color = dir === 'right' ? '#8fe0a0' : '#ff9a8a'; }
      s.style.setProperty('--r', (dir === 'right' ? -12 : 12) + 'deg'); s.style.transform = `rotate(${dir === 'right' ? -12 : 12}deg)`;
      document.body.appendChild(s); return s;
    };
    let cur = null, curDir = null, lastX = null;
    const loop = () => {
      const r = card.getBoundingClientRect(); const dx = (r.left + r.width / 2) - innerWidth / 2;
      if (V === 'dust') {
        if (lastX !== null && Math.abs(dx - lastX) > 1.2 && Math.abs(dx) > 14 && Math.abs(dx) < 420) {
          for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.className = 'km-dust'; const edge = dx > 0 ? r.left + 8 : r.right - 8;
            d.style.left = (edge + (Math.random() * 30 - 15)) + 'px'; d.style.top = (r.top + Math.random() * r.height) + 'px'; const sz = 3 + Math.random() * 5; d.style.width = d.style.height = sz + 'px';
            d.style.setProperty('--dx', ((dx > 0 ? -1 : 1) * (20 + Math.random() * 50)) + 'px'); d.style.setProperty('--dy', (Math.random() * 60 - 10) + 'px'); document.body.appendChild(d); setTimeout(() => d.remove(), 950); }
        }
      } else if (!window.__kmPressed) {
        const dir = dx > 18 ? 'right' : dx < -18 ? 'left' : null;
        if (dir !== curDir) { if (cur) cur.remove(); cur = dir ? mk(dir) : null; curDir = dir; }
        if (cur) cur.style.opacity = Math.min(1, (Math.abs(dx) - 18) / 45);
      }
      lastX = dx; requestAnimationFrame(loop);
    }; loop();
    const orig = flyOff;
    flyOff = function (dir) {
      if (V === 'dust' || !cur) return orig(dir);
      window.__kmPressed = true; cur.style.opacity = 1; cur.classList.add('km-press');
      const ring = document.createElement('div'); ring.className = 'km-ring'; ring.classList.add(dir === 'right' ? 'ok' : 'no'); if (V === 'ink') ring.classList.add('inkr'); if (V === 'wax') ring.style.borderColor = 'rgba(196,52,43,.9)'; document.body.appendChild(ring);
      setTimeout(() => { orig(dir); const st = cur; if (st) { st.style.transition = 'opacity .45s ease .35s'; st.style.opacity = 0; } setTimeout(() => { document.querySelectorAll('.km-stamp,.km-ring').forEach(e => e.remove()); cur = null; curDir = null; window.__kmPressed = false; }, 900); }, 430);
    };
  }, V);
  const tStart = Date.now();
  const drag = async (dir) => {
    const s = dir === 'right' ? 1 : -1; const y = 430;
    await page.mouse.move(195, y); await page.mouse.down();
    for (let i = 1; i <= 30; i++) { await page.mouse.move(195 + s * i * 4.4, y + i * .2); await page.waitForTimeout(26); }
    await page.waitForTimeout(500); if (!drag.n) await page.screenshot({ path: 'out/_k2_' + V + '_a.png' }); await page.waitForTimeout(150); await page.mouse.up(); if (!drag.n) { await page.waitForTimeout(200); await page.screenshot({ path: 'out/_k2_' + V + '_b.png' }); } drag.n = 1;
  };
  await page.waitForTimeout(700);
  for (const d of ['right', 'left', 'right']) { await drag(d); await page.waitForTimeout(3600); }
  const tEnd = Date.now();
  const cp = await page.evaluate(() => cardsPlayed);
  const vp = await page.video().path();
  await ctx.close(); await browser.close();
  const ss = ((tStart - t0) / 1000 - 0.2).toFixed(2), dur = ((tEnd - tStart) / 1000).toFixed(2);
  fs.copyFileSync(vp, 'out/k2_' + V + '.webm'); fs.writeFileSync('out/k2_' + V + '.json', JSON.stringify({ ss: +ss, dur: +dur }));
  console.log(V, 'cp', cp, 'ss', ss, 'dur', dur, fs.statSync('out/k2_' + V + '.webm').size, errs);
})();
