// sessiz Playwright sarmalayıcısı
const { chromium } = require('/Users/mac/Projects/simsar-emlak/node_modules/playwright');
exports.open = async (opts = {}) => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...(opts.video ? { recordVideo: { dir: opts.video, size: { width: 390, height: 844 } } } : {}) });
  await ctx.route(/telemetrydeck/, r => r.abort());
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.addInitScript((ls) => {
    try { for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); } catch (e) {}
  }, Object.assign({ sadrazam_sfx: 'off', sadrazam_music: 'off' }, opts.ls || {}));
  await page.goto('http://localhost:8791/index.html');
  return { browser, ctx, page, errs };
};
