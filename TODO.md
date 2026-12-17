# Sadrazam — TODO

## ⏭ SONRAKİ OTURUM BURADAN BAŞLA (17 Aralık 2026)
Canlı App Store: 1.8 (58). Aşağıdakilerin HEPSİ commit'li + push'lu + sdgame'de canlı, **build ALINMADI**, App Store'a gönderilmedi.

### Yapıldı (14–17 Aralık) — kullanıcı istekleri
- [x] **İlk açılış geçişleri** (da1316f): Raku logosu → sahneler → dil seçimi → çizgi roman arasında ana menünün ~0,4 sn görünmesi giderildi (4 yer).
- [x] **Eğitimi atla/izle netliği** (da1316f): romanda "Hikâyeyi atla ›", son karede EĞİTİME BAŞLA / "Eğitimi atla, oyuna başla",
      odada "DİVAN KÂTİBİ · DERS n/8" + sağda "Eğitimi atla ›"; 6. derste vazgeçince Market düğmesi artık kaybolmuyor. t_talim F/G/H.
- [x] **Yıl çubuğu kaldırıldı** (f9f35f7, kullanıcı seçimi C — "kalan süre olduğu anlaşılmıyor"). 18. kart bildirimi duruyor.
- [x] **Başlık kesilmesi** (f9f35f7): `_fitYearLabel` Range ölçümü; 320'de EN 3 ay "…" ile kesiliyordu → 0. Test t_baslik.
- [x] **Menü düğmesi mum mühür** (d3558e9, kullanıcı seçimi 2): sağ köşede kaftanın aynası, bordo + altın halka. Test t_mm 60/60 iki motor;
      t_geo: kart/barlar/eşyalar eskisiyle birebir. Sayfa https://claude.ai/artifact/7RciizrSmPqWNadQ5PBoSD
- [x] Test altyapısı: lib.js açılış sahnesini bekliyor (`L.splashGone`), sayfa hatasında yığın yazıyor; 7 testte sabit bekleme sertleştirildi.

### Bekleyen — sonraki oturumda
- [ ] **Build kararı (kullanıcı):** sonraki sürüm = `_fitCard` + Hattat Kaftanı + yukarıdaki 5 madde. Ramazan Hikâyesi 8 Şubat 2027'de
      başlıyor → ondan önce yayında olmalı. Build öncesi ZORUNLU: `tools/test_hepsi.sh` TAM (Chromium+WebKit, ~30 dk) — bugünkü
      değişiklikler için yalnız hızlı paket + ilgili WebKit testleri koşuldu, TAM paket koşulmadı. Sonra denge.py, surum.sh, §2 akışı.
- [ ] **TestFlight'ta kullanıcı kontrolü:** mum mühür düğmesi gerçek iPhone'da (çentik/güvenli alan) kaftanla aynı hizada mı; ilk açılışta
      menü sızıntısı yok mu (simülatörde temiz kurulum: uninstall + `simctl keychain reset`).
