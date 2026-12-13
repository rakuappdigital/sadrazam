// "Divan'ın İnsanları" açıklaması (ilk ilişki kademesi değişimi) açık pencerenin ÜSTÜNE açılmamalı (13 Aralık 2026).
// Eskiden yılın son kararı kademeyi değiştirince 0,9 sn sonra Yıl Sonu / Hüküm Fermanı özetinin üstüne açılıp
// düğmeleri örtüyordu (t_sa'da yakalandı). node t_reltip.js [engine] [port]
const L = require('./lib.js');
const engine = process.argv[2] || 'chromium', port = +(process.argv[3] || 8791);
(async () => {
  for (const blocker of ['yil-sonu', 'free-limit-overlay']) {
    const { browser, page, errs } = await L.open({ engine, port, ls: { sadrazam_lang: 'tr', sadrazam_tutorial_done: '1', sadrazam_games_played: '3' } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await L.begin(page);
    for (let i = 0; i < 30 && await G(() => _ysModalOpen() || !!document.querySelector('.info-panel-overlay, #coach-overlay')); i++) { await L.step(page); await page.waitForTimeout(500); }
    await G((id) => { localStorage.removeItem('sadrazam_rel_tip'); document.querySelectorAll('.info-panel-overlay').forEach(e => e.remove()); const d = document.createElement('div'); d.id = id; d.style.cssText = 'position:fixed;inset:0;z-index:500;background:rgba(0,0,0,.5)'; document.body.appendChild(d); _maybeRelTip(); }, blocker);
    await page.waitForTimeout(2600);
    const during = await G(() => ({ panel: !!document.querySelector('.info-panel-overlay'), key: localStorage.getItem('sadrazam_rel_tip') }));
    L.ok(!during.panel, `${blocker} açıkken açıklama penceresi açılmadı`, during);
    await G((id) => document.getElementById(id).remove(), blocker);
    await page.waitForTimeout(1800);
    const after = await G(() => ({ panel: !!document.querySelector('.info-panel-overlay'), key: localStorage.getItem('sadrazam_rel_tip') }));
    L.ok(after.panel && after.key === '1', `${blocker} kapanınca açıklama geldi ve bir kez işaretlendi`, after);
    L.ok(errs.length === 0, 'sayfa hatası yok', errs);
    await browser.close();
  }
  // Oyun biterse gösterilmez, işaret yazılmaz
  {
    const { browser, page, errs } = await L.open({ engine, port, ls: { sadrazam_lang: 'tr', sadrazam_tutorial_done: '1', sadrazam_games_played: '3' } });
    const G = (f, ...a) => page.evaluate(f, ...a);
    await L.begin(page);
    await G(() => { localStorage.removeItem('sadrazam_rel_tip'); const d = document.createElement('div'); d.id = 'yil-sonu'; document.body.appendChild(d); _maybeRelTip(); });
    await page.waitForTimeout(1500);
    await G(() => { isGameOver = true; document.getElementById('yil-sonu').remove(); });
    await page.waitForTimeout(1800);
    const r = await G(() => ({ panel: !!document.querySelector('.info-panel-overlay'), key: localStorage.getItem('sadrazam_rel_tip') }));
    L.ok(!r.panel && r.key !== '1', 'oyun bittiyse açıklama gösterilmedi, sonraya kaldı', r);
    await browser.close();
  }
  process.exit(L.sum() ? 1 : 0);
})();
