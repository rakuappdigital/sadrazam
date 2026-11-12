const { open } = require('./pw.js');
const fs = require('fs');
const CSS = fs.readFileSync(__dirname + '/proto.css', 'utf8');
exports.CSS = CSS;
exports.enter = async (opts = {}) => {
  const o = await open(opts);
  const { page } = o;
  await page.waitForTimeout(8500);
  await page.evaluate(() => { try { localStorage.setItem('sadrazam_coach', JSON.stringify(Object.keys(COACH_TIPS))); } catch (e) {} });
  await page.addStyleTag({ content: CSS });
  await page.click('#btn-play');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 14; i++) {
    const b = await page.$('#culus-overlay button');
    if (b && await b.isVisible()) { await b.click().catch(() => {}); await page.waitForTimeout(900); break; }
    await page.mouse.click(195, 500); await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1500);
  return o;
};
exports.play = async (page, n) => {
  for (let i = 0; i < n; i++) {
    await page.evaluate(() => {
      document.querySelectorAll('#ferman-overlay button, .ip-box button').forEach(b => { try { b.click(); } catch (e) {} });
      try { if (!isAnimating && currentCard) decide(Math.random() < .5 ? 'left' : 'right'); } catch (e) {}
    });
    await page.waitForTimeout(650);
  }
};
// sıradaki kart(lar) sade karar kartı olsun
exports.queueNormal = (page, n = 1) => page.evaluate((n) => {
  const pool = allCards.filter(c => !c.type && !c.arz && !c.era && !c.oteki && c.character !== '1-sultan' && (c.min_year || 1) <= 1 && !(c.required_flags || []).length && (c.weight || 0) > 1 && !c.knot_of && c.text.length < 150);
  const pick = []; const seen = new Set();
  for (const c of pool) { if (seen.has(c.character)) continue; seen.add(c.character); pick.push(c); }
  const start = window.__qi || 0; window.__qi = start + n;
  for (let i = n - 1; i >= 0; i--) forcedQueue.unshift(pick[(start + i) % pick.length]);
  return pick.length;
}, n);
exports.settle = async (page) => { for (let i = 0; i < 12; i++) { const ok = await page.evaluate(() => !isAnimating && currentCard && !currentCard.type && !document.querySelector('#card-back.flip')); if (ok) break; await page.waitForTimeout(400); } await page.waitForTimeout(2300); };