- [ ] (İsteğe bağlı temizlik) style.css'te kullanılmayan `#year-prog` kuralları duruyor — zararsız, silinebilir.
- [ ] Test notu: makine yüklüyken (paralel test) tarayıcı 180 sn'de açılamayıp TimeoutError veriyor (t_nuxy1) — tek başına 39/39.
      Kabuk zsh: döngüde `node $t` ile "t_x.js webkit" BÖLÜNMEZ → `bash -c` kullan (16 Aralık'ta bu yüzden WebKit turu boşa koştu).

## ⏭ Sonraki sürüm (1.8'den sonra commit'li, build ALINMADI)
- [x] `_fitCard` kart taşma düzeltmesi (87f40ab) · [x] Hattat Kaftanı AÇIK + kullanıcı görseli (da9c2cc) — sdgame'de canlı
- [ ] Ramazan 8 Şubat 2027'de başlıyor → bu sürüm ondan önce yayında olmalı (kullanıcı build kararı verecek)
- [x] Hoşgeldin Kesesi ABD $0,99 → $3,99 (14 Aralık; TR ₺44,99 aynı; yedek scratchpad yedek3_6817474580.json)
- [ ] SONRA KONUŞULACAK (kullanıcı ertelendi, 14 Aralık): Tam Sürüm $2,99→$3,99?, TR fiyatları ABD'nin ~1/3'ü, $19,99 büyük kese?
- [ ] Simge sorusu: kullanıcıdan ASC Analytics dönüşüm oranı (görünme→sayfa→indirme) 3 dönem için bekleniyor
- [ ] 1.8 TelemetryDeck raporları: kullanıcı konuları söyleyecek

## 🔲 Öneriler 2. tur — BUILD 58'DEN ÖNCE (kullanıcı seçimi 13 Aralık 2026; sayfa oneriler2, db secim/oneriler1212)
Seçim: GF-F MS-F SD-D EK-F DP-F PY-A CP-B FX-B AL-B YZ-B + GL-B (açıklama metinleri onaylandı). Kullanıcı: "çok dikkatli uygula, hata yapma, her durumda testleri uygula".
- [x] GF-F Günün Fermanı: menüde alttan bakan kart → alttan sayfa; BİLDİRİMDEN gelince GF-E saray ulağı (gunferman.js, CLAUDE.md §3t). t_gf 44/44 Chromium TR + WebKit EN, t_geo 0 fark
- [x] GL-B güç barlarında (i) açıklaması (onaylı TR/EN metinler) — t_gl 48/48 dört kombinasyon, t_geo 0 fark
- [x] SD-D Görünüm: Sade / Ayrıntılı ayarı (bugünkü oyuncu Ayrıntılı, yeni oyuncu Sade başlar; sayılar barın altında sağda — etikete 320'de sığmıyordu) — t_sd 46/46 iki motor
- [x] EK-F Market'te "Akçe, Af, Mühür ne işe yarar ⓘ" açılır satır (EN: "What are Akce, Pardons & Seals?") — t_ek 20/20
- [x] CP-B halkalı rozetler: TR F/D/A, EN D/E/P (oyunda Ramazan sayacı yok → R yerine Dönem sayacı); dokununca ayrıntı hemen (_notifyTap) — t_cp 42/42, t_geo 0 fark
- [x] FX-B karar anında barlarda hayalet dilim (yalnız decide; hareketi azaltta yok) — t_fx 12/12 iki motor
- [x] AL-B menü altınını kıs (yalnız ana menü; hazır HEDİYE parlak kalır) — t_menu 56/56 iki motor; sürüm yazısı artık ferman mührünün üstünde
- [x] YZ-B 320px'te portre yüze odaklı + yazı 14,5px (portre yüksekliği aynı — taslaktaki 26vh barları ekrandan taşırıyordu) — t_yz eski sürümle ±1px aynı
- [x] Kart taşması DÜZELTİLDİ (14 Aralık, 87f40ab): `_fitCard` — 695 kart × 320/375/390 × TR/EN × iki motor 0 taşma, t_fit
- [x] PY-A ölüm sahnesiyle paylaşım kartı (1080×1920, paylaşım menüsünde ilk seçenek) — t_py 47/47 Chromium TR + WebKit EN
- [x] DP-F gerçek takvimli dönem hikâyesi (donem.js, Ramazan 2027, 6 bölüm; ödül artık Hattat Kaftanı — kullanıcı onayı + görseli, da9c2cc, t_hattat) — t_dp iki motor
- [x] Düzeltilen hatalar: ilişki ipucu Hüküm Fermanı özetinin üstüne açılıyordu (t_reltip); eyalet/dönüm penceresi Yıl Sonu ile aynı anda açılıp menüde OYNA'yı örtüyordu (t_eyalet); lib.js otomatik oyuncu #sd-echo'ya basmıyor
- [x] MS-F 17 dilde mağaza görselleri (çevrili başlıklarla) → ASC (17 dil × 5 iPhone + 5 iPad, ASC'den sayıldı)
- [x] test_hepsi tam (59 test, tek kırmızı t_go test hatasıydı → düzeltildi, yeniden yeşil), denge.py, node --check, sync; What's New 17 dil ASC'de
- [x] 1.8 (build 58) İNCELEMEDE (13 Aralık 2026 10:29, gönderim a2d504fc): sürüm + af10/af25/af60. akce30start yanlışlıkla ilk gönderime girmişti → kullanıcı geri çekip yalnız Af paketleriyle yeniden gönderdi (akce30start READY_TO_SUBMIT'e döndü; kodda yok, ASLA seçilmemeli)
- [x] 1.8 ONAYLANDI, READY_FOR_SALE (14 Aralık kontrol); af10/25/60 APPROVED

## 🔲 Çaylaklık öğreticisi — BUILD 58'DEN ÖNCE (kullanıcı, 10 Aralık 2026) · sayfa https://claude.ai/artifact/R6t4XPD6om9r5HirT8zzGW
- Seçim: HK-2 Boş Kalan Koltuk · ÇK-A Kâtip'in Talimi · RG-B Kâtip konuşuyor · UH-A Market'ten hediye
- Kullanıcı kuralları: açılıştaki 4 görsel AYNEN; dil seçimi → çizgi roman (4 tek görsellik kare) → 8 kartlık Talim → mühür → ilk saltanat;
  yalnız yeni oyuncuya, TEK KEZ; gerçek oyuna etki YOK; Usturlap hediyesi tek seferlik, hatasız;
  hikâyede GERÇEK İSİM VE TARİH YOK (padişah yüzü görünmez); kâtip yönlendirir; bir kartta bilerek yanlış seçtirip sonucu gösterir
- 11 Aralık kararları: "Paşam" kalır (kâtip ilk selamda "Devletlü efendim, Paşam"); 4 çizgi roman görseli HAZIR (~/Desktop/sadrazam/1-4.png);
  MÜZİK: ~/Desktop/sadrazam/sadrazam.mp3 (muzik7.mp3 DEĞİL) → talim boyunca TEK parça, çizgi roman başında fade-in, mühür töreninde fade-out,
  talimde ayar/menü yok → HER ZAMAN çalar; aynı parça ana menü listesine de eklenir. Talimde tarih başlığı/menü/kar yok.
  8 kart: oyundakine benzer biçim ama OYUNDA OLMAYAN, bir daha görülmeyecek yeni kartlar (+ yeni çizimler)
- [x] İkinci tur seçildi: AT-A Mum ışığı odası · AL-B Kâtibe söyle · SD-A Selefin defteri (baştan sona)
- [x] Selefin kararı notu: SN-A Parşömen şerh
- [x] 8 kart + 8 portre (~/Desktop/ogreti) + 4 çizgi roman karesi + sadrazam.mp3 → talim.js uygulandı (CLAUDE.md §3s), t_talim 51/51 iki motorda
- [ ] Sıradaki: Talim'e özel 8 kartın metinleri (TR/EN) — kullanıcıyla birlikte
- [ ] 4 çizim: kullanıcı üretecek (tarifler sayfada)
- [x] Kodlama + testler (Chromium/WebKit, TR/EN, 320px, yarıda kapatma, istatistiğe yazmama)
- [ ] Build 58 → TestFlight; kullanıcı kontrol edip incelemeye KENDİSİ gönderecek (11 Aralık)
- [ ] Sonra: "yeni ikon indirmeleri düşürdü mü?" sorusunu yanıtla (kullanıcı istedi, işler bitince)

## 🔲 Af Fermanı (pass) — kullanıcı seçti: İ-A Ö-B AM-B MK-A F-B KF-B (9 Aralık 2026) — 1.7.6'da çıkacak
- [x] İ-A ad: "Af Fermanı" / EN "Royal Pardon", kısa AF
- [x] Ö-B ölüm ekranı: İkinci Şans'ta parşömen kart + MÜHÜRLE; reklam/akçe yolları aynen
- [x] Ö-B Af 0 iken: karta dokununca Market AF sekmesi açılır (kullanıcı notu); alıp dönünce kart MÜHÜRLE olur
- [x] AM-B menü: cüzdanda "2 AF | 7 AKÇE +"; hiç Af yoksa AF bölümü gizli; dokununca Market AF sekmesi
- [x] MK-A market: 4. sekme AF, 3 satır, ortadaki EN ÇOK SEÇİLEN
- [x] F-B fiyat: 10 Af ₺19,99 · 25 Af ₺39,99 · 60 Af ₺69,99 (ABD $1,49/$2,99/$4,99); İkinci Şans 3 akçe aynen
- [x] KF-B kozmetik ×1,5: 3→5, 5→8, 8→12, 12→18, 15→22, 18→25 (eşyalar değişmez)
- [x] Satın alma kaydı + yedek (vault) Af için de; çift sayma yok, silip kurunca geri gelir
- [x] EN metinler, ölçüm olayları
- [x] ASC: af10/af25/af60 tüketilebilir ürünler, fiyat, ülkeler, inceleme görüntüsü
- [ ] Testler: yeni t_af (Chromium+WebKit, 320px, Af 0/1/çok), tam paket, simülatör
- Kullanıcı: "yeni her şeyi test et önce, hata istemiyorum"
- [ ] 10 Aralık kullanıcı: Af 1.7.5'e GİRSİN → tam paket yeşil olunca build 58 (güncel kod), 1.7.5'e 57 yerine 58 bağla;
      incelemeye gönderimde af10/af25/af60 + akce200 dahil (fullnoads/akce30start HARİÇ) — göndermeden önce kullanıcı onayı
- [x] RevenueCat'e af10/af25/af60 kullanıcı tarafından import edildi (10 Aralık); Apple onayından sonra aktifleşecek

## ⏳ 9 Aralık 2026 — durum
- **1.7.5 (57)** ASC'ye yüklendi, VALID, 1.7.5 sürümüne bağlandı. İncelemeye GÖNDERİLMEDİ — kullanıcı onayı bekleniyor
  (200 akçe IAP APPROVED; fullnoads/akce30start gönderilmeyecek).
- **Yurt dışı akçe fiyatları düzeltildi (ASC, canlı):** 10/20/50/100/200 akçe taban ülke USA; ABD $0,99/1,49/2,99/4,99/7,99,
  TR aynen ₺9,99/17,99/39,99/59,99/99,99. Otomatik çeviride merdiveni bozan 20/50/100 paketleri 74/10/30 ülkede elle
  sabitlendi; 175 ülkenin hepsinde "her paket öncekinden pahalı, akçe başına ucuz" doğrulandı. Yedekler scratchpad asc/yedek2_*.json.
- **Af Fermanı (pass) önerisi** sunuldu: https://claude.ai/artifact/6itBvF5zt6aTAcSmkjpoR2 — kodlar İ/Ö/AM/MK/F/KF;
  kullanıcı seçimi bekleniyor. Yeni IAP olduğu için 1.7.6'da çıkmalı. Kozmetik fiyatları 2 Aralık'ta bir kez artırılmıştı.

## ✅ TAMAMLANDI — Akçe fiyat güncellemeleri (2 Aralık 2026)

**ASC (App Store Connect, canlı):**
- 200 akçe paketi: TR fiyatı ₺129,99 → **₺99,99** (iki 100'lük paketten daha pahalıydı, düzeltildi),
  WAITING_FOR_REVIEW'a gönderildi.
- USD fiyatları güncellendi: 10 akçe $0,99 (aynı) · 20 akçe **$1,49** · 50 akçe **$2,49** ·
  100 akçe **$4,99** · 200 akçe **$8,49**. TR fiyatları (10/20/50/100) dokunulmadı.

**Oyun içi akçe fiyatları (`game.js`, `www/` ve `ios/App/App/public/` senkron):**
- Eşyalar: Kum Saati 3→**5**, Mühürlü Zarf 3→**5**, Usturlap/Mehter Kösü/Lale Soğanı 5→**7**.
- Giriş kozmetikleri (6→**8**): Çini Çerçeve (9 desen), Divan Kedisi, Altın Toz, Kişisel Mühür
  klasik/bronz/baskı.
- Premium kozmetikler (8-9→**12**): Hünkâr Kaftan, Sedef Kakma Barlar, Mücevherli Mühür.
- Dokunulmadı (bilerek): Divan Odaları (12-18), Kaftan Zümrüt/Lacivert, Hattat Kalemi (3), Padişah
  Tuğraları (5) — 5 akçe'de kaldı.

## 🔲 SIRADAKİ — 5 maddelik derin analiz + öneri paketi (2 Aralık 2026, kullanıcı onayladı, henüz KODLANMADI)

Kaynak sohbet: bu oturum. Kullanıcı sayfayı kapatıp yeni oturumda devam edecek — **yeni oturumda
önce bu bölümü oku**, aşağıdaki 5 maddeyi sıfırdan üretmeye gerek yok.

### 1. Terk noktası analizi — ✅ GÜNCELLENDİ 2 Aralık 2026 (TelemetryDeck MCP, 6 Eki–2 Ara)
Yöntem: yeni oyuncu = nux_first_card veya game_start n=1; d91a02 (geliştirici) hariç; "başka gün dönüş"
yalnız ≥2 günlük kohortta, D7 ≥8 günlükte. Canlı sürüm hâlâ **1.7.3** (1.7.4/1.7.5 olayı yok).
Betik: oturum scratchpad'i an.py (raw.json = groupBy day; dimensions {type:default} nesne, limit düz int).

**Huni (293 yeni oyuncu):** yıl 1 bitirdi 193 (%66) → yıl 2 bitirdi 125 (%43) → paywall 157 (%54)
→ Tam Sürüm **16 (%10)** · Saltanatı Bitir 45 · **hiçbir şey seçmeden çıktı 96 (%61)**.
Tam Sürüm'ün 16'sı da paywall'ı gördüğü GÜN aldı (10 oyun içi, 6 menü); hepsi TR. Diğer alımlar:
akçe100×4, akçe50×2, akçe20×1 (EN), akçe10×1.
**Dönüş:** başka gün dönen %17 (50/287) · D1 %10 · D7+ %6. Yıl 1'i bitirenler %22, bitirmeyenler %9.
12 Kasım sonrası kohort (66 kişi) daha kötü: başka gün %8, paywall sonrası dönüş 4/35.
**2. saltanat:** %18 (yıl 1 bitirenlerde %27).
**Bildirim izni:** yeni oyuncuların yalnız **55'ine (%19) soruldu**, evet 8 (%15).
**Yıl 1 terk kartı** (100 kişi; 53'ünde kesin konum app_hidden/game_over/favor'dan): 0-2: 4 · 3-6: 13 ·
**7-12: 18 (zirve)** · 13-18: 10 · 19-24: 8. Kalan 47'nin ~24'ü hiç kart verisi/yalnız ilk ipucu → çok erken
(ilk 1-3 kart). app_hidden iOS'ta arka plana geçerken çoğunlukla gönderilemiyor (veri boşluğu).
Yıl 1'de ölen yeni oyuncu yalnız 1 → terk ölüm değil, sıkılma/anlamama.
**EN oyuncular (34):** yıl 1 bitirme **%32** (TR %70), başka gün %9, Tam Sürüm 0 → EN ilk yıl ayrı sorun.
Sürüm kıyası yıl 1: 1.7.0 %55 → 1.7.1 %65 → 1.7.2 %66 → 1.7.3 %69 (yeni oyuncu deneyimi işe yaradı).

Güncellenmiş öncelik: (a) bildirim iznini ÇOK daha fazla kişiye sor (1. saltanat sonu + somut hediye) —
şu an %81'ine hiç sorulmuyor. Sebep kodda: `Notif.ask` yalnız saltanat bitip ana menüye dönünce
(game.js ~13773) ya da günlük hediye sonrası (notifications.js:303) çağrılıyor; paywall'da sessizce
çıkan %61 o menüyü hiç görmüyor → soru paywall ekranına/yıl 1 mührüne taşınmalı; (b) paywall'da %61 sessiz çıkış → üçüncü yumuşak seçenek; (c) yıl 1'de
7-12. kart çukuru + EN ilk yıl; (c) 6 Aralık: öneri sayfası https://claude.ai/artifact/89YSERaz2NLfbWmDiN3wEe "İlk Yılın Ortası" —
**seçim bekleniyor**. Bulgu: yeni oyuncunun ilk yılında 10–14. kartlarda dört yeni biçim üst üste (Tarih Düğümü 10,
Divan Oturumu 13 + aynı anda Tahkik ipucu, Sultan mektubu 14); terk zirvesi 7–12. Seçenekler: Ç-A sakin ilk yarı
(önerim; biçimler 14/18/23'e, Pargalı 2. yıla, NUX Divan Oturumu tanıdık karakterle) · Ç-B kâtip notu · Ç-C 12. kartta
yarım yıl +1 akçe + ilk kararın dönüşü. EN: çeviri eksik DEĞİL (560 kartın hepsi var); EN-A AD yılı + terim notu ·
EN-B ilk kâtip kartı sahne kurar (önerim) · EN-C önce ölç. Ayrıca: EN başlıkta ay+mevsim kesiliyor ("MUHARRAM 927 ·
WINT…") — düzeltilecek. Simülasyon betikleri oturum scratchpad nux2.js/copt.js. Yakın tekrar hatası bulundu ve
düzeltildi (38868d7).
(d) ✅ 2 Aralık: `last_exit` olayı eklendi
(her kararda cihaza yazılır, sonraki açılışta gönderilir; CLAUDE.md §3o). Aşağıdaki 12 Kasım notları tarihsel.

**(Eski, 12 Kasım)** Huni (219 oyuncu, 1.7.0-1.7.3): 156 yeni → 105 (%67) yıl 1 bitirdi → 89 yıl 2 bitirdi → 79 "Görev
Süreniz Doldu" gördü → 10 Tam Sürüm, 31 Saltanatı Bitir, **~42 (%53) hiçbir şey seçmeden çıktı**.
36 kişi aynı oturumda 2. saltanata başladı. **~%16 başka gün geri döndü (en büyük kayıp).**
Bildirim izni 6/44 (%13,6). Kozmetik 9 alım/5 kişi, kaftan/kalem/mühür SIFIR satış.

Öncelik sırasıyla öneriler:
1. **%84 geri dönmüyor** → bildirim izni isteme anını 1. saltanat BİTTİKTEN sonra somut bir
   teklifle sor ("yarın 2 akçe hediye bekliyor"); oyun kapanırken "yarın Divan'da seni bekleyen"
   cliffhanger ipucu bırak; 2+ gün dönmeyene kayıp-çerçeveli bildirim dene.
2. **Freemium duvarında %53 kayboluyor** → ikili zorunlu seçime (Tam Sürüm / Saltanatı Bitir)
   üçüncü yumuşak seçenek ekle ("yarın tekrar dene") — zaten planlanan S-A (Hüküm Fermanı) akışına
   dahil edilebilir.
3. **Yıl 1'de %33 terk** → TelemetryDeck'te "yılın kaçıncı kartında terk" dağılımını özellikle
   iste (bu veri 12 Kasım özetinde yok); ilk 24 kartta en az bir net "iyi karar verdin" anı
   garantile.
4. **Aynı oturumda 2. oyun oranı düşük (36/105)** → oyun sonu ekranına "bu saltanatta kazandığın"
   özeti + büyük "Yeni Saltanat" + altında "Marketi gez" linki.

~~Blocker: TelemetryDeck MCP~~ → 2 Aralık'ta çalıştı, analiz yukarıda güncellendi.

**Öneri sayfası (2 Aralık): https://claude.ai/artifact/QZSmvqdAqEHXqud7pFSkbc "Divan Kapısı"** — gerçek oyun
ekranlarıyla. Paywall 3. seçenek: P3-A reklamla bir yıl · P3-B 10 akçeyle bir yıl · P3-C mühürle, yarın ücretsiz
devam (önerim). Bildirim izni: B-A 5. kartta Sultan'ın hattı · B-B 1. yıl sonu töreninde satır içi "yarın 2 akçe"
(önerim) · B-C P3-C mühür açılınca. Ortak kural: "Şimdilik hayır" kalıcı olmasın (şu an notifications.js:156
ASKED=1 → bir daha asla sorulmuyor), en çok 2 kez daha farklı anda sor. **SEÇİM: P3-C B-B B-C — 2 Aralık UYGULANDI ve test edildi** (CLAUDE.md §3o; t_seal.js 41/41
Chromium+WebKit). 3 Aralık: commit `4eb228c` + sdgame-k7q2.vercel.app deploy (canlı dosyalar yerelle aynı). Push/build YOK;
1.7.5 build 56 bunu İÇERMİYOR (yeni build gerekir). Ekran betikleri: oturum scratchpad shot2.js/shot3.js
(lib.js + DOM enjeksiyonu, sunucu 8791).

### 2. Günlük geri dönüş fikirleri (benzer oyunlardan ilham)
İlham: Reigns, Fallen London, Slay the Spire (günlük sabit-tohum challenge), Marvel Snap, Duolingo
(streak), Clash Royale, Loop Hero/Darkest Dungeon, Township (async).
1. **"Divan Fermanı" günlük sabit senaryo** — her gün aynı saatte sıfırlanan, tüm oyuncularda aynı
   seed'li 12 kartlık saltanat, Game Center leaderboard'da o günün sıralaması. En güçlü, kanıtlanmış
   retention aracı (Slay the Spire "Daily Climb").
2. **"Vakayiname Bölümü" haftalık içerik damlatma** — her hafta 1 yeni kısa karakter arc'ı (3-5
   kart), o hafta sınırlı, sonra Defter'e kalıcı arşivlenir.
3. **"Kırk Gün Sadrazamı" streak ödülü** — streak sayısını görünür kıl, "bugün bitecek" uyarısı
   (kayıp çerçeveli), 40 günlük rozet/kozmetik.
4. **"Gece Yarısı Fermanı" zaman kilitli kart** — sadece belirli saatte (örn. 20:00-24:00) görünen
   nadir kart/karakter.
5. **"İmparatorluk Nabzı" pasif/async katman** — açılışta "yokluğunda 2 eyalette huzursuzluk arttı"
   özeti, mevcut eyalet-isyan-hafızası sistemine doğal genişleme.

### 3. Yeni satılabilir kozmetikler (her biri küçük bir oynanış perk'i taşıyor, mevcut kurala uygun)
1. Mehter Takımı — alternatif fon müziği paketleri (6 akçe/paket, 3 varyant + döneme özel +2 stat).
2. Kahve Fincanı — fal ritüeli (9 akçe) — Kader Tezgâhı/Müneccimbaşı konseptiyle ileride birleşebilir,
   sahip olana sonraki saltanatın ilk kartında küçük ipucu.
3. Defter Cildi — Vakayiname sayfa kenarı/kapak (8 akçe, 4 varyant), yaldız kenar → Defter ihsanına +1 akçe.
4. Divan Hayvanları — Kedi'nin yanına Güvercin/Tûtî Kuşu (8 akçe/her biri), güvercin seçiliyse
   günlük hediye bildirim ikonu değişir.
5. İmza/Mühür Mürekkep Rengi — ferman imza çizgisi rengi (6 akçe, 4 varyant), saf koleksiyon ürünü.
6. Yıl Geçişi Efekti — "Yeni Yıl" banner animasyonu (9 akçe, 3 varyant: kuş sürüsü/tuğra parıltısı/top atışı).
7. Kritik An Çerçevesi — barlar kritikken ekran kenarı efekti (7 akçe, 3 varyant), Sedef Kakma
   Barlar mantığıyla eşik 1-2 puan erken tetikleyebilir.
8. "Taht Arkası" ana menü sahne paketleri — ÜCRETLİ üst segment (10 akçe/her biri: Fırtınalı
   Boğaz/Veba Yılı/Fetih Şenliği), mevcut 4 ücretsiz sahnenin üstüne.
9. Kart kaydırma sesi — dokunsal/sesli geri bildirim paketi (6 akçe, 3 varyant: mühür vuruşu/kâğıt
   hışırtısı/divan çanı).
10. "Saltanat Künyesi" — oyun sonu paylaşım görseli çerçeveleri (9 akçe/her biri) — aynı zamanda
    ücretsiz pazarlama (paylaşılan görsel ne kadar gösterişli olursa o kadar paylaşılır).

### 4. RevenueCat satış raporu — BLOCKER: gizli API anahtarı yok
(2 Aralık: kullanıcı `appl_…` genel SDK anahtarını verdi → v2 API "Invalid API key". `sk_…` gizli V2 anahtarı gerekli.)
Castle Bop'ta `~/.revenuecat/castlebop_v2.key` var ama Sadrazam için eşdeğeri yok. Oyun kodunda
sadece public SDK key var (`appl_KlZySfvjUxObiFRjoLxjswysoic`), bununla satış raporu çekilemiyor.
**Yeni oturumda kullanıcıdan isteneck:** RevenueCat → Project Settings → API Keys → Secret API
Keys (V2) → Read-only anahtar oluştur, `~/.revenuecat/sadrazam_v2.key`'e koy veya ilet. Anahtar
gelince: hangi akçe paketi/ürün ne kadar satıyor, hangi ülke/dönemde satış yoğunluğu, kozmetik
satışlarının IAP tarafındaki karşılığı (madde 1'deki "kaftan/kalem/mühür sıfır satış" bulgusuyla
çapraz doğrulama) raporlanacak, sonra artırım önerileri sunulacak.

### 5. İçerik & görsel derinlik önerileri
**İçerik:** mevsimlik "vaka" paketleri (3 ayda bir, gerçek Osmanlı olayına dayalı 10-15 kart,
sınırlı süre sonra Defter'e arşivlenir — madde 2'deki haftalık fikirle aynı aile, daha büyük
ölçek) · "Yarım Kalan Fermanlar" galerisi (geçmiş saltanatlardan sonuçsuz kararları geri getiren
kartlar, Hanedan Hafızası'nın genişlemesi) · çok spesifik "mini hikaye rozetleri" (örn. "hiç
savaşmadan 10 yıl sürdür").
**Görsel:** kart geçişine hafif paralaks derinlik (oda/çini arka planla ön kart arasında) ·
Mevsim Efekti'nin kartın İÇİNE de sızması (kış kartında kenarda kar birikintisi vb.) · Kritik
An'da haptic+ses senkronu (Capacitor Haptics zaten bağımlılıklarda var) — temel deneyim güçlenince
madde 3'teki "Kritik An Çerçevesi" kozmetiğinin satılabilirliği de artar.

**Sıradaki (onay gerekli):** yukarıdaki 5 maddeden hangisiyle devam edileceği kullanıcıdan
beklenіyor — muhtemel sıra: önce madde 1 (taze TelemetryDeck verisi) + madde 4 (RevenueCat
anahtarı), sonra içerik/kozmetik kodlamasına geçilir.

## 📦 1.7.5 / build 56 ASC'YE YÜKLENDİ (13 Kasım 2026)

Delivery UUID `00832c83-e8f6-46e4-9355-5c91a84a3961`. İşlendi, `processingState: VALID`. **Build
henüz hiçbir appStoreVersion'a bağlanmadı** (otomatik olmuyor — ASC'de 1.7.5 taslağına elle
bağlanmalı, bkz. CLAUDE.md §2 "Upload sonrası"). ASC "Yenilikler" metni (17 dil) de yazılmadı.
Yedi commit (`2703aeb`…`654e852`). Her biri denge.py + Chromium/WebKit fuzz + Market/hediye akış
testiyle 0 hatayla doğrulandı (yalnız fiyat değişikliğinden kaynaklı, kendi içinde tutarlı eski
test varsayımları FAIL — gerçek hata değil). `www/` ve `ios/App/App/public/` senkronlandı.
**Henüz origin'e push edilmedi.**

### Market/kaftan/kart arkası/ilk oturum turu (içerik özeti)

- [x] Kaftan rozeti 38→48px, dokununca Market'teki kaftan önizlemesi açılıyor.
- [x] Her kozmetik kategorisine küçük bir oynanış avantajı (kaftan/kalem/tuğra/mühür/oda/çerçeve/
      bar/toz/kedi — tam liste CLAUDE.md'ye eklenmeli).
- [x] Tüm akçeli ürün/aksiyon fiyatı ×1,5 artırıldı (buçuklu üst tam sayıya); ferman değiştirme
      (1 akçe) kullanıcı kararıyla dokunulmadı.
- [x] Market: 200 akçe kesesi eklendi (TR ₺129,99 — ASC'de henüz ayarlanamadı, aşağıya bkz.), en
      avantajlı paket artık 100 yerine 200'de tetikleniyor, iki satırlık hero kart. Kozmetik
      sekmesinde "X/31 KOZMETİK TOPLANDI" hapı + sahip olunan-takılı-olmayanlarda altın tik rozeti.
- [x] Kart arkası madalyonu (.cb-medal, tuğra/amblem) komple kaldırıldı. Kullanıcının çizdirdiği 5
      yeni tam-görsel çini deseni eklendi: Sade Hilal (ücretsiz, "off" ile birlikte ikinci
      varsayılan — ilk açılışta ikisinden biri rastgele), Padişah Mührü, Yıldıznama, Hareli İpek,
      Mücevher Taç (4'ü 6 akçe). Bunlar eski 5 desen gibi tekrarlanan doku değil, kartın tamamını
      kaplayan hazır illüstrasyon — yalnız #card-back'i kaplar, ön yüze border-image uygulanmaz.
      Testte emanet sistemiyle çakışma bulunup düzeltildi (ciniAutoDefault ayrımı).
- [x] Ayarlar'a "Görsel Efektler" satırı: panelde Mevsim Efekti (taşındı) + yeni Ana Menü Manzarası
      (ücretsiz, 4 seçenek — Varsayılan/Gün Batımı/Kar/Bayram, yalnız ana menünün arkasına yumuşak
      renk yıkaması).
- [x] İlk oturum: "İlk 5 Dakika Rozeti" (ilk karar/ilk ferman/ilk büyük olay, yaşam boyu bir kez),
      "Kişiselleştirilmiş Saltanat Özeti" (Hüküm Fermanı'na nitel tek satır, sayı yok), "Mini
      Başarı Çizelgesi" (İlerlemen'de, ilk birkaç oyunda, 3 rastgele varyanttan biri). "İlk
      Kaftanını Sen Seç" kullanıcı kararıyla tamamen kaldırıldı (Market'i zayıflatırdı).
- **Sıradaki (onay gerekli):** origin'e push · 1.7.5 build (56) alıp ASC'ye yükleme · ASC
  "Yenilikler" metni (17 dil).
- [x] **200 akçe ASC tarafı TAMAMLANDI** (13 Kasım, ikinci deneme — kullanıcı sözleşmeyi imzaladıktan
  sonra): IAP ürünü oluşturuldu (`com.rakuappdigital.sadrazam.akce200`, ASC id `6834415567`,
  CONSUMABLE). EN/TR isim+açıklama yazıldı. Fiyat planı: USA taban $8,99 (akce100'ün $5,99'unun
  1,5 katı, en yakın gerçek fiyat noktasına yuvarlandı) + otomatik eşitleme 173 ülkede (doğrulandı:
  ör. ALB/AUT 6,99→9,99, AUS 9,99→14,99 — hepsi ~1,5×), TUR elle ₺129,99'a sabitlendi. Sahiplik/
  erişilebilirlik akce100 ile birebir aynı 175 ülkeye açıldı.
  İnceleme ekran görüntüsü eklendi (Market'teki 200'lük paketi gösteren, gerçek oyundan çekilmiş
  1242×2688 görsel) — ürün artık **READY_TO_SUBMIT**. RevenueCat tarafında kullanıcı ürünü ekledi,
  productId (`com.rakuappdigital.sadrazam.akce200`) iki tarafta da birebir aynı — eşleşme hazır.
  **Not:** IAP oluşturmanın önünü açmak için ASC'de 1.7.5 sürümünü boş bir taslak olarak açmıştım;
  o taslağa şimdi build 56 yüklendi (yukarıya bkz.).

## ✅ UYGULANDI, TEST EDİLDİ — "Divan'da Kalmak" seçimi (12 Kasım 2026): S-A · G-A · D-A · K1-B · K2-C · K3-A + E + Ö + kazanılan kozmetik + sürüm

Ayrıntı: CLAUDE.md §3n. Commit `05d1461`. **12 Kasım: deneme adresine (sdgame-k7q2.vercel.app) deploy edildi, canlı dosyalar yerelle özet özet aynı doğrulandı.** Kullanıcı deniyor; onay verirse 1.7.5 build (56) + ASC. Deploy notu: `.vercel/project.json` eski projeye (sadrazam-web) bağlı kaldı — sdgame'e dosyaya dokunmadan `VERCEL_ORG_ID=… VERCEL_PROJECT_ID=prj_QWeTCecfxfizzzheU1XKVgtBliQ4 vercel --prod --yes` ile deploy edildi.
- [x] S-A Hüküm Fermanı (özet + Yeni Saltanat önde; ödeme ekranı reddinde de bu açılır)
- [x] G-A Günlük hediye bedava, reklam ikiye katlar
- [x] D-A Her barın altında üç baklava (2. kayırmada kırmızı)
- [x] K1-B Sedef Kakma Barlar (Market › Kozmetik, 5 akçe)
- [x] K2-C Altın Toz (Market › Kozmetik, 4 akçe)
- [x] K3-A Kaftan köşesi: kare çerçeve, ekranın sol boşluğunda, Saray barının sol kenarıyla hizalı
- [x] E Padişah'ın emaneti (saltanat boyunca ödünç; sonunda 3 akçeye teklif — özet + ölüm ekranı)
- [x] Ö Erken gece (1. yıl 20. karttan sonra, 2 kart; tuzak 2. yılda; 4. yıl gecesi aynen)
- [x] Kazanılan kozmetik (2. yılı ilk kez bitirene Zümrüt kaftan)
- [x] Sürüm: footer v1.7.5 + pbxproj 1.7.5; `tools/surum.sh` denetimi (build no. hâlâ 55 — build alınırken artır)
- [x] Test: Chromium + WebKit, TR/EN, ses açık/kapalı, 390x844 + 320x568; yerleşim eski sürümle aynı; denge 0 hata
- Testte yakalanıp düzeltilen: kayıttan dönünce emanet çerçevesi takılmıyordu (`_applyCosmetics` sırası).
- **Sıradaki (onay gerekli):** 1.7.5 build (56) + ASC · ASC "Yenilikler" metni (17 dil) · origin'e push.
- Açık kalanlar (bu turda dokunulmadı): origin'e push edilmemiş commit'ler · `www/TODO.md` eski kopya · AB "Gizlilik seçenekleri" düğmesi.
- Ölçüm için yeni olaylar: `reign_summary`, `reign_summary_tap {b: new|full}`, `daily_gift_double`, `emanet_given`,
  `cosmetic_earned`, `cosmetic_buy {where: emanet_ferman|emanet_olum}`, `oteki_night/oteki_done {tier: 0}` (erken gece).

## (eski) SEÇİM BEKLENİYORDU — "Divan'da Kalmak" sürükleyicilik önerileri (12 Kasım 2026)

Sayfa: https://claude.ai/artifact/RU3yJwQ4wg82GrvTQArABu (gerçek oyun ekranları 390x844 + 3 video; hiçbiri koda
işlenmedi, prototipler scratchpad'te Playwright ile enjekte edildi). Kullanıcı kodla seçecek (ör. "S-A · G-A · D-A").
- **Veri (TelemetryDeck, son 30 gün, 219 oyuncu, 1.7.0–1.7.3):** 156 yeni oyuncu → 105 1. yılı bitirdi → 89 2. yılı
  bitirdi → 79 "Görev Süreniz Doldu" gördü → 10 Tam Sürüm, 31 Saltanatı Bitir, ~42 pencerede çıktı. Oyun sonu ekranı
  gören 45/203; 2. oyun 36 kişi; başka gün dönen ~%16; günlük hediye 7 kişi/9 alım (reklam şartı; Günün Sorusu 36 kişi);
  bildirim izni 6/44; kozmetik 9 alım/5 kişi (kaftan/kalem/mühür 0); Divan Bölündü 823 kez/132 kişi; ferman %56 tutuyor;
  Öteki Oda 9 kişi.
- **Öneriler:** S (2. yıl sonu penceresi: A Hüküm Fermanı/özet + Yeni Saltanat önde, B mühürlü kapalı kartlar, C bir yıl
  daha lütfu) · G (A hediye bedava + reklam ikiye katlar, B Günün Fermanı, C menüde 7 mühür) · D (kayırma göstergesi:
  A bar altı baklava, B terazi rozeti, C sekmede kırık mühür) · K1 (güç barı takımı: çini/sedef/lal) · K2 (karar mührü:
  mum mühür/buyruldu damgası/altın toz) · K3 (kaftan oyun ekranında: başlık/alt/kart arkası) · görselsiz: E Padişah'ın
  emaneti (ödünç kozmetik), Ö Öteki Oda'dan erken gece, kazanılan ilk kozmetik. Önerim: önce S-A + G-A, sonra D-A,
  kozmetikler ondan sonra.
- **HATA (bir sonraki build'de düzelt):** index.html `#intro-footer` hâlâ "v1.7.3" — analytics.js sürümü buradan okuyor,
  1.7.4 oyuncuları panoda 1.7.3 görünüyor. Sürüm artırırken footer'ı da güncelle (CLAUDE.md §2'ye eklenmeli).
- ASC: 1.7.4 (55) READY_FOR_DISTRIBUTION (12 Kasım'da doğrulandı). Origin'e push edilmemiş 16 commit duruyor;
  `www/TODO.md` yanlış yere düşmüş eski kopya (silinmeli); AB "Gizlilik seçenekleri" düğmesi hâlâ yok.

## ✅ TAMAMLANDI — Web erişimi iki ayrı adrese ayrıldı (7 Kasım 2026)

Web'de bedava/sınırsız oynanabiliyordu (GitHub'da PUBLIC repoda eski gizli
link `?access=SadrazamGizli37` açıkta duruyordu). Çözüm: ASC/native build'e
HİÇ dokunmadan, tamamen Vercel katmanında.

- **`sadrazam-web.vercel.app`** (eski/resmi, ASC Support URL burada) — kök
  (`/`) artık her zaman `support.html`'e 302 yönleniyor, oyun orada bir daha
  hiç oynanamaz. `support.html`/`privacy.html`/`app-ads.txt` değişmedi,
  200 dönüyor (test edildi).
- **`sdgame-k7q2.vercel.app`** (yeni/aktif oyun adresi) — gerçek şifre kapısı:
  `/?pw=dodo83` doğruysa `sd_ok` cookie (HttpOnly/Secure, 30 gün) set edilip
  oyun açılır, yanlışsa/yoksa 401 + şifre formu. **Şifre repoda YOK**,
  Vercel'in `SD_GATE_PASSWORD` ortam değişkeninde (yalnız sdgame projesinde).
- Mekanizma: repo kökü `middleware.js` (Vercel Edge Middleware, `host`
  header'ına göre davranış ayırıyor) + `index.html`'den eski `#gate-screen`/
  `?access=`/localStorage kapısı tamamen kaldırıldı (ilk denemede middleware
  doğru çalışsa da bu eski kapı üstüne binip oyunu gizli tutuyordu — ikinci
  turda bulunup düzeltildi, uçtan uca curl ile doğrulandı).
- Detaylar ve şifre değiştirme komutu: `CLAUDE.md` §6.
- Commit'ler: `1a26f39` (middleware), `bd2dc34` (CLAUDE.md), `6ad03a9`
  (eski kapının kaldırılması). **Henüz origin'e push edilmedi.**

## 📦 1.7.4 / build 55 ASC'YE YÜKLENDİ (6 Kasım 2026)

Delivery UUID `6432fb4e-9558-45ac-9eb6-1816d80366b8`. İçerik: aşağıdaki "6+1 madde"
tasarım turu + "SONRAKİ OTURUM BURADAN BAŞLA" bölümündeki tüm paket (Game Center haftalık
liderlik tablosu + davet ödülü + promosyon kodu düğmesi, 4 gerçek kaftan illüstrasyonu,
Vakayiname 4 mürekkep kademesi, İLERLEMEN çekmecesi, son saltanat izi, Padişah Fermanı
parıltısı, 320×568 taşma düzeltmesi, trivia.json 55→120 soru).

- **1.7.4 sürümü ASC'de açıldı, build 55 bağlandı.** 17 dilin **whatsNew** metni yazıldı/
  çevrildi (TR yazıldı, 16 dile çevrildi: en-US, de-DE, fr-FR, it, es-ES, es-MX, pt-BR,
  nl-NL, pl, ro, ru, uk, ar-SA, ja, ko, id). **description/keywords DOKUNULMADI** (kullanıcı
  isteği — aynı kaldı).
- **promotionalText düzeltmesi (6 Kasım, aynı gece):** yeni appStoreVersion açılırken Apple
  description/keywords'ü önceki sürümden otomatik kopyalıyor ama **promotionalText'i
  KOPYALAMIYOR** (boş başlıyor) — kullanıcı fark etti, 17 dilin 1.7.3'teki promotionalText'i
  1.7.4'e birebir kopyalandı (description/keywords gibi aynı kaldı).
- **Regresyon testi (6 Kasım, aynı gece):** 1.7.3 sonrası eklenen her şey Playwright ile
  test edildi — Chromium+WebKit, TR/EN, 390x844 + 320x568 (SE), 61 kontrol, **0 gerçek hata**
  (ana menü/tuğra rozeti, İLERLEMEN çekmecesi, Market AKÇE/Kozmetik/Eşyalar sekmeleri, kaftan/
  kalem/tuğra/mühür satırları, Game Center liderlik+davet butonları, trivia.json 120 soru,
  320x568 taşma yok, sayfa genelinde pageerror/console.error sıfır). İlk koşuda çıkan 2 "FAIL"
  ikisi de test betiğinin hatasıydı (çekmece backdrop'ına yanlış koordinat tıklaması + var
  olmayan `#cosmetic-rows` id'si), oyunda değil — düzeltilip doğrulandı. Betik:
  scratchpad'te kalıcı değil, gerekirse yeniden yazılmalı (aynı senaryolar: ana menü, Market
  3 sekme, Game Center, trivia sayısı, 320px taşma).
- **Kullanıcı kendisi review'a gönderecek** — build zaten VALID + sürüme bağlı, ASC'den
  "Submit for Review" ile gönderilebilir. Oyun tarafında ek risk görülmedi.
- Önce: `tools/denge.py` 0 hata (684 karar kartı, 628 gerçek ikilem), `node --check game.js`
  + `analytics.js` OK, kök/www/ios public senkron doğrulandı. Commit `325334c` (versiyon/
  build no).

**How to apply:** "sadrazam" ya da "devam" dendiğinde önce bu bölümü oku — 1.7.4/55 ASC'de
hazır, kullanıcı onayı/gönderimi bekliyor; başka açık madde yoksa yeni talep buraya eklenir.

## ✅ TAMAMLANDI — Divan'da 6+1 maddelik tasarım/yerleşim turu (6 Kasım 2026, akşam)

Kullanıcı 6 kategoride tasarım düzeltmesi istedi, sırayla (kategori kategori onay alarak)
ilerleniyor. Her kategori: gerçek oyun render'ı (Playwright webm → Artifact), kullanıcı seçer,
koda işlenir, commit edilir. **Deploy hepsi bitince TOPLUCA yapılacak** (kullanıcı kararı,
6 Kasım) — her commit sonrası deploy sorma.

1. ✅ **Splash ekranı TR/EN geçişi** — "Kayan Çeviri" seçildi + uygulandı, commit `d7b18d9`.
   Ayrıca gerçek bir hata bulundu/düzeltildi: `lang="tr"` + `text-transform:uppercase`
   İngilizce "i"yi Türkçe kuralla "İ" yapıyordu, artık dile göre `lang` değişiyor.
2. ✅ **Tüm menülerin buton/çerçeve tasarımı** — "Çift Çerçeve Hat" seçildi + uygulandı
   (ortak `.intro-btn` sınıfları + `#btn-play.play-main`, tek delegeli `game.js` dinleyicisiyle
   tüm menülerde otomatik; `style.css?v=14`, `game.js?v=16`).
3. ✅ **Ana menü SADRAZAM yazısı/logo oranı** — "Büyük Tuğra" seçildi (amblem 118→160px,
   başlık küçültüldü, kısa ekran breakpoint'leri de orantılı güncellendi) + iki çizgi
   arasındaki ✦ yıldızı kaldırılıp yerine 6 yapraklı gül rozeti (`.tdot-rosette` SVG) kondu.
   `style.css?v=15`.
4. ✅ **Menü arka planı doku/desen** — "İnce Çini Ağı" seçildi + uygulandı. Tek değişken
   (`--menu-bg`) üzerinden, ana menüdeki çapraz çizgi deseni tüm Gece Divanı panellerine
   (Ayarlar, Market, Hediye, Oyun Menüsü, Hakkında, Oyun Sonu vb.) taşındı. `style.css?v=16`.
5. ✅ **Market sayfası sadeleştirme** — "Tek Öne Çıkan Paket" seçildi + uygulandı. `.best`
   paketi (gerçek fiyattan hesaplanan, bugün yalnız 100'lük ≥%10 avantajlıyken) DOM taşıma
   (insertBefore/appendChild, aynı elementler → click dinleyicileri bozulmuyor) ile üstte büyük
   kart, diğer 3'ü altta küçük sırada (`_marketFeaturePack()`, `.mkt-featured` sınıfı). `.best`
   hiç oluşmazsa grid eski 2×2 görünümünde kalıyor — test edildi, hem öne çıkma hem geri dönüş
   (sıra 10/20/50/100 korunuyor) hem tıklama/satın alma çağrısı doğrulandı. `style.css?v=17`,
   `game.js?v=17`.
6. ✅ **Kozmetik sayfası düzeni** — "Büyük Vitrin" seçildi + uygulandı. `.kp-img` 132→178px +
   güçlü altın hale, `.kp-sw`/`.ms-sw` rozetleri 30→38px, `.kp-name` büyüdü, `.cp-price` artık
   altın kapsül rozet. Paylaşılan sınıflar olduğu için kaftan/kalem/mühür/tuğra önizlemelerinin
   HEPSİNDE otomatik; 320px (SE) dahil taşma yok, doğrulandı. `style.css?v=18`.

**TÜM 6 MADDE TAMAMLANDI + DEPLOY EDİLDİ (6 Kasım 2026).** `vercel --prod --yes` ile
sadrazam-web.vercel.app'e çıktı, canlıda `style.css?v=18` doğrulandı. Bu turdaki hiçbir
değişiklik native tarafa dokunmadı (yalnız web dosyaları) — bir sonraki iOS build'inde
otomatik gelir, native build istenirse `cap sync ios` zaten yapıldı, yalnız build no
artırıp archive almak yeterli (CLAUDE.md §2).

7. ✅ **EK DÜZELTME (aynı gece, kullanıcı bulgusu):** kaftan/kalem Market önizlemesinde yalnız
   3 ücretli seçenek görünüyordu, "sade" hali ayrı gizli bir linkteydi. Artık sade/basit de aynı
   şeritte 4. (mühürde 5.) seçilebilir görsel + popup açılışta hep O AN GİYİLİ olan gösteriliyor
   (ilk ücretli seçenek değil). Yan ürün: gerçek bug da düzeldi — `_kaftanKey/_vakKey/_muhurKey`
   "sade"ye bilinçli dönüşü tanımıyordu, sahip olunan ücretli varyanta geri düşüyordu. Tuğra
   (freeKey yok) değişmedi. Commit `256245c`, deploy edildi, canlıda `game.js?v=18` doğrulandı.

**How to apply:** "sadrazam" ya da "devam" dendiğinde önce bu bölümü oku — 6+1 madde bitti ve
canlıda. Yeni bir talep gelirse buraya yeni madde olarak ekle, eski maddeleri silme (geçmiş
referans için dursun), bölüm başlığını güncel tarihle TAMAMLANDI'ya çevir.

## ✅ TAMAMLANDI — Mühür/kaftan/kalem/tuğra görsel düzeltmeleri + SADRAZAM başlığı Tuğra Akışı (6 Kasım 2026)

**Durum: hepsi push + Vercel deploy edildi, canlıda doğrulandı** (son: `style.css?v=12`,
`game.js?v=15`). Commit'ler: `32aae18`, `32fa65a`, `a262386`.

**Yapılanlar:**
1. **5 kişisel mühür görselindeki beyaz hale** (koyu panel üstünde görünen gölge artığı) —
   eski floodfill tek köşeden + düşük fuzz'du, yetersiz kalıyordu. 12 tohum noktalı +
   %32 fuzz + alfa blur/level ile yeniden işlendi, hepsi temiz.
2. **"Mühür Baskısı" tasarımı baştan değişti** — kullanıcının yeni ürettiği görsel
   (`~/Desktop/muhur/muhurbaskisi.png`, mavi-altın, dolu merkez) kullanıldı, eski boş/şeffaf
   halka kaldırıldı. Harf rengi koyu kızıldan altına çevrildi (`MUHUR_TXT_COLOR.baski`).
3. **Kozmetik önizlemeleri dikey uzuyordu (kaftan/kalem/mühür/tuğra)** — kök neden: ortak
   `.cf-sw` kuralı yalnız çini kartları (540×720, gerçek 3:4) için yazılmıştı;
   kaftan/kalem/mühür görselleri kare (384×384), tuğra yatay (360×~150-200) olduğu halde
   aynı `aspect-ratio:3/4 + background-size:100% 100%` kuralına giriyordu. Düzeltme:
   `.cf-sw.muhur-sw` (1:1, contain — kaftan/kalem/mühür paylaşıyor) ve `.cf-sw.tugra-sw`
   (16:9, contain) eklendi; popup'taki büyük önizleme `.kp-img`'e de `object-fit:contain`
   eklendi. **Not:** "basit kaftan"/"sade hokka" zaten mevcuttu ve doğru çalışıyordu —
   satır ikonunda otomatik gösteriliyor, 3 ücretli varyant ayrı kutularda (muhur'daki "sade"
   ile birebir aynı mimari, bu bir hata değildi, kullanıcıya ekran görüntüsüyle doğrulandı).
4. **SADRAZAM başlığına "Tuğra Akışı" eklendi** (kullanıcı 4 Osmanlı-motifi önerisinden A'yı
   seçti: https://claude.ai/artifact/FKjvpXfbhU5DH2fdBFtGGF ) — yazının arkasından padişah
   tuğrası gibi akıcı bir SVG hat çizgisi geçiyor, Kandil Halkası titreşimiyle (zaten canlıydı)
   birlikte çalışıyor. B/C/D (Çini Dolgu, Yaldızlı Tezhip, Ferman Mührü) seçilmedi, kodlanmadı.
5. **Promosyon kodu ↔ Apple çakışması sorusu cevaplandı** (sohbette): özel `PROMO_CODES`/
   `showPromoCodeModal()` sistemi Apple'ın kendi IAP kod sistemine hiç dokunmuyor, StoreKit'e
   bağlı değil, native'de de web'deki gibi çalışır — çakışma riski yok.

**Bekleyen (kullanıcı "ekranı kapatıp sonra devam edeceğim" dedi):**
- **Native build YAPILMADI** — bu turdaki tüm değişiklikler yalnız web'de (3 kopya senkron +
  Vercel). Bir sonraki iOS build'inde `cap sync ios` + build no artırma + archive gerekiyor
  (CLAUDE.md §2), kullanıcı isteyince.
- Başka açık madde yok — bu görev tamamlandı.

**How to apply:** "sadrazam" ya da "devam" dendiğinde önce bu bölümü oku; native build
istenirse CLAUDE.md §2'deki adımları izle (versiyon/build no kullanıcıya sorulmalı).

## ⏭ SONRAKİ OTURUM BURADAN BAŞLA (5 Kasım 2026, akşam turu)

**Durum:** main'de commit `8cfe4b9` (+ öncesinde `12e500e`) ile BÜYÜK bir paket var, **henüz
push/deploy/build YOK** — kullanıcı onayı bekliyor. ASC'de 1.7.3 hâlâ READY_FOR_SALE (canlı),
build 54 hâlâ hiçbir sürüme bağlı değil.

**Bu turda YAPILDI (main'de, deploy edilmedi):**
- Haftalık Game Center liderlik tablosu (`weekly_years`, ASC'de API ile oluşturuldu + TR/EN
  localizasyon + ikon yüklendi) + davet gönderme ödülü (+3 akçe, tek seferlik) + Promosyon kodu
  düğmesi Ayarlar'a geri kondu (commit `12e500e`).
- Gerçek 4 kaftan illüstrasyonu (kullanıcının `~/Desktop/gorseller1/` görselleri; basit=ücretsiz
  varsayılan, zümrüt/lacivert/hünkâr=satın alınca açılan 3 seçenek), satın alana +3 Sultan sabrı.
- Vakayiname 4 mürekkep kademesi (sade ücretsiz + gümüş/altın/lacivert 3 ücretli).
- Ana menü: İLERLEMEN artık alttan açılan çekmecede (Kompakt Defter tasarımı, gerçek oyun ikonlarıyla).
- Menü son saltanatın izini taşıyor (kötü/iyi biten saltanata göre ton + levha).
- Padişah Fermanı ilk 3 görünüşte hafif altın parıltı alıyor (IAP/ilk-2-yıl bulgusu için).
- 320×568 (iPhone SE) taşma düzeltmesi (#card-text artık letter-card'daki gibi kendi içinde kayıyor).
- `data/trivia.json` 55 → 120 soru (65 yeni, TR+EN tam).
(commit `8cfe4b9`)

**Kullanıcı onayı bekleyen:** push + Vercel deploy, ardından native build (yeni kaftan assetleri +
menü + diğer tüm JS/CSS değişiklikleri için `cap sync` + yeni build no ile Xcode archive gerekiyor).

**Hâlâ ertelenen/bekleyen maddeler:**
1. **Derin analiz O/K/M kararı** — bu turda TAZE TelemetryDeck verisiyle (son 30 gün: 240 kullanıcı,
   paywall gören 112, alan 13 = ~%12) tablo düzeltildi, 19 Ekim'deki kötümser "0 satış" verisi
   güncel değilmiş. Asıl O/K/M kararı (temel oyun döngüsü) kullanıcı kararıyla hâlâ ertelendi —
   sohbette detaylı irdeleme yapıldı, karar kullanıcıda.
2. **ASC ürün sayfası stratejisi** — hiç başlanmadı.
3. **Vezirler Defteri → Hanedan Ağacı** — kullanıcı kararıyla ERTELENDİ (gerekçe: önceki saltanatlar
   padişah değil sadrazam, "hanedan" çerçevesi gerçekçiliği azaltıyor; yeniden düşünülecek).
4. **Divan Kedisi kıyafetleri, mevsimsel oda/mühür, kart arka plan paletleri** — kullanıcı kararıyla
   şimdilik gerek yok / ertelendi.
5. **Market'teki 3 ürün karışıklığı (fullnoads yetim ürün)** — bilinçli DOKUNULMADI, satın alma
   mantığına çok derin bağlı, risk/fayda dengesizdi.

**How to apply:** "sadrazam" ya da "devam" dendiğinde önce bu bölümü oku, deploy/build onayı
istenip istenmediğini sor; ASC'yi tekrar kontrol et. Madde çözülünce buradan sil/güncelle.

## ✅ Game Center: Liderlik Tablosu + Arkadaşını Davet Et + yeni ikon (5 Kasım 2026)
Commit `96de2ba`, push + Vercel deploy yapıldı (bu sürüm henüz bir iOS build'e girmedi —
native tarafta değişiklik yok, `GameCenterPlugin.swift`'teki `showLeaderboard()` zaten
vardı, sadece JS'ten bağlandı; bir sonraki build'de otomatik gelir).
- **Liderlik Tablosu**: `progress-grid`'e `#btn-leaderboard` tile'ı → `GameCenter.showLeaderboard()`.
- **Arkadaşını Davet Et**: `ghost-buttons-row`'a `#btn-invite-friend` → `inviteFriend()` (native
  share sheet, Castle Bop `shareInvite` deseni; skor içermez, oyun bitmeden her an erişilebilir).
- **Yeni rekor vurgusu**: `showGameOver`'daki mevcut (zaten vardı) `#share-btn`/`showShareMenu`
  skor paylaşımı artık yeni rekor anında `.record-pulse` (altın glow) + "YENİ REKORUNU PAYLAŞ!"
  metniyle öne çıkıyor; normalde eski "PAYLAŞ" metnine dönüyor.
- Gerçek Game Center `GKChallenge` API'si KULLANILMADI (kullanıcı kararı — iOS 14'ten beri
  deprecated, Game Center'da "Challenges" sekmesi bile yok).
- Uygulama ikonu değişti (kullanıcının verdiği görsel → `AppIcon.appiconset`).
- Test: Playwright chromium+webkit, TR/EN, 320/375/390 — hepsi geçti (önemli ders: yerel test
  sunucusunda `sadrazam_web_access` localStorage'a yazılmazsa `#gate-screen` yüzünden TÜM
  elementler "not visible" çıkıyor — bu projede test yazarken bunu unutma).
- **Sıradaki (opsiyonel, istenirse)**: `design-sources/icon-192/512/1024.png` eski ikonlar hâlâ
  güncellenmedi (hiçbir yerde referans edilmiyor, arşiv); bir sonraki native build'de yeni ikonun
  gerçekten Xcode'a yansıdığını simülatörde doğrula.

## 📦 1.7.3 / build 54 YÜKLENDİ (1 Kasım 2026) — bildirim + çini önizleme düzeltmesi
- Delivery UUID `fbdd5efa-7e33-46bb-92d6-1d0a5c52cb7f`. İçerik: build 53 (açılış sahneleri, Divan Kedisi,
  tuğra ikonu, çini kart arkası tam yüzey, bildirim 2'ye ayrılmış akşam mesajı) + bu turdaki 2 düzeltme:
  1. **Bildirim izni Ayarlar'dan açılamıyordu (kullanıcı şikayeti, kendi MacBook'unda denedi):**
     `notifications.js` `setEnabled()` önce `checkPermissions()` ile duruma bakıp SADECE "prompt" ise
     `requestPermissions()` çağırıyordu; `checkPermissions()` native tarafta hata fırlatırsa kod izni hiç
     SORMADAN "denied" kabul edip kullanıcıyı iPhone Ayarlar'a yönlendiriyordu. Artık doğrudan
     `requestPermissions()` çağrılıyor (idempotent, Apple dokümantasyonuna göre her durumda güvenli).
     **DİKKAT:** gerçek cihazda `checkPermissions()`'ın hata fırlattığını native ortamda doğrulayamadım
     (yalnız Playwright simülasyonuyla test edildi) — kullanıcı bu build'i kendi MacBook'unda/cihazında
     tekrar deneyip "çözüldü" diye onaylamalı; onaylamazsa native event log'larına (Xcode konsolu) bakılmalı.
  2. **Çini çerçeve satın alma önizlemesi eski görsel gösteriyordu (kullanıcı şikayeti):** `showCiniPreview`
     (game.js) kartın arkasını (`.cf-back`) hâlâ 31 Ekim öncesi sabit lacivert/beyaz kareli placeholder ile
     gösteriyordu — gerçek karta o tarihte eklenen tam yüzey çini dokusu (`#card-back.frame-<k>`) önizlemeye
     hiç yansımamıştı. `.cf-back.frame-<k>` kuralları eklendi (style.css), JS'te sınıf bağlandı. Ekran
     görüntüsüyle doğrulandı (İznik + Rüstem Paşa). **Kesin çözüldü.**
- Öncesi: denge.py 0 hata (684 karar kartı, 628 gerçek ikilem), `node --check game.js` + `analytics.js` OK.
  Build 53'ten versiyon değişmedi (1.7.3), yalnız build no 54.
- **Sıradaki:** build 54 ASC'de işlenip 1.7.3 sürümüne bağlanmalı (otomatik olmuyor, bkz. CLAUDE.md §2
  "Upload sonrası"). Kullanıcı kendisi review'a gönderecek.

## 📦 1.7.2 / build 49 YÜKLENDİ (17 Ekim 2026) — "yükle ve bekle" (kullanıcı kararı)
- Delivery `1f60f900-8e3a-46ca-b357-a05ea028fbb0`. İçerik: build 48 + GOD MODE kaldırıldı + GDPR onayı (UMP).
  Archive'da doğrulandı: 1.7.2/49, game.js'te GOD MODE yok, footer v1.7.2.
- İncelemedeki 1.7.1 (48)'e DOKUNULMADI. Onaylanınca: ASC'de 1.7.2 sürümü aç → build 49'u bağla → gönder.
  Build ASC'de VALID mi, kontrol et (`GET /v1/builds?filter[version]=49`).
- Öncesi: denge.py 0 hata, node --check, dosya adı kontrolü boş; ayar matrisi (ses/müzik on-off × TR/EN × WebKit/Chromium)
  sayfa hatası 0. (Testte "erken ölüm" görüldü → test düzeneği aynı kartı animasyonu beklemeden tekrar kararlaştırıyordu; oyun hatası değil.)
- Henüz yapılmadı: AB için "Gizlilik seçenekleri" düğmesi (aşağıda) — 49'da YOK.

## ⏳ Bir sonraki build'e girecek
- **GOD MODE kaldırıldı (17 Ekim 2026) — Apple 2.5.19:** intro footer'a 20 dokunuşla açılan test hilesi (statlar düşmez,
  her 3 kartta sürpriz kart, "⚡ GOD" rozeti) game.js'ten (36 satır) ve style.css'ten (#god-badge) silindi; www/ +
  ios/App/App/public/ senkron, cap sync yapıldı. Test: Chromium + WebKit, 40 kart, 0 hata, 25 dokunuşta rozet yok.
  **Kullanıcı kararı: web'e (Vercel) DEPLOY EDİLMEDİ, GitHub'a push edilmedi** (yalnız yerel commit). Canlı web sürümünde
  GOD MODE hâlâ var — web deploy'u kullanıcı isteyince. **İncelemedeki 1.7.1 (48) GOD MODE'u İÇERİYOR** (onaylanırsa
  canlıya çıkar); temiz kod bir sonraki build'le gider.
- **Apple Kuralları güncellemesi (Ekim 2026) — yapılacaklar:**
  - 2.5.19 (gizli/uyuyan/belgelenmemiş özellik yasak, ceza hesap kapatma): binary'ye test/hile/debug menüsü KOYMA;
    yeni ve nadir tetiklenen içerikleri (Öteki Oda gibi 4 yılda bir) Notes for Review'da nasıl ulaşılacağıyla yaz.
  - 2.3.14 (Creative assets — ürün sayfası başlığı/arama sonucu görseli): "ASC ürün sayfası stratejisi" işinde
    değerlendir; görsellerde fiyat/indirim, doğrulanamaz iddia ("en iyi") olamaz.
- **GDPR onayı (11 Ekim 2026):** AdMob başlamadan önce Google UMP onay penceresi eklendi (AB/İngiltere/İsviçre; AdMob'da tek GDPR mesajı tüm uygulamalar için yayınlandı). Bir sonraki build ile çıkar. KALAN: AB kullanıcısı için menüye "Gizlilik seçenekleri" düğmesi (AdMob.showPrivacyOptionsForm, yalnız privacyOptionsRequirementStatus=REQUIRED iken) — Google şartı. Meltix'te örnek: elemento/www/js/native.js + ui.js.


## ⏭ DERİN ANALİZ (10 Ekim 2026) — KARAR ERTELENDİ · 1.7.1 (48) İNCELEMEDE (kullanıcı gönderdi)
**Kullanıcı kararı (10 Ekim):** veri çok az, şimdi DEĞİŞİKLİK YOK. O/K/M kararı 1.7.1 verisiyle birlikte verilecek.
Yapılacak: 1.7.1 yayına çıkınca ~2 hafta bekle → TelemetryDeck'ten aynı ölçümleri 1.7.1 için çıkar (ilk oyun → ikinci oyun,
başka gün dönüş, yıl sonları, ücretsiz sınır → satın alma, app_hidden ile bırakılan kart, bildirim izni, Kayırma sıklığı;
geliştirici cihazı d91a02… hariç) → sayfayı 1.7.0 / 1.7.1 karşılaştırmasıyla güncelle → kullanıcı seçer.
Sayfa: https://claude.ai/artifact/2BQFywirHjRULv1cewbHCa — kodlar O (omurga) · K (Kayırma) · M (menü), her biri A/B/C;
önerilerim O-A K-A M-A. Kaynak: TelemetryDeck 1.7.0, 6–10 Ekim, geliştirici cihazı (clientUser d91a02…, 26 oyun) hariç 15 oyuncu.
Bulgular: 15 ilk oyun → 1 ikinci oyun; başka gün geri gelen 0; ölümle biten 2 (gerisi yarıda bırakıldı); 9 oyuncu 1. yılı,
5 oyuncu 2. yılı bitirdi; ücretsiz sınıra 4 → satın alan 0; menüden Tam Sürüm'e bakan 9 → alan 1; kart ortanca 8 sn;
Kayırma 12 oyuncuda 39 kez (27'si 1. yıl, en erken 3. kart, ortanca 11). Ücretsiz 2 yılda 11 düğümün 9'u, Öteki Oda (y4),
zirve (y4+), Lütuf (y3) görülmüyor. Öneriler: O-A "Günde bir yıl" (süre sınırı yerine tempo; ilk gün 2 yıl; reklam/3 akçe/
Tam Sürüm ile beklemeden), O-B Günün Saltanatı (tohumlu günlük mod + paylaşım), O-C ilk saltanat sınırsız; K-A ilk tetik
yalnız uyarı; M-A ilk saltanata kadar sade menü. Karar takvimi: 1.7.1 yayından 2 hafta sonra veriyle (app_hidden, bildirim
izni, Kayırma sıklığı) karşılaştır, sonra kodla. Taslak betikleri: scratchpad an/mocks.js, an/flow.js.

## 1.7.1 / build 48 — KULLANICI İNCELEMEYE GÖNDERDİ (10 Ekim 2026)
- **Build 48 yüklendi:** Delivery `68861a2a-f14c-4d4f-aca2-67f0e0f1b170`, commit c39cc1b; arşiv kontrolü 1.7.1/48, 8 oda görseli,
  yeni kod. VALID, şifreleme false (API), 1.7.1'e BAĞLANDI (build 47'nin yerine).
- **Taslak gönderim** `5dc387f4-5a2a-4a75-9034-79b85c1a3863`: 1.7.1 + 42 başarım + 1 liderlik (years_survived) = 44 öğe, hepsi
  READY_FOR_REVIEW. Kullanıcı ASC'den "Submit for Review" ile gönderecek. Betik: scratchpad asc/link48.py (göndermez).
- **GitHub push (c39cc1b) + Vercel deploy yapıldı** (10 Ekim); canlıda yeni game.js ve assets/oda doğrulandı.
- Onay sonrası kontrol listesi aşağıdaki "build 47" bölümünde (Game Center LIVE mı, reklam yarıda kapatma, bildirim saatleri,
  Öteki Oda). Ek: TestFlight'ta Kritik An rozeti, bara dokunma takviyesi, Divan Odası satın alma (gerçek akçe yolu).
- **Bekleyen karar:** 320x568'de uzun metinli kartlarda güç barlarının üstü 4–17px kesiliyor (eski sorun) — düzeltilsin mi?

## (Tamamlandı) BUILD 48 hazırlığı — kod, test ve senkron (10 Ekim 2026)
K-A G-A M-C U-A D-A E-C F-A + Günün Sorusu ödülsüz uygulandı (ayrıntı CLAUDE.md §3l). Ferman değiştirme 1 akçe kalır (kullanıcı).
10 Ekim ek düzeltmeler: rozet beklerken portre kısalır (`#game.co-wait`; 320x568'de güç barları ekrandan taşıyordu),
pencere açıkken bildirim şeridi ekranın en üstüne çıkar (`.ns-top`; takviye penceresinin başlığını örtüyordu).
**Testler (10 Ekim, hepsi geçti):** new10 (323), runall 30 grup, v8_money, v8_feat, daily, ui8, oteki, fuzz ×4
(webkit native / chromium free / webkit tr full / chromium full), denge.py 0 hata, tsc tanımsız isim farkı yok.
Bayat testler güncellendi: eski 1 akçe fiyatları, ödüllü soru, 1-1-2-2-3-4-5 hediye, Belgrad (11 düğüm; asır testi
9 Ekim'den beri kırıktı — oyun doğru, test bayat), eski bildirim seçicileri → pw.js `__nt(tür)` yardımcısı.
**Bilinen, eskiden kalma:** 320x568'de uzun metinli 17 kartta oyun ekranı 4–17px taşıyor (stats-bar üstü kesik) —
eski kodda da aynı; düzeltilmedi, kullanıcıya soruldu.
**Kalan:** onayla build 48 (pbxproj CURRENT_PROJECT_VERSION 47→48, MARKETING 1.7.1) → upload → ASC 1.7.1'e bağla +
Game Center 42 başarım + liderlik yeniden ekle (aşağıda, 8 Ekim yöntemi) → kullanıcı gönderir. Push + Vercel deploy onay bekliyor.

## (Eski) 9 Ekim 2026 akşam listesi — YUKARIDA UYGULANDI
**Kullanıcı seçimi (öneri sayfası https://claude.ai/artifact/DJeL91ifMZirZWKY4h9bTq): K-A · G-A · M-C · U-A · D-A · E-C · F-A**
Sıra: aşağıdakileri uygula → test (yeni/eski oyuncu, TR/EN, ses açık/kapalı, Chromium+WebKit; akçe/reklam yolları: yetersiz
akçe, çift tıklama, iptal, reklam yarıda) → senkron (www + ios public + cap sync) → build 48 → ASC'de 1.7.1'e bağla +
Game Center 42 başarım + liderlik YENİDEN ekle (aşağıda) → kullanıcı gönderir. Build/yükleme öncesi kısa onay iste.
- **K-A Kritik An kaybolmaz:** `maybeShowCriticalOffer`/`_hideCriticalOffer` (dealNext her kartta kapatıyor). Teklif ilk kez
  bugünkü gibi açılır; kart kaydırılınca kapanmaz, küçülüp barların altında rozet ("Şifa Otu hazır · Hazine %15 · AÇ")
  olarak bekler; güç 20'nin üstüne çıkınca ya da kullanılınca kalkar. Sayaç (_criticalShownCount) rozet beklerken artmasın.
- **G-A Güce dokun (yalnız tehlikede):** güç ≤20 iken bara dokununca "Hazineden takviye +15" penceresi; 3 akçe YA DA
  ödüllü reklam; saltanat yılında 1 kez (yeni durum → `_v8Save/_v8Load`'a ekle). Kritik An (Şifa Otu +20) ayrı kalır.
  Akçe kuralı: spendAkce tek adım + hemen uygula; yetersizse redirectToAkcePurchase. Reklam yarıda → ödül yok.
- **M-C Sonuç mührü:** `_playConsequenceStamp` mühür basıldıktan ~0,6 sn sonra küçülüp `#card-char-name` yanına rozet
  (SONUÇ/TUZAK) olarak iner; Tahkik düğmesi yerinde. dealNext'te rozet temizlenir.
- **U-A Tek bildirim şeridi:** `_cagToast`, `#curse-whisper` (fısıltı), `showItemToast`, rel-toast vb. tek kuyruk; koyu
  zeminli tek şerit başlığın altında, sırayla, köşede "1/2". Zeminsiz kırmızı yazı kalmasın. Önce bütün bildirim
  türlerini envanterle (grep toast/whisper), sonra ortak `_notify(html, ms, kind)`.
- **D-A Divan Bölündü = kırık mühür:** `triggerCurse` overlay'i: karartma + ortada çatlayan mum mühür (SVG, _imperialSealSVG
  diliyle), altın Cinzel "Divan Bölündü", italik alt satır, üç gücün "−6" çipleri. Süre ~1,9 sn kalabilir; dokununca kapanır.
  Taslak görseli sayfada (E1).
- **E-C 1 akçelik harcamalar 2 akçe:** Şifa Otu/Kritik An, Kâtibin Notu/Müneccim, Eşya Dükkânı (ITEM_AKCE_COST), Yatıştırma
  (SOOTHE_COST), Lütuf (LUTUF_COST), Kader Mührü şans (KADER_COST_CHANCE). Reklam seçenekleri aynen kalır. Kozmetikler,
  İkinci Şans (2), Market eşyalarının kendi fiyatları DEĞİŞMEZ. Metinlerde sabit "1 akçe" yazan her yeri bul (TR+EN).
- **F-A Divan Odası:** kullanıcı görselleri üretecek → `~/Desktop/divan-odasi/PROMPTLAR.txt` (4 oda: oda-arz, oda-lale,
  oda-bogaz, oda-kis; 9:16, insansız, ortası sakin). Görseller gelince: `#divan-bg` (Yaşayan Divan, `_updateDivanBg`) için
  aynı işlem (kırp, GaussianBlur 9, parlaklık .62, 540x720 civarı JPEG) ve Market Kozmetik sekmesine "Divan Odası"
  (oda başına 8–12 akçe, önizleme). Görseller gelmeden kodlama.
- **Günün Sorusu ödülsüz (kullanıcı kararı):** soru ve bildirim AYNEN çıkmaya devam eder, yalnız akçe verilmez. DİKKAT,
  sistemi bozma: game.js `TRIVIA_REWARD` kullanımları (HEDİYE penceresi `#dg-trivia` "+1 AKÇE" etiketi ~265, `_triviaAnswer`
  addAkce ~355 ve dönüş `got` ~359, soru penceresi başlığı "ÖDÜL 1 AKÇE" ~365, sonuç mesajı) ve notifications.js 68/70
  ("Ödüllü sorun hazır…" → "Günün sorusu hazır…", TR+EN). Cevaplandı kaydı, seri, bildirim planı (Notif.plan) değişmez.
  daily_test.js / notifications testleri yeni metinle koşulsun.

## ŞU AN — 1.7.1 YENİ BUILD (9 Ekim 2026): kullanıcı build 47'yi incelemeden çekiyor
Yeni oyuncu deneyimi (7441890) + aşağıdaki listeden kullanıcının seçtikleri birlikte 1.7.1'e yeni build olarak yüklenecek.
**Build sonrası ASC adımları (kullanıcı 9 Ekim'de build 47'yi incelemeden çekti):** yeni build'i (48+) 1.7.1'e bağla VE
Game Center öğelerini inceleme gönderimine YENİDEN ekle: 42 başarım + 1 liderlik tablosu (8 Ekim'deki yöntem: POST
/v1/reviewSubmissionItems; ayrıntı aşağıdaki "1.7.1 / build 47" bölümünde). Gönderimi kullanıcı yapar; öncesinde hepsinin
READY_FOR_REVIEW olduğunu API ile doğrula.
Günlük hediye 9 Ekim'de 1-1-2-2-3-4-5 yapıldı (ef7ffb5).
Kullanıcının 9 Ekim test notları → öneri sayfası https://claude.ai/artifact/DJeL91ifMZirZWKY4h9bTq (kodlar K G M U D E F, A/B/C;
önerilerim K-A G-A M-C U-A D-A E-C F-A). Kullanıcının seçimi bekleniyor:
1. **Kritik An teklifi** (güç ≤20 → Şifa Otu: reklam / 1 akçe) çok çabuk geçiyor, bildirim küçük, reddedilince geri alınamıyor.
   Kök neden: dealNext her kartta `_hideCriticalOffer()` → oyuncu kartı kaydırınca teklif kapanıyor; sonra 12 kart bekleme, yılda en fazla 2.
2. **Güce dokununca "akçe ile yükselt"** seçeneği: akçe satışını artırır mı? Analiz + öneri.
3. Bazı kartlarda üstteki **minik mühür, Tahkik penceresi yüzünden görünmüyor**.
4. **Arka planı olmayan kırmızı uyarı yazıları** (ör. "Divan fısıldıyor…") üstte okunmuyor; yazılar/bildirimler üst üste binmemeli.
5. **"DİVAN BÖLÜNDÜ"** yazısı daha estetik olmalı (3 öneri).
6. **Akçe harcama miktarları** (İkinci Şans, kozmetikler…) az mı? Analiz; normalse kalsın.
   Bulgu: günlük oyuncu haftada ~24 akçe bedava (hediye 17 + soru 7); tüm kozmetikler toplam 47; harcamaların çoğu 1 akçe; 1.7.0'da satın alma 0.
7. **Göze batmadan akçe satışını artıracak** kozmetik / oyunun devamını sağlayan fikirler.

## ⏰ SONRAKİ OTURUMDA İLK İŞ: KULLANICIYA BU 4 MADDEYİ HATIRLAT (9 Ekim 2026 isteği)
1. **TelemetryDeck verilerini düzenli kontrol et.** Okuma API anahtarı (tdpat_) YALNIZ ÜCRETLİ planda (9 Ekim'de denendi) →
   kullanıcıdan panodan ekran görüntüsü/CSV iste; hangi grafiklerin kurulacağını adım adım yaz. Alternatifler kullanıcıya
   anlatıldı: ücretli plan ya da önemli olayları ayrıca ücretsiz bir veritabanına (Supabase) yazmak (yeni build + gizlilik metni). Bakılacaklar: oyuncular kaçıncı yılda/kartta bırakıyor (year_end, game_over), paywall_shown →
   purchase dönüşümü, ad_shown / ad_impression, oteki_night / oteki_done / oteki_trap, daily_gift, trivia, settings_changed.
   1.7.1 yayına çıktıktan 1–2 hafta sonra ilk rapor; sonra 2 haftada bir.
   **9 Ekim: pano kuruldu** (Dashboards → "Sadrazam Ölçümler", TQL kartları A–F, hepsi appVersion=1.7.0 filtreli;
   1.7.1 yayına çıkınca kullanıcı "1.7.1" yapacak). İlk bakış: reklam deneme=gösterim (7/7, 2/2), 11 ilk oyun → 1 ikinci
   oyun, 17 başlangıç / 1 game_over; 1.7.0'da hiç purchase/ending/cosmetic_buy yok. Simülatör testleri canlı veriye yazıyor
   (oteki_* olayları) → sonraki build'de test cihazını isTestMode ile işaretleme önerildi.
2. **[9 Ekim: PLAN HAZIR, KULLANICI SEÇİMİ BEKLİYOR → https://claude.ai/artifact/RKvHHKqeuVWjdXccW6FR2E · kodlar Y1–Y5 A/B/C;
   önerilerim Y1-A Y2-A Y3-A Y4-B Y5-A; yalnız yeni oyuncu ilkesi (games_played); seçimsiz düzeltmeler + ölçüm app_hidden/tutorial_done/first_year_end.
   Teşhis: ilk karta 16 dokunuş, 6. karttan önce 6–7 sistem, ilk Ferman (tek güç) ↔ Kayırma çelişkisi (11 oyuncuda 26 tetik),
   Kanuni'nin Viyana'sı 4. yılda (ücretsiz 2 yıl), yarısı 1. yılı bitirmiyor. Test: scratchpad nux/journey.js]** Yeni oyuncu deneyimi: ayrıntılı öneri / düzeltme / ekleme planı hazırla (web sayfasında, oyunun kendi tasarımıyla,
   her öneri için 3 seçenek). Puan değerlendirmesinde en zayıf alan (5/10): ilk oyunlarda çok sistem ve pencere üst üste;
   ücretsiz oyuncu 2. yılda duruyor ama en iyi kısımlar (Asırlar, diplomasi, Öteki Oda) 4. yıldan sonra. Fikir yönü:
   sistemlerin birer birer açılması, 2. yıl bitmeden bir "vay" anı, ilk 10 dakikanın akışı.
3. **ASC Product Page Optimization (A/B testi) ve Custom Product Pages stratejisi geliştir.** Örn. farklı kitlelere farklı
   sayfa (Osmanlı tarihi meraklısı / Reigns benzeri kart oyunu seven / strateji), ikon ve ekran görüntüsü A/B testleri,
   reklam kampanyalarına bağlanacak özel sayfalar, 17 dilde nasıl ölçekleneceği. Önce mevcut durum ve ASC'nin sınırları
   (API ile neler yapılabilir) incelenir.
4. **Kozmetik ve akçe ile satılabilecek öğeler: analiz + öneriler.** Mevcut: çini çerçeveler (5), kaftan, hattat kalemi,
   kişisel mühür, tuğralar, Divan kedisi, eşyalar, Kader Mührü, Lütuf, yatıştırma, Af, ferman değiştirme. Hangileri ne kadar
   kullanılıyor (TelemetryDeck), fiyat/değer dengesi, yeni kozmetik ve akçe harcama noktası önerileri (oyunu bozmadan,
   oyunun tasarım diliyle; görseller için prompt + dosya adı).
Bu dört iş için çıktılar web sayfası olarak sunulur; kullanıcı kodlarla seçer.


## SIRADAKİ — 1.7.1 / build 47 İNCELEMEDE (9 Ekim 2026, 00:58 UTC gönderildi) ← BURADAN DEVAM
Gönderim f35f0aa5…: 1.7.1 (47) + 42 başarım + 1 liderlik = 44 öğe, WAITING_FOR_REVIEW (kullanıcı gönderdi).
**Onaydan sonra yapılacaklar:**
1. Game Center gerçekten yayında mı: ASC'de başarımlar/liderlik LIVE; gerçek cihazda bir başarım kazanıp GC'de görünüyor mu.
2. Gerçek cihaz (yayın sürümü): bir reklamı yarıda kapat → "Reklam sonuna kadar izlenmedi", ödül yok; sonuna kadar izle → ödül.
3. Bildirimler doğru saatte (10:00 hediye, 19:30, 21:00 seri) geliyor mu.
4. Öteki Oda: Tam Sürüm'le 4. yıla gelen bir oyunda gece açılıyor mu (kafes K-A, açıklama, kartlar, şafak).
5. 1–2 hafta sonra AdMob'da 1.7.0 / 1.7.1 eBGBM karşılaştırması (50 SKAdNetwork kimliğinin etkisi).
6. TelemetryDeck: oteki_night / oteki_done / oteki_trap olayları ile kaç oyuncunun geceyi oynadığı, kaçının tuzağı bozduğu.
Reddedilirse: ret gerekçesini oku; Game Center öğeleri gerekiyorsa ayrı gönderime alınabilir.

### 1.7.1 içeriği (özet)
**9 Ekim 2026:** Öteki Oda (Rakip Vezir gecesi, 4 yılda bir) eklendi; kullanıcı seçimleri **1-C1** (opak yazı kutusu ≥2 sn +
açıklama penceresi, TAMAM), **K-A** (kafes TEK görsel olarak belirir, yazıdan sonra tam ortadan ikiye ayrılıp iki yana ekrandan
çıkar), **2-B**, **3-A** (kullanıcının safak + mektup görselleriyle), **5-A**; 3. gece adı **Kanlı Ay**. Ayrıntı CLAUDE.md §3j.
Sayfa: https://claude.ai/artifact/BbjDKbbwvVDvconyV7Q4V8
- **Game Center:** 7 başarım ASC'de oluşturuldu (oteki_reader 5, oteki_exile 3 gizli, dip_first 3, dip_all 6, dip_two 4 gizli,
  dip_refuse 4 gizli, memory_sharp 5). Toplam puan tam 1000 (Apple sınırı; eskiler 970). Görseller mevcut çerçeveyle + oyundaki
  portre (scratchpad gcimg/new_*.png), TR/EN, 14 görsel COMPLETE. **1.7.1 incelemeye gönderilirken sürümün Game Center
  bölümünde bu 7 başarım SEÇİLMELİ**, yoksa GC'de görünmezler.
- **Bildirim düzeltmesi:** notifications.js `plan(now)` saatleri gerçek saatten değil verilen `now`'dan (oyuncuya etkisi yoktu).
- **Testler (son):** oteki_test 99/99 (Chromium+WebKit, TR/EN, K-A ölçümü, ipucu bekleme, 320/375/390); tam tur 43 grup: 40 doğrudan,
  oteki (test hatası düzeltildi → 99/99), v8_feat (bildirim → 0 FAIL), dip (makine yükü; boştayken 2×8/8 geçti). Uzun oyun
  testleri artık geceyi de oynuyor (#oteki-ov düğmeleri döngülerde).
- **Build 47** yüklendi (Delivery `985027f2-efea-40e9-b8c3-1ef556bdd30d`; IPA kontrol: 1.7.1/47, 50 SKAN, oteki.js + 7 görsel,
  gerçek reklam kimliği, test kimliği/simülatör betiği yok). Simülatörde gerçek iOS'ta bir gece oynandı (kafes K-A, açıklama, kartlar).
- **Build 47 1.7.1'e BAĞLANDI** (VALID, şifreleme false; sürüm READY_FOR_REVIEW). Kullanıcı 46'yı incelemeden geri çekmişti.
- **Game Center hiç yayında DEĞİLDİ (9 Ekim keşfi):** 42 başarımın 42'si ve "years_survived" liderlik tablosu v2 API'de
  PREPARE_FOR_SUBMISSION, yayın kaydı 0 — uygulama yayına çıktığından beri GC oyunculara hiç görünmemiş (oyun raporluyor ama
  Apple göstermiyor). Hepsi (42 + 1) kullanıcının taslak gönderimine (reviewSubmission f35f0aa5…) API ile eklendi; taslakta
  1.7.1 + 42 başarım + 1 liderlik = 44 öğe, hepsi READY_FOR_REVIEW. Yöntem: POST /v1/reviewSubmissionItems, ilişki
  gameCenterAchievementVersion / gameCenterLeaderboardVersion (sürüm id'si: GET /v2/gameCenterAchievements/{id}/versions).
- **Kalan:** kullanıcı taslağı "Submit for Review" ile gönderecek. Onaydan sonra GC'de başarımların göründüğünü kontrol et. TestFlight'ta gerçek cihazda:
  bildirim, hediye reklamı, reklamı yarıda kapatma ("izlenmedi" + ödül yok), 4. yılda bir gece (bunun için uzun oyun gerekir).

## SIRADAKİ — 1.7.1 / build 46 ASC'DE, İNCELEMEYE GÖNDERİLMEDİ
(Kalan: kullanıcı kararıyla incelemeye gönderme. Öncesinde TestFlight'ta gerçek cihazda: bildirimler, hediye reklamı,
bir reklamı YARIDA kapatıp "Reklam sonuna kadar izlenmedi" mesajı + ödül gelmediği. Build 45 KULLANILMAMALI — hatalı.)

**Build 46 (8 Ekim 2026 akşam) — Delivery `514891d3-27ed-465f-adb0-87e13cc031e3`, commit b8b8b2e. VALID, şifreleme false,
1.7.1 sürümüne BAĞLANDI (45'in yerine; API ile doğrulandı), sürüm PREPARE_FOR_SUBMISSION. Metinler/keywords değişmedi.**
- **Hata (kullanıcı fark etti): ödüllü reklam yarıda kapatılsa da ödül veriliyordu.** 26 Eylül (1cbce90, 1.4.1) beri
  `onRewardedVideoAdDismissed` tek başına ödül sayılıyordu; 6 ödül noktasının hepsinde (hediye, İkinci Şans, Kâtip,
  Kritik An, Tahkik, Lütuf). native_ads_test "noreward" senaryosunda +1 BEKLİYORDU — test kodu kopyalamıştı.
  Düzeltme: ödül yalnız "ödül kazanıldı" sinyaliyle; kapanışta yoksa 1,5 sn bekle → `onCancel("skipped")` →
  `_adFailText`. Yükleme/gösterim/yenileme koduna dokunulmadı (git diff ile gösterildi). AdMob geliri gösterimden
  sayıldığı için etkilenmiyordu; kayıp oyun içi (bedava ödül).
- **Info.plist SKAdNetworkItems 1 → 50** (Google'ın resmî listesi, developers.google.com/admob/ios/3p-skadnetworks).
  Diğer 21 ayar birebir aynı (plistlib karşılaştırması). Etki: diğer reklam ağlarının teklif vermesi; ölçülmüş yüzde yok.
  1–2 hafta sonra AdMob'da "Uygulama sürümü"ne göre 1.7.0/1.7.1 eBGBM karşılaştırılacak.
- **Simülatör (Debug + Google test rewarded unit, geçici yalnız iOS kopyasında, sonra geri alındı):** reklam yüklendi ve
  gösterildi (ATT izinli ve izinsiz), "Ödül verildi" sonrası kapatınca menü sayacı 0 → 1, uygulama kapatılıp açılınca 1.
  Google test reklamının ilk parçasında kapatma düğmesi yok → yarıda kapatma simülatörde denenemedi (otomatik testte var).
- **Tam test turu (scratchpad t/full_run4.sh, katı: çıkış kodu + çökme + FAIL satırı):** 42 grup temiz. İlk turdaki
  kırmızılar test kaynaklıydı ve düzeltildi: dip/mem (rastgele erken ölüm, yüklü makinede adım sınırı — tekrarlarda geçti),
  v8_money (ortalama güç ≥65'te %6 felaket kartı sefer kartının önüne geçiyordu → test güçleri 50'ye sabitlendi),
  overflow (ferman parşömeni 0,5 sn'de açılıyor, ölçüm 500 ms'de yarım açılışa denk geldi → 900 ms; ekran görüntüsü temiz).
  Yeni testler: native_ads (noreward=0, dismissfirst=1, nodismissnr=0, İkinci Şans/Kâtip/Kritik An yarıda kapatma),
  ad_skip_test (Tahkik), v8_money (Lütuf yarıda kapatma).
- **Ders:** test beklentisi koddan değil iş kuralından yazılır. Para/ödül kuralları: izlenmeyen reklam ödül vermez; akçe
  düşmeden etki yok; akçe düştüyse etki ya da iade; bir ödül iki kez verilmez.
- Bekleyen karar (kullanıcıya soruldu, cevap yok): reklam sırasında iOS sayfayı yeniden yüklerse izlenip izlenmediği
  bilinemiyor → şu an hediye/Lütuf bekleyen kayıtla VERİLİYOR (günde en çok 1 kez, 1–5 akçe).
- Öneri (sonraki sürüm): reklamın yarıda kapatılmasını ayrı ölçüm olayı olarak say (ad_skipped).

**Durum (8 Ekim 2026, 17:30 TR):** 1.7.0 (build 44) onaylandı, yayında. 1.7.1 / **build 45** yüklendi (Delivery
`5d508f54-61ef-4776-ac98-87cea8e0f58b`, VALID, şifreleme false), ASC'de 1.7.1 sürümü açıldı (id a9dbb152-…) ve build bağlandı:
PREPARE_FOR_SUBMISSION. Kullanıcı isteği: 1.7.0'ın bütün lokalizasyonları AYNEN aktarıldı (Apple promotionalText ve
whatsNew'i boş getirdi → 1.7.0'dan kopyalandı), YALNIZ 17 dilin Keywords alanı kullanıcının havuzlarıyla güncellendi
(≤100 bayt, ad/alt başlıkla çakışan kelime yok). Alan alan doğrulandı: fark yok. İncelemeye GÖNDERİLMEDİ.

**Ad/alt başlık düzeltmesi (8 Ekim, kullanıcı isteği "tüm lokalizasyonlar kendi dilinde"):** yalnız düzenlenebilir appInfo
(1fb72e67…, 1.7.1 ile yayına çıkar; yayındaki b704b32c… dokunulmadı) değişti:
- it: "Divan : Grand Vizir" / "Équilibre et pouvoir ottomans" (Fransızca) → **"Divan: Gran Visir" / "Equilibrio e potere ottomano"**
- fr-FR: "Divan: Grand Vizier" / "Rule the Ottoman Empire" (İngilizce) → **"Divan : Grand Vizir" / "Équilibre et pouvoir ottomans"**
- de-DE alt başlık: "Osmanischen Reich" (yarım) → **"Regiere das Osmanische Reich"**
- nl-NL alt başlık: "Ottomanen" → **"Regeer het Ottomaanse Rijk"**
- Bu yüzden keywords: it'den "potere" çıktı (93 B); fr-FR'den "pouvoir" çıktı, "empire" girdi (98 B); nl-NL'den "rijk" çıktı,
  "troon" girdi (98 B). de-DE keywords değişmedi.
- Son kontrol (ASC'den geri okuma): 17 dil kendi dilinde, ad/alt başlık ≤30, keywords 17/17 kurallara uygun; 1.7.0 → 1.7.1
  açıklama/whatsNew/promotional birebir aynı. Yedekler: scratchpad snap_170 / snap_171_after / snap_171_final.json.

**GitHub push + Vercel deploy:** kullanıcı onayıyla 8 Ekim'de yapıldı (45a3787; build 46 düzeltmesi b8b8b2e ile tekrar).

**İçerik:** aşağıdaki "8 Ekim BÜYÜK PAKET".
Öneri + uygulama sayfası: https://claude.ai/artifact/21oDqMLacpHpaTUf83Ntdh (en üstte "2. tur" = uygulananlar, ekran görüntüleriyle).
Kullanıcının görselleri: ~/Desktop/divan (çini 5, akce, muhur-humayun, lutuf 4) → assets/frames, assets/icons, assets/lutuf.

**Hata düzeltmeleri (1. tur):**
- Market: mühür kaydedince Çini/Kaftan/Kalem satırları siliniyordu (geri dönememe) → M1-C ile mühür artık satır içinde.
- Günlük hediye reklamında akçe kaybı: simülatörde (Google test reklamı) sayfa reklam sırasında gizleniyor; ödül yalnız
  kapanışta yazılıyordu, iOS web içeriğini yeniden yüklerse kayboluyordu → ödül sinyalinde anında yazılır (RewardedAds.show
  4. parametre onEarned) + sadrazam_daily_gift_pending ile açılışta kurtarma.
- Mührü Al öncesi kısa ekran (sahne 0,4 sn'de beliriyordu) → ilk karede opak.
- Kart düğmeleri çerçeveden taşıyordu: çini çerçeve bandı (çerçevesiz testler göremiyordu) → düğmeli kartlarda alt boşluk;
  Ferman parşömeni küçük ekranda sıkıştı + BAŞ ÜSTÜNE yapışık.
- Devam et/Yeni oyun bandı menülerde asılı kalıyordu → yalnız OYNA'da soru (_askResumeThen).
- Görüş Yaz (web sürümüne gidiyordu) kaldırıldı; puan penceresi EN'de Türkçe çıkıyordu.
- Tam Sürüm sahibine ödeme ekranı → "TAM SÜRÜM · SENİN ✓" + bilgi penceresi.
- Şans kartı decide()'dan geçmediği için chanceCardsPlayed/chanceStreak hiç artmıyordu (Kader Sınavı/Şans Tanrısı alınamıyordu).
- Oyunu bitir düğmesi ortalı, opak kırmızı. Kart arkası dönüşü 2 sn. Keselerde "N İkinci Şans" kaldırıldı.

**Kullanıcı seçimleriyle uygulananlar (2. tur):** M1-C, M2-A (5 çini tek tek 3/3/3/4/5), M3-A, K1-A, Mühr-i Hümayun görseli,
T1-A (ortak menü zemini --menu-bg), R1-A Kader Mührü (şans 1 / sefer 2 akçe, yılda 1), R2-B çipler, R3-A + A4 Sultan'ın
Lütfu (3 yılda bir → 70; 1 akçe ya da reklam), F2-A + D (kademeli gazap + Af 2 akçe), A2 yatıştırma (1 akçe, yılda 2),
T-A Günün Sorusu (HEDİYE penceresinde, data/trivia.json 55 soru), D-A 10 düğüm, S-B mevsim tonu (kartların arkasında),
N1 N2 N3 N7 N9 + N-E1 + N-E4 bildirimleri, hediye 1-1-2-2-3-3-5, K2 tuğralar (Wikimedia kamu malı), K7 kedi, E1, E4.
Başarımlar zorlaştırıldı (22) + Game Center TR/EN metinleri API ile eşitlendi (yedek: scratchpad gc_backup.json).
Boyut: müzik MP3 → AAC 112 kbps (.m4a; 39 → 29 MB), 8 kullanılmayan görsel design-sources/'a; web paketi 96 → 80 MB.

**Build 45 öncesi yapılacaklar:**
- tools/denge.py + node --check + ad taraması (§2 / §8b).
- Bildirim izni ve bildirime dokunma gerçek cihazda bir kez denensin (simülatörde 3 senaryo geçti).
- Game Center metin değişiklikleri yeni sürümle incelemeye gider; ayrıca bir işlem gerekmiyor.
- Yeni sürüm notu: Günün Sorusu, bildirimler, Kader Mührü, 5 çini, tuğralar, kedi, 10 düğüm.

**Testler (scratchpad t/):** v8_money_test (136), v8_feat_test (152), daily_test (56), ui8_test, overflow_test (FRAME=…),
fuzz_test (taşma ölçümü ekli). Eski bg/fx/ferman/money/cosm/flow testleri yeni kurallara göre güncellendi.

## SIRADAKİ — 1.7.0 / build 44 İNCELEMEDE (7 Ekim 2026, 12:03 TR) ← BURADAN DEVAM

**Durum:** 1.7.0 / **build 44** (Delivery `d00056a0-c76f-4bf0-a8eb-93d12c69e9f3`) yüklendi; kullanıcı build 43'ü
incelemeden çekip 44'ü gönderdi → WAITING_FOR_REVIEW (gönderim d0ae70f2…). Export compliance API ile false yapıldı
(yeni build'lerde HER SEFERİNDE kontrol et: usesNonExemptEncryption boş kalırsa gönderim 409 verir).
**Push + Vercel deploy yapıldı (7 Ekim, 3ab6a60); canlıda yeni kod doğrulandı.**

**Build 44'te olanlar (43'e ek):**
- Büyük yama (fb71c05): G2-B duraklat alt penceresi; A1 İkinci Şans'ta yerinde kese, A3 akçe göstergesi, A4 48 saatlik
  Hoşgeldin bandı, A7 ölüm ekranında kozmetik önizleme, A9 satın alma töreni; Y1 bağlamsal ipuçları (6, her biri bir kez),
  Y2 ölüm dersi + sıradaki hedef; K1 saltanat unvanı, K2 Kodeks albümü, K4 çini kart arkası, K6 tarihte bu yıl (34 olay),
  K7 başarım mührü. Ayrıntı aşağıda "BÜYÜK YAMA UYGULANDI" ve CLAUDE.md.
- G1-A1 ana menü: #btn-play (OYNA) seçili modun gizli eski düğmesine tıklar (btn-start / btn-pasa-mode / btn-challenge,
  hidden ama işleyicileri aynı); #mode-seg seçimi sadrazam_menu_mode'da; İLERLEMEN #progress-grid 2×2 .prog-tile
  (btn-asir/.asir-cnt, btn-defter/.defter-cnt, btn-achievements/#ach-count-badge, btn-howto; btn-pargali .wide).
  Güç önizleme kutuları (#intro-stats-preview) kaldırıldı. _updateMenuCounts menü açıkken saniyede bir.
- G3-A2 Market: #market-tabs (Akçe/Eşyalar/Kozmetik, açılışta Akçe; _marketTab, _marketShowAkce), #akce-x üst kapat,
  2×2 büyük mühür, .pack-per ("N İkinci Şans"), .price-in altın düğme, .pack-value gerçek fiyattan değer rozeti
  (_packPriceNum; 10'luk keseye göre ≥%10). "Akçe yetmiyor" yönlendirmeleri Akçe sekmesine geçer.
- Önizleme sayfaları: https://claude.ai/artifact/CdRnh1gUMFZuuvxcSEDRAT (büyük yama), https://claude.ai/artifact/CzTskzKzTzQ4ExW21JKKtH (öneriler).

**Testler (scratchpad):** g13_test.js (G1/G3, hepsi geçti), new_feat_test.js (hepsi geçti), ux_fix_test.js (D6 Market
ipucu 390'da artık çıkmıyor — sekmeli Market sığdığı için doğru davranış, test beklentisi eski), long_test.js /
native_ads_test.js / death_test.js / fuzz — son tur sonucu sohbette. Gerçek cihazda henüz denenmedi.

**Yayından sonra bakılacaklar:** AdMob gösterim/istek oranı; TelemetryDeck olayları: ad_impression, quick_pack,
wallet_tap, starter_band_tap, cosmetic_buy, coach_tip, reign_title, investigate_ad.

**Sonraki build için (7 Ekim fuzz bulgusu):** Başarımlar ekranında "← GERİ" yalnız 3.200 px'lik listenin EN ALTINDA
(btn-ach-back) — geri dönmek için bütün listeyi kaydırmak gerekiyor; fuzz 60 adım orada kaldı. Öneri: sultan seçimindeki
gibi alta yapışık (sticky) yap ya da üst köşeye ✕ ekle. Oyun hatası değil, kullanılabilirlik.

**Uygulanmamış öneriler (kullanıcı seçmedi):** A2 ilk kese +%50, A6, A8, A10 · Y3 Y4 Y5 Y6 · K3 K5 K8.

## SIRADAKİ — 1.7.0 / build 43 incelemede (7 Ekim 2026) + BÜYÜK YAMA seçimleri ← BURADAN DEVAM

**Durum:** 1.7.0 / **build 43** yüklendi (Delivery `023c907c-cd3d-4f8d-be4c-a6a97dca0bb2`), 1.7.0'a bağlanıp
incelemeye gönderildi: WAITING_FOR_REVIEW (7 Ekim 01:14 TR). Not: build 43'te export compliance boş kalmıştı
(usesNonExemptEncryption) → API ile false yapıldı (önceki build'lerle aynı); yeni build'lerde bunu kontrol et. Push (e3dd76c) + Vercel deploy yapıldı.
Build 42 hiç gönderilmedi (PREPARE_FOR_SUBMISSION'dayken 43 ile değiştirildi).

**Build 43'te olanlar (6–7 Ekim):** reklam düzenlemesi (aşağıda), EN şans/müzakere kartları, metin düzeltmeleri ve
arayüz düzeltmeleri S1–S8 + D1–D8 (commit ada0126; ayrıntı CLAUDE.md §3h-5):
- S1 Duraklat: Devam Et en üstte (primary), "Oyunu bitir…" onaylı (gm-confirm), touchend'de silme yok.
- S2 Duraklat'ta Müzik/Efektler (gm-mus / gm-sfx, Ayarlar'la aynı localStorage).
- S3 Ana menü: #intro-footer akışta (absolute değil); @media max-height 880/740 sıkıştırma; SE'de her şey sığıyor.
- S4 ::before görünmez dokunma alanları (☰, ferman çipi; büyüteç/Tahkik yalnız kart kenarına doğru).
- S5 Nasıl Oynanır: 8 araç (howto.t_*), sticky altın başla düğmesi, klavye satırı html.native'de gizli.
- S6 .negot-card (müzakerede portre küçük; dealNext başında ve letter-card ile birlikte temizlenir).
- S7 _cagToast başlığın (header-row / ferman-chip) altında açılır.
- S8 sultan kartı "SEÇİLDİ" rozeti (html[lang=en] → SELECTED), alt şerit geçişi.
- D1 _btnFirstHint (ilk 3 görüş etiketi), D2 Deneyimli Mod + Promosyon kaldırıldı, previewMode HERKESE false
  (Tahkik/Usturlap'ı işlevsiz kılıyordu), D3 başarım rozeti 0/N (.zero), D4 #restart-btn sticky,
  D5 başarım sekmeleri 3×2 / 40px, D6 #scroll-hint (intro/akce/achievements, eşik 48px), D7 ikincil yazı opaklığı,
  D8 Market sandık notu üstte + oyun içi dükkân .esya-note.
- Testler: scratchpad ux_fix_test.js (136 kontrol ×2 tur), ad_test, long_test, death_test, native_ads_test (164),
  fuzz 5 ayar × 600 adım — hepsi temiz.

**7 Ekim (öğleden sonra) — BÜYÜK YAMA UYGULANDI (commit fb71c05, build YOK):** kullanıcı seçimi
A1 A3 A4 A7 A9 · Y1 Y2 · K1 K2 K4 K6 K7 + G2-B. Önizleme: https://claude.ai/artifact/CdRnh1gUMFZuuvxcSEDRAT
- G2-B: showGameMenu alttan pencere (gm-* kimlikleri aynı; ses iki ayrı anahtar). 
- A1 _quickPack* (İkinci Şans'ta 10'luk kese, ürün yoksa görünmez; alınınca spendAkce retry, A9 bitince resolve).
- A3 #intro-wallet. A4 STARTER_BAND_AT (48 sa, #btn-full-version.starter-band). A7 _renderCosmPreview (ilk oyunda yok).
- A9 _akceCeremony (purchaseAkcePack başarıda). Y1 COACH_TIPS/_coach* (sadrazam_coach; #coach-overlay fitil ve klavyeyi
  durdurur). Y2 DEATH_LESSONS + _nextGoalHTML. K1 _reignFav (cag.rf) + REIGN_TITLES + paylaşım metni.
- K2 showKartKodeksi (KODEKS_OPEN_KEY, süzgeç, gölge). K4 _playCardBack (#card-back, kartın İÇİNDE katman).
- K6 TARIH_OLAYLARI (34; düğüm yılları, sultan ölümleri, sadrazam idamları bilerek yok). K7 .achievement-toast.ach-seal.
- Testler: scratchpad new_feat_test.js (hepsi geçti); ux_fix_test.js ve long_test.js ipuçlarını görülmüş sayacak ve
  G2-B'ye göre güncellendi. **Bekleyen seçim:** G1-A1/A2/A3 (önerim A2), G3-A1/A2/A3 (önerim A2). Seçimden sonra
  uygulanıp test, sonra build 44 (1.7.0'a mı 1.7.1'e mi — 43 incelemede).

**BÜYÜK YAMA — öneri sayfası:** https://claude.ai/artifact/CzTskzKzTzQ4ExW21JKKtH
(9 tasarım: G1 ana menü A/B/C, G2 duraklat A/B/C, G3 Market A/B/C — oyunun kendi style.css'iyle çizildi;
A1–A10 akçe satışı, Y1–Y6 yönlendirme, K1–K8 keyif). Taslak üreticiler: scratchpad demo/gen.py, gen2.py.
**Kullanıcı seçimi (7 Ekim):**
- G1 = A, ama "İlerlemen" kutucuklarıyla Tam Sürümü Aç arasında boşluk kalıyor; kutucuklar büyütülebilir →
  bunun için 3 alternatif daha istendi.
- G2 = B (uygula).
- G3 = A beğenildi ama "geliştirilebilir" → A'ya benzer 3 seçenek daha istendi.
- Akçe satışı listesi anlaşılmadı ("birini mi seçmeliyim?") → önce açıklama, sonra hepsi birlikte yapılacak.
Önerim: G1-A · G2-B · G3-A · A1 A2 A3 A4 · Y1 Y2 · K1 K2 K3. Önce web demo, onaydan sonra oyuna.

## SIRADAKİ — 1.7.0 / build 42 (6 Ekim 2026 gece) ← BURADAN DEVAM

**Durum:** 1.7.0 / **build 42** yüklendi (Delivery UUID `1056bc73-e8ed-4c42-a2b1-08efb521698c`, sürüm numarası
DEĞİŞMEDİ). Build 41 ile bekleyen inceleme gönderimi (`0e4bf5b5-…`, 6 Ekim 01:26) **iptal edildi**; build 42
işlendi (VALID) ve 1.7.0.a bağlandı; sürüm durumu PREPARE_FOR_SUBMISSION. **İncelemeye yeniden gönderim kullanıcıda.**
Gönderimde yalnız sürüm vardı, IAP yoktu (oyunun kullandığı tüm IAP'lar APPROVED; `fullnoads` / `akce30start`
SEÇİLMEMELİ). GitHub push (d1765a1) ve Vercel deploy yapıldı, canlıda yeni reklam kodu doğrulandı.

**Build 42'den SONRA yapılanlar (commit d0257b4 — build'de YOK, push/deploy YOK, bir sonraki build'e girer):**
- EN: şans kartları (5) ve müzakere kartları (2) İngilizce oyunda Türkçe yazıyordu → metin, karakter adı,
  6 seçenek çevirisi (`label_en`). Fuzz testi buldu.
- Metin: ödeme ekranı/Market "Oyun başında geçiş reklamı yok" → "Saltanat bitince çıkan geçiş reklamı yok"
  (TR+EN). Build 42'de eski metin var (yanlış ama zararsız).
- Metin: Nasıl Oynanır "Her 10 kartta bir yıl" → 24 (TR+EN; CARDS_PER_YEAR = 24).

**Oynanış doğrulaması (6 Ekim gece):** fuzz testi 4 ayar × 600 adım (Chrome/TR/Tam, WebKit/EN/Tam — 6. yıl,
WebKit/TR/sahte iPhone, Chrome/EN/ücretsiz) → hata, takılma, kural ihlali yok. Tek bulgu yukarıdaki EN sızıntısı.

**SIRADAKİ OTURUM — Arayüz (UX) incelemesi, kullanıcı seçimi bekleniyor:**
Rapor: https://claude.ai/artifact/ERTHhhCRCeftPAci2mk6BL (27 ekran × 390×844 / 375×667, ölçümlü).
Kullanıcı kod verecek (ör. "S1 · S2 · G2"). Özet:
- S1 KRİTİK: Duraklat'ta "Oyunu Bitir" ONAYSIZ kaydı siliyor (`doQuit` → clearSave, touchend'de de) ve
  "Devam Et"in hemen üstünde. S2: oyun içinden ses/müzik kapatılamıyor (Duraklat'ta Ayarlar yok).
- S3: ana menü iPhone SE'de 195 px taşıyor (Market/Hediye/Ayarlar/Tam Sürüm görünmüyor), `#intro-footer`
  (absolute bottom) düğmelerin üstüne biniyor. S4: ☰ 36×36, büyüteç 36×36, Tahkik 46×36, ferman çipi 25 px —
  görünmez dokunma alanı 44'e. S5: Nasıl Oynanır eksik (ferman/Tahkik/Arz/eşya yok), klavye satırı, düğme görünmüyor.
  S6: müzakere kartı eşya kutularını ekrandan itiyor. S7: SE'de ilk Arz açıklaması yıl+☰'yi örtüyor.
  S8: sultan seçiminde sabit düğmeler son kartı örtüyor.
- G1 ana menü (OYNA + mod seçici + 2×2 ilerleme + alt şerit), G2 Duraklat (devam üstte, ses, korumalı çıkış),
  G3 Market sekmeleri (Akçe/Eşyalar/Kozmetik, üstte ✕, "+ AL"). D1–D8 küçük dokunuşlar.
- Önerilen sıra: 1.7.1 küçük (S1 S2 S4 S7 D2 D3) → 1.7.1 orta (S3 S6 S8 D4 D5 D6) → 1.8 (G1 G2 G3 S5 D1 D7 D8;
  önce web demo). Mekanik/kural/fiyat/reklam DEĞİŞMEZ; #game ve kart kaydırma CSS'ine dokunma.
- Ekran görüntüsü betiği: scratchpad `ux_shots.js` (yeniden yazılabilir; ölçüm `measure.json`).

**Yayından sonra bakılacaklar:**
1. AdMob: gösterim / istek oranı yükselmeli (eskiden 39/311 ≈ %12,5). Reklam birimine göre böl.
2. TelemetryDeck: `ad_impression` (gerçek gösterim) ile AdMob gösterimini karşılaştır; `investigate_ad` kaç kez.
3. Gerçek cihazda: ölüm → geçiş reklamı → ölüm ekranı; Tam Sürüm'de reklam yok; Tahkik reklamı.
4. Oyun sonu reklamı oyuncuyu kaçırıyor mu (oturum başına oyun sayısı, ertesi gün dönüş) — gerekirse sıklığı düşür.

### 6 Ekim 2026 (akşam) — Reklam analizi ve düzenlemesi (commit ef3b991, d1765a1)

**Analiz (AdMob ekranı: 311 istek, 39 gösterim, eşleşme %100, ₺47,44):**
- Boş reklam DÖNMÜYOR (eşleşme %100). Kodda gösterimi yutan bir hata yok.
- Fark "hep hazır tutma"dan: her açılışta 1 ödüllü + 1 geçiş reklamı yükleniyordu; geçiş reklamı yalnız her
  3. "Oyuna Başla"da, ödüllü reklam yalnız isteğe bağlı gösterildiği için yüklenenlerin çoğu kullanılmadan
  uygulama kapanıyordu (gösterilme oranı ≈ %12,5).
- Tam Sürüm sahibi geçiş reklamı zaten görmüyordu (5 Ekim'den beri) ama reklam ona da yükleniyordu (boşa istek).
- Yüklenen reklam ~1 saat sonra geçersiz oluyor; kod bunu bilmediği için uzun oturumda gösterim kaybı olabiliyordu.
- `ad_shown` olayı reklam açılmadan (deneme anında) gönderildiği için gerçek gösterim sayısı ölçülemiyordu.

**Eklenenler / değişenler:**
- **Geçiş reklamı HER oyun bitişinde** (kullanıcı isteği; eskiden her 3 oyunda bir, oyun başında):
  ölüm sahnesi → reklam → ölüm ekranı (`_gameOverInterstitial`). Oyun başında artık reklam yok.
  Reklam hazır değilse/açılmazsa ölüm ekranı hemen gelir — oyun reklama asla bağlı kalmaz.
- **Tam Sürüm / Reklamsız sahibine reklam hiç istenmiyor** (yalnız gösterilmemesi değil).
- **Bayat reklam yenileme**: 55 dk'yı geçen reklam atılıp yenisi yükleniyor (uygulamaya dönüşte, dakikada
  bir ve göstermeden önce) — iki reklam türünde de.
- **Ölçüm**: yeni `ad_impression` olayı (reklam gerçekten ekrana çıkınca); `ad_shown` deneme sayısı olarak kaldı.
- **Yeni ödüllü reklam — Tahkik**: yılın 3 hakkı bitince yılda 1 kez "Reklam İzle · +1". İzlenirse hak o kartta
  hemen kullanılır, Sultan'ın sabrı yine düşer. Akçeyle satılan bir şeyin yerine geçmez. Kayıtta (`cag.tka`).
  Olay `investigate_ad`. Ödüllü reklam yerleri artık 5: İkinci Şans, günlük hediye, Kâtibin Notu/Müneccim,
  Kritik An (Şifa Otu), Tahkik.

**Bulunan ve düzeltilen sorunlar:**
- Tam Sürüm sahibine açılışta yine de geçiş reklamı isteniyordu (yukarıda).
- Bu düzeltmenin ilk halinde yarış durumu: reklam modülü game.js yüklenmeden sahipliği soruyordu → kayıtlı
  Tam Sürüm sahibinde bile 1 istek gidiyordu. Sahiplik artık doğrudan kayıttan da okunuyor (sahte iPhone testi buldu).
- Tahkik teklifi açıkken kart değişirse izlenen reklamın ödülü kaybolabilirdi → ödül yine verilir, sonraki karta
  "+1 TAHKİK" bildirimi; eski karttaki teklif penceresi yeni kartta kapanır.
- Bayat (1 saati geçen) reklamın açılmaması / gösterimin sayılmaması (yukarıda).

**Bilinen küçük durum:** temiz kurulumda Tam Sürüm sahibine açılışta en fazla 1 istek gidebilir (sahiplik
RevenueCat'ten reklam isteğinden sonra geliyor); sonraki açılışlarda yok.

**Testler (hepsi geçti):** `ad_test.js` 24 (Chrome+WebKit × TR/EN), `native_ads_test.js` 164 (sahte iPhone: AdMob
olay sıraları, gösterilemedi/yüklenemedi/uzun reklam, İkinci Şans/günlük hediye/Kâtip/Kritik An, oyun sonu reklamı,
Tahkik reklamı), ölüm sahnesi testi, `long_test.js` (ses açık/kapalı ilk kart + uzun oyun). Gerçek AdMob cihazda denenmedi.

## (ESKİ) 1.7.0 (build 41) — 6 Ekim'de incelemeye gönderilmişti, build 42 için gönderim iptal edildi

**Durum:** 1.7.0 / build 41 yüklendi (Delivery UUID `f9bed195-688d-4f4b-ba07-177ee8f26d3f`, işlendi: VALID).
ASC'de geri çekilmiş 1.6.0 sürüm kaydı **1.7.0** yapıldı ve build 41 bağlandı (17 dil yerelleştirmesi duruyor).
**İncelemeye gönderim kullanıcıda** (6 Ekim son kontrol: PREPARE_FOR_SUBMISSION, açık gönderim yok, oyunun
kullandığı tüm IAP'lar APPROVED). Gönderirken `fullnoads` ve `akce30start` SEÇİLMEMELİ (ikisi de kullanılmıyor).
GitHub'a push YAPILMADI (onay bekliyor).

**6 Ekim sonrası ASC durumu (kullanıcı yaptı / doğrulandı):**
- App Privacy: Usage Data → Product Interaction ZATEN ekli (amaç Analytics, not linked, not tracking olmalı).
- "What's New": 1.6 metni bırakıldı — 1.6 hiç yayınlanmadığı için 1.7'yi de kapsıyor (kullanıcı kararı).
- **Birincil dil tr → en-US yapıldı** (kullanıcı). Sebep: ekran görüntüleri yalnız tr / en-US / ar-SA'da (5 iPhone 6.7"
  + 5 iPad 12.9"); diğer 14 dil birincil dilin görsellerini gösterir — artık İngilizce. Yeni dile görsel
  eklenirse o dil kendi görselini kullanır.
- ASC'nin yeni arayüzünde görseller ilk bakışta görünmeyebilir; API'de hepsi COMPLETE.
- **Gizlilik politikası URL'si** de-DE ve ja'da eksikti (inceleme engeli) → API ile eklendi; 17 dilin hepsi
  `https://sadrazam-web.vercel.app/privacy.html`.
- **Canlı privacy.html eskiydi** ("No first-party analytics") → Vercel'e deploy edildi (6 Ekim, kullanıcı onaylı);
  canlıda "Anonymous Usage Analytics" + TelemetryDeck, Last updated: October 2026. Aynı deploy web/test
  sürümünü de 1.7 koduna güncelledi (web'den gelen ölçüm olayları isTestMode=true).

**Açık kalanlar:**
1. (İsteğe bağlı) Tam Sürüm / Hoşgeldin IAP açıklamasına "reklamsız / ad-free" — ASC arayüzünden elle (API 409).
2. TelemetryDeck panosunda appVersion **1.6.0** olan olayları ele (5 Ekim test turundan sahte veri).
3. GitHub push onayı.

### 5–6 Ekim 2026'da tek oturumda yapılanlar (ayrıntı: CLAUDE.md §3h, §3h-2, §3h-3)

**Analiz** — Oyun 66/100 puanlandı; Çağ Planı raporu: https://claude.ai/artifact/5T1k9DvNNHeZnuvTXNg6Z5
(5 zaaf: çekirdek özgünlük, karar gerilimi, hikâye/hedef, gelir modeli, ölçüm).

**1. Çekirdek mekanik** (decide() akışına dokunmadan)
- **Tahkik**: kartın sağ üstünde, yılda 3 hak (+1 Casuslar Başı Müttefik), sabır −2; iki seçeneğin etki
  yönünü gösterir (sürükleyince). Büyüteç/gizli hain sistemi aynen duruyor.
- **Arz**: 38 büyük karar (`"arz": true`); Sultan sabra göre kabul/ret (%85/%65/%45); ret → öbür taraf
  uygulanır, 8–15 kart sonra "haklı çıktın/Sultan haklıydı" kartı. Reddedilen karar hafızaya yazılmaz.
- **Lanet kaldırıldı → Kayırma Dengesi**: son 4 kararın 3'ünde aynı zümre kayrılırsa öteki üçü −6.
  Benzetimle eski zorluğa kalibre (rastgele oyun medyanı 38 → 40 kart). Başarım kimlikleri aynı.

**2. Karar gerilimi**
- 218 seçenek yeniden yazıldı; gerçek ikilem 451 → **606/662**. 22 ödül kartı `"denge_muaf"`.
- `tools/denge.py` her build öncesi zorunlu (CLAUDE.md §2 adım 0); 0 hata.
- Not: ilk raporda "198 bedelsiz" yazdı, doğrusu 134 (+54 baskın, 3 etkisiz).

**3. Asırlar (oyunun temel hedefi) + Pargalı yan görevi**
- 5 tarih düğümü: Mısır 1517 (Yavuz, 2. yıl, ücretsiz), Viyana 1529, Beylerbeyi 1589, Bağdat 1638,
  Patrona Halil 1730 (4. yıl). Hazırlık şartları + 2 karar → kalıcı sonuç, sonraki dönemlere miras,
  5/5'te "Senin Osmanlın". Menüde DEVLETİN KADERİ, sultan kartlarında düğüm rozeti, Yıl Sonu'nda satır.
- Pargalı: ilk sayfa herkese 18. kartta, mektupta ipuçları ve YAN GÖREV başlığı.

**4. Ürünler**
- Tam Sürüm artık reklamsızı içeriyor (ödeme ekranında 4. madde). Reklamsız ürünü Market'te GİZLİ
  (kod ve ASC ürünü duruyor). `fullnoads` paketi: inceleme iptal edildi, ASC'de "KULLANILMIYOR" adıyla
  READY_TO_SUBMIT (silinemiyor), oyunda hiç görünmüyor. **Fiyatlar değişmeyecek** (kullanıcı kararı;
  analiz: Apple eşleştirmesi $2,99 = ₺149,99, Tam Sürüm ₺29,99 → net ₺16,62).
- Ücretsiz oyuncuya her 3 oyunda bir geçiş reklamı sürüyor; Tam Sürüm / Reklamsız sahibine yok. (6 Ekim akşam: artık HER oyun bitişinde, bkz. en üst)

**5. Ölçüm (TelemetryDeck)**
- `analytics.js`, App ID `F3B8B209-FB1A-4FAB-B53D-5FB4DE179E3D`, namespace `com.sadrazam`. 15 olay (oyun,
  kart %15 örnek, yıl sonu, ölüm, ödeme ekranı, satın alma, reklam, Tahkik, Arz, kayırma, Asırlar…).
  Pano: dashboard.telemetrydeck.com. Yerel test adresinde kapalı (http://localhost), iOS'ta açık.
- privacy.html'e "Anonymous Usage Analytics" bölümü.

**Dünya yayını QA (6 Ekim) — bulunan ve düzeltilen hatalar**
- Dil: Türkçe olmayan her telefonda EN (kullanıcı kuralı), eski oyuncu TR kalır. Info.plist en/tr.
- ATT izin metni İngilizce varsayılan + tr.lproj Türkçe (önceden herkese Türkçeydi).
- EN'de Türkçe kalanlar: Sultan mektupları (1.5.0'dan beri), sürpriz kartlar, 4 ölüm metni + başlık,
  eşya bildirimleri, YENİ EŞYA, kayıtlı oyun bandı, seçim uyarıları, paylaşım bağlantısı (EN: bölgesiz).
- Küçük ekran kilidi: Divan Halkası kapatılamıyordu (SE/8). Market üstü, Ayarlar Kapat, sultan/başarımlar
  ekranı başı, ana menü tuğrası kesiliyordu → güvenli ortalama (style.css sonu).
- 1.5.0'dan beri değişmeyenler: rewardedads.js / interstitialads.js (yalnız ölçüm satırı), günlük hediye,
  Game Center, haptics, sounds, RevenueCat paketi, Swift dosyaları.

**Test (scratchpad t/ — oturum sonrası silinir; betikler CLAUDE.md §3h-3'te tarif edildi)**
- 26 eski grup + cag + asir: hepsi geçti (5 grup yeni kurallara göre güncellendi).
- native_ads (129 kontrol: 8 reklam senaryosu × 4 kullanım noktası + geçiş reklamı), native_iap (her ürün,
  iptal/hata, geri yükleme, promosyon, yeniden kurulum, ürün yok, ücretsiz sınır): hepsi geçti.
- overlay_fit: 40 pencere × 320/375/390 × WebKit/Chromium: her düğmeye ulaşılıyor.
- fuzz (rastgele gerçek oyun): ~9.000 adım, 8. yıla kadar; hata/takılma/değer bozulması/404 yok.
- Simülatör: sistem dili Almanca → EN, Türkçe → TR doğrulandı.

**Sıradaki fikirler (onay yok):** Asırlar'a yeni dönemler (III. Selim 1807, II. Mahmud 1826, Tanzimat),
4 dönem sonrası yeni sultanlar; ölçüm verisi geldikçe fiyat/ücretsiz sınır kararları; 52 "kör" kart
yerine denetçi çıktısına göre dönemsel denge turu.

## SIRADAKİ — 1.7 main'de, BUILD ALINMADI (5 Ekim 2026, 2. tur) (önceki)

Rapor: https://claude.ai/artifact/5T1k9DvNNHeZnuvTXNg6Z5. Ayrıntı CLAUDE.md §3h ve §3h-2.
- YAPILDI: Tahkik + Arz, kart dengesi + `tools/denge.py`, Kayırma Dengesi, Tam Sürüm = reklamsız,
  Reklamsız Market'te GİZLİ, ölçüm CANLI (TelemetryDeck, namespace com.sadrazam; test sinyali 200),
  privacy.html'e ölçüm bölümü, Pargalı yan görevi, **Asırlar** (5 tarih düğümü, Devletin Kaderi).
- ASC: `fullnoads` incelemeden çekildi (READY_TO_SUBMIT, adı "KULLANILMIYOR"); Apple silmeye izin
  vermiyor (409). 1.6.0 sürümü ASC'de DEVELOPER_REJECTED (kullanıcı geri çekmiş) — 1.7 ile gidilecek.
- KULLANICIDAN BEKLENEN: fiyat kararı (önerim Tam Sürüm ₺59,99, Hoşgeldin ₺69,99; ASC'den ben
  değiştirebilirim), 1.7.0 build + inceleme onayı, ASC gizlilik etiketine "Kullanım Verisi · Ürün
  Etkileşimi · bağlantısız · izleme yok", Tam Sürüm IAP açıklamasına "reklamsız". GitHub push onayı.
- Build öncesi: MARKETING_VERSION 1.7.0, intro-footer v1.7.0, `python3 tools/denge.py` 0 hata.

## SIRADAKİ — v1.6.0 / build 40 YÜKLENDİ (4 Ekim 2026) (önceki)

**Durum:** 1.6.0 (build 40) App Store Connect'e yüklendi — Delivery UUID
`aca17f91-6674-4633-8afe-35fa0b4b020d`. ASC ayarlarını (görseller, metinler, IAP) kullanıcı
kendisi yaptı; incelemeye gönderimi kullanıcı yapacak. Kullanıcıdan beklenen: `fullnoads`
IAP'ı ayrı gönderimde incelemede (sorun değil; ret gelirse 1.6.0 yayındayken yeniden gönder) +
RevenueCat'e import önerilir. 1.6.0 sürümü build 40 ile "Waiting for Review". GitHub'a push YAPILDI (5 Ekim).
Yenilikler + promotional text: `~/Desktop/yenilikler-1.6.txt`; TR/EN ekran görüntüleri:
`~/Desktop/appstore-1.6/TR|EN`.

**İlk yükleme reddi ve çözümü:** altool 90328 "dosya adında geçersiz karakter". `www/` ve
`ios/App/App/public/` içinde, eski bir oturumda zsh'a dosya listesini tek yol olarak veren
`mkdir -p`'den kalma, adı `game.js assets/divan-bg.jpg …\nassets` olan BOŞ iç içe klasörler
vardı (git'te izlenmiyordu). Silindi. **Kural:** build öncesi `ios/App/App/public` içinde
`[A-Za-z0-9._-]` dışı ad var mı tara (CLAUDE.md §8b'de komut).

### 1.6.0'da neler var (hepsi main'de, commit'ler: dbacde1 → 99b6131)
- **Görseller:** 94 kart görseli kullanıcının yeni çizimleriyle (yanlardan eşit kırpma, 3:4);
  10 dönem karakteri + 8 yeni karakter + 5 diplomasi muadili portresi; ölüm/son sahneleri.
- **Dönemler:** IV. Murad (6 mühür) ve III. Ahmed (15 mühür); 35 dönem kartı; Harem Nüfuzu /
  Sultan'ın Gözü / Halkın Öfkesi sayaçları; Kanunî'ye Matrakçı Nasuh.
- **Yıl Sonu ekranı:** yıl dönümü tek ekranda, hiçbir pencere kendiliğinden kapanmaz
  (kullanıcı kuralı); vergi reformu çift gelme hatası düzeltildi; özel kartlar dağıtıldı.
- **Müzik:** menu5/menu6 yalnız menüde, oyun5/oyun6 yalnız oyunda (fade aynen).
- **Görünüş:** Hakkında 2B (Divan salonu + canlı rakamlar + kullanıcının metni + Puan Ver /
  Görüş Yaz), font Alegreya (3B), ana ekranda tuğralı amblem (4A, kompakt), v1.6.0 etiketi.
- **Hafıza kartları:** karakterler 15–40 kart önceki kararı sorar (sınav, yüzleşme, Rakip
  Vezir'in tuzağı, etkisiz kedi); oyun başına ≤3; Hafızası Kuvvetli başarımı.
- **Kart tekrarı:** 88 yeni kart (tek kartlı 10 karaktere 4'er + 8 yeni karakter 6'şar),
  en sık 35 karta ikişer sahne varyantı. Simülasyon: 4. oyunda yeni içerik %43 → %55.
- **Market:** Usturlap 3, Kum Saati 2, Mehter Kösü 3, Lale Soğanı 3, Mühürlü Zarf 2 akçe;
  kozmetikler Çini Kart Çerçevesi 8, Sadrazam Kaftanı 6, Hattat Kalemi 5 akçe.
- **Diplomasi:** 5 muadil (Venedik, Safevi, Habsburg, Fransa, Moskova), itibar, mektup/tehdit,
  nadir 3 turlu görüşme, antlaşmalar, Divan Halkası'nda Dış İlişkiler, 4 başarım.
- **Düzeltmeler:** Koleksiyoncu başarımı hiç açılmıyordu; "Fetvayı erteleyın" yazımı.
- **Test:** 26 grup (scratchpad) + para/akçe testi (88 kontrol: keseler, Tam Sürüm, Reklamsız,
  paket, Hoşgeldin, geri yükleme, tüm akçe harcamaları) Chromium+WebKit, TR+EN, ses açık/kapalı.

### Sonraki fikirler (kullanıcı onayı yok, istenirse)
- 52 "kör" kartın dengelenmesi (uyarı kalsın; 200'er oyun önce/sonra simülasyon).
- Antlaşmaların Miras olarak bir sonraki saltanata taşınması (demoda önerildi, yapılmadı).
- Kozmetik çerçeve seçimi şu an Market'te; istenirse Ayarlar'a da kısayol.

## (TAMAMLANDI) 4 Ekim 2026 sabah durumu — 1.5.0 yayında iken

1.5.0 YAYINDA. main'de BUILD ALINMAMIŞ çok şey var (1.5.1 adayı): başarım düzeltmeleri,
ücretsiz 2 yıl akışı + 3. yıl kilidi, Tam+Reklamsız paketi, yeni paywall + ortak mühür,
kriz nabzı, etki bölgesi, lanet uyarısı, idam sahnesi, zamanlı kriz kartı, sefer oku,
Market Eşyalar, Padişah Fermanı, Ana Kadro, Divan Oturumu, Vezirler Defteri (CLAUDE.md §3e).

Kullanıcıdan beklenen:
- Tasarım sayfası 2. tur seçimleri: https://claude.ai/artifact/WcWZgcg5QXLWLSWZ2vU9Ht
  (A mühür varyantı, C Yaşayan Divan 1/2/3, D Sonlar yapısı onayı, E kişisel mühür)
- Görseller: ~/Desktop/olumler (13 ölüm sahnesi), ~/Desktop/yeni (10 karakter). Gelince
  1080x1440 JPEG → assets/characters, ölüm sahnelerini _actuallyTriggerGameOver'daki
  sinematiğe bağla (yoksa mevcut portre davranışı sürer).
- RevenueCat'e `fullnoads` import + sürüme ekleme. ASC inceleme görüntüsü eski Market
  amblemiyle (yıldız) yüklendi; istenirse yenisiyle değiştir.

Sırada (onay gelince): Sonlar (3 duraklı yollar + Nişan + Emekliliğini İste), göreve başlama
sahnesi, yıl geçişi sahnesi, kişisel mühür + kozmetikler, 52 boş kararın dengelenmesi
(200'er oyun önce/sonra simülasyon), dönem kartları (Lale Devri ilk).

## SIRADAKİ — v1.5.0 / build 28 (29 Eylül 2026) ← BURADAN DEVAM

**Durum:** Build 28 ASC'ye yüklendi (Delivery UUID
`3ec279aa-a04e-4eea-8a74-03a1ed6e13ce`, commit `b9977ab`). Sürüm numarası
1.5.0 aynı; build 26 ve 27 de ASC'de ama **incelemeye build 28 gidecek**.
İncelemeye gönderimi kullanıcı yapacak. Build 28 = build 26 + aşağıdaki
"29 Eylül değişiklikleri".

### 29 Eylül değişiklikleri (build 27 + 28, hepsi test edildi)
- **KRİTİK HATA DÜZELTİLDİ — ses efektleri kapalıyken oyun donuyordu**
  (build 27). Ayarlar'da Ses Efekti KAPALI iken ilk kart kaydırılınca kart yarı
  yolda asılı kalıyor, oyun kilitleniyordu (iPhone + Mac, App Store sürümü).
  Kök neden: `sounds.js`'te `ctx()` ses kapalıyken `null` dönüyor, `play*`
  fonksiyonları kontrol etmeden `c.createOscillator()` çağırıyordu →
  `flyOff`'ta `isAnimating` sonsuza dek `true` kalıyordu. Aynı hata ilk kartın
  çekilişinde ve şans kartı parasında da vardı. **1.2.0'dan (1 Eylül) beri
  vardı**, testler hep ses AÇIK yapıldığı için yakalanmadı. Fix: tüm `play*`
  fonksiyonları tek noktadan korunuyor + `flyOff`'ta ses/haptik try/catch.
  Ayrıntı CLAUDE.md §9 (29 Eylül). **Yeni kural (CLAUDE.md §7a):** her
  build öncesi testler ses/müzik kapalı, TR/EN, Chrome + WebKit ile de koşulur.
- **İkinci Şans artık 2 akçe** (eskiden 1). Sadece `SECOND_CHANCE_AKCE_COST`
  değişti. Kural aynı: reklam hakkı varsa ya da bakiye ≥ 2 ise teklif çıkar;
  bakiye yetmezse akçe düğmesi Market'e götürür, akçe alınınca kurtarılır.
  Kâtibin Notu, Şifa Otu, eşyalar 1 akçe kaldı.
- **Hoşgeldin Kesesi (eski Başlangıç Kesesi): Tam Sürüm + 30 akçe, ₺39,99.**
  Yeni NON-CONSUMABLE ürün `com.rakuappdigital.sadrazam.welcome` (ASC id
  `6817474580`, taban ülke TUR ₺39,99, 175 ülke, TR/EN açıklama + inceleme
  görüntüsü yüklü, READY_TO_SUBMIT). Tek seferlik: alınınca pencere ve
  Market satırı kaybolur; geri yüklenebilir; Tam Sürüm sahibine gösterilmez.
  5. oyundan sonra ana menüde bir kez pencere, "Daha sonra" denirse Market'te
  kalır. Karşılaştırma: ~~₺59,98~~ %33 indirimli. Önizleme:
  https://claude.ai/artifact/18om2hXfuTVQUPXTWfeF1p
  Eski consumable `akce30start` (Başlangıç Kesesi, ₺14,99, id `6816653153`)
  artık KULLANILMIYOR (hiç onaylanmadı; kalıcı Tam Sürüm tüketilebilir ürünle
  verilemez).
- **Tespit: yayındaki 1.4.1'de Reklamsız fiyatı boş, "ürün bulunamadı"
  diyor.** Sebep RevenueCat değil: `noads` ürünü hiç incelemeye
  gönderilmemiş (READY_TO_SUBMIT), Apple onaysız ürünü yayındaki uygulamaya
  vermiyor. 1.5.0 ile birlikte gönderilince düzelir.
- Testler: `shop_test.js` 44 senaryo (satın alma/iptal/hata/Market/geri
  yükleme/paywall/İkinci Şans 1-2-3 akçe) WebKit + Chrome, TR/EN; ses
  kapalı/açık ilk kart + 100 kartlık oyun 4 kombinasyon; 320×568'e kadar
  pencere yerleşimi. Hepsi geçti, JS hatası sıfır.

### Göndermeden önce (kullanıcı)
- [ ] 1.5.0 sürüm sayfasında **build 28**'i seç (26/27 değil).
- [ ] Uygulama İçi Satın Almalar bölümüne **`welcome` (Hoşgeldin Kesesi)** ve
      **`noads` (Reklamsız)** eklenecek. **`akce30start` EKLENMEYECEK.**
- [ ] Sürüm notları ve promosyon metni TR/EN — aşağıda "1.5.0 metinleri"
      (29 Eylül'de Hoşgeldin Kesesi ve ses düzeltmesine göre güncellendi).
- [x] RevenueCat'e ürünler import edildi (kullanıcı, 29 Eylül). Onaydan sonra
      RC'de de approved görünecekler. Kod, RC entitlement'ına bağlı olmasa da
      Hoşgeldin Kesesi'ni Tam Sürüm sayar (satın alınmış ürün listesinden).
- [ ] (İsteğe bağlı) ASC'den eski `akce30start` ürününü silmek — kullanıcı
      isterse (hiç onaylanmadığı için güvenli).

### İnceleme / yayın sonrası kontrol
- [ ] Review sonucu (reddedilirse gerekçeyi oku, ASC API ile durum kontrolü).
- [ ] **TestFlight'ta (sandbox) Hoşgeldin Kesesi:** fiyat ₺39,99 geliyor mu,
      satın alınca Tam Sürüm açılıyor + 30 akçe geliyor mu, pencere/Market
      satırı kayboluyor mu, uygulamayı silip "Satın Almaları Geri Yükle" ile
      Tam Sürüm geri geliyor mu. (Bilgisayarda sahte mağazayla test edildi,
      gerçek ödeme akışı sadece cihazda denenebilir.)
- [ ] **Ses efektleri KAPALI iken** ilk kartı kaydır → donmamalı (build 27+).
- [ ] İkinci Şans: 2 akçeyle kurtarma, 1 akçede Market'e yönlendirme.
- [ ] Reklamsız (`noads`): fiyat ₺59,99, satın alınca geçiş reklamı kesiliyor
      mu, "Geri Yükle" çalışıyor mu.
- [ ] Gerçek cihazda reklamlar: İkinci Şans reklamı sonuna kadar izle → ödül +
      sayaç 5/5 → 4/5; geçiş reklamı **her 3.** "OYUNA BAŞLA"da. Günlük Divan
      Hediyesi, Kâtibin Notu / Müneccimbaşı, Kritik An — reklam sonrası ödül.
- [ ] Yayından 1 gün sonra AdMob panelinde gösterim ve gelir.
- [ ] Performans: mevsim parçacıkları eski cihazda akıcı mı (gerekirse
      Ayarlar → Mevsim Efekti kapatılabiliyor).

### Açık fikir (karar bekliyor, yapılmadı)
- [ ] Reklam hakkı bitmiş + bakiyesi 2'den az oyuncuya İkinci Şans teklifi
      hiç çıkmıyor (kural değişmedi, eskiden 0 akçede de böyleydi). İstenirse:
      teklif yine gösterilir, akçe düğmesi Market'e götürür → satış fırsatı.
      Kullanıcı onayı olmadan yapılmayacak; yapılırsa yeni build gerekir.

### 1.5.0'da ne var (1.4.1'den bu yana, hepsi test edildi)
**Mekanik / içerik**
- Gecikmeli sonuç sistemi + birleşik sonuç ("iki kararınız aynı gün geri
  döndü") — oyunda "iplik/düğüm" kelimesi geçmez (CLAUDE.md §3b).
- Tek butonlu özel kartlar iki seçenekli oldu (kedi, kehanet, Evliya, tarihî
  karakterler, felaket/mucize, Pargalı, gölge, miras, gizli nitelik…).
- 5 yeni karakter (Müneccimbaşı, Celali Reisi, Sürgünden Dönen Genç, Ceneviz
  Podestası, Hint Tabibi) + Büyük İstanbul Yangını olayı (CLAUDE.md §3c).
- Pargalı'nın Sırrı (7 sayfalık oyunlar arası gizem), Meydan Okuma Modu,
  Deneyimli Mod (etki önizlemesi), mod tanıtım pencereleri.
- Gizli hain soruşturması ipucu sistemiyle geri geldi.
**Monetizasyon**
- Günlük Divan Hediyesi (reklam → akçe, 7 gün serisi), Kritik An teklifi,
  Kâtibin Notu (reklam/1 akçe), Hoşgeldin Kesesi (Tam Sürüm + 30 akçe ₺39,99,
  5. oyundan sonra bir kez; 29 Eylül), İkinci Şans 2 akçe (29 Eylül), Tam Sürüm ekranında kişisel bağlam, ölüm/İkinci Şans
  ekranında "yarım kalan sonuçlar", geçiş reklamı 2 → 3 oyunda bir.
**Görsel**
- Mevsim atmosferi (kartın arkasında kar/lale/toz zerresi/yaprak, Ayarlar'dan
  kapatılabilir), sonuç kartında mühür damgası, ölüm ekranında Vakayiname,
  yaşlanan portreler (10. yılda yaşlı portre; 8 karakter), boş eşya kutularında
  silüet + bilgi, kartın yanlarında seçenek metinli kenar sekmeleri (sadece
  görüntü), Venedik Balyosu'nun yeni portresi, 5 yeni karakter portresi.
**Performans**
- Görseller sıkıştırıldı, kullanılmayanlar paket dışına alındı: assets
  113 MB → 56 MB (görsel ortalaması 796 KB → 300 KB), IPA 94 MB (CLAUDE.md §3d).
**Hata düzeltmeleri**
- Ses efektleri kapalıyken ilk kaydırmada oyun donuyordu (1.2.0'dan beri) —
  düzeltildi (29 Eylül, build 27).
- İngilizce oyunda eşya süresi dolunca oyun takılıyordu (29 Haziran'dan beri,
  tanımsız `expiredId`) — düzeltildi.
- EN'de eşya adı ve "Sıhhat" etiketi Türkçe kalıyordu; TR menüde Meydan Okuma
  "CHALLENGE" yazıyordu; oyunda kalan son "iplik" ifadeleri (başarım adı →
  "Kararın Yankısı"); ölümde açık kalan not penceresi; 20 kartın EN karakter
  adı; Kâtip metninde Türkçe ek hatası.
**Reklam altyapısı:** `rewardedads.js` ve native AdMob HİÇ değişmedi; İkinci
Şans reklam/ödül/sayaç kodu 1.4.1 ile birebir aynı (28 Eylül'de fonksiyon
fonksiyon karşılaştırıldı, 17 senaryoluk reklam testi geçti).

### Sonraki geliştirme için açık kalanlar / fikirler
- [ ] (İsteğe bağlı) Müzik 23 MB — zaten 64 kbps MP3; yeniden sıkıştırma
      kaliteyi bozar, ancak kullanıcı isterse daha düşük bitrate denenebilir.
- [ ] (Üslup) EN metinlerde "vakıfs" → "endowments" yapılabilir.
- [ ] Yeni yaşlı portre eklenecekse: `<anahtar>_v2.jpg` 1080 px JPEG q80 +
      `CHARACTER_EVOLUTIONS` satırı (dosyasız satır ekleme).

### 1.5.0 metinleri (kullanıcıya verildi, ASC'ye kullanıcı girecek)
**What's New — TR**
Divan'da büyük güncelleme!
• Kararlarınızın yankısı: Verdiğiniz kararların sonuçları aylar sonra kapınızı çalar; bazen iki kararınız aynı gün birlikte geri döner. Bir sonuç geldiğinde kartın üstüne mühür vurulur, hangi kararınızdan geldiği yazar.
• 5 yeni karakter: Müneccimbaşı, Celali Reisi, Sürgünden Dönen Genç, Ceneviz Podestası ve Hint Tabibi. Hepsi sizin kararlarınızla sahneye çıkar.
• Büyük İstanbul Yangını: Yanlış kararlar şehri alevlere teslim edebilir.
• Pargalı'nın Sırrı: Oyunlar boyunca yedi sayfalık gizemli bir mektubun izini sürün.
• Meydan Okuma Modu ve Deneyimli Mod: Hedeflerle oynayın, kararların etkisini önceden görün.
• Kâtibin Notu: Bekleyen bir sonucun ne getireceğini önceden öğrenin.
• Günlük Divan Hediyesi, Kritik An yardımı ve Hoşgeldin Kesesi (Tam Sürüm + 30 akçe).
• Özel kartlarda artık iki seçenek var.
• Yeni görünüm: Mevsimlere göre kar, lale ve yaprak yağan atmosfer; ölüm ekranında saltanatınızın vakayinamesi; yıllar geçtikçe yaşlanan portreler; kartın iki yanında seçenekleri gösteren işaretler.
• Uygulama boyutu yarıya indi, performans iyileştirildi, çeşitli hatalar düzeltildi. Ses efektleri kapalıyken oyunun donması giderildi.

**What's New — EN**
A major update to the Divan!
• Echoes of your decisions: The consequences of your choices return months later, and sometimes two decisions come back on the same day. When a result arrives, a seal is stamped on the card showing which decision it came from.
• 5 new characters: the Chief Astrologer, the Celali Chieftain, the Returned Exile, the Genoese Podestà and the Indian Physician. Each appears because of your own decisions.
• The Great Fire of Istanbul: The wrong choices can leave the city in flames.
• Pargalı's Secret: Follow a mysterious seven-page letter across your reigns.
• Challenge Mode and Experienced Mode: Play with goals and see the effects of your choices in advance.
• The Scribe's Note: Learn what a pending consequence will bring before it arrives.
• Daily Divan Gift, Critical Moment help and the Welcome Pouch (Full Version + 30 akce).
• Special cards now offer two choices.
• A new look: seasonal snow, tulip petals and falling leaves; a chronicle of your reign on the game over screen; portraits that age over the years; side markers that show each card's choices.
• The app is now half the size, with better performance and various bug fixes. Fixed a freeze when sound effects were turned off.

**Promosyon — TR:** Kararlarınız geri dönüyor! 5 yeni karakter, Büyük İstanbul Yangını, Pargalı'nın Sırrı ve yaşlanan portreler. Divan'da ne kadar ayakta kalabilirsiniz?
**Promosyon — EN:** Your decisions come back to haunt you! 5 new characters, the Great Fire of Istanbul, Pargalı's Secret and aging portraits. How long can you survive the Divan?

## Önceki sürümler (arşiv)

- **v1.4.1 / build 25** — 26 Eylül 2026 yüklendi, onaylandı, YAYINDA
  (READY_FOR_SALE). Ödüllü reklam 45 sn hangGuard kök neden fix'i + canlıda
  sahte reklam kaldırıldı. Ayrıntı: aşağıdaki 26 Eylül bölümü ve CLAUDE.md §9.
- 27 Eylül "5 geliştirme" isteği (iki seçenekli kartlar, görsel öneriler,
  reklam/akçe önerileri, yeni karakterler, rakip analizi) ve "büyük paket" +
  "düğüm sistemi" — hepsi tamamlandı, 1.5.0'a girdi.

## Bu session'da yapılanlar (26 Eylül 2026)

Commit'ler: `1cbce90`, `cb22f65`, `7b310a3`, `8ffee08` (hepsi push edildi).

1. **Ödüllü reklamda ödül verilmemesinin gerçek kök nedeni bulundu ve düzeltildi.**
   `game.js`'teki `hangGuard`, reklam açıldıktan 45 sn sonra reklam hâlâ
   ekrandayken teklif ekranını yeniden açıyordu; sonra gelen Dismissed event'i
   yok sayılıyordu → ödül yok, sayaç 5/5. Gerçek reklamlar 45 sn'yi aştığı için
   sadece yayında görülüyordu. Tüm zaman aşımları kaldırıldı; akış sadece native
   event'lerle (Dismissed / FailedToShow) ya da "uygulama tekrar görünür oldu"
   yedeğiyle biter.
2. **Canlıda sahte "SİMÜLE REKLAM (test modu)" kaldırıldı** (ödüllü + geçiş).
   Ödüllü: reklam yüklenmemişse 10 sn gerçek reklam beklenir, gelmezse "Şu an
   reklam bulunamadı" mesajı, ödül yok, hak düşmez. Geçiş: yüklenmemişse oyun
   hemen başlar. Simülasyon sadece web/tarayıcıda kaldı.
3. **Geçiş reklamı ilk isteği ATT cevabından sonra yapıyor** (`window.__admobReady`)
   → IDFA'lı istek, daha yüksek gelir.
4. Ana menü sürüm etiketi `v1.3.7` → `v1.4.1`.
5. Sürüm 1.4.1 (25), archive → export → validate → upload (CLI).

## Doğrulama (nasıl test edildi)

- Simülatörde Debug build + Google test reklam ID'leri + geçici `dbg.js` +
  geçici AppDelegate "kapat" tetikleyicisi (`notifyutil -p com.dbg.closead`,
  `GADCloseButton`'a `touchUpInside` gönderir). Hiçbiri commit edilmedi.
  Sonuç: ödüllü reklam 64 sn açık → kapat → ödül, `used=1`, buton 4/5;
  geçiş reklamı kapat → oyun başladı.
- Node `vm` senaryo testi (17 senaryo, hepsi geçti) — scratchpad'teki
  `adtest.js`, geçici; gerekirse CLAUDE.md'deki tarife göre yeniden yazılır.
- Web Puppeteer (puppeteer-core + sistem Chrome): sayaç 5/5 → 4/5, ödül verildi.
- Yüklenen archive içi kontrol edildi: gerçek ID'ler, test ID yok, dbg yok.

## Notlar

- Yayındaki eski "1.3.9" sürüm kaydının içindeki binary aslında 1.4.0/build 23.
- ASC API anahtarı `~/.appstoreconnect/private_keys/AuthKey_CPP9BC37NY.p8`
  (Masaüstünde değil — CLAUDE.md §2'deki `~/Desktop` yolu eski).
- Simülatörde tıklama (cliclick/System Events) erişilebilirlik izni olmadığı
  için çalışmıyor; reklam kapatma testi için yukarıdaki AppDelegate yöntemi.
- Taze kurulumda ATT penceresi cevaplanmadan ödüllü reklam yüklenmez (normal;
  pencere modal). Simülatör testinde ATT'yi sadece test kopyasında atla.
- AB (GDPR) kullanıcıları için UMP/CMP onay formu yok — AB'de reklam doldurma
  oranı düşük olabilir. İstenirse ayrı iş olarak eklenebilir.
