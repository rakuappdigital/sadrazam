const { enter, play, queueNormal, settle } = require('./harness.js');
(async () => {
  const { browser, page, errs } = await enter();
  await play(page, 8);
  await page.evaluate(() => { stats.saray = 71; stats['yeniçeri'] = 38; stats.ulema = 56; stats.hazine = 44; updateStatUI(); });
  await queueNormal(page, 1); await play(page, 1); await settle(page);
  const shot = async (n) => { await page.waitForTimeout(350); await page.screenshot({ path: 'out/' + n + '.png' }); };
  const G = (f, ...a) => page.evaluate(f, ...a);
  await shot('cur_game');
  // K1
  for (const k of ['cini', 'sedef', 'lal']) { await G(k => document.getElementById('game').classList.add('bar-' + k), k); await shot('k1_' + k); await G(k => document.getElementById('game').classList.remove('bar-' + k), k); }
  // K3
  await G(() => { const g = document.getElementById('game');
    const m = document.createElement('div'); m.className = 'kf-medal'; m.id = 'kfm'; m.innerHTML = '<img src="assets/icons/item-kaftan-zumrut.png">';
    document.getElementById('header-row').appendChild(m); g.classList.add('kf-a'); });
  await shot('k3_a');
  await G(() => { const g = document.getElementById('game'); g.classList.remove('kf-a'); const m = document.getElementById('kfm'); g.appendChild(m); const t = document.createElement('div'); t.className = 'kf-tag'; t.id = 'kft'; t.innerHTML = 'ZÜMRÜT KAFTAN<i>+3 Sultan sabrı</i>'; g.appendChild(t); g.classList.add('kf-b'); });
  await shot('k3_b');
  await G(() => { const g = document.getElementById('game'); g.classList.remove('kf-b'); document.getElementById('kfm').remove(); document.getElementById('kft').remove();
    const i = document.createElement('img'); i.className = 'kfc'; i.src = 'assets/icons/item-kaftan-zumrut.png'; document.querySelector('#card-back .cb-medal').appendChild(i); g.classList.add('kf-c'); });
  await shot('k3_c');
  await G(() => { document.getElementById('game').classList.remove('kf-c'); document.querySelector('#card-back img.kfc').remove(); });
  await page.waitForTimeout(2600);
  // D — mevcut uyarı + 3 öneri
  const fav = await G(() => { const l = _favOf(currentCard.left_effects), r = _favOf(currentCard.right_effects); return { l, r, id: currentCard.id }; });
  console.log('fav', JSON.stringify(fav));
  const f = fav.r || fav.l, side = fav.r ? 'right' : 'left';
  await G((f) => { _favHist = [f, null, f]; _favMark(f); _showCurseWhisper(f); }, f);
  await page.waitForTimeout(700); await shot('cur_fav');
  await page.waitForTimeout(4500);
  await G((f) => { _favMark(null); document.querySelectorAll('#stats-bar .stat').forEach(s => { const k = Object.keys(FAV_BAR).find(k => FAV_BAR[k] === s.dataset.stat); const p = document.createElement('div'); p.className = 'fv-pips' + (k === f ? ' hot' : ''); const n = k === f ? 2 : (k === 'hazine' ? 1 : 0); p.innerHTML = [0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); s.appendChild(p); }); }, f);
  await shot('d_a');
  await G(() => document.querySelectorAll('.fv-pips').forEach(e => e.remove()));
  const nameOf = { saray: 'SARAY', 'yeniçeri': 'ORDU', ulema: 'ULEMA', hazine: 'HAZİNE' };
  await G(([f, nm]) => { const c = document.createElement('div'); c.className = 'fv-chip'; c.id = 'fvc'; c.innerHTML = `<span class="sc"><i></i><i></i></span><span>TERAZİ · <b>${nm}</b> 2 / 3</span>`; document.getElementById('header-row').appendChild(c); }, [f, nameOf[f]]);
  await shot('d_b');
  await G(() => { document.getElementById('fvc').remove(); });
  await G((side) => { const r = document.getElementById('swipe-hint-' + side).getBoundingClientRect(); const w = document.createElement('div'); w.className = 'fv-tabwarn'; w.id = 'fvw'; w.style.left = (r.left + r.width / 2) + 'px'; w.style.top = (r.top + 16) + 'px'; w.innerHTML = '<div class="cr"></div><span>DİVAN BÖLÜNÜR</span>'; document.body.appendChild(w); }, side);
  await shot('d_c');
  await G(() => document.getElementById('fvw').remove());
  // S — mevcut duvar + 3 öneri
  await G(() => { year = 2; showFreeLimitPopup(); }); await page.waitForTimeout(800); await shot('cur_wall');
  const box = (html) => G((html) => { const o = document.getElementById('free-limit-overlay'); o.classList.add('sx'); o.querySelector('#paywall-declined-box').innerHTML = html; }, html);
  const seal = `<div id="paywall-declined-ornament"><div class="ferman ferman-sm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4 17.5h16M5 17.5 4 9l5 3.5L12 6l3 6.5L20 9l-1 8.5"/></svg></div></div>`;
  await box(`<div class="sx-kick">KANUNÎ SULTAN SÜLEYMAN · 2 YIL</div>
    <div id="paywall-declined-title" style="font-size:24px">DENGECİ VEZİR</div>
    <div class="sx-stats"><div><b>48</b>KARAR</div><div><b>2 / 2</b>FERMAN</div><div><b>1</b>DÜĞÜM</div><div><b>3</b>KAYIRMA</div></div>
    <div class="sx-vk"><h5>VAKAYİNAME'DEN</h5><p>Yeniçeri ocağına disiplin getirdi; ağalar homurdandı.</p><p>Belgrad seferine hazinesi dolu çıktı, kale düştü.</p><p>Matrakçı'nın talimine izin verdi; ordu ona borçlu kaldı.</p></div>
    <div class="sx-rew"><span>+1 MÜHÜR</span><span>+3 AKÇE</span><span>YAVUZ AÇILDI</span></div>
    <button class="free-limit-primary">YENİ SALTANAT</button>
    <button class="free-limit-secondary">Tam Sürüm · 3. yıldan devam et</button>`);
  await shot('s_a');
  await box(`${seal}<div id="paywall-declined-title">HÜKÜM YARIM KALDI</div><div id="paywall-declined-divider"></div>
    <div class="sx-sub">Verdiğin üç kararın sonucu 3. yılda Divan'a dönecek.</div>
    <div class="sx-cards">
      <div class="sx-c"><div class="bk"><b>6</b></div><em>YENİÇERİ AĞASI</em><small>6 kart sonra</small></div>
      <div class="sx-c"><div class="bk"><b>11</b></div><em>CENEVİZ PODESTASI</em><small>11 kart sonra</small></div>
      <div class="sx-c"><div class="bk"><b>?</b></div><em>RAKİP VEZİR</em><small>bir gece vakti</small></div>
    </div>
    <button class="free-limit-primary">TAM SÜRÜMÜ AÇ · MÜHÜRLERİ KIR</button>
    <button class="free-limit-secondary">Saltanatı Bitir · vakayinameni gör</button>`);
  await shot('s_b');
  await box(`<img class="sx-tugra" src="assets/tugra/tugra-kanuni.png"><div class="sx-kick">HATT-I HÜMAYUN</div>
    <div id="paywall-declined-title">BİR YIL DAHA</div><div id="paywall-declined-divider"></div>
    <div class="sx-sub">“İki fermanımı da yerine getirdin. Mührü bir yıl daha taşı.”<br>Bu saltanata mahsus, 3. yıl Sultan'ın lütfudur.</div>
    <div class="sx-stats"><div><b>2 / 2</b>FERMAN TAMAM</div><div><b>+24</b>KART</div><div><b>1 KEZ</b>SALTANAT BAŞINA</div></div>
    <button class="free-limit-primary">3. YILA BAŞLA</button>
    <button class="free-limit-secondary">Tam Sürüm · süre sınırı olmasın</button>
    <button class="sx-ghost">Saltanatı bitir</button>`);
  await shot('s_c');
  await G(() => document.getElementById('free-limit-overlay').remove());
  // G-A
  await G(() => showDailyGift()); await page.waitForTimeout(700); await shot('cur_gift');
  await G(() => { const c = document.getElementById('dg-claim'); c.textContent = 'HEDİYENİ AL · +1 AKÇE'; const d = document.createElement('button'); d.className = 'dg-dbl'; d.textContent = 'REKLAM İZLE · İKİYE KATLA (+2)'; c.insertAdjacentElement('afterend', d); document.querySelector('.dg-sub').textContent = "Divan'a her gün uğradıkça hediye büyür; 7. gün 5 akçe. Hediye senindir; reklam izlersen ikiye katlanır."; });
  await shot('g_a');
  console.log('errs', errs);
  await browser.close();
})();
