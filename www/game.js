// ═══════════════════════════════════════════════════════════════════
//  SADRAZAM — game.js  (v3.1)
// ═══════════════════════════════════════════════════════════════════


const CARDS_PER_YEAR = 24;       // 24 kart = 1 oyun yılı
const SEASON_CARDS   = 8;        // 8 kartta 1 mevsim değişimi
const PASSIVE_HAZINE_DRAIN = 2;  // yıl başına hazine drain (değişmedi)

// ── Freemium: Ücretsiz Deneme Sınırı ──────────────────────────────
// (3 Ekim 2026) Ücretsiz sürümde her saltanat en fazla 2 yıl sürer. Tam Sürüm ekranı
// İLK KEZ ya 2. yılın sonunda ya da 2 oyun bittikten sonraki oyun başında çıkar
// (hangisi önce olursa). Reddedilirse (kalıcı sadrazam_paywall_declined) oyuncu
// oynamaya devam eder; her saltanat 2. yılın sonunda bir uyarı penceresiyle biter
// (showFreeLimitPopup). Eskiden reddeden oyuncu HİÇ oynayamıyordu (her başlangıçta
// kapatılamaz paywall) — metin "2 yıl oynayabilirsin" dese de.
const FREE_YEAR_LIMIT = 2;
const DECLINED_YEAR_LIMIT = FREE_YEAR_LIMIT;
const FREE_GAMES_BEFORE_PAYWALL = 2;
// P3-C "Mühürle, yarın devam et" (2 Aralık 2026): 2. yıl sınırında saltanat ayrı bir yuvaya (SEAL_KEY)
// mühürlenir; ertesi gün o saltanat 1 yıl daha ücretsiz oynanır (saltanat başına bir kez, kayıtta sealB).
const SEAL_KEY = "sadrazam_sealed";
let _sealBonus = 0;        // bu saltanata mühürle eklenen ücretsiz yıl (0/1)
let _yearClosedFor = -1;   // yıl kapanışı (ferman/son/dönem/asır) yapılmış son yıl — ikinci advanceYear çağrısı kapatmasın
let _loadAdvance = false;  // loadGameState sonunda dealNext yerine yılı ilerlet (mühür açılınca)
function _freeLimitY() { return FREE_YEAR_LIMIT + (_sealBonus ? 1 : 0); }

// ── Akçe & İkinci Şans ─────────────────────────────────────────────
const SECOND_CHANCE_DAILY_AD_LIMIT = 5;
const SECOND_CHANCE_AKCE_COST = 3;
// Hoşgeldin Kesesi (29 Eylül 2026): Tam Sürüm + 30 akçe, tek seferlik, ₺44,99 (7 Aralık 2026; önce ₺39,99).
// NON-CONSUMABLE (geri yüklenebilir): Tam Sürüm'ü kalıcı açtığı için tüketilebilir
// olamaz. Eski tüketilebilir akce30start (hiç yayına çıkmadı) artık kullanılmıyor.
const STARTER_PRODUCT_ID = "com.rakuappdigital.sadrazam.welcome";
const AKCE_PACKS = [
  { amount: 10,  productId: "com.rakuappdigital.sadrazam.akce10" },
  { amount: 20,  productId: "com.rakuappdigital.sadrazam.akce20" },
  { amount: 50,  productId: "com.rakuappdigital.sadrazam.akce50" },
  { amount: 100, productId: "com.rakuappdigital.sadrazam.akce100" },
  // 200'lük kese (13 Kasım 2026): ASC'de ürün HENÜZ oluşturulmadı — gerçek IAP satışa
  // çıkmadan önce bu productId ile App Store Connect'te oluşturulup RevenueCat'e eklenmeli.
  { amount: 200, productId: "com.rakuappdigital.sadrazam.akce200" },
  { amount: 30,  productId: STARTER_PRODUCT_ID, starter: true },
];
const AKCE_FALLBACK_PRICES = { 10: "₺9,99", 20: "₺17,99", 50: "₺39,99", 100: "₺59,99", 200: "₺99,99", 30: "₺44,99" }; // FREEMIUM_ENABLED=false test modunda
// Reklamsız: tek seferlik (non-consumable) satın alma, geçiş reklamlarını kalıcı kapatır.
// İkinci Şans'taki ödüllü reklam isteğe bağlı olduğu için etkilenmez.
const NOADS_PRODUCT_ID = "com.rakuappdigital.sadrazam.noads";
// ── Af Fermanı (9 Aralık 2026 · İ-A Ö-B AM-B MK-A F-B): ölünce akçe/reklam olmadan devam hakkı.
// Tüketilebilir; bakiye sadrazam_af, satın alma defteri sadrazam_af_ledger (vault.js yedekler + birleştirir).
// İkinci Şans kuralları aynen: oyun başına bir kez sunulur, bir Af bir kurtuluş.
const AF_PACKS = [
  { amount: 10, productId: "com.rakuappdigital.sadrazam.af10" },
  { amount: 25, productId: "com.rakuappdigital.sadrazam.af25", best: true },
  { amount: 60, productId: "com.rakuappdigital.sadrazam.af60" },
];
const AF_FALLBACK_PRICES = { 10: "₺19,99", 25: "₺39,99", 60: "₺69,99" }; // FREEMIUM_ENABLED=false test modunda
const AF_KEY = "sadrazam_af", AF_LEDGER_KEY = "sadrazam_af_ledger";
const AF_ICON_SVG = (s) => `<svg class="af-ico" width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true"><rect x="11" y="15" width="42" height="32" rx="2" fill="#EAD7A6" stroke="#8a6a2a" stroke-width="1.4"/><rect x="7" y="10" width="50" height="8" rx="4" fill="#D6BB7E" stroke="#8a6a2a" stroke-width="1.4"/><rect x="7" y="44" width="50" height="8" rx="4" fill="#D6BB7E" stroke="#8a6a2a" stroke-width="1.4"/><path d="M18 25h26M18 30h20M18 35h16" stroke="#9b7b3e" stroke-width="1.6" stroke-linecap="round"/><circle cx="45" cy="41" r="10" fill="#8E1B14" stroke="#5a0f08" stroke-width="1.2"/><circle cx="45" cy="41" r="6.6" fill="none" stroke="#E8C84A" stroke-width="1" opacity=".75"/><path d="M41.5 42.5c1.5-3.5 3-5 4.6-5.6-.6 1.6-.4 3 .9 4.4M43 44.5h5.5" stroke="#E8C84A" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>`;
// Tam Sürüm + Reklamsız paketi (3 Ekim 2026): NON-CONSUMABLE, ₺69,99. Sahiplik
// Hoşgeldin Kesesi gibi satın alınmış ürün listesinden okunur, iki kilidi birden açar.
const BUNDLE_PRODUCT_ID = "com.rakuappdigital.sadrazam.fullnoads";
const BUNDLE_FALLBACK_PRICE = "₺69,99";
const NOADS_FALLBACK_PRICE = "₺59,99";
// Akçe simgesi — emoji yerine tema rengini (currentColor) alan tek SVG, her yerde tutarlı görünsün
const AKCE_COIN_SVG = '<svg class="akce-coin-svg" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="5.5" stroke="currentColor" stroke-width="1"/><path d="M12 8.3v7.4M9.8 10l2.2-1.7 2.2 1.7M9.8 14l2.2 1.7 2.2-1.7" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/></svg>';
// Stok emoji yerine geçen ince altın çizgi ikonlar — AKCE_COIN_SVG ile aynı dil
// (currentColor stroke, viewBox 24x24). ICON_PROMPTS.md'deki konu listesine göre.
const _gi = (inner) => `<svg class="gi" viewBox="0 0 24 24" fill="none">${inner}</svg>`;
const GAME_ICONS = {
  // ── Başarımlar ──
  first_step:      _gi('<path d="M4 8.5a2 2 0 1 0 0 4M20 9.5a2 2 0 1 1 0 4" stroke="currentColor" stroke-width="1.05"/><path d="M4 8.5c4-1 12-1 16 1M4 12.5c4 1 12 1 16-1" stroke="currentColor" stroke-width="1.05" stroke-linecap="round"/><path d="M10 9.6v4.3l2-1.3 2 1.3V9.6" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round"/>'),
  three_years:     _gi('<g stroke="currentColor" stroke-width="1" stroke-linecap="round"><path d="M12 20L12 4"/><path d="M9.6 6.2h4.8"/><path d="M12 20L6 6"/><path d="M4.3 8.6l3.4-1"/><path d="M12 20L18 6"/><path d="M16.3 7.6l3.4 1"/></g>'),
  five_chars:      _gi('<g stroke="currentColor" stroke-width="1" stroke-linejoin="round"><path d="M6 17c0-2.2 1.3-3.6 3-3.6s3 1.4 3 3.6v1H6v-1Z"/><circle cx="9" cy="10.5" r="2.4"/><path d="M13 17c0-2.2 1.3-3.6 3-3.6s3 1.4 3 3.6v1h-6v-1Z"/><circle cx="16" cy="10.5" r="2.4"/></g>'),
  first_letter:    _gi('<path d="M4 7h16v11H4z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><path d="M4 7l8 6 8-6" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><circle cx="12" cy="14.2" r="2.1" stroke="currentColor" stroke-width="0.9"/><path d="M12 12.7v3M10.8 14.2h2.4" stroke="currentColor" stroke-width="0.7"/>'),
  first_chance:    _gi('<ellipse cx="12" cy="11" rx="4.2" ry="8" stroke="currentColor" stroke-width="1.1"/><path d="M12 5.2v11.6M9.3 8l2.7-2 2.7 2M9.3 14l2.7 2 2.7-2" stroke="currentColor" stroke-width="0.85" stroke-linecap="round"/><ellipse cx="12" cy="20.2" rx="5.5" ry="1.1" stroke="currentColor" stroke-width="0.8" opacity="0.55"/>'),
  first_death:     _gi('<path d="M12 3v11" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><path d="M9.5 4.5h5L12 3l-2.5 1.5Z" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/><path d="M9.8 14h4.4l-1.1 4-1.1 1-1.1-1-1.1-4Z" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/><path d="M17 8c-1.8 0-3 1.6-3 3.4 0-1.8-1.2-3.4-3-3.4 1 2.4 2.6 3.6 3 5.6.4-2 2-3.2 3-5.6Z" stroke="currentColor" stroke-width="0.85" stroke-linejoin="round"/>'),
  item_user:       _gi('<path d="M4 11h16v7H4z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><path d="M4 11c0-3 2-5 4-5M20 11c0-3-2-5-4-5M8 6h8" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><path d="M12 10l0.8 1.8 1.8.2-1.4 1.3.4 1.9-1.6-1-1.6 1 .4-1.9L9.4 12l1.8-.2z" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round"/>'),
  five_years:      _gi('<path d="M14.5 4.2a8 8 0 1 0 0 15.6 9.4 9.4 0 0 1 0-15.6Z" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><path d="M17.3 10.2l0.7 1.6 1.7 0.5-1.4 1.1 0.3 1.8-1.3-1-1.4 1 0.4-1.8-1.4-1.1 1.7-0.4z" stroke="currentColor" stroke-width="0.85" stroke-linejoin="round"/>'),
  balanced:        _gi('<path d="M12 3v16M8 19h8" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><path d="M4 6h16" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><path d="M4 6l-2.3 5.2a2.6 2.6 0 0 0 5.1 0L4 6ZM20 6l-2.3 5.2a2.6 2.6 0 0 0 5.1 0L20 6Z" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/><circle cx="12" cy="4.4" r="1.2" stroke="currentColor" stroke-width="0.9"/>'),
  hazine_guard:    _gi('<path d="M4 10h16v8H4z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><path d="M4 10c0-2.8 2-4.4 4-4.4M20 10c0-2.8-2-4.4-4-4.4M8 5.6h8" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><rect x="10.6" y="10" width="2.8" height="2.4" stroke="currentColor" stroke-width="0.85"/><circle cx="3" cy="19.5" r="1" stroke="currentColor" stroke-width="0.7"/><circle cx="6" cy="20.3" r="1" stroke="currentColor" stroke-width="0.7"/><circle cx="20.5" cy="19.7" r="1" stroke="currentColor" stroke-width="0.7"/>'),
  saray_high:      _gi('<path d="M4 17l1.6-8 3 4 3.4-6 3.4 6 3-4L20 17H4Z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><path d="M4 17h16v2H4z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M12 3v3" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/>'),
  chain_complete:  _gi('<circle cx="5.5" cy="12" r="3.6" stroke="currentColor" stroke-width="1.05"/><circle cx="12" cy="12" r="3.6" stroke="currentColor" stroke-width="1.05"/><circle cx="18.5" cy="12" r="3.6" stroke="currentColor" stroke-width="1.05"/>'),
  traitor_found:   _gi('<circle cx="10" cy="10" r="5" stroke="currentColor" stroke-width="1.05"/><path d="M13.8 13.8L19 19" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><path d="M7.5 10c0-1.8 1.1-3 2.5-3s2.5 1.2 2.5 3-1 3.4-2.5 4.6C8.5 13.4 7.5 11.8 7.5 10Z" stroke="currentColor" stroke-width="0.75" stroke-linejoin="round"/>'),
  war_victory:     _gi('<path d="M6 3c4 3 4 15 0 18" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><path d="M6 3v18" stroke="currentColor" stroke-width="0.6" stroke-dasharray="1.5 1.5"/><path d="M4 12h15M17 12l-2.5-2M17 12l-2.5 2" stroke="currentColor" stroke-width="0.95" stroke-linecap="round"/>'),
  all_letters:     _gi('<g stroke="currentColor" stroke-width="0.95" stroke-linejoin="round"><rect x="3.5" y="9" width="6" height="8" transform="rotate(-18 6.5 13)"/><rect x="9" y="8" width="6" height="9" transform="rotate(-6 12 12.5)"/><rect x="14" y="8" width="6" height="9" transform="rotate(6 17 12.5)"/></g>'),
  ten_years:       _gi('<path d="M12 3l3 3H9l3-3Z" stroke="currentColor" stroke-width="0.95" stroke-linejoin="round"/><path d="M7 6h10v2H7z" stroke="currentColor" stroke-width="0.95"/><path d="M6 19V9M18 19V9M9 19v-6M15 19v-6M6 19h12" stroke="currentColor" stroke-width="0.95" stroke-linecap="round"/>'),
  kanuni_ten:      _gi('<path d="M12 2l1.6 6.2L20 10l-6.4 1.8L12 18l-1.6-6.2L4 10l6.4-1.8L12 2Z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M12 2l1.6 6.2L20 10l-6.4 1.8L12 18l-1.6-6.2L4 10l6.4-1.8L12 2Z" stroke="currentColor" stroke-width="1" stroke-linejoin="round" transform="rotate(45 12 10)"/><circle cx="12" cy="10" r="0.9" fill="currentColor" stroke="none"/>'),
  yavuz_eight:     _gi('<path d="M13 2L6 13h5l-2 9 9-13h-5l2-7Z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>'),
  murad_treasure:  _gi('<path d="M8 8h8l3 4-7 8-7-8 3-4Z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><path d="M5 12h14M9 12l3 8 3-8" stroke="currentColor" stroke-width="0.75" stroke-linejoin="round"/>'),
  all_deaths:      _gi('<circle cx="12" cy="10" r="5.2" stroke="currentColor" stroke-width="1.05"/><path d="M9 15v2.2M15 15v2.2M9.5 20h5" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><circle cx="9.8" cy="9.5" r="1.1" stroke="currentColor" stroke-width="0.8"/><circle cx="14.2" cy="9.5" r="1.1" stroke="currentColor" stroke-width="0.8"/><path d="M11 12.2l1-1.6 1 1.6" stroke="currentColor" stroke-width="0.7"/>'),
  curse_master:    _gi('<path d="M12 3c2 3-1 4-1 7a3 3 0 1 0 6 0c0-1.5-1-2.4-1.8-3.2 1 2 .2 3.4-1 3.4-1.6 0-1-2-.4-3.4C14.6 5 13 4 12 3Z" stroke="currentColor" stroke-width="0.95" stroke-linejoin="round"/><path d="M8 12a4 4 0 1 0 8 0c0 2.2-1.8 4-4 4s-4-1.8-4-4Z" stroke="currentColor" stroke-width="0.95" stroke-linejoin="round"/>'),
  chance_streak:   _gi('<g stroke="currentColor" stroke-width="0.95"><circle cx="6" cy="6" r="2.6"/><circle cx="12" cy="12" r="2.6"/><circle cx="18" cy="18" r="2.6"/></g>'),
  no_curse:        _gi('<path d="M3 13c3-3 6-2 8 0 1-3 4-5 8-4-3 1-4 3-4 5 2 0 4 1 6 3-3 0-6 0-8-1-2 3-6 4-10 3 2-1 3-2 3-3-1-1-2-2-3-3Z" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/>'),
  sabir_imtihani:  _gi('<path d="M7 3h10M7 21h10M7 3c0 5 4 6 5 8-1 2-5 3-5 8M17 3c0 5-4 6-5 8 1 2 5 3 5 8" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><path d="M12 11v2" stroke="currentColor" stroke-width="0.7" stroke-linecap="round"/>'),
  legend:          _gi('<path d="M12 3c0 3.8 1.2 6.4 3 8.2 1.8 1.8 4.4 3 8.2 3-3.8 0-6.4 1.2-8.2 3-1.8 1.8-3 4.4-3 8.2 0-3.8-1.2-6.4-3-8.2-1.8-1.8-4.4-3-8.2-3 3.8 0 6.4-1.2 8.2-3 1.8-1.8 3-4.4 3-8.2Z" stroke="currentColor" stroke-width="1"/><path d="M5 5l0.8 0.8M19 5l-0.8 0.8M5 19l0.8-0.8" stroke="currentColor" stroke-width="0.8" stroke-linecap="round"/>'),
  all_chars:       _gi('<path d="M4 6l5-1.5 6 1.5 5-1.5v13l-5 1.5-6-1.5-5 1.5Z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M9 4.5v13M15 6v13" stroke="currentColor" stroke-width="0.75"/><path d="M12 9l1 2-1 2-1-2Z" stroke="currentColor" stroke-width="0.7" stroke-linejoin="round"/>'),
  no_low_stat:     _gi('<path d="M12 3v15" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><path d="M12 3c-1.6 0-2.6 1.6-2 3.4M12 3c1.6 0 2.6 1.6 2 3.4" stroke="currentColor" stroke-width="0.95" stroke-linecap="round"/><path d="M8 21h8M9.5 21v-3M14.5 21v-3" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/><path d="M9 8.5a3 3 0 1 0 6 0" stroke="currentColor" stroke-width="0.85"/>'),
  pasa_mode:       _gi('<path d="M4 15a1.8 1.8 0 1 0 0 3.6h6.5" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><path d="M4 15h9v3.6H10.5" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M13 15V9M13 9l-2 3-2-3M13 9l2 3 2-3" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/>'),
  item_collector:  _gi('<path d="M4 8c0-1.5 1.5-2.5 4-2.5S12 6.5 12 8v3c0 2.2-1.8 4-4 4S4 13.2 4 11V8Z" stroke="currentColor" stroke-width="0.95" stroke-linejoin="round"/><circle cx="6.3" cy="8.5" r="0.6" fill="currentColor" stroke="none"/><circle cx="9.3" cy="8.5" r="0.6" fill="currentColor" stroke="none"/><path d="M6 11.2Q8 13 10 11.2" stroke="currentColor" stroke-width="0.7" stroke-linecap="round"/><path d="M12 11c0-1.5 1.5-2.5 4-2.5s4 1 4 2.5v3c0 2.2-1.8 4-4 4s-4-1.8-4-4v-3Z" stroke="currentColor" stroke-width="0.95" stroke-linejoin="round"/><circle cx="14.3" cy="11.5" r="0.6" fill="currentColor" stroke="none"/><circle cx="17.3" cy="11.5" r="0.6" fill="currentColor" stroke="none"/><path d="M14 15.8Q16 14.3 18 15.8" stroke="currentColor" stroke-width="0.7" stroke-linecap="round"/>'),
  gizli_ustat:     _gi('<path d="M12 4l1.2 3.8H17l-3.1 2.3 1.2 3.8L12 11.6l-3.1 2.3 1.2-3.8L7 7.8h3.8L12 4Z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M5 12c1 3 2 5 3 6M19 12c-1 3-2 5-3 6" stroke="currentColor" stroke-width="0.85" stroke-linecap="round"/><path d="M6 15c1 0 1.5.5 1.5 1M17.5 16c-1 0-1.5.5-1.5 1" stroke="currentColor" stroke-width="0.7" stroke-linecap="round"/>'),
  rival_five:      _gi('<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><path d="M12 10.5l1.5 1.5-1.5 1.5-1.5-1.5z" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round"/><path d="M5 5l2.2.5M19 5l-2.2.5M5 19l2.2-.5M19 19l-2.2-.5" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/>'),
  zimmet:          _gi('<path d="M8.5 9c0-2.2 1.6-4 3.5-4s3.5 1.8 3.5 4" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/><path d="M6 9h12l1 3c.6 4-2.2 8-7 8s-7.6-4-7-8Z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><path d="M10 13l1.2 1.4M14.5 12.5l-1 1.8" stroke="currentColor" stroke-width="0.7" stroke-linecap="round"/><circle cx="6" cy="20" r="1" stroke="currentColor" stroke-width="0.7"/><circle cx="4" cy="21.3" r="1" stroke="currentColor" stroke-width="0.7"/>'),
  valide_loyal:    _gi('<path d="M12 21v-7" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><path d="M12 14c-3 0-4.5-2.4-4.5-5.4 2 .6 3 1.8 3.4 3C11.2 9.4 11 7 12 5c1 2 .8 4.4 1.1 6.6.4-1.2 1.4-2.4 3.4-3 0 3-1.5 5.4-4.5 5.4Z" stroke="currentColor" stroke-width="0.95" stroke-linejoin="round"/><path d="M17 5l.5 1.3L19 6.8l-1.3.5L17 8.5l-.5-1.2L15 6.8l1.5-.5z" stroke="currentColor" stroke-width="0.7" stroke-linejoin="round"/>'),
  diplomat:        _gi('<path d="M4 15c3-1 5-4 8-4s5 3 8 4" stroke="currentColor" stroke-width="1.05" stroke-linecap="round"/><path d="M9 13l2 3M15 13l-2 3" stroke="currentColor" stroke-width="0.85" stroke-linecap="round"/><rect x="9.5" y="7" width="5" height="3.4" rx="0.5" stroke="currentColor" stroke-width="0.75"/>'),
  deli_dervis_right: _gi('<circle cx="12" cy="10" r="5" stroke="currentColor" stroke-width="1.05"/><path d="M12 5.2c-1.2 1.4-1.2 8.2 0 9.6M8.4 7.6c1.6 2 5.6 2 7.2 0M8.4 12.4c1.6-2 5.6-2 7.2 0" stroke="currentColor" stroke-width="0.55"/><path d="M9 15l-3 6M15 15l3 6M12 15v6" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/>'),
  // ── Arayüz ikonları ──
  province_rumeli:   _gi('<path d="M12 21V5" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><path d="M9.5 6.5L12 3l2.5 3.5" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M12 8l5 2-5 1.4z" stroke="currentColor" stroke-width="0.85" stroke-linejoin="round"/>'),
  province_anadolu:  _gi('<path d="M12 3v13M9 6l3-1 3 1M8 9l4-1 4 1M7 12l5-1 5 1" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/><path d="M9.5 16h5l-1 5h-3z" stroke="currentColor" stroke-width="0.85" stroke-linejoin="round"/>'),
  province_misir:    _gi('<path d="M4 20l4-7 4 7Z" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/><ellipse cx="16" cy="13" rx="4" ry="1.4" stroke="currentColor" stroke-width="0.85"/><ellipse cx="16" cy="16" rx="4" ry="1.4" stroke="currentColor" stroke-width="0.85"/><ellipse cx="16" cy="19" rx="4" ry="1.4" stroke="currentColor" stroke-width="0.85"/>'),
  province_dogu:     _gi('<circle cx="12" cy="12" r="7.5" stroke="currentColor" stroke-width="1.05"/><path d="M14 7.5a5.4 5.4 0 1 0 0 9 6.4 6.4 0 0 1 0-9Z" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round"/>'),
  province_akdeniz:  _gi('<circle cx="12" cy="6" r="1.6" stroke="currentColor" stroke-width="0.95"/><path d="M12 7.6v11M8 12H6a6 6 0 0 0 6 7 6 6 0 0 0 6-7h-2" stroke="currentColor" stroke-width="1.05" stroke-linecap="round"/><path d="M9 9.5h6" stroke="currentColor" stroke-width="0.95" stroke-linecap="round"/>'),
  loyalty_low:       _gi('<path d="M12 3c1.8 2.6-1 3.6-1 6.2a2.6 2.6 0 1 0 5.2 0c0-1.3-.8-2-1.4-2.7.8 1.7.1 2.9-.9 2.9-1.3 0-.8-1.7-.3-2.9C14 5.3 12.8 4.1 12 3Z" stroke="currentColor" stroke-width="0.85" stroke-linejoin="round"/><path d="M9 12a3.4 3.4 0 1 0 6.8 0c0 1.9-1.5 3.4-3.4 3.4S9 13.9 9 12Z" stroke="currentColor" stroke-width="0.85" stroke-linejoin="round"/>'),
  loyalty_high:      _gi('<path d="M12 20c0-6 2-9 6-12" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><path d="M14 11c1-1 1-2.4 0-3.2-.4 1.2-1.2 1.6-2 1.6M16 8.4c1-.6 1.4-1.8 1-2.8-.8.6-1.6.6-2.2.2M11.5 14c1-.6 1.3-1.8.8-2.8-.7.6-1.5.6-2 .2" stroke="currentColor" stroke-width="0.75" stroke-linecap="round"/>'),
  action_negotiate:  _gi('<path d="M4 15c3-1 5-4 8-4s5 3 8 4" stroke="currentColor" stroke-width="1.05" stroke-linecap="round"/><path d="M9 13l2 3M15 13l-2 3" stroke="currentColor" stroke-width="0.85" stroke-linecap="round"/>'),
  action_force:      _gi('<path d="M12 20V9" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/><path d="M9.5 9.5h5" stroke="currentColor" stroke-width="1" stroke-linecap="round"/><path d="M12 9c1.5-2 1-4.5-1-6 2.5 0 4.5 2.2 4 5-1 .6-2 .8-3 1Z" stroke="currentColor" stroke-width="0.85" stroke-linejoin="round"/>'),
  action_gamble:     _gi('<rect x="5" y="10" width="6" height="6" rx="1.2" stroke="currentColor" stroke-width="0.95"/><circle cx="6.8" cy="11.8" r="0.5" fill="currentColor" stroke="none"/><circle cx="9.2" cy="14.2" r="0.5" fill="currentColor" stroke="none"/><rect x="12" y="8" width="6" height="6" rx="1.2" stroke="currentColor" stroke-width="0.95"/><circle cx="13.8" cy="9.8" r="0.5" fill="currentColor" stroke="none"/><circle cx="15" cy="11" r="0.5" fill="currentColor" stroke="none"/><circle cx="16.2" cy="12.2" r="0.5" fill="currentColor" stroke="none"/><path d="M3 18h18" stroke="currentColor" stroke-width="0.85" stroke-linecap="round"/>'),
  trophy:            _gi('<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round"/><path d="M8 5H5a3 3 0 0 0 3 4M16 5h3a3 3 0 0 1-3 4" stroke="currentColor" stroke-width="0.9" stroke-linecap="round"/><path d="M12 13v3M9 20h6M10 17h4l.5 3h-5z" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/>'),
  locked:            _gi('<rect x="5.5" y="11" width="13" height="9" rx="1.6" stroke="currentColor" stroke-width="1.05"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="1.05"/><circle cx="12" cy="15" r="1.3" stroke="currentColor" stroke-width="0.85"/><path d="M12 16.3v1.8" stroke="currentColor" stroke-width="0.85" stroke-linecap="round"/>'),
};
let _secondChanceUsedThisDeath = false; // her ölümde sadece 1 kez teklif edilir
let _secondChanceOfferedThisGame = false; // İkinci Şans bir oyun boyunca sadece 1 kez teklif edilir

// ── Tek merkezi "akçe yetersiz → satın alma ekranına yönlendir" mekanizması ──
// Oyunda akçe harcayan HER yer (İkinci Şans, Eşya Dükkanı, ileride eklenecek
// her ne olursa) bakiye yetersizse bunu çağırır. Akçe ekranı kapanınca (satın
// alınsın ya da alınmasın) callback tetiklenir — kullanıcı kaldığı yere döner.
let _akceReturnCallback = null;
function redirectToAkcePurchase(returnCallback) {
  _akceReturnCallback = returnCallback || null;
  showAkceScreen();
}
// Ö-B (9 Aralık 2026, kullanıcı notu): elinde Af yokken ölüm ekranındaki karta dokununca Market'in AF sekmesi açılır;
// kapanınca (alınsın ya da alınmasın) kaldığı yere döner — akçe yönlendirmesiyle aynı geri dönüş mekanizması.
function redirectToAfPurchase(returnCallback) {
  _akceReturnCallback = returnCallback || null;
  showAkceScreen("af");
}

function getAkceBalance() {
  return parseInt(localStorage.getItem("sadrazam_akce") || "0", 10);
}
function addAkce(n) {
  const bal = getAkceBalance() + n;
  localStorage.setItem("sadrazam_akce", String(bal));
  updateAkceUI();
  return bal;
}
function spendAkce(n) {
  const bal = getAkceBalance();
  if (bal < n) return false;
  localStorage.setItem("sadrazam_akce", String(bal - n));
  updateAkceUI();
  return true;
}
function updateAkceUI() {
  document.querySelectorAll(".akce-balance-display").forEach(el => {
    el.textContent = getAkceBalance();
  });
  try { updateAfUI(); } catch (e) {}
}
// ── Af Fermanı bakiyesi ──
function getAfBalance() {
  const n = parseInt(localStorage.getItem(AF_KEY) || "0", 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
function _afEver() { try { return localStorage.getItem(AF_KEY) !== null; } catch (e) { return false; } }
function addAf(n) {
  const bal = getAfBalance() + n;
  localStorage.setItem(AF_KEY, String(bal));
  updateAfUI();
  return bal;
}
function spendAf(n) {
  const bal = getAfBalance();
  if (bal < n) return false;
  localStorage.setItem(AF_KEY, String(bal - n));
  updateAfUI();
  return true;
}
function updateAfUI() {
  const n = getAfBalance(), en = window.LANG === 'en';
  document.querySelectorAll(".af-balance-display").forEach(el => { el.textContent = n; });
  // AM-B: menü cüzdanında Af bölümü yalnız bir kez Af sahibi olunduysa görünür
  const w = document.querySelector("#intro-wallet .iw-af");
  if (w) w.hidden = !(n > 0 || _afEver());
  const own = document.getElementById("af-own");
  if (own) own.textContent = en ? `You hold: ${n} ${n === 1 ? "pardon" : "pardons"}` : `Elindeki: ${n} Af`;
}
function _afLedgerAdd(txId, amount) {
  try {
    const l = JSON.parse(localStorage.getItem(AF_LEDGER_KEY) || "{}") || {};
    l[txId] = amount;
    const ks = Object.keys(l); if (ks.length > 500) ks.slice(0, ks.length - 500).forEach(k => delete l[k]);
    localStorage.setItem(AF_LEDGER_KEY, JSON.stringify(l));
  } catch (e) {}
}
function _afLedgerHas(txId) {
  try { return Object.prototype.hasOwnProperty.call(JSON.parse(localStorage.getItem(AF_LEDGER_KEY) || "{}") || {}, txId); } catch (e) { return false; }
}

// ── Akçe işlemlerini TEK bir yerden, kaynağı ne olursa olsun işle ────
// (normal buton satın alması, App Store promosyon/hediye kodu, restore,
// başka bir cihazdan yapılan satın alma...) — RevenueCat'in customerInfo
// listener'ı bunların HEPSİNİ tetikler, ama sadece buton-satın-alma akışına
// bakan eski kod promosyon kodlarını hiç görmüyordu. Aynı transactionIdentifier
// iki kez işlenmesin diye kalıcı olarak (localStorage) kaydediliyor.
function _getProcessedAkceTxIds() {
  try { return new Set(JSON.parse(localStorage.getItem("sadrazam_akce_tx_processed") || "[]")); }
  catch (e) { return new Set(); }
}
function _markAkceTxProcessed(id) {
  const set = _getProcessedAkceTxIds();
  set.add(id);
  // Sınırsız büyümesin — sadece son 200 işlemi tut
  const arr = [...set];
  localStorage.setItem("sadrazam_akce_tx_processed", JSON.stringify(arr.slice(-200)));
}
// Satın alma defteri { işlemNo: miktar } (6 Aralık 2026): vault.js geri yüklemede bunu birleştirir — yedekte olmayan
// bir satın alma bakiyeye eklenir, işlem numarasıyla tekilleştirildiği için iki kez sayılmaz. Son 500 işlem tutulur.
function _akceLedgerAdd(txId, amount) {
  try {
    const l = JSON.parse(localStorage.getItem("sadrazam_akce_ledger") || "{}") || {};
    l[txId] = amount;
    const ks = Object.keys(l); if (ks.length > 500) ks.slice(0, ks.length - 500).forEach(k => delete l[k]);
    localStorage.setItem("sadrazam_akce_ledger", JSON.stringify(l));
  } catch (e) {}
}
function _akceLedgerHas(txId) {
  try { return Object.prototype.hasOwnProperty.call(JSON.parse(localStorage.getItem("sadrazam_akce_ledger") || "{}") || {}, txId); } catch (e) { return false; }
}
function processAkceTransactions(customerInfo) {
  const txs = customerInfo?.nonSubscriptionTransactions;
  if (!Array.isArray(txs) || !txs.length) return;
  const processed = _getProcessedAkceTxIds();
  for (const tx of txs) {
    // Başlangıç Kesesi bir kez alındıysa (geri yüklemede de) bir daha teklif edilmez
    if (tx && tx.productIdentifier === STARTER_PRODUCT_ID) _markStarterBought();
    if (!tx || !tx.transactionIdentifier || processed.has(tx.transactionIdentifier) || _akceLedgerHas(tx.transactionIdentifier) || _afLedgerHas(tx.transactionIdentifier)) continue;
    const afPack = AF_PACKS.find(p => p.productId === tx.productIdentifier);
    if (afPack) { // Af Fermanı: akçeyle aynı tekilleştirme, ayrı defter/bakiye
      _afLedgerAdd(tx.transactionIdentifier, afPack.amount);
      addAf(afPack.amount);
      _markAkceTxProcessed(tx.transactionIdentifier);
      continue;
    }
    const pack = AKCE_PACKS.find(p => p.productId === tx.productIdentifier);
    if (!pack) continue;
    _akceLedgerAdd(tx.transactionIdentifier, pack.amount); // kalıcı yedeğin satın alma defteri (vault.js) — bakiyeden ÖNCE
    addAkce(pack.amount);
    _markAkceTxProcessed(tx.transactionIdentifier);
  }
}

function _todayKey() {
  // toISOString() UTC kullanır — Türkiye (UTC+3) yerel gece yarısından sonra (00:00-03:00
  // arası) UTC günü hâlâ dünmüş gibi davranır, 03:00'ı geçince ise UTC günü döner ve
  // "günlük" reklam sayacı aynı yerel günün İÇİNDE bir kez daha sıfırlanır — limit atlanır.
  // Cihazın kendi yerel tarihini kullanmak bu kaymayı ortadan kaldırır.
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}
// ── Günlük Divan Hediyesi (27 Eylül 2026; 8 Ekim 2026'da yenilendi) ─────
// Günde bir kez ödüllü reklam → seri gününe göre akçe: 1-1-2-2-3-4-5 (haftada 18; 9 Ekim'den önce 1-1-2-2-3-3-5; 8 Ekim 2026
// kullanıcı kararı — önce 1..7 = 28 denendi, kese satışını öldürecek kadar fazlaydı).
// Bir gün kaçırılırsa seri 1. güne döner; 7. günden sonra yeni hafta 1'den başlar.
// Tarih: cihazın YEREL günü (_todayKey) — saat dilimi kaymasıyla hile/kayıp olmasın.
// Ödül, reklamın "ödül kazanıldı" olayı geldiği an yazılır; reklam sırasında iOS web
// içeriğini yeniden yüklerse açılışta bekleyen hediye (DAILY_GIFT_PENDING) kurtarılır.
const DAILY_GIFT_KEY = "sadrazam_daily_gift";
const DAILY_GIFT_PENDING = "sadrazam_daily_gift_pending";
const DAILY_GIFT_DAYS = 7;
const DAILY_GIFT_REWARDS = [1, 1, 2, 2, 3, 4, 5]; // 9 Ekim 2026 kullanıcı: 6. gün 3 → 4 (haftada 18)
function _dailyGiftReward(day) { const d = Math.max(1, Math.min(DAILY_GIFT_DAYS, day | 0)); return DAILY_GIFT_REWARDS[d - 1]; }
function _dateKeyOffset(days) {
  const d = new Date(); d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function _readDailyGift() {
  try { const o = JSON.parse(localStorage.getItem(DAILY_GIFT_KEY) || "{}"); return { last: o.last || "", streak: +o.streak || 0, amt: +o.amt || 0, dbl: o.dbl || "", jokerAt: o.jokerAt || "" }; }
  catch (e) { return { last: "", streak: 0, amt: 0, dbl: "", jokerAt: "" }; }
}
function _daysBetween(a, b) { try { return Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000); } catch (e) { return 999; } }
// Divan Kedisi avantajı (13 Kasım 2026): tam olarak 1 gün kaçırıldıysa (son alım 2 gün önceyse) ve
// ayda 1 kez kullanılmadıysa, seri "joker" günüyle bozulmadan devam eder.
function _kediOn() { try { return _cosmOwned("kedi") && _cosmSel("kedi") === "on"; } catch (e) { return false; } }
// { claimed: bugün alındı mı, day: bugünün seri günü (1-7), reward: bugünkü ödül,
//   dbl: bugün reklamla ikiye katlanabilecek miktar (0 = katlanamaz / zaten katlandı) }
// G-A (12 Kasım 2026): hediye REKLAMSIZ, tek dokunuşla alınır; reklam yalnız isteyene ikiye katlar.
function getDailyGiftStatus() {
  const st = _readDailyGift(), today = _todayKey();
  if (st.last === today) return { claimed: true, day: Math.max(1, st.streak), reward: 0, dbl: (st.dbl !== today && st.amt > 0) ? st.amt : 0 };
  const joker = _kediOn() && st.last === _dateKeyOffset(-2) && (!st.jokerAt || _daysBetween(st.jokerAt, today) >= 30);
  const day = (st.last === _dateKeyOffset(-1) || joker) ? (st.streak % DAILY_GIFT_DAYS) + 1 : 1;
  return { claimed: false, day, reward: _dailyGiftReward(day), dbl: 0, joker };
}
// Yarın gelirse alacağı günlük hediye (bugün aldıysa seri sürer, almadıysa yarın seri 1. günden başlar)
function _tomorrowGiftAmt() {
  try { const g = getDailyGiftStatus(); return _dailyGiftReward(g.claimed ? (g.day % DAILY_GIFT_DAYS) + 1 : 1); } catch (e) { return 0; }
}
function _claimDailyGift() {
  const stt = getDailyGiftStatus();
  if (stt.claimed) return 0;
  const prev = _readDailyGift();
  localStorage.setItem(DAILY_GIFT_KEY, JSON.stringify({ last: _todayKey(), streak: stt.day, amt: stt.reward, dbl: "", jokerAt: stt.joker ? _todayKey() : prev.jokerAt }));
  addAkce(stt.reward);
  _an("daily_gift", { day: stt.day, akce: stt.reward, joker: stt.joker ? 1 : 0 });
  try { if (window.Notif) Notif.reschedule(); } catch (e) {} // bugünün hediye hatırlatması düşsün
  return stt.reward;
}
// İkiye katlama: TEK yazım noktası. Önce "katlandı" yazılır, sonra akçe eklenir (çift ödül olmaz).
function _doubleDailyGift() {
  try { localStorage.removeItem(DAILY_GIFT_PENDING); } catch (e) {}
  const st = _readDailyGift(), today = _todayKey();
  if (st.last !== today || st.dbl === today || !(st.amt > 0)) return 0;
  localStorage.setItem(DAILY_GIFT_KEY, JSON.stringify({ last: st.last, streak: st.streak, amt: st.amt, dbl: today }));
  addAkce(st.amt);
  _an("daily_gift_double", { day: st.streak, akce: st.amt });
  return st.amt;
}
// Açılışta: reklam izlenirken uygulama yeniden yüklendiyse (bekleyen kayıt bugüne ait ve
// 15 dakikadan yeni) ödül verilir. Günde bir kez alınabildiği için kötüye kullanılamaz.
// k:"dbl" = ikiye katlama reklamı; k yoksa eski sürümden kalan kayıt (hediyenin kendisi).
function _recoverPendingDailyGift() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(DAILY_GIFT_PENDING) || "null"); } catch (e) {}
  if (!p) return 0;
  try { localStorage.removeItem(DAILY_GIFT_PENDING); } catch (e) {}
  if (p.day !== _todayKey() || !(Date.now() - (+p.at || 0) < 15 * 60 * 1000)) return 0;
  const got = p.k === "dbl" ? _doubleDailyGift() : _claimDailyGift();
  if (got) {
    _an("daily_gift_recovered", { akce: got });
    const en = window.LANG === 'en';
    setTimeout(() => { try { updateDailyGiftBadge(); showItemToast(en ? `Divan gift: +${got} akce added to your treasury.` : `Divan hediyesi: +${got} akçe hazinene eklendi.`); } catch (e) {} }, 1500);
  }
  return got;
}
// Ödüllü reklam ödülsüz bittiğinde gösterilen metin. why: "skipped" (yarıda kapatıldı) / diğer (gösterilemedi).
function _adFailText(why, en) {
  if (why === "skipped") return en ? "The ad was closed before the end, so no reward was given." : "Reklam sonuna kadar izlenmedi, ödül verilmedi.";
  return en ? "The ad could not be shown. Please try again shortly." : "Reklam gösterilemedi. Biraz sonra tekrar dene.";
}
function updateDailyGiftBadge() {
  const b = document.getElementById("btn-daily-gift");
  let tq = false; try { tq = !_triviaAnsweredToday(); } catch (e) {}
  if (b) b.classList.toggle("ready", !getDailyGiftStatus().claimed || tq);
}
function showDailyGift() {
  if (document.getElementById("daily-gift-overlay")) return;
  const isEN = window.LANG === 'en';
  const overlay = document.createElement("div");
  overlay.id = "daily-gift-overlay";
  let lastGot = 0, note = "", noteOk = false;
  const render = () => {
    const stt = getDailyGiftStatus();
    const seals = Array.from({ length: DAILY_GIFT_DAYS }, (_, k) => k + 1).map(i => {
      const done = stt.claimed ? i <= stt.day : i < stt.day;
      const today = !stt.claimed && i === stt.day;
      return `<div class="dg-seal${done ? " done" : ""}${today ? " today" : ""}${i === DAILY_GIFT_DAYS ? " last" : ""}">
        <span class="dg-amt">+${_dailyGiftReward(i)}</span><span class="dg-day">${isEN ? "Day" : "Gün"} ${i}</span></div>`;
    }).join("");
    const tomorrow = _dailyGiftReward((stt.day % DAILY_GIFT_DAYS) + 1);
    overlay.innerHTML = `
      <div id="daily-gift-box">
        <div class="dg-title">${isEN ? "DIVAN GIFT" : "DİVAN HEDİYESİ"}</div>
        <div class="dg-sub">${isEN ? "Attend the Divan every day and the gift grows, up to 5 akce on day 7. The gift is yours for free; watch an ad and it doubles. Miss a day and the count starts again from day 1." : "Divan'a her gün uğradıkça hediye büyür; 7. gün 5 akçe. Hediye senindir; reklam izlersen ikiye katlanır. Bir gün kaçırırsan sayım 1. günden yeniden başlar."}</div>
        <div class="dg-seals">${seals}</div>
        ${stt.claimed
          ? `<div class="dg-done">${isEN ? `Today's gift has been received. Tomorrow: +${tomorrow} akce.` : `Bugünün hediyesi alındı. Yarın: +${tomorrow} akçe.`}</div>
             ${stt.dbl ? `<button id="dg-dbl" class="dg-dbl">${isEN ? `WATCH AD · DOUBLE IT (+${stt.dbl})` : `REKLAM İZLE · İKİYE KATLA (+${stt.dbl})`}</button>` : ""}`
          : `<button id="dg-claim" class="dg-claim">${isEN ? "TAKE YOUR GIFT" : "HEDİYENİ AL"} · +${stt.reward} ${isEN ? "AKCE" : "AKÇE"}</button>`}
        <div class="dg-msg${noteOk ? " ok" : ""}" id="dg-msg"></div>
        <div class="dg-q">${_triviaAnsweredToday()
          ? `<span class="dg-q-done">${isEN ? "Question of the day answered ✓ · new one tomorrow" : "Günün sorusu cevaplandı ✓ · yenisi yarın"}</span>`
          : `<button id="dg-trivia" class="dg-trivia"><span class="dg-q-k">${isEN ? "QUESTION OF THE DAY" : "GÜNÜN SORUSU"}</span><span class="dg-q-r">${isEN ? "TEST YOURSELF" : "KENDİNİ SINA"}</span></button>`}</div>
        <button id="dg-close" class="dg-close">${isEN ? "Close" : "Kapat"}</button>
      </div>`;
    overlay.querySelector("#dg-msg").textContent = note;
    overlay.querySelector("#dg-close").onclick = () => { overlay.classList.remove("visible"); setTimeout(() => overlay.remove(), 250); };
    const tqb = overlay.querySelector("#dg-trivia");
    if (tqb) tqb.onclick = () => { if (window.playButtonTap) playButtonTap(); showTrivia(() => { if (document.body.contains(overlay)) render(); }); };
    const claim = overlay.querySelector("#dg-claim");
    if (claim) claim.onclick = () => { // hediye: reklamsız, anında
      claim.disabled = true;
      const got = _claimDailyGift();
      updateAkceUI(); updateDailyGiftBadge();
      if (got && window.playSelectConfirm) playSelectConfirm();
      note = got ? (isEN ? `+${got} akce added to your treasury.` : `+${got} akçe hazinene eklendi.`) : ""; noteOk = true;
      render();
      if (got) setTimeout(() => { try { if (window.Notif) Notif.ask("gift"); } catch (e) {} }, 1400); // yarınki hediye için haber verelim mi?
    };
    const dbl = overlay.querySelector("#dg-dbl");
    if (dbl) dbl.onclick = () => { // isteyene: reklamla ikiye katla
      dbl.disabled = true; lastGot = 0;
      overlay.querySelector("#dg-msg").textContent = ""; note = "";
      try { localStorage.setItem(DAILY_GIFT_PENDING, JSON.stringify({ day: _todayKey(), at: Date.now(), k: "dbl" })); } catch (e) {}
      RewardedAds.show(
        () => { // reklam kapandı (sonuna kadar izlendi)
          const got = _doubleDailyGift() || lastGot; // ödül olayında zaten yazıldıysa o miktarı göster
          updateAkceUI(); updateDailyGiftBadge();
          if (window.playSelectConfirm) playSelectConfirm();
          if (!document.body.contains(overlay)) return;
          note = got ? (isEN ? `Doubled: +${got} more akce added to your treasury.` : `İkiye katlandı: +${got} akçe daha hazinene eklendi.`) : ""; noteOk = true;
          render();
        },
        (why) => { // gösterilemedi ya da yarıda kapatıldı → katlama yok (hediyenin kendisi duruyor)
          try { localStorage.removeItem(DAILY_GIFT_PENDING); } catch (e) {}
          if (!document.body.contains(overlay)) return;
          note = _adFailText(why, isEN); noteOk = false;
          render();
        },
        null,
        () => { lastGot = _doubleDailyGift() || lastGot; updateAkceUI(); } // ödül olayı: hemen kalıcı yaz
      );
    };
  };
  render();
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("visible"));
}

// ── Haftalık kayıt (N-E4 bildirimi, 8 Ekim 2026): bu haftanın saltanat sayısı ve en uzun saltanatı ──
// Hafta = Pazartesi başlangıçlı yerel hafta; anahtar o pazartesinin tarihi.
function _weekKey(d) { const x = new Date(d || Date.now()); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; }
function _weekGet() { try { const o = JSON.parse(localStorage.getItem("sadrazam_week") || "{}"); return (o && o.wk === _weekKey()) ? { wk: o.wk, games: +o.games || 0, best: +o.best || 0 } : { wk: _weekKey(), games: 0, best: 0 }; } catch (e) { return { wk: _weekKey(), games: 0, best: 0 }; } }
function _weekLogGame(yr) { try { const w = _weekGet(); w.games++; w.best = Math.max(w.best, +yr || 0); localStorage.setItem("sadrazam_week", JSON.stringify(w)); } catch (e) {} }

// ── Günün Sorusu (8 Ekim 2026, T-A) ───────────────────────────────────
// Günde bir Osmanlı tarihi sorusu (data/trivia.json, 55 soru TR/EN). 10 Ekim 2026: ÖDÜLSÜZ (kullanıcı
// kararı) — soru, kayıt, seri ve bildirim planı aynen; yalnız akçe verilmez (TRIVIA_REWARD = 0).
// Ana menüye yeni kutu EKLENMEDİ (kullanıcı: menü boğulmasın) — HEDİYE penceresinin ikinci bölümü;
// HEDİYE düğmesindeki nokta hediye ya da soru beklerken yanar. Bildirimden (kind:"trivia") gelinince
// doğrudan soru penceresi açılır. Sorular karışık bir sırayla döner; bitince yeni sıra.
// Kayıt: sadrazam_trivia {last: cevaplanan gün, n: kaçıncı soru, order: sıra, right: doğru sayısı, ok: son cevap}
const TRIVIA_KEY = "sadrazam_trivia", TRIVIA_REWARD = 0;
let _triviaQs = null, _triviaLoading = null;
function _triviaLoad() {
  if (_triviaQs) return Promise.resolve(_triviaQs);
  if (!_triviaLoading) _triviaLoading = fetch("data/trivia.json").then(r => r.json())
    .then(d => { _triviaQs = (d && Array.isArray(d.questions)) ? d.questions.filter(q => q && Array.isArray(q.o) && q.o.length === 4 && q.a >= 0 && q.a < 4) : []; return _triviaQs; })
    .catch(() => { _triviaLoading = null; return []; });
  return _triviaLoading;
}
function _triviaGet() {
  try { const o = JSON.parse(localStorage.getItem(TRIVIA_KEY) || "{}");
    return { last: o.last || "", n: +o.n || 0, order: Array.isArray(o.order) ? o.order : [], right: +o.right || 0, ok: o.ok === true }; }
  catch (e) { return { last: "", n: 0, order: [], right: 0, ok: false }; }
}
function _triviaSet(o) { try { localStorage.setItem(TRIVIA_KEY, JSON.stringify(o)); } catch (e) {} }
function _triviaAnsweredToday() { return _triviaGet().last === _todayKey(); }
// Güne bağlı sabit karıştırma (aynı gün pencereyi kapatıp açınca şıklar yer değiştirmesin)
function _seededPerm(n, seedStr) {
  let h = 2166136261; for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function _triviaToday(qs) {
  const N = qs.length; if (!N) return null;
  const st = _triviaGet();
  if (st.order.length !== N || st.order.some(i => !(i >= 0 && i < N)) || st.n >= N) {
    st.order = _seededPerm(N, "o" + Date.now()); st.n = 0; _triviaSet(st);
  }
  const qi = st.order[st.n % N], q = qs[qi];
  const perm = _seededPerm(4, _todayKey() + ":" + qi);
  return { qi, q, perm };
}
// Tek giriş noktası: bugünün cevabını kaydeder (bir gün bir kez); TRIVIA_REWARD > 0 ise doğru cevaba akçe yazar
function _triviaAnswer(correct) {
  const st = _triviaGet(); const today = _todayKey();
  if (st.last === today) return { already: true, got: 0 };
  st.last = today; st.n = st.n + 1; st.ok = !!correct; if (correct) st.right = st.right + 1;
  _triviaSet(st); // önce "cevaplandı" yazılır, sonra akçe: iki kez basmak ikinci akçeyi vermez
  if (correct && TRIVIA_REWARD > 0) addAkce(TRIVIA_REWARD);
  _an("trivia", { ok: correct ? 1 : 0, right: st.right });
  try { if (window.Notif) Notif.reschedule(); } catch (e) {}
  updateDailyGiftBadge();
  return { already: false, got: correct ? TRIVIA_REWARD : 0 };
}
function showTrivia(onClose) {
  if (document.getElementById("trivia-overlay")) return;
  const en = window.LANG === 'en';
  const ov = document.createElement("div"); ov.id = "trivia-overlay"; ov.className = "info-panel-overlay";
  ov.innerHTML = `<div class="tv-paper"><div class="tv-k">${en ? "QUESTION OF THE DAY" : "GÜNÜN SORUSU"}</div><div class="tv-body"><div class="tv-load">…</div></div>
    <button type="button" class="tv-close">${en ? "Close" : "Kapat"}</button></div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  const close = () => { ov.classList.remove("on"); setTimeout(() => { ov.remove(); if (onClose) onClose(); }, 250); };
  ov.querySelector(".tv-close").onclick = close;
  ov.addEventListener("click", e => { if (e.target === ov) close(); });
  const body = ov.querySelector(".tv-body");
  _triviaLoad().then(qs => {
    if (!ov.isConnected) return;
    const t = _triviaToday(qs);
    if (!t) { body.innerHTML = `<p class="tv-q">${en ? "The question could not be loaded. Please try again later." : "Soru yüklenemedi. Biraz sonra tekrar dene."}</p>`; return; }
    if (_triviaAnsweredToday()) {
      const st = _triviaGet();
      body.innerHTML = `<p class="tv-q">${st.ok ? (en ? "You answered today's question correctly." : "Bugünün sorusunu doğru bildin.") : (en ? "You have answered today's question." : "Bugünün sorusunu cevapladın.")}</p><p class="tv-x">${en ? "A new question awaits you tomorrow." : "Yarın yeni bir soru seni bekliyor."}</p>`;
      return;
    }
    const { q, perm } = t;
    const opts = en ? (q.oe || q.o) : q.o;
    body.innerHTML = `<p class="tv-q">${en ? (q.e || q.t) : q.t}</p><div class="tv-opts">${perm.map((oi, j) => `<button type="button" class="tv-o" data-oi="${oi}"><b>${"ABCD"[j]}.</b> ${opts[oi]}</button>`).join("")}</div><div class="tv-r" aria-live="polite"></div>`;
    let fired = false;
    body.querySelectorAll(".tv-o").forEach(b => b.onclick = () => {
      if (fired) return; fired = true;
      const oi = +b.dataset.oi, correct = oi === q.a;
      const res = _triviaAnswer(correct);
      body.querySelectorAll(".tv-o").forEach(x => { x.disabled = true; if (+x.dataset.oi === q.a) x.classList.add("right"); });
      if (!correct) b.classList.add("wrong");
      const r = body.querySelector(".tv-r");
      if (res.already) { r.textContent = en ? "Today's question was already answered." : "Bugünün sorusu zaten cevaplandı."; return; }
      if (correct) { try { Haptics.statPositive(); } catch (e) {} if (window.playSelectConfirm) playSelectConfirm(); updateAkceUI();
        const okTxt = res.got > 0 ? (en ? `Correct! +${res.got} akce added to your treasury.` : `Doğru! +${res.got} akçe hazinene eklendi.`) : (en ? "Correct!" : "Doğru!");
        r.innerHTML = `<b class="ok">${okTxt}</b> <span>${en ? (q.xe || "") : (q.x || "")}</span>`; }
      else { try { Haptics.statNegative(); } catch (e) {} r.innerHTML = `<b class="no">${en ? "Not this time." : "Bu sefer olmadı."}</b> <span>${en ? (q.xe || "") : (q.x || "")}</span>`; }
    });
  });
}

function getSecondChanceAdsUsedToday() {
  const today = _todayKey();
  if (localStorage.getItem("sadrazam_second_chance_date") !== today) {
    localStorage.setItem("sadrazam_second_chance_date", today);
    localStorage.setItem("sadrazam_second_chance_count", "0");
    return 0;
  }
  return parseInt(localStorage.getItem("sadrazam_second_chance_count") || "0", 10);
}
function incrementSecondChanceAdsUsedToday() {
  const used = getSecondChanceAdsUsedToday() + 1; // tarih sıfırlamasını da tetikler
  localStorage.setItem("sadrazam_second_chance_count", String(used));
}

// ── İkinci Şans metin kademeleri (yıla göre, stat mekaniğinden hiç bahsetmez) ──
const SECOND_CHANCE_TIERS_TR = [
  { max: 3,   text: "Bir karar seni bu noktaya getirdi. Devam etmek ister misin?" },
  { max: 7,   text: "{year} yıldır bu makamdasın. Bu kadar çabayı burada bırakma." },
  { max: 12,  text: "{year} yıllık bir saltanat tehlikede. Bırakmayacak mısın?" },
  { max: 19,  text: "Nadir görülen bir hükümdarlık yazıyorsun. Burada bitmesin." },
  { max: Infinity, text: "Efsanevi bir saltanat sona ermek üzere. Tarihe geçecek bu hikâyeyi burada bırakma." }
];
const SECOND_CHANCE_TIERS_EN = [
  { max: 3,   text: "One decision brought you here. Continue your reign?" },
  { max: 7,   text: "{year} years in this seat. Don't let it end here." },
  { max: 12,  text: "A {year}-year reign hangs in the balance. Will you let it fall?" },
  { max: 19,  text: "You're writing a rare legacy. Don't let it end now." },
  { max: Infinity, text: "A legendary reign is about to end. Don't let this story stop here." }
];

// Kişisel rekor kırılmaya yakınken (yıl >= rekor - 2) öncelikli gösterilir
const SECOND_CHANCE_RECORD_TR = [
  "Bugüne kadar en uzun yaşamış sadrazam olabilirsin. Bırakma.",
  "Rekorunu kırmana çok az kaldı. Devam et.",
  "Kayıtlara geçecek bir an bu — tarihe adını yazdır.",
  "Bugüne kadarki en uzun saltanatının eşiğindesin."
];
const SECOND_CHANCE_RECORD_EN = [
  "You could become the longest-reigning Grand Vizier yet. Don't stop now.",
  "You're on the verge of breaking your own record. Keep going.",
  "This moment could go down in history — make it yours.",
  "You're at the threshold of your longest reign yet."
];

// Reklam/akçe sonrası kısa "kurtuluş anı" — stat mekaniğinden bahsetmez, anlatıya bağlar
const SECOND_CHANCE_RESCUE_TR = [
  "Sadık bir danışmanın son anda araya girmesiyle felaket ertelendi.",
  "Divan'da kimse bilmeden, gizli bir el kaderini değiştirdi.",
  "Bir mucize mi, bir komplo mu? Saltanatın bir nefes daha aldı.",
  "Ölüm fermanı imzalanmadan geri çekildi.",
  "Kaderini bir kez daha kendi ellerinle yazıyorsun."
];
const SECOND_CHANCE_RESCUE_EN = [
  "A loyal advisor intervened just in time, and disaster was postponed.",
  "Unknown to the Divan, a hidden hand altered your fate.",
  "A miracle, or a conspiracy? Your reign draws one more breath.",
  "The execution order was withdrawn before it could be signed.",
  "Once again, you write your fate with your own hands."
];

// ── Şaka Onay Easter Egg ────────────────────────────────────────────
// Önemli, tek butonla geçilen kartlarda (mektup, padişah ziyareti vb.) 40'ta
// 1 ihtimalle tamamen anlamsız/eğlenceli, hiçbir mekanik sonucu olmayan bir
// "emin misin?" sorusu çıkar. Tek amacı gülümsetmek — reddedilemez, tek buton
// var ve o da zaten devam ettirir.
const FUNNY_CONFIRM_EASTER_ODDS = 1 / 40;
const FUNNY_CONFIRM_EASTER_TR = [
  "Bu kararı gerçekten anladın mı, yoksa sadece \"DEVAM\" yazdığı için mi tıkladın?",
  "Sadrazam Hazretleri, bir dahaki sefere biraz daha düşünseniz olmaz mı?",
  "Kâtip bu satırı iki kez okumanızı rica ediyor. Okudunuz mu gerçekten?",
  "Emin misiniz? Yani... GERÇEKTEN emin misiniz?",
  "Divan-ı Hümayun'da biri fısıldıyor: \"Acele etme...\" Ama siz zaten tıkladınız.",
  "Bu kadar hızlı karar veren bir sadrazam görmemiştim doğrusu.",
  "Tarihçiler bu anı not aldı: \"Ve düşünmeden ilerledi.\"",
  "Bir kahve molası vermek ister misiniz? Hayır mı? Peki, devam.",
  "Vezir-i Âzam, parmağınız mı kaydı yoksa gerçekten mi karar verdiniz?",
  "Saray mimarı bu ekranı sizi biraz bekletmek için özel tasarladı. İşe yaradı mı?"
];
const FUNNY_CONFIRM_EASTER_EN = [
  "Are you sure you understood that, or did you just click because it said CONTINUE?",
  "Your Excellency, perhaps a moment more of thought wouldn't hurt?",
  "The scribe kindly asks you to read that line twice. Did you, really?",
  "Are you sure? I mean... are you REALLY sure?",
  "Someone in the Imperial Council whispers \"Don't rush...\" But you already clicked.",
  "I've never seen a Grand Vizier decide quite this fast.",
  "The historians noted this moment: \"And he proceeded without a second thought.\"",
  "Would you like a coffee break first? No? Very well, proceed.",
  "Grand Vizier, did your finger slip, or was that truly a decision?",
  "The palace architect designed this very screen just to make you wait a little. Did it work?"
];

// Belirli bir olasılıkla şaka popup'ı gösterir; gösterildiyse true döner (çağıran
// fonksiyon asıl işlemi ERTELEMELİ, popup'ın tek butonu onProceed()'i çağırır).
// Gösterilmediyse false döner, çağıran fonksiyon normal akışına hemen devam eder.
function maybeShowFunnyConfirmEasterEgg(onProceed) {
  if (Math.random() >= FUNNY_CONFIRM_EASTER_ODDS) return false;
  const isEN = window.LANG === 'en';
  const text = _pickRandom(isEN ? FUNNY_CONFIRM_EASTER_EN : FUNNY_CONFIRM_EASTER_TR);
  const overlay = document.createElement("div");
  overlay.id = "funny-confirm-overlay";
  overlay.innerHTML = `
    <div id="funny-confirm-box">
      <div id="funny-confirm-text">${text}</div>
      <button id="funny-confirm-btn">${isEN ? "Yes, I'm Sure →" : "Evet, Eminim →"}</button>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("visible"));
  let _fired = false;
  document.getElementById("funny-confirm-btn").onclick = () => {
    if (_fired) return;
    _fired = true;
    overlay.classList.remove("visible");
    setTimeout(() => { overlay.remove(); onProceed(); }, 250);
  };
  return true;
}

function _pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function _getSecondChanceOfferText() {
  const isEN = window.LANG === 'en';
  const bestYear = parseInt(localStorage.getItem("sadrazam_best_year") || "0", 10);
  const isRecordThreat = bestYear > 0 && year >= bestYear - 2;

  if (isRecordThreat) {
    return _pickRandom(isEN ? SECOND_CHANCE_RECORD_EN : SECOND_CHANCE_RECORD_TR);
  }
  const tiers = isEN ? SECOND_CHANCE_TIERS_EN : SECOND_CHANCE_TIERS_TR;
  const tier = tiers.find(t => year <= t.max) || tiers[tiers.length - 1];
  return tier.text.replace("{year}", year);
}

// A1 (7 Ekim 2026): "akçe yetmiyor" anında aynı pencerede tek dokunuşla kese.
// Yalnız mağaza ürünü gerçekten geldiyse (ya da test modunda) gösterilir; satın alma yine
// purchaseAkcePack → processAkceTransactions yolundan geçer (tekilleştirme aynı).
const QUICK_PACK_AMOUNT = 10;
function _quickPackAvailable() {
  if (!AKCE_SYSTEM_ENABLED) return false;
  const pack = AKCE_PACKS.find(p => p.amount === QUICK_PACK_AMOUNT);
  return !!pack && ((_rcReady && !!_akceProducts[pack.productId]) || !FREEMIUM_ENABLED);
}
function _quickPackPrice() {
  const pack = AKCE_PACKS.find(p => p.amount === QUICK_PACK_AMOUNT);
  return (pack && _akceProducts[pack.productId]?.priceString) || AKCE_FALLBACK_PRICES[QUICK_PACK_AMOUNT];
}
function _quickPackHTML(useCost) {
  const en = window.LANG === 'en';
  const left = Math.floor((QUICK_PACK_AMOUNT - useCost) / Math.max(1, useCost));
  return `<div class="qp-sep">${en ? "or" : "ya da"}</div>
    <div class="qp-box">
      <div class="ferman qp-seal"><div class="famt">${QUICK_PACK_AMOUNT}</div><div class="funit">${en ? "AKCE" : "AKÇE"}</div></div>
      <div class="qp-info"><b>${en ? `GET ${QUICK_PACK_AMOUNT} AKCE` : `${QUICK_PACK_AMOUNT} AKÇE AL`}</b><small>${en ? `Used right away · ${left} more chances left` : `Hemen kullanılır · ${left} şans daha kalır`}</small></div>
      <button type="button" class="mi-buy qp-buy">${_quickPackPrice()}</button>
    </div>
    <div class="qp-status" aria-live="polite"></div>`;
}
function showSecondChanceOffer(reason) {
  const isEN = window.LANG === 'en';
  const adsLeft = SECOND_CHANCE_DAILY_AD_LIMIT - getSecondChanceAdsUsedToday();
  const akce = getAkceBalance();
  const offerText = _getSecondChanceOfferText();

  const overlay = document.createElement("div");
  overlay.id = "second-chance-overlay";
  overlay.innerHTML = `
    <div id="second-chance-box">
      <div id="second-chance-icon">⏳</div>
      <div id="second-chance-title">${isEN ? "SECOND CHANCE" : "İKİNCİ ŞANS"}</div>
      <div id="second-chance-text">${offerText}</div>
      ${_pendingConsequencesHTML(window.innerHeight <= 620 ? 2 : 3)}
      ${_afCardHTML()}
      <button id="second-chance-ad-btn" class="second-chance-btn"${adsLeft <= 0 ? " disabled" : ""}>
        🎬 ${isEN ? "Watch Ad" : "Reklam İzle"} <span class="sc-sub">(${adsLeft}/${SECOND_CHANCE_DAILY_AD_LIMIT})</span>
      </button>
      ${AKCE_SYSTEM_ENABLED ? `<button id="second-chance-akce-btn" class="second-chance-btn"${(akce < SECOND_CHANCE_AKCE_COST && _quickPackAvailable()) ? " disabled" : ""}>
        🪙 ${isEN ? `Use ${SECOND_CHANCE_AKCE_COST} Akce` : `${SECOND_CHANCE_AKCE_COST} Akçe Kullan`} <span class="sc-sub">(${isEN ? "Balance" : "Bakiye"}: ${akce})</span>
      </button>` : ""}
      ${(akce < SECOND_CHANCE_AKCE_COST && _quickPackAvailable()) ? _quickPackHTML(SECOND_CHANCE_AKCE_COST) : ""}
      <button id="second-chance-decline-btn" class="second-chance-btn ghost">${isEN ? "No, end the game" : "Hayır, oyunu bitir"}</button>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("visible"));

  // Butonlar bir kez tıklanınca hepsi kilitlenir — çift tıklama / native reklam
  // çağrısı takılırsa arayüzün tepkisiz kalmış gibi görünmesini engeller.
  let _handled = false;
  const closeOverlay = () => overlay.remove();
  const lockButtons = () => {
    overlay.querySelectorAll("button").forEach(b => b.disabled = true);
  };

  document.getElementById("second-chance-ad-btn").onclick = () => {
    if (adsLeft <= 0 || _handled) return;
    _handled = true;
    lockButtons();
    // Zaman aşımı YOK: reklam ekrandayken hiçbir zamanlayıcı akışı kesmemeli
    // (eski 45 sn'lik hangGuard gerçek reklamlarda ödülü yutuyordu — bkz.
    // rewardedads.js'teki KÖK NEDEN notu). "Reklam hiç açılmadı" güvenliği
    // artık rewardedads.js içinde ve sadece uygulama görünürken çalışıyor.
    let settled = false;
    RewardedAds.show(
      () => { // reklam izlendi → ödül
        if (settled) return;
        settled = true;
        incrementSecondChanceAdsUsedToday();
        _secondChanceUsedThisDeath = true;
        closeOverlay();
        resolveSecondChance();
      },
      (why) => { // reklam gösterilemedi ya da yarıda kapatıldı → ödül yok, teklif ekranına dön
        if (settled) return;
        settled = true;
        closeOverlay();
        showSecondChanceOffer(reason);
        if (why === "skipped") { try { showItemToast(_adFailText(why, window.LANG === 'en')); } catch (e) {} }
      }
    );
  };
  if (AKCE_SYSTEM_ENABLED) {
    document.getElementById("second-chance-akce-btn").onclick = () => {
      if (_handled) return;
      _handled = true;
      lockButtons();
      // spendAkce() bakiye yetersizse false döner — dönüş değeri kontrol edilmeden
      // devam edilirse akçe düşmeden ödül verilmiş olur, bunu asla yapmıyoruz.
      if (!spendAkce(SECOND_CHANCE_AKCE_COST)) {
        // Bakiye yetersiz — satın alma ekranına yönlendir, kapanınca teklife geri dön
        closeOverlay();
        redirectToAkcePurchase(() => showSecondChanceOffer(reason));
        return;
      }
      closeOverlay();
      _secondChanceUsedThisDeath = true;
      resolveSecondChance();
    };
  }
  // A1: kese al → 2 akçe hemen harcanır → İkinci Şans. İptal/hata: düğmeler geri açılır.
  const qp = overlay.querySelector(".qp-buy");
  if (qp) qp.onclick = async () => {
    if (_handled) return;
    _handled = true;
    lockButtons();
    const ok = await purchaseAkcePack(QUICK_PACK_AMOUNT, overlay.querySelector(".qp-status"));
    // Akçe hesaba (customerInfo gecikirse) birkaç saniye geç düşebilir: ikinci alım açılmasın, bekle
    let spent = false;
    for (let i = 0; ok && !spent && i < 8; i++) {
      if (!document.body.contains(overlay)) break;
      spent = spendAkce(SECOND_CHANCE_AKCE_COST);
      if (!spent) await new Promise(r => setTimeout(r, 750));
    }
    if (spent) {
      updateAkceUI();
      _an("quick_pack", { where: "second_chance" });
      // A9 töreni (2,2 sn) bitmeden kurtuluş yazısı çıkmasın — üst üste biniyordu
      setTimeout(() => { closeOverlay(); _secondChanceUsedThisDeath = true; resolveSecondChance(); }, 2350);
      return;
    }
    _handled = false;
    overlay.querySelectorAll("button").forEach(b => { b.disabled = false; });
    if (adsLeft <= 0) document.getElementById("second-chance-ad-btn").disabled = true;
    if (getAkceBalance() < SECOND_CHANCE_AKCE_COST) document.getElementById("second-chance-akce-btn")?.setAttribute("disabled", "");
  };
  // Ö-B: Af Fermanı kartı — elinde varsa bir Af düşer ve oyun sürer; yoksa Market'in AF sekmesi açılır
  const afBtn = document.getElementById("second-chance-af-btn");
  if (afBtn) afBtn.onclick = () => {
    if (_handled) return;
    _handled = true;
    lockButtons();
    if (getAfBalance() > 0) {
      // spendAf() başarısızsa (ör. başka sekmede harcandı) ödül VERİLMEZ, teklif yeniden açılır
      if (!spendAf(1)) { closeOverlay(); showSecondChanceOffer(reason); return; }
      _an("af_use", { left: getAfBalance() });
      closeOverlay();
      _secondChanceUsedThisDeath = true;
      resolveSecondChance();
      return;
    }
    _an("af_shop", { where: "second_chance" });
    closeOverlay();
    redirectToAfPurchase(() => showSecondChanceOffer(reason));
  };
  document.getElementById("second-chance-decline-btn").onclick = () => {
    if (_handled) return;
    _handled = true;
    lockButtons();
    closeOverlay();
    _actuallyTriggerGameOver(reason);
  };
}

function showSecondChanceRescueMoment(callback) {
  const isEN = window.LANG === 'en';
  const text = _pickRandom(isEN ? SECOND_CHANCE_RESCUE_EN : SECOND_CHANCE_RESCUE_TR);

  const overlay = document.createElement("div");
  overlay.id = "second-chance-rescue-overlay";
  overlay.innerHTML = `<div id="second-chance-rescue-text">${text}</div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("visible"));

  setTimeout(() => {
    overlay.classList.remove("visible");
    setTimeout(() => { overlay.remove(); callback(); }, 400);
  }, 2200);
}

function resolveSecondChance() {
  _scUsedThisGame = true;
  _secondChanceUsedThisDeath = false; // sıradaki (farklı) ölüm için tazele
  isGameOver = false; // triggerGameOver bunu true yapmıştı — oyun devam ediyor, geri aç

  // Ölüme hangi gösterge sebep olmuş olursa olsun (4 güç, sağlık ya da sultan
  // sabrı) onu güvenli bir seviyeye çekiyoruz — yoksa "kurtulduk" sanılan oyun
  // bir sonraki kartta aynı sebepten anında tekrar biter.
  Object.keys(stats).forEach(k => {
    if (stats[k] < 60) stats[k] = 60;
    else if (stats[k] >= 100) stats[k] = 60; // taşma tipi ölümler (stat %100) için de kurtar
  });
  updateStatUI();

  // Sağlık: ödül olarak +30 sağlık (0'dan ölündüyse 0 → 30 olur, tekrar hemen ölmez)
  if (sadrazamHealth <= 0) sadrazamHealth = Math.min(100, sadrazamHealth + 30);
  else if (sadrazamHealth < 30) sadrazamHealth = 30;
  updateHealthUI();

  // Sultan sabrı: 0'a inip azledilme ya da 100'e taşıp idam sebebiyse güvenli orta değere çek
  if (sultanSabir <= 0) sultanSabir = 40;
  else if (sultanSabir >= 100) sultanSabir = 60;

  if (window.playSelectConfirm) playSelectConfirm();
  saveGameState();
  showSecondChanceRescueMoment(() => { dealNext(); });
}

// ── Mevsim Sistemi ────────────────────────────────────────────────
const SEASONS_TR = ["Kış", "İlkbahar", "Yaz", "Sonbahar"];
const SEASONS_EN = ["Winter", "Spring", "Summer", "Autumn"];

// Mevsim index'i: her SEASON_CARDS kartta döngüsel artar
function getCurrentSeason() {
  return Math.floor(cardsPlayed / SEASON_CARDS) % 4;
}
// S-B (8 Ekim 2026): mevsim renk tonu — kartların ve mevsim parçacıklarının ARKASINDA (#season-tint z -1,
// canvas'tan önce). Mevsim Efekti ayarı kapalıysa ton da yok. dealNext her kartta günceller.
function _seasonTint() {
  const el = document.getElementById("season-tint"); if (!el) return;
  let on = true; try { on = localStorage.getItem('sadrazam_season_fx') !== 'off'; } catch (e) {}
  const v = on ? String(getCurrentSeason()) : "";
  if (el.dataset.s !== v) el.dataset.s = v;
}
function getSeasonLabel() {
  const idx = getCurrentSeason();
  return (window.LANG === 'en' ? SEASONS_EN : SEASONS_TR)[idx];
}

// Mevsim bazlı efekt katsayıları (1.0 = normal)
const SEASON_EFFECTS = {
  0: { military: 0.8, economic: 1.2, religious: 1.0, social: 0.9 },   // Kış
  1: { military: 1.2, economic: 1.0, religious: 1.0, social: 1.1 },   // İlkbahar
  2: { military: 1.1, economic: 1.1, religious: 0.9, social: 1.0 },   // Yaz
  3: { military: 0.9, economic: 1.0, religious: 1.2, social: 1.1 },   // Sonbahar
};

// ── Mevsim atmosferi: gerçekçi parçacıklar (27 Eylül 2026) ─────────────
// Oyun ekranının EN ARKASINDA (#season-fx, z-index:-1 → kart, barlar ve
// metin her zaman üstte) üç derinlik katmanında parçacık: kışın kar, baharda
// lale yaprağı, yazın güneş huzmesinde toz zerresi, sonbaharda yaprak.
// Mevsim değişince eski parçacıklar doğal biçimde ekrandan çıkar, yerlerine
// yenileri gelir. Hareket zamana bağlı (60/120 Hz aynı hız). Oyun ekranı
// kapalıyken, uygulama arka plandayken ya da ayar kapalıyken çizmez.
// Ayar: localStorage sadrazam_season_fx ('off' = kapalı). "Hareketi azalt"
// sistem ayarı açıksa hiç çalışmaz.
const SeasonFx = (() => {
  const COUNT = [60, 46, 60, 46]; // kış, bahar, yaz, sonbahar
  let cv = null, ctx = null, W = 0, H = 0, DPR = 1, parts = [], running = false, last = 0, t = 0, drawnSeason = -1;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduce = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const enabled = () => { try { return localStorage.getItem('sadrazam_season_fx') !== 'off'; } catch (e) { return true; } };
  const season = () => (typeof getCurrentSeason === 'function' ? getCurrentSeason() : 0);
  function size() {
    if (!cv) return;
    const r = cv.getBoundingClientRect();
    DPR = Math.min(1.5, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * DPR)), h = Math.max(1, Math.round(r.height * DPR));
    if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; }
  }
  function mk(init, s) {
    const layer = Math.random() < .45 ? 0 : (Math.random() < .6 ? 1 : 2); // 0 uzak · 1 orta · 2 yakın
    const k = [0.45, 0.75, 1.15][layer];
    const p = { s, layer, k, al: 1, x: rnd(0, W), y: init ? rnd(0, H) : rnd(-40, -10) * DPR, rot: rnd(0, 6.28), vr: rnd(-.03, .03), ph: rnd(0, 6.28), seed: Math.random() };
    if (s === 0) { p.r = rnd(1.2, 2.6) * k * DPR; p.vy = rnd(.35, .6) * k * DPR; }
    else if (s === 1) { p.r = rnd(3.5, 5) * k * DPR; p.vy = rnd(.4, .7) * k * DPR; p.vr = rnd(-.04, .04); }
    else if (s === 2) { p.r = rnd(.7, 1.6) * k * DPR; p.vy = -rnd(.05, .15) * k * DPR; if (!init) p.y = H + 10; }
    else { p.r = rnd(4, 7) * k * DPR; p.vy = rnd(.55, .9) * k * DPR; p.vr = rnd(-.05, .05); }
    return p;
  }
  function flake(p, a) {
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 1.8);
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(.5, 'rgba(235,240,255,' + a * .55 + ')'); g.addColorStop(1, 'rgba(235,240,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.8, 0, 6.3); ctx.fill();
    if (p.layer === 2 && p.seed > .6) { // yakın katmanda kar kristali
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.strokeStyle = 'rgba(255,255,255,' + a * .8 + ')'; ctx.lineWidth = .6 * DPR;
      for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, p.r * 2.4); ctx.moveTo(0, p.r * 1.4); ctx.lineTo(p.r * .6, p.r * 1.9); ctx.moveTo(0, p.r * 1.4); ctx.lineTo(-p.r * .6, p.r * 1.9); ctx.stroke(); }
      ctx.restore();
    }
  }
  function petal(p, a) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.cos(p.ph) * .9 + .1, 1);
    const g = ctx.createLinearGradient(0, -p.r, 0, p.r); g.addColorStop(0, 'rgba(236,120,140,' + a + ')'); g.addColorStop(1, 'rgba(178,34,64,' + a + ')');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.bezierCurveTo(p.r * .9, -p.r * .6, p.r * .7, p.r * .8, 0, p.r); ctx.bezierCurveTo(-p.r * .7, p.r * .8, -p.r * .9, -p.r * .6, 0, -p.r); ctx.fill(); ctx.restore();
  }
  const LEAF = [[196, 110, 30], [160, 62, 22], [205, 150, 40], [120, 50, 20]];
  function leaf(p, a) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.cos(p.ph) * .85 + .15, 1);
    const c = LEAF[Math.floor(p.seed * 4)], r = p.r;
    ctx.fillStyle = 'rgba(' + c + ',' + a + ')';
    ctx.beginPath(); ctx.moveTo(0, -r);
    ctx.lineTo(r * .35, -r * .45); ctx.lineTo(r * .95, -r * .55); ctx.lineTo(r * .55, -r * .05); ctx.lineTo(r * .8, r * .45); ctx.lineTo(r * .2, r * .3); ctx.lineTo(0, r);
    ctx.lineTo(-r * .2, r * .3); ctx.lineTo(-r * .8, r * .45); ctx.lineTo(-r * .55, -r * .05); ctx.lineTo(-r * .95, -r * .55); ctx.lineTo(-r * .35, -r * .45); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,30,10,' + a * .6 + ')'; ctx.lineWidth = .7 * DPR; ctx.beginPath(); ctx.moveTo(0, -r * .8); ctx.lineTo(0, r * 1.25); ctx.stroke(); ctx.restore();
  }
  function mote(p, a) { ctx.fillStyle = 'rgba(255,226,140,' + a * (.4 + .6 * Math.abs(Math.sin(p.ph))) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill(); }
  function visible() {
    return enabled() && !reduce() && !document.hidden && typeof gameScreen !== 'undefined' && gameScreen && !gameScreen.classList.contains('hidden') && !isGameOver;
  }
  function frame(now) {
    if (!running) return;
    if (!visible()) { // görünmüyorsa çizme, seyrek kontrol et
      if (ctx && drawnSeason !== -1) { ctx.clearRect(0, 0, W, H); drawnSeason = -1; }
      last = 0; setTimeout(() => requestAnimationFrame(frame), 400); return;
    }
    size();
    const dt = last ? Math.min(3, (now - last) / 16.667) : 1; last = now; t += dt * 16.667;
    const s = season();
    if (drawnSeason === -1 || parts.length === 0) { parts = []; for (let i = 0; i < COUNT[s]; i++) parts.push(mk(true, s)); }
    else if (drawnSeason !== s) { // mevsim değişti: eskiler ~1 sn'de söner, yenileri her yerde yavaşça belirir
      for (let i = 0; i < COUNT[s]; i++) { const n = mk(true, s); n.al = 0; parts.push(n); }
    }
    drawnSeason = s;
    ctx.clearRect(0, 0, W, H);
    if (s === 2) { // yaz: hafif güneş huzmesi
      const gx = W * .65, g = ctx.createLinearGradient(gx, 0, gx - W * .3, H);
      g.addColorStop(0, 'rgba(255,214,120,.10)'); g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(gx - W * .05, 0); ctx.lineTo(gx + W * .12, 0); ctx.lineTo(gx - W * .1, H); ctx.lineTo(gx - W * .5, H); ctx.fill();
    }
    const wind = Math.sin(t * .0004) * .6 + Math.sin(t * .0011) * .3;
    const night = gameScreen.classList.contains('night-mode') ? .7 : 1;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.ph += (.03 + p.seed * .02) * dt; p.rot += p.vr * dt;
      p.x += (wind * p.k + Math.sin(p.ph) * .25 * p.k) * DPR * (p.s === 2 ? .3 : 1) * dt; p.y += p.vy * dt;
      if (p.s !== s) p.al -= .018 * dt; else if (p.al < 1) p.al = Math.min(1, p.al + .012 * dt);
      const a = [.35, .6, .9][p.layer] * night * Math.max(0, p.al);
      if (p.s === 0) flake(p, a); else if (p.s === 1) petal(p, a); else if (p.s === 2) mote(p, a); else leaf(p, a);
      if (p.y > H + 30 || p.y < -50 || p.x < -40 || p.x > W + 40) parts[i] = mk(false, s);
    }
    parts = parts.filter(p => p.s === s || p.al > 0);
    while (parts.length < COUNT[s]) parts.push(mk(false, s));
    parts.sort((a, b) => a.layer - b.layer);
    requestAnimationFrame(frame);
  }
  function start() {
    cv = document.getElementById('season-fx');
    if (!cv || running) return;
    ctx = cv.getContext('2d'); if (!ctx) return;
    running = true; requestAnimationFrame(frame);
  }
  return { start, _state: () => ({ running, W, H, n: parts.length, season: drawnSeason, kinds: [...new Set(parts.map(p => p.s))] }) };
})();
setTimeout(() => SeasonFx.start(), 0);

// ── Osmanlı Takvimi ───────────────────────────────────────────────
const HICRI_MONTHS = [
  "Muharrem","Safer","Rebiülevvel","Rebiülahir",
  "Cemaziyelevvel","Cemaziyelahir","Recep","Şaban",
  "Ramazan","Şevval","Zilkade","Zilhicce"
];
const SULTAN_HICRI_START = { kanuni: 927, yavuz: 918, murad3: 982, murad4: 1032, ahmed3: 1115 };


// ── Dinamik başlıklar ─────────────────────────────────────────────
const DYNAMIC_SUBTITLES = [
  "Boğaz'da Fırtınanın Başladığı Yıl",
  "Karanlık Koridorların Saltanatı",
  "Divan'ın Susmayı Seçtiği Günler",
  "Topkapı'da Gölgelerin Dansı",
  "Yıldızların Yanlış Hizalandığı Mevsim",
  "Rüzgarın Kıble'den Estiği Yıl",
  "Vezirler Arasındaki Sessiz Savaş",
  "Hazinenin Ağırlaştığı Günler",
  "Dua Ile Kılıcın Aynı Kefede Tutulduğu An",
  "Sarayın Duvarlarının Kulak Kesildiği Yıl",
  "Altın ve Kan Arasındaki Denge",
  "Hilal'in Eksildiği Geceler",
  "Beylerbeyi'nin Unvanının Tartıldığı Devir",
  "Halkın Susmayı Bıraktığı Sezon",
  "Celladın Gölgesinin Uzadığı Günler",
  "Mürekkep ve Kılıcın Yarıştığı Çağ",
  "Sultanın Gözlerinde Okunan Şüphe",
  "Kırmızı Tuğranın Titrediği Sabahlar",
  "Saray Bahçesinde Güller Değil Dikenler",
  "Osmanlı'nın Nefes Tuttuğu An"
];

const DEATH_TABLE = {
  saray:      { 0: "Sultan sana idam fermanı gönderdi. Başın gövdenden ayrıldı.", 100: "Sultan gücünden korktu. Kafanı daha önce davranarak aldı." },
  "yeniçeri": { 0: "Ordun dağıldı. Düşman ordusu İstanbul surlarına dayandı.", 100: "Yeniçeriler saraya yürüdü. Tahtı devirdi. Seni de." },
  ulema:      { 0: "Şeyhülislam dinsizlikle itham etti. Halk seni linç etti.", 100: "Ulema artık senden değil, Şeyhülislam'dan emir alıyor." },
  hazine:     { 0: "Devlet iflas etti. Asker maaşını alamadı. Herkes kaçtı.", 100: "Hazinede bu kadar altın tehlikeli. Sultan seni zimmetçilikle suçladı." },
};

// 30+ bağlam duyarlı ölüm metni havuzu
const DEATH_TEXTS = {
  saray_0: [
    "Sultan sana idam fermanı gönderdi. Cellat kapında bekliyordu.",
    "Bir sabah Topkapı'dan haberci geldi — güven bitmişti.",
    "Sarayın kapıları kapandı. Bir daha açılmadı senin için.",
    "Sultan'ın gözünde kaybolmak, imparatorlukta ölmektir.",
    "Yıllar içinde birikenler tek bir kelimeyle silindi: idam."
  ],
  saray_100: [
    "Çok güçlendin. Sultan bu gölgeyi kaldıramadı.",
    "Tahtın gölgesine giren ya taht olur ya toz. Sen toz oldun.",
    "Sultan geceleri senin gücünü düşündü — ve sabah kararını verdi.",
    "Hükümdarın gözüne giren sonunda çıkamaz. Çıkamazdın.",
    "Sarayda çok parlak yanarsan, biri söndürür. Söndürüldün."
  ],
  yeniceri_0: [
    "Ordu dağıldı. Düşman İstanbul surlarını gördüğünde artık geç kalmıştı.",
    "Yeniçeri maaşsız kalınca sadakati de bitirdi. Ardından sen de bittin.",
    "Sınırlar çözülünce her şey çözülür. Çözüldü.",
    "Ordu olmayan imparatorluk kağıt üzerinde kalır. Kaldın."
  ],
  yeniceri_100: [
    "Yeniçeriler saraya yürüdü. Tahtı devirdiler. Seni de.",
    "Kılıç elden çıkınca kılıç sahibini seçer. Seni seçmedi.",
    "Askeri güç, kontrol edilemeyince imhaya döner. Döndü.",
    "Çok güçlü bir ordu sadrazamını da yer. Yedi."
  ],
  ulema_0: [
    "Şeyhülislam dinsizlikle itham etti. Halk seni linç etti.",
    "Cuma hutbesinde adın okunmadı — bu sessizlik her şeydi.",
    "Dini otorite kaybedince, halk seni kaybeder. Kaybettiler.",
    "İmamlar döndü, halk döndü. Sen yapayalnız kaldın."
  ],
  ulema_100: [
    "Ulema artık senden değil, Şeyhülislam'dan emir alıyor.",
    "Din bir araçtı; sonunda araca ihtiyaç kalmadı.",
    "Şeyhülislam Divan'da ayağa kalktı — bundan sonrası şeriat.",
    "Dini güç siyasi güçten ayrıldığında sadrazam gereksizleşir."
  ],
  hazine_0: [
    "Devlet iflas etti. Asker maaşını alamadı. Herkes kaçtı.",
    "Boş kasa, boş vaatler, boş saray. Hepsi birlikte geldi.",
    "Hazine bitince güç biter, güç bitince devlet biter.",
    "Para yokken kararlar da anlamsızlaşır. Anlamsızlaştın."
  ],
  hazine_100: [
    "Bu kadar altın tehlikelidir. Sultan zimmetçilikle suçladı.",
    "Hazinedeki fazla devleti değil, sadrazamı yok eder.",
    "Serveti gizleyemedin. Saray gizliyi sevmez.",
    "Sultan altınların nereden geldiğini sordu. Cevap yoktu."
  ]
};

function getRichDeathText(reason, statKey, statVal) {
  const key = statKey === "yeniçeri" ? "yeniceri" : statKey;
  const poolKey = key + "_" + (statVal <= 0 ? "0" : "100");
  const isEN = window.LANG === 'en';
  const enPools = window.EN_DEATH_TEXTS;
  const pool = (isEN && enPools && enPools[poolKey]) ? enPools[poolKey] : DEATH_TEXTS[poolKey];
  let base = pool ? pool[Math.floor(Math.random() * pool.length)] : reason;

  // Yıl bazlı ek bağlam
  if (year >= 15)     base += isEN ? " You had surpassed fifteen years — that is no small feat." : " On beş yılı aşmıştın — az değil.";
  else if (year >= 10) base += isEN ? " You saw ten years. Very few endure that long." : " On yılı gördün. Çok az kişi bu kadar dayanır.";
  else if (year <= 2)  base += isEN ? " The Divan had barely come to know you." : " Divan seni henüz tanıyamamıştı.";

  return base;
}

// ── Sultan tanımları ──────────────────────────────────────────────
const SULTANS = [
  {
    id: "kanuni",
    name: "Kanuni Sultan Süleyman",
    desc: "Dengeli başlangıç",
    stats: { saray: 55, "yeniçeri": 50, ulema: 55, hazine: 50 },
    sultanSabir: 50
  },
  {
    id: "yavuz",
    name: "Yavuz Sultan Selim",
    desc: "Güçlü ama sabırsız. Hazine düşük.",
    stats: { saray: 65, "yeniçeri": 65, ulema: 60, hazine: 35 },
    sultanSabir: 35
  },
  {
    id: "murad3",
    name: "III. Murad",
    desc: "Zengin hazine, zayıf otorite.",
    stats: { saray: 40, "yeniçeri": 40, ulema: 45, hazine: 65 },
    sultanSabir: 60
  },
  // Dönem sultanları (4 Ekim 2026) — Vezirler Defteri'ndeki mühür sayısıyla açılır
  {
    id: "murad4",
    name: "IV. Murad",
    desc: "Yasaklar dönemi. Sert ve sabırsız; ödülü de cezası da büyük.",
    stats: { saray: 45, "yeniçeri": 60, ulema: 55, hazine: 45 },
    sultanSabir: 40,
    unlockSeals: 6
  },
  {
    id: "ahmed3",
    name: "III. Ahmed",
    desc: "Lale Devri. Saray şen, hazine dolu; çarşı aç.",
    stats: { saray: 60, "yeniçeri": 40, ulema: 45, hazine: 60 },
    sultanSabir: 55,
    unlockSeals: 15
  }
];

// ── Danışman tanımları ────────────────────────────────────────────
const ADVISORS = [
  {
    id: "sokollu",
    name: "Sokollu Mehmed Paşa",
    icon: '<img src="assets/advisors/advisor-sokollu.png" alt="Sokollu">',
    title: "Deneyimli Vezir",
    desc: "Tüm stat değişimleri %15 azalır",
    effect: "reduce_all_15"
  },
  {
    id: "piri_reis",
    name: "Piri Reis",
    icon: '<img src="assets/advisors/advisor-piri-reis.png" alt="Piri Reis">',
    title: "Kaptan-ı Derya",
    desc: "Her yıl Hazine +8",
    effect: "hazine_per_year_8"
  },
  {
    id: "sinan",
    name: "Mimar Sinan",
    icon: '<img src="assets/advisors/advisor-sinan.png" alt="Sinan">',
    title: "Baş Mimar",
    desc: "Saray ve Ulema etkileri %20 güçlenir",
    effect: "saray_ulema_boost_20"
  },
  {
    id: "semsi",
    name: "Şemsi Paşa",
    icon: '<img src="assets/advisors/advisor-semsi.png" alt="Şemsi">',
    title: "Saray Kâtibi",
    desc: "Sultan sabrı azalması %50 yavaşlar",
    effect: "sultan_sabir_slow_50"
  },
  {
    id: "hurrem",
    name: "Hürrem Haseki Sultan",
    icon: '<img src="assets/advisors/advisor-hurrem.png" alt="Hürrem">',
    title: "Has Kadın",
    desc: "Yeniçeri negatif etkileri %25 azalır",
    effect: "yeniceri_neg_reduce_25"
  }
];

// ── Arc tanımları ─────────────────────────────────────────────────
const ARCS = {
  venedik: ["venedik_1", "venedik_2", "venedik_3"],
  dogu_seferi: ["dogu_1", "dogu_2", "dogu_3"],
  rakip_devrilme: ["rakip_devrilme_1", "rakip_devrilme_2", "rakip_devrilme_3"]
};

// ── Başarımlar ────────────────────────────────────────────────────
// ── BAŞARIMLAR ────────────────────────────────────────────────────
// tier: bronze | silver | gold | platinum | secret
const ACHIEVEMENTS = [
  // ── BRONZ ──
  { id: "first_step",     tier:"bronze", icon:GAME_ICONS.first_step, name:"İlk Adım",             desc:"İlk Padişah Fermanı'nı yerine getir.",        check: s => (s.fermanDone||0) >= 1 },
  { id: "three_years",    tier:"bronze", icon:GAME_ICONS.three_years, name:"Üç Yıl Direniş",       desc:"İkinci Şans kullanmadan 3 yıl hayatta kal.",  check: s => s.year >= 3 && !s.scUsed },
  { id: "five_chars",     tier:"bronze", icon:GAME_ICONS.five_chars, name:"Saray Tanıdıkları",     desc:"Tek oyunda 12 farklı karakter gör.",           check: s => (s.seenCharacters||new Set()).size >= 12 },
  { id: "first_letter",   tier:"bronze", icon:GAME_ICONS.first_letter, name:"Sultan'dan Haber",      desc:"Tek oyunda Sultan'dan 2 mektup al.",          check: s => s.receivedLetters >= 2 },
  { id: "first_chance",   tier:"bronze", icon:GAME_ICONS.first_chance, name:"Kader Sınavı",          desc:"Tek oyunda 3 şans kartı oyna.",               check: s => s.chanceCardsPlayed >= 3 },
  { id: "first_death",    tier:"bronze", icon:GAME_ICONS.first_death, name:"İlk Son",               desc:"En az 2 yıl (48 karar) süren bir saltanatı bitir.", check: s => (s.cardsPlayed||0) >= 48 },
  { id: "item_user",      tier:"bronze", icon:GAME_ICONS.item_user, name:"Hazır Hazineci",        desc:"Tek oyunda 3 eşya kullan.",                   check: s => s.itemsUsed >= 3 },

  // ── GÜMÜŞ ──
  { id: "five_years",     tier:"silver", icon:GAME_ICONS.five_years, name:"Beş Yıl Sadrazam",     desc:"5 yıl hayatta kal ve en az 3 fermanı yerine getir.", check: s => s.year >= 5 && (s.fermanDone||0) >= 3 },
  { id: "balanced",       tier:"silver", icon:GAME_ICONS.balanced, name:"Denge Ustası",          desc:"4. yıldan sonra biten bir oyunda tüm güçler 40-65 arası.", check: s => s.year >= 4 && Object.values(s.stats).every(v=>v>=40&&v<=65) },
  { id: "hazine_guard",   tier:"silver", icon:GAME_ICONS.hazine_guard, name:"Hazine Bekçisi",        desc:"7 yıl boyunca hazine hiç 35'in altına düşmesin.", check: s => s.year >= 7 && s.minHazine >= 35 },
  { id: "saray_high",     tier:"silver", icon:GAME_ICONS.saray_high, name:"Sultan'ın Gözdesi",     desc:"Saray 90+'a çıksın ve 3. yıla ulaş.",        check: s => s.maxSaray >= 90 && s.year >= 3 },
  { id: "chain_complete", tier:"silver", icon:GAME_ICONS.chain_complete, name:"Kararın Yankısı",       desc:"Tek oyunda 3 zincirleme karar başlat.",       check: s => s.chainsCompleted >= 3 },
  { id: "traitor_found",  tier:"silver", icon:GAME_ICONS.traitor_found, name:"Haini Buldun",         desc:"Gizli haini tespit et (3+ soruştur).",       check: s => s.traitorInvestigated >= 3 },
  { id: "war_victory",    tier:"silver", icon:GAME_ICONS.war_victory, name:"Zafer Habercisi",       desc:"Tek saltanatta 2 seferden zaferle dön.",      check: s => (s.warWins||0) >= 2 },
  { id: "all_letters",    tier:"silver", icon:GAME_ICONS.all_letters, name:"Tüm Mektuplar",         desc:"Tek oyunda 4 sultan mektubunu al.",           check: s => s.receivedLetters >= 4 },

  // ── ALTIN ──
  { id: "ten_years",      tier:"gold",   icon:GAME_ICONS.ten_years, name:"On Yıl Sadrazam",     desc:"10 yıl hayatta kal.",                         check: s => s.year >= 10 },
  { id: "kanuni_ten",     tier:"gold",   icon:GAME_ICONS.kanuni_ten, name:"Kanunî'nin Mirası",    desc:"Kanuni ile 10 yıl hayatta kal.",              check: s => s.sultanId==="kanuni" && s.year>=10 },
  { id: "yavuz_eight",    tier:"gold",   icon:GAME_ICONS.yavuz_eight, name:"Yavuz'a Layık",        desc:"Yavuz ile 8 yıl hayatta kal.",               check: s => s.sultanId==="yavuz" && s.year>=8 },
  { id: "murad_treasure", tier:"gold",   icon:GAME_ICONS.murad_treasure, name:"Murad'ın Serveti",     desc:"III. Murad ile hazineyi 90+'a çıkar.",       check: s => s.sultanId==="murad3" && s.maxHazine>=90 },
  { id: "all_deaths",     tier:"gold",   icon:GAME_ICONS.all_deaths, name:"Her Şeyi Gördüm",      desc:"8 farklı ölüm sebebini yaşa.",               check: s => (s.deathCauses||[]).length >= 8 },
  { id: "curse_master",   tier:"gold",   icon:GAME_ICONS.curse_master, name:"Divanı Bölen",          desc:"Toplamda 5 kez Divan'ı böl (aynı zümreyi üst üste kayır).",               check: s => s.totalCurses >= 5 },
  { id: "chance_streak",  tier:"gold",   icon:GAME_ICONS.chance_streak, name:"Şans Tanrısı",          desc:"Arka arkaya 3 şans kartı kazan.",             check: s => s.chanceStreak >= 3 },
  { id: "no_curse",       tier:"silver", icon:GAME_ICONS.no_curse, name:"Adil Vezir",           desc:"Divan'ı hiç bölmeden 5 yıl hayatta kal.",   check: s => !s.cursedEver && s.year >= 5 },
  { id: "sabir_imtihani",tier:"platinum",icon:GAME_ICONS.sabir_imtihani, name:"Sabır İmtihanı",       desc:"15 yıl boyunca Divan'ı bölmeden hayatta kal.", check: s => !s.cursedEver && s.year>=15 },

  // ── PLATİN ──
  { id: "legend",         tier:"platinum", icon:GAME_ICONS.legend, name:"Efsane Sadrazam",     desc:"20 yıl hayatta kal.",                         check: s => s.year >= 20 },
  { id: "all_chars",      tier:"platinum", icon:GAME_ICONS.all_chars, name:"Osmanlı Ansiklopedisi",desc:"Tek oyunda 26 farklı karakter gör.",          check: s => (s.seenCharacters||new Set()).size >= 26 },
  { id: "no_low_stat",    tier:"platinum", icon:GAME_ICONS.no_low_stat, name:"Sıfır Kriz",          desc:"Hiçbir stat 15'in altına inmeden 10 yıl.",   check: s => s.year>=10 && s.minAnyStat>=15 },
  { id: "pasa_mode",      tier:"platinum", icon:GAME_ICONS.pasa_mode, name:"Paşadan Sultana",     desc:"Paşalık modunda Sadrazam ol ve 5 yıl devam et.", check: s => s.isPasaMode && s.pasaPromoted && s.year>=8 },
  { id: "item_collector", tier:"platinum", icon:GAME_ICONS.item_collector, name:"Koleksiyoncu",        desc:"Tek oyunda 5 farklı item topla.",             check: s => ((s.uniqueItemsCollected && s.uniqueItemsCollected.size) || 0) >= 5 },
  { id: "gizli_ustat",   tier:"platinum", icon:GAME_ICONS.gizli_ustat, name:"Gizli Üstat",          desc:"Tek oyunda 3 sır ortaya çıkar: Halkın Sevgisi, Casus Ağı, gizli hain, aynı gün dönen iki karar.", check: s => (s.secretsRevealed||0) >= 3 },

  // ── GİZLİ ──
  { id: "dip_first",      tier:"bronze",   icon:GAME_ICONS.diplomat, name:"Masada",              desc:"Bir yabancı muadille ilk kez görüş.",           check: s => (s.dipMet||0) >= 1 },
  { id: "dip_all",        tier:"gold",     icon:GAME_ICONS.diplomat, name:"Beş Başkent",         desc:"Beş muadilin hepsiyle görüş (oyunlar boyunca).", check: s => (s.dipMet||0) >= 5 },
  { id: "dip_two",        tier:"secret",   icon:GAME_ICONS.diplomat, name:"Ebedi Sulh",          desc:"Tek saltanatta iki antlaşma imzala.",            check: s => (s.dipTreaties||0) >= 2 },
  { id: "dip_refuse",     tier:"secret",   icon:GAME_ICONS.diplomat, name:"Kapı Dışarı",         desc:"Hasım bir devletin tehdit mektubunu üç kez geri çevir.", check: s => (s.dipRefused||0) >= 3 },
  { id: "memory_sharp",   tier:"silver",   icon:GAME_ICONS.first_letter, name:"Hafızası Kuvvetli",   desc:"Geçmiş kararlarını soran 8 soruya doğru cevap ver.", check: s => (s.memCorrect||0) >= 8 },
  { id: "oteki_reader",   tier:"silver",   icon:GAME_ICONS.rival_five, name:"Öteki Odayı Okuyan", desc:"Rakip Vezir'in gece kurduğu 5 tuzağı boz (oyunlar boyunca).", check: s => (s.otekiBeat||0) >= 5 },
  { id: "oteki_exile",    tier:"secret",   icon:GAME_ICONS.rival_five, name:"Sürgün",             desc:"Kanlı Ay gecesinde \"geri dönüş yok\" diyen Rakip Vezir'i Divan'da yen.", check: s => (s.otekiExile||0) >= 1 },
  { id: "rival_five",     tier:"secret",   icon:GAME_ICONS.rival_five, name:"Rakibin Rakibi",     desc:"Tek oyunda Rakip Vezir ile 8 kez yüzleş.",   check: s => (s.characterMemory?.["8-rakip-vezir"]?.left||0)+(s.characterMemory?.["8-rakip-vezir"]?.right||0) >= 8 },
  { id: "zimmet",         tier:"secret",   icon:GAME_ICONS.zimmet, name:"Zimmet Şüphelisi",    desc:"Zimmet suçuyla öl.",                          check: s => s.deathCause === "hazine_100" },
  { id: "valide_loyal",   tier:"secret",   icon:GAME_ICONS.valide_loyal, name:"Valide'nin Gözdesi",  desc:"Tek oyunda Valide Sultan'ın en az 5 isteğini, hiçbirini reddetmeden kabul et.", check: s => (s.characterMemory?.["5-valide-sultan"]?.left||0)===0 && (s.characterMemory?.["5-valide-sultan"]?.right||0)>=5 },
  { id: "diplomat",       tier:"secret",   icon:GAME_ICONS.diplomat, name:"Zekice Elçi",         desc:"Tek oyunda Yabancı Elçi ile 6+ kez müzakere yap.", check: s => (s.characterMemory?.["7-yabanci-elci"]?.left||0)+(s.characterMemory?.["7-yabanci-elci"]?.right||0) >= 6 },
  { id: "deli_dervis_right", tier:"secret", icon:GAME_ICONS.deli_dervis_right, name:"Kehanet Tuttu",      desc:"Tek oyunda Deli Derviş'le 3 kez karşılaş.",  check: s => (s.characterMemory?.["25-deli_dervis"]?.left||0)+(s.characterMemory?.["25-deli_dervis"]?.right||0) >= 3 },
];

// ── Rakip Vezir Dinamik Diyalog ──────────────────────────────────
const RAKIP_GUCLU = [
  "önünüzde eğildi, gözlerini kaçırdı.",
  "sizi selamlayıp hızla çekildi.",
  "söyleyeceklerini yarım bıraktı.",
  "çekinerek yaklaştı, sesiniz yükselince geriledi."
];
const RAKIP_ZAYIF = [
  "sizi umursamadan geçip gitti.",
  "gülümseyerek koltuğunuza yaslandı.",
  "sesini yükseltmekten çekinmedi.",
  "doğrudan gözlerinizin içine baktı."
];

function getRakipSuffix() {
  const avg = Object.values(stats).reduce((a,b)=>a+b,0)/4;
  const isEN = window.LANG === 'en';
  const prefix = isEN ? " — The Rival Vizier " : " — Rakip vezir ";
  if (avg >= 58) {
    const pool = (isEN && window.EN_RAKIP_GUCLU) ? window.EN_RAKIP_GUCLU : RAKIP_GUCLU;
    return prefix + pool[Math.floor(Math.random()*pool.length)];
  }
  if (avg <= 42) {
    const pool = (isEN && window.EN_RAKIP_ZAYIF) ? window.EN_RAKIP_ZAYIF : RAKIP_ZAYIF;
    return prefix + pool[Math.floor(Math.random()*pool.length)];
  }
  return "";
}

// ── Dönüm Noktası + Miras ────────────────────────────────────────
const DONUM_CHOICES = [
  { bar: "saray",    barLabel: "Saray ↑",   label: "Sarayı pekiştirdim",         desc: "Sultan'la bağları güçlendirdim, tahtı sağlamlaştırdım." },
  { bar: "yeniçeri", barLabel: "Ordu ↑",    label: "Orduyu güçlendirdim",         desc: "Yeniçerilerin sadakatini kazandım, sınırları korudum." },
  { bar: "ulema",    barLabel: "Ulema ↑",   label: "Dini otoriteyi destekledim",  desc: "Ulema ile barış içinde hükmettim, halkın güvenini aldım." },
  { bar: "hazine",   barLabel: "Hazine ↑",  label: "Hazineyi büyüttüm",           desc: "Devlet kasasını doldurdum, ticareti canlandırdım." }
];

let _donumNextCard = 80; // ~yıl 3 (24×3=72) civarı
let _donumShownThisGame = false; // ilk gösterim (eski tekil bayrak, geriye dönük uyumluluk için tutuluyor)
let _donumShownCount = 0;
const _donumMaxShows = 4;        // oyun başına en fazla 4 dönüm noktası (~yıl 3, 8, 13, 18)
const _donumRepeatGap = 120;     // her tekrar arası ~5 yıl (24×5)

// ── Eyalet Divanı — Dönüm Noktası'na paralel, kaydırılmış bir kaynak tahsis kararı ──
let _eyaletNextCard = 40;
let _eyaletShownCount = 0;
const _eyaletMaxShows = 4;
const _eyaletRepeatGap = 120;

// ── Ramazan içeriği — oyun-içi Hicri takvim Ramazan ayına girince bir kez ──
let _ramazanShownThisGame = false;

// ── Hanedan Hafızası — bir önceki oyunun ölüm hafızası, oyun başına 1 kez ──
let _golgeShownThisGame = false;
let _golgeThreshold = 5; // startGame()'de rastgele belirlenir, kartlar hep aynı sırada gelmesin

// ── Gizli Nitelikler — mevcut sessiz sayaçlara (factionFavors, traitorInvestigated)
//    dayalı, ekranda hiç gösterilmeyen eşiklerle açılan özel kartlar ──
let _halkSevgisiShownThisGame = false;
let _casusAgiShownThisGame = false;

// ── Sultan Mektupları — weight:1 olduğu için normal havuzdan hiç çıkmaz,
//    oyun başına birer kez, kart sayısına göre zamanlanmış olarak gelir.
//    Eşikler startGame()'de rastgele belirlenir (bkz. _mektupNThreshold) —
//    sabit sayı kullanılırsa kartlar her oyunda tam olarak aynı sırada gelir.
let _mektup1Shown = false, _mektup2Shown = false, _mektup3Shown = false, _mektup4Shown = false;
let _mektup1Threshold = 6, _mektup2Threshold = 15, _mektup3Threshold = 9, _mektup4Threshold = 25;
const NUX_MEKTUP1_AT = 22; // Ç-A (6 Aralık 2026) — kaçıncı kartta çıktığı testte ölçüldü (t_nuxy1.js)
let _mirasThreshold = 15;

// ── Eyalet Divanı Uzun Vadeli Hafıza — ihmal edilen eyalet çok sonra isyan eder ──
let _eyaletIsyanSchedule = []; // { provinceId, afterCardsPlayed }

// ── Eyalet İsyanı sonrası Padişah Ödülü/Öfkesi ──────────────────────
let _sultanFavorSchedule = []; // { afterCardsPlayed, provinceLabel } — nezaketle reddedilince, memnun kalırsa gecikmeli ödül
let _sultanFavorTurns = 0;     // >0 iken 4 ana güçte HİÇBİR negatif etki uygulanmaz (Padişah Ödülü'nde kazanılan tılsım)

// ── Savaş Sonucu — rastgele gecikme (2-10 kart), sonuç askeri güce bağlı ──
let _savasSonucSchedule = null; // { afterCardsPlayed } | null

function _savasChance() {
  const ordu = stats["yeniçeri"] ?? 50;
  let chance = (ordu - 25) / 60; // ordu 25 -> ~%0, ordu 85 -> ~%100
  if (activeFlags["kaptan_ally_ready"]) chance += 0.15; // Kaptan-ı Derya'nın donanma desteği
  if (_dipTreaty("habsburg")) chance += 0.15; // Sulhname (diplomasi)
  return Math.max(0.05, Math.min(0.92, chance)); // her zaman biraz şans/risk payı bırak
}
function rollSavasSonucu() { return Math.random() < _savasChance(); }

// Özel butonlu sürpriz kartlar için ortak kart yüzü (görsel, ad, metin; kaydırma kapalı, soruştur gizli)
function _setEasterBasics(c) {
  hideNegotiationPanel();
  const imgPath = "assets/characters/" + encodeURIComponent(c.character + ".jpg");
  cardImage.style.visibility = "hidden";
  const pre = new Image();
  pre.onload = () => { cardImage.src = imgPath; cardImage.style.visibility = ""; };
  pre.onerror = () => { cardImage.style.visibility = "hidden"; };
  pre.src = imgPath;
  const en = window.LANG === 'en';
  charName.textContent = (en && c.character_name_en) || c.character_name || "";
  cardText.textContent = (en && c.text_en) || c.text || "";
  _setCardChips(null);
  choiceLeft.style.opacity = "0"; choiceRight.style.opacity = "0";
  overlayL.style.opacity = "0"; overlayR.style.opacity = "0";
  card.classList.remove("letter-card", "negot-card", "pargali-ghost");
  card.classList.add("no-swipe");
  document.getElementById("investigate-btn")?.classList.add("hidden");
  document.getElementById("easter-action-btn")?.classList.add("hidden");
}
function _seferZarCard() {
  return { id: "sefer_zar_" + cardsPlayed, type: "easter", easter_type: "sefer_zar", character: "2-yeniceri",
    character_name: "Yeniçeri Ağası", character_name_en: "Janissary Commander",
    text: "Paşam, ordu batıdaki prensliğin kapısında. Yarın sabah saldırıyoruz. Kaderimiz Allah'ın elinde… yoksa sizin mührünüzde mi?",
    text_en: "My Pasha, the army stands at the gates of the western principality. We attack at dawn. Is our fate in God's hands… or under your seal?",
    stat_effect: null, _noCurse: true };
}
function _showSeferZar(c) {
  const en = window.LANG === 'en';
  card.classList.add("no-swipe", "has-easter-choices");
  let row = document.getElementById("easter-choice-row");
  if (!row) { row = document.createElement("div"); row.id = "easter-choice-row"; document.getElementById("card-bottom").appendChild(row); }
  row.classList.remove("hidden");
  let fired = false;
  const render = () => {
    const pct = Math.round(_savasChance() * 100), can = _kaderAvailable();
    row.innerHTML = `<button type="button" class="easter-choice left sz-free">${en ? "LEAVE IT TO FATE" : "KADERE BIRAK"}<small>%${pct}</small></button>` +
      (AKCE_SYSTEM_ENABLED ? `<button type="button" class="easter-choice right sz-seal"${can ? "" : " disabled"}>${en ? "SEAL OF FATE" : "KADER MÜHRÜ"}<small>${can ? `%100 · ${KADER_COST_WAR} ${AKCE_COIN_SVG}` : (en ? "used this year" : "bu yıl kullanıldı")}</small></button>` : "");
    row.querySelector(".sz-free").onclick = () => go(false);
    const sb = row.querySelector(".sz-seal");
    if (sb) sb.onclick = () => {
      if (fired || !_kaderAvailable()) return;
      if (getAkceBalance() < KADER_COST_WAR) { redirectToAkcePurchase(() => { if (!fired && currentCard === c) render(); }); return; }
      if (!_kaderPay(KADER_COST_WAR, "war")) { render(); return; }
      go(true);
    };
  };
  const go = (sealed) => {
    if (fired) return; fired = true;
    row.querySelectorAll("button").forEach(b => b.disabled = true);
    if (window.playButtonTap) playButtonTap();
    const won = sealed ? true : rollSavasSonucu();
    _savasSonucSchedule = null;
    const sonucCard = allCards.find(x => x.id === (won ? 'savaş_zafer' : 'savaş_yenilgi'));
    if (sonucCard) forcedQueue.unshift({ ...sonucCard, _sefer: won ? "win" : "loss", _sealed: sealed }); // kart gelince harita oku oynar
    if (sealed) _paidDone(); // sonuç belirlendi (advanceEasterCard hemen kaydeder)
    _an("sefer", { won: won ? 1 : 0, sealed: sealed ? 1 : 0 });
    setTimeout(() => { _hideEasterChoices(); card.classList.remove("no-swipe"); advanceEasterCard(c); }, 250);
  };
  render();
}

// ── 8 Ekim 2026 eklentilerinin saltanat durumu: tek yerden sıfırlanır / kaydedilir / yüklenir ──
let _lutufYear = 0;          // R3: Sultan'ın Lütfu'nun işlendiği yıl
let _fermanWatch = false;    // F2-A: bir sonraki ferman iki maddeli ("Sultan'ın gözü üzerinde")
let _fermanNoReroll = false; // F2-A: üst üste 3. başarısızlıktan sonraki fermanda değiştirme hakkı yok
let _fermanAfUsed = false;   // F2-D: Af arzuhali saltanat başına bir kez
let _sootheYear = 0, _sootheN = 0, _sootheCardId = null; // A2: kriz kartında yatıştırma (yılda 2)
function _v8Reset() { _boostYear = 0; _kaderYear = 0; _lutufYear = 0; _fermanWatch = false; _fermanNoReroll = false; _fermanAfUsed = false; _sootheYear = 0; _sootheN = 0; _sootheCardId = null; _emanet = null; _earnedNow = null; }
function _v8Save() { return { em: _emanet, k: _kaderYear, l: _lutufYear, fw: _fermanWatch, fn: _fermanNoReroll, fa: _fermanAfUsed, sy: _sootheYear, sn: _sootheN, sc: _sootheCardId, nx: _nuxGame ? 1 : 0, bt: _boostYear }; }
function _v8Load(o) {
  _v8Reset(); if (!o || typeof o !== "object") return;
  _emanet = _emanetClean(o.em);
  _kaderYear = +o.k || 0; _lutufYear = +o.l || 0; _fermanWatch = !!o.fw; _fermanNoReroll = !!o.fn; _fermanAfUsed = !!o.fa;
  _sootheYear = +o.sy || 0; _sootheN = +o.sn || 0; _sootheCardId = o.sc || null; _boostYear = +o.bt || 0;
  _nuxGame = !!o.nx; _nuxPromised = _nuxGame; _nuxFirstCardSent = true; // kayıttan dönüşte vaat/ölçüm tekrarlanmaz
}

// ── Sultan'ın Lütfu (R3-A, 8 Ekim 2026) ──────────────────────────────────
// 3., 6., 9.… yılın başında (Yıl Sonu'ndan hemen sonra, yeni fermandan önce) bir güç 40'ın altındaysa
// en düşük güç 70'e çekilir (100 değil: güçlerin çoğu 100'de de öldürür). Bedel 2 akçe (E-C, 10 Ekim 2026) YA DA ödüllü reklam.
// Akçe: tek adımda düşer + uygulanır. Reklam: ödül sinyalinde uygulanır (çift uygulanmaz); reklam sırasında
// sayfa yeniden yüklenirse kayıttan dönüşte sadrazam_lutuf_pending ile kurtarılır (15 dk, aynı kart).
const LUTUF_EVERY = 3, LUTUF_BELOW = 40, LUTUF_TO = 70, LUTUF_COST = 3, LUTUF_PENDING = "sadrazam_lutuf_pending";
const LUTUF_IMG = { saray: "saray", "yeniçeri": "ordu", ulema: "ulema", hazine: "hazine" };
const LUTUF_TXT = {
  saray: ["Saray seni gözden çıkarmak üzere. Sultan, bir hil'at ve fermanla itibarını yeniden yükseltmeye razı.", "The palace is about to cast you aside. The Sultan is willing to restore your standing with a robe of honour and a decree."],
  "yeniçeri": ["Ocağın kazanları boş. Sultan, has hazineden ulufe ve ziyafet göndermeye razı.", "The Janissary cauldrons are empty. The Sultan is willing to send pay and a feast from his privy purse."],
  ulema: ["Ulema sana sırt çevirdi. Sultan, medreselere yeni bir vakıf bağışlamaya razı.", "The ulema have turned their backs on you. The Sultan is willing to endow the madrasas anew."],
  hazine: ["Hazine dibe vurdu. Sultan, has hazineden bir kese göndermeye razı.", "The treasury has hit bottom. The Sultan is willing to send a purse from his privy treasury."],
};
function _lutufDue() { return year > 1 && year % LUTUF_EVERY === 0 && _lutufYear !== year; }
function _lutufLowest() { return Object.keys(LUTUF_IMG).reduce((a, k) => (stats[k] ?? 50) < (stats[a] ?? 50) ? k : a, "saray"); }
function _lutufApply(k, via) {
  if (_lutufYear === year && via !== "recover") return false;
  _lutufYear = year;
  try { localStorage.removeItem(LUTUF_PENDING); } catch (e) {}
  const from = Math.round(stats[k] ?? 50);
  if (from < LUTUF_TO) { stats[k] = LUTUF_TO; try { showStatDelta(k, LUTUF_TO - from); } catch (e) {} }
  updateStatUI();
  _an("lutuf", { k, via, from, year });
  try { saveGameState(); } catch (e) {}
  return true;
}
function _showLutuf(done) {
  if (isGameOver || !_lutufDue()) { done(); return; }
  const k = _lutufLowest();
  if ((stats[k] ?? 50) >= LUTUF_BELOW) { _lutufYear = year; done(); return; }
  const en = window.LANG === 'en', nm = _STAT_NAMES[k] ? _STAT_NAMES[k][en ? 1 : 0] : k;
  const ov = document.createElement("div"); ov.id = "lutuf-overlay"; ov.className = "info-panel-overlay";
  let finished = false, busy = false;
  const finish = () => { if (finished) return; finished = true; ov.classList.remove("on"); setTimeout(() => { ov.remove(); done(); }, 280); };
  const draw = () => {
    const from = Math.round(stats[k] ?? 50);
    ov.innerHTML = `<div class="ip-box lf-box">
      <div class="lf-k">${en ? `YEAR ${year} · THE SULTAN'S FAVOUR` : `${year}. YIL · SULTAN'IN LÜTFU`}</div>
      <div class="lf-img" style="background-image:url('assets/lutuf/lutuf-${LUTUF_IMG[k]}.jpg')"></div>
      <p class="lf-t">${LUTUF_TXT[k][en ? 1 : 0]}</p>
      <div class="lf-n">${nm.toLocaleUpperCase(en ? "en" : "tr")} ${from} → ${LUTUF_TO}</div>
      <div class="lf-b">${AKCE_SYSTEM_ENABLED ? `<button type="button" class="lf-akce">${LUTUF_COST} ${AKCE_COIN_SVG} ${en ? "AKCE" : "AKÇE"}</button>` : ""}<button type="button" class="lf-ad">${en ? "WATCH AD" : "REKLAM İZLE"}</button></div>
      <button type="button" class="lf-no">${en ? "Decline the favour" : "Lütfu geri çevir"}</button>
      <div class="lf-msg" aria-live="polite"></div></div>`;
    const msg = ov.querySelector(".lf-msg");
    const lock = (on) => { busy = on; ov.querySelectorAll("button").forEach(b => b.disabled = on); };
    const success = (via) => {
      if (!_lutufApply(k, via)) return;
      lock(true);
      try { Haptics.statPositive(); } catch (e) {}
      if (window.playSelectConfirm) playSelectConfirm();
      msg.textContent = en ? `${nm} rises to ${LUTUF_TO}.` : `${nm} ${LUTUF_TO}'e yükseldi.`;
      setTimeout(finish, 1400);
    };
    ov.querySelector(".lf-no").onclick = () => { if (busy) return; _lutufYear = year; _an("lutuf", { k, via: "declined", year }); finish(); };
    const ab = ov.querySelector(".lf-akce");
    if (ab) ab.onclick = () => {
      if (busy || _lutufYear === year) return;
      if (getAkceBalance() < LUTUF_COST) {
        ov.style.display = "none"; // Market bu pencerenin altında kalmasın
        redirectToAkcePurchase(() => { ov.style.display = ""; if (!finished) draw(); });
        return;
      }
      if (!spendAkce(LUTUF_COST)) { msg.textContent = en ? "Not enough akce." : "Akçe yetmiyor."; return; }
      updateAkceUI(); success("akce");
    };
    ov.querySelector(".lf-ad").onclick = () => {
      if (busy || _lutufYear === year) return;
      lock(true); msg.textContent = "";
      try { localStorage.setItem(LUTUF_PENDING, JSON.stringify({ cp: cardsPlayed, y: year, k, at: Date.now() })); } catch (e) {}
      RewardedAds.show(
        () => success("ad"),
        (why) => { try { localStorage.removeItem(LUTUF_PENDING); } catch (e) {} if (finished) return; lock(false); msg.textContent = why === "skipped" ? _adFailText(why, en) : (en ? "The ad could not be shown. Try again or use akce." : "Reklam gösterilemedi. Tekrar dene ya da akçeyle al."); },
        null,
        () => success("ad")
      );
    };
  };
  draw();
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  try { Haptics.letterArrival(); } catch (e) {}
}
// Kayıttan dönüşte: reklam izlenirken sayfa yeniden yüklendiyse lütfu uygula
function _lutufRecover(s) {
  let p = null; try { p = JSON.parse(localStorage.getItem(LUTUF_PENDING) || "null"); } catch (e) {}
  if (!p) return;
  try { localStorage.removeItem(LUTUF_PENDING); } catch (e) {}
  if (p.cp !== s.cardsPlayed || p.y !== s.year || !(Date.now() - (+p.at || 0) < 15 * 60 * 1000) || !LUTUF_IMG[p.k]) return;
  if (_lutufApply(p.k, "recover")) { const en = window.LANG === 'en'; setTimeout(() => { try { showItemToast(en ? "The Sultan's favour has arrived." : "Sultan'ın lütfu ulaştı."); } catch (e) {} }, 1200); }
}

// ── Bekleyen ödeme (8 Ekim 2026): akçe ödendi ama karar henüz uygulanmadı (Kader Mührü, yatıştırma).
// Kayıt yalnız güçleri saklar, ekrandaki kartı saklamaz: uygulama bu arada kapanırsa kayıttan dönüşte
// yeni kart gelir. O durumda akçe İADE edilir ve hak geri verilir (oyuncu asla boşuna ödemez).
const PAID_PENDING = "sadrazam_paid_pending";
function _paidPending(kind, cost) { try { localStorage.setItem(PAID_PENDING, JSON.stringify({ kind, cost, cp: cardsPlayed, y: year })); } catch (e) {} }
function _paidDone() { try { localStorage.removeItem(PAID_PENDING); } catch (e) {} }
function _paidRecover(s) {
  let p = null; try { p = JSON.parse(localStorage.getItem(PAID_PENDING) || "null"); } catch (e) {}
  _paidDone();
  if (!p || !(+p.cost > 0) || !s || p.y !== s.year) return;
  if (p.kind === "kader" && _kaderYear === p.y) _kaderYear = 0;
  if (p.kind === "soothe") { _sootheCardId = null; if (_sootheYear === p.y && _sootheN > 0) _sootheN--; }
  addAkce(+p.cost);
  _an("paid_refund", { kind: p.kind, cost: +p.cost });
  const en = window.LANG === 'en';
  setTimeout(() => { try { saveGameState(); showItemToast(en ? `Unused payment refunded: +${p.cost} akce.` : `Kullanılmayan ödeme iade edildi: +${p.cost} akçe.`); } catch (e) {} }, 0);
}

// ── Kader Mührü (R1-A, 8 Ekim 2026) ─────────────────────────────────────
// Şans kartında (yazı-tura, 2 akçe — E-C) ve sefer kararında (2 akçe) zaferi garanti eder. Yılda BİR kez
// (ikisi ortak). Akçe, sonuç belirlenmeden hemen önce TEK seferde düşer; düştükten sonra başarısız
// olabilecek hiçbir adım yoktur. Akçe yetmezse Market açılır, kapanınca aynı karara dönülür.
const KADER_COST_CHANCE = 3, KADER_COST_WAR = 3; // E-C (10 Ekim 2026): şans 1 → 2
let _kaderYear = 0; // Kader Mührü'nün kullanıldığı oyun yılı (kayıtta)
function _kaderAvailable() { return AKCE_SYSTEM_ENABLED && _kaderYear !== year; }
function _kaderPay(cost, kind) {
  if (!_kaderAvailable()) return false;
  if (!spendAkce(cost)) return false;
  _kaderYear = year;
  _paidPending("kader", cost);
  updateAkceUI();
  _an("kader_seal", { kind, cost, year });
  try { saveGameState(); } catch (e) {}
  return true;
}

function getDonumCard() {
  const isEN = window.LANG === 'en';
  return {
    id: "donum_noktasi_" + cardsPlayed,
    type: "easter",
    easter_type: "donum",
    character: "donum-noktasi",
    character_name: isEN ? "Turning Point" : "Dönüm Noktası",
    text: isEN
      ? "Years have passed. The Divan is listening. What you focused on in this era will live on in the words of historians."
      : "Yıllar geçti. Divan sizi dinliyor. Bu dönemde ne üzerine yoğunlaştığınız tarihçilerin dilinde yaşayacak.",
    button: null,
    stat_effect: null
  };
}

function getMirasCard() {
  const bar = localStorage.getItem("sadrazam_miras_bar");
  const label = localStorage.getItem("sadrazam_miras_label");
  if (!bar || !label) return null;
  const isEN = window.LANG === 'en';
  // EN label: ters çeviri tablosu (donum seçimindeki label → EN karşılığı)
  const EN_DONUM_LABEL_MAP = {
    "Sarayı pekiştirdim":          "I strengthened the Palace",
    "Orduyu güçlendirdim":         "I strengthened the Army",
    "Dini otoriteyi destekledim":  "I supported religious authority",
    "Hazineyi büyüttüm":           "I grew the Treasury"
  };
  const displayLabel = (isEN && EN_DONUM_LABEL_MAP[label]) ? EN_DONUM_LABEL_MAP[label] : label;
  return {
    id: "miras_kart",
    type: "easter",
    easter_type: "miras",
    character: "miras-habercisi",
    character_name: isEN ? "Legacy Herald" : "Miras Habercisi",
    text: isEN
      ? `Your legacy has found its place. "${displayLabel}" — that decision still echoes today.`
      : `Bıraktığın miras yerini buldu. "${displayLabel}" — bu karar bugün hâlâ yankılanıyor.`,
    button: isEN ? "WE ARE GRATEFUL" : "MİNNETTARIZ",
    stat_effect: () => {
      const delta = 15;
      stats[bar] = Math.min(95, (stats[bar] || 50) + delta);
      showStatDelta(bar, delta);
      updateStatUI();
      // Miras kullanıldı, bir daha çıkmasın
      localStorage.removeItem("sadrazam_miras_bar");
      localStorage.removeItem("sadrazam_miras_label");
    }
  };
}

// ── Hanedan Hafızası ────────────────────────────────────────────────
function getGolgeCard() {
  const archive = JSON.parse(localStorage.getItem("sadrazam_deaths") || "[]");
  if (!archive.length) return null;
  const lastYear = archive[0].year || 1;
  const isEN = window.LANG === 'en';
  let textTR, textEN;
  if (lastYear <= 3) {
    textTR = "Selefiniz bu makama oturalı çok olmamıştı. Divan'da hâlâ onun adı anılıyor — bir uyarı gibi.";
    textEN = "Your predecessor had barely settled into this seat. The Divan still whispers his name — like a warning.";
  } else if (lastYear <= 10) {
    textTR = `Selefiniz ${lastYear} yıl bu makamda kaldı. Onun gölgesi hâlâ Divan'ın duvarlarında.`;
    textEN = `Your predecessor held this seat for ${lastYear} years. His shadow still lingers on the Divan's walls.`;
  } else {
    textTR = `Selefiniz ${lastYear} yıl boyunca bu makamı taşıdı — nadir bir başarı. Onun mirasına layık olabilecek misiniz?`;
    textEN = `Your predecessor carried this seat for ${lastYear} years — a rare feat. Can you live up to his legacy?`;
  }
  return {
    id: "golge_selef_" + cardsPlayed,
    type: "easter",
    easter_type: "golge",
    character: "gecmisin-golgesi",
    character_name: isEN ? "The Shadow of the Past" : "Geçmişin Gölgesi",
    text: isEN ? textEN : textTR,
    button: isEN ? "I UNDERSTAND" : "ANLADIM",
    stat_effect: null
  };
}

// ── Gizli Nitelikler ────────────────────────────────────────────────
function getHalkSevgisiCard() {
  const isEN = window.LANG === 'en';
  return {
    id: "gizli_halk_sevgisi_" + cardsPlayed,
    type: "easter",
    easter_type: "gizli_nitelik",
    character: "carsinin-fisiltisi",
    character_name: isEN ? "Whispers of the Bazaar" : "Çarşının Fısıltısı",
    text: isEN
      ? "In the bazaar, they no longer speak your name in fear — they speak it with respect. Word of your fairness has spread beyond the palace walls."
      : "Çarşıda artık adınızı korkuyla değil, saygıyla anıyorlar. Adaletli olduğunuz haberi saray duvarlarını çoktan aştı.",
    button: isEN ? "THE PEOPLE REMEMBER" : "HALK UNUTMAZ",
    stat_effect: null
  };
}
function getCasusAgiCard() {
  const isEN = window.LANG === 'en';
  return {
    id: "gizli_casus_agi_" + cardsPlayed,
    type: "easter",
    easter_type: "gizli_nitelik",
    character: "golgedeki-gozler",
    character_name: isEN ? "Eyes in the Shadows" : "Gölgedeki Gözler",
    text: isEN
      ? "Without you asking, a sealed report appears on your desk each week now. Somewhere along the way, you built a network that sees what you cannot."
      : "Sen istemeden, masana her hafta mühürlü bir rapor bırakılıyor artık. Fark etmeden, senin göremediğini gören bir ağ kurmuşsun.",
    button: isEN ? "TRUST NO ONE, BUT WATCH" : "KİMSEYE GÜVENME, AMA İZLE",
    stat_effect: null
  };
}

// ── Eyalet Divanı Uzun Vadeli Hafıza ─────────────────────────────────
function getEyaletIsyanCard(provinceId) {
  const prov = PROVINCES.find(p => p.id === provinceId);
  if (!prov) return null;
  const isEN = window.LANG === 'en';
  const label = getProvinceLabel(prov);
  return {
    id: "eyalet_isyan_" + provinceId + "_" + cardsPlayed,
    type: "easter",
    easter_type: "eyalet_isyan",
    provinceId,
    character: "uzak-haber",
    character_name: isEN ? "Distant Report" : "Uzak Haber",
    text: isEN
      ? `Years of neglect have taken their toll. ${label} has risen in revolt — a debt from the past, now due.`
      : `Yıllarca süren ihmalin bedeli geldi. ${label} isyan bayrağını kaldırdı — geçmişten kalma bir borç, şimdi ödeniyor.`,
  };
}

// ── Eyalet İsyanı görsel sahnesi: İstanbul'dan hedefe göre ordu/donanma ──
// Harita üzerindeki (viewBox 300x400) konumlar — kara eyaletlerinde ara nokta
// hep karada, deniz eyaletlerinde hep denizde kalacak şekilde elle seçildi.
const EYALET_ISYAN_ISTANBUL = { x: 162, y: 188 };
const EYALET_ISYAN_ROUTES = {
  rumeli:  { wx: 105, wy: 160, x: 60,  y: 172 },
  anadolu: { wx: 171, wy: 204, x: 186, y: 228 },
  dogu:    { wx: 204, wy: 212, x: 246, y: 224 },
  misir:   { wx: 132, wy: 240, x: 120, y: 292 },
  akdeniz: { wx: 132, wy: 212, x: 99,  y: 240 },
};
const EYALET_ISYAN_JANISSARY_SYMBOLS =
  '<symbol id="ei-janissary" viewBox="0 0 20 34">' +
    '<ellipse cx="10" cy="9.5" rx="3.6" ry="2.6" fill="#e8dcc0"/>' +
    '<path d="M6.6 9 Q6 15 9 17.5 Q7.5 18.5 8.5 20 L11.5 20 Q12.5 18.5 11 17.5 Q14 15 13.4 9 Z" fill="#f2ead6"/>' +
    '<rect x="9.3" y="8.6" width="1.4" height="10.5" fill="#C9A227" opacity="0.85"/>' +
    '<circle cx="10" cy="22.5" r="2.1" fill="#caa373"/>' +
    '<path d="M6.5 24.5 Q10 22.5 13.5 24.5 L14.5 33 L5.5 33 Z" fill="#274b6b"/>' +
    '<path d="M8 25 L12 25 L11.6 33 L8.4 33 Z" fill="#1b344a" opacity="0.6"/>' +
    '<rect x="8.9" y="26" width="2.2" height="7" fill="#8a1f1f" opacity="0.85"/>' +
    '<line x1="4" y1="20" x2="16.5" y2="28.5" stroke="#3a2a18" stroke-width="1.3" stroke-linecap="round"/>' +
    '<rect x="3" y="18.7" width="3" height="1.6" rx="0.5" fill="#5c4a2e"/>' +
  '</symbol>' +
  '<symbol id="ei-flagbearer" viewBox="0 0 22 36">' +
    '<ellipse cx="11" cy="9.5" rx="3.6" ry="2.6" fill="#e8dcc0"/>' +
    '<path d="M7.6 9 Q7 15 10 17.5 Q8.5 18.5 9.5 20 L12.5 20 Q13.5 18.5 12 17.5 Q15 15 14.4 9 Z" fill="#f2ead6"/>' +
    '<rect x="10.3" y="8.6" width="1.4" height="10.5" fill="#C9A227" opacity="0.85"/>' +
    '<circle cx="11" cy="22.5" r="2.1" fill="#caa373"/>' +
    '<path d="M7.5 24.5 Q11 22.5 14.5 24.5 L15.5 33 L6.5 33 Z" fill="#8a1f1f"/>' +
    '<rect x="9.9" y="26" width="2.2" height="7" fill="#5c1414" opacity="0.85"/>' +
    '<line x1="12" y1="4" x2="12" y2="26" stroke="#5c4a2e" stroke-width="1.3"/>' +
    '<g class="ei-flag-wave" style="transform-origin:12px 4px">' +
      '<path d="M12 4 L21 6.5 L12 10.5 Z" fill="#8a1f1f" stroke="#C9A227" stroke-width="0.5"/>' +
      '<circle cx="16" cy="7.2" r="1" fill="#f2ead6"/>' +
    '</g>' +
  '</symbol>';
const EYALET_ISYAN_GALLEON_SYMBOL =
  '<symbol id="ei-galleon" viewBox="0 0 130 100">' +
    '<path d="M8 66 Q65 82 122 66 L112 80 Q65 92 18 80 Z" fill="#4a3420"/>' +
    '<path d="M14 66 Q65 78 116 66 L116 58 Q65 68 14 58 Z" fill="#6b4e2e"/>' +
    '<rect x="30" y="50" width="70" height="9" fill="#5c4326"/>' +
    '<rect x="34" y="60" width="6" height="4" fill="#2a1d10"/><rect x="46" y="61" width="6" height="4" fill="#2a1d10"/>' +
    '<rect x="58" y="62" width="6" height="4" fill="#2a1d10"/><rect x="70" y="61" width="6" height="4" fill="#2a1d10"/>' +
    '<rect x="82" y="60" width="6" height="4" fill="#2a1d10"/>' +
    '<path d="M96 52 Q112 50 122 66 Q110 60 96 58 Z" fill="#6b4e2e"/>' +
    '<path d="M8 66 Q4 68 10 72 L18 70 Z" fill="#3a2818"/>' +
    '<line x1="10" y1="66" x2="-6" y2="58" stroke="#5c4326" stroke-width="2.4"/>' +
    '<path d="M-6 58 L8 52 L8 62 Z" fill="#e8dcc0" opacity="0.9"/>' +
    '<line x1="40" y1="50" x2="40" y2="8" stroke="#5c4326" stroke-width="2.2"/>' +
    '<line x1="24" y1="20" x2="56" y2="20" stroke="#4a3420" stroke-width="1.6"/>' +
    '<path d="M25 20.5 L55 20.5 L50 34 L30 34 Z" fill="#efe6c8"/>' +
    '<line x1="29" y1="8" x2="51" y2="8" stroke="#4a3420" stroke-width="1.3"/>' +
    '<path d="M31 8.5 L49 8.5 L46 16 L34 16 Z" fill="#f4ecd6"/>' +
    '<line x1="70" y1="50" x2="70" y2="2" stroke="#5c4326" stroke-width="2.6"/>' +
    '<line x1="50" y1="16" x2="90" y2="16" stroke="#4a3420" stroke-width="1.8"/>' +
    '<path d="M51 16.5 L89 16.5 L83 33 L57 33 Z" fill="#efe6c8"/>' +
    '<line x1="56" y1="2" x2="84" y2="2" stroke="#4a3420" stroke-width="1.4"/>' +
    '<path d="M58 2.5 L82 2.5 L78 11 L62 11 Z" fill="#f4ecd6"/>' +
    '<g class="ei-flag-wave" style="transform-origin:70px 2px">' +
      '<path d="M70 2 L84 5 L70 9 Z" fill="#8a1f1f"/>' +
      '<circle cx="76" cy="5.2" r="1.2" fill="#f2ead6"/>' +
    '</g>' +
    '<line x1="96" y1="50" x2="96" y2="22" stroke="#5c4326" stroke-width="1.8"/>' +
    '<path d="M96 22 L110 28 L96 34 Z" fill="#efe6c8"/>' +
  '</symbol>';

function showEyaletIsyani(c) {
  const isEN = window.LANG === 'en';
  const prov = PROVINCES.find(p => p.id === c.provinceId);
  const isLand = (prov?.route || 'land') === 'land';
  const label = prov ? getProvinceLabel(prov) : '';
  const route = EYALET_ISYAN_ROUTES[c.provinceId] || { wx: 162, wy: 188, x: 162, y: 100 };

  const overlay = document.createElement('div');
  overlay.id = 'eyalet-isyan-overlay';
  overlay.innerHTML = `
    <div id="ei-box">
      <div class="ei-ornament">⚔</div>
      <div class="ei-title">${label.toUpperCase()} ${isEN ? 'REVOLT' : 'İSYANI'}</div>
      <div class="ei-divider"></div>
      <div class="ei-text">${c.text}</div>
      <div id="ei-stage-wrap">
        <div id="ei-stage">
          <img class="ei-mapbg" src="assets/characters/harita-overlay.jpg" alt="">
          <svg class="ei-overlay-svg" viewBox="0 0 300 400" preserveAspectRatio="none" id="ei-overlay-svg"></svg>
        </div>
      </div>
      <div id="ei-result"></div>
      <div id="ei-btns">
        <button id="ei-send-btn" class="ei-btn ei-primary">${isLand ? (isEN?'SEND THE ARMY':'ORDUYU GÖNDER') : (isEN?'SEND THE FLEET':'DONANMAYI GÖNDER')}</button>
        <button id="ei-ignore-btn" class="ei-btn ei-ghost">${isEN ? 'Ignore' : 'Görmezden Gel'}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  card.classList.add('no-swipe');

  const overlaySvg = document.getElementById('ei-overlay-svg');
  const sendBtn = document.getElementById('ei-send-btn');
  const ignoreBtn = document.getElementById('ei-ignore-btn');
  const resultEl = document.getElementById('ei-result');

  overlaySvg.innerHTML =
    '<defs>' + EYALET_ISYAN_JANISSARY_SYMBOLS + EYALET_ISYAN_GALLEON_SYMBOL +
      '<radialGradient id="ei-halo" cx="50%" cy="50%" r="50%">' +
        '<stop offset="0%" stop-color="#E8C84A" stop-opacity="0.55"/><stop offset="100%" stop-color="#E8C84A" stop-opacity="0"/>' +
      '</radialGradient>' +
    '</defs>' +
    '<circle cx="' + EYALET_ISYAN_ISTANBUL.x + '" cy="' + EYALET_ISYAN_ISTANBUL.y + '" r="5" fill="none" stroke="#E8C84A" stroke-width="1" opacity="0.55"/>' +
    '<circle cx="' + route.x + '" cy="' + route.y + '" r="7" fill="none" stroke="#E8C84A" stroke-width="1.6"/>' +
    '<g class="ei-unit-group ' + (isLand ? 'ei-land' : 'ei-sea') + '" id="ei-unit-group">' +
      '<circle r="' + (isLand ? 17 : 24) + '" fill="url(#ei-halo)"/>' +
      (isLand
        ? '<g transform="scale(0.16) translate(-10,-34)"><use href="#ei-janissary" x="-46" y="8" opacity="0.85" transform="scale(0.82)"/><use href="#ei-janissary" x="-14" y="10" opacity="0.9" transform="scale(0.88)"/><use href="#ei-janissary" x="20" y="9" opacity="0.85" transform="scale(0.82)"/>' +
          '<g class="ei-bob"><use href="#ei-flagbearer" x="-2" y="-6"/></g>' +
          '<use href="#ei-janissary" x="-30" y="-2" transform="scale(0.95)"/><use href="#ei-janissary" x="6" y="-3" transform="scale(0.95)"/>' +
          '<use href="#ei-janissary" x="-46" y="-10" opacity="0.85" transform="scale(0.8)"/><use href="#ei-janissary" x="20" y="-11" opacity="0.85" transform="scale(0.8)"/></g>'
        : '<g transform="scale(0.155) translate(-65,-50)"><g class="ei-bob-boat"><use href="#ei-galleon"/></g></g>') +
    '</g>' +
    '<circle class="ei-burst" cx="' + route.x + '" cy="' + route.y + '" r="20" fill="none" stroke="#E8C84A" stroke-width="3"/>';

  const styleEl = document.getElementById('ei-dyn-style') || (function () {
    const s = document.createElement('style'); s.id = 'ei-dyn-style'; document.head.appendChild(s); return s;
  })();
  styleEl.textContent =
    '@keyframes ei-travel-land { 0%{ transform: translate(' + EYALET_ISYAN_ISTANBUL.x + 'px,' + EYALET_ISYAN_ISTANBUL.y + 'px) scale(0.9);} ' +
    '55%{ transform: translate(' + route.wx + 'px,' + route.wy + 'px) scale(1);} ' +
    '100%{ transform: translate(' + route.x + 'px,' + route.y + 'px) scale(1.05);} }' +
    '@keyframes ei-travel-sea { 0%{ transform: translate(' + EYALET_ISYAN_ISTANBUL.x + 'px,' + EYALET_ISYAN_ISTANBUL.y + 'px) rotate(-2deg);} ' +
    '55%{ transform: translate(' + route.wx + 'px,' + route.wy + 'px) rotate(2deg);} ' +
    '100%{ transform: translate(' + route.x + 'px,' + route.y + 'px) rotate(0deg);} }';

  let resolved = false;

  function closeAndAdvance() {
    overlay.remove();
    card.classList.remove('no-swipe');
    advanceEasterCard(c);
  }

  ignoreBtn.onclick = () => {
    if (resolved) return;
    resolved = true;
    sendBtn.disabled = true; ignoreBtn.disabled = true;
    stats["yeniçeri"] = Math.max(0, (stats["yeniçeri"] || 50) - 5);
    showStatDelta("yeniçeri", -5);
    if (Math.random() < 0.5) {
      stats["hazine"] = Math.max(0, (stats["hazine"] || 50) - 6);
      showStatDelta("hazine", -6);
    }
    updateProvince(c.provinceId, -15); // sadakat düşük kalır, isyan bastırılmadı
    updateStatUI();
    resultEl.classList.add('show');
    resultEl.innerHTML = `<b>${isEN ? 'You looked away.' : 'Görmezden geldiniz.'}</b><br>${isEN ? 'The revolt continues — the army resents your inaction.' : 'İsyan sürüyor — ordu bu hareketsizlikten rahatsız.'}`;
    setTimeout(closeAndAdvance, 1400);
  };

  sendBtn.onclick = () => {
    if (resolved) return;
    resolved = true;
    sendBtn.disabled = true; ignoreBtn.disabled = true;
    const unitEl = document.getElementById('ei-unit-group');
    const burstEl = overlaySvg.querySelector('.ei-burst');
    unitEl.style.animation = (isLand ? 'ei-travel-land 2.6s cubic-bezier(0.45,0,0.55,1) forwards' : 'ei-travel-sea 3s cubic-bezier(0.4,0,0.6,1) forwards');
    unitEl.style.opacity = '1';
    const duration = isLand ? 2600 : 3000;
    setTimeout(() => { burstEl.classList.add('go'); }, duration - 300);
    setTimeout(() => {
      const won = rollSavasSonucu();
      if (won) {
        updateProvince(c.provinceId, 45);
        stats["yeniçeri"] = Math.max(0, (stats["yeniçeri"] || 50) - 6);
        showStatDelta("yeniçeri", -6);
        stats["hazine"] = Math.min(100, (stats["hazine"] || 50) + 8);
        showStatDelta("hazine", 8);
        updateStatUI();
        resultEl.classList.add('show');
        resultEl.innerHTML = `<b>${isEN ? 'The revolt was crushed!' : 'İsyan bastırıldı!'}</b><br>${isEN ? 'Loyalty restored, spoils fill the treasury.' : 'Sadakat geri kazanıldı, ganimet hazineye aktı.'}`;
        setTimeout(() => {
          overlay.remove();
          card.classList.remove('no-swipe');
          showSultanOdulu(c, label);
        }, 1500);
      } else {
        updateProvince(c.provinceId, -20);
        stats["yeniçeri"] = Math.max(0, (stats["yeniçeri"] || 50) - 10);
        showStatDelta("yeniçeri", -10);
        stats["hazine"] = Math.max(0, (stats["hazine"] || 50) - 12);
        showStatDelta("hazine", -12);
        sultanSabir = Math.max(0, sultanSabir - 3);
        updateStatUI();
        resultEl.classList.add('show');
        resultEl.innerHTML = `<b>${isEN ? 'The revolt could not be crushed.' : 'İsyan bastırılamadı.'}</b><br>${isEN ? 'Troops and treasury were lost in vain.' : 'Asker ve hazine boşuna harcandı.'}`;
        setTimeout(closeAndAdvance, 1600);
      }
    }, duration + 400);
  };
}

// ── Padişah Ödülü — isyan bastırılınca çıkan kabul/ret kararı ──────
function showSultanOdulu(c, provinceLabel) {
  const isEN = window.LANG === 'en';
  const overlay = document.createElement('div');
  overlay.id = 'sultan-odulu-overlay';
  overlay.innerHTML = `
    <div id="so-box">
      <div class="so-ornament">☾</div>
      <div class="so-title">${isEN ? 'THE SULTAN\'S GRATITUDE' : 'PADİŞAHIN LÜTFU'}</div>
      <div class="so-divider"></div>
      <div class="so-text">${isEN
        ? `The Sultan has heard of your victory in ${provinceLabel} and wishes to reward you.`
        : `Padişah, ${provinceLabel}'deki zaferinizi duydu ve sizi ödüllendirmek istiyor.`}</div>
      <div id="so-result"></div>
      <div id="so-btns">
        <button id="so-accept-btn" class="ei-btn ei-primary">${isEN ? 'ACCEPT' : 'KABUL ET'}</button>
        <button id="so-decline-btn" class="ei-btn ei-ghost">${isEN ? 'Politely decline' : 'Nezaketle Reddet'}</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  card.classList.add('no-swipe');

  const resultEl = document.getElementById('so-result');
  const acceptBtn = document.getElementById('so-accept-btn');
  const declineBtn = document.getElementById('so-decline-btn');
  let resolved = false;

  function finish(html, delay) {
    resultEl.classList.add('show');
    resultEl.innerHTML = html;
    setTimeout(() => {
      overlay.remove();
      card.classList.remove('no-swipe');
      advanceEasterCard(c);
    }, delay);
  }

  acceptBtn.onclick = () => {
    if (resolved) return;
    resolved = true;
    acceptBtn.disabled = true; declineBtn.disabled = true;
    if (Math.random() < 0.5) {
      const notHeld = Object.keys(ITEMS).filter(id => !playerItems.includes(id));
      const pick = notHeld.length ? notHeld[Math.floor(Math.random() * notHeld.length)] : Object.keys(ITEMS)[Math.floor(Math.random()*Object.keys(ITEMS).length)];
      gainItem(pick);
      finish(`<b>${isEN ? 'A gift arrives.' : 'Bir hediye geldi.'}</b><br>${isEN ? 'The Sultan grants you a rare item.' : 'Padişah size nadir bir eşya bahşetti.'}`, 1600);
    } else {
      _sultanFavorTurns = 3;
      finish(`<b>${isEN ? 'Imperial protection granted.' : 'Padişahın koruması üzerinizde.'}</b><br>${isEN ? 'For the next 3 decisions, none of your powers can fall.' : 'Önümüzdeki 3 karar boyunca hiçbir gücünüz düşmeyecek.'}`, 1800);
    }
  };

  declineBtn.onclick = () => {
    if (resolved) return;
    resolved = true;
    acceptBtn.disabled = true; declineBtn.disabled = true;
    if (Math.random() < 0.55) {
      _sultanFavorSchedule.push({ afterCardsPlayed: cardsPlayed + 10, provinceLabel });
      finish(`<b>${isEN ? 'A quiet nod.' : 'Sessiz bir baş işareti.'}</b><br>${isEN ? 'The Sultan seems to respect your humility. Perhaps this will be remembered.' : 'Padişah alçakgönüllülüğünüze saygı duymuş gibi. Belki bu unutulmaz.'}`, 1700);
    } else {
      const keys = ["saray", "yeniçeri", "ulema", "hazine"];
      const stat = keys[Math.floor(Math.random() * keys.length)];
      const before = stats[stat] ?? 50;
      stats[stat] = Math.max(5, Math.round(before * 0.8));
      showStatDelta(stat, stats[stat] - before);
      updateStatUI();
      const statLabelMap = { saray: isEN?'Palace':'Saray', "yeniçeri": isEN?'Army':'Yeniçeri', ulema: isEN?'Ulema':'Ulema', hazine: isEN?'Treasury':'Hazine' };
      finish(`<b>${isEN ? 'The Sultan is displeased.' : 'Padişah gücenmiş görünüyor.'}</b><br>${isEN
        ? `He saw your refusal as an insult — since ${provinceLabel}, ${statLabelMap[stat]} strength has suffered.`
        : `Reddinizi bir hakaret olarak gördü — ${provinceLabel} meselesinden beri ${statLabelMap[stat]} gücünüz bu yüzden zayıfladı.`}`, 1900);
    }
  };
}

// ── Padişah'ın gecikmeli ödülü — nezaketle reddedilip memnun kalınınca ──
function getSultanFavorCard(provinceLabel) {
  const isEN = window.LANG === 'en';
  return {
    id: "sultan_favor_" + cardsPlayed,
    type: "easter",
    easter_type: "sultan_favor",
    character: "uzak-haber",
    character_name: isEN ? "Distant Report" : "Uzak Haber",
    text: isEN
      ? `The Sultan has not forgotten the humility you showed after ${provinceLabel}. A gesture of favor arrives.`
      : `Padişah, ${provinceLabel} meselesinden sonra gösterdiğiniz alçakgönüllülüğü unutmamış. Bir lütuf ulaştı.`,
    button: isEN ? "Very well" : "Pekâlâ",
    stat_effect: () => {
      ["saray", "yeniçeri", "ulema", "hazine"].forEach(k => {
        stats[k] = Math.min(100, (stats[k] || 50) + 12);
        showStatDelta(k, 12);
      });
      updateStatUI();
    }
  };
}

// ── Easter Egg Sabit Verileri ─────────────────────────────────────

const KEHANET_TEXTS = [
  "Bu şehir bir gün müzeye dönecek, Paşam.",
  "Boğaz bir gün Rus gemilerine açılacak.",
  "Yeniçeriler bir gün kendi elleriyle sona erdirilecek.",
  "Bu minarelerden hoparlörle ezan okunacak.",
  "İnsanlar bir gün ceplerinde dünya taşıyacak.",
  "Bu sarayın kapıları düşmana değil, ziyaretçiye açılacak.",
  "Osmanlı toprakları küçülecek küçülecek...",
  "Bir gün padişah olmayacak, Paşam.",
  "Anadolu'da Türkçe konuşulacak ama alfabe değişecek.",
  "Denizlerden geçen gemiler bir gün dumansız olacak.",
  "Bu savaşlar müzelerde cam arkasında sergilenecek.",
  "Her şey görüntüyle aktarılacak — haber, müzik, şiir hepsi.",
  "Halifenin makamı kaldırılacak.",
  "Bu imparatorluğun torunları cumhuriyet kuracak.",
  "Bir gün insanlar gökyüzünde metal kuşlarla seyahat edecek."
];
let _kehanetIdx = 0;
function getKehanetCard() {
  const isEN = window.LANG === 'en';
  const pool = (isEN && window.EN_KEHANET_TEXTS) ? window.EN_KEHANET_TEXTS : KEHANET_TEXTS;
  const text = pool[_kehanetIdx % pool.length];
  _kehanetIdx++;
  return {
    id: "easter_kehanet_" + _kehanetIdx,
    type: "easter",
    easter_type: "kehanet",
    character: "25-deli_dervis",
    character_name: isEN ? "Mad Dervish" : "Deli Derviş",
    text,
    button: isEN ? "BEGONE, MADMAN!" : "YIKIL ZINNIK!",
    stat_effect: null
  };
}

// ── Tarihsel Figür Kartları ───────────────────────────────────────
const BARBAROS_TEXTS = [
  "Venedik'i dört bir yandan sardım, Paşam. Doğu Akdeniz artık bizim. Batılılar haritayı değiştiremiyor.",
  "Preveze'de karşımda seksen iki gemi vardı. Şimdi hangisi nerede? Ben hâlâ buradayım.",
  "Korsanlık mı dediniz? Osmanlı amiraline 'korsan' diyene kılıcımı yollardım eskiden. Şimdi gülüp geçiyorum.",
  "Fransa ittifakı bazen işe yarar ama rüzgâr döner. Denizde bunu öğrendim, size de öğretirim.",
  "Denizcileri kara askeriyle karıştırma sakın. Birinin işi plan yapmak, benimki plan bozmak.",
  "Cerbe, Preveze, Tunus — her zafer bir sonrakine kapı açar. Durmak yok, Paşam.",
  "Doğu kıyılarını ihmal ettiniz. Bu hata bedelini öder. Deniz af etmez.",
  "Gemilerim için kereste lazım. Yeniçerilere sormayın, orman onların işi değil. Ben bilirim nerede bulunur."
];
let _barbarosIdx = 0;
function getBarbarosCard() {
  const isEN = window.LANG === 'en';
  const pool = (isEN && window.EN_BARBAROS_TEXTS) ? window.EN_BARBAROS_TEXTS : BARBAROS_TEXTS;
  const text = pool[_barbarosIdx % pool.length];
  _barbarosIdx++;
  return { id:"easter_barbaros_"+_barbarosIdx, type:"easter", easter_type:"tarihsel",
    character:"barbaros-hayreddin",
    character_name: isEN ? "Barbarossa Hayreddin Pasha" : "Barbaros Hayreddin Paşa",
    text, button: isEN ? "WELL SAID, ADMIRAL!" : "EYVALLAH REİS", stat_effect:null };
}

const LEONARDO_TEXTS = [
  "Köprü teklifimi III. Bayezid kabul etmedi. Ben hâlâ beklemedeyim. İstanbul'un üzerinde bir köprü şart.",
  "Sizin tüfekleriniz ilginç, Paşam. Mekanizmayı inceleyebilir miyim? Floransa'da bunu kimse görmedi.",
  "Osmanlı minyatürcüleri perspektif kullanmıyor. Ben buna başka bir açıdan bakıyorum — kelimenin tam anlamıyla.",
  "Uçan bir makine tasarladım. Batılılar güldü. Siz de gülün. Ama beş yüz yıl sonra anlayacaksınız.",
  "Su kanallarınız mükemmel, ama pompa sistemi eski. İzin verirseniz sadece bir-iki not alayım.",
  "Atölye açmak istiyorum İstanbul'da, Topkapı yakınları ideal. Işık iyi, ilham çok.",
  "Floransalı Osmanlı'ya çalışır mı diye sordular. 'Emeğin dini yoktur' dedim. Hem de Latince.",
  "Şu gece gökyüzü net. Yıldızlarınızı çiziyorum. Bilim mezhep tanımaz, Paşam."
];
let _leonardoIdx = 0;
function getLeonardoCard() {
  const isEN = window.LANG === 'en';
  const pool = (isEN && window.EN_LEONARDO_TEXTS) ? window.EN_LEONARDO_TEXTS : LEONARDO_TEXTS;
  const text = pool[_leonardoIdx % pool.length];
  _leonardoIdx++;
  return { id:"easter_leonardo_"+_leonardoIdx, type:"easter", easter_type:"tarihsel",
    character:"leonardo-davinci", character_name:"Leonardo da Vinci",
    text, button: isEN ? "WELL DONE, LEO!" : "ALA LEO!", stat_effect:null };
}

// Mahidevran kaldırıldı

const HALIT_TEXTS = [
  "Sadrazam, Hürrem bugün üç mektup gönderdi. Üçü de senin aleyhine. Şaşırma.",
  "Ben Halit Ergenç değilim. Halit Ergenç beni oynuyor. İnce fark ama önemli, Sadrazam.",
  "İbrahim'e de güvendim. Sonunu biliyorsun. Seninle benzerlik hissediyorum — bu iyi değil.",
  "Harem'de yine bir şeyler oluyor. Her zaman bir şeyler oluyor. Artık şaşırmıyorum.",
  "Şehzade Mustafa seninle görüşmek istiyordu. Müsait değildi. Artık hiç müsait olmayacak.",
  "Muhteşem Yüzyıl'da beni yanlış gösterdiler. Hürrem o kadar da güçlü değildi. Yüzde seksendir diyelim.",
  "Set'te yönetmen 'Daha dramatik!' diye bağırırdı. Şimdi sen sakin duruyorsun. İkimiz de yanlış yerdeyiz.",
  "Osmanlı'yı omzumda taşıdım. Dizide de, tarihte de. İkisi de ağırdı ama dizi daha uzun sürdü."
];
let _halitIdx = 0;
function getHalitCard() {
  const isEN = window.LANG === 'en';
  const pool = (isEN && window.EN_HALIT_TEXTS) ? window.EN_HALIT_TEXTS : HALIT_TEXTS;
  const text = pool[_halitIdx % pool.length];
  _halitIdx++;
  return { id:"easter_halit_"+_halitIdx, type:"easter", easter_type:"tarihsel",
    character:"halit-ergenc", character_name:"Kanuni Sultan Süleyman",
    text, button: isEN ? "MAGNIFICENT!" : "MUHTEŞEM!", stat_effect:null };
}

// ── Felaket / Mucize Kartları ─────────────────────────────────────
const FELAKET_TEXTS = [
  // Mevcut 5
  "Doğu'dan korkunç haberler geldi — veba, kıtlık ve isyan, hepsi aynı anda.",
  "Saray yangını, hazine kayıpları, yeniçeri huzursuzluğu. Tanrı bu devleti sınamaktadır.",
  "Deprem Konstantiniyye'yi sarstı. Her şey bir anda değişti.",
  "Düşman saldırısı, salgın ve sel felaketi birlikte geldi. Divan dağıldı.",
  "Hazine yağmalandı, surlar çatladı, ulema kriz ilan etti. Kaçış yok.",
  // Yeni 7
  "Büyük İstanbul depremi. Yüzlerce yapı yıkıldı, halk sokaklara döküldü. Her şey bir anda değişti.",
  "Çarşı yangını gecenin karanlığında başladı, sabaha dek durdurulamadı. Yüzlerce esnaf mahvoldu.",
  "Nil'den gelen kuraklık haberleri Mısır'ı yutacak. Hazine akışı tehlikede.",
  "Doğu sınırından büyük göç dalgası geliyor. Şehirler dolup taşıyor, halk ayakta.",
  "Osmanlı filosunun yarısı fırtınada kayboldu. Akdeniz kontrolü sarsıldı.",
  "Sarayda suikast girişimi önlendi — ama fail belli değil. Herkes herkesten şüpheleniyor.",
  "Veba ve kıtlık aynı anda iki vilayeti vurdu. Kaçacak hiçbir şey kalmadı."
];
const MUCIZE_TEXTS = [
  "Beklenmedik bir zafer haberi. İmparatorluk nefes aldı, her şey yoluna girdi.",
  "Hazineden kayıp altınlar bulundu, ordu sadakatini yeniledi, ulema şükür duasına durdu.",
  "Sultan fermanıyla tüm anlaşmazlıklar çözüldü. Osmanlı yeniden güçlendi.",
  "Yüzyılın en büyük hasat haberi. Bereket her tarafa yayıldı.",
  "Düşman geri çekildi, ticaret canlandı, sarayda barış hâkim oldu."
];
let _felaketIdx = 0, _mucizeIdx = 0;
function getFelaketCard() {
  const isEN = window.LANG === 'en';
  const pool = (isEN && window.EN_FELAKET_TEXTS) ? window.EN_FELAKET_TEXTS : FELAKET_TEXTS;
  const text = pool[_felaketIdx % pool.length]; _felaketIdx++;
  return { id:"felaket_"+_felaketIdx, type:"easter", easter_type:"felaket",
    character:"kader-felaket", character_name: isEN ? "Fate" : "Kader",
    text, button: isEN ? "SO BE IT" : "PEKÂLÂ", stat_effect: () => {
      for (const s of Object.keys(stats)) {
        const delta = -Math.round(stats[s] * 0.30);
        stats[s] = Math.max(5, stats[s] + delta);
        showStatDelta(s, delta);
      }
      updateStatUI();
    }
  };
}
function getMucizeCard() {
  const isEN = window.LANG === 'en';
  const pool = (isEN && window.EN_MUCIZE_TEXTS) ? window.EN_MUCIZE_TEXTS : MUCIZE_TEXTS;
  const text = pool[_mucizeIdx % pool.length]; _mucizeIdx++;
  return { id:"mucize_"+_mucizeIdx, type:"easter", easter_type:"mucize",
    character:"kader-mucize", character_name: isEN ? "Fate" : "Kader",
    text, button: isEN ? "SO BE IT" : "PEKÂLÂ", stat_effect: () => {
      for (const s of Object.keys(stats)) {
        const delta = Math.round(stats[s] * 0.30);
        stats[s] = Math.min(95, stats[s] + delta);
        showStatDelta(s, delta);
      }
      updateStatUI();
    }
  };
}

// ── Zaman Yolcusu ────────────────────────────────────────────────
// ── Fısıltı Karakteri ────────────────────────────────────────────
const FISILDAYAN_TEXTS = [
  "Yarın birisi sizi Sultan'a şikâyet edecek. Dikkatli olun, Paşam.",
  "Hazinede bir şeyler eksik. Kimse görmüyor, ama ben görüyorum.",
  "Divan'da bir hain var. Henüz kim olduğunu bilmiyorum ama yakında anlayacaksınız.",
  "Bu gece sarayda kimseye güvenmeyin. Sadece kendiniize.",
  "Bir sonraki kararınız her şeyi değiştirebilir. Sabırsızlanmayın.",
  "Yeniçeriler memnun değil. Bunu yüzünüze söyleyen olmaz ama kulak verin.",
  "Sultan geceleri sizin hakkınızda konuşuyor. Hayırlısı olsun."
];
let _fisildayanIdx = 0;
let _easterFisildayanNext = 110;

function getFisildayanCard() {
  const isEN = window.LANG === 'en';
  const pool = (isEN && window.EN_FISILDAYAN_TEXTS) ? window.EN_FISILDAYAN_TEXTS : FISILDAYAN_TEXTS;
  const text = pool[_fisildayanIdx % pool.length];
  _fisildayanIdx++;
  return { id:"fisildayan_"+_fisildayanIdx, type:"easter", easter_type:"fisildayan",
    character:"fisildayan", character_name:"???",
    text, button:"...", stat_effect: null };
}

const ZAMAN_TEXTS = [
  "Paşam, insanlar cebinde bir şey taşıyor — telefon diyorlar. Tüm kütüphane içinde. Ama 'selam nasılsın' mesajına iki günde cevap veriyorlar.",
  "Bir hastalık çıktı, tüm dünya evine kapandı. İki yıl. Veba bu kadar bile yapamamıştı. Üstelik ekmek maya stokları tükendi önce.",
  "Yapay zeka icat ettiler. Şiir yazıyor, resim çiziyor, sadrazam bile olabilir. Sizi tehdit etmesini istedim ama reddetti, 'etik kaygılarım var' dedi.",
  "Paşam, bir adam 'influencer' oluyor — yani hiçbir şey yapmadan güzel görünerek para kazanıyor. Divan'da neden böyle bir kadro yok anlamıyorum.",
  "Kripto para denen görünmez altın icat ettiler. Değeri bir gecede yarıya indi. İnsanlar yine de aldı. Hazinedar olsaydınız ağlardınız.",
  "Uzaya tur satılıyor Paşam. Padişah değil, sıradan zengin gidiyor. Yedi kat semaya çıkıyorlar, sonra dönüyorlar ve bunu herkese anlatıyorlar.",
  "Sosyal medya var, milyonlar birbirine bakıyor. Bir kedi videosu Divan fermanından daha fazla insan görüyor. Kedi ünlü, sizin adınızı bilmiyor.",
  "İnsanlar telefona bakarak yürüyor, direğe çarpıyor, nehre düşüyor. Kimse durmuyor çünkü herkes telefona bakıyor. Şehir böyle işliyor.",
  "Paşam, seçimler var — her vatandaş oy kullanıyor. Siz de Divan'da böyle yapmayı düşündünüz mü? Neyse, tavsiye etmiyorum.",
  "Bir adam internette 'benim günlük rutinom' diye video çekiyor — sabah kahvesi, spor, öğle yemeği. Bunu milyonlar izliyor. Ben de izledim, itiraf ediyorum.",
  "Otonom araçlar icat ettiler Paşam. Arabalar kendi kendine gidiyor. Sürücü içinde uyuyor. Atlı haberci diyeceksiniz, evet, o da uyuyordu aslında.",
  "Bir adam Mars'a yerleşmek istiyor. Mars. İstanbul'da daire bulamadığı için değil, orada buluyor demek ki.",
  "Paşam, 'podcast' denen şey var. Birisi konuşuyor, milyonlar kulaklıkla dinliyor. Ben de Seyahatname'yi okusaydım podcast yapardım.",
  "Online alışveriş var — her şey eve geliyor. Çarşı neredeyse kapandı. Bakkal yıkıldı. Hazinedar mı olacaksınız, düşünün.",
  "Bir uygulama var, yüzünüzü çekip 30 yıl sonrasını gösteriyor. Herkes baktı, herkes üzüldü. Paşam sizin de bakmanızı önermiyorum.",
  "İnsanlar artık 'burnout' oluyorlar — çok çalışmaktan bitiyorlar. Divan'da bu kavram yoktur, burada ya çalışırsınız ya idam edilirsiniz.",
  "Bir kutu oyunu var, 'Catan' diyorlar — kaynak topluyorsunuz, yol kuruyorsunuz. Osmanlı aynısını gerçekte yaptı, üstelik sürüm 1.0'dı.",
  "Filistin'de hâlâ savaş var. Osmanlı zamanında da vardı. Bazı şeyler değişmiyor Paşam.",
  "Yapay zeka resim çiziyor. Bir ressam 'beni kopyaladılar' diye mahkemeye verdi. Mahkeme anlamadı. Cellat'a sorsaydılar daha pratik çözerdi.",
  "Paşam, 'influencer'lar artık siyaset yapıyor. Takipçileri var, programları var, saçları var. Bizim Divan'dan tek farkı saçları."
];

// Shuffle yardımcısı — Fisher-Yates
function _shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let _zamanShuffled = [];
let _zamanIdx = 0;

function _initZamanShuffle() {
  _zamanShuffled = _shuffleArray(ZAMAN_TEXTS);
  _zamanIdx = 0;
}

function getZamanCard() {
  const isEN = window.LANG === 'en';
  const srcTexts = (isEN && window.EN_ZAMAN_TEXTS) ? window.EN_ZAMAN_TEXTS : ZAMAN_TEXTS;
  if (_zamanIdx >= _zamanShuffled.length) {
    // Tüm cümleler bitti — yeniden karıştır (ilk eleman son kullanılandan farklı olsun)
    const last = _zamanShuffled[_zamanShuffled.length - 1];
    _zamanShuffled = _shuffleArray(srcTexts);
    if (_zamanShuffled[0] === last) _zamanShuffled.push(_zamanShuffled.shift());
    _zamanIdx = 0;
  }
  const text = _zamanShuffled[_zamanIdx++];
  return { id:"zaman_"+_zamanIdx, type:"easter", easter_type:"zaman",
    character:"zaman-yolcusu",
    character_name: isEN ? "Time Traveler" : "Zaman Yolcusu",
    text, button: isEN ? "WHAT DO YOU THINK, MADMAN?" : "NE DERSİN ZINNIK?", stat_effect: null };
}

const _HIST_GETTERS = [getBarbarosCard, getLeonardoCard, getHalitCard];
function getNextHistoricalCard() {
  const fn = _HIST_GETTERS[_easterHistIdx % _HIST_GETTERS.length];
  _easterHistIdx++;
  return fn();
}

const EVLIYA_TEXTS = [
  "Topkapı'ya geldim, gördüm, yazdım. Şimdi İstanbul'da oturduğum yer bilinmiyor ama dünyanın en güzel şehri burası.",
  "Yemen'de gördüm ki develer kadıyı tanıyor. İstanbul'daysa kadı develeri tanımıyor. Enteresan, efendim.",
  "Seksen yedi yılda yüz kırk dört bin kilometre yol yaptım. Paşam, sen hiç seyahat etmeden nasıl idare ediyorsun?",
  "Nil'de timsahla yüzdüm. Şişman olduğu için yavaştı, ben de kaçtım. Hayat bir macera, efendim.",
  "Gürcistan'da bir müzisyen yirmi dil biliyordu. Ben sadece on dört. Mahçup oldum, not aldım, yola devam ettim.",
  "Kırım'da bir hanın sarayında kaldım. Yemekleri mükemmeldi ama misafirperverlik dörtte birdi. Osmanlı'da yetişince anlarsınız.",
  "Rüyamda Hazreti Peygamber'e 'şefaat' dedim, 'seyahat' çıktı. İşte bu yüzden hâlâ yoldayım, Paşam.",
  "Buhara'dan getirdiğim baharatı Venedikli'ye sattım, o Fransız'a. Fiyat yüzde seksen arttı. Piyasa böyle işliyor.",
  "Avrupalıların da vezirleri birbirini gammazlıyor, Paşam. Evrensel bir meslek bu, teselliye bak.",
  "On yedi yıldır her şeyi yazdım. Seyahatnameyi bitirince ne yapacağımı bilmiyorum. Sanırım yeni bir seyahat."
];

const EASTER_CARDS = {
  saray_kedisi: {
    id: "easter_saray_kedisi",
    type: "easter",
    easter_type: "kedi",
    character: "easter-kedi",
    character_name: "Saray Kedisi", character_name_en: "The Palace Cat",
    text: "Topkapı'nın meşhur kedisi divanı bastı ve kararname tomarını devirdi.",
    text_en: "Topkapı's famous cat stormed the Divan and knocked over the scroll of decrees.",
    button: "ÂLÂ", button_en: "SPLENDID",
    stat_effect: () => {
      const statKeys = Object.keys(stats);
      const target = statKeys[Math.floor(Math.random() * statKeys.length)];
      const delta = Math.random() < 0.5 ? 3 : -3;
      stats[target] = Math.min(100, Math.max(0, stats[target] + delta));
      showStatDelta(target, delta);
      updateStatUI();
    }
  },
  yanlis_adam: {
    id: "easter_yanlis_adam",
    type: "easter",
    easter_type: "yanlis",
    character: "easter-yanlis",
    character_name: "Yanlış Adam", character_name_en: "The Wrong Man",
    text: "Yanlış odaya girdim efendim, özür dilerim.",
    text_en: "I walked into the wrong room, my lord. My apologies.",
    button: "DEVRÜL KARŞIMDAN", button_en: "OUT OF MY SIGHT",
    stat_effect: null
  },
  kehanet: {
    id: "easter_kehanet",
    type: "easter",
    easter_type: "kehanet",
    character: "25-deli_dervis",
    character_name: "Deli Derviş", character_name_en: "The Mad Dervish",
    text: "Bu imparatorluk 1453 yıl sonra sona erecek, Paşam.",
    text_en: "This empire will end in 1453 years, my Pasha.",
    button: "YIKIL ZINNIK!", button_en: "BEGONE, MADMAN!",
    stat_effect: null
  },
  pargali: {
    id: "easter_pargali",
    type: "easter",
    easter_type: "pargali",
    character: "pargali-ibrahim",
    character_name: "Pargalı İbrahim Paşa", character_name_en: "Pargalı Ibrahim Pasha",
    text: "Sen beni unuttun mu, Süleyman?.. Topkapı'nın koridorları hâlâ beni biliyor.",
    text_en: "Have you forgotten me, Süleyman?.. The corridors of Topkapı still know me.",
    button: "PARGALI?", button_en: "PARGALI?",
    stat_effect: null
  }
};

// Evliya'yı her 30 kartta bir tetikle
let _evliyaTextIdx = 0;
function getEvliyaCard() {
  const isEN = window.LANG === 'en';
  const pool = (isEN && window.EN_EVLIYA_TEXTS) ? window.EN_EVLIYA_TEXTS : EVLIYA_TEXTS;
  const text = pool[_evliyaTextIdx % pool.length];
  _evliyaTextIdx++;
  return {
    id: "easter_evliya_" + _evliyaTextIdx,
    type: "easter",
    easter_type: "evliya",
    character: "evliya-celebi",
    character_name: "Evliya Çelebi",
    text,
    button: isEN ? "My Regards" : "Eyvallah",
    stat_effect: null
  };
}

// Cross-game tracking için localStorage yardımcıları
function getCrossGameData() {
  try { return JSON.parse(localStorage.getItem('sadrazam_crossgame') || '{}'); } catch(e) { return {}; }
}
function saveCrossGameData(d) {
  try { localStorage.setItem('sadrazam_crossgame', JSON.stringify(d)); } catch(e) {}
}
function updateCrossGame(updates) {
  const d = getCrossGameData();
  for (const [k,v] of Object.entries(updates)) {
    if (Array.isArray(v)) {
      d[k] = [...new Set([...(d[k]||[]), ...v])];
    } else if (typeof v === 'number') {
      d[k] = (d[k]||0) + v;
    } else {
      d[k] = v;
    }
  }
  saveCrossGameData(d);
}

// ── Görev Havuzu ──────────────────────────────────────────────────
// Gizli görevler sistemi kaldırıldı

// ── State ─────────────────────────────────────────────────────────
let allCards = [];
let stats = { saray: 50, "yeniçeri": 50, ulema: 50, hazine: 50 };
let year = 1;
let cardsPlayed = 0;
let sadrazamHealth = 90;  // Sağlık barı (0-100)

// ── Zincirleme Karar Sistemi (Chain Events) ───────────────────────
const CHAIN_RULES = [
  // Bir karar bir bayrak açınca, sonucu belirli kart sayısı sonra GARANTİLİ gelir.
  // Bayrak adları data/cards.json'daki *_flags_set ile BİREBİR aynı olmalı
  // (26 Eylül 2026'ya kadar hiçbiri eşleşmiyordu → bu zincirler hiç çalışmıyordu).
  // Kışla talebi reddedildi → yeniçeri son uyarısı
  { flag: 'kışla_reddedildi',         delay: 18, cardId: 'kışla_sonuç',          once: true  },
  // Venedik'le ticaret sınırlı tutuldu → Venedik gücenmiş olarak geri döner
  { flag: 'venedik_1_sinirlendi',     delay: 24, cardId: 'venedik_geri_dondu',   once: true  },
  // Maaş ödemesi ertelendi → ocakta kazan kaldırma konuşuluyor
  { flag: 'maaş_gecikti',             delay: 12, cardId: 'maaş_isyan_tehlikesi', once: true  },
  // Veba haberi hafife alındı → salgın şehri sarar
  // (Ulema ittifakı hazırsa kriz_veba engellenir → onun yerine ittifak versiyonu gelir)
  { flag: 'veba_gormezden_gelindi',   delay: 12, cardId: 'kriz_veba',            once: true, altCardId: 'kriz_veba_ally' },
  // Şehzade tasfiye fermanı uygulandı → şehzade teslimatta kaçtı
  { flag: 'şehzade_tasfiye',          delay: 12, cardId: 'sehzade_avcisi_2',     once: true  },
  // (Casus operasyonu ve savaş zaferi zaten kartların triggers_on_* alanıyla
  //  zamanlanıyor — buradaki eski ölü kopyaları kaldırıldı.)
  // Köylü zorla geri gönderildi / ağa zulmüne göz yumuldu → Celali Reisi dağa çıkar
  { flag: 'celali_kivilcimi',         delay: 12, cardId: 'celali_1',             once: true  },
  // Ceneviz borcu ertelendi → Galata Podestası depoların anahtarını ister
  { flag: 'ceneviz_borc_ertelendi',   delay: 10, cardId: 'podesta_1',            once: true  },
  // Hint ilacı fetvada savunuldu → ilacı getiren tabip saraya gelir
  { flag: 'hint_tabibi_davet',        delay: 6,  cardId: 'hint_tabibi_gelis',    once: true  },
];

// Birden çok karara bağlı sonuçlar: "all" bayraklarının hepsi ve "any"
// bayraklarından en az biri açıkken, bunlardan biri yeni açıldığında bir kez
// zamanlanır (sıra fark etmez: önce göç, sonra su ya da tersi).
const CHAIN_RULES_MULTI = [
  // Göç kabul edildi + su işi bırakıldı → Büyük İstanbul Yangını
  // (vakti gelmeden su yolu yaptırılırsa kartın excluded_flags'i onu önler)
  { all: ['göç_dalgası'], any: ['kanal_yapılmadı', 'su_sorunu_birakildi'], delay: 14, cardId: 'buyuk_istanbul_yangini' },
];

function checkChainTriggers(flagsSet) {
  for (const rule of CHAIN_RULES) {
    if (!flagsSet.includes(rule.flag)) continue;
    // once: aynı zincir bir oyunda bir kez. activeFlags kayıtla birlikte
    // saklandığı için uygulama yeniden açılsa da geçerli kalır.
    const onceKey = "_chain_fired_" + rule.cardId;
    if (rule.once && activeFlags[onceKey]) continue;
    const alreadyScheduled = scheduledCards.some(sc => sc.cardId === rule.cardId);
    if (alreadyScheduled) continue;
    if (rule.once) activeFlags[onceKey] = true;
    scheduleConsequence(rule.cardId, rule.delay, rule.altCardId);
  }
  for (const rule of CHAIN_RULES_MULTI) {
    if (!flagsSet.some(f => rule.all.includes(f) || rule.any.includes(f))) continue;
    if (!rule.all.every(f => activeFlags[f]) || !rule.any.some(f => activeFlags[f])) continue;
    const onceKey = "_chain_fired_" + rule.cardId;
    if (activeFlags[onceKey] || scheduledCards.some(sc => sc.cardId === rule.cardId)) continue;
    activeFlags[onceKey] = true;
    scheduleConsequence(rule.cardId, rule.delay);
  }
}

// Gecikmeli bir sonucu kuyruğa ekler. playsAtSchedule: kart bu arada normal
// desteden zaten çekilirse, vakti gelince İKİNCİ kez gösterilmesin diye.
// altCardId: asıl kart vakti geldiğinde excluded_flags yüzünden geçersizse
// onun yerine gösterilecek, aynı olayın başka bir versiyonu.
function scheduleConsequence(cardId, delay, altCardId) {
  const sc = {
    cardId,
    afterCardsPlayed: cardsPlayed + delay,
    playsAtSchedule: playCounts[cardId] || 0,
    at: cardsPlayed, // kararın verildiği an (sonuç kartındaki mühür şeridi: "N kart önce")
  };
  if (altCardId) sc.altCardId = altCardId;
  // Hangi karardan doğdu (ölüm/İkinci Şans ekranındaki "yarım kalan" listesi için)
  if (_lastDecision && _lastDecision.tr) sc.src = { tr: _lastDecision.tr, en: _lastDecision.en || _lastDecision.tr };
  scheduledCards.push(sc);
}

// En son verilen karar: decide() ve iki seçenekli özel kartlar doldurur
let _lastDecision = null;
function _setLastDecision(card, dir) {
  if (!card || !dir) { _lastDecision = null; return; }
  const tr = card[dir + "_text"], en = card[dir + "_text_en"];
  _lastDecision = tr ? { tr, en: en || tr } : null;
}

// ── Yarım kalan sonuçlar (İkinci Şans + ölüm ekranı) ──────────────────
function _pendingConsequencesHTML(maxItems) {
  const en = window.LANG === 'en';
  const items = scheduledCards.filter(sc => sc.src && sc.src.tr).sort((a, b) => a.afterCardsPlayed - b.afterCardsPlayed);
  if (!items.length) return "";
  const esc = (t) => String(t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const lines = items.slice(0, maxItems).map(sc => {
    const n = Math.max(1, sc.afterCardsPlayed - cardsPlayed);
    const src = esc(en ? sc.src.en : sc.src.tr);
    return `<li><span class="pc-q">“${src}”</span> ${en ? `— its result was ${n} ${n === 1 ? "card" : "cards"} away.` : `kararınızın sonucu ${n} kart sonra gelecekti.`}</li>`;
  }).join("");
  // Bekleyenlerden ikisi birleşmek üzereyse
  let knotLine = "";
  const ids = scheduledCards.map(x => x.cardId);
  outer: for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    if (_findKnotCard(ids[i], ids[j])) { knotLine = `<li class="pc-knot">${en ? "Two of your decisions were about to meet." : "İki kararınız birleşmek üzereydi."}</li>`; break outer; }
  }
  const more = items.length > maxItems ? `<li class="pc-more">${en ? `and ${items.length - maxItems} more…` : `ve ${items.length - maxItems} karar daha…`}</li>` : "";
  return `<div class="pending-cons"><div class="pc-title">${en ? "UNFINISHED" : "YARIM KALACAK"}</div><ul>${lines}${more}${knotLine}</ul></div>`;
}

// Zamanı gelen bir sonucun gerçekten gösterilecek kartını döndürür (ya da null)
function _resolveDueConsequence(sc) {
  const c = allCards.find(x => x.id === sc.cardId);
  if (!c) return null;
  // Bu arada normal desteden zaten oynandıysa tekrar gösterme
  if (sc.playsAtSchedule !== undefined && (playCounts[c.id] || 0) > sc.playsAtSchedule) return null;
  const blocked = (card) => (card.excluded_flags || []).some(f => activeFlags[f]);
  if (!blocked(c)) return c;
  if (sc.altCardId) {
    const alt = allCards.find(x => x.id === sc.altCardId);
    if (alt && !blocked(alt) && (alt.required_flags || []).every(f => activeFlags[f])) return alt;
  }
  return null; // "zaten çözüldü" bayrağı açılmış → gösterme
}

// ── Eyalet (Province) Sistemi ─────────────────────────────────────
const PROVINCES = [
  { id: 'rumeli',   label_tr: 'Rumeli',       label_en: 'Rumelia',       categories: ['military','political'],  stat: 'yeniçeri', route: 'land' },
  { id: 'anadolu',  label_tr: 'Anadolu',       label_en: 'Anatolia',      categories: ['social','economic'],     stat: 'ulema',    route: 'land' },
  { id: 'misir',    label_tr: 'Mısır',         label_en: 'Egypt',         categories: ['economic','treasury'],   stat: 'hazine',   route: 'sea'  },
  { id: 'dogu',     label_tr: 'Doğu Sınırı',   label_en: 'Eastern Border',categories: ['military','diplomatic'], stat: 'yeniçeri', route: 'land' },
  { id: 'akdeniz',  label_tr: 'Akdeniz',       label_en: 'Mediterranean', categories: ['diplomatic','intrigue'], stat: 'saray',    route: 'sea'  },
];
let provinceLoyalty = { rumeli:50, anadolu:50, misir:50, dogu:50, akdeniz:50 };

function getProvinceLabel(p) {
  return window.LANG === 'en' ? p.label_en : p.label_tr;
}
function updateProvince(id, delta) {
  provinceLoyalty[id] = Math.max(0, Math.min(100, (provinceLoyalty[id] || 50) + delta));
  // Düşen eyalet komşusunu etkiler (domino)
  if (provinceLoyalty[id] < 25) {
    const domino = { rumeli:'anadolu', anadolu:'dogu', misir:'akdeniz', dogu:'anadolu', akdeniz:'misir' };
    const neighbor = domino[id];
    if (neighbor) provinceLoyalty[neighbor] = Math.max(0, (provinceLoyalty[neighbor]||50) - 3);
  }
  // 0'a düşerse kriz
  if (provinceLoyalty[id] <= 0) triggerProvinceKriz(id);
}
function triggerProvinceKriz(id) {
  const p = PROVINCES.find(x => x.id === id);
  if (!p) return;
  const isEN = window.LANG === 'en';
  const label = getProvinceLabel(p);
  forcedQueue.push({
    id: 'province_kriz_' + id + '_' + cardsPlayed,
    type: 'easter',
    easter_type: 'felaket',
    character: 'kader-felaket',
    character_name: isEN ? 'Fate' : 'Kader',
    text: isEN
      ? `${label} has fallen into complete disorder. The empire's control there is shattered.`
      : `${label} tam bir kargaşaya sürüklendi. İmparatorluğun oradaki hâkimiyeti çöktü.`,
    button: isEN ? 'So be it' : 'Pekâlâ',
    stat_effect: () => {
      stats[p.stat] = Math.max(5, (stats[p.stat]||50) - 18);
      updateStatUI();
      provinceLoyalty[id] = 20; // sıfırdan kurtarma
    }
  });
}
function applyProvinceEffect(card, dir) {
  // Kart kategorisine göre ilgili eyaleti etkile
  const cat = card.category || '';
  PROVINCES.forEach(p => {
    if (p.categories.includes(cat)) {
      const effects = dir === 'right' ? card.right_effects : card.left_effects;
      const delta = effects && effects[p.stat] ? Math.round(effects[p.stat] * 0.3) : 0;
      if (delta !== 0) updateProvince(p.id, delta);
    }
  });
  // Güçlü eyalet (70+) zayıfa destek verir
  PROVINCES.forEach(p => {
    if ((provinceLoyalty[p.id]||50) >= 70) {
      const weak = PROVINCES.find(q => q.id !== p.id && (provinceLoyalty[q.id]||50) < 35);
      if (weak) provinceLoyalty[weak.id] = Math.min(100, (provinceLoyalty[weak.id]||50) + 1);
    }
  });
}

// ── Şehzade Sistemi ───────────────────────────────────────────────
let sehzadePower       = 0;
let _sehzadeChecked    = false;
const SEHZADE_MIN_CARDS = 30;

// ── Challenge Modu ────────────────────────────────────────────────
let isChallengeMode  = false;
let challengeGoals   = [];   // [{id, label_tr, label_en, check, done}]
let challengeComplete = false;

// Hedef türleri (27 Eylül 2026 yeniden yazıldı — eski hâli yarımdı):
//  reach: koşul bir kez sağlanınca tamamlanır.
//  keep : 5. yıla kadar hiç ihlal edilmezse tamamlanır; ihlal edilirse kalıcı başarısız.
// Kontroller doğrudan oyun durumundan okur (buildAchievementState'e bağlı değil —
// orada activeFlags yoktu, bayraklı hedefler hep "tamam" görünüyordu).
const CHALLENGE_KEEP_UNTIL_YEAR = 5;
const CHALLENGE_REWARD_AKCE = 2;
let _hekimYesCount = 0;           // Hekimbaşı dinlenme önerisini kabul sayısı (oyun başına)
let _knotIdsSeenThisGame = new Set();
let _challengeRewarded = false;
const _cm = (key) => characterMemory[key] || {};
const CHALLENGE_POOL = [
  { id:'yeni_ret_4', kind:'reach', label_tr:"Yeniçeri Ağası'nı 4 kez reddet", label_en:"Refuse the Janissary Commander 4 times", check: () => (_cm('2-yeniceri').left || 0) >= 4 },
  { id:'seyh_des_3', kind:'reach', label_tr:"Şeyhülislam'ı 3 kez destekle", label_en:"Support the Şeyhülislam 3 times", check: () => (_cm('3-seyhulislam').right || 0) >= 3 },
  { id:'rakip_4',    kind:'reach', label_tr:"Rakip Vezir ile 4 kez yüzleş", label_en:"Confront the Rival Vizier 4 times", check: () => ((_cm('8-rakip-vezir').left || 0) + (_cm('8-rakip-vezir').right || 0)) >= 4 },
  { id:'yil_6',      kind:'reach', label_tr:"6 yıl hayatta kal", label_en:"Survive for 6 years", check: () => year >= 6 },
  { id:'valide_3',   kind:'reach', label_tr:"Valide Sultan'ın 3 isteğini kabul et", label_en:"Grant 3 of the Valide Sultan's requests", check: () => (_cm('5-valide-sultan').right || 0) >= 3 },
  { id:'hekim_2',    kind:'reach', label_tr:"Hekimbaşı'nın dinlenme önerisini 2 kez kabul et", label_en:"Accept the Physician's advice to rest twice", check: () => _hekimYesCount >= 2 },
  { id:'saray_80',   kind:'reach', label_tr:"Saray'ı 80'e çıkar", label_en:"Raise the Palace to 80", check: () => maxSaray >= 80 },
  { id:'elci_4',     kind:'reach', label_tr:"Yabancı Elçi ile 4 kez müzakere et", label_en:"Negotiate with the Foreign Ambassador 4 times", check: () => ((_cm('7-yabanci-elci').left || 0) + (_cm('7-yabanci-elci').right || 0)) >= 4 },
  { id:'dugum_1',    kind:'reach', label_tr:"İki kararının aynı gün geri döndüğünü gör", label_en:"See two of your decisions return on the same day", check: () => _knotIdsSeenThisGame.size >= 1 },
  { id:'hain',       kind:'reach', label_tr:"Gizli hainin izini iki kez sür", label_en:"Investigate the hidden traitor twice", check: () => traitorInvestigated >= 2 },
  { id:'haz_min_30', kind:'keep',  label_tr:"Hazine 30'un altına düşmesin", label_en:"Keep the Treasury above 30", check: () => minHazine >= 30 },
  { id:'no_borc',    kind:'keep',  label_tr:"Hiç borç alma", label_en:"Never take a loan", check: () => !activeFlags['defterdar_borc_alındı'] },
  { id:'no_savas',   kind:'keep',  label_tr:"Hiç savaş ilan etme", label_en:"Never declare war", check: () => !activeFlags['savaş_başladı'] },
];

function pickChallengeGoals() {
  // En fazla bir "koru" hedefi — üçü birden koruma olursa oyun pasifleşir
  const keeps = CHALLENGE_POOL.filter(g => g.kind === 'keep'), reaches = CHALLENGE_POOL.filter(g => g.kind === 'reach');
  const pick = (arr) => arr.splice(Math.floor(Math.random() * arr.length), 1)[0];
  const r = [...reaches], k = [...keeps];
  const picked = [pick(r), pick(r), Math.random() < 0.5 ? pick(k) : pick(r)];
  return picked.map(g => ({ ...g, done: false, failed: false }));
}

function startChallengeMod() {
  isChallengeMode = true;
  challengeGoals  = pickChallengeGoals();
  challengeComplete = false;
  isPasaMode = false;
  // btn-start.click() YAPMA — o listener isChallengeMode=false yapar
  if (window.playSelectConfirm) playSelectConfirm();
  introScreen.style.display = "none";
  showSultanScreen();
}

function updateChallengeUI() {
  if (!isChallengeMode || !challengeGoals.length) return;
  const isEN = window.LANG === 'en';
  challengeGoals.forEach(g => {
    if (g.done || g.failed) return;
    let ok = false; try { ok = !!g.check(); } catch (e) { ok = false; }
    if (g.kind === 'keep') { if (!ok) g.failed = true; else if (year >= CHALLENGE_KEEP_UNTIL_YEAR) g.done = true; }
    else if (ok) g.done = true;
  });
  if (challengeGoals.every(g => g.done) && !challengeComplete) {
    challengeComplete = true;
    if (!_challengeRewarded) { _challengeRewarded = true; addAkce(CHALLENGE_REWARD_AKCE); }
    showItemToast(isEN ? `All 3 challenge goals completed! +${CHALLENGE_REWARD_AKCE} akce` : `3 hedefin tamamı tamamlandı! +${CHALLENGE_REWARD_AKCE} akçe`);
  }
  updateFateBar();
}

// Üst satırda küçük rozet (oyun alanının yüksekliğini değiştirmez); dokununca liste
function _renderChallengeChip(fb) {
  if (!isChallengeMode || !challengeGoals.length || !fb) return;
  const done = challengeGoals.filter(g => g.done).length;
  const chip = document.createElement("div");
  chip.id = "challenge-chip";
  chip.className = "challenge-chip" + (done === challengeGoals.length ? " complete" : "");
  chip.innerHTML = `${GAME_ICONS.action_force}<span>${done}/${challengeGoals.length}</span>`;
  chip.onclick = (e) => { e.stopPropagation(); _toggleChallengeList(chip); };
  fb.appendChild(chip);
}
function _toggleChallengeList(anchor) {
  const old = document.getElementById("challenge-list");
  if (old) { old.remove(); return; }
  const isEN = window.LANG === 'en';
  const el = document.createElement("div");
  el.id = "challenge-list";
  el.innerHTML = `<div class="cl-title">${isEN ? "CHALLENGE" : "MEYDAN OKUMA"}</div>` + challengeGoals.map(g => {
    const st = g.done ? "done" : g.failed ? "failed" : "open";
    const mark = g.done ? "✓" : g.failed ? "✕" : "○";
    const note = g.kind === 'keep' && !g.done && !g.failed ? `<span class="cl-note">${isEN ? `until year ${CHALLENGE_KEEP_UNTIL_YEAR}` : `${CHALLENGE_KEEP_UNTIL_YEAR}. yıla kadar`}</span>` : "";
    return `<div class="cl-item ${st}"><span class="cl-mark">${mark}</span><span>${isEN ? g.label_en : g.label_tr}${note}</span></div>`;
  }).join("") + `<div class="cl-reward">${isEN ? `Complete all three: +${CHALLENGE_REWARD_AKCE} akce` : `Üçünü de tamamla: +${CHALLENGE_REWARD_AKCE} akçe`}</div>`;
  document.body.appendChild(el);
  const r = anchor.getBoundingClientRect();
  el.style.top = Math.round(r.bottom + 6) + "px";
  const close = (ev) => { if (!el.contains(ev.target)) { el.remove(); document.removeEventListener("click", close, true); } };
  setTimeout(() => document.addEventListener("click", close, true), 0);
}

function buildChallengePanel() {
  // Eski panel (oyun alanına satır ekliyordu, küçük ekranda taşma yapardı) yerine rozet
  document.getElementById('challenge-panel')?.remove();
  updateFateBar();
}
let activeFlags = {};
let isGameOver = false;
let playCounts = {};
// Yakın tekrar (5 Aralık 2026): aynı kart ilk yılda 13 kart arayla yeniden geliyordu (ağırlık yalnız yarıya
// iniyordu). Havuzdan seçilen kartın kaçıncı kartta çıktığı tutulur; CARD_RECENT_GAP kart boyunca yeniden
// çekilmez (havuz çok daralırsa eski davranış). Kayıtta lpa.
const CARD_RECENT_GAP = 30;
let _cardLastAt = {};
let forcedQueue = [];
let scheduledCards = [];
let characterMemory = {};
let activeArcs = {};
let triggeredArcs = {};
let decisionLog = [];           // Vezirlik Günlüğü — kayda değer kararların kronolojik listesi
let chronicle = [];             // Vakayiname — ölüm ekranındaki tarih sayfası için önemli olaylar (kayıtla saklanır)
let isPaywalled = false;        // ücretsiz deneme sınırına takılınca true olur, oyun durur
let _paywallSoftOffer = false;  // ARTIK KULLANILMIYOR (geriye dönük uyumluluk için tutuluyor) — eskiden
                                 // her 3 yeniden başlatmada çıkan, "Oynamaya Devam Et" ile reddedilebilen
                                 // teklif paywall'ıydı; bu tam bir satın alma zorunluluğu bypass'ıydı.
let _paywallAtGameStart = false; // 3 yeniden başlatmada bir çıkan, KESİN/reddedilemez paywall — reddedilirse
                                 // year-limit ile aynı kalıcı "sadrazam_paywall_declined" flag'i set edilir.
let sultanSabir = 50;
let selectedSultan = null;
let selectedAdvisors = [];
let isPasaMode = false;
let pasaPromoted = false;
let currentTitle = "SADRAZAM";

// Yeni özellik state'leri
let isNight = false;
let nightCardCount = 0;
// Achievement tracking
let seenCharacters = new Set();
let receivedLetters = 0;
let chanceCardsPlayed = 0;
let chanceStreak = 0;
let chainsCompleted = 0;
let warVictory = false;
let warVictories = 0;      // 8 Ekim 2026: "2 seferden zaferle dön" başarımı
let _scUsedThisGame = false; // 8 Ekim 2026: "İkinci Şans kullanmadan 3 yıl"
let itemsUsed = 0;
let uniqueItemsCollected = new Set();
let minHazine = 100;
let maxSaray = 0;
let maxHazine = 0;
let minAnyStat = 100;

// Easter egg sayaçları (oyun başında sıfırlanır)
// "Sırf eğlence" easter egg'lerin (kedi/yanlış adam/kehanet/evliya/tarihsel figürler/
// zaman yolcusu/fısıltı/pargalı) HİÇBİRİ, bir öncekinden 40 karttan daha yakın gelemez —
// her tip kendi aralığına uysa bile aynı anda üst üste binebiliyorlardı, oyuncuya "çok
// sık" hissettiriyordu. Bu paylaşılan bacak tüm 8 tipi tek noktadan sınırlıyor.
let _lastEasterEggAt = -999;
// Padişah'ın kendi karar havuzundaki ("1-sultan") kartları da aynı sebeple art arda
// gelebiliyordu (koşulu sadece yıl+denge dengesizliğiydi, araya minimum kart konmuyordu).
let _lastSultanCardAt = -999;
let _easterKediNext    = 65;
let _easterYanlisNext  = 55;
let _easterYanlisCount = 0;
let _easterKehanetNext = 60;
let _easterEvliyaNext  = 45;
let _easterPargaliDone = false;
let _easterHistNext    = 70;  // Barbaros / Leonardo / Mahidevran
let _easterHistIdx     = 0;
let _easterZamanNext   = 80;  // Zaman Yolcusu
let consecutiveSameDir = 0;
let lastDir = null;
let cursedEver = false;
let hiddenTraitor = null;
let traitorInvestigated = 0;
let traitorRevealed = false;
let factionFavors = { saray: 0, ordu: 0, din: 0, halk: 0 };
let factionPressureSent = { saray: false, ordu: false, din: false, halk: false };
let hicriYear = 927;
let hicriMonth = 0; // 0-11
let deathCharacterKey = null;
// Ölüm sebebi anahtarı (başarımlar için): "<stat>_0|100", "saglik", "azil", "sultan_guc",
// "padisah_red", "sehzade", "yanlis_oda", "free_limit". Metin rastgele olduğu için metinden sayılmaz.
let _deathCause = null;
let isInvestigating = false;
let originalCardText = "";
let dangerPulseActive = false;
let letterCardsPending = [];
let currentDeathTitle = "SADRAZAMLIK SONA ERDİ";

// ── Item Koşul Tablosu ────────────────────────────────────────────
// Her kart için item kazanmak amacıyla gereken ek koşullar.
// check(stats, year, sultanSabir) → true ise item verilir.
const ITEM_GRANT_CONDITIONS = {
  'sultan_tımar_ödülü': {
    desc: "Saray ≥ 55 ve en az 3. yıl",
    check: () => stats.saray >= 55 && year >= 3
  },
  'yeniceri_tüfek_talebi': {
    desc: "Ordu ≥ 50 ve en az 2. yıl",
    check: () => stats["yeniçeri"] >= 50 && year >= 2
  },
  'defterdar_borç_teklifi': {
    desc: "Hazine ≥ 50 ve en az 3. yıl",
    check: () => stats.hazine >= 50 && year >= 3
  },
  'hekimbasi_darüşşifa': {
    desc: "Herhangi bir stat ≤ 35 (kritik durumda)",
    check: () => Object.values(stats).some(v => v <= 35)
  },
  'derviş_kıyamet': {
    desc: "Ulema ≤ 40 veya Sultan sabrı ≤ 40",
    check: () => stats.ulema <= 40 || sultanSabir <= 40
  },
  'casuslar_gizli_kimlik': {
    desc: "En az 4. yıl ve Saray 25-65 arası",
    check: () => year >= 4 && stats.saray >= 25 && stats.saray <= 65
  },
};

function checkItemGrantCondition(cardId) {
  const cond = ITEM_GRANT_CONDITIONS[cardId];
  if (!cond) return true; // koşulsuz kart
  return cond.check();
}

// ── Item Sistemi ──────────────────────────────────────────────────
const ITEMS = {
  altin_muhur:    { icon: "assets/icons/item-altin-muhur.png",    name: "Altın Mühür",    desc: "Sonraki hazine cezasını sıfırla",      effect: "block_hazine",  color: "#C9A227" },
  sultan_ferman:  { icon: "assets/icons/item-sultan-ferman.png",  name: "Sultan Fermanı", desc: "Sonraki saray cezasını sıfırla",       effect: "block_saray",   color: "#9b59b6" },
  yeniceri_nisan: { icon: "assets/icons/item-yeniceri-nisan.png", name: "Yeniçeri Nişanı",desc: "Sonraki ordu cezasını sıfırla",       effect: "block_yeniceri",color: "#e74c3c" },
  sifa_otu:       { icon: "assets/icons/item-sifa-otu.png",       name: "Şifa Otu",       desc: "En düşük stat +20 (anlık)",           effect: "heal_20",       color: "#27ae60" },
  casus_maskesi:  { icon: "assets/icons/item-casus-maskesi.png",  name: "Casus Maskesi",  desc: "Bu kartı atla, sonraki kart gelsin",  effect: "skip_card",     color: "#2980b9" },
  dervis_muska:   { icon: "assets/icons/item-dervis-muska.png",   name: "Derviş Muskası", desc: "Bu kart Sultan sabrını etkilemez",    effect: "block_sabir",   color: "#8e44ad" },
  // Market eşyaları (4 Ekim 2026) — kendi fiyatları var (price); passive: kutuda bekler, gerektiğinde kendiliğinden çalışır
  usturlap:       { icon: "assets/icons/item-usturlap.png",       name: "Müneccim Usturlabı", desc: "Sonraki 3 kartta seçeneklerin etkilerini gösterir", effect: "preview_3", color: "#c9a227", price: 7 },
  kum_saati:      { icon: "assets/icons/item-kum-saati.png",      name: "Kum Saati",      desc: "Zamanlı kartta fitil iki kat yavaş yanar (kendiliğinden)", effect: "fuse_slow", color: "#b0572a", price: 5, passive: true },
  mehter_kosu:    { icon: "assets/icons/item-mehter-kosu.png",    name: "Mehter Kösü",    desc: "Ordu 15'in altına düşerse bir kez +15 (kendiliğinden)", effect: "ordu_rescue", color: "#c0392b", price: 7, passive: true },
  lale_sogani:    { icon: "assets/icons/item-lale-sogani.png",    name: "Lale Soğanı",    desc: "Lale Devri'nde Halkın Öfkesi −15; diğer dönemlerde Saray +6", effect: "lale", color: "#c0392b", price: 7 },
  muhurlu_zarf:   { icon: "assets/icons/item-muhurlu-zarf.png",   name: "Mühürlü Zarf",   desc: "Bekleyen en yakın gecikmeli sonucu 8 kart erteler", effect: "delay_8", color: "#8a1d12", price: 5 },
};

// Her item için oyuncu rehberi
const ITEM_HOW_TO_USE = {
  altin_muhur:    "Hazineni korumak için kullan. Bir sonraki kartta hazine cezası gelecekse eşyayı önceden aktive et — ceza sıfırlanır. Hazinen kritik düşeceği anlarda can simidi.",
  sultan_ferman:  "Saray puanın tehlikede olduğu anlarda kullan. Bir sonraki kartta saray cezası gelecekse aktive et, ceza geçmez. Sultan'ın gözünden düşmek üzereyken kullan.",
  yeniceri_nisan: "Orduyu kaybetmek üzere olduğun anlarda kullan. Bir sonraki kartta ordu cezası gelecekse aktive et, zarar gelmez. Yeniçeri isyanı ya da savaş kartlarına karşı güçlü.",
  sifa_otu:       "Hemen etkili! Aktive ettiğin anda en düşük statına +20 ekler. Tükenmek üzereyken veya kritik durumlarda anlık kurtarıcı.",
  casus_maskesi:  "İstemediğin bir kart geldiğinde kullan. Aktive edince mevcut kartı tamamen atlar, bir sonraki kart gelir. Tehlikeli bir karakterden kaçmak için ideal.",
  usturlap:       "Zor bir karar dizisine girerken kullan. Sonraki 3 kartta her seçeneğin hangi gücü ne kadar değiştireceği kart üstünde görünür.",
  kum_saati:      "Kullanmana gerek yok: kutunda durduğu sürece zamanlı bir kriz kartı geldiğinde fitili iki kat yavaşlatır ve tükenir.",
  mehter_kosu:    "Kullanmana gerek yok: kutunda durduğu sürece Ordu 15'in altına düşerse kendiliğinden çalar, Ordu'ya +15 verir ve tükenir.",
  lale_sogani:    "Hemen etkili! III. Ahmed'in Lale Devri'nde Halkın Öfkesi'ni 15 düşürür; diğer dönemlerde Saray'a +6 verir.",
  muhurlu_zarf:   "Kötü bir sonuç kötü bir zamana denk gelecekse kullan. Bekleyen gecikmeli sonuçlardan en yakını 8 kart sonraya kayar. Bekleyen sonuç yoksa harcanmaz.",
  dervis_muska:   "Sultan sabrı azaltıcı kartlara karşı kullan. Aktive edince bir sonraki kart Sultan sabrını hiç etkilemez. Sultan'ın sabrı azalıyorken hayat kurtarır.",
};

let playerItems = [null, null, null];
let playerItemExpiry = [null, null, null]; // Her item için kalan kart sayısı (3'ten geri sayar)
let activeItemIndex = null;
let pendingItemEffect = null;

// ── DOM ───────────────────────────────────────────────────────────
const card        = document.getElementById("card");
const cardImage   = document.getElementById("card-image");
const charName    = document.getElementById("card-char-name");
const cardText    = document.getElementById("card-text");
const choiceLeft  = document.getElementById("choice-left");
const choiceRight = document.getElementById("choice-right");
const yearLabel   = document.getElementById("year-label");
const overlayL    = document.getElementById("card-overlay-left");
const overlayR    = document.getElementById("card-overlay-right");
const gameoverScreen = document.getElementById("gameover-screen");
const gameoverReason = document.getElementById("gameover-reason");
const gameoverYear   = document.getElementById("gameover-year");
const titleLabel     = document.getElementById("title-label");

const introScreen      = document.getElementById("intro-screen");
const howtoScreen      = document.getElementById("howto-screen");
// S5: telefonda klavye satırı gizli (html.native)
try { if (window.Capacitor?.isNativePlatform?.()) document.documentElement.classList.add("native"); } catch (e) {}
const gameScreen       = document.getElementById("game");
const sultanScreen     = document.getElementById("sultan-screen");
const advisorScreen    = document.getElementById("advisor-screen");
const negotiationPanel = document.getElementById("negotiation-panel");
const cardChoices      = document.getElementById("card-choices");

// ── Ekran Geçişleri ───────────────────────────────────────────────

// ── Ses Ayarları ──────────────────────────────────────────────────
window.musicEnabled = localStorage.getItem('sadrazam_music') !== 'off';
window.sfxEnabled   = localStorage.getItem('sadrazam_sfx')   !== 'off';

// ── Deneyimli Mod (opsiyonel etki önizlemesi) — varsayılan KAPALI ──
// D2 (6 Ekim 2026): Deneyimli Mod ayarlardan kaldırıldı (Tahkik / Usturlap / Tahkik reklamını işlevsiz
// kılıyordu: açıkken her kartta yön bedava görünüyor, Tahkik düğmesi hiç çıkmıyordu). Daha önce açmış
// oyuncu kapatamaz hale gelmesin diye herkes için kapalı. Kod yolları (previewMode) duruyor.
window.previewMode = false;
try { localStorage.setItem('sadrazam_preview_mode', 'off'); } catch (e) {}

// ── Zorluk Kademeleri — varsayılan "normal" mevcut dengeyi bire bir korur ──
let difficultyId = localStorage.getItem('sadrazam_difficulty') || 'normal';
const DIFFICULTY_MODS = {
  kolay:    { drain: 0.7, healthDecay: 0.7 },
  normal:   { drain: 1,   healthDecay: 1   },
  zor:      { drain: 1.4, healthDecay: 1.3 },
  zor_asc1: { drain: 1.6, healthDecay: 1.45 }, // Ascension: "Kadim Vezir +1" — yıl 20+ hayatta kalınca açılır
};
function isDifficultyPremiumLocked(id) {
  // "normal" (Sadrazam) her zaman ücretsiz — sadece alternatif zorluklar Tam Sürüm gerektirir
  return id !== 'normal' && FREEMIUM_ENABLED && !isFullVersionUnlocked();
}
function getDifficultyMod() {
  // Savunma: localStorage'da eski/geçersiz bir zorluk kalmış olsa bile (Tam Sürüm kaybedilmiş vb.)
  // gerçek oyun mekaniği asla kilitli bir zorlukla çalışmaz — tek doğruluk noktası burası.
  if (isDifficultyPremiumLocked(difficultyId)) return DIFFICULTY_MODS.normal;
  return DIFFICULTY_MODS[difficultyId] || DIFFICULTY_MODS.normal;
}
function selectDifficulty(id) {
  if (!DIFFICULTY_MODS[id]) return;
  if (id === 'zor_asc1' && !isAscensionUnlocked()) return;
  if (isDifficultyPremiumLocked(id)) {
    showPaywallScreen(true);
    return;
  }
  difficultyId = id;
  localStorage.setItem('sadrazam_difficulty', id);
  document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.toggle('active', b.dataset.diff === id));
  if (window.playSelectConfirm) playSelectConfirm();
}
function isAscensionUnlocked() {
  return localStorage.getItem('sadrazam_ascension_unlocked') === '1';
}
function updateDifficultyLockUI() {
  document.querySelectorAll('.difficulty-btn').forEach(b => {
    const id = b.dataset.diff;
    if (id === 'normal') return;
    b.classList.toggle('locked', isDifficultyPremiumLocked(id));
  });
  // Kilitliyken oyun mekaniği zaten normal'e döner (getDifficultyMod savunması) —
  // görünen seçim de tutarlı olsun diye kilitli bir zorluk aktif görünmesin.
  if (isDifficultyPremiumLocked(difficultyId)) {
    document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.toggle('active', b.dataset.diff === 'normal'));
  }
}
function updateAscensionButtonVisibility() {
  const btn = document.getElementById('difficulty-btn-ascension');
  if (!btn) return;
  btn.classList.toggle('hidden', !isAscensionUnlocked());
  // Kilit kaldırıldıktan sonra hâlâ seçili olmayan bir zorlukta duruyorsak aktif görünümü düzelt
  btn.classList.toggle('active', difficultyId === 'zor_asc1');
}
updateAscensionButtonVisibility();

// ── Freemium: RevenueCat Entegrasyonu ──────────────────────────────
const REVENUECAT_API_KEY   = "appl_KlZySfvjUxObiFRjoLxjswysoic";   // RevenueCat > Project Settings > API Keys > Apple App Store
const REVENUECAT_ENTITLEMENT_ID = "full_version";               // RevenueCat > Entitlements'ta verdiğin identifier

// GÜVENLİK KİLİDİ: Gerçek API key girilmeden paywall tetiklenmesin —
// yoksa satın alma çalışmadan oyuncular 3. yılda kilitli kalır.
// REVENUECAT_API_KEY güncellendiği an bu otomatik true olur.
const FREEMIUM_ENABLED = REVENUECAT_API_KEY !== "REVENUECAT_IOS_API_KEY_BURAYA";

let _rcReady = false;
let _rcOfferingPackage = null; // satın alma sırasında kullanılacak Package objesi

// Hızlı yerel önbellek: RevenueCat'e her seferinde sormadan önce buna bakılır.
// Gerçek doğruluk kaynağı her zaman getCustomerInfo() / restorePurchases()'tir.
function isFullVersionUnlocked() {
  return localStorage.getItem('sadrazam_full_unlocked') === '1';
}
function _setFullVersionUnlocked(unlocked) {
  localStorage.setItem('sadrazam_full_unlocked', unlocked ? '1' : '0');
  if (typeof updateNoAdsUI === 'function') updateNoAdsUI(); // Tam Sürüm reklamsızı da içerir
  try { _updateFullVersionBtn(); } catch (e) {}
}
// 8 Ekim 2026: Tam Sürüm sahibine menüde "TAM SÜRÜM · SENİN" yazar; dokununca satın alma
// ekranı yerine kısa bir "zaten sende" penceresi açılır (eskiden ödeme ekranı açılıyordu).
function _updateFullVersionBtn() {
  const b = document.getElementById("btn-full-version"); if (!b || b.classList.contains("starter-band")) return;
  const own = isFullVersionUnlocked(), sp = b.querySelector("span[data-i18n]");
  b.classList.toggle("owned", own);
  if (sp) { const k = own ? "btn.full_owned" : "btn.full_version"; if (sp.getAttribute("data-i18n") !== k) sp.setAttribute("data-i18n", k); const v = window.t ? window.t(k) : ""; if (v && v !== k && sp.innerHTML !== v) sp.innerHTML = v; }
}
function _showFullOwnedInfo() {
  if (document.getElementById("full-owned")) return;
  const en = window.LANG === 'en';
  const ov = document.createElement("div");
  ov.id = "full-owned"; ov.className = "info-panel-overlay";
  ov.innerHTML = `<div class="ip-box fo-box"><span class="ferman ferman-sm fo-seal" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" width="26" height="26"><path d="M5 16L3 6l5 4 4-6 4 6 5-4-2 10H5z"/><path d="M5 19h14"/></svg></span>
      <div class="ip-title">${en ? "FULL VERSION IS YOURS" : "TAM SÜRÜM SENİN"}</div><div class="ip-div"></div>
      <ul class="fo-list"><li>${en ? "No year limit: rule for as long as you survive" : "Yıl sınırı yok: ayakta kalabildiğin sürece hüküm sür"}</li><li>${en ? "No ads between reigns" : "Saltanatlar arasında reklam yok"}</li><li>${en ? "Every sultan, era and ending is open to you" : "Bütün sultanlar, dönemler ve sonlar sana açık"}</li></ul>
      <p class="fo-thanks">${en ? "Thank you for supporting the Divan." : "Divan'a destek olduğun için teşekkürler."}</p>
      <button type="button" class="fo-close">${en ? "CLOSE" : "KAPAT"}</button></div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  const close = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 250); };
  ov.querySelector(".fo-close").onclick = close;
  ov.addEventListener("click", e => { if (e.target === ov) close(); });
}
function _applyCustomerInfo(customerInfo) {
  // Hoşgeldin Kesesi de Tam Sürüm'ü açar — RevenueCat entitlement'ına bağlanmasa
  // bile satın alınmış ürün listesinden okunur (Reklamsız ile aynı yöntem).
  const active = !!customerInfo?.entitlements?.active?.[REVENUECAT_ENTITLEMENT_ID]
    || _customerOwnsProduct(customerInfo, STARTER_PRODUCT_ID)
    || _customerOwnsProduct(customerInfo, BUNDLE_PRODUCT_ID);
  _setFullVersionUnlocked(active);
  _applyNoAdsFromCustomerInfo(customerInfo);
  return active;
}

// ── Reklamsız ──
// RevenueCat'te ayrı bir entitlement gerektirmesin diye doğrudan satın alınmış
// ürün listesine bakılıyor (non-consumable, allPurchasedProductIdentifiers'ta kalıcı durur).
// 5 Ekim 2026: Tam Sürüm reklamsızı da içerir (Tam Sürüm sahibi geçiş reklamı görmez).
function isAdFreeUnlocked() {
  return localStorage.getItem('sadrazam_noads') === '1' || isFullVersionUnlocked();
}
function _setAdFreeUnlocked(unlocked) {
  localStorage.setItem('sadrazam_noads', unlocked ? '1' : '0');
  updateNoAdsUI();
  if (typeof updateBundleUI === 'function') updateBundleUI();
}
function _customerOwnsProduct(customerInfo, productId) {
  if (!customerInfo) return false;
  if ((customerInfo.allPurchasedProductIdentifiers || []).includes(productId)) return true;
  return (customerInfo.nonSubscriptionTransactions || []).some(tx => tx?.productIdentifier === productId);
}
function _applyNoAdsFromCustomerInfo(customerInfo) {
  if (!customerInfo) return;
  _setAdFreeUnlocked(_customerOwnsProduct(customerInfo, NOADS_PRODUCT_ID)
    || _customerOwnsProduct(customerInfo, BUNDLE_PRODUCT_ID));
}

async function initRevenueCat() {
  if (!FREEMIUM_ENABLED) return; // API key henüz girilmedi
  const RC = window.RevenueCatPurchases;
  if (!RC || !window.Capacitor?.isNativePlatform?.()) return; // web/tarayıcıda satın alma yok
  try {
    await RC.configure({ apiKey: REVENUECAT_API_KEY });
    _rcReady = true;
    // Kalıcı yedekten geri yüklendiyse (vault.js): RevenueCat yeni kurulumu tanımaz ve Tam Sürüm'ü kapalı sayar —
    // satın almalar App Store'dan sessizce eşitlenir (şifre sormaz). Başarana kadar her açılışta denenir.
    try {
      if (localStorage.getItem("sadrazam_vault_sync_due") === "1" && typeof RC.syncPurchases === "function") {
        await RC.syncPurchases();
        localStorage.removeItem("sadrazam_vault_sync_due");
      }
    } catch (e) { console.warn("[vault] satın alma eşitlemesi sonraya kaldı", e); }
    const { customerInfo } = await RC.getCustomerInfo();
    _applyCustomerInfo(customerInfo);
    processAkceTransactions(customerInfo); // uygulama kapalıyken redeem edilmiş promosyon kodu varsa hemen işle
    const offerings = await RC.getOfferings();
    const pkgs = offerings?.current?.availablePackages || [];
    _rcOfferingPackage = pkgs[0] || null;
    updatePaywallPriceUI();
    initAkceProduct();
    // Kaynağı ne olursa olsun (buton satın alması, promosyon/hediye kodu,
    // restore, başka cihaz) HER customerInfo güncellemesinde akçe işlemlerini
    // tara — promosyon kodları uygulamanın kendi satın alma akışını hiç
    // tetiklemediği için bu, akçenin işlenmesini sağlayan TEK güvenilir yol.
    RC.addCustomerInfoUpdateListener((info) => {
      _applyCustomerInfo(info);
      processAkceTransactions(info);
    });
  } catch (e) {
    console.warn('RevenueCat init hatası:', e);
  }
}

// ── Akçe Satın Alma ─────────────────────────────────────────────────
// KİLL SWITCH: sorun çıkarsa false yap — "AKÇE AL" butonu eski "Yakında!"
// mesajına döner, satın alma arayüzü tamamen devreden çıkar. Kod silinmez,
// AKCE_SYSTEM_ENABLED tekrar true yapılınca aynen çalışmaya devam eder.
const AKCE_SYSTEM_ENABLED = true;

let _akceProducts = {}; // productId -> RevenueCat StoreProduct (consumable, entitlement'a bağlı değil)
let _noadsProduct = null; // Reklamsız StoreProduct (non-consumable)
let _bundleProduct = null; // Tam Sürüm + Reklamsız StoreProduct (non-consumable)

async function initAkceProduct() {
  if (!AKCE_SYSTEM_ENABLED) return;
  const RC = window.RevenueCatPurchases;
  if (!RC || !_rcReady) return;
  try {
    const { products } = await RC.getProducts({ productIdentifiers: [...AKCE_PACKS.map(p => p.productId), ...AF_PACKS.map(p => p.productId), NOADS_PRODUCT_ID, BUNDLE_PRODUCT_ID] });
    _akceProducts = {};
    _noadsProduct = null;
    _bundleProduct = null;
    (products || []).forEach(p => {
      if (p.identifier === NOADS_PRODUCT_ID) _noadsProduct = p;
      else if (p.identifier === BUNDLE_PRODUCT_ID) _bundleProduct = p;
      else _akceProducts[p.identifier] = p;
    });
    updateAkcePriceUI();
    updateAfPriceUI();
    updateNoAdsUI();
    updateBundleUI();
    updateStarterUI();
  } catch (e) {
    console.warn('Akçe ürünleri alınamadı:', e);
  }
}

// ── Hoşgeldin Kesesi (27 Eylül 2026, 29 Eylül'de Tam Sürüm + 30 akçe oldu) ──
// 5. oyun bittikten sonra ana menüye dönülünce BİR KEZ "Ferman Mührü"
// penceresiyle teklif edilir (ürün o an mağazadan gelmediyse sonraki dönüşte).
// Satın alınana kadar Market'te Akçe Keseleri'nin üstünde durur. Tam Sürüm'e
// zaten sahip olana gösterilmez (aynı şeyi iki kez satmayalım).
const STARTER_BOUGHT_KEY = "sadrazam_starter_bought";
const STARTER_SEEN_KEY = "sadrazam_starter_offer_seen";
const STARTER_AFTER_GAMES = 5;
function isStarterBought() { try { return localStorage.getItem(STARTER_BOUGHT_KEY) === "1"; } catch (e) { return false; } }
function _markStarterBought() {
  try { localStorage.setItem(STARTER_BOUGHT_KEY, "1"); } catch (e) {}
  document.getElementById("starter-pack-btn")?.classList.add("gone");
}
// Teklif gösterilebilir mi: ürün mağazadan geldiyse (ya da test modunda sabit fiyatla)
function _starterAvailable() {
  if (!AKCE_SYSTEM_ENABLED || isStarterBought() || isFullVersionUnlocked()) return false;
  return !!_akceProducts[STARTER_PRODUCT_ID] || !FREEMIUM_ENABLED;
}
function _starterPrice() { return _akceProducts[STARTER_PRODUCT_ID]?.priceString || AKCE_FALLBACK_PRICES[30]; }
// Karşılaştırma: ayrı ayrı alınsa tutacağı fiyat = Tam Sürüm + 30 akçe (20'lik
// kese × 1,5). Kuruş cinsinden, mağazanın kendi para birimiyle; üç fiyattan
// biri eksikse ya da para birimleri farklıysa gösterilmez.
function _starterNormalCents() {
  const p = _akceProducts[STARTER_PRODUCT_ID], p20 = _akceProducts["com.rakuappdigital.sadrazam.akce20"];
  const full = _rcOfferingPackage?.product;
  if (!p || !p20 || !full) return null;
  if (typeof p.price !== "number" || typeof p20.price !== "number" || typeof full.price !== "number") return null;
  if (!p.currencyCode || p.currencyCode !== p20.currencyCode || p.currencyCode !== full.currencyCode) return null;
  return { normal: Math.round(full.price * 100) + Math.round(Math.round(p20.price * 100) * 1.5), now: Math.round(p.price * 100), currency: p.currencyCode };
}
function _starterNormalPrice() {
  const c = _starterNormalCents();
  if (c) {
    try { return new Intl.NumberFormat(window.LANG === 'en' ? 'en-US' : 'tr-TR', { style: 'currency', currency: c.currency, currencyDisplay: 'narrowSymbol' }).format(c.normal / 100); } catch (e) {}
    return "";
  }
  return FREEMIUM_ENABLED ? "" : "₺66,97"; // test modu: Tam Sürüm ₺39,99 + 20 akçe ₺17,99 × 1,5
}
// İndirim yüzdesi (ör. 33); hesaplanamazsa 0
function _starterDiscountPct() {
  const c = _starterNormalCents();
  if (!c) return FREEMIUM_ENABLED ? 0 : 33;
  return c.normal > c.now ? Math.round((1 - c.now / c.normal) * 100) : 0;
}
function updateStarterUI() {
  const btn = document.getElementById("starter-pack-btn");
  if (!btn) return;
  const en = window.LANG === 'en';
  btn.classList.toggle("gone", !_starterAvailable());
  const n = btn.querySelector(".starter-name"), sub = btn.querySelector(".starter-sub");
  if (n) n.textContent = en ? "WELCOME POUCH" : "HOŞGELDİN KESESİ";
  if (sub) sub.textContent = en ? "Full Version (ad-free) + 30 akce · one time" : "Tam Sürüm (reklamsız) + 30 akçe · tek seferlik";
}
function maybeShowStarterOffer() {
  if (document.getElementById("starter-offer")) return;
  let games = 0, seen = false;
  try { games = parseInt(localStorage.getItem('sadrazam_games_played') || '0', 10); seen = localStorage.getItem(STARTER_SEEN_KEY) === "1"; } catch (e) { return; }
  if (seen || games < STARTER_AFTER_GAMES || !_starterAvailable()) return;
  if (introScreen.style.display === "none") return; // ana menüde değilsek bekle
  if (document.querySelector("#rating-overlay, #katib-overlay, #daily-gift-overlay, #notif-ask, #seal-ov, #seal-swap")) return;
  try { localStorage.setItem(STARTER_SEEN_KEY, "1"); if (!localStorage.getItem(STARTER_BAND_AT)) localStorage.setItem(STARTER_BAND_AT, String(Date.now())); } catch (e) {}
  showStarterOffer();
}
// A4 (7 Ekim 2026): teklif gösterildikten sonra 48 saat boyunca ana menüdeki "Tam Sürümü Aç"
// düğmesi gerçek geri sayımlı Hoşgeldin Kesesi bandına dönüşür (aynı yer, aynı yükseklik — küçük
// ekran sığması bozulmaz). Süre bitince ya da kese alınınca / Tam Sürüm açılınca eski düğme döner.
const STARTER_BAND_AT = "sadrazam_starter_band_at", STARTER_BAND_MS = 48 * 3600 * 1000;
function _starterBandLeft() {
  let at = 0; try { at = +localStorage.getItem(STARTER_BAND_AT) || 0; } catch (e) {}
  if (!at || !_starterAvailable()) return 0;
  const left = at + STARTER_BAND_MS - Date.now();
  return left > 0 ? left : 0;
}
function _updateStarterBand() {
  const b = document.getElementById("btn-full-version"); if (!b) return;
  if (b._orig == null) b._orig = b.innerHTML;
  const left = _starterBandLeft(), on = left > 0, en = window.LANG === 'en';
  if (on !== b.classList.contains("starter-band") || (on && b._lang !== window.LANG)) {
    b.classList.toggle("starter-band", on);
    b._lang = window.LANG;
    b.innerHTML = on
      ? `<span class="ferman sb-seal"><span class="famt">30</span></span><span class="sb-t"><b>${en ? "WELCOME POUCH" : "HOŞGELDİN KESESİ"}</b><small>${en ? "Full Version + 30 akce" : "Tam Sürüm + 30 akçe"} · <i class="sb-tm"></i></small></span><span class="sb-p">${_starterPrice()}</span>`
      : b._orig;
    if (!on && window.applyI18nHTML) window.applyI18nHTML();
    if (!on) _updateFullVersionBtn();
  }
  if (on) {
    const h = Math.floor(left / 3600000), m = Math.floor(left % 3600000 / 60000), sec = Math.floor(left % 60000 / 1000);
    const tm = b.querySelector(".sb-tm");
    if (tm) tm.textContent = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
}
function showStarterOffer() {
  const en = window.LANG === 'en';
  const price = _starterPrice(), normal = _starterNormalPrice(), pct = _starterDiscountPct();
  const cmpTail = pct ? (en ? `${pct}% off` : `%${pct} indirimli`) : (en ? "one time only" : "bir defaya mahsus");
  const ov = document.createElement("div");
  ov.id = "starter-offer";
  ov.innerHTML = `<div class="so-wrap">
      <div class="so-scroll">
        <div class="so-once">${en ? "A ONE-TIME DECREE" : "TEK SEFERLİK FERMAN"}</div>
        <div class="so-title">${en ? "WELCOME POUCH" : "HOŞGELDİN KESESİ"}</div>
        <p class="so-text">${en ? "For the Grand Vizier newly come to the Divan: every year of the reign is opened, and a pouch is granted from the treasury." : "Divan'a yeni adım atan sadrazama: saltanatın bütün yılları açılır, hazineden de bir kese çıkarılır."}</p>
        <div class="so-seal"><div class="n">30</div><div class="u">${en ? "AKCE" : "AKÇE"}</div><div class="plus">+ ${en ? "FULL VERSION" : "TAM SÜRÜM"}</div></div>
        <ul class="so-list">
          <li>${en ? "<b>Full Version</b> · no year limit, no ads" : "<b>Tam Sürüm</b> · yıl sınırı yok, reklam yok"}</li>
          <li>${en ? "<b>30 akce</b> · for Second Chances" : "<b>30 akçe</b> · İkinci Şans için"}</li>
        </ul>
        <p class="so-cmp">${normal ? `<span class="so-strike">${normal}</span> · ` : ""}${cmpTail}</p>
      </div>
      <button class="so-buy" type="button">${en ? "ACCEPT THE SEAL" : "MÜHRÜ KABUL ET"} · ${price}</button>
      <div class="so-status" aria-live="polite"></div>
      <button class="so-later" type="button">${en ? "Later" : "Daha sonra"}</button>
    </div>`;
  document.body.appendChild(ov);
  const close = () => { ov.classList.remove("visible"); setTimeout(() => ov.remove(), 250); };
  const buy = ov.querySelector(".so-buy"), status = ov.querySelector(".so-status");
  ov.querySelector(".so-later").onclick = close;
  buy.onclick = async () => {
    buy.disabled = true;
    const ok = await purchaseAkcePack(30, status);
    if (ok) { updateAkceUI(); setTimeout(close, 1300); } else buy.disabled = false;
  };
  requestAnimationFrame(() => ov.classList.add("visible"));
}

// G3-A2 (7 Ekim 2026): Market sekmeleri — üç bölüm aynı, yalnız biri görünür
function _marketTab(tab) {
  const map = { akce: "market-akce", items: "market-items", cosm: "market-cosmetic", af: "market-af" };
  if (!map[tab]) tab = "akce";
  document.querySelectorAll("#market-tabs .market-tab").forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
  for (const [k, id] of Object.entries(map)) document.getElementById(id)?.classList.toggle("tab-off", k !== tab);
}
function _marketShowAkce() {
  _marketTab("akce");
  setTimeout(() => document.getElementById("market-akce")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
}
// Kesenin fiyatı (sayı): mağazadan; test modunda yedek fiyattan
function _packPriceNum(amount) {
  const pack = AKCE_PACKS.find(p => p.amount === amount);
  const pr = pack && _akceProducts[pack.productId];
  if (pr && typeof pr.price === "number") return { v: pr.price, cur: pr.currencyCode || "" };
  if (!FREEMIUM_ENABLED && AKCE_FALLBACK_PRICES[amount]) return { v: parseFloat(AKCE_FALLBACK_PRICES[amount].replace(/[^\d,]/g, "").replace(",", ".")), cur: "TRY" };
  return null;
}
function updateAkcePriceUI() {
  const en = window.LANG === 'en';
  const base = _packPriceNum(10);
  document.querySelectorAll('.akce-pack-btn').forEach(btn => {
    const amount = parseInt(btn.dataset.amount, 10);
    const pack = AKCE_PACKS.find(p => p.amount === amount);
    const priceEl = btn.querySelector('.price-in');
    if (!priceEl || !pack) return;
    const realPrice = _akceProducts[pack.productId]?.priceString;
    if (realPrice) {
      priceEl.textContent = realPrice;
    } else if (!FREEMIUM_ENABLED) {
      priceEl.textContent = AKCE_FALLBACK_PRICES[amount] || '';
    } else {
      priceEl.textContent = '…';
    }
    // 8 Ekim 2026: "N İkinci Şans" karşılığı kaldırıldı (kullanıcı: akçe yalnız hak almak içinmiş gibi
    // görünüyordu). Gerçek fiyattan hesaplanan değer rozeti duruyor.
    // M-A (6 Aralık 2026): her kesede akçe başına fiyat (gerçek fiyattan), değer rozeti kısa ("+%25")
    const p = _packPriceNum(amount);
    const per = btn.querySelector('.pack-per');
    if (per) { const u = p && p.cur ? _fmtMoney(p.v / amount, p.cur) : ""; per.textContent = u ? (en ? `${u}/akce` : `${u}/akçe`) : ""; }
    const val = btn.querySelector('.pack-value');
    if (val) {
      let pct = 0;
      if (base && p && base.v > 0 && p.v > 0 && base.cur === p.cur) pct = Math.round(((base.v / 10) / (p.v / amount) - 1) * 100);
      val.textContent = pct >= 10 ? (en ? `+${pct}%` : `+%${pct}`) : "";
      btn.dataset.pct = String(pct);
      // 13 Kasım 2026: en avantajlı rozeti artık en büyük (200'lük) kesede; 10'luk taban fiyattan hesaplanır.
      // 6 Aralık 2026 (M-A): fiyat henüz gelmediyse de (web, simülatör, mağaza geç yanıt) 200 öne çıkar — tasarım
      // fiyata bağlı kalmasın; fiyat gelip 200 gerçekten avantajlı DEĞİLSE (hatalı fiyat) öne çıkmaz.
      const known = !!(base && p && base.v > 0 && p.v > 0 && base.cur === p.cur);
      btn.classList.toggle("best", amount === 200 && (known ? pct >= 10 : true));
    }
  });
  _marketFeaturePack();
  _akceHeroFill(base);
}
// Para biçimi (mağaza para birimiyle): TRY → "₺199,80", USD → "$19.80"; 0,1'in altı 3 basamak
function _fmtMoney(v, cur) {
  if (!cur || !(v > 0)) return "";
  try {
    const loc = cur === "TRY" ? "tr-TR" : (window.LANG === 'en' ? "en-US" : "tr-TR");
    const d = v < 0.1 ? 3 : 2;
    return new Intl.NumberFormat(loc, { style: "currency", currency: cur, minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  } catch (e) { return ""; }
}
// M-A "Hazine Kesesi" (6 Aralık 2026, kullanıcı seçimi): öne çıkan 200'lük kese büyük kart — üç mühür, başlık,
// 10'lukla kıyas (gerçek fiyattan: 20 × 10'luk fiyatı, üstü çizili), "fiyat · SATIN AL", akçe başına fiyat.
// Yalnız .mkt-featured iken (gerçek fiyat geldiyse) görünür; fiyat yoksa eski 2×2 düzen aynen kalır.
function _akceHeroFill(base) {
  const btn = document.querySelector('#akce-pack-grid .akce-pack-btn[data-amount="200"]');
  if (!btn) return;
  const en = window.LANG === 'en';
  let hero = btn.querySelector('.hero-body');
  if (!hero) {
    const fer = btn.querySelector('.ferman');
    const stack = document.createElement('div'); stack.className = 'hero-stack';
    stack.innerHTML = '<span class="hs hs1"></span><span class="hs hs2"></span>';
    if (fer) { fer.parentNode.insertBefore(stack, fer); stack.appendChild(fer); }
    hero = document.createElement('div'); hero.className = 'hero-body';
    hero.innerHTML = '<div class="hero-title"></div><div class="hero-cmp"></div>';
    stack.insertAdjacentElement('afterend', hero);
    const perl = document.createElement('div'); perl.className = 'hero-per';
    btn.appendChild(perl);
    const flag = document.createElement('div'); flag.className = 'hero-flag'; flag.setAttribute('aria-hidden', 'true'); // R-C bordo flama
    btn.appendChild(flag);
  }
  const p = _packPriceNum(200), pack = AKCE_PACKS.find(x => x.amount === 200);
  const priceStr = (pack && _akceProducts[pack.productId]?.priceString) || (!FREEMIUM_ENABLED ? AKCE_FALLBACK_PRICES[200] : "");
  const same = base && p && base.cur && base.cur === p.cur && base.v > 0 && p.v > 0;
  const pct = parseInt(btn.dataset.pct || "0", 10);
  hero.querySelector('.hero-title').textContent = en ? "TREASURY PURSE" : "HAZİNE KESESİ";
  const anchor = same ? _fmtMoney(base.v * 20, base.cur) : "";
  hero.querySelector('.hero-cmp').innerHTML = anchor && priceStr && base.v * 20 > p.v
    ? (en ? `With 10-akce purses <s>${anchor}</s> · here <b>${priceStr}</b>` : `10'luk keselerle <s>${anchor}</s> · burada <b>${priceStr}</b>`) : "";
  const u200 = p && p.cur ? _fmtMoney(p.v / 200, p.cur) : "", u10 = same ? _fmtMoney(base.v / 10, base.cur) : "";
  btn.querySelector('.hero-per').innerHTML = u200 ? (en ? `<b>${u200}</b> per akce` : `akçe başına <b>${u200}</b>`) + (u10 ? (en ? ` · ${u10} in the 10 purse` : ` · 10'luk kesede ${u10}`) : "") : "";
  const priceEl = btn.querySelector('.price-in');
  if (priceEl && priceStr && btn.classList.contains('best')) priceEl.textContent = `${priceStr} · ${en ? "BUY" : "SATIN AL"}`; // yalnız öne çıkan kesede
  // R-C (7 Aralık 2026): "2 KAT AKÇE" flaması — gerçek fiyattan (10'luk akçe başı / 200'lük akçe başı); fiyat yoksa ya da
  // kazanç 1,5 katın altındaysa boş kalır (gizlenir) — uydurma iddia yok
  const flagEl = btn.querySelector('.hero-flag');
  if (flagEl) {
    let html = "";
    if (same && btn.classList.contains('best')) {
      const kat = (base.v / 10) / (p.v / 200);
      if (kat >= 1.5) {
        const r = Math.abs(kat - Math.round(kat)) < 0.05 ? String(Math.round(kat)) : (Math.floor(kat * 10) / 10).toFixed(1);
        html = en ? `<b>${r}×</b><i>MORE</i><i>AKCE</i>` : `<b>${r.replace(".", ",")}</b><i>KAT</i><i>AKÇE</i>`;
      }
    }
    flagEl.innerHTML = html;
  }
  const rib = btn.querySelector('.best-ribbon');
  if (rib) rib.textContent = pct >= 90 ? (en ? "BEST VALUE · HALF-PRICE AKCE" : "EN AVANTAJLI · YARI FİYATINA AKÇE") : (en ? "BEST VALUE" : "EN AVANTAJLI");
}

// "Tek Öne Çıkan Paket" (6 Kasım 2026): en avantajlı paket (.best — yalnız gerçek fiyattan
// hesaplanan 100'lük paket ≥%10 avantajlıyken) ayrı, büyük bir kart olarak en üste alınır;
// diğer üçü altta küçük bir sırada. Yalnız DOM taşıma (appendChild/insertBefore) — düğmelerin
// kendisi hiç yeniden oluşturulmuyor, click dinleyicileri (satır ~3417) aynı elemente bağlı
// kaldığı için satın alma davranışı değişmiyor. .best hiç oluşmazsa (ör. gerçek fiyat henüz
// gelmediyse) grid eski 2×2 görünümünde kalır — bkz. mkt-featured sınıfı.
function _marketFeaturePack() {
  const grid = document.getElementById('akce-pack-grid');
  if (!grid) return;
  const bestBtn = grid.querySelector('.akce-pack-btn.best');
  let restWrap = document.getElementById('akce-pack-grid-rest');
  const en = window.LANG === 'en';
  document.getElementById('akce-panel')?.classList.toggle('mkt-a', !!bestBtn);
  if (bestBtn) {
    grid.classList.add('mkt-featured');
    let rh = document.getElementById('akce-rest-head');
    if (!rh) { rh = document.createElement('div'); rh.id = 'akce-rest-head'; }
    rh.textContent = en ? "OTHER PURSES" : "DİĞER KESELER";
    let ft = document.getElementById('akce-foot');
    if (!ft) { ft = document.createElement('div'); ft.id = 'akce-foot'; }
    ft.textContent = en ? "Akce buys cosmetics, items, Divan rooms and a Second Chance in hard times." : "Akçe; kozmetik, eşya, Divan odaları ve zor anda İkinci Şans içindir.";
    if (grid.firstElementChild !== bestBtn) grid.insertBefore(bestBtn, grid.firstElementChild);
    if (!restWrap) {
      restWrap = document.createElement('div');
      restWrap.id = 'akce-pack-grid-rest';
      grid.appendChild(restWrap);
    }
    grid.querySelectorAll('.akce-pack-btn:not(.best)').forEach(btn => {
      if (btn.parentElement !== restWrap) restWrap.appendChild(btn);
    });
    // 10 · 20 · 50 · 100 sırası (kullanıcı isteği) — taşınan düğmeler sayıya göre dizilir
    Array.prototype.slice.call(restWrap.querySelectorAll('.akce-pack-btn')).sort((a, b) => parseInt(a.dataset.amount, 10) - parseInt(b.dataset.amount, 10)).forEach(b => restWrap.appendChild(b));
    if (rh.nextElementSibling !== restWrap) grid.insertBefore(rh, restWrap);
    if (restWrap.nextElementSibling !== ft) restWrap.insertAdjacentElement('afterend', ft);
  } else if (restWrap) {
    grid.classList.remove('mkt-featured');
    // Daha önce öne çıkmış paket de dahil TÜM paketleri gerçek sırasına (10/20/50/100) göre geri koy.
    const items = Array.prototype.slice.call(grid.querySelectorAll('.akce-pack-btn'))
      .sort((a, b) => parseInt(a.dataset.amount, 10) - parseInt(b.dataset.amount, 10));
    items.forEach(btn => grid.appendChild(btn));
    restWrap.remove();
    document.getElementById('akce-rest-head')?.remove();
    document.getElementById('akce-foot')?.remove();
  }
}

function updateNoAdsUI() {
  const card = document.getElementById('noads-card');
  const priceEl = document.getElementById('noads-price');
  if (!card || !priceEl) return;
  const owned = isAdFreeUnlocked();
  card.classList.toggle('owned', owned);
  const btn = document.getElementById('noads-buy-btn');
  if (btn) btn.disabled = owned;
  if (owned && isFullVersionUnlocked() && localStorage.getItem('sadrazam_noads') !== '1') {
    priceEl.textContent = window.LANG === 'en' ? 'IN FULL VERSION' : 'TAM SÜRÜMDE';
  } else if (owned) {
    priceEl.textContent = (window.t && t('market.noads_owned')) || (window.LANG === 'en' ? 'OWNED' : 'SATIN ALINDI');
  } else if (_noadsProduct?.priceString) {
    priceEl.textContent = _noadsProduct.priceString;
  } else if (!FREEMIUM_ENABLED) {
    priceEl.textContent = NOADS_FALLBACK_PRICE;
  } else {
    priceEl.textContent = '…';
  }
}

// ── Tam Sürüm + Reklamsız paketi ──
// Sadece ikisine de sahip olmayana gösterilir (birine sahip olana aynı şeyi iki kez
// satmayalım). Ürün mağazadan gelmediyse (henüz onaylanmadıysa) gizli kalır.
// 5 Ekim 2026: paket satıştan kaldırıldı — Tam Sürüm artık reklamsızı da içeriyor.
// Sahiplik kontrolleri (BUNDLE_PRODUCT_ID) duruyor; satın almış biri varsa iki kilit de açık kalır.
function _bundleAvailable() {
  return false;
}
// Karşılaştırma: Tam Sürüm + Reklamsız ayrı ayrı (aynı para birimiyle); yoksa boş
function _bundleCompare() {
  const b = _bundleProduct, full = _rcOfferingPackage?.product, na = _noadsProduct;
  if (!b || !full || !na) return FREEMIUM_ENABLED ? null : { normal: "₺89,98", pct: 22 };
  if (typeof b.price !== "number" || typeof full.price !== "number" || typeof na.price !== "number") return null;
  if (!b.currencyCode || b.currencyCode !== full.currencyCode || b.currencyCode !== na.currencyCode) return null;
  const normal = Math.round(full.price * 100) + Math.round(na.price * 100), now = Math.round(b.price * 100);
  if (normal <= now) return null;
  let txt = "";
  try { txt = new Intl.NumberFormat(window.LANG === 'en' ? 'en-US' : 'tr-TR', { style: 'currency', currency: b.currencyCode, currencyDisplay: 'narrowSymbol' }).format(normal / 100); } catch (e) { return null; }
  return { normal: txt, pct: Math.round((1 - now / normal) * 100) };
}
function updateBundleUI() {
  const sec = document.getElementById('market-bundle');
  if (!sec) return;
  const show = _bundleAvailable();
  sec.classList.toggle('gone', !show);
  if (!show) return;
  const priceEl = document.getElementById('bundle-price');
  if (priceEl) priceEl.textContent = _bundleProduct?.priceString || (!FREEMIUM_ENABLED ? BUNDLE_FALLBACK_PRICE : '…');
  const cmp = _bundleCompare(), cmpEl = document.getElementById('bundle-compare');
  if (cmpEl) cmpEl.innerHTML = cmp ? `<s>${cmp.normal}</s> <em>${window.LANG === 'en' ? `${cmp.pct}% off` : `%${cmp.pct}`}</em>` : '';
}
async function purchaseBundle(statusEl) {
  if (isFullVersionUnlocked() && isAdFreeUnlocked()) return;
  const RC = window.RevenueCatPurchases;
  const status = statusEl || document.getElementById('akce-status');
  const isEN = window.LANG === 'en';
  if (!_rcReady || !RC) {
    if (status) status.textContent = isEN ? 'Purchases are not available right now.' : 'Satın alma şu an kullanılamıyor.';
    return;
  }
  if (!_bundleProduct) {
    if (status) status.textContent = isEN ? 'No product found. Try again shortly.' : 'Ürün bulunamadı, birazdan tekrar dene.';
    initAkceProduct();
    return;
  }
  if (status) status.textContent = isEN ? 'Processing…' : 'İşleniyor…';
  try {
    const result = await RC.purchaseStoreProduct({ product: _bundleProduct });
    // Satın alma döndüyse iki kilit de açık — customerInfo gecikse bile
    _applyCustomerInfo(result?.customerInfo);
    _setFullVersionUnlocked(true);
    _setAdFreeUnlocked(true);
    processAkceTransactions(result?.customerInfo);
    updateBundleUI();
    updateStarterUI();
    if (window.playSelectConfirm) playSelectConfirm();
    if (status) status.textContent = isEN ? 'Full Version unlocked, ads removed!' : 'Tam Sürüm açıldı, reklamlar kaldırıldı!';
    return true;
  } catch (e) {
    if (e?.userCancelled) {
      if (status) status.textContent = '';
    } else if (status) {
      status.textContent = isEN ? 'Purchase failed. Please try again.' : 'Satın alma başarısız oldu, tekrar dene.';
    }
  }
}

// ── Kişisel Mühür (4 Ekim 2026, kullanıcı onayı E) ──────────────────────
// 10 akçe, kalıcı. Oyuncunun 1–2 harfi + şekil (yuvarlak/sekizgen/tuğralı) + mum rengi.
// Resim dosyası yok: her seferinde SVG çizilir. Görünür: ferman kabulünde basılır, Divan
// Oturumu MÜHÜRLE düğmesi, Defter sayfası, Vakayiname. Sahibi ücretsiz yeniden düzenler.
// 6 Kasım 2026: prosedürel SVG mühür yerine kullanıcının 5 gerçek illüstrasyonu — sade (ücretsiz/
// varsayılan, HİÇ harf yazılmaz) + klasik/bronz/baskı/mücevher (ayrı ayrı satılır). Aynı
// kaftan/kalem/tuğra mimarisi: muhurOwn dizisi, muhurSel seçili tasarım; harfler ayrıca muhurTxt'te.
const MUHUR_IMG = {
  sade:     "assets/icons/item-muhur-sade.png",
  klasik:   "assets/icons/item-muhur-klasik.png",
  bronz:    "assets/icons/item-muhur-bronz.png",
  baski:    "assets/icons/item-muhur-baski.png",
  mucevher: "assets/icons/item-muhur-mucevher.png",
};
// Her tasarımın zemin rengine göre harf rengi — "baski" artık dolu mavi/lacivert zemin, altın harf gerekiyor.
const MUHUR_TXT_COLOR = { klasik: "#F0D28A", bronz: "#2a1d0a", baski: "#F0D28A", mucevher: "#F0D28A" };
const MUHUR_KEYS = ["klasik", "bronz", "baski", "mucevher"];
function _muhurOwnedK(k) { const o = _cosmGet(); return Array.isArray(o.muhurOwn) && o.muhurOwn.includes(k); }
function _muhurAny() { return MUHUR_KEYS.some(_muhurOwnedK); }
function _muhurAll() { return MUHUR_KEYS.every(_muhurOwnedK); }
function _muhurBuy(k) { const o = _cosmGet(); const own = Array.isArray(o.muhurOwn) ? o.muhurOwn : []; if (!own.includes(k)) own.push(k); o.muhurOwn = own; o.muhurSel = k; _cosmSet(o); }
function _muhurKey() {
  const sel = _cosmGet().muhurSel;
  // "sade" bilinçli seçimse sahip olunan başka bir mühür varsa bile ona geri düşme.
  if (sel === "sade") return "sade";
  if (sel && MUHUR_KEYS.includes(sel) && _muhurOwnedK(sel)) return sel;
  return MUHUR_KEYS.find(_muhurOwnedK) || "sade";
}
function _muhurTxt() { try { return (_cosmGet().muhurTxt || "").toLocaleUpperCase('tr').replace(/[^A-ZÇĞİÖŞÜ]/g, "").slice(0, 2); } catch (e) { return ""; } }
// Harfler yalnız ücretli bir tasarım giyiliyken basılır — sade'de hiçbir zaman yazı yok (kullanıcı kuralı).
function _personalSealSVG() {
  const k = _muhurKey(), txt = k === "sade" ? "" : _muhurTxt();
  // txt zaten _muhurTxt() içinde [A-ZÇĞİÖŞÜ] dışındaki her şey süzülerek geliyor, ayrıca escape gerekmiyor
  return `<span class="muhur-wrap"><img src="${MUHUR_IMG[k]}" alt="">${txt ? `<b class="muhur-txt" style="color:${MUHUR_TXT_COLOR[k]}">${txt}</b>` : ""}</span>`;
}
// M1-C (8 Ekim 2026, kullanıcı seçimi): mühür ayrı pencerede değil, Market satırında düzenlenir.
// Her değişiklik anında kaydedilir (Kaydet/Kapat yok → Market'e "geri dönememe" sorunu olamaz).
function renderMarketCosmetics() {
  const box = document.getElementById("market-cosmetic-list"); if (!box) return;
  const en = window.LANG === 'en', k = _muhurKey();
  const tiles = `<div class="cf-tiles">${MUHUR_KEYS.map(key => { const own = _muhurOwnedK(key), on = own && k === key, price = COSMETICS.muhur.opts.find(o => o[0] === key)[3];
    return `<button type="button" class="cf-tile${own ? " own" : ""}${on ? " on" : ""}" data-k="${key}" aria-label="${key}"><span class="cf-sw muhur-sw" style="background-image:url('${MUHUR_IMG[key]}')"></span><span class="cf-p">${on ? (en ? "ON" : "TAKILI") : own ? CF_TICK_SVG : `${price} ${AKCE_COIN_SVG}`}</span></button>`; }).join("")}</div>`;
  const txt = _muhurTxt();
  const editor = k !== "sade" ? `<div class="ms-ed">
      <label class="ms-l" for="ms-txt">${en ? "LETTERS (1–2)" : "HARFLER (1–2)"}</label>
      <input id="ms-txt" class="se-txt ms-txt" type="text" maxlength="2" autocomplete="off" autocapitalize="characters" value="${txt}">
      <div class="ms-ok" aria-live="polite"></div></div>` : `<p class="ms-hint">${en ? "The plain seal carries no initials. Choose a design below to add yours." : "Sade mühüre harf basılmaz. Harflerini eklemek için aşağıdan bir tasarım seç."}</p>`;
  box.innerHTML = `<div class="mc-row mc-seal open"><div class="mc-prev">${_personalSealSVG()}</div>
    <div class="mc-info"><div class="mc-name">${en ? "Personal Seal" : "Kişisel Mühür"}</div><div class="mc-desc">${en ? "Five designs. The plain one is already yours, free — the other four are sold separately, each with your initials. Pressed on your decrees, Divan decisions and Ledger pages. Classic/Bronze/Stamp add +1 decree reroll a year; Jewelled Imperial adds +1 Inquiry a year." : "Beş tasarım. Sade olan zaten ücretsiz senin — diğer dördü ayrı ayrı satılır, hepsinde baş harflerin basılır. Fermanlarına, Divan kararlarına ve Defter sayfalarına basılır. Klasik/Bronz/Baskı yılda +1 ferman değiştirme hakkı, Mücevherli Saltanat yılda +1 Tahkik hakkı verir."}</div>${tiles}${editor}</div></div>`;
  box.querySelectorAll(".cf-tile").forEach(b => b.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); showCosmVariantPreview("muhur", b.dataset.k); }));
  const inp = box.querySelector("#ms-txt"), okEl = box.querySelector(".ms-ok");
  if (!inp) return;
  let okT = 0;
  inp.addEventListener("input", () => {
    const o = _cosmGet(); o.muhurTxt = inp.value.toLocaleUpperCase('tr').replace(/[^A-ZÇĞİÖŞÜ]/g, "").slice(0, 2); _cosmSet(o); inp.value = o.muhurTxt;
    box.querySelector(".mc-seal .mc-prev").innerHTML = _personalSealSVG();
    okEl.textContent = o.muhurTxt ? (en ? "Saved ✓" : "Kaydedildi ✓") : (en ? "Write 1–2 letters" : "1–2 harf yaz");
    clearTimeout(okT); if (o.muhurTxt) okT = setTimeout(() => { if (okEl.isConnected) okEl.textContent = ""; }, 1800);
  });
}
// Kozmetik sekmesini (mühür + çini/kaftan/kalem) her zaman birlikte çiz; isteğe bağlı onay yazısı
function _renderCosmTab(msg) {
  renderMarketCosmetics();
  renderCosmeticRows();
  const scr = document.getElementById("akce-screen");
  if (scr && scr.classList.contains("visible")) _marketTab("cosm");
  const status = document.getElementById("akce-status");
  if (status && msg != null) status.textContent = msg;
}

// ── Market: Eşyalar (3 Ekim 2026) ──
// Oyun dışında 1 akçeyle alınır, "sandık"ta bekler (en fazla 3), bir sonraki saltanatın
// başında boş kutulara kalıcı olarak (kullanılana kadar) konur.
const ITEM_STASH_KEY = "sadrazam_item_stash";
const ITEM_STASH_MAX = 3;
function _getStash() { try { const a = JSON.parse(localStorage.getItem(ITEM_STASH_KEY) || "[]"); return Array.isArray(a) ? a.filter(id => ITEMS[id]) : []; } catch (e) { return []; } }
function _setStash(a) { try { localStorage.setItem(ITEM_STASH_KEY, JSON.stringify(a.slice(0, ITEM_STASH_MAX))); } catch (e) {} }
function _applyStashToSlots() {
  const st = _getStash(); if (!st.length) return 0;
  let n = 0;
  while (st.length && playerItems.indexOf(null) !== -1) {
    const slot = playerItems.indexOf(null), id = st.shift();
    playerItems[slot] = id; playerItemExpiry[slot] = null; uniqueItemsCollected.add(id); n++;
  }
  _setStash(st);
  if (n) updateItemBar();
  return n;
}
function renderMarketItems() {
  const box = document.getElementById("market-items-list"), info = document.getElementById("market-items-stash");
  if (!box) return;
  const en = window.LANG === 'en', stash = _getStash(), full = stash.length >= ITEM_STASH_MAX;
  if (info) info.textContent = en
    ? `In your chest: ${stash.length}/${ITEM_STASH_MAX} · placed in your slots when your next reign begins, kept until used`
    : `Sandığında: ${stash.length}/${ITEM_STASH_MAX} · bir sonraki saltanatın başında kutularına konur, kullanana kadar kalır`;
  box.innerHTML = Object.keys(ITEMS).filter(id => !ESYA_DUKKANI_EXCLUDED.includes(id)).map(id => {
    const itm = ITEMS[id], e = (en && window.EN_ITEMS) ? window.EN_ITEMS[id] : null;
    const owned = stash.filter(x => x === id).length;
    return `<div class="mi-row"><img class="mi-icon" src="${itm.icon}" alt=""><div class="mi-info"><div class="mi-name">${e ? e.name : itm.name}${owned ? ` <span class="mi-own">×${owned}</span>` : ""}</div><div class="mi-desc">${e ? e.desc : itm.desc}</div></div><button type="button" class="mi-buy" data-id="${id}" ${full ? "disabled" : ""}>${full ? (en ? "FULL" : "DOLU") : `${_itemPrice(id)} ${AKCE_COIN_SVG}`}</button></div>`;
  }).join("");
  box.querySelectorAll(".mi-buy").forEach(b => b.onclick = () => {
    const status = document.getElementById("akce-status");
    if (_getStash().length >= ITEM_STASH_MAX) return;
    if (!spendAkce(_itemPrice(b.dataset.id))) {
      if (status) status.textContent = en ? "Not enough akce. Pouches are below." : "Akçe yetmiyor. Keseler aşağıda.";
      _marketShowAkce();
      return;
    }
    const st = _getStash(); st.push(b.dataset.id); _setStash(st);
    if (window.playSelectConfirm) playSelectConfirm();
    if (status) status.textContent = en ? "Added to your chest." : "Sandığına eklendi.";
    updateAkceUI(); renderMarketItems();
  });
}

function showAkceScreen(tab) {
  const scr = document.getElementById('akce-screen');
  scr?.classList.add('visible');
  // İkinci Şans / Eşya Dükkanı gibi bir yerden akçe yetmediği için gelindiyse
  // Reklamsız bölümünü gizle, oyuncu doğrudan akçe keselerini görsün.
  scr?.classList.toggle('from-need', !!_akceReturnCallback);
  scr && (scr.scrollTop = 0);
  _marketTab(tab === "af" ? "af" : "akce"); // G3-A2 · MK-A: Af sekmesiyle de açılabilir
  updateAkceUI();
  updateAkcePriceUI();
  updateAfPriceUI();
  updateNoAdsUI();
  updateBundleUI();
  updateStarterUI();
  renderMarketItems();
  renderMarketCosmetics();
  renderCosmeticRows();
  const status = document.getElementById('akce-status');
  if (status) status.textContent = '';
  const afs = document.getElementById('af-status');
  if (afs) afs.textContent = '';
}
// ── MK-A: Market'in AF sekmesi ──
function _afAvailable() {
  if (!AKCE_SYSTEM_ENABLED) return false;
  return AF_PACKS.some(p => !!_akceProducts[p.productId]) || !FREEMIUM_ENABLED;
}
function _afPriceNum(amount) {
  const pack = AF_PACKS.find(p => p.amount === amount);
  const pr = pack && _akceProducts[pack.productId];
  if (pr && typeof pr.price === "number") return { v: pr.price, cur: pr.currencyCode || "" };
  if (!FREEMIUM_ENABLED && AF_FALLBACK_PRICES[amount]) return { v: parseFloat(AF_FALLBACK_PRICES[amount].replace(/[^\d,]/g, "").replace(",", ".")), cur: "TRY" };
  return null;
}
function _afPriceStr(amount) {
  const pack = AF_PACKS.find(p => p.amount === amount);
  const real = pack && _akceProducts[pack.productId]?.priceString;
  if (real) return real;
  if (!FREEMIUM_ENABLED) return AF_FALLBACK_PRICES[amount] || "";
  return "…";
}
function renderAfPacks() {
  const list = document.getElementById("af-pack-list");
  if (!list) return;
  const en = window.LANG === 'en';
  list.innerHTML = AF_PACKS.map(p => `<button type="button" class="af-pack${p.best ? " best" : ""}" data-amount="${p.amount}">
      ${p.best ? `<span class="af-flag">${en ? "MOST CHOSEN" : "EN ÇOK SEÇİLEN"}</span>` : ""}
      ${AF_ICON_SVG(50)}
      <span class="af-mid"><span class="af-name">${en ? `${p.amount} Royal Pardons` : `${p.amount} Af Fermanı`}</span><span class="af-per"></span></span>
      <span class="af-price">…</span></button>`).join("");
  list.querySelectorAll(".af-pack").forEach(b => b.addEventListener("click", () => {
    if (window.playButtonTap) playButtonTap();
    purchaseAfPack(parseInt(b.dataset.amount, 10));
  }));
}
function updateAfPriceUI() {
  const list = document.getElementById("af-pack-list");
  if (!list) return;
  if (!list.children.length || list.dataset.lang !== window.LANG) { renderAfPacks(); list.dataset.lang = window.LANG; }
  const en = window.LANG === 'en';
  list.querySelectorAll(".af-pack").forEach(b => {
    const amount = parseInt(b.dataset.amount, 10);
    b.querySelector(".af-price").textContent = _afPriceStr(amount);
    const p = _afPriceNum(amount), per = b.querySelector(".af-per");
    const u = p && p.cur ? _fmtMoney(p.v / amount, p.cur) : "";
    per.textContent = u ? (en ? `${u} each` : `tanesi ${u}`) : "";
  });
  updateAfUI();
}
let _afBusy = false;
async function purchaseAfPack(amount) {
  const RC = window.RevenueCatPurchases;
  const status = document.getElementById('af-status');
  const en = window.LANG === 'en';
  const pack = AF_PACKS.find(p => p.amount === amount);
  if (_afBusy) return false;
  if (!_rcReady || !RC || !pack) {
    if (status) status.textContent = en ? 'Purchases are not available right now.' : 'Satın alma şu an kullanılamıyor.';
    return false;
  }
  const product = _akceProducts[pack.productId];
  if (!product) {
    if (status) status.textContent = en ? 'No product found. Try again shortly.' : 'Ürün bulunamadı, birazdan tekrar dene.';
    return false;
  }
  _afBusy = true;
  const btns = [...document.querySelectorAll("#af-pack-list .af-pack")];
  btns.forEach(b => b.disabled = true);
  if (status) status.textContent = en ? 'Processing…' : 'İşleniyor…';
  const before = getAfBalance();
  try {
    const result = await RC.purchaseStoreProduct({ product });
    // addAf() doğrudan çağrılmıyor — processAkceTransactions() işlem numarasıyla tekilleştirir
    processAkceTransactions(result?.customerInfo);
    // customerInfo işlemi henüz içermiyorsa kısa süre yokla (ölüm ekranına dönünce Af hazır olsun)
    for (let i = 0; i < 6 && getAfBalance() <= before; i++) {
      await new Promise(r => setTimeout(r, 700));
      try { const { customerInfo } = await RC.getCustomerInfo(); processAkceTransactions(customerInfo); } catch (e) {}
    }
    _an("purchase", { product: "af" + amount });
    if (window.playSelectConfirm) playSelectConfirm();
    const got = getAfBalance() > before;
    if (status) status.textContent = got
      ? (en ? `+${amount} Royal Pardons added!` : `+${amount} Af Fermanı eklendi!`)
      : (en ? 'Purchase received — your pardons will appear shortly.' : 'Satın alma alındı — Af\'ların birazdan görünecek.');
    if (got) { try { showItemToast(en ? `+${amount} Royal Pardons` : `+${amount} Af Fermanı`); } catch (e) {} }
    if (_akceReturnCallback) setTimeout(() => hideAkceScreen(), 900);
    return true;
  } catch (e) {
    if (e?.userCancelled) { if (status) status.textContent = ''; }
    else if (status) status.textContent = en ? 'Purchase failed. Please try again.' : 'Satın alma başarısız oldu, tekrar dene.';
    return false;
  } finally {
    _afBusy = false;
    btns.forEach(b => b.disabled = false);
  }
}
// Ö-B: İkinci Şans penceresindeki parşömen kart
function _afCardHTML() {
  if (!AKCE_SYSTEM_ENABLED) return "";
  const n = getAfBalance(), en = window.LANG === 'en';
  if (n <= 0 && !_afAvailable()) return "";
  const sub = n > 0 ? (en ? `you hold ${n} · the Sultan forgives` : `elinde ${n} · Sultan affeder`)
                    : (en ? "none left · get some in the Market" : "elinde yok · Market'ten al");
  return `<button id="second-chance-af-btn" type="button" class="sc-af${n > 0 ? "" : " empty"}">${AF_ICON_SVG(42)}<span class="sc-af-txt"><span class="sc-af-t">${en ? "Royal Pardon" : "Af Fermanı"}</span><span class="sc-af-s">${sub}</span></span><span class="sc-af-go">${n > 0 ? (en ? "SEAL" : "MÜHÜRLE") : (en ? "GET" : "AL")}</span></button>`;
}
function hideAkceScreen() {
  document.getElementById('akce-screen')?.classList.remove('visible');
  // Yetersiz bakiye yüzünden buraya yönlendirilmişsek (İkinci Şans, Eşya
  // Dükkanı, vs.) kapanınca kaldığımız yere geri dönüyoruz — satın alınmış
  // olsun ya da olmasın, "Kapat"a basınca da aynı şekilde geri dönülür.
  if (_akceReturnCallback) {
    const cb = _akceReturnCallback;
    _akceReturnCallback = null;
    cb();
  }
}

// A9 (7 Ekim 2026): satın alma sonrası mühür töreni — balmumu mühür basılır, bakiye sayaç gibi
// dolar. Dokunmayı engellemez (pointer-events: none), 2,2 sn sonra kendiliğinden gider.
function _akceCeremony(amount, from, to) {
  document.getElementById("akce-ceremony")?.remove();
  const en = window.LANG === 'en';
  const el = document.createElement("div");
  el.id = "akce-ceremony";
  el.setAttribute("aria-live", "polite");
  el.innerHTML = `<div class="ac-ring"></div><div class="ferman ac-seal"><div class="famt">+${amount}</div><div class="funit">${en ? "AKCE" : "AKÇE"}</div></div>
    <div class="ac-bal">${en ? "Treasury" : "Hazinen"} <b>${from}</b> ${en ? "akce" : "akçe"}</div>`;
  document.body.appendChild(el);
  try { Haptics.achievement(); } catch (e) {}
  const b = el.querySelector(".ac-bal b");
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now(), dur = reduce ? 1 : 900;
  setTimeout(() => {
    const tick = (t) => {
      const k = Math.min(1, (t - t0 - 450) / dur);
      if (k >= 0) b.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1 && document.body.contains(el)) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, 0);
  requestAnimationFrame(() => el.classList.add("on"));
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 400); }, 2200);
}
async function purchaseAkcePack(amount, statusEl) {
  const RC = window.RevenueCatPurchases;
  const status = statusEl || document.getElementById('akce-status');
  const isEN = window.LANG === 'en';
  const pack = AKCE_PACKS.find(p => p.amount === amount);

  if (!_rcReady || !RC || !pack) {
    if (status) status.textContent = isEN ? 'Purchases are not available right now.' : 'Satın alma şu an kullanılamıyor.';
    return;
  }
  const product = _akceProducts[pack.productId];
  if (!product) {
    if (status) status.textContent = isEN ? 'No product found. Try again shortly.' : 'Ürün bulunamadı, birazdan tekrar dene.';
    return;
  }
  if (status) status.textContent = isEN ? 'Processing…' : 'İşleniyor…';
  const _balBefore = getAkceBalance();
  try {
    const result = await RC.purchaseStoreProduct({ product });
    // addAkce() doğrudan çağrılmıyor — processAkceTransactions() transactionIdentifier
    // bazlı tekilleştirme yapıyor, böylece customerInfo listener'ı aynı işlemi tekrar
    // görürse (her zaman görür) akçe iki kez eklenmez.
    processAkceTransactions(result?.customerInfo);
    _an("purchase", { product: pack.starter ? "welcome" : "akce" + amount });
    if (window.playSelectConfirm) playSelectConfirm();
    try { _akceCeremony(amount, _balBefore, Math.max(getAkceBalance(), _balBefore + amount)); } catch (e) {} // A9
    if (pack.starter) {
      _markStarterBought(); // customerInfo gecikse bile teklif bir daha çıkmasın
      // Hoşgeldin Kesesi Tam Sürüm'ü de açar — customerInfo gecikse bile hemen
      _applyCustomerInfo(result?.customerInfo);
      _setFullVersionUnlocked(true);
    }
    if (status) status.textContent = pack.starter
      ? (isEN ? `Full Version unlocked, +${amount} akce added!` : `Tam Sürüm açıldı, +${amount} akçe eklendi!`)
      : (isEN ? `+${amount} akce added!` : `+${amount} akçe eklendi!`);
    // Başka bir ekrandan (İkinci Şans, Eşya Dükkanı, vs.) yönlendirildiysek,
    // kısa bir onay anından sonra otomatik olarak oraya geri dön
    if (_akceReturnCallback && !statusEl) {
      setTimeout(() => hideAkceScreen(), 900);
    }
    return true;
  } catch (e) {
    if (e?.userCancelled) {
      if (status) status.textContent = '';
    } else if (status) {
      status.textContent = isEN ? 'Purchase failed. Please try again.' : 'Satın alma başarısız oldu, tekrar dene.';
    }
  }
}

async function purchaseNoAds() {
  if (isAdFreeUnlocked()) return;
  const RC = window.RevenueCatPurchases;
  const status = document.getElementById('akce-status');
  const isEN = window.LANG === 'en';

  if (!_rcReady || !RC) {
    if (status) status.textContent = isEN ? 'Purchases are not available right now.' : 'Satın alma şu an kullanılamıyor.';
    return;
  }
  if (!_noadsProduct) {
    if (status) status.textContent = isEN ? 'No product found. Try again shortly.' : 'Ürün bulunamadı, birazdan tekrar dene.';
    initAkceProduct(); // ürün listesi ilk açılışta gelmemiş olabilir, arka planda tekrar dene
    return;
  }
  if (status) status.textContent = isEN ? 'Processing…' : 'İşleniyor…';
  try {
    const result = await RC.purchaseStoreProduct({ product: _noadsProduct });
    // Satın alma başarıyla döndüyse ürün artık oyuncunun — customerInfo gecikse bile kilidi aç
    _setAdFreeUnlocked(true);
    _an("purchase", { product: "noads" });
    processAkceTransactions(result?.customerInfo);
    if (window.playSelectConfirm) playSelectConfirm();
    if (status) status.textContent = isEN ? 'Ads removed. Enjoy!' : 'Reklamlar kaldırıldı. Keyifli oyunlar!';
  } catch (e) {
    if (e?.userCancelled) {
      if (status) status.textContent = '';
    } else if (status) {
      status.textContent = isEN ? 'Purchase failed. Please try again.' : 'Satın alma başarısız oldu, tekrar dene.';
    }
  }
}

async function restoreMarketPurchases() {
  const RC = window.RevenueCatPurchases;
  const status = document.getElementById('akce-status');
  const isEN = window.LANG === 'en';
  if (!_rcReady || !RC) {
    if (status) status.textContent = isEN ? 'Purchases are not available right now.' : 'Satın alma şu an kullanılamıyor.';
    return;
  }
  if (status) status.textContent = isEN ? 'Restoring…' : 'Geri yükleniyor…';
  try {
    const { customerInfo } = await RC.restorePurchases();
    const fullUnlocked = _applyCustomerInfo(customerInfo); // Reklamsız da burada güncellenir
    processAkceTransactions(customerInfo);
    const restoredAny = fullUnlocked || isAdFreeUnlocked();
    if (status) status.textContent = restoredAny
      ? (isEN ? 'Purchases restored.' : 'Satın almalar geri yüklendi.')
      : (isEN ? 'No previous purchase found.' : 'Önceki bir satın alma bulunamadı.');
  } catch (e) {
    if (status) status.textContent = isEN ? 'Restore failed. Please try again.' : 'Geri yükleme başarısız oldu, tekrar dene.';
  }
}

document.querySelectorAll('.akce-pack-btn').forEach(btn => {
  btn.addEventListener('click', () => purchaseAkcePack(parseInt(btn.dataset.amount, 10)));
});
document.getElementById('akce-close-btn')?.addEventListener('click', hideAkceScreen);
document.getElementById('noads-buy-btn')?.addEventListener('click', purchaseNoAds);
document.getElementById('bundle-buy-btn')?.addEventListener('click', () => purchaseBundle());
document.getElementById('market-restore-btn')?.addEventListener('click', restoreMarketPurchases);

function updatePaywallPriceUI() {
  const el = document.getElementById('paywall-price');
  if (!el) return;
  const realPrice = _rcOfferingPackage?.product?.priceString;
  if (realPrice) {
    el.textContent = realPrice;
  } else if (!FREEMIUM_ENABLED) {
    // DEMO: RevenueCat henüz bağlanmadı — App Store Connect'te girilen
    // gerçek fiyatı önizleme amaçlı gösteriyoruz. Gerçek entegrasyonda
    // bu satır devreye girmez, gerçek priceString kullanılır.
    const isEN = window.LANG === 'en';
    el.textContent = isEN ? '$2.99' : '₺39,99'; // 7 Aralık 2026: Tam Sürüm TR ₺29,99 → ₺39,99
  } else {
    el.textContent = '…';
  }
  _updatePaywallTiles();
}

// Yeni paywall (3 Ekim 2026): iki seçenek, ortak kırmızı mühür (.ferman). Paket sadece
// mağazadan geldiyse ve oyuncu hiçbirine sahip değilse görünür; seçili olan satın alınır.
let _pwSel = 'bundle';
function _updatePaywallTiles() {
  const tb = document.getElementById('pw-tile-bundle'), tf = document.getElementById('pw-tile-full');
  if (!tb || !tf) return;
  const showB = _bundleAvailable();
  tb.style.display = showB ? '' : 'none';
  document.getElementById('paywall-tiles')?.classList.toggle('single', !showB);
  if (!showB) _pwSel = 'full';
  const bp = document.getElementById('paywall-bundle-price');
  if (bp) bp.textContent = _bundleProduct?.priceString || (!FREEMIUM_ENABLED ? BUNDLE_FALLBACK_PRICE : '…');
  const cmp = _bundleCompare(), bc = document.getElementById('paywall-bundle-cmp');
  if (bc) bc.innerHTML = cmp ? `<s>${cmp.normal}</s>` : '&nbsp;';
  [tf, tb].forEach(t => { const on = t.dataset.p === _pwSel; t.classList.toggle('sel', on); t.setAttribute('aria-pressed', String(on)); });
  const btn = document.getElementById('paywall-buy-btn'), en = window.LANG === 'en';
  if (btn) {
    const price = (_pwSel === 'bundle' ? document.getElementById('paywall-bundle-price') : document.getElementById('paywall-price'))?.textContent || '';
    const name = _pwSel === 'bundle' ? (en ? 'GET FULL + AD-FREE' : 'TAM + REKLAMSIZ AL') : (en ? 'UNLOCK FULL VERSION' : 'TAM SÜRÜMÜ AÇ');
    btn.textContent = price && price !== '…' ? `${name} · ${price}` : name;
  }
}
document.querySelectorAll('.pw-tile').forEach(t => t.addEventListener('click', () => { _pwSel = t.dataset.p; _updatePaywallTiles(); }));
async function _paywallBuy() {
  if (_pwSel === 'bundle' && _bundleAvailable()) {
    const ok = await purchaseBundle(document.getElementById('paywall-status'));
    if (ok && isFullVersionUnlocked()) unlockFullVersion();
    return;
  }
  purchaseFullVersion();
}

let _paywallFromMenu = false; // giriş ekranındaki "Tam Sürümü Aç" butonundan mı açıldı?

const PAYWALL_COPY = {
  limit: { tr: ["MÜHÜR HÂLÂ SENDE", "Sultan seni azletmedi; yalnızca ücretsiz sürümün iki yılı doldu. Saltanatını kaldığın yerden sürdür."],
           en: ["THE SEAL IS STILL YOURS", "The Sultan has not dismissed you; only the free version's two years are over. Continue your reign where you left off."] },
  start: { tr: ["DİVAN SENİ BEKLİYOR", "Ücretsiz sürümde her saltanat 2 yıl sürer. Tam Sürüm'le sınır kalkar, Divan'da istediğin kadar kalırsın."],
           en: ["THE DIVAN AWAITS YOU", "In the free version every reign lasts 2 years. The Full Version removes the limit; stay in the Divan as long as you can."] },
  menu:  { tr: ["DİVAN SENİ BEKLİYOR", "Sınırsız saltanat, yıl yıl fermanlar, reklamsız. Tek seferlik ödeme, abonelik yok."],
           en: ["THE DIVAN AWAITS YOU", "An unlimited reign, a decree every year, no ads. One-time payment, no subscription."] },
};
function showPaywallScreen(fromMenu = false) {
  _paywallFromMenu = fromMenu;
  {
    const en = window.LANG === 'en', ctx = fromMenu ? 'menu' : (_paywallAtGameStart ? 'start' : 'limit');
    const [ttl, txt] = PAYWALL_COPY[ctx][en ? 'en' : 'tr'];
    _an("paywall_shown", { ctx, year, cards: cardsPlayed });
    const te = document.getElementById('paywall-title'), xe = document.getElementById('paywall-text'), ke = document.getElementById('paywall-kicker');
    if (te) te.textContent = ttl; if (xe) xe.textContent = txt; if (ke) ke.textContent = en ? 'FULL VERSION' : 'TAM SÜRÜM';
    _pwSel = 'bundle';
  }
  const scr = document.getElementById('paywall-screen');
  if (scr) scr.classList.add('visible');
  scr?.classList.toggle('from-menu', fromMenu);
  updatePaywallPriceUI();
  _renderPaywallPersonal(fromMenu);
  const status = document.getElementById('paywall-status');
  if (status) status.textContent = '';
  const buyBtn = document.getElementById('paywall-buy-btn');
  if (buyBtn) buyBtn.style.display = '';
  // P3-C: yalnız 2. yıl sınırında (menüden/başlangıçtan/yumuşak tekliften değil)
  const sealBtn = document.getElementById('paywall-seal-btn');
  if (sealBtn) {
    const showSeal = !fromMenu && !_paywallAtGameStart && !_paywallSoftOffer && _sealAvailable();
    sealBtn.classList.toggle('hidden', !showSeal);
    if (showSeal) sealBtn.innerHTML = _sealOptHTML();
  }
  const quitBtn = document.getElementById('paywall-quit-btn');
  if (quitBtn) {
    const isEN = window.LANG === 'en';
    quitBtn.textContent = fromMenu ? (isEN ? 'Close' : 'Kapat')
      : _paywallAtGameStart ? (isEN ? 'Continue Free (2 years)' : 'Ücretsiz Devam Et (2 yıl)')
      : (isEN ? 'End This Reign' : 'Saltanatı Bitir');
  }
  // Demo modunda (gerçek RevenueCat bağlanmadan önce) sıfırlama linki göster
  const resetBtn = document.getElementById('paywall-demo-reset');
  if (resetBtn) {
    const showReset = !FREEMIUM_ENABLED && isFullVersionUnlocked();
    resetBtn.classList.toggle('hidden', !showReset);
  }
}
// Tam Sürüm ekranında kişisel bağlam: oyuncunun bekleyen kararları hangi
// yılda geri dönecekti (27 Eylül 2026). Menüden açıldıysa gösterilmez.
function _renderPaywallPersonal(fromMenu) {
  const txt = document.getElementById('paywall-text');
  let box = document.getElementById('paywall-personal');
  if (!box && txt) { box = document.createElement('div'); box.id = 'paywall-personal'; txt.insertAdjacentElement('afterend', box); }
  if (!box) return;
  box.innerHTML = '';
  if (fromMenu) return;
  const en = window.LANG === 'en';
  const esc = (t) => String(t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const items = scheduledCards.filter(sc => sc.src && sc.src.tr).sort((a, b) => a.afterCardsPlayed - b.afterCardsPlayed).slice(0, 2);
  if (!items.length) return;
  const lines = items.map(sc => {
    const y = Math.max(year, Math.floor(sc.afterCardsPlayed / CARDS_PER_YEAR) + 1);
    const q = esc(en ? sc.src.en : sc.src.tr);
    return `<li><span class="pc-q">“${q}”</span> ${en ? `— its result arrives in year ${y}.` : `kararınızın sonucu ${y}. yılda gelecek.`}</li>`;
  }).join('');
  const ids = scheduledCards.map(x => x.cardId);
  let knot = '';
  outer: for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (_findKnotCard(ids[i], ids[j])) { knot = `<li class="pc-knot">${en ? "Two of your decisions are about to meet." : "İki kararınız birleşmek üzere."}</li>`; break outer; }
  box.innerHTML = `<div class="pending-cons awaits"><div class="pc-title">${en ? "YOUR REIGN IS UNFINISHED" : "SALTANATINIZ YARIM KALDI"}</div><ul>${lines}${knot}</ul></div>`;
}

function hidePaywallScreen() {
  document.getElementById('paywall-screen')?.classList.remove('visible');
}

function showSoftPaywallOffer() {
  _paywallSoftOffer = true;
  showPaywallScreen(false);
  const quitBtn = document.getElementById('paywall-quit-btn');
  if (quitBtn) {
    const isEN = window.LANG === 'en';
    quitBtn.textContent = isEN ? 'Continue Playing' : 'Oynamaya Devam Et';
  }
}

document.getElementById('paywall-demo-reset')?.addEventListener('click', () => {
  _setFullVersionUnlocked(false);
  const isEN = window.LANG === 'en';
  showPaywallScreen(_paywallFromMenu);
  const status = document.getElementById('paywall-status');
  if (status) status.textContent = isEN ? 'Demo purchase reset.' : 'Demo satın alma sıfırlandı.';
});

async function unlockFullVersion() {
  hidePaywallScreen();
  try { _sealMenuRefresh(); } catch (e) {} // Tam Sürüm: mühürlü saltanat hemen açılır
  isPaywalled = false;
  if (_paywallAtGameStart) {
    // Oyun hiç başlamamıştı (3. yeniden başlatma paywall'ı) — direkt ilk kartı dağıt
    _paywallAtGameStart = false;
    if (!isGameOver) { saveGameState(); dealNext(); }
    return;
  }
  if (_paywallFromMenu) return; // menüden açıldıysa devam edecek bir oyun yok
  if (_paywallFromGuard) { // yıl zaten ilerlemişti (eski kayıt) — sadece devam et
    _paywallFromGuard = false;
    if (!isGameOver) { saveGameState(); dealNext(); }
    return;
  }
  advanceYear();
  if (!isGameOver && !isPaywalled) { saveGameState(); dealNext(); }
}

async function purchaseFullVersion() {
  const RC = window.RevenueCatPurchases;
  const status = document.getElementById('paywall-status');
  const isEN = window.LANG === 'en';

  if (!_rcReady || !RC) {
    if (status) status.textContent = isEN ? 'Purchases are not available right now.' : 'Satın alma şu an kullanılamıyor.';
    return;
  }
  if (!_rcOfferingPackage) {
    if (status) status.textContent = isEN ? 'No product found. Try again shortly.' : 'Ürün bulunamadı, birazdan tekrar dene.';
    return;
  }
  if (status) status.textContent = isEN ? 'Processing…' : 'İşleniyor…';
  try {
    const result = await RC.purchasePackage({ aPackage: _rcOfferingPackage });
    const unlocked = _applyCustomerInfo(result.customerInfo);
    if (unlocked) _an("purchase", { product: "full", ctx: _paywallFromMenu ? "menu" : "game", year });
    if (unlocked) {
      if (window.playSelectConfirm) playSelectConfirm();
      unlockFullVersion();
    } else if (status) {
      status.textContent = isEN ? 'Purchase completed but entitlement not found.' : 'Satın alma tamamlandı ama yetki bulunamadı.';
    }
  } catch (e) {
    if (e?.userCancelled) {
      if (status) status.textContent = '';
    } else if (status) {
      status.textContent = isEN ? 'Purchase failed. Please try again.' : 'Satın alma başarısız oldu, tekrar dene.';
    }
  }
}

async function restoreFullVersion() {
  const RC = window.RevenueCatPurchases;
  const status = document.getElementById('paywall-status');
  const isEN = window.LANG === 'en';
  if (!_rcReady || !RC) return;
  if (status) status.textContent = isEN ? 'Restoring…' : 'Geri yükleniyor…';
  try {
    const { customerInfo } = await RC.restorePurchases();
    const unlocked = _applyCustomerInfo(customerInfo);
    processAkceTransactions(customerInfo); // restore, daha önce hiç işlenmemiş bir akçe satın alması ortaya çıkarabilir
    if (unlocked) {
      if (window.playSelectConfirm) playSelectConfirm();
      unlockFullVersion();
    } else if (status) {
      status.textContent = isEN ? 'No previous purchase found.' : 'Önceki bir satın alma bulunamadı.';
    }
  } catch (e) {
    if (status) status.textContent = isEN ? 'Restore failed. Please try again.' : 'Geri yükleme başarısız oldu, tekrar dene.';
  }
}

document.getElementById('paywall-buy-btn')?.addEventListener('click', _paywallBuy);
document.getElementById('paywall-seal-btn')?.addEventListener('click', () => { _an("paywall_seal_tap", { year }); _sealReign(); });
document.getElementById('paywall-restore-btn')?.addEventListener('click', restoreFullVersion);
function _quitAfterPaywall() {
  isPaywalled = false;
  clearSave();
  isGameOver = true;
  stopAmbientMusic();
  gameScreen.classList.add('hidden');
  gameScreen.classList.remove('night-mode');
  currentCard = null;
  selectedSultan = null;
  selectedAdvisors = [];
  introScreen.style.display = '';
}

function showPaywallDeclinedNotice(onDone) {
  const isEN = window.LANG === 'en';
  const overlay = document.createElement('div');
  overlay.id = 'paywall-declined-overlay';
  overlay.innerHTML = `
    <div id="paywall-declined-box">
      <div id="paywall-declined-ornament">${GAME_ICONS.loyalty_low}</div>
      <div id="paywall-declined-title">${isEN ? 'A SHORTER REIGN' : 'DAHA KISA BİR SALTANAT'}</div>
      <div id="paywall-declined-divider"></div>
      <div id="paywall-declined-text">${isEN
        ? "You can keep playing for free, but in the free version every reign ends at the close of its 2nd year. The Full Version removes the limit — you can unlock it any time from the main menu."
        : "Ücretsiz oynamaya devam edebilirsiniz; ancak ücretsiz sürümde her saltanat 2. yılın sonunda biter. Tam Sürüm bu sınırı kaldırır — ana menüden istediğiniz zaman açabilirsiniz."}</div>
      <button id="paywall-declined-btn">${isEN ? 'I UNDERSTAND' : 'ANLADIM'}</button>
    </div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));
  document.getElementById('paywall-declined-btn').onclick = () => {
    overlay.style.opacity = '0';
    overlay.style.transition = 'opacity 0.3s ease';
    setTimeout(() => { overlay.remove(); onDone(); }, 300);
  };
}

function showFreeVersionEndTransition(callback) {
  const isEN = window.LANG === 'en';
  const overlay = document.createElement('div');
  overlay.id = 'freeversion-end-overlay';
  overlay.innerHTML = `<div id="freeversion-end-text">${isEN ? 'END OF FREE VERSION' : 'ÜCRETSİZ SÜRÜM SONU'}</div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('visible'));
  setTimeout(() => {
    overlay.remove();
    callback();
  }, 2000);
}

document.getElementById('paywall-quit-btn')?.addEventListener('click', () => {
  if (_paywallSoftOffer) {
    // Teklif reddedildi, oyuna kaldığı yerden devam
    _paywallSoftOffer = false;
    hidePaywallScreen();
    if (!isGameOver) { saveGameState(); dealNext(); }
    return;
  }
  if (_paywallFromMenu) {
    // Sadece göz atıyordu, aktif bir oyunu yok — save'e dokunma
    hidePaywallScreen();
    return;
  }
  hidePaywallScreen();
  const firstDecline = localStorage.getItem('sadrazam_paywall_declined') !== '1';
  if (firstDecline) localStorage.setItem('sadrazam_paywall_declined', '1');
  if (_paywallAtGameStart) {
    // Oyun başında reddedildi — oyun 2 yıllık ücretsiz saltanat olarak başlar
    _paywallAtGameStart = false;
    isPaywalled = false;
    const go = () => { if (!isGameOver) { saveGameState(); dealNext(); } };
    if (firstDecline) showPaywallDeclinedNotice(go); else go();
    return;
  }
  // 2. yıl sınırında reddedildi — S-A (12 Kasım 2026): saltanat özeti (Hüküm Fermanı) açılır; oyuncu oradan
  // "Yeni Saltanat" ile bitirir (ölüm ekranı + Vakayiname) ya da Tam Sürüm'e geri döner. isPaywalled açık kalır.
  showFreeLimitPopup();
});

function _freeYearLimitReached() {
  return FREEMIUM_ENABLED && !isFullVersionUnlocked() && year > _freeLimitY();
}
let _paywallFromGuard = false; // dealNext kilidi tetikledi: satın alınırsa yıl ilerletilmez
function _enforceFreeYearLimit() {
  if (isPaywalled) return;
  isPaywalled = true;
  _paywallFromGuard = true;
  if (localStorage.getItem('sadrazam_paywall_declined') === '1') showFreeLimitPopup();
  else showPaywallScreen(false);
}

function _endFreeReign() {
  const isEN = window.LANG === 'en';
  _actuallyTriggerGameOver(isEN
    ? "Your two-year term in the free version has ended. The seal returns to the Sultan — until the Full Version."
    : "Ücretsiz sürümdeki iki yıllık görev süreniz doldu. Mühür, Tam Sürüm'e kadar Sultan'a geri döndü.", "free_limit");
}

// ── P3-C · Mühürle, yarın devam et (2 Aralık 2026) ─────────────────────
// Veri: paywall'ı görenlerin %61'i hiçbir şey seçmeden çıkıyordu, yeni oyuncuların %83'ü başka gün dönmüyordu.
// 2. yıl sınırında (paywall ya da Hüküm Fermanı özeti) saltanat bitirilmeden ayrı yuvaya mühürlenir:
// SEAL_KEY = { at: açılma anı (ms), save: saveGameState kaydı (sealB:1), t }. Tek yuva; mühürlü saltanat
// beklerken yeni saltanat oynanabilir. Açılınca kayıt ana yuvaya yazılır, loadGameState yılı ilerletir
// (_loadAdvance) ve saltanat 3. yılını oynar; 3. yıl sonunda sınır yine gelir, mühür seçeneği o saltanatta yok.
// Tam Sürüm alınırsa mühür hemen açılır. B-C: mühür penceresinde bildirim sorusu (Notif.ask "seal", satır içi).
function _sealGet() {
  try { const o = JSON.parse(localStorage.getItem(SEAL_KEY) || "null"); return o && o.save && o.save.selectedSultanId && typeof o.at === "number" ? o : null; }
  catch (e) { return null; }
}
function _sealIsOpen(o) { return !!o && (Date.now() >= o.at || isFullVersionUnlocked()); }
// Yarın: gece yarısı, ama en az 8 saat sonra (23:50'de mühürleyen 10 dakikada açmasın)
function _sealUnlockAt(now) { const d = new Date(now); d.setHours(24, 0, 0, 0); return Math.max(d.getTime(), now + 8 * 3600e3); }
function _sealAvailable() {
  return FREEMIUM_ENABLED && !isFullVersionUnlocked() && !_sealBonus && !isChallengeMode && !isGameOver
    && !!selectedSultan && year === FREE_YEAR_LIMIT && !_sealGet();
}
function _sealLeft(o) {
  const ms = Math.max(0, o.at - Date.now()), h = Math.floor(ms / 3600e3), m = Math.floor((ms % 3600e3) / 60e3);
  return `${String(h).padStart(2, "0")} : ${String(m).padStart(2, "0")}`;
}
function _sealSultanName(o) {
  const en = window.LANG === 'en', su = o && SULTANS.find(x => x.id === o.save.selectedSultanId);
  if (!su) return "";
  return (en && window.EN_SULTANS && window.EN_SULTANS[su.id]) ? window.EN_SULTANS[su.id].name : su.name;
}
// notifications.js bildirim planı için: mühür kapalıysa açılma anı + sultan adı
function _sealNotifInfo() { const o = _sealGet(); return o && !_sealIsOpen(o) ? { at: o.at, name: _sealSultanName(o), year: (o.save.year || 2) + 1 } : null; }
function _sealOptHTML() {
  const en = window.LANG === 'en';
  return `<span class="so-t"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="10" r="6"/><path d="M8.5 15 7 21l5-2 5 2-1.5-6"/></svg>${en ? "SEAL IT, CONTINUE TOMORROW" : "MÜHÜRLE, YARIN DEVAM ET"}</span>`
    + `<small>${en ? `Your reign waits; tomorrow you play year ${year + 1} for free.` : `Saltanatın bekler; yarın ${year + 1}. yılı ücretsiz oynarsın.`}</small>`;
}
function _sealReign() {
  if (!_sealAvailable()) return;
  _sealBonus = 1;
  saveGameState();
  let save = null; try { save = JSON.parse(localStorage.getItem('sadrazam_save') || "null"); } catch (e) {}
  if (!save || !save.sealB) { _sealBonus = 0; return; }
  try { localStorage.setItem(SEAL_KEY, JSON.stringify({ at: _sealUnlockAt(Date.now()), save, t: Date.now() })); }
  catch (e) { _sealBonus = 0; return; }
  _an("reign_sealed", { year, cards: cardsPlayed });
  if (window.playSelectConfirm) playSelectConfirm();
  hidePaywallScreen();
  document.getElementById('free-limit-overlay')?.remove();
  _paywallFromGuard = false;
  isPaywalled = false;
  isGameOver = true;
  _sealBonus = 0;
  try { stopAmbientMusic(); } catch (e) {}
  restartGame(); // ana kaydı siler (mühürlü kopya SEAL_KEY'de), ana menüye döner
  _sealMenuRefresh();
  _sealShowInfo(true);
  try { if (window.Notif) Notif.reschedule(); } catch (e) {}
}
// Mühür penceresi: sayaç + (B-C) bildirim sorusu + Tam Sürüm ile hemen devam
function _sealShowInfo(justSealed) {
  const o = _sealGet(); if (!o) return;
  document.getElementById('seal-ov')?.remove();
  const en = window.LANG === 'en', open = _sealIsOpen(o), ny = (o.save.year || 2) + 1, sName = _sealSultanName(o);
  const ov = document.createElement('div');
  ov.id = 'seal-ov'; ov.className = 'info-panel-overlay';
  ov.innerHTML = `<div class="ip-box seal-box" role="dialog">
      <div class="ip-title">${justSealed ? (en ? "REIGN SEALED" : "SALTANAT MÜHÜRLENDİ") : (en ? "SEALED REIGN" : "MÜHÜRLÜ SALTANAT")}</div><div class="ip-div"></div>
      <p>${en ? `Your decisions, your decree and the consequences still on their way are kept as they are. <b>Year ${ny}</b> opens tomorrow, free.`
              : `Kararların, fermanın ve yolda olan sonuçlar olduğu gibi saklandı. <b>${ny}. yıl</b> yarın ücretsiz açılır.`}${sName ? `<br><span class="seal-who">${_nEsc(sName)}</span>` : ""}</p>
      ${open ? "" : `<div class="seal-cd">${_sealLeft(o)}</div><div class="seal-chip">${en ? "until the seal opens" : "mührün açılmasına"}</div>`}
      <div class="seal-na"></div>
      ${open ? `<button type="button" class="seal-go">${en ? `CONTINUE TO YEAR ${ny}` : `${ny}. YILA DEVAM ET`}</button>`
             : `<button type="button" class="seal-full">${en ? "Full Version · continue now" : "Tam Sürüm · hemen devam et"}</button>`}
      <button type="button" class="seal-close">${en ? "Close" : "Kapat"}</button>
    </div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('on'));
  let tick = null;
  const close = () => { clearInterval(tick); ov.classList.remove('on'); setTimeout(() => ov.remove(), 250); };
  if (!open) tick = setInterval(() => { const c = ov.querySelector('.seal-cd'); if (!ov.isConnected) { clearInterval(tick); return; } if (c) c.textContent = _sealLeft(o); if (_sealIsOpen(o)) { close(); _sealMenuRefresh(); } }, 15000);
  ov.querySelector('.seal-close').onclick = close;
  ov.querySelector('.seal-go')?.addEventListener('click', () => { close(); _unsealReign(); });
  ov.querySelector('.seal-full')?.addEventListener('click', () => { close(); _an("seal_full_tap", {}); showPaywallScreen(true); });
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  try { if (window.Notif && !open) Notif.ask("seal", ov.querySelector('.seal-na')); } catch (e) {}
}
// Ana menü şeridi (OYNA'nın altında): mühür kapalıyken sayaç, açıkken "3. yıla devam et"
function _sealMenuRefresh() {
  const o = _sealGet(), wrap = document.getElementById('intro-buttons');
  let b = document.getElementById('seal-banner');
  if (!o || !wrap) { b?.remove(); return; }
  if (!b) {
    b = document.createElement('button'); b.type = 'button'; b.id = 'seal-banner';
    b.addEventListener('click', () => { const s = _sealGet(); if (!s) { _sealMenuRefresh(); return; } if (_sealIsOpen(s)) _unsealReign(); else _sealShowInfo(false); });
    document.getElementById('btn-play')?.insertAdjacentElement('afterend', b);
  }
  const en = window.LANG === 'en', open = _sealIsOpen(o), ny = (o.save.year || 2) + 1, sName = _sealSultanName(o);
  b.classList.toggle('open', open);
  b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="10" r="6"/><path d="M8.5 15 7 21l5-2 5 2-1.5-6"/></svg>`
    + `<span><b>${open ? (en ? "THE SEAL IS OPEN" : "MÜHÜR AÇILDI") : (en ? "SEALED REIGN" : "MÜHÜRLÜ SALTANAT")}</b>`
    + `<small>${sName ? `<span class="sb-who">${_nEsc(sName)} · </span>` : ""}${open ? (en ? `continue to year ${ny}` : `${ny}. yıla devam et`) : (en ? `year ${ny} in ${_sealLeft(o)}` : `${ny}. yıla ${_sealLeft(o)}`)}</small></span>`;
}
setInterval(() => { try { if (introScreen.style.display !== 'none') _sealMenuRefresh(); } catch (e) {} }, 30000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { try { _sealMenuRefresh(); } catch (e) {} } });
function _unsealReign() {
  const o = _sealGet(); if (!o) { _sealMenuRefresh(); return; }
  if (!_sealIsOpen(o)) { _sealShowInfo(false); return; }
  const go = () => {
    try { localStorage.removeItem(SEAL_KEY); localStorage.setItem('sadrazam_save', JSON.stringify(o.save)); } catch (e) { return; }
    _sealMenuRefresh();
    _an("reign_unsealed", { year: o.save.year || 0, h: Math.round((Date.now() - (o.t || Date.now())) / 3600e3) });
    if (window.playSelectConfirm) playSelectConfirm();
    _loadAdvance = true;
    _resumeSavedGame(o.save);
    try { if (window.Notif) Notif.reschedule(); } catch (e) {}
  };
  if (!_getResumableSave()) { go(); return; }
  // Süren başka bir saltanat var: o silinecek — sor
  const en = window.LANG === 'en';
  document.getElementById('seal-swap')?.remove();
  const ov = document.createElement('div');
  ov.id = 'seal-swap'; ov.className = 'info-panel-overlay';
  ov.innerHTML = `<div class="ip-box" role="dialog"><div class="ip-title">${en ? "TWO REIGNS" : "İKİ SALTANAT"}</div><div class="ip-div"></div>
      <p>${en ? "You have another reign in progress. If you return to the sealed one, the other will be erased." : "Süren başka bir saltanatın var. Mühürlü saltanata dönersen öbürü silinir."}</p>
      <button type="button" class="ss-yes">${en ? "RETURN TO THE SEALED REIGN" : "MÜHÜRLÜ SALTANATA DÖN"}</button>
      <button type="button" class="ss-no">${en ? "Cancel" : "Vazgeç"}</button></div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('on'));
  const close = () => ov.remove();
  ov.querySelector('.ss-yes').onclick = () => { close(); clearSave(); go(); };
  ov.querySelector('.ss-no').onclick = close;
}

// S-A · Hüküm Fermanı (12 Kasım 2026): ücretsiz saltanatın 2. yıl sonu. Eskiden tek paragraflık satış
// penceresiydi ("Görev Süreniz Doldu") ve görenlerin yarısı uygulamayı kapatıyordu. Artık saltanatın özeti:
// unvan, sayılar, Vakayiname'den üç satır, kazanılanlar, emanet teklifi. ANA düğme "Yeni Saltanat"
// (= eski "Saltanatı Bitir": ölüm sahnesi + Vakayiname + Defter aynen), Tam Sürüm ikinci sırada.
// Kural/sınır DEĞİŞMEDİ. Kimlikler (#free-limit-overlay, -full-btn, -end-btn) aynı.
function showFreeLimitPopup() {
  const isEN = window.LANG === 'en';
  document.getElementById('free-limit-overlay')?.remove();
  _notifyFlush(); // şerit (z 400) özetin başlığını örtmesin
  const overlay = document.createElement('div');
  overlay.id = 'free-limit-overlay';
  overlay.className = 'paywall-declined-overlay sx';
  const esc = _nEsc;
  let tid = "kisa"; try { tid = _reignTitleId(); } catch (e) {}
  const t = REIGN_TITLES[tid] || REIGN_TITLES.kisa;
  const sid = selectedSultan && selectedSultan.id;
  const sName = sid ? ((isEN && window.EN_SULTANS && window.EN_SULTANS[sid]) ? window.EN_SULTANS[sid].name : selectedSultan.name) : "";
  const yrs = `${year} ${isEN ? (year === 1 ? "YEAR" : "YEARS") : "YIL"}`;
  let lines = [];
  try { lines = chronicle.map((e, i) => ({ e, i })).sort((x, y) => (y.e.sc - x.e.sc) || (x.i - y.i)).slice(0, 3).sort((x, y) => x.i - y.i).map(x => x.e); } catch (e) {}
  const vk = lines.length ? `<div class="sx-vk"><h5>${isEN ? "FROM YOUR CHRONICLE" : "VAKAYİNAME'DEN"}</h5>${lines.map(e => `<p><b>${esc(isEN ? e.ne : e.n)}</b> — ${esc(isEN ? e.te : e.t)}</p>`).join("")}</div>` : "";
  const fTot = _fermanTotalThisGame || 0, fDone = _fermanDoneThisGame || 0;
  const rew = [];
  if (fDone > 0) rew.push(isEN ? `+${fDone} SEAL${fDone > 1 ? "S" : ""}` : `+${fDone} MÜHÜR`);
  if (_earnedNow) rew.push(esc((isEN ? _earnedNow.en : _earnedNow.tr).toLocaleUpperCase(isEN ? "en" : "tr")));
  rew.push(isEN ? "CHRONICLE WRITTEN" : "VAKAYİNAME YAZILDI");
  overlay.innerHTML = `
    <div id="paywall-declined-box">
      <div class="sx-kaftan" aria-hidden="true">${_kaftanImg()}</div>
      <div class="sx-kick">${sName ? esc(sName.toLocaleUpperCase(isEN ? "en" : "tr")) + " · " : ""}${yrs}</div>
      <div id="paywall-declined-title">${esc((isEN ? t.en : t.tr).toLocaleUpperCase(isEN ? "en" : "tr"))}</div>
      <div class="sx-quote">“${esc(isEN ? t.qen : t.qtr)}”</div>
      <div class="sx-stats"><div><b>${cardsPlayed}</b>${isEN ? "DECISIONS" : "KARAR"}</div><div><b>${fTot ? fDone + " / " + fTot : "—"}</b>${isEN ? "DECREES" : "FERMAN"}</div><div><b>${_reignSplit}</b>${isEN ? "DIVAN SPLITS" : "BÖLÜNME"}</div></div>
      <div class="sx-compare">${isEN ? "You took a different path than most players." : "Oyuncuların çoğundan farklı bir yol izledin."}</div>
      ${vk}
      <div class="sx-rew">${rew.map(r => `<span>${r}</span>`).join("")}</div>
      <div id="sx-emanet"></div>
      <button id="free-limit-end-btn" class="free-limit-primary">${isEN ? 'NEW REIGN' : 'YENİ SALTANAT'}<small>${isEN ? "your chronicle is sealed, the seal passes on" : "vakayinamen mühürlenir, mühür yeni saltanata geçer"}</small></button>
      ${_sealAvailable() ? `<button id="free-limit-seal-btn" class="seal-opt" type="button">${_sealOptHTML()}</button>` : ""}
      <div id="paywall-declined-text">${isEN
        ? "In the free version a reign lasts 2 years; you can begin as many reigns as you like. The Full Version lets this one go on."
        : "Ücretsiz sürümde bir saltanat 2 yıl sürer; dilediğin kadar yeni saltanat başlatabilirsin. Tam Sürüm bu saltanatı sürdürür."}</div>
      ${_pendingConsequencesHTML(2)}
      <button id="free-limit-full-btn" class="free-limit-secondary">${isEN ? `Full Version · continue from year ${year + 1}` : `Tam Sürüm · ${year + 1}. yıldan devam et`}</button>
    </div>`;
  document.body.appendChild(overlay);
  try { const eo = _emanetOfferEl("ferman"); if (eo) overlay.querySelector("#sx-emanet").appendChild(eo); } catch (e) {}
  requestAnimationFrame(() => overlay.classList.add('visible'));
  _an("reign_summary", { t: tid, cards: cardsPlayed, ferman: fDone });
  let closing = false;
  const close = (cb) => { if (closing) return; closing = true; overlay.style.transition = 'opacity 0.3s ease'; overlay.style.opacity = '0'; setTimeout(() => { overlay.remove(); cb(); }, 300); };
  document.getElementById('free-limit-full-btn').onclick = () => { _an("reign_summary_tap", { b: "full" }); close(() => showPaywallScreen(false)); };
  document.getElementById('free-limit-seal-btn')?.addEventListener('click', () => { _an("reign_summary_tap", { b: "seal" }); close(() => _sealReign()); });
  document.getElementById('free-limit-end-btn').onclick = () => { _an("reign_summary_tap", { b: "new" }); close(() => { isPaywalled = false; _endFreeReign(); }); };
}

let _fullVersionBtnFired = false;
function _onFullVersionBtnTap(e) {
  if (e) e.preventDefault();
  if (_fullVersionBtnFired) return; // click+touchend çifte tetiklenmesin
  _fullVersionBtnFired = true;
  setTimeout(() => { _fullVersionBtnFired = false; }, 400);

  if (window.playButtonTap) playButtonTap();
  if (_starterBandLeft() > 0) { _an("starter_band_tap", {}); showStarterOffer(); return; } // A4
  if (isFullVersionUnlocked()) {
    _showFullOwnedInfo();
  } else {
    const buyBtn = document.getElementById('paywall-buy-btn');
    if (buyBtn) buyBtn.style.display = '';
    showPaywallScreen(true);
  }
}
const _fullVersionBtn = document.getElementById('btn-full-version');
setTimeout(_updateFullVersionBtn, 0); // i18n uygulandıktan sonra
if (_fullVersionBtn) {
  _fullVersionBtn.addEventListener('click', _onFullVersionBtnTap);
  _fullVersionBtn.addEventListener('touchend', _onFullVersionBtnTap, { passive: false });
}

initRevenueCat();

// Müzik on/off kontrolü — tüm müzik çağrılarını sarar
const _origPlayMenuMusic = () => _switchMusic('menu');
const _origPlayGameMusic = () => _switchMusic('game');
const _origStopAll       = stopAllMusic;

// Müzik auto-başlatma — etkileşim olmadan da dene (Capacitor için)
let _menuMusicReady    = false;
let _menuMusicRequested = false;

function _tryStartMenuMusic() {
  if (!window.musicEnabled) return;
  if (_menuMusicReady) playMenuMusic();
  else _menuMusicRequested = true;
}

// Açılış sahneleri (index.html'deki #ls-splash) bitmeden 1 sn önce fade-in
// başlasın diye index.html bir 'sadrazam:splash-music-cue' olayı yayınlar —
// Capacitor/iOS native'de etkileşim gerekmediği için bunu dinlemek yeterli.
// Olay game.js yüklenmeden ÖNCE ateşlenmiş olabilir (yavaş script yüklemesi),
// o yüzden önce bayrağı kontrol et.
function _onSplashMusicCue() {
  _menuMusicReady = true;
  if (window.musicEnabled) playMenuMusic();
}
if (window.__sadrazamMusicCueFired) {
  _onSplashMusicCue();
} else {
  document.addEventListener('sadrazam:splash-music-cue', _onSplashMusicCue, { once: true });
}

// Web browser fallback — autoplay policy nedeniyle ilk dokunuş/tık gerekir
function _startMusicOnInteraction() {
  if (window.musicEnabled && _menuMusicReady) playMenuMusic();
  document.removeEventListener('touchend', _startMusicOnInteraction);
  document.removeEventListener('mousedown', _startMusicOnInteraction);
}
document.addEventListener('touchend',  _startMusicOnInteraction, { once: true, passive: true });
document.addEventListener('mousedown', _startMusicOnInteraction, { once: true });

document.getElementById("btn-start").addEventListener("click", () => {
  if (window.playSelectConfirm) playSelectConfirm();
  isPasaMode = false;
  isChallengeMode = false; // normal mod — challenge kapalı
  introScreen.style.display = "none";
  if (_nuxEligible() && _nuxStart()) return; // Y1-A: ilk saltanat hazır kadroyla
  showSultanScreen();
});

document.getElementById("btn-pasa-mode").addEventListener("click", () => {
  if (window.playSelectConfirm) playSelectConfirm();
  isPasaMode = true;
  isChallengeMode = false; // paşalık modu — challenge kapalı
  introScreen.style.display = "none";
  showSultanScreen();
});

// ── Mod tanıtım penceresi (27 Eylül 2026): Meydan Okuma ve Deneyimli Mod ──
function showModeIntro(o) {
  if (document.getElementById("mode-intro-overlay")) return;
  const isEN = window.LANG === 'en';
  const el = document.createElement("div");
  el.id = "mode-intro-overlay";
  el.innerHTML = `<div id="mode-intro-box">
      <div class="mi-icon">${o.icon || ""}</div>
      <div class="mi-title">${o.title}</div>
      <div class="mi-body">${o.body}</div>
      <button class="mi-go">${o.cta || (isEN ? "Continue" : "Devam Et")}</button>
      <button class="mi-back">${isEN ? "Go back" : "Vazgeç"}</button>
    </div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("visible"));
  const close = () => { el.classList.remove("visible"); setTimeout(() => el.remove(), 220); };
  el.querySelector(".mi-go").onclick = () => { if (window.playSelectConfirm) playSelectConfirm(); close(); if (o.onContinue) o.onContinue(); };
  el.querySelector(".mi-back").onclick = () => { close(); if (o.onCancel) o.onCancel(); };
}

document.getElementById("btn-pargali").addEventListener("click", () => {
  if (window.playButtonTap) playButtonTap();
  showPargaliLetter();
});
// Dosyanın tamamı yüklendikten sonra (PARGALI_* sabitleri aşağıda tanımlı —
// burada doğrudan çağırmak TDZ hatasıyla betiğin geri kalanını durduruyordu)
setTimeout(updatePargaliMenuButton, 0);

document.getElementById("btn-challenge").addEventListener("click", () => {
  if (window.playButtonTap) playButtonTap();
  const isEN = window.LANG === 'en';
  showModeIntro({
    icon: GAME_ICONS.action_force,
    title: isEN ? "CHALLENGE MODE" : "MEYDAN OKUMA MODU",
    body: isEN
      ? `<p>Each reign gives you <b>3 goals</b>, such as <i>“Support the Şeyhülislam 3 times”</i> or <i>“Keep the Treasury above 30”</i>.</p>
         <p>Your goals sit in the <b>${GAME_ICONS.action_force} badge</b> at the top; tap it to see the list. Some are completed once achieved, others must be kept <b>until year ${CHALLENGE_KEEP_UNTIL_YEAR}</b>.</p>
         <p>The rules are the same as the normal game. Complete all three and the treasury grants <b>+${CHALLENGE_REWARD_AKCE} akce</b>.</p>`
      : `<p>Her saltanatta sana <b>3 hedef</b> verilir: <i>“Şeyhülislam'ı 3 kez destekle”</i>, <i>“Hazine 30'un altına düşmesin”</i> gibi.</p>
         <p>Hedeflerin üstteki <b>${GAME_ICONS.action_force} rozetinde</b> durur; dokununca listeyi görürsün. Bazı hedefler bir kez yapınca tamamlanır, bazıları <b>${CHALLENGE_KEEP_UNTIL_YEAR}. yıla kadar</b> korunmalıdır.</p>
         <p>Kurallar normal oyunla aynıdır. Üçünü de tamamlarsan hazineden <b>+${CHALLENGE_REWARD_AKCE} akçe</b> kazanırsın.</p>`,
    cta: isEN ? "Continue — choose your Sultan" : "Devam Et — Sultanını Seç",
    onContinue: () => startChallengeMod(),
  });
});

document.getElementById("btn-settings").addEventListener("click",    showSettingsOverlay);
document.getElementById("btn-settings").addEventListener("touchend", showSettingsOverlay, { passive: true });

document.getElementById("btn-daily-gift").addEventListener("click", () => {
  if (window.playButtonTap) playButtonTap();
  showDailyGift();
});
try { _recoverPendingDailyGift(); } catch (e) {} // reklam sırasında yeniden yüklendiyse hediye kaybolmasın
updateDailyGiftBadge();
setInterval(updateDailyGiftBadge, 60000); // gece yarısı geçince rozet yeniden yansın

document.getElementById("btn-akcesystem").addEventListener("click", () => {
  if (AKCE_SYSTEM_ENABLED) { showAkceScreen(); return; }

  // Kill switch kapalıyken eski "Yakında!" davranışına düşer
  const overlay = document.createElement("div");
  overlay.id = "akcesystem-overlay";
  overlay.innerHTML = `
    <div id="akcesystem-box">
      <div id="akcesystem-icon">🪙</div>
      <div id="akcesystem-title">YAKINDA!</div>
      <div id="akcesystem-divider"></div>
      <div id="akcesystem-text">Bazen işler yolunda gitmediğinde biraz akçeyle bu işi çözebilirsin. Yakında burada olacak!</div>
      <button id="akcesystem-close">ANLADIM</button>
    </div>`;
  document.body.appendChild(overlay);
  const close = () => { overlay.style.opacity="0"; overlay.style.transition="opacity 0.25s"; setTimeout(()=>overlay.remove(),260); };
  document.getElementById("akcesystem-close").onclick = close;
  overlay.addEventListener("click", e => { if(e.target===overlay) close(); });
});

document.getElementById("btn-howto-back").addEventListener("click", () => {
  howtoScreen.classList.remove("visible");
  introScreen.style.display = "";
});

document.getElementById("btn-howto").addEventListener("click", () => {
  if (window.playSelectConfirm) playSelectConfirm();
  introScreen.style.display = "none";
  howtoScreen.classList.add("visible");
});

document.getElementById("btn-play-now").addEventListener("click", () => {
  howtoScreen.classList.remove("visible");
  introScreen.style.display = "";
});

document.getElementById("restart-btn").addEventListener("click", restartGame);

// ── Sultan Seçim — Global Fonksiyonlar ───────────────────────────
function confirmSultan() {
  if (!selectedSultan) { alert(window.LANG === 'en' ? "Please choose a Sultan." : "Lütfen bir sultan seçin."); return; }
  if (window.playSelectConfirm) playSelectConfirm();
  sultanScreen.classList.add("hidden");
  showAdvisorScreen();
}
function backToIntro() {
  sultanScreen.classList.add("hidden");
  introScreen.style.display = "";
}
function backToSultan() {
  advisorScreen.classList.add("hidden");
  showSultanScreen();
}
function confirmAdvisor() {
  if (selectedAdvisors.length !== 2) { alert(window.LANG === 'en' ? "Please choose exactly 2 advisors." : "Lütfen tam olarak 2 danışman seçin."); return; }
  if (window.playSelectConfirm) playSelectConfirm();
  advisorScreen.classList.add("hidden");
  _maybeShowInterstitialThenStartGame();
}

// 6 Ekim 2026: geçiş reklamı artık oyun başında değil, HER oyun bitişinde
// (_gameOverInterstitial, ölüm sahnesinden sonra). Sayaç yalnızca bilgi için tutuluyor.
function _maybeShowInterstitialThenStartGame() {
  if (!isAdFreeUnlocked()) {
    const n = parseInt(localStorage.getItem('sadrazam_start_count') || '0', 10) + 1;
    localStorage.setItem('sadrazam_start_count', String(n));
  }
  startGame();
}

// HER oyun bitişinde geçiş reklamı (kullanıcı isteği, 6 Ekim 2026; eskiden her 3 oyunda
// bir, oyun başında). Tam Sürüm / Reklamsız sahibine hiç gösterilmez. Reklam hazır
// değilse ya da gösterilemezse InterstitialAds.show() next'i hemen çağırır — ölüm
// ekranı asla reklama bağlı kalıp bloklanmaz.
function _gameOverInterstitial(next) {
  if (isAdFreeUnlocked() || typeof InterstitialAds === 'undefined') { next(); return; }
  _an("ad_shown", { kind: "interstitial" });
  InterstitialAds.show(next);
}

// ── Sultan Seçim Ekranı ───────────────────────────────────────────
function showSultanScreen() {
  sultanScreen.classList.remove("hidden");
  selectedSultan = null;
  const grid = document.getElementById("sultan-grid");
  grid.innerHTML = "";
  SULTANS.forEach(s => {
    const btn = document.createElement("div");
    btn.className = "sultan-card";
    const enS = (window.LANG === 'en' && window.EN_SULTANS && window.EN_SULTANS[s.id]) || {};
    const sName = enS.name || s.name;
    const sDesc = enS.desc || s.desc;
    btn.innerHTML = `
      <div class="sc-name">${sName}</div>
      <div class="sc-desc">${sDesc}</div>
      <div class="sc-stats">
        <span><img class="sc-stat-icon" src="assets/icons/icon-saray.png" alt="Saray"> ${s.stats.saray}</span>
        <span><img class="sc-stat-icon" src="assets/icons/icon-ordu.png" alt="Ordu"> ${s.stats["yeniçeri"]}</span>
        <span><img class="sc-stat-icon" src="assets/icons/icon-ulema.png" alt="Ulema"> ${s.stats.ulema}</span>
        <span><img class="sc-stat-icon" src="assets/icons/icon-hazine.png" alt="Hazine"> ${s.stats.hazine}</span>
      </div>
    `;
    const lockLeft = s.unlockSeals ? s.unlockSeals - _defterGet().seals : 0;
    if (lockLeft > 0) {
      btn.classList.add("locked");
      const en = window.LANG === 'en';
      btn.insertAdjacentHTML("beforeend", `<div class="sc-lock"><span class="sc-lock-k">${en ? "LOCKED" : "KİLİTLİ"}</span>${en ? `Earn ${lockLeft} more seal${lockLeft > 1 ? "s" : ""} in the Viziers' Ledger` : `Vezirler Defteri'nde ${lockLeft} mühür daha`}</div>`);
      btn.onclick = () => { btn.classList.remove("sc-shake"); void btn.offsetWidth; btn.classList.add("sc-shake"); };
      grid.appendChild(btn);
      return;
    }
    const era = ERA_DEFS[s.id];
    if (era) btn.querySelector(".sc-name").insertAdjacentHTML("afterend", `<div class="sc-era">${window.LANG === 'en' ? era.en : era.tr}</div>`);
    btn.querySelector(".sc-desc")?.insertAdjacentHTML("afterend", _asirBadge(s.id));
    btn.onclick = () => {
      document.querySelectorAll(".sultan-card").forEach(el => el.classList.remove("selected"));
      btn.classList.add("selected");
      selectedSultan = s;
    };
    grid.appendChild(btn);
  });
}

// ── Danışman Seçim Ekranı ─────────────────────────────────────────
function showAdvisorScreen() {
  selectedAdvisors = [];
  advisorScreen.classList.remove("hidden");
  const grid = document.getElementById("advisor-grid");
  grid.innerHTML = "";
  ADVISORS.forEach(a => {
    const btn = document.createElement("div");
    btn.className = "advisor-card";
    const enA = (window.LANG === 'en' && window.EN_ADVISORS && window.EN_ADVISORS[a.id]) || {};
    const aName  = enA.name  || a.name;
    const aTitle = enA.title || a.title;
    const aDesc  = enA.desc  || a.desc;
    btn.innerHTML = `
      <div class="ac-icon">${a.icon}</div>
      <div>
        <div class="ac-name">${aName}</div>
        <div class="ac-title">${aTitle}</div>
        <div class="ac-desc">${aDesc}</div>
      </div>
    `;
    btn.onclick = () => {
      if (btn.classList.contains("selected")) {
        btn.classList.remove("selected");
        selectedAdvisors = selectedAdvisors.filter(x => x.id !== a.id);
      } else {
        if (selectedAdvisors.length >= 2) { alert(window.t('advisor.max_alert')); return; }
        btn.classList.add("selected");
        selectedAdvisors.push(a);
      }
      const countEl = document.getElementById("advisor-count");
      if (countEl) countEl.textContent = window.LANG === 'en'
        ? (selectedAdvisors.length + "/2 selected")
        : (selectedAdvisors.length + "/2 seçildi");
    };
    grid.appendChild(btn);
  });
  updateAscensionButtonVisibility();
  document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.toggle('active', b.dataset.diff === difficultyId));
  updateDifficultyLockUI();
}

// ── Oyunu Başlat ──────────────────────────────────────────────────
function startGame() {
  _nuxGame = _nuxPending && !isPasaMode && !isChallengeMode; _nuxPending = false; _nuxFirstCardSent = false; _nuxPromised = false; // Y1-A: yalnız _nuxStart'tan gelen saltanat
  stats = { ...selectedSultan.stats };
  sultanSabir = selectedSultan.sultanSabir;
  // Hünkâr kaftanı avantajı (6 Kasım 2026): yalnız hünkâr kaftanı giyiliyorsa Sultan ilk günden daha olumlu
  // karşılar. Bilerek yalnız sultanSabir'e dokunuyor — saray/yeniçeri/ulema/hazine dengesine (denge.py) asla dokunulmaz.
  if (_kaftanKey() === "hunkar") sultanSabir = Math.min(100, sultanSabir + 3);
  // Zümrüt/Lacivert kaftan avantajı (13 Kasım 2026): Hünkâr'ın Sultan sabrı bonusuyla aynı mantık,
  // üç kaftan üç farklı güce denk düşsün diye — denge.py kart dengesini değil, yalnız başlangıç puanını etkiler.
  if (_kaftanKey() === "zumrut") stats.saray = Math.min(100, (stats.saray ?? 50) + 5);
  if (_kaftanKey() === "lacivert") stats.hazine = Math.min(100, (stats.hazine ?? 50) + 5);
  if (_kaftanKey() === "hattat") stats.ulema = Math.min(100, (stats.ulema ?? 50) + 5); // Hattat Kaftanı (Ramazan Hikâyesi ödülü)
  // Padişah Tuğraları avantajı (13 Kasım 2026): o sultan sahnedeyken, takılı tuğrası o sultanın
  // temasına uyan güce +5 verir. TUGRA_STAT_BONUS aşağıda tanımlı.
  if (selectedSultan && _tugraSelK() === selectedSultan.id) {
    const tb = TUGRA_STAT_BONUS[selectedSultan.id];
    if (tb === "sabir") sultanSabir = Math.min(100, sultanSabir + 5);
    else if (tb) stats[tb] = Math.min(100, (stats[tb] ?? 50) + 5);
  }
  // Çini Kart Çerçevesi avantajı (13 Kasım 2026): hangi desen olursa olsun, en düşük güce +5
  // ("zayıf halkayı onarır") — beş desenin hepsi aynı etkiyi verir, seçim yalnız görsel.
  if (_frameK()) {
    const lowK = ["saray", "yeniçeri", "ulema", "hazine"].reduce((a, b) => (stats[a] ?? 50) <= (stats[b] ?? 50) ? a : b);
    stats[lowK] = Math.min(100, (stats[lowK] ?? 50) + 5);
  }
  _an("game_start", { sultan: selectedSultan?.id, diff: difficultyId, pasa: isPasaMode ? 1 : 0, nux: _nuxGame ? 1 : 0,
    n: (() => { try { return parseInt(localStorage.getItem('sadrazam_games_played') || '0', 10) + 1; } catch (e) { return 0; } })() });

  if (isPasaMode) {
    stats = { saray: 35, "yeniçeri": 35, ulema: 35, hazine: 40 };
    currentTitle = "PAŞA";
    pasaPromoted = false;
  } else {
    currentTitle = "SADRAZAM";
    pasaPromoted = true;
  }
  _applyPargaliEndingAtStart(); // Pargalı'nın Sırrı çözüldüyse kalıcı başlangıç etkisi

  year = 1;
  cardsPlayed = 0;
  sadrazamHealth = 90;
  _hekimDinlenme20Shown = false;
  sehzadePower   = 0;
  _sehzadeChecked = false;
  activeFlags = {};
  isGameOver = false;
  playCounts = {};
  _cardLastAt = {};
  forcedQueue = [];
  // Y1-A: ilk 3 kart Divan Kâtibi anlatır — Çaylaklık'ı (talim.js) bitiren ya da atlayan oyuncu bunları talimde gördü
  if (_nuxGame && !(window.Talim && window.Talim.isDone())) forcedQueue.push(..._nuxCards());
  scheduledCards = [];
  _criticalShownCount = 0; _criticalLastAt = -999; _criticalYear = 0; _hideCriticalOffer();
  _muneccimN = 0; _muneccimAt = -999;
  _memLog = []; _memN = 0; _memAt = -999;
  _variantLast = {};
  _usturlapLeft = 0; _usturlapCard = null;
  _timedUsedYear = 0;
  _ferman = null; _fermanStreak = 0; _fermanQueue = []; _fermanShowing = false; _fermanDoneThisGame = 0; _fermanTotalThisGame = 0;
  document.getElementById("ferman-chip")?.remove(); try { _cpSync(); } catch (e) {}
  relPoints = {}; _relRescued = {}; _relKomploAt = {}; _relKomploDone = {}; _divanYear = 0; _divanUsed = [];
  _eraReset();
  _ysReset();
  _dipReset();
  _applyCosmetics();
  _endState = _endFresh();
  _agedSeenThisGame = new Set();
  _stampMeta = new Map();
  _hekimYesCount = 0; _knotIdsSeenThisGame = new Set(); _challengeRewarded = false;
  document.getElementById("challenge-list")?.remove();
  _lastDecision = null;
  characterMemory = {};

  // Easter egg sayaçları sıfırla
  _lastEasterEggAt = -999;
  _lastSultanCardAt = -999;
  _easterKediNext    = 65;
  _easterYanlisNext  = 55;
  _easterYanlisCount = 0;
  _easterKehanetNext = 60;
  _easterEvliyaNext  = 45;
  _easterPargaliDone = false;
  _padisahZiyaretiNext  = 100; // ilk ziyaret ~yıl 4
  _padisahZiyaretiCount = 0;
  _sultanWarningShown   = false;
  _easterHistNext    = 70;
  _easterHistIdx     = 0;
  _easterZamanNext   = 80;
  _easterFisildayanNext = 95;
  _fisildayanIdx     = 0;
  _donumNextCard     = 80;
  _donumShownThisGame = false;
  _donumShownCount   = 0;
  _evliyaTextIdx     = 0;
  _initZamanShuffle();
  _kehanetIdx        = 0;
  _felaketIdx        = 0;
  _mucizeIdx         = 0;
  activeArcs = {};
  triggeredArcs = {};
  decisionLog = [];
  chronicle = [];
  isPaywalled = false;
  _secondChanceUsedThisDeath = false;
  _secondChanceOfferedThisGame = false;
  _eyaletNextCard = 40;
  _eyaletShownCount = 0;
  _eyaletIsyanSchedule = [];
  _sultanFavorSchedule = [];
  _sultanFavorTurns = 0;
  provinceLoyalty = { rumeli: 50, anadolu: 50, misir: 50, dogu: 50, akdeniz: 50 };
  _savasSonucSchedule = null;
  _ramazanShownThisGame = false;
  _golgeShownThisGame = false;
  _halkSevgisiShownThisGame = false;
  _casusAgiShownThisGame = false;
  _mektup1Shown = false;
  _mektup2Shown = false;
  _mektup3Shown = false;
  _mektup4Shown = false;
  // Rastgele eşikler: her oyunda özel kartlar farklı bir kart sayısında gelsin
  const _rndBetween = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  _golgeThreshold    = _nuxGame ? _rndBetween(9, 14) : _rndBetween(4, 8); // Y2-A: ilk 6 kart yalnız kart + güçler
  // Sultan mektupları: CARDS_PER_YEAR=24 olduğu için eski sabit değerler
  // (6/9/15/25) hepsi 1. yılın içine sıkışıyordu — mektuplar arka arkaya
  // gelip önemsizleşiyordu. Artık yıla göre orantılı, ~2-3 yılda bir gelecek
  // şekilde yayılıyor (yıl ~1, ~3, ~6, ~9), her oyunda hafif rastgele.
  _mektup1Threshold  = _rndBetween(Math.round(CARDS_PER_YEAR * 0.4), Math.round(CARDS_PER_YEAR * 0.75));
  _mektup3Threshold  = _rndBetween(CARDS_PER_YEAR * 3 - 6,  CARDS_PER_YEAR * 3 + 6);
  _mektup2Threshold  = _rndBetween(CARDS_PER_YEAR * 6 - 8,  CARDS_PER_YEAR * 6 + 8);
  _mektup4Threshold  = _rndBetween(CARDS_PER_YEAR * 9 - 8,  CARDS_PER_YEAR * 9 + 8);
  if (_nuxGame) _mektup1Threshold = NUX_MEKTUP1_AT; // Ç-A: yeni oyuncuda Sultan'ın ilk mektubu yılın sonuna (23. kart)
  _mirasThreshold    = _rndBetween(12, 18);
  isNight = false;
  nightCardCount = 0;
  consecutiveSameDir = 0;
  lastDir = null;
  cursedEver = false;
  _cagReset(null);
  try { const pp = JSON.parse(localStorage.getItem(PAID_PENDING) || "null"); _paidDone(); if (pp && +pp.cost > 0) { addAkce(+pp.cost); _an("paid_refund", { kind: pp.kind, cost: +pp.cost, at: "new_game" }); } } catch (e) {} // bitmeden bırakılan saltanatın kullanılmamış ödemesi
  _v8Reset();
  _sealBonus = 0; _yearClosedFor = -1; _loadAdvance = false;
  try { _emanetStart(); _applyCosmetics(); } catch (e) { console.warn('[emanet]', e); }
  try { if (window.OtekiOda) OtekiOda.reset(); } catch (e) {}
  try { if (window.GunFerman) GunFerman.reset(); } catch (e) {}
  try { if (window.Donem) Donem.reset(); } catch (e) {}
  try { localStorage.removeItem(LUTUF_PENDING); } catch (e) {}
  factionFavors = { saray: 0, ordu: 0, din: 0, halk: 0 };
  factionPressureSent = { saray: false, ordu: false, din: false, halk: false };
  traitorInvestigated = 0;
  traitorRevealed = false;
  deathCharacterKey = null;
  isInvestigating = false;
  letterCardsPending = [];
  dangerPulseActive = false;
  playerItems = [null, null, null];
  playerItemExpiry = [null, null, null];
  activeItemIndex = null;
  pendingItemEffect = null;
  updateItemBar();
  // Achievement tracking sıfırla
  seenCharacters = new Set();
  receivedLetters = 0;
  chanceCardsPlayed = 0;
  chanceStreak = 0;
  chainsCompleted = 0;
  warVictory = false;
  warVictories = 0;
  _scUsedThisGame = false;
  itemsUsed = 0;
  uniqueItemsCollected = new Set();
  minHazine = 100;
  maxSaray = 0;
  maxHazine = 0;
  minAnyStat = 100;

  // Hicri takvim başlangıcı
  const sultanId = selectedSultan ? selectedSultan.id : "kanuni";
  hicriYear = SULTAN_HICRI_START[sultanId] || 927;
  hicriMonth = 0;

  // Gizli hain seç
  hiddenTraitor = TRAITOR_CANDIDATES[Math.floor(Math.random() * TRAITOR_CANDIDATES.length)];

  if (titleLabel) titleLabel.textContent = currentTitle;

  // Remove night mode
  gameScreen.classList.remove("night-mode");

  updateYearLabel();
  updateStatUI();
  updateDynamicSubtitle();
  ensureFateBar();

  gameScreen.classList.remove("hidden");

  if (isChallengeMode) buildChallengePanel();

  // Tam Sürüm ekranı hiç reddedilmediyse ve 2 oyun bittiyse, 3. oyun başlamadan
  // bir kez gösterilir. Reddedilirse oyun 2 yıllık ücretsiz saltanat olarak başlar.
  _paywallAtGameStart = false;
  _paywallFromGuard = false;
  // Market'te alınıp sandıkta bekleyen eşyalar boş kutulara (kalıcı) — 3 Ekim 2026
  try { _applyStashToSlots(); } catch (e) { console.warn('[stash]', e); }
  if (FREEMIUM_ENABLED && !isFullVersionUnlocked()
      && localStorage.getItem('sadrazam_paywall_declined') !== '1'
      && parseInt(localStorage.getItem('sadrazam_games_played') || '0', 10) >= FREE_GAMES_BEFORE_PAYWALL) {
    _paywallAtGameStart = true;
  }

  // Göreve başlama (mühür teslimi) sahnesinden sonra ilk kart (4 Ekim 2026)
  const begin = () => _playCulus(() => _pickMiras(() => { if (!isGameOver) dealNext(); }));
  if (!localStorage.getItem('sadrazam_tutorial_done')) {
    showTutorial(() => {
      if (_paywallAtGameStart) { isPaywalled = true; showPaywallScreen(false); }
      else begin();
    });
  } else if (_paywallAtGameStart) {
    isPaywalled = true;
    showPaywallScreen(false);
  } else {
    begin();
  }

  startAmbientMusic();
}

// ── Göreve başlama: Mühr-i Hümayun teslimi (4 Ekim 2026, kullanıcı seçimi: tuğralı mühür) ──
// Divan kapıları açılır, sultanın adı kemerin üstündeki altın levhada, portre kemerde,
// sultana özel söz daktiloyla yazılır, tuğralı mum mühür kadife yastığa düşer, "MÜHRÜ AL".
// İlk oyunda tam (~6 sn), sonrakilerde hızlı; her an dokunarak sona atlanır.
const CULUS_LINES = {
  kanuni: ["Kanun, adaletin kılıcıdır. Mührüm artık sende; onu kendi adın için değil, devlet için kullan.", "Law is the sword of justice. My seal is yours now; use it not for your own name, but for the state."],
  yavuz:  ["Benden önceki vezirlerimin kaçı hayatta, bilir misin? Al mührü. Acele et.", "Do you know how many of my viziers before you still live? Take the seal. Be quick."],
  murad3: ["Hazine dolu, saray kalabalık. Bana huzur getir; gürültüyü kapının dışında bırak.", "The treasury is full, the palace crowded. Bring me peace; leave the noise outside the door."],
  murad4: ["Geceleri şehri ben gezerim, Paşa. Gördüğümü sen de görmüş ol. Al mührü.", "At night I walk the city myself, Pasha. See what I see. Take the seal."],
  ahmed3: ["Lale açtı, şiir okunuyor. Devlet de bir bahçe gibi bakılmak ister. Mührüm sende.", "The tulips are in bloom, poems are being read. A state, like a garden, wants tending. My seal is yours."],
};
function _imperialSealSVG(cls) {
  const J = [3, -2, 4, 1, -3, 2, 5, -1, 2, -4, 3, 0, 4, -2, 1, 3, -3, 2, 0, 4, -1, 2, -2, 3];
  const P = J.map((j, i) => { const a = i / J.length * Math.PI * 2, r = 43 + j * 0.55; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; });
  const M = P.map((p, i) => { const q = P[(i + 1) % P.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
  const f1 = (n) => n.toFixed(1);
  const edge = `M${f1(M[0][0])} ${f1(M[0][1])} ` + P.map((_, i) => { const p = P[(i + 1) % P.length], m = M[(i + 1) % P.length]; return `Q${f1(p[0])} ${f1(p[1])} ${f1(m[0])} ${f1(m[1])}`; }).join(" ") + "Z";
  const tugra = _TUGRA_SVG.replace('class="fm-tugra"', 'x="25" y="31" width="50" height="32"').replace('aria-hidden="true"', '');
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="culusw" cx="38%" cy="32%"><stop offset="0" stop-color="#d4473a"/><stop offset=".7" stop-color="#8a1d12"/><stop offset="1" stop-color="#5e110a"/></radialGradient></defs><path d="${edge}" fill="url(#culusw)"/><circle cx="50" cy="50" r="30" fill="none" stroke="#e8c84a" stroke-width="1.6"/><circle cx="50" cy="50" r="26" fill="none" stroke="#e8c84a" stroke-width=".6" stroke-dasharray="1.5 2"/><g style="color:#e8c84a">${tugra}</g></svg>`;
}
function _playCulus(done) {
  if (!selectedSultan) { done(); return; }
  const en = window.LANG === 'en', id = selectedSultan.id;
  let first = true;
  try { first = localStorage.getItem("sadrazam_culus_seen") !== "1"; localStorage.setItem("sadrazam_culus_seen", "1"); } catch (e) {}
  const name = (en && window.EN_SULTANS && window.EN_SULTANS[id]) ? window.EN_SULTANS[id].name : selectedSultan.name;
  const line = (CULUS_LINES[id] || CULUS_LINES.kanuni)[en ? 1 : 0];
  const adv = selectedAdvisors.map(a => a.name);
  const advLine = adv.length ? (en ? `${adv.join(" and ")} took ${adv.length > 1 ? "their places" : "his place"} at your side.` : `${adv.join(" ve ")} yanında yerini aldı.`) : "";
  const k = first ? 1 : 0.5; // sonraki oyunlarda yarı süre
  const ov = document.createElement("div");
  ov.id = "culus-overlay";
  ov.innerHTML = `
    <div class="cu-k">${en ? "ACCESSION" : "GÖREVE BAŞLAMA"} · ${SULTAN_HICRI_START[id] || hicriYear}${en ? " AH" : ""}</div>
    <div class="cu-plate"><span>${name.toLocaleUpperCase(en ? 'en' : 'tr')}</span></div>
    <div class="cu-arch"><div style="background-image:url('assets/characters/1-sultan.jpg')"></div></div>
    <div class="cu-line"></div>
    <div class="cu-adv">${advLine}</div>
    <div class="cu-sealbox"><div class="cu-shadow"></div><img class="cu-seal cu-seal-img" src="assets/icons/muhur-humayun.png" alt=""></div>
    <button type="button" class="cu-take">${en ? "TAKE THE SEAL" : "MÜHRÜ AL"}</button>
    <div class="cu-door l"></div><div class="cu-door r"></div>`;
  document.body.appendChild(ov);
  const lineEl = ov.querySelector(".cu-line"), timers = [];
  let typeT = null, finished = false, closed = false;
  const fullText = "“" + line + "”";
  const showAll = () => {
    if (finished) return; finished = true;
    timers.forEach(clearTimeout); clearInterval(typeT);
    lineEl.textContent = fullText;
    ov.classList.add("st1", "st2", "st3");
  };
  const close = () => {
    if (closed) return; closed = true;
    try { Haptics.cardPickup(); } catch (e) {}
    ov.classList.add("taken");
    setTimeout(() => { ov.classList.add("out"); setTimeout(() => { ov.remove(); done(); }, 450); }, 450);
  };
  requestAnimationFrame(() => ov.classList.add("on"));
  timers.push(setTimeout(() => { ov.classList.add("st1"); try { if (window.playSelectConfirm) playSelectConfirm(); } catch (e) {} }, 300 * k));
  timers.push(setTimeout(() => {
    ov.classList.add("st2");
    let i = 0;
    typeT = setInterval(() => { lineEl.textContent = fullText.slice(0, ++i); if (i >= fullText.length) clearInterval(typeT); }, first ? 30 : 15);
  }, 1900 * k));
  timers.push(setTimeout(() => { ov.classList.add("st3"); finished = true; try { Haptics.statPositive(); } catch (e) {} }, (1900 + fullText.length * (first ? 30 : 15) + 500) * k));
  ov.addEventListener("click", (e) => {
    if (e.target.closest(".cu-take") && ov.classList.contains("st3")) { close(); return; }
    showAll();
  });
}

// ── TUTORIAL ──────────────────────────────────────────────────────
const TUTORIAL_STEPS = [
  {
    stat: "saray",
    icon: "assets/icons/icon-saray.png",
    title: "Saray",
    desc: "Sultanın sana güveni. Sıfırlanırsa idam, yüze çıkarsa tehdit."
  },
  {
    stat: "yeniceri",
    icon: "assets/icons/icon-ordu.png",
    title: "Ordu",
    desc: "Yeniçerilerin sadakati. Zayıflarsa düşman, güçlenirse isyan."
  },
  {
    stat: "ulema",
    icon: "assets/icons/icon-ulema.png",
    title: "Ulema",
    desc: "Dini otoritenin desteği. Yitirirsen linç, çok güçlenirse bağımsızlaşır."
  },
  {
    stat: "hazine",
    icon: "assets/icons/icon-hazine.png",
    title: "Hazine",
    desc: "Devlet kasası. Boşalırsa iflas, taşarsa zimmet suçlaması."
  },
  {
    stat: null,
    icon: null,
    title: "Padişah Fermanı",
    desc: "Her yılın başında Sultan bir ferman verir. Yıl sonunda bakılır: yerine getirirsen sabrı artar, Vezirler Defteri'ne mühür düşer."
  },
  {
    stat: null,
    icon: null,
    title: "Divan'ın İnsanları",
    desc: "Valide Sultan, Rakip Vezir, Yeniçeri Ağası, Şeyhülislam, Defterdar ve Casuslar Başı seni hatırlar. İsteklerini kabul ettikçe yakınlaşır, reddettikçe uzaklaşırsın. Can dostun seni bir kez ölümden kurtarır; can düşmanın komplo kurar."
  },
  {
    stat: null,
    icon: null,
    title: "Nasıl Oynanır?",
    desc: "Kartları sola kaydır → Hayır. Sağa kaydır → Evet.\nYa da klavyede ← → tuşlarını kullan.\nDört gücü dengede tut — ne kadar uzun kalabilirsin?"
  }
];

function showTutorial(onDone) {
  let step = 0;
  const overlay = document.createElement('div');
  overlay.id = 'tutorial-overlay';
  const isEN = window.LANG === 'en';
  const steps = (isEN && window.EN_TUTORIAL_STEPS) ? window.EN_TUTORIAL_STEPS : TUTORIAL_STEPS;
  const nextLabel = isEN ? 'NEXT →' : 'İLERİ →';
  const startLabel = isEN ? 'START' : 'BAŞLA';

  function renderStep() {
    const s = steps[step];
    const isLast = step === steps.length - 1;
    overlay.innerHTML = `
      <div id="tutorial-box">
        ${s.icon ? `<img src="${s.icon}" id="tutorial-icon" alt="${s.title}">` : '<div id="tutorial-icon-placeholder">✦</div>'}
        <div id="tutorial-title">${s.title}</div>
        <div id="tutorial-desc">${s.desc.replace(/\n/g,'<br>')}</div>
        <div id="tutorial-progress">${steps.map((_,i) => `<span class="${i===step?'active':''}"></span>`).join('')}</div>
        <button id="tutorial-next">${isLast ? startLabel : nextLabel}</button>
        ${s.stat ? `<div id="tutorial-stat-highlight" data-stat="${s.stat}"></div>` : ''}
      </div>`;

    // Stat barını highlight et
    if (s.stat) {
      const fill = document.querySelector(`.stat[data-stat="${s.stat}"]`);
      if (fill) fill.classList.add('tutorial-highlight');
    }

    overlay.querySelector('#tutorial-next').onclick = () => {
      if (s.stat) {
        const fill = document.querySelector(`.stat[data-stat="${s.stat}"]`);
        if (fill) fill.classList.remove('tutorial-highlight');
      }
      step++;
      if (step >= steps.length) {
        overlay.remove();
        localStorage.setItem('sadrazam_tutorial_done', '1');
        onDone();
      } else {
        renderStep();
      }
    };
  }

  document.body.appendChild(overlay);
  renderStep();
}

// ── MP3 MÜZİK SİSTEMİ (Playlist + Shuffle + Fade) ───────────────
const MUSIC_VOL = 0.60;   // Genel ses seviyesi — rahatsız etmeyecek düzeyde
const FADE_MS   = 1500;   // Kategori geçiş süresi (ms)
const FADE_END  = 3.0;    // Parça bitmeden kaç saniye önce fade-out başlar

// ── Playlist tanımları ────────────────────────────────────────────
const _MENU_TRACKS = [   // yalnızca menüde çalar
  'assets/music/menu.m4a',
  'assets/music/menu1.m4a',
  'assets/music/menu5.m4a',
  'assets/music/menu6.m4a',
  'assets/music/sadrazam.m4a' // 11 Aralık 2026: talim parçası menüde de çalar
];
const _TALIM_TRACKS = ['assets/music/sadrazam.m4a']; // Çaylaklık (talim.js) boyunca çalan TEK parça
const _GAME_TRACKS = [   // yalnızca oyun içinde çalar
  'assets/music/oyunici.m4a',
  'assets/music/oyun1.m4a',
  'assets/music/oyun2.m4a',
  'assets/music/oyun3.m4a',
  'assets/music/oyun5.m4a',
  'assets/music/oyun6.m4a'
];

// Her kategori için durum nesnesi
const _music = {
  menu: { audio: null, tracks: _MENU_TRACKS, queue: [], qi: 0, fading: false },
  game: { audio: null, tracks: _GAME_TRACKS, queue: [], qi: 0, fading: false },
  talim: { audio: null, tracks: _TALIM_TRACKS, queue: [], qi: 0, fading: false }
};
let _activeMusicTarget = null;

// Fisher-Yates karıştırma
function _shuffleTracks(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Sıradaki parçayı al — liste bitince yeniden karıştır
function _nextTrack(m) {
  if (m.qi >= m.queue.length) {
    m.queue = _shuffleTracks(m.tracks);
    m.qi = 0;
  }
  return m.queue[m.qi++];
}

// Audio element'e parça-sonu handler ekle (fade out → fade in next)
function _attachEndHandler(audio, m) {
  audio.ontimeupdate = function() {
    if (m.fading || !audio.duration) return;
    if (audio.currentTime >= audio.duration - FADE_END) {
      m.fading = true;
      _fadeVol(audio, 0, 2000, () => {
        audio.src = _nextTrack(m);
        audio.load();
        m.fading = false;
        audio.play().catch(() => {});
        _fadeVol(audio, MUSIC_VOL, 1800);
      });
    }
  };
}

function _ensureAudio() {
  Object.keys(_music).forEach(cat => {
    const m = _music[cat];
    if (!m.audio && m.tracks.length > 0) {
      m.audio = new Audio(_nextTrack(m));
      m.audio.volume = 0;
      _attachEndHandler(m.audio, m);
    }
  });
}

function _fadeVol(audio, target, duration, callback) {
  if (!audio) return;
  clearInterval(audio._fadeInterval);
  const start = audio.volume;
  const diff  = target - start;
  const steps = Math.max(1, Math.round(duration / 30));
  let count = 0;
  audio._fadeInterval = setInterval(() => {
    count++;
    audio.volume = Math.max(0, Math.min(1, start + (diff / steps) * count));
    if (count >= steps) {
      clearInterval(audio._fadeInterval);
      audio.volume = target;
      if (target <= 0.001) { audio.pause(); }
      if (callback) callback();
    }
  }, 30);
}

function _switchMusic(target) {
  _ensureAudio();
  if (_activeMusicTarget === target) return;
  _activeMusicTarget = target;

  const mIn  = _music[target];
  // Çıkan müzik(ler)i fade out — 11 Aralık 2026: üç kategori (menü / oyun / talim); gelen dışındaki HEPSİ susar
  let anyOut = false;
  Object.keys(_music).forEach(cat => {
    if (cat === target) return;
    const mOut = _music[cat];
    if (mOut.audio && !mOut.audio.paused) {
      anyOut = true;
      mOut.fading = true;
      _fadeVol(mOut.audio, 0, FADE_MS, () => {
        if (mOut.audio) { mOut.audio.pause(); mOut.audio.currentTime = 0; }
        mOut.fading = false;
      });
    }
  });

  // Gelen müziği yarı-geçiş sonrası fade in
  const delay = anyOut ? FADE_MS / 2 : 0;
  setTimeout(() => {
    if (!mIn.audio) return;
    mIn.audio.play().catch(() => {});
    _fadeVol(mIn.audio, MUSIC_VOL, FADE_MS);
  }, delay);
}

// Talim (talim.js) bekliyor ya da sürüyorsa menü müziği HİÇ başlamaz: talimde yalnız sadrazam.m4a çalar.
function _talimHoldsMusic() { try { return !!(window.Talim && window.Talim.holdsMusic()); } catch (e) { return false; } }
function playMenuMusic() { if (window.musicEnabled !== false && !_talimHoldsMusic()) _switchMusic('menu'); }
function playGameMusic()  { if (window.musicEnabled !== false) _switchMusic('game'); }
// Talimde ayarlara girilemez; parça müzik ayarından bağımsız HER ZAMAN çalar (kullanıcı kararı, 11 Aralık 2026)
function playTalimMusic() { _switchMusic('talim'); }
function stopTalimMusic(done) {
  const m = _music.talim;
  if (_activeMusicTarget === 'talim') _activeMusicTarget = null;
  if (!m.audio || m.audio.paused) { if (done) done(); return; }
  m.fading = true;
  _fadeVol(m.audio, 0, FADE_MS, () => { if (m.audio) { m.audio.pause(); m.audio.currentTime = 0; } m.fading = false; if (done) done(); });
}
window.playTalimMusic = playTalimMusic; window.stopTalimMusic = stopTalimMusic;
function stopAllMusic() {
  _activeMusicTarget = null;
  _ensureAudio();
  Object.keys(_music).forEach(cat => {
    const m = _music[cat];
    if (m.audio) {
      m.fading = true;
      _fadeVol(m.audio, 0, FADE_MS, () => {
        if (m.audio) { m.audio.pause(); m.audio.currentTime = 0; }
        m.fading = false;
      });
    }
  });
}

// Uygulama background'a geçince duraklat, geri gelince devam et
document.addEventListener('visibilitychange', () => {
  Object.keys(_music).forEach(cat => {
    const a = _music[cat].audio;
    if (!a) return;
    if (document.hidden) { if (!a.paused) { a.pause(); a._wasPlaying = true; } }
    else if (a._wasPlaying) { a._wasPlaying = false; if (_activeMusicTarget === cat) a.play().catch(() => {}); }
  });
});

// Arkaplanda kalırken bir kart animasyonu/sürüklemesi yarıda kesilmiş olabilir
// (tarayıcı setTimeout'ları throttle/durdurabiliyor) — geri dönünce kart'ı
// güvenli bir duruma sıfırla, yoksa oyun kalıcı olarak "takılı" görünür.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (typeof isAnimating !== 'undefined' && isAnimating) {
    isAnimating = false;
  }
  if (typeof isDragging !== 'undefined' && isDragging) {
    isDragging = false;
  }
  const cardEl = document.getElementById('card');
  if (cardEl) {
    cardEl.classList.remove('dragging');
    cardEl.style.transition = 'none';
    cardEl.style.transform = 'translateX(0) rotate(0deg)';
    cardEl.style.opacity = '';
  }
});

// ── AMBIENT MÜZİK (Web Audio — efekt sesleri için korundu) ───────
// Ambient Web Audio kaldırıldı — sadece MP3 müzik kullanılıyor
let ambientCtx = null;
let ambientNodes = [];
let ambientRunning = false;

function startAmbientMusic() {
  playGameMusic(); // MP3 oyun müziğine geç — başka ses üretilmez
}

function playAmbientLayer() { /* Kaldırıldı — sadece MP3 müzik kullanılıyor */ }

function stopAmbientMusic() {
  playMenuMusic(); // Game Over / Restart → MP3 menü müziğine geri dön
  ambientRunning = false;
}

// ── Boot ──────────────────────────────────────────────────────────
// Kart verisi. 7 Aralık 2026: zincirde hata yakalayıcı yoktu — sayfa yüklenirken yenilenirse (ör. vault.js yedekten
// geri yükleyip sayfayı yeniden açınca) "Load failed" yakalanmamış hata veriyordu; yakalanır ve iki kez yeniden denenir.
(function _loadCards(n) {
  fetch("data/cards.json")
    .then(r => r.json())
    .then(data => {
      allCards = data.cards;
      checkResumeAvailable();
      try { _sealMenuRefresh(); } catch (e) {}
    })
    .catch(e => { if (n < 2) setTimeout(() => _loadCards(n + 1), 400); else console.warn("[kartlar] yüklenemedi", e); });
})(0);

// ── SAVE / RESUME ─────────────────────────────────────────────────
function saveGameState() {
  if (!selectedSultan || isGameOver) return;
  try {
    const state = {
      stats, year, cardsPlayed, hicriYear, hicriMonth,
      activeFlags: Object.keys(activeFlags),
      isNight, sultanSabir, currentTitle, isPasaMode, pasaPromoted,
      sultanWarningShown: _sultanWarningShown,
      playerItems, playerItemExpiry, selectedSultanId: selectedSultan?.id,
      selectedAdvisorIds: selectedAdvisors.map(a => a.id),
      characterMemory, factionFavors, factionPressureSent,
      playCounts, lpa: _cardLastAt, cursedEver, traitorInvestigated, hiddenTraitor,
      scheduledCards, forcedQueueIds: forcedQueue.map(c => c.id),
      provinceLoyalty, savasSonucSchedule: _savasSonucSchedule, eyaletIsyanSchedule: _eyaletIsyanSchedule,
      sultanFavorSchedule: _sultanFavorSchedule, sultanFavorTurns: _sultanFavorTurns,
      lastEasterEggAt: _lastEasterEggAt, lastSultanCardAt: _lastSultanCardAt,
      golgeShownThisGame: _golgeShownThisGame,
      halkSevgisiShownThisGame: _halkSevgisiShownThisGame,
      casusAgiShownThisGame: _casusAgiShownThisGame,
      mektup1Shown: _mektup1Shown, mektup2Shown: _mektup2Shown,
      mektup3Shown: _mektup3Shown, mektup4Shown: _mektup4Shown,
      golgeThreshold: _golgeThreshold, mirasThreshold: _mirasThreshold,
      mektup1Threshold: _mektup1Threshold, mektup2Threshold: _mektup2Threshold,
      mektup3Threshold: _mektup3Threshold, mektup4Threshold: _mektup4Threshold,
      ramazanShownThisGame: _ramazanShownThisGame,
      easterPargaliDone: _easterPargaliDone,
      hekimDinlenme20Shown: _hekimDinlenme20Shown,
      secondChanceOfferedThisGame: _secondChanceOfferedThisGame,
      receivedLetters,
      muneccimN: _muneccimN, muneccimAt: _muneccimAt,
      memLog: _memLog, memN: _memN, memAt: _memAt,
      timedUsedYear: _timedUsedYear,
      ferman: _ferman, fermanStreak: _fermanStreak, fermanDone: _fermanDoneThisGame, fermanTotal: _fermanTotalThisGame,
      relPoints, relRescued: _relRescued, relKomploAt: _relKomploAt, relKomploDone: _relKomploDone, divanYear: _divanYear, divanUsed: _divanUsed,
      era: _eraState, dip: _dipState, ys: { s1: _ysSnap1, s5: _ysSnap5, def: _ysDeferred, last: _ysLastYear },
      endState: _endState,
      cag: _cagSave(),
      chronicle,
      // 8 Ekim 2026: başarım sayaçları da kayda girer (kayıttan dönülünce sıfırlanıyordu)
      v8: _v8Save(),
      oteki: (() => { try { return window.OtekiOda ? OtekiOda.save() : null; } catch (e) { return null; } })(),
      gf: (() => { try { return window.GunFerman ? GunFerman.save() : null; } catch (e) { return null; } })(),
      dp: (() => { try { return window.Donem ? Donem.save() : null; } catch (e) { return null; } })(),
      sealB: _sealBonus, yc: _yearClosedFor,
      ach: { seen: [...seenCharacters], letters: receivedLetters, chance: chanceCardsPlayed, cstreak: chanceStreak, chains: chainsCompleted, war: warVictory, wars: warVictories, items: itemsUsed, uniq: [...uniqueItemsCollected], minH: minHazine, maxS: maxSaray, maxH: maxHazine, minA: minAnyStat, sc: _scUsedThisGame },
      v: 3
    };
    localStorage.setItem('sadrazam_save', JSON.stringify(state));
  } catch(e) {}
}

function clearSave() {
  localStorage.removeItem('sadrazam_save');
}

// 8 Ekim 2026 (kullanıcı isteği): kayıtlı oyun sorusu açılışta kendiliğinden çıkan bir bant
// DEĞİL — bant bütün menülerin üstünde asılı kalıyordu. Soru yalnız OYNA'ya basılınca sorulur
// (_askResumeThen). Açılışta sadece eski/bozuk kayıt temizlenir.
function _getResumableSave() {
  const raw = localStorage.getItem('sadrazam_save');
  if (!raw) return null;
  try { const s = JSON.parse(raw); if (!s || !s.v || s.v < 2 || !s.selectedSultanId) { clearSave(); return null; } return s; }
  catch (e) { clearSave(); return null; }
}
function checkResumeAvailable() { _getResumableSave(); }
function _resumeSavedGame(s) {
  introScreen.style.display = "none";
  const sultanSc = document.getElementById("sultan-screen");
  const advisorSc = document.getElementById("advisor-screen");
  if (sultanSc) sultanSc.classList.add("hidden");
  if (advisorSc) advisorSc.classList.add("hidden");
  loadGameState(s);
  startAmbientMusic();
}
// OYNA: kayıtlı saltanat varsa önce sor. onNew = yeni oyunun normal akışı (mod seçimi).
function _askResumeThen(onNew) {
  const s = _getResumableSave();
  if (!s) { onNew(); return; }
  if (document.getElementById('resume-ask')) return;
  const en = window.LANG === 'en';
  const sName = (() => { const su = SULTANS.find(x => x.id === s.selectedSultanId); if (!su) return ""; return (en && window.EN_SULTANS && window.EN_SULTANS[su.id]) ? window.EN_SULTANS[su.id].name : su.name; })();
  const month = (en && window.EN_HICRI_MONTHS ? window.EN_HICRI_MONTHS : HICRI_MONTHS)[(s.hicriMonth || 0) % 12];
  const ov = document.createElement('div');
  ov.id = 'resume-ask';
  ov.className = 'info-panel-overlay';
  ov.innerHTML = `<div class="ip-box ra-box" role="dialog">
      <div class="ip-title">${en ? "UNFINISHED REIGN" : "YARIM KALAN SALTANAT"}</div><div class="ip-div"></div>
      <p class="ra-text">${en ? "You have a reign in progress:" : "Süren bir saltanatın var:"}</p>
      <div class="ra-when"><b>${en ? `Year ${s.year}` : `${s.year}. Yıl`}</b> · ${month} ${s.hicriYear}${sName ? `<br><span>${sName}${s.isPasaMode ? (en ? " · Pasha mode" : " · Paşa modu") : ""}</span>` : ""}</div>
      <button type="button" class="ra-go">${en ? "CONTINUE" : "DEVAM ET"}</button>
      <button type="button" class="ra-new">${en ? "NEW GAME" : "YENİ OYUN"}</button>
      <div class="ra-warn hidden">${en ? "Your unfinished reign will be erased. Start a new one?" : "Yarım kalan saltanatın silinecek. Yeni oyuna başlansın mı?"}
        <div class="ra-wb"><button type="button" class="ra-no">${en ? "CANCEL" : "VAZGEÇ"}</button><button type="button" class="ra-yes">${en ? "START NEW" : "YENİ BAŞLAT"}</button></div></div>
      <button type="button" class="ra-close">${en ? "Close" : "Kapat"}</button>
    </div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('on'));
  const close = () => ov.remove();
  ov.querySelector('.ra-go').onclick = () => { if (window.playSelectConfirm) playSelectConfirm(); close(); _resumeSavedGame(s); };
  ov.querySelector('.ra-new').onclick = () => { ov.querySelector('.ra-warn').classList.remove('hidden'); ov.querySelector('.ra-new').classList.add('hidden'); };
  ov.querySelector('.ra-no').onclick = () => { ov.querySelector('.ra-warn').classList.add('hidden'); ov.querySelector('.ra-new').classList.remove('hidden'); };
  ov.querySelector('.ra-yes').onclick = () => { clearSave(); close(); onNew(); };
  ov.querySelector('.ra-close').onclick = close;
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
}

function loadGameState(s) {
  isPaywalled = false; // kayıtlar her zaman paywall tetiklenmeden önce alınır, savunma amaçlı sıfırlama
  _sealBonus = s.sealB ? 1 : 0;
  _yearClosedFor = typeof s.yc === "number" ? s.yc : -1;
  // Sultan ve danışmanları geri yükle
  selectedSultan = SULTANS.find(su => su.id === s.selectedSultanId) || SULTANS[0];
  selectedAdvisors = (s.selectedAdvisorIds || []).map(id => ADVISORS.find(a => a.id === id)).filter(Boolean);

  stats = s.stats;
  year = s.year;
  cardsPlayed = s.cardsPlayed;
  hicriYear = s.hicriYear;
  hicriMonth = s.hicriMonth;
  activeFlags = {};
  (s.activeFlags || []).forEach(f => activeFlags[f] = true);
  isNight = s.isNight;
  sultanSabir = s.sultanSabir;
  currentTitle = s.currentTitle || "SADRAZAM";
  isPasaMode = s.isPasaMode;
  pasaPromoted = s.pasaPromoted;
  playerItems = s.playerItems || [null,null,null];
  playerItemExpiry = s.playerItemExpiry || [null,null,null];
  characterMemory = s.characterMemory || {};
  factionFavors = s.factionFavors || {saray:0,ordu:0,din:0,halk:0};
  factionPressureSent = s.factionPressureSent || {saray:false,ordu:false,din:false,halk:false};
  playCounts = s.playCounts || {};
  _cardLastAt = (s.lpa && typeof s.lpa === "object") ? s.lpa : {};
  cursedEver = s.cursedEver;
  traitorInvestigated = s.traitorInvestigated;
  // Eski kayıtlarda bozuk biçimli hain anahtarı olabilir (27 Eylül 2026 öncesi)
  const _legacyTraitorKeys = { "3-Seyhulislam": "3-seyhulislam", "4. Defterdar": "4-defterdar",
    "5. Valide Sultan": "5-valide-sultan", "6. Kaptan-ı Derya": "6-kaptan-i-derya",
    "7. Yabancı Elçi": "7-yabanci-elci", "8. Rakip Vezir": "8-rakip-vezir" };
  hiddenTraitor = _legacyTraitorKeys[s.hiddenTraitor] || s.hiddenTraitor;
  scheduledCards = s.scheduledCards || [];
  forcedQueue = (s.forcedQueueIds || []).map(id => allCards.find(c => c.id === id)).filter(Boolean);
  _sultanWarningShown = s.sultanWarningShown || false;
  provinceLoyalty = s.provinceLoyalty || { rumeli:50, anadolu:50, misir:50, dogu:50, akdeniz:50 };
  _savasSonucSchedule = s.savasSonucSchedule || null;
  _eyaletIsyanSchedule = s.eyaletIsyanSchedule || [];
  _sultanFavorSchedule = s.sultanFavorSchedule || [];
  _sultanFavorTurns = s.sultanFavorTurns || 0;
  _lastEasterEggAt = s.lastEasterEggAt ?? -999;
  _lastSultanCardAt = s.lastSultanCardAt ?? -999;
  _golgeShownThisGame = s.golgeShownThisGame || false;
  _halkSevgisiShownThisGame = s.halkSevgisiShownThisGame || false;
  _casusAgiShownThisGame = s.casusAgiShownThisGame || false;
  _mektup1Shown = s.mektup1Shown || false;
  _mektup2Shown = s.mektup2Shown || false;
  _mektup3Shown = s.mektup3Shown || false;
  _mektup4Shown = s.mektup4Shown || false;
  _golgeThreshold = s.golgeThreshold || _golgeThreshold;
  _mirasThreshold = s.mirasThreshold || _mirasThreshold;
  _mektup1Threshold = s.mektup1Threshold || _mektup1Threshold;
  _mektup2Threshold = s.mektup2Threshold || _mektup2Threshold;
  _mektup3Threshold = s.mektup3Threshold || _mektup3Threshold;
  _mektup4Threshold = s.mektup4Threshold || _mektup4Threshold;
  _ramazanShownThisGame = s.ramazanShownThisGame || false;
  _easterPargaliDone = s.easterPargaliDone || false;
  _hekimDinlenme20Shown = s.hekimDinlenme20Shown || false;
  _secondChanceOfferedThisGame = s.secondChanceOfferedThisGame || false;
  receivedLetters = s.receivedLetters || 0;
  _muneccimN = s.muneccimN || 0; _muneccimAt = s.muneccimAt ?? -999;
  _memLog = Array.isArray(s.memLog) ? s.memLog.filter(e => e && e.id && (e.dir === "left" || e.dir === "right")) : []; _memN = s.memN || 0; _memAt = s.memAt ?? -999;
  _timedUsedYear = s.timedUsedYear || 0;
  _ferman = s.ferman || null; _fermanStreak = s.fermanStreak || 0; _fermanQueue = []; _fermanShowing = false;
  _fermanDoneThisGame = s.fermanDone || 0; _fermanTotalThisGame = s.fermanTotal || 0;
  setTimeout(_renderFermanChip, 0);
  relPoints = s.relPoints || {}; _relRescued = s.relRescued || {}; _relKomploAt = s.relKomploAt || {}; _relKomploDone = s.relKomploDone || {};
  _eraReset(s.era);
  _ysReset(s.ys);
  _dipReset(s.dip);
  _applyCosmetics();
  _divanYear = s.divanYear || 0; _divanUsed = s.divanUsed || [];
  _endState = s.endState ? { ..._endFresh(), ...s.endState } : _endFresh();
  _cagReset(s.cag);
  chronicle = Array.isArray(s.chronicle) ? s.chronicle : [];
  _v8Load(s.v8);
  try { _applyCosmetics(); } catch (e) {} // emanet (v8.em) yüklendikten SONRA: ödünç çerçeve/bar kayıttan dönünce de takılı olsun
  try { if (window.OtekiOda) OtekiOda.load(s.oteki); } catch (e) {}
  try { if (window.GunFerman) GunFerman.load(s.gf); } catch (e) {}
  try { if (window.Donem) Donem.load(s.dp); } catch (e) {}
  try { _lutufRecover(s); } catch (e) {}
  try { _paidRecover(s); } catch (e) {}
  if (s.ach && typeof s.ach === "object") { try {
    const A = s.ach;
    seenCharacters = new Set(Array.isArray(A.seen) ? A.seen : []); receivedLetters = A.letters || 0; chanceCardsPlayed = A.chance || 0; chanceStreak = A.cstreak || 0;
    chainsCompleted = A.chains || 0; warVictory = !!A.war; warVictories = A.wars || 0; itemsUsed = A.items || 0; uniqueItemsCollected = new Set(Array.isArray(A.uniq) ? A.uniq : []);
    if (typeof A.minH === "number") minHazine = A.minH; if (typeof A.maxS === "number") maxSaray = A.maxS; if (typeof A.maxH === "number") maxHazine = A.maxH; if (typeof A.minA === "number") minAnyStat = A.minA;
    _scUsedThisGame = !!A.sc;
  } catch (e) {} }
  isGameOver = false;
  activeArcs = {};
  triggeredArcs = {};
  deathCharacterKey = null;
  isInvestigating = false;
  dangerPulseActive = false;

  if (titleLabel) titleLabel.textContent = currentTitle;
  if (isNight) gameScreen.classList.add("night-mode");
  else gameScreen.classList.remove("night-mode");

  updateItemBar();
  updateYearLabel();
  updateStatUI();
  updateDynamicSubtitle();
  ensureFateBar();
  // Tutorial atlansın — devam ediyoruz
  localStorage.setItem('sadrazam_tutorial_done', '1');
  gameScreen.classList.remove("hidden");
  if (_loadAdvance) {
    // Mühür açıldı: kayıt 2. yıl sınırında (paywall anında) alınmıştı — yılı ilerlet (kapanışlar
    // _yearClosedFor sayesinde tekrar işlenmez, Yıl Sonu ekranı _ysLastYear sayesinde tekrar çıkmaz).
    _loadAdvance = false;
    advanceYear();
    if (!isGameOver && !isPaywalled) { saveGameState(); dealNext(); }
    return;
  }
  dealNext();
}

// ── Osmanlı Takvimi ───────────────────────────────────────────────
function updateYearLabel() {
  if (!yearLabel) return;
  const months = (window.LANG === 'en' && window.EN_HICRI_MONTHS) ? window.EN_HICRI_MONTHS : HICRI_MONTHS;
  const monthName = months[hicriMonth % 12];
  const seasonLabel = getSeasonLabel();
  yearLabel.textContent = `${monthName} ${hicriYear} · ${seasonLabel}`;
  try { _fitYearLabel(); } catch (e) {}
}
// K3-A (12 Kasım 2026): kaftan köşesi solda yer aldığı için uzun ay adları ("Cemaziyelevvel … · Sonbahar")
// kesilmesin diye tarih yazısı sığana kadar kademeli küçülür (en az 12px). Kısa adlarda hiçbir şey değişmez.
// 6 Aralık 2026: 11px kademesi + İngilizcede kısa ay adı yedeği ("Jumada al-Awwal" 320px'te 12px'te bile 51px
// taşıyordu). Oyun ekranı gizliyken ölçülemez — dealNext'te de çağrılır (ilk kartta hiç sığdırılmıyordu).
window.addEventListener("resize", () => { try { _fitYearLabel(); } catch (e) {} try { _fitCard(true); _fitCardSoon(); } catch (e) {} });

// 13 Aralık 2026 — kart ekrana sığsın: #game ekran boyu, içerik ortalı. Kartta fazladan satır (yatıştırma çipi,
// ilişki satırı, Kader zarı paneli, uzun metin) olunca sütun ekrandan uzun oluyor, taşma İKİ uca dağılıyordu:
// üstte güç adları, altta eşya çubuğu kesiliyordu (390×844'te bile; 320×568 EN'de 202 kart). Sabit vh kuralları her
// durumu karşılayamıyor → kart çizildikten sonra taşma ÖLÇÜLÜR ve tam o kadar önce kart yazısından (kendi içinde
// kayar, en az 64px), yetmezse portreden (en az 56px) alınır. Taşmayan kartta hiçbir şey değişmez.
const FIT_TXT_MIN = 64, FIT_IMG_MIN = 56;
function _fitCardOver() {
  const g = document.getElementById("game"), a = document.getElementById("ios-safe-top"), b = document.getElementById("ios-safe-bottom");
  if (!g || !a || !b || !g.getClientRects().length || getComputedStyle(g).display === "none") return 0;
  const cs = getComputedStyle(g);
  const avail = g.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
  return b.getBoundingClientRect().bottom - a.getBoundingClientRect().top - avail;
}
function _fitCard(reset) {
  const cd = document.getElementById("card"); if (!cd) return;
  const ca = document.getElementById("card-area");
  if (reset) { cd.classList.remove("fit-t", "fit-i", "fit-c"); cd.style.removeProperty("--fit-txt"); cd.style.removeProperty("--fit-img"); if (ca) ca.classList.remove("fit-s"); }
  let over = Math.ceil(_fitCardOver());
  if (over <= 0) return;
  const ct = document.getElementById("card-text"), im = document.getElementById("card-image"), g = document.getElementById("game");
  // offsetHeight: düzen boyu (portredeki nefes animasyonunun ölçeği karışmasın)
  const hOf = (e) => (e && e.getClientRects().length ? e.offsetHeight : 0);
  const cutTxt = (min) => { const th = hOf(ct), cut = Math.max(0, Math.min(over, th - min)); if (cut < 1) return false;
    cd.style.setProperty("--fit-txt", (th - cut) + "px"); cd.classList.add("fit-t"); return true; };
  const cutImg = (min) => { const ih = hOf(im), cut = Math.max(0, Math.min(over + 1, ih - min)); if (cut < 1) return false;
    cd.style.setProperty("--fit-img", (ih - cut) + "px"); cd.classList.add("fit-i"); return true; };
  const imgSoft = Math.max(FIT_IMG_MIN, Math.round((g ? g.clientHeight : 0) * 0.28));
  const steps = [
    // 0) kenar sekmesindeki uzun (dikey) seçenek yazısı sütunu karttan uzun yapabiliyor → sekme boyunu karttan alsın
    () => { if (!ca || ca.classList.contains("fit-s")) return false; ca.classList.add("fit-s"); return true; },
    () => cutImg(imgSoft),            // 1) büyük portre (ekranın %28'inden uzunsa) önce kısalır
    () => cutTxt(FIT_TXT_MIN),        // 2) yazı kendi içinde kayar
    () => cutImg(FIT_IMG_MIN),        // 3) portre en aza
    () => { if (cd.classList.contains("fit-c")) return false; cd.classList.add("fit-c"); return true; }, // 4) paneller sıkışır
    () => cutTxt(48), () => cutImg(44) // 5) son çare
  ];
  let changed = false;
  for (const st of steps) {
    if (over <= 0) break;
    if (st()) { changed = true; over = Math.ceil(_fitCardOver()); }
  }
  if (changed) { try { document.dispatchEvent(new Event("sadrazam:cardfit")); } catch (e) {} }
}
let _fitT = null;
function _fitCardSoon() {
  requestAnimationFrame(() => requestAnimationFrame(() => { try { _fitCard(false); } catch (e) {} }));
  clearTimeout(_fitT); _fitT = setTimeout(() => { try { _fitCard(false); } catch (e) {} }, 180);
}
// Kart içeriği sonradan büyürse (zar sonucu, çip, ilişki satırı) yeniden sığdır — yalnız küçültür, döngü yapmaz
try {
  const _fitRO = new ResizeObserver(() => requestAnimationFrame(() => { try { _fitCard(false); } catch (e) {} })); // bir kare sonra: geri çağrı içinde düzen değişirse "ResizeObserver loop" hatası olur
  document.addEventListener("DOMContentLoaded", () => { const cb = document.getElementById("card-bottom"); if (cb) _fitRO.observe(cb); });
  const _cb0 = document.getElementById("card-bottom"); if (_cb0) _fitRO.observe(_cb0);
} catch (e) {}
const EN_HICRI_SHORT = ["Muharram", "Safar", "Rabi I", "Rabi II", "Jumada I", "Jumada II", "Rajab", "Sha'ban", "Ramadan", "Shawwal", "Dhul-Qidah", "Dhul-Hijjah"];
function _fitYearLabel() {
  if (!yearLabel) return;
  if (!yearLabel.clientWidth) return; // oyun ekranı gizli
  // Yazının GERÇEK genişliği (Range, ondalıklı) kutuyla karşılaştırılır. Eski ölçüm (scrollWidth <= clientWidth + 1)
  // yuvarlama + 1 px pay yüzünden 1,1 px taşmayı "sığıyor" sayıyordu → tarayıcı "JUMADA I 927 · WINTE…" diye kesiyordu (16 Aralık 2026).
  const fits = () => { try { const rg = document.createRange(); rg.selectNodeContents(yearLabel); return rg.getBoundingClientRect().width <= yearLabel.getBoundingClientRect().width + 0.01; } catch (e) { return yearLabel.scrollWidth <= yearLabel.clientWidth; } };
  const fit = () => {
    yearLabel.style.fontSize = ""; yearLabel.style.letterSpacing = "";
    for (const [fs, ls] of [[15, 1.5], [14, 1.2], [13, 1], [12, 0.8], [11, 0.6]]) {
      if (fits()) return true;
      yearLabel.style.fontSize = fs + "px"; yearLabel.style.letterSpacing = ls + "px";
    }
    return fits();
  };
  const full = yearLabel.textContent;
  yearLabel.removeAttribute("aria-label");
  if (fit()) return;
  // 1) kısa ad: EN'de ay (Jumada I), TR'de mevsim (Bahar / Güz — İlkbahar/Sonbahar'ın doğal karşılığı)
  // 2) hâlâ sığmıyorsa (320px, ör. "Cemaziyelevvel 927 · İlkbahar") mevsim düşer; tam metin aria-label'da kalır
  let month, season;
  try {
    const en = window.LANG === 'en';
    month = en ? EN_HICRI_SHORT[hicriMonth % 12] : HICRI_MONTHS[hicriMonth % 12];
    season = getSeasonLabel();
    if (!en) season = season.replace(/^İlkbahar$/, "Bahar").replace(/^Sonbahar$/, "Güz");
  } catch (e) { return; }
  yearLabel.textContent = `${month} ${hicriYear} · ${season}`;
  if (fit()) { yearLabel.setAttribute("aria-label", full); return; }
  yearLabel.textContent = `${month} ${hicriYear}`;
  yearLabel.setAttribute("aria-label", full);
  fit();
}

function advanceHicriMonth() {
  hicriMonth++;
  if (hicriMonth >= 12) {
    hicriMonth = 0;
    hicriYear++;
  }
  updateYearLabel();

  // Ramazan ayı — oyun-içi Hicri takvim döngüsünde bir kez, özel bir karar kartı
  if (hicriMonth === 8 && !_ramazanShownThisGame && !isGameOver) {
    _ramazanShownThisGame = true;
    const ramazanCard = allCards.find(c => c.id === 'ramazan_ayi_1');
    if (ramazanCard) forcedQueue.push(ramazanCard);
  }
}

// ── Dinamik Subtitle ──────────────────────────────────────────────
function updateDynamicSubtitle() {
  let subtitle = "";
  const isEN = window.LANG === 'en';
  const ctx = isEN ? window.EN_CONTEXT_SUBTITLES : {};
  const arr = isEN ? window.EN_DYNAMIC_SUBTITLES : DYNAMIC_SUBTITLES;

  if (stats.hazine < 25)           subtitle = isEN ? ctx.hazine_low    : "Hazinenin Dibini Gördüğümüz Yıl";
  else if (stats["yeniçeri"] > 75) subtitle = isEN ? ctx.yeniceri_high : "Orduların Gözde Sadrazamı";
  else if (stats.saray < 25)       subtitle = isEN ? ctx.saray_low     : "Gözden Düştüğümüz Günler";
  else if (stats.ulema > 75)       subtitle = isEN ? ctx.ulema_high    : "Dinin Gölgesinde Saltanat";
  else if (stats.hazine > 75)      subtitle = isEN ? ctx.hazine_high   : "Bereketin Yılı";
  else {
    const idx = (year + cardsPlayed) % (arr ? arr.length : DYNAMIC_SUBTITLES.length);
    subtitle = arr ? arr[idx] : DYNAMIC_SUBTITLES[idx];
  }

  let el = document.getElementById("dynamic-subtitle");
  if (!el) {
    el = document.createElement("div");
    el.id = "dynamic-subtitle";
    const headerRow = document.getElementById("header-row");
    if (headerRow) headerRow.appendChild(el);
  }
  el.textContent = subtitle;
}

// ── Fate Bar (Kader İpleri) ───────────────────────────────────────
function ensureFateBar() {
  if (!document.getElementById("fate-bar")) {
    const fb = document.createElement("div");
    fb.id = "fate-bar";
    const statsBar = document.getElementById("stats-bar");
    if (statsBar && statsBar.parentNode) {
      statsBar.parentNode.insertBefore(fb, statsBar.nextSibling);
    }
  }
  updateFateBar();
}

function updateFateBar() {
  try { _sdEcho(); } catch (e) {} // SD-D: Sade görünümde yankılar kartın köşesinde tek rozet
  const fb = document.getElementById("fate-bar");
  if (!fb) return;
  fb.innerHTML = "";
  _renderChallengeChip(fb);
  if (!scheduledCards.length) return;

  // Group by cardId
  const groups = {};
  scheduledCards.forEach(sc => {
    const c = allCards.find(x => x.id === sc.cardId);
    const label = c ? (c.character_name || sc.cardId) : sc.cardId;
    if (!groups[label]) groups[label] = 0;
    groups[label]++;
  });

  const _en = window.LANG === 'en';
  scheduledCards.forEach(sc => {
    const remaining = Math.max(0, sc.afterCardsPlayed - cardsPlayed);
    const chip = document.createElement("div");
    chip.className = "fate-thread" + (sc.revealed ? " revealed" : "");
    chip.textContent = `⧖ ${remaining} ${_en ? (remaining === 1 ? "card" : "cards") : "kart"}`;
    // Bilinmezlik korunuyor — dokununca Kâtibin Notu açılır (reklam / KATIB_COST akçe)
    chip.title = _en ? `The echo of a decision arrives in ${remaining} cards…` : `Bir kararının yankısı ${remaining} kart içinde gelecek…`;
    chip.addEventListener('click', () => showKatibNotu(sc));
    fb.appendChild(chip);
  });
}

// ── Kâtibin Notu (27 Eylül 2026) ───────────────────────────────────────
// Üstteki "⧖ N kart" göstergesine dokununca: bekleyen sonucu reklamla ya da
// KATIB_COST (2) akçeyle öğren — hangi karardan, kimden, en çok hangi gücü etkileyeceği ve
// genel yönü. Sadece bilgi verir (oyunu değiştirmez). Açılan not kaydedilir.
function _katibAnalysis(sc) {
  const en = window.LANG === 'en';
  const c = allCards.find(x => x.id === sc.cardId);
  if (!c) return null;
  const sum = (fx) => Object.values(fx || {}).reduce((a, b) => a + (typeof b === "number" ? b : 0), 0);
  const L = sum(c.left_effects), R = sum(c.right_effects);
  const tone = (L >= 0 && R >= 0) ? "good" : (L <= 0 && R <= 0) ? "bad" : "mixed";
  const tot = {};
  [c.left_effects, c.right_effects].forEach(fx => Object.entries(fx || {}).forEach(([k, v]) => { if (typeof v === "number") tot[k] = (tot[k] || 0) + Math.abs(v); }));
  const top = Object.entries(tot).sort((a, b) => b[1] - a[1])[0];
  const names = { saray: ["Saray'ı", "Palace"], "yeniçeri": ["Ordu'yu", "Army"], ulema: ["Ulema'yı", "Clergy"], hazine: ["Hazine'yi", "Treasury"] };
  return {
    who: (en && c.character_name_en) ? c.character_name_en : c.character_name,
    knot: !!c.knot_of,
    stat: top ? names[top[0]][en ? 1 : 0] : null,
    tone,
    toneText: en ? { good: "It looks favourable.", bad: "It looks dangerous.", mixed: "The outcome will depend on your choice." }[tone]
                 : { good: "Hayırlı görünüyor.", bad: "Tehlikeli görünüyor.", mixed: "Sonucu vereceğiniz karara bağlı." }[tone],
  };
}
const KATIB_COST = 3; // E-C (10 Ekim 2026): Kâtibin Notu / Müneccimbaşı 1 → 2 akçe; reklam aynen
function showKatibNotu(sc, opts) {
  opts = opts || {};
  if (document.getElementById("katib-overlay")) return;
  if (!scheduledCards.includes(sc)) return;
  const en = window.LANG === 'en';
  const esc = (t) => String(t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const overlay = document.createElement("div");
  overlay.id = "katib-overlay";
  const close = () => { overlay.classList.remove("visible"); setTimeout(() => overlay.remove(), 220); };
  const render = () => {
    const n = Math.max(0, sc.afterCardsPlayed - cardsPlayed);
    const when = en ? `in ${n} ${n === 1 ? "card" : "cards"}` : `${n} kart sonra`;
    let body;
    if (sc.revealed) {
      const a = _katibAnalysis(sc) || {};
      const src = sc.src ? `<div class="kn-src">“${esc(en ? sc.src.en : sc.src.tr)}”</div>` : "";
      body = `<div class="kn-paper">
          ${src}
          <div class="kn-line">${en ? "Its result arrives" : "Sonucu"} <b>${when}</b>${en ? "" : " gelecek"}${a.who ? (en ? `, brought by the <b>${esc(a.who)}</b>.` : `; <b>${esc(a.who)}</b> getirecek.`) : "."}</div>
          ${a.stat ? `<div class="kn-line">${en ? "It will weigh most on the" : "En çok"} <b>${esc(a.stat)}</b>${en ? "." : " etkileyecek."}</div>` : ""}
          <div class="kn-tone ${a.tone || ""}">${esc(a.toneText || "")}</div>
        </div>`;
    } else {
      const bal = getAkceBalance();
      const lead = opts.astrologer
        ? (en ? `The stars show the echo of one of your decisions ${when}. The astrologer can read which one.` : `Yıldızlar bir kararınızın yankısını ${when} gösteriyor. Müneccimbaşı hangisi olduğunu okuyabilir.`)
        : (en ? `The echo of one of your decisions arrives ${when}. The scribe knows which one.` : `Bir kararınızın yankısı ${when} gelecek. Kâtip hangisi olduğunu biliyor.`);
      const free = _nisan("pargali") && _endState && !_endState.katibFree;
      body = `<div class="kn-lead">${lead}</div>
        ${free ? `<button class="kn-free">${en ? "Letter Seal · free" : "Mektup Mührü · bedava"}</button>` : ""}
        <div class="kn-btns">
          <button class="kn-ad">${en ? "Watch Ad" : "Reklam İzle"}</button>
          <button class="kn-akce">${bal >= KATIB_COST ? `${KATIB_COST} ${en ? "Akce" : "Akçe"}` : (en ? "Get Akce" : "Akçe Al")} <span class="kn-bal">(${bal})</span></button>
        </div>
        <div class="kn-msg"></div>`;
    }
    const title = opts.astrologer ? (en ? "THE CHIEF ASTROLOGER" : "MÜNECCİMBAŞI") : (en ? "THE SCRIBE'S NOTE" : "KÂTİBİN NOTU");
    overlay.innerHTML = `<div id="katib-box"><div class="kn-title">${title}</div>${body}<button class="kn-close">${en ? "Close" : "Kapat"}</button></div>`;
    overlay.querySelector(".kn-close").onclick = close;
    if (sc.revealed) return;
    const msg = overlay.querySelector(".kn-msg");
    const lock = (on) => overlay.querySelectorAll(".kn-btns button").forEach(b => b.disabled = on);
    const reveal = () => { if (!scheduledCards.includes(sc)) { close(); return; } sc.revealed = true; if (typeof saveGameState === "function" && !isGameOver) saveGameState(); updateFateBar(); render(); };
    const fb = overlay.querySelector(".kn-free");
    if (fb) fb.onclick = () => { _endState.katibFree = true; reveal(); };
    overlay.querySelector(".kn-ad").onclick = () => {
      lock(true); msg.textContent = "";
      RewardedAds.show(() => { if (document.body.contains(overlay)) reveal(); }, (why) => { lock(false); msg.textContent = _adFailText(why, en); });
    };
    overlay.querySelector(".kn-akce").onclick = () => {
      if (spendAkce(KATIB_COST)) { reveal(); return; }
      close(); redirectToAkcePurchase(() => showKatibNotu(sc, opts));
    };
  };
  render();
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add("visible"));
}

// ── Müneccimbaşı (27 Eylül 2026) ───────────────────────────────────────
// En az 2 sonuç beklerken (henüz okunmamış) gelir ve en yakın olanı okur.
// Oyun başına en çok 2 kez: ilki bedava, ikincisi Kâtibin Notu gibi reklam
// ya da KATIB_COST akçe. Sayaçlar kayıtla birlikte saklanır (muneccimN/At).
const MUNECCIM_MIN_CARDS = 20, MUNECCIM_GAP = 30, MUNECCIM_MAX = 2, MUNECCIM_CHANCE = 0.35;
let _muneccimN = 0, _muneccimAt = -999; // bu oyundaki ziyaret sayısı / son ziyaret kartı
function _muneccimTargets() {
  return scheduledCards.filter(sc => !sc.revealed && sc.src && sc.afterCardsPlayed - cardsPlayed >= 3)
    .sort((a, b) => a.afterCardsPlayed - b.afterCardsPlayed);
}
function _maybeQueueMuneccim() {
  const n = _muneccimN;
  if (n >= MUNECCIM_MAX || cardsPlayed < MUNECCIM_MIN_CARDS) return;
  if (cardsPlayed - _muneccimAt < MUNECCIM_GAP) return;
  if (forcedQueue.length) return;
  if (_muneccimTargets().length < 2) return;
  if (Math.random() >= MUNECCIM_CHANCE) return;
  const card = allCards.find(x => x.id === (n === 0 ? "muneccim_fal_1" : "muneccim_fal_2"));
  if (!card) return;
  _muneccimN = n + 1;
  _muneccimAt = cardsPlayed;
  forcedQueue.push(card);
}
function _muneccimRead(cardId, dir) {
  if (dir !== "right") return;
  const sc = _muneccimTargets()[0] || scheduledCards.find(x => !x.revealed && x.afterCardsPlayed > cardsPlayed);
  if (!sc) return;
  if (cardId === "muneccim_fal_1") { sc.revealed = true; updateFateBar(); } // ilki bedava
  setTimeout(() => { if (!isGameOver && !isPaywalled && scheduledCards.includes(sc)) showKatibNotu(sc, { astrologer: true }); }, 450);
}

function showFateTooltip(chip) {
  const existing = document.getElementById('fate-tooltip');
  if (existing) { existing.remove(); return; }
  const tip = document.createElement('div');
  tip.id = 'fate-tooltip';
  tip.textContent = chip.getAttribute('data-tooltip');
  chip.appendChild(tip);
  setTimeout(() => tip.remove(), 2500);
}

// ── Deck ──────────────────────────────────────────────────────────
function getEventCards() {
  return allCards.filter(c => c.is_event);
}

// Hangi yoldan gelirse gelsin (zorunlu kuyruk, arc, dönem, havuz) dağıtılan kartın anı yakın tekrar için kaydedilir
function getNextCard() {
  const c = _getNextCardInner();
  if (c && c.id) _cardLastAt[c.id] = cardsPlayed;
  return c;
}
function _getNextCardInner() {
  checkScheduledCards();
  _ysReleaseDeferred();
  if (forcedQueue.length) return forcedQueue.shift();

  // Arc kontrolü
  for (const [arcId, idx] of Object.entries(activeArcs)) {
    const arcCards = ARCS[arcId];
    if (arcCards && idx < arcCards.length) {
      const cardId = arcCards[idx];
      activeArcs[arcId]++;
      const arcCard = allCards.find(c => c.id === cardId);
      if (arcCard) return arcCard;
    } else {
      delete activeArcs[arcId];
    }
  }

  const eraCard = _eraPick();
  if (eraCard) return eraCard;
  let eligible = getEligible();
  if (!eligible.length) { playCounts = {}; eligible = getEligible(); }
  if (!eligible.length) return null;
  const notRecent = eligible.filter(c => _cardLastAt[c.id] === undefined || cardsPlayed - _cardLastAt[c.id] >= CARD_RECENT_GAP);
  if (notRecent.length >= 8) eligible = notRecent;
  return weightedPick(eligible);
}

// ── Birleşik Sonuç (Düğüm) ────────────────────────────────────────
// İki gecikmeli sonuç birbirine KNOT_WINDOW kart kadar yakın zamana denk
// gelirse, ayrı ayrı gelmek yerine onları birlikte anlatan tek bir kart gelir.
// Hangi çiftlerin birleşeceği veriden okunur: cards.json'da "knot_of": [A, B]
// alanı olan kart, A ve B sonuçlarının birleşik hâlidir.
const KNOT_WINDOW = 8;
// Tematik çekim: bir sonuç beklerken, onunla birleşebilecek diğer sonucun
// KAYNAK kartı destede bu kat daha olası çekilir (ör. Ceneviz borcu alındıysa
// bankacının borç teklifi yakında gelir). Simülasyon (26 Eylül 2026, gerçek
// kart ağırlıklarıyla): çekim olmadan birleşme oyunların ~%4'ünde görülüyordu;
// pencere 8 + 25x ile 5 yıllık oyunda ort. ~1,2 birleşme, oyunların ~%71'i.
const KNOT_PULL_BOOST = 25;

// sonuç kartı id → onu doğurabilen kaynak kart id'leri (bir kez hesaplanır)
let _consequenceSources = null;
function _getConsequenceSources() {
  if (_consequenceSources && _consequenceSources._n === allCards.length) return _consequenceSources;
  const m = { _n: allCards.length };
  const add = (cid, sid) => { (m[cid] = m[cid] || []).includes(sid) || m[cid].push(sid); };
  allCards.forEach(c => ["left", "right"].forEach(side => { const t = c["triggers_on_" + side]; if (t) add(t, c.id); }));
  CHAIN_RULES.forEach(r => allCards.forEach(c => {
    if ([...(c.left_flags_set || []), ...(c.right_flags_set || [])].includes(r.flag)) add(r.cardId, c.id);
  }));
  return (_consequenceSources = m);
}

// Şu an destede güçlendirilecek kaynak kartlar
function _knotPullSources() {
  const out = new Set();
  if (!scheduledCards.length) return out;
  const pending = new Set(scheduledCards.map(sc => sc.cardId));
  const srcMap = _getConsequenceSources();
  allCards.forEach(k => {
    if (!Array.isArray(k.knot_of) || k.knot_of.length !== 2) return;
    if ((k.excluded_flags || []).some(f => activeFlags[f])) return;
    const [a, b] = k.knot_of;
    if (pending.has(a) && !pending.has(b)) (srcMap[b] || []).forEach(id => out.add(id));
    if (pending.has(b) && !pending.has(a)) (srcMap[a] || []).forEach(id => out.add(id));
  });
  return out;
}

function _findKnotCard(idA, idB) {
  return allCards.find(k => Array.isArray(k.knot_of) && k.knot_of.length === 2 &&
    k.knot_of.includes(idA) && k.knot_of.includes(idB) && idA !== idB);
}

// Birleşen sonuçlar bir daha ayrıca (zamanlı ya da rastgele) gelmesin:
// kartın kendi "çözüldü" bayraklarını (hem set ettiği hem excluded olan) aç.
function _consumeConsequence(c) {
  const sets = new Set([...(c.left_flags_set || []), ...(c.right_flags_set || [])]);
  (c.excluded_flags || []).forEach(f => { if (sets.has(f)) activeFlags[f] = true; });
}

// ── Sonuç kartında mühür damgası (28 Eylül 2026) ─────────────────────
// Gecikmeli bir sonuç kartı gelince kart her zamanki gibi gelir; ~0,5 sn
// sonra portrenin köşesine balmumu mühür vurulur (halka + titreşim) ve
// portrenin altındaki kırmızı şeritte hangi karardan, ne kadar önce geldiği
// yazar. Birleşik kartta yok (kendi görünümü var). Oyuncu hiçbir şey yapmaz,
// kart hemen kaydırılabilir.
let _stampMeta = new Map(); // sonuç kartı nesnesi → { src, at }
function _hideConsequenceStamp() {
  ["card-stamp", "card-stamp-ring", "card-stamp-band"].forEach(id => document.getElementById(id)?.classList.remove("go", "land"));
  clearTimeout(card._stampT); clearTimeout(card._stampLandT);
  document.getElementById("card-stamp-chip")?.remove();
}
// M-C (10 Ekim 2026): mühür basıldıktan ~0,6 sn sonra küçülüp karakter adının yanına rozet olarak iner
// (köşedeki Tahkik düğmesi/penceresi mührü örtmesin). Rozet dealNext'te temizlenir.
function _landConsequenceStamp(c, ot) {
  if (currentCard !== c) return;
  const seal = document.getElementById("card-stamp"), ring = document.getElementById("card-stamp-ring");
  if (seal) seal.classList.add("land");
  if (ring) ring.classList.add("land");
  const nm = document.getElementById("card-char-name");
  if (!nm || document.getElementById("card-stamp-chip")) return;
  const en = window.LANG === 'en';
  const chip = document.createElement("span");
  chip.id = "card-stamp-chip"; chip.className = ot ? "oteki" : ""; chip.setAttribute("aria-hidden", "true");
  chip.innerHTML = `<b>☾</b>${ot ? (en ? "TRAP" : "TUZAK") : (en ? "RESULT" : "SONUÇ")}`;
  nm.appendChild(chip);
}
function _stampAgoText(n, en) {
  if (n >= CARDS_PER_YEAR) { const y = Math.floor(n / CARDS_PER_YEAR); return en ? `${y} ${y === 1 ? "year" : "years"} ago` : `${y} yıl önce`; }
  return en ? `${n} ${n === 1 ? "card" : "cards"} ago` : `${n} kart önce`;
}
function _playConsequenceStamp(c, meta) {
  const seal = document.getElementById("card-stamp"), ring = document.getElementById("card-stamp-ring"), band = document.getElementById("card-stamp-band");
  if (!seal || !ring || !band) return;
  const en = window.LANG === 'en';
  const src = meta && meta.src ? (en ? meta.src.en : meta.src.tr) : "";
  const ago = (meta && typeof meta.at === "number") ? _stampAgoText(Math.max(1, cardsPlayed - meta.at), en) : "";
  const ot = !!(meta && meta.oteki); // Öteki Oda tuzağı: gece damgası
  seal.querySelector("i").textContent = ot ? (en ? "TRAP" : "TUZAK") : (en ? "RESULT" : "SONUÇ");
  seal.classList.toggle("oteki", ot); ring.classList.toggle("oteki", ot); band.classList.toggle("oteki", ot);
  const esc = (t) => String(t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const agoHTML = ago ? ` <span class="csb-ago">· ${esc(ago)}</span>` : "";
  band.innerHTML = ot
    ? `${esc(en ? "The Rival Vizier's trap, set at night" : "Rakip Vezir'in gece kurduğu tuzak")}${agoHTML}`
    : src
    ? (en ? `Your decision “${esc(src)}”${agoHTML}` : `“${esc(src)}” kararınız${agoHTML}`)
    : esc(en ? "The result of a past decision" : "Geçmiş bir kararınızın sonucu");
  card._stampT = setTimeout(() => {
    if (currentCard !== c) return;
    // Kısa portrede (küçük ekran) küçük mühür + sıkı şerit, üst üste binmesin
    card.classList.toggle("stamp-compact", cardImage.offsetHeight < 190);
    // Şerit portrenin alt kenarına oturur (portre yüksekliği ekrana göre değişir)
    band.style.top = Math.max(0, cardImage.offsetTop + cardImage.offsetHeight - band.offsetHeight - 6) + "px";
    seal.classList.add("go"); ring.classList.add("go"); band.classList.add("go");
    setTimeout(() => { if (currentCard === c && typeof Haptics !== "undefined" && Haptics.tap) Haptics.tap(); }, 380);
    card._stampLandT = setTimeout(() => _landConsequenceStamp(c, ot), 1100); // basış .5 sn + ~0,6 sn
  }, 500);
}

function checkScheduledCards() {
  const due = scheduledCards.filter(sc => cardsPlayed >= sc.afterCardsPlayed);
  scheduledCards = scheduledCards.filter(sc => cardsPlayed < sc.afterCardsPlayed);
  const consumed = new Set();
  due.forEach(sc => {
    if (consumed.has(sc)) return;
    const c = _resolveDueConsequence(sc);
    if (!c) return;
    // Birleşme adayı: vadesi gelmiş ya da KNOT_WINDOW içinde gelecek başka bir sonuç
    const candidates = due.concat(scheduledCards).filter(o =>
      o !== sc && !consumed.has(o) && o.afterCardsPlayed <= cardsPlayed + KNOT_WINDOW);
    for (const other of candidates) {
      const knot = _findKnotCard(sc.cardId, other.cardId);
      if (!knot) continue;
      if ((knot.excluded_flags || []).some(f => activeFlags[f])) continue;
      const oc = _resolveDueConsequence(other);
      if (!oc) continue;
      consumed.add(sc); consumed.add(other);
      scheduledCards = scheduledCards.filter(x => x !== other);
      _consumeConsequence(c); _consumeConsequence(oc);
      forcedQueue.unshift(knot);
      return;
    }
    _stampMeta.set(c, { src: sc.src, at: sc.at }); // gelince mühür damgası vurulsun
    forcedQueue.unshift(c);
  });
  updateFateBar();
}

function getEligible() {
  const knotPull = _knotPullSources();
  return allCards.filter(c => {
    if (c.is_pasa_terfi && (!isPasaMode || pasaPromoted)) return false;
    if (c.oteki) return false; // Öteki Oda tuzakları yalnız gece kurulunca gelir
    if (c.character === "8-rakip-vezir" && _nisan("rakip") === 1) return false; // Boş Koltuk
    if (c.is_event) return false;
    if (c.id === "ramazan_ayi_1") return false; // yalnız Ramazan ayında, zorunlu kart olarak (advanceHicriMonth)
    if (c.era) return false; // dönem kartları _eraPick ile gelir
    if (c.arc_id) return false;
    if (c.is_traitor_reveal) return false;
    if (c.type === "letter") return false;
    // Zamanı gelince zaten gelecek bir sonuç, beklerken rastgele çekilmesin
    // (yoksa erken gelip hem zamanlamayı hem birleşik sonucu bozuyordu)
    if (scheduledCards.some(sc => sc.cardId === c.id)) return false;
    // Hain ipucu sadece hain henüz açıklanmadıysa (60. kartta açıklanır)
    if (c.id === "genc_hain_ipucu" && (!hiddenTraitor || traitorRevealed || cardsPlayed >= 55)) return false;
    // Faction baskı kartları sadece tetiklenince
    if (c.required_faction_pressure && !activeFlags["faction_pressure_" + c.required_faction_pressure]) return false;
    // weight:1 özel kartlar arc dışında çıkmasın
    if (c.weight === 1 && !c.arc_id) return false;
    // Sultan kartları: ilk 3 yıl çıkmasın, kriz/rahat anda gelsin, ve bir öncekinden
    // en az 20 kart sonra gelsin (yoksa denge uzun süre bozuk kalınca art arda gelebiliyordu)
    if (c.character === "1-sultan") {
      if (year < 3) return false;
      if (cardsPlayed - _lastSultanCardAt < 20) return false;
      const avg = Object.values(stats).reduce((a,b)=>a+b,0)/4;
      if (avg > 38 && avg < 62) return false; // Dengeli — sultan rahatsız etmez
    }
    // Gece kartları gece önceliği (ama hepsi karışabilir)
    if (c.time === "night" && !isNight) return false;
    return passesFilters(c);
  }).map(c => {
    const times = playCounts[c.id] || 0;
    let w = c.weight || 10;
    if (times > 0) w = Math.max(1, Math.floor(w / (times * 2)));
    // Çekim sadece bu oyunda henüz hiç çıkmamış kaynak karta: oyuncu kartı
    // görüp diğer seçeneği seçtiyse aynı kart arka arkaya geri gelmesin
    if (times === 0 && knotPull.has(c.id)) w = w * KNOT_PULL_BOOST;
    if (c.character === "8-rakip-vezir" && _nisan("rakip") === 0.5) w = Math.max(1, Math.round(w / 2)); // Boş Koltuk (Miras)
    if (w !== (c.weight || 10)) return { ...c, weight: w };
    return c;
  });
}

function passesFilters(c) {
  if ((c.min_year || 1) > year) return false;
  if ((c.max_year || 9999) < year) return false;
  for (const f of (c.required_flags || [])) if (!activeFlags[f]) return false;
  for (const f of (c.excluded_flags || [])) if (activeFlags[f]) return false;
  for (const [stat, cond] of Object.entries(c.stat_conditions || {})) {
    const val = stats[stat] ?? 50;
    if (cond.min !== undefined && val < cond.min) return false;
    if (cond.max !== undefined && val > cond.max) return false;
  }
  if (c.requires_memory) {
    const mem = characterMemory[c.requires_memory.character];
    if (!mem) return false;
    if (mem.last !== c.requires_memory.decision) return false;
  }
  return true;
}

function weightedPick(cards) {
  const seasonFx = SEASON_EFFECTS[getCurrentSeason()] || {};
  const getW = (c) => {
    const base = c.weight || 10;
    const cat  = c.category || '';
    const fx   = seasonFx[cat] || 1.0;
    return Math.max(1, Math.round(base * fx));
  };
  const total = cards.reduce((s, c) => s + getW(c), 0);
  let roll = Math.random() * total;
  for (const c of cards) {
    roll -= getW(c);
    if (roll <= 0) { playCounts[c.id] = (playCounts[c.id] || 0) + 1; return c; }
  }
  const last = cards[cards.length - 1];
  playCounts[last.id] = (playCounts[last.id] || 0) + 1;
  return last;
}

// ── Deneyimli Mod: kart üstünde etki yönü önizlemesi ──────────────
const PREVIEW_STAT_ICON = {
  saray: 'assets/icons/icon-saray.png',
  "yeniçeri": 'assets/icons/icon-ordu.png',
  ulema: 'assets/icons/icon-ulema.png',
  hazine: 'assets/icons/icon-hazine.png',
};
function getEffectPreviewHTML(effects) {
  const parts = [];
  for (const [k, v] of Object.entries(effects || {})) {
    if (k === 'sultanSabir' || !v) continue;
    const icon = PREVIEW_STAT_ICON[k] || '';
    const cls = v > 0 ? 'fx-up' : 'fx-down';
    const arrow = v > 0 ? '▲' : '▼';
    parts.push(`<span class="fx-chip ${cls}">${icon ? `<img src="${icon}" alt="">` : ''}${arrow}</span>`);
  }
  return parts.length ? `<span class="fx-preview">${parts.join('')}</span>` : '';
}

// ── Card Display ──────────────────────────────────────────────────
let currentCard = null;

// Karakter görsel versiyonu sistemi
// MADDE 7: Belli karakterler yıllar içinde görsel değiştiriyor (v2 dosyası gerekir)
// MADDE 8: Vatandaş (halk_temsilcisi) için farklı görseller rastgele seçilir
// ── Yaşlanan portreler (27 Eylül 2026) ─────────────────────────────────
// Listedeki karakterlerin portresi yıllar geçtikçe hafifçe solar/sepyaya
// döner (1 → AGING_TINT_MAX_YEAR. yıl, CSS değişkeni --age-f, tehlike/bolluk
// filtreleriyle birlikte çalışır); AGING_V2_YEAR. yıldan sonra ikinci
// (yaşlı) portreye geçer. O oyunda yaşlı hâliyle ilk gelişinde genç portre
// yaşlıya yumuşakça dönüşür (#card-image-age). Yeni karakter eklemek için
// assets/characters/<anahtar>_v2.jpg dosyasını koyup buraya satır ekle —
// dosyası olmayan satır EKLEME (portre boş kalır).
const AGING_V2_YEAR = 10;
const AGING_TINT_MAX_YEAR = 20;
const CHARACTER_EVOLUTIONS = {
  "9-cellat":         { version: "9-cellat_v2" },
  "2-yeniceri":       { version: "2-yeniceri_v2" },
  // 28 Eylül 2026: kullanıcının ürettiği yaşlı portreler
  "14-casuslar_basi": { version: "14-casuslar_basi_v2" },
  "3-seyhulislam":    { version: "3-seyhulislam_v2" },
  "4-defterdar":      { version: "4-defterdar_v2" },
  "5-valide-sultan":  { version: "5-valide-sultan_v2" },
  "6-kaptan-i-derya": { version: "6-kaptan-i-derya_v2" },
  "8-rakip-vezir":    { version: "8-rakip-vezir_v2" },
};
let _agedSeenThisGame = new Set();
function _agingTint(key) {
  if (!CHARACTER_EVOLUTIONS[key]) return "";
  const t = Math.min(1, Math.max(0, (year - 1) / (AGING_TINT_MAX_YEAR - 1)));
  return t > 0 ? `saturate(${(1 - t * .25).toFixed(3)}) sepia(${(t * .18).toFixed(3)})` : "";
}
function _hideAgeOverlay() {
  const o = document.getElementById("card-image-age");
  if (o) { o.classList.remove("visible", "fade"); o.removeAttribute("src"); }
}
// Yaşlı portre ilk kez gösterilirken: genç portre üstte başlar, yavaşça söner
function _playAgingReveal(key, c) {
  const o = document.getElementById("card-image-age");
  if (!o || _agedSeenThisGame.has(key)) return;
  _agedSeenThisGame.add(key);
  const pre = new Image();
  pre.onload = () => {
    if (currentCard !== c) return;
    o.src = pre.src; o.classList.remove("fade"); o.classList.add("visible");
    requestAnimationFrame(() => setTimeout(() => { if (currentCard === c) o.classList.add("fade"); }, 700));
  };
  pre.src = "assets/characters/" + encodeURIComponent(key + ".jpg");
}

// Yeni karakterlerin portresi henüz eklenmediyse (dosya yoksa) benzer bir
// portre gösterilir — görsel gelince kod değişmeden kendi portresi çıkar.
const CHARACTER_IMAGE_FALLBACK = {
  "muneccimbasi":      "31-dogu-alim",
  "celali-reisi":      "18-yeniceri_isyancisi",
  "surgun-genc":       "29-ajan",
  "ceneviz-podestasi": "7-yabanci-elci",
  "hint-tabibi":       "10-hekimbasi",
};
// <img> için: asıl dosya yüklenemezse bir kez yedeğe geçer, o da yoksa gizler
function _setPortraitWithFallback(img, key, onFail) {
  const fb = CHARACTER_IMAGE_FALLBACK[key];
  img.onerror = () => {
    if (fb && !img.dataset.fbTried) { img.dataset.fbTried = "1"; img.src = "assets/characters/" + encodeURIComponent(fb + ".jpg"); return; }
    img.onerror = null; if (onFail) onFail();
  };
  delete img.dataset.fbTried;
  img.src = "assets/characters/" + encodeURIComponent(key + ".jpg");
}

// Vatandaş için birden fazla görsel (2-3-4 eklenebilir)
const HALK_TEMSILCISI_VARIANTS = [
  "15-halk_temsilcisi",
  "15-halk_temsilcisi_2",
  "15-halk_temsilcisi_3",
  "15-halk_temsilcisi_4",
];
// Oyun boyunca her vatandaş kartında rastgele bir görsel seç
let _halkTemsilcisiCurrent = 0;

// Birleşik sonuç kartı: iki karakterin portresi çapraz bölünmüş gösterilir,
// kartın üstünde "iki kararınız aynı gün geri döndü" satırı çıkar.
// Asıl görsel (#card-image) knot_characters[0] ile normal yoldan yüklenir;
// ikinci portre üstüne, sağ-çapraz yarıya kırpılarak bindirilir.
function renderKnotVisual(c) {
  const knotImg = document.getElementById("card-image-knot");
  const seam    = document.getElementById("card-knot-seam");
  const kicker  = document.getElementById("card-knot-kicker");
  const isKnot  = !!(c && Array.isArray(c.knot_characters) && c.knot_characters.length === 2);
  card.classList.toggle("knot-card", isKnot);
  if (!knotImg || !seam || !kicker) return;
  if (!isKnot) {
    knotImg.classList.remove("visible"); knotImg.removeAttribute("src");
    seam.classList.remove("visible");
    kicker.classList.remove("visible"); kicker.textContent = "";
    return;
  }
  kicker.textContent = window.LANG === 'en'
    ? "Two of your decisions returned on the same day."
    : "İki kararınız aynı gün geri döndü.";
  kicker.classList.add("visible");
  _knotIdsSeenThisGame.add(c.id);
  knotImg.classList.remove("visible");
  seam.classList.remove("visible");
  const src = "assets/characters/" + encodeURIComponent(c.knot_characters[1] + ".jpg");
  const pre = new Image();
  pre.onload = () => {
    if (currentCard !== c) return; // bu arada başka kart geldiyse uygulama
    knotImg.src = src; knotImg.classList.add("visible"); seam.classList.add("visible");
  };
  pre.src = src;
}

function getCharacterImageName(key) {
  // Vatandaş: görseller arasında döner
  if (key === "15-halk_temsilcisi") {
    const idx = Math.floor(Math.random() * HALK_TEMSILCISI_VARIANTS.length);
    return HALK_TEMSILCISI_VARIANTS[idx];
  }

  // Yaşlanan portre: AGING_V2_YEAR. yıldan sonra ikinci portre
  const evo = CHARACTER_EVOLUTIONS[key];
  if (evo && year >= AGING_V2_YEAR) return evo.version;

  return key;
}

function dealNext() {
  try { _fitYearLabel(); } catch (e) {}
  if (isGameOver) return;
  // Değişmez kural: Tam Sürüm yoksa 3. yıl ASLA oynanmaz. advanceYear zaten
  // 2. yıl sonunda durduruyor; bu ikinci kilit eski kayıtları (1.5.0'da sınır 3
  // yıldı, 3. yılda kaydedilmiş oyun) ve gözden kaçan her yolu yakalar.
  if (_freeYearLimitReached()) { _enforceFreeYearLimit(); return; }
  // 8 Aralık 2026: 2. yıl sınırında ödeme ekranı / Hüküm Fermanı özeti açıkken (isPaywalled) arkada kart dağıtılmaz.
  // Eskiden sıradaki kart dağıtılıyordu; kendi penceresi olan olay kartları (ör. Şehzade Meydanı) özetin ÜSTÜNE
  // çıkıp düğmeleri örtüyordu (t_sa'da yakalandı). Sınırdan çıkan her yol (satın alma, ret, mühür, yükleme)
  // isPaywalled'ı kapatıp dealNext'i kendisi çağırıyor.
  if (isPaywalled) return;
  try { _fitCard(true); _fitCardSoon(); } catch (e) {} // kart ekrana sığsın (önceki kartın kısaltması kalkar, yenisi ölçülür)
  _effectShimmer(null);
  _stopFuse();
  if (!_ferman && !isPaywalled && selectedSultan) _fermanNew(true); // yılın fermanı (ilk kart / yeni yıl)
  renderKnotVisual(null); // özel kart tiplerinde birleşik görünüm kalmasın
  _hideAgeOverlay(); card.style.removeProperty("--age-f");
  _hideConsequenceStamp();
  _setSideTabs(null); // özel (butonlu) kartlarda kenar sekmeleri gizli
  card.classList.remove("negot-card"); // S6: müzakere görünümü yalnız o kartta
  _hideInvestigateBtn();   // özel kart tiplerinde önceki kartın soruşturma düğmesi kalmasın
  _hideTahkikBtn(); _hideArzChip();
  _hideEasterChoices();
  try { _seasonTint(); } catch (e) {}
  try { _favPips(); _emanetAnnounce(); } catch (e) {}
  _setCardChips(null);
  document.getElementById("soothe-chip")?.remove(); // A2: yalnız kriz kartında yeniden eklenir
  _collapseCriticalOffer(); // K-A: güç eşiğin üstüne çıktıysa burada kalkar

  // Item expiry: her kart açılışında sayacı azalt
  for (let i = 0; i < 3; i++) {
    if (playerItems[i] !== null && playerItemExpiry[i] !== null) {
      playerItemExpiry[i]--;
      if (playerItemExpiry[i] <= 0) {
        const expiredId = playerItems[i];
        playerItems[i] = null;
        playerItemExpiry[i] = null;
        if (activeItemIndex === i) { activeItemIndex = null; pendingItemEffect = null; card.style.boxShadow = ""; }
        updateItemBar();
        try { showItemExpiredToast(expiredId); } catch (e) { console.warn('expired toast', e); } // görsel uyarı kart akışını asla durdurmasın
      }
    }
  }

  // Her kart geçişinde no-swipe ve artık görünmemesi gereken panelleri temizle
  card.classList.remove("no-swipe", "pargali-ghost");
  if (card._ghostTimer) { clearTimeout(card._ghostTimer); card._ghostTimer = null; }
  if (card._ghostReveal) {
    card.removeEventListener("touchstart", card._ghostReveal);
    card.removeEventListener("mousedown",  card._ghostReveal);
    card._ghostReveal = null;
  }
  const chancePanel = document.getElementById("chance-panel");
  if (chancePanel) chancePanel.classList.add("hidden");
  const devamBtn = document.getElementById("letter-devam-btn");
  if (devamBtn) devamBtn.classList.add("hidden");
  if (cardChoices) cardChoices.style.display = "";

  // Gece modu toggle (her 3 kartta)
  nightCardCount++;
  if (nightCardCount % 3 === 0) {
    isNight = !isNight;
    if (isNight) {
      gameScreen.classList.add("night-mode");
    } else {
      gameScreen.classList.remove("night-mode");
    }
  }

  const c = (() => { let x = _applyTextVariant(getNextCard()); try { if (window.OtekiOda) x = OtekiOda.prepare(x) || x; } catch (e) {} return x; })(); // Öteki Oda: tuzak kartı kademesine göre
  if (!c) return;
  currentCard = c;
  isInvestigating = false;
  try { if (window.Donem) Donem.decorate(c); } catch (e) {} // DP-F: dönem kartında çerçeve + sekme (değilse temizler)
  if (c.character === "1-sultan") _lastSultanCardAt = cardsPlayed;
  try { _nuxOnDeal(); } catch (e) {} // Y2-A/Y5-A

  _renderCardRel(null);
  // Divan Oturumu (3 Ekim 2026)
  if (c.type === "divan") {
    showDivanOturumu(c);
    return;
  }

  // Easter egg kartı
  if (c.type === "easter") {
    showEasterCard(c);
    return;
  }

  // Müzakere kartı
  if (c.type === "negotiation") {
    showNegotiationCard(c);
    return;
  }

  // Mektup kartı (sultan mektupları dahil — kendi tipine göre önce bu yakalar)
  if (c.type === "letter") {
    showLetterCard(c);
    return;
  }

  // Şans kartı
  if (c.type === "chance") {
    hideNegotiationPanel();
    const key = c.character || "";
    cardImage.style.visibility = "hidden";
    const _cpLoad = new Image();
    _cpLoad.onload  = () => { cardImage.src = _cpLoad.src; cardImage.style.visibility = ""; };
    _cpLoad.onerror = () => { cardImage.style.visibility = "hidden"; };
    _cpLoad.src = "assets/characters/" + encodeURIComponent(key + ".jpg");
    const _enCh = window.LANG === 'en'; // şans kartı EN'de de Türkçe yazıyordu (6 Ekim 2026)
    charName.textContent = (_enCh && c.character_name_en) || c.character_name || "";
    cardText.textContent = (_enCh && c.text_en) || c.text || "";
    choiceLeft.style.opacity = "0";
    choiceRight.style.opacity = "0";
    overlayL.style.opacity = "0";
    overlayR.style.opacity = "0";
    card.classList.remove("letter-card", "negot-card");
    card.classList.add("no-swipe");
    const invBtn = document.getElementById("investigate-btn");
    if (invBtn) invBtn.classList.add("hidden");
    animateCardIn();
    showChanceCard(c);
    return;
  }

  // Sultan olay kartı — özel tipi olmayan (letter/chance/negotiation dışındaki)
  // 1-sultan kartları kendi gerçek metni/seçenekleriyle gösterilir
  if (c.character === "1-sultan") {
    showSultanEventCard(c);
    return;
  }

  hideNegotiationPanel();

  const key = c.character || "";
  deathCharacterKey = key;

  const imgName = getCharacterImageName(key) + ".jpg";
  const imgPath = "assets/characters/" + encodeURIComponent(imgName);
  const _tint = _agingTint(key);
  if (_tint) card.style.setProperty("--age-f", _tint);
  const _agedNow = !!CHARACTER_EVOLUTIONS[key] && imgName === CHARACTER_EVOLUTIONS[key].version + ".jpg";

  const _isEN = window.LANG === 'en';

  // Gizli hain hint
  let displayText = (_isEN && c.text_en) ? c.text_en : (c.text || "");
  // Sürgünden Dönen Genç'in istihbaratı: gizli hainin adını verir
  if (displayText.includes("{HAIN}")) displayText = displayText.split("{HAIN}").join(getCharacterDisplayName(hiddenTraitor, _isEN));
  if (key === hiddenTraitor && !traitorRevealed) {
    const mem = characterMemory[key] || {};
    const totalMem = (mem.left || 0) + (mem.right || 0);
    if (totalMem > 0 && totalMem % 7 === 0) {
      displayText += _isEN ? " — his eyes caught on something for a moment." : " — gözleri anlık bir şeye takıldı.";
    }
  }

  // Rakip vezir: stat'a göre davranış ipucu ekle
  if (key === "8-rakip-vezir") {
    displayText += getRakipSuffix();
  }

  // ── Karakter hafızası bazlı dinamik metin ──────────────────────
  if (key && characterMemory[key]) {
    const _mem  = characterMemory[key];
    const _left = _mem.left  || 0;
    const _rgt  = _mem.right || 0;
    const _tot  = _left + _rgt;

    // Yeniçeri Ağası — 3+ ret → daha tehditkar ton
    if (key === '2-yeniceri' && _left >= 3) {
      displayText += _isEN
        ? " — His voice was harder this time."
        : " — Bu kez sesi daha yüksekti.";
    }

    // Yeniçeri İsyancısı — 2+ ret → isyan tırmandı
    if (key === '18-yeniceri_isyancisi' && _left >= 2) {
      displayText += _isEN
        ? " — The unrest in the barracks had grown."
        : " — Kışladaki huzursuzluk büyümüştü.";
    }

    // Rakip Vezir — 4+ ziyaret toplam → gerilim ipucu
    if (key === '8-rakip-vezir' && _tot >= 4) {
      displayText += _isEN
        ? " — His smile had grown more knowing."
        : " — Gülümsemesi artık daha hesaplıydı.";
    }

    // Şeyhülislam — 3+ destek (sağ) → güvenli ton
    if (key === '3-seyhulislam' && _rgt >= 3) {
      displayText += _isEN
        ? " — He spoke with a familiar confidence."
        : " — Tanıdık bir özgüvenle konuştu.";
    }

    // Şehzade güç ipuçları (power 30+, genel atmosfer)
    if (sehzadePower >= 50 && sehzadePower < 70 && Math.random() < 0.25) {
      displayText += _isEN
        ? " — A distant shadow seemed to watch from the corridor."
        : " — Koridorun karanlığından bir gölge izliyor gibiydi.";
    }

    // Valide Sultan — 3+ destek → daha sahiplenici
    if (key === '5-valide-sultan' && _rgt >= 3) {
      displayText += _isEN
        ? " — She had grown more familiar with you."
        : " — Size karşı daha sahiplenici bir tavır aldı.";
    }

    // Halk Temsilcisi — 3+ ret → öfke birikmiş
    if (key === '15-halk_temsilcisi' && _left >= 3) {
      displayText += _isEN
        ? " — There was no patience left in the crowd."
        : " — Kalabalığın sabrı kalmamıştı.";
    }
  }

  charName.textContent = (_isEN && c.character_name_en) ? c.character_name_en : (c.character_name || "");
  _renderCardRel(c);
  cardText.textContent = displayText;
  const _leftTxt  = (_isEN && c.left_text_en)  ? c.left_text_en  : (c.left_text  || (_isEN ? "No"  : "Hayır"));
  const _rightTxt = (_isEN && c.right_text_en) ? c.right_text_en : (c.right_text || (_isEN ? "Yes" : "Evet"));
  _setSideTabs(_leftTxt, _rightTxt);
  if (_usturlapLeft > 0 && !c.type) { _usturlapLeft--; _usturlapCard = c; } else if (_usturlapCard !== c) _usturlapCard = null;
  if ((window.previewMode || _usturlapShownFor(c)) && c.left_effects && c.right_effects) {
    choiceLeft.innerHTML  = _leftTxt  + getEffectPreviewHTML(c.left_effects);
    choiceRight.innerHTML = _rightTxt + getEffectPreviewHTML(c.right_effects);
  } else {
    choiceLeft.textContent  = _leftTxt;
    choiceRight.textContent = _rightTxt;
  }

  choiceLeft.style.opacity  = "0";
  choiceRight.style.opacity = "0";
  overlayL.style.opacity = "0";
  overlayR.style.opacity = "0";

  // Mektup stili kaldır
  card.classList.remove("letter-card", "negot-card");

  // Soruşturma düğmesi (gizli hain adaylarının kartlarında + investigate_text olan kartlarda)
  setupInvestigateBtn(c, displayText);
  setupTahkikBtn(c, _leftTxt, _rightTxt);
  try { _applyView(); } catch (e) {} // SD-D: Sade/Ayrıntılı (Tahkik+büyüteç birleşimi, yankı rozeti, bar sayıları)
  setupSootheChip(c); // A2
  _coachCheckCard(c); // Y1
  setupArzChip(c);
  _cardShownAt = Date.now();
  setTimeout(maybeShowCriticalOffer, 650); // kart yerine oturduktan sonra

  renderKnotVisual(c);
  const _stamp = _stampMeta.get(c);
  if (_stamp) { _stampMeta.delete(c); if (!c.knot_of) _playConsequenceStamp(c, _stamp); }

  // Görseli yükle — hazır olunca göster, yoksa gizle (spinner çıkmasın)
  cardImage.removeAttribute("src");
  cardImage.style.visibility = "hidden";
  const preload = new Image();
  preload.onload = () => {
    cardImage.src = imgPath;
    cardImage.style.visibility = "";
    if (_agedNow && currentCard === c && !c.knot_of) _playAgingReveal(key, c); // birleşik kartta iki portre zaten bölünmüş
  };
  preload.onerror = () => {
    // Portresi henüz eklenmemiş yeni karakter → benzer bir portre
    const fb = CHARACTER_IMAGE_FALLBACK[key];
    if (fb && !preload.dataset.fbTried) {
      preload.dataset.fbTried = "1";
      const fbPath = "assets/characters/" + encodeURIComponent(fb + ".jpg");
      preload.onload = () => { if (currentCard === c) { cardImage.src = fbPath; cardImage.style.visibility = ""; } };
      preload.src = fbPath;
      return;
    }
    cardImage.style.visibility = "hidden";
  };
  preload.src = imgPath;

  // Ses
  if (isNight || c.time === "night") {
    if (window.playNightCard) playNightCard();
  } else {
    if (window.playCardDraw) playCardDraw();
  }
  if (c.sound === "veba" && window.playEvent_veba) playEvent_veba();
  if (c.sound === "savas" && window.playEvent_savas) playEvent_savas();
  if (c.sound === "hasat" && window.playEvent_hasat) playEvent_hasat();
  if (c.character === "14-casuslar_basi" && c.text && c.text.includes("mektup") && window.playLetterArrival) playLetterArrival();

  // Kriz kartı haptiği
  if (c.is_crisis) Haptics.crisisCard();

  animateCardIn();
  setTimeout(() => { if (currentCard === c) _maybeStartFuse(c); }, 450); // kart yerine oturduktan sonra
  if (c._sefer) _showSeferMap(c._sefer);
  updateDynamicSubtitle();
}

// ── Gizli Hain: soruşturma ─────────────────────────────────────────
// Oyun başında bu karakterlerden biri gizlice hain seçilir. Bu karakterlerin
// HER kartında soruşturma (büyüteç) açılabilir: hain soruşturulursa şüpheli,
// masum biri soruşturulursa masum bir ipucu çıkar — düğmenin varlığı haini
// ele vermez, oyuncu metne bakıp karar verir. 60. kartta hain açıklanır;
// hainin kartları en az 2 kez soruşturulduysa oyuncu onu fark etmiş sayılır.
// (Düğme v1.1'de kaldırılmıştı, mekanik fiilen hep kötü bitiyordu — 27 Eylül 2026)
const TRAITOR_CANDIDATES = ["2-yeniceri", "3-seyhulislam", "4-defterdar",
  "5-valide-sultan", "6-kaptan-i-derya", "7-yabanci-elci",
  "8-rakip-vezir", "10-hekimbasi", "11-sipahi_agasi",
  "12-saray_sairi", "13-buyuk_tuccar", "14-casuslar_basi",
  "15-halk_temsilcisi", "16-saray_agasi", "22-yahudi_bankaci",
  "24-korsanbasi", "25-deli_dervis", "26-genc_pasa"];

const TRAITOR_CLUES_SUSPICIOUS = [
  { tr: "Sözlerinin arasında bir duraksama var; konuşurken gözü sürekli kapıda.", en: "There is a hesitation in their words; their eyes keep drifting to the door." },
  { tr: "Kâtip, bu kişinin son aylarda Galata'da yabancılarla görüldüğünü not etmiş.", en: "The scribe notes that this person was seen with foreigners in Galata in recent months." },
  { tr: "Mühürlü mektuplarının bir kısmı Divan defterine hiç kaydedilmemiş.", en: "Some of their sealed letters were never entered in the Divan register." },
  { tr: "Hizmetkârı, geceleri saraydan gizli bir ulak çıktığını fısıldadı.", en: "A servant whispers that a secret courier leaves the palace at night." },
  { tr: "Anlattıkları geçen haftaki sözleriyle çelişiyor. Bir şey saklıyor.", en: "What they say contradicts last week's words. They are hiding something." },
];
const TRAITOR_CLUES_INNOCENT = [
  { tr: "Kayıtlar temiz. Sözleri önceki raporlarıyla tutarlı.", en: "The records are clean. Their words match earlier reports." },
  { tr: "Hizmetkârları onun hakkında kötü bir şey söylemiyor; bildiği işi yapıyor.", en: "Their servants say nothing ill of them; they simply do their work." },
  { tr: "Mektuplarının hepsi Divan defterine kayıtlı. Şüpheli bir iz yok.", en: "All their letters are in the Divan register. No suspicious trace." },
  { tr: "Tedirgin görünüyor ama sebebi belli: istediği şey gerçekten acil.", en: "They seem uneasy, but the reason is plain: their request truly is urgent." },
  { tr: "Casuslar Başı'nın notu kısa: 'Bu konuda endişe edecek bir şey yok.'", en: "The Spymaster's note is short: 'Nothing to worry about here.'" },
];
const ICON_INVESTIGATE = _gi('<circle cx="10.5" cy="10.5" r="6" stroke="currentColor" stroke-width="1.9"/><path d="M15 15L20 20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>');
const ICON_INVESTIGATE_BACK = _gi('<path d="M10 6.5L5.5 11l4.5 4.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 11H14a4.5 4.5 0 0 1 0 9h-2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>');

// Aynı kart her açılışta aynı ipucunu versin (kart id'sinden sabit seçim)
function _traitorClueFor(c) {
  const pool = c.character === hiddenTraitor ? TRAITOR_CLUES_SUSPICIOUS : TRAITOR_CLUES_INNOCENT;
  let h = 0;
  for (const ch of String(c.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const clue = pool[h % pool.length];
  return window.LANG === 'en' ? clue.en : clue.tr;
}

function _hideInvestigateBtn() {
  const b = document.getElementById("investigate-btn");
  if (b) { b.classList.add("hidden"); b.onclick = null; }
}

// D1 (6 Ekim 2026): kart üstündeki iki düğme ilk 3 görünüşünde altında kısa bir etiketle belirir
function _btnFirstHint(btn, key, label) {
  btn.classList.remove("hinted");
  let n = 0; try { n = parseInt(localStorage.getItem(key) || "0", 10); } catch (e) {}
  if (n >= 3) return;
  try { localStorage.setItem(key, String(n + 1)); } catch (e) {}
  btn.setAttribute("data-hint", label);
  btn.classList.add("hinted");
  clearTimeout(btn._hintT);
  btn._hintT = setTimeout(() => btn.classList.remove("hinted"), 3600);
}
function setupInvestigateBtn(c, displayText) {
  let btn = document.getElementById("investigate-btn");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "investigate-btn";
    // Düğmeye dokunmak kart sürüklemeyi başlatmasın (kart mousedown/touchstart dinliyor)
    btn.addEventListener("mousedown", e => e.stopPropagation());
    btn.addEventListener("touchstart", e => e.stopPropagation(), { passive: true });
    card.appendChild(btn);
  }
  const isEN = window.LANG === 'en';
  const setIcon = (back) => {
    btn.innerHTML = back ? ICON_INVESTIGATE_BACK : ICON_INVESTIGATE;
    btn.title = back ? (isEN ? "Back" : "Geri") : (isEN ? "Investigate" : "Soruştur");
    btn.setAttribute("aria-label", btn.title);
  };
  const isCandidate = TRAITOR_CANDIDATES.includes(c.character) && !c.knot_of && !c._mem;
  if ((!c.investigate_text && !isCandidate) || c._mem || _nuxLock("investigate")) {
    btn.classList.add("hidden");
    btn.onclick = null;
    return;
  }
  const investigateText = c.investigate_text
    ? ((isEN && c.investigate_text_en) ? c.investigate_text_en : c.investigate_text)
    : _traitorClueFor(c);
  let counted = false; // aynı kart sayaca en fazla bir kez yazar (eskiden her tıklama sayılıyordu)
  setIcon(false);
  btn.classList.remove("hidden");
  _btnFirstHint(btn, "sadrazam_hint_inv", isEN ? "Investigate" : "Soruştur");
  btn.onclick = (e) => {
    if (e) e.stopPropagation();
    if (isInvestigating) {
      cardText.textContent = displayText;
      setIcon(false);
      isInvestigating = false;
    } else {
      cardText.textContent = investigateText;
      setIcon(true);
      isInvestigating = true;
      if (!counted && c.character === hiddenTraitor) {
        counted = true;
        traitorInvestigated++;
      }
    }
  };
}

// K4 (7 Ekim 2026): çini kart arkası — kartın İÇİNDE ayrı bir katman dönerek kaybolur; #card'ın
// transform'una (kaydırma) dokunmaz, pointer-events: none. Hareketi azalt açıksa CSS'te kapalı.
function _playCardBack() {
  let back = document.getElementById("card-back");
  if (!back) {
    back = document.createElement("div");
    back.id = "card-back";
    back.setAttribute("aria-hidden", "true");
    card.appendChild(back);
  }
  // 13 Kasım 2026 (kullanıcı kararı): ortadaki madalyon/tuğra görseli komple kaldırıldı — yeni 4
  // tam-görsel çini deseni + ücretsiz Sade Hilal zaten kendi motifini taşıyor, ayrı bir katmana
  // gerek yok. Eski desenlerde (tile) de artık merkezde hiçbir şey yok, yalnız döşeme.
  back.classList.remove("has-frame", "frame-full", "tg",
    ...CINI_TILE_KEYS.map(k => "frame-" + k),
    ...CINI_FULLART_KEYS.map(k => "frame-" + k),
    "frame-hilal");
  const cbk = _cardBackKey(); // tile desen, tam-görsel desen, Sade Hilal ya da Padişah'ın emaneti
  if (cbk) back.classList.add(CINI_TILE_KEYS.includes(cbk) ? "has-frame" : "frame-full", "frame-" + cbk);
  back.classList.remove("flip");
  void back.offsetWidth;
  back.classList.add("flip");
}
function animateCardIn() {
  try { _playCardBack(); } catch (e) {}
  card.style.transform = "translateY(40px)";
  card.style.opacity = "0";
  card.style.transition = "transform 0.4s ease, opacity 0.3s ease";
  card.style.pointerEvents = "auto";
  requestAnimationFrame(() => requestAnimationFrame(() => {
    card.style.transform = "translateY(0) rotate(0deg)";
    card.style.opacity = "1";
  }));
}

// ── Sultan Öfkesi (1. Aşama: Karanlık + Metin) ───────────────────
function triggerSultanRage(parentOverlay, onDone) {
  Haptics.gameOver();

  // Önce overlay içeriğini gizle, sadece karanlık kalsın
  const box = parentOverlay.querySelector("#sultan-event-box");
  if (box) box.style.display = "none";

  const rage = document.createElement("div");
  rage.id = "sultan-rage";
  rage.innerHTML = `
    <div id="sultan-rage-text">SEN CİHANLAR HÜKÜMDARINI<br>REDDETMEYE NASIL CÜRRET EDERSİN<br><em>BRE DEYYUS!</em></div>`;
  parentOverlay.appendChild(rage);

  // Tekrar eden sarsıntı (2 sn boyunca)
  let shakeCount = 0;
  const shakeInterval = setInterval(() => {
    parentOverlay.classList.add("sultan-shake");
    setTimeout(() => parentOverlay.classList.remove("sultan-shake"), 500);
    shakeCount++;
    if (shakeCount >= 3) clearInterval(shakeInterval);
  }, 650);

  // 2 sn sonra söndür, onDone çağır
  setTimeout(() => {
    rage.style.opacity = "0";
    rage.style.transition = "opacity 0.5s ease";
    parentOverlay.style.opacity = "0";
    parentOverlay.style.transition = "opacity 0.5s ease";
    setTimeout(() => {
      clearInterval(shakeInterval);
      rage.remove();
      onDone();
    }, 520);
  }, 2000);
}

// ── İdam Animasyonu (2. Aşama: Kılıç + Kan) ──────────────────────
function showExecutionAnimation(onDone) {
  const el = document.createElement("div");
  el.id = "execution-overlay";
  el.innerHTML = `
    <div id="exec-flash"></div>
    <div id="exec-sword-wrap">
      <svg id="exec-sword" viewBox="0 0 320 60" xmlns="http://www.w3.org/2000/svg">
        <path d="M30,28 L295,8 L300,20 L30,34 Z" fill="rgba(201,162,39,0.95)"/>
        <path d="M275,9 L300,14 L295,21 Z" fill="#fff" opacity="0.65"/>
        <rect x="6" y="22" width="30" height="14" rx="3" fill="rgba(110,70,15,0.95)"/>
        <rect x="28" y="13" width="9" height="32" rx="2" fill="rgba(150,100,25,0.95)"/>
        <ellipse cx="260" cy="21" rx="5" ry="7" fill="rgba(180,0,0,0.85)"/>
        <ellipse cx="240" cy="23" rx="3" ry="5" fill="rgba(180,0,0,0.6)"/>
      </svg>
    </div>
    <div id="exec-blood-spray"></div>`;
  document.body.appendChild(el);

  // Kan damlacıkları
  const spray = document.getElementById("exec-blood-spray");
  for (let i = 0; i < 20; i++) {
    const dot = document.createElement("div");
    dot.className = "exec-drop";
    dot.style.cssText = `
      left:${30+Math.random()*40}%;top:${25+Math.random()*50}%;
      width:${5+Math.random()*10}px;height:${5+Math.random()*10}px;
      animation-delay:${0.7+Math.random()*0.3}s;
      animation-duration:${0.6+Math.random()*0.5}s;
      --tx:${(Math.random()-0.5)*160}px;--ty:${30+Math.random()*100}px;`;
    spray.appendChild(dot);
  }

  // 2.5 sn görünür kal — önce onDone başlat, sonra overlay sol
  setTimeout(() => {
    onDone(); // game over başlasın, arkada cinematic death hazırlansın
    el.style.opacity = "0";
    el.style.transition = "opacity 0.6s ease";
    setTimeout(() => el.remove(), 620);
  }, 2500);
}

// ── Easter Egg Kart Gösterici ─────────────────────────────────────
// R2-B: kart metninin altındaki koşul çipleri (yalnız Tarih Düğümü kartları); dealNext her kartta temizler
function _setCardChips(html) {
  let el = document.getElementById("card-chips");
  card.classList.toggle("has-chips", !!html); // portre kısalır, düğme dar ekranda çerçevede kalır
  if (!html) { if (el) { el.innerHTML = ""; el.classList.add("hidden"); } return; }
  if (!el) { el = document.createElement("div"); el.id = "card-chips"; cardText.insertAdjacentElement("afterend", el); }
  el.innerHTML = html; el.classList.remove("hidden");
}
function _openWhenFree(c, open) {
  card.classList.add("no-swipe"); // bekleme sırasında arkadaki eski kart kaydırılamasın (dealNext kaldırır)
  const go = () => {
    if (isGameOver || currentCard !== c) return;
    if (isPaywalled) { if (!forcedQueue.includes(c)) forcedQueue.unshift(c); return; }
    let busy = false;
    try { busy = _ysModalOpen() || !!document.querySelector("#eyalet-overlay, #donum-overlay"); } catch (e) {}
    if (busy) { setTimeout(go, 400); return; }
    open();
  };
  go();
}
function showEasterCard(c) {
  hideNegotiationPanel();

  const isPargali = c.easter_type === "pargali";
  const isYanlis  = c.easter_type === "yanlis";
  const isDonum   = c.easter_type === "donum";

  // Dönüm Noktası / Eyalet Divanı: kendi tam ekran pencereleri var. 13 Aralık 2026: yılın son kararından sonra
  // dağıtılan kart bunlardan biri olunca pencere Yıl Sonu'nun (ve 2. yıl sınırında Hüküm Fermanı özetinin) yanında
  // açılıyor, saltanat bitince ana menüde açık kalıp OYNA'yı örtüyordu (t_sa / t_eyalet). Artık açık pencere kapanana
  // kadar bekler; sınıra takıldıysa kart kuyruğun başına döner (Tam Sürüm alınınca gelir).
  if (isDonum || c.easter_type === 'eyalet_trigger') {
    _openWhenFree(c, isDonum ? showDonumEkrani : showEyaletEkrani);
    return;
  }

  // Yıl Özeti
  if (c.easter_type === 'year_summary') {
    showYearSummary(c);
    return;
  }

  // Divan Sahnesi
  if (c.easter_type === 'divan_sahnesi') {
    showDivanSahnesi(c);
    return;
  }

  // R1-A: Sefer kararı (Kader Mührü)
  if (c.easter_type === 'sefer_zar') { _setEasterBasics(c); _showSeferZar(c); animateCardIn(); return; }

  // Hekimbaşı Dinlenme
  if (c.easter_type === 'hekim_dinlenme') {
    showHekimDinlenme(c);
    return;
  }

  // Eyalet İsyanı — ordu/donanma sahnesi + kabul/ret dallanması
  if (c.easter_type === 'eyalet_isyan') {
    showEyaletIsyani(c);
    return;
  }

  // Şehzade Meydan Okuma
  if (c.easter_type === 'sehzade_meydan') {
    showSehzadeMeydan(c);
    return;
  }

  // Pargalı özel müzik
  if (isPargali && window.playPargaliSad) playPargaliSad();

  // Görsel
  const imgPath = "assets/characters/" + encodeURIComponent(c.character + ".jpg");
  cardImage.style.visibility = "hidden";
  const preload = new Image();
  preload.onload  = () => { cardImage.src = imgPath; cardImage.style.visibility = ""; };
  preload.onerror = () => { cardImage.style.visibility = "hidden"; };
  preload.src = imgPath;

  const _enE = window.LANG === 'en'; // sabit sürpriz kartların EN alanları (5 Ekim 2026)
  charName.textContent = (_enE && c.character_name_en) || c.character_name || "";
  cardText.textContent = (_enE && c.text_en) || c.text || "";
  _setCardChips(c._chips ? c._chips.replace('<div class="pc-row">', `<div class="pc-row"><span class="pc-h">${c._chipsHead || ""}</span>`) : null);
  choiceLeft.style.opacity = "0";
  choiceRight.style.opacity = "0";
  overlayL.style.opacity = "0";
  overlayR.style.opacity = "0";
  card.classList.remove("letter-card", "negot-card");
  card.classList.add("no-swipe");

  // Pargalı ghost efekti
  if (isPargali) {
    card.classList.add("pargali-ghost");
    // Dokunca 2 sn blur kalkar, sonra geri gelir — timer card üzerinde saklanır, dealNext temizler
    const _ghostReveal = () => {
      card.classList.remove("pargali-ghost");
      clearTimeout(card._ghostTimer);
      card._ghostTimer = setTimeout(() => card.classList.add("pargali-ghost"), 2000);
    };
    card.addEventListener("touchstart", _ghostReveal, { passive: true, once: false });
    card.addEventListener("mousedown",  _ghostReveal, { once: false });
    card._ghostReveal = _ghostReveal;
  } else {
    card.classList.remove("pargali-ghost");
    if (card._ghostReveal) {
      card.removeEventListener("touchstart", card._ghostReveal);
      card.removeEventListener("mousedown",  card._ghostReveal);
      card._ghostReveal = null;
    }
  }

  // Soruştur butonu gizle
  const invBtn = document.getElementById("investigate-btn");
  if (invBtn) invBtn.classList.add("hidden");

  // Özel buton
  let easterBtn = document.getElementById("easter-action-btn");
  if (!easterBtn) {
    easterBtn = document.createElement("button");
    easterBtn.id = "easter-action-btn";
    document.getElementById("card-bottom").appendChild(easterBtn);
  }
  easterBtn.textContent = c.easter_type === "yanlis_idam" ? (_enE ? "EXECUTE HIM!" : "İDAM EDİN!") : ((_enE && c.button_en) || c.button || (_enE ? "CONTINUE" : "DEVAM"));
  easterBtn.className = "easter-btn " + (c.easter_type || "");
  easterBtn.classList.toggle("long", easterBtn.textContent.length > 22);
  easterBtn.classList.remove("hidden");

  let fired = false;
  const doAction = () => {
    if (fired) return; fired = true;

    // Buton tık sesi
    if (window.playButtonTap) playButtonTap();
    // Ses
    if (c.easter_type === "kedi"        && window.playCatMeow)         playCatMeow();
    if ((c.easter_type === "yanlis" || c.easter_type === "yanlis_idam") && window.playWhipCrack) playWhipCrack();
    if (c.easter_type === "kehanet"     && window.playRunningFootsteps) playRunningFootsteps();
    if (c.easter_type === "evliya"      && window.playWindGust)         playWindGust();

    // Efekt
    if (c.stat_effect) c.stat_effect();

    // Dinlenme turu stat düşüşü (-5 tüm güç barları)
    if (c._restStatDrain) {
      for (const k of Object.keys(stats)) stats[k] = Math.max(5, stats[k] - 5);
      updateStatUI();
    }

    // Yanlış Adam idam: kan ekranı + game over
    if (c.easter_type === "yanlis_idam") {
      easterBtn.classList.add("hidden");
      triggerYanlisIdam();
      return;
    }

    // Pargalı: yavaşça silinerek geç
    if (isPargali) {
      card.style.transition = "opacity 1.2s ease";
      card.style.opacity = "0";
      easterBtn.classList.add("hidden");
      setTimeout(() => {
        card.classList.remove("pargali-ghost");
        card.style.opacity = "";
        card.style.transition = "";
        advanceEasterCard(c);
      }, 1250);
      return;
    }

    easterBtn.classList.add("hidden");
    card.classList.remove("no-swipe");
    const delay = (c.easter_type === "yanlis" || c.easter_type === "kehanet") ? 400 : 150;
    setTimeout(() => advanceEasterCard(c), delay);
  };

  easterBtn.onclick = doAction;

  // İki seçenekli özel kart
  _hideEasterChoices();
  const _choices = (c.easter_type === "yanlis_idam" || c._restStatDrain) ? null : getEasterChoices(c);
  if (_choices) {
    easterBtn.classList.add("hidden");
    let row = document.getElementById("easter-choice-row");
    if (!row) {
      row = document.createElement("div");
      row.id = "easter-choice-row";
      document.getElementById("card-bottom").appendChild(row);
    }
    row.classList.remove("hidden");
    card.classList.add("has-easter-choices"); // sürükleme etiketlerinin boş alanı gizlensin
    const isENc = window.LANG === 'en';
    row.innerHTML = "";
    _choices.forEach((ch, i) => {
      const b = document.createElement("button");
      b.className = "easter-choice " + (c.easter_type || "") + (i === 0 ? " left" : " right");
      b.textContent = isENc ? ch.en : ch.tr;
      b.onclick = () => {
        if (fired) return; fired = true;
        row.querySelectorAll("button").forEach(x => x.disabled = true);
        if (window.playButtonTap) playButtonTap();
        if (c.easter_type === "kedi"    && window.playCatMeow)          playCatMeow();
        if (c.easter_type === "yanlis"  && window.playWhipCrack)        playWhipCrack();
        if (c.easter_type === "kehanet" && window.playRunningFootsteps) playRunningFootsteps();
        if (c.easter_type === "evliya"  && window.playWindGust)         playWindGust();
        if (ch.keep && c.stat_effect) c.stat_effect();
        if (ch.fx) applyEffects(ch.fx);
        if (ch.run) ch.run();
        if (ch.flag) activeFlags[ch.flag] = true;
        _lastDecision = { tr: ch.tr, en: ch.en };
        checkPargaliSecret();
        if (ch.sched) {
          const onceKey = "_easter_sched_" + ch.sched[0];
          if (!activeFlags[onceKey] && allCards.some(x => x.id === ch.sched[0])) {
            activeFlags[onceKey] = true;
            scheduleConsequence(ch.sched[0], ch.sched[1]);
            updateFateBar();
          }
        }
        if (isGameOver) return;
        if (isPargali) {
          card.style.transition = "opacity 1.2s ease";
          card.style.opacity = "0";
          row.classList.add("hidden");
          setTimeout(() => {
            card.classList.remove("pargali-ghost");
            card.style.opacity = "";
            card.style.transition = "";
            _hideEasterChoices();
            advanceEasterCard(c);
          }, 1250);
          return;
        }
        card.classList.remove("no-swipe");
        const delay = (c.easter_type === "yanlis" || c.easter_type === "kehanet") ? 400 : 150;
        setTimeout(() => { _hideEasterChoices(); advanceEasterCard(c); }, delay);
      };
      row.appendChild(b);
    });
  }

  animateCardIn();
}

// ── Yıl Özeti Overlay ────────────────────────────────────────────
function showYearSummary(c) {
  const isEN   = window.LANG === 'en';
  const yr     = c._snap_year;
  const snap   = c._snap_stats || stats;
  const months = isEN ? (window.EN_HICRI_MONTHS || []) : HICRI_MONTHS;

  // Stat barları
  const statDefs = [
    { key: 'saray',     label: isEN ? 'Palace'   : 'Saray',   icon: 'assets/icons/icon-saray.png' },
    { key: 'yeniçeri',  label: isEN ? 'Army'     : 'Ordu',    icon: 'assets/icons/icon-ordu.png' },
    { key: 'ulema',     label: isEN ? 'Clergy'   : 'Ulema',   icon: 'assets/icons/icon-ulema.png' },
    { key: 'hazine',    label: isEN ? 'Treasury' : 'Hazine',  icon: 'assets/icons/icon-hazine.png' },
  ];

  const barsHTML = statDefs.map(s => {
    const val = Math.round(snap[s.key] || 0);
    const cls = val <= 20 ? 'ys-bar-danger' : val >= 78 ? 'ys-bar-warn' : 'ys-bar-ok';
    return `<div class="ys-stat-row">
      <img class="ys-stat-icon" src="${s.icon}" alt="${s.label}">
      <span class="ys-stat-label">${s.label}</span>
      <div class="ys-bar-track"><div class="ys-bar-fill ${cls}" style="width:${val}%"></div></div>
      <span class="ys-stat-val">${val}</span>
    </div>`;
  }).join('');

  // En çok görülen karakter
  let topChar = '', topCount = 0;
  Object.entries(characterMemory).forEach(([k, m]) => {
    const t = (m.left || 0) + (m.right || 0);
    if (t > topCount) { topCount = t; topChar = k; }
  });
  const charData = topChar ? (window.allCards || []).find(x => x.character === topChar) : null;
  const charLabel = charData
    ? (isEN && charData.character_name_en ? charData.character_name_en : charData.character_name)
    : '';

  const topCharLine = charLabel
    ? `<div class="ys-meta">${isEN ? '✦ Most visited' : '✦ En çok gelen'}: <strong>${charLabel}</strong> (${topCount}×)</div>`
    : '';

  const titleText = isEN ? `YEAR ${yr} COMPLETE` : `${yr}. YIL TAMAMLANDI`;
  const btnText   = isEN ? 'CONTINUE →'          : 'DEVAM ET →';

  const overlay = document.createElement('div');
  overlay.id = 'year-summary-overlay';
  overlay.innerHTML = `
    <div id="year-summary-box">
      <div class="ys-ornament">✦</div>
      <div class="ys-title">${titleText}</div>
      <div class="ys-divider"></div>
      <div class="ys-stats">${barsHTML}</div>
      ${topCharLine}
      <div class="ys-divider" style="margin-top:14px"></div>
      <button class="ys-btn">${btnText}</button>
    </div>`;
  document.body.appendChild(overlay);

  const close = () => {
    overlay.style.opacity = '0';
    overlay.style.transition = 'opacity 0.3s ease';
    setTimeout(() => { overlay.remove(); advanceEasterCard(c); }, 320);
  };
  overlay.querySelector('.ys-btn').addEventListener('click',    close);
  overlay.querySelector('.ys-btn').addEventListener('touchend', close, { passive: true });
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
}

// ── Divan Sahnesi ─────────────────────────────────────────────────
const DIVAN_SCENARIOS = [
  {
    conflict_tr: "Yeniçeri Ağası ile Şeyhülislam Divan'da karşı karşıya. Biri savaş, diğeri barış istiyor. Hünkarım, karar sizin.",
    conflict_en: "The Janissary Commander and the Şeyhülislam stand face to face in the Divan. One demands war, the other peace. The decision is yours, Grand Vizier.",
    opt_a_tr: "Orduyu destekle (Ordu +12, Ulema −8)",  opt_a_en: "Support the army (Army +12, Clergy −8)",
    opt_b_tr: "Ulemayı destekle (Ulema +12, Ordu −8)", opt_b_en: "Support the clergy (Clergy +12, Army −8)",
    opt_c_tr: "Uzlaştır (her ikisi +4, sen −5 Saray)", opt_c_en: "Mediate (both +4, Palace −5 for you)",
    fx_a: {yeniçeri:12, ulema:-8}, fx_b: {ulema:12, "yeniçeri":-8}, fx_c: {ulema:4,"yeniçeri":4,saray:-5},
  },
  {
    conflict_tr: "Defterdar vergi artışı istiyor. Halk Temsilcisi buna karşı çıkıyor. Divan bekliyor.",
    conflict_en: "The Treasurer demands a tax increase. The People's Representative objects. The Divan waits.",
    opt_a_tr: "Vergi artışını onayla (Hazine +15, Halk −10)", opt_a_en: "Approve the increase (Treasury +15, Clergy −10)",
    opt_b_tr: "Halkı koru (Saray −8, Hazine −8)",            opt_b_en: "Protect the people (Palace −8, Treasury −8)",
    opt_c_tr: "Ertelee (Hazine −5, Saray +6)",               opt_c_en: "Delay (Treasury −5, Palace +6)",
    fx_a: {hazine:15, ulema:-10}, fx_b: {saray:-8, hazine:-8}, fx_c: {hazine:-5, saray:6},
  },
  {
    conflict_tr: "Kaptan-ı Derya yeni gemi istiyor. Rakip Vezir bunu hazine israfı sayıyor. Divan ikiye bölündü.",
    conflict_en: "The Admiral wants new warships. The Rival Vizier calls it a waste of treasury. The Divan is split.",
    opt_a_tr: "Donanmayı destekle (Ordu +10, Hazine −14)", opt_a_en: "Support the fleet (Army +10, Treasury −14)",
    opt_b_tr: "Hazineyi koru (Hazine +8, Ordu −6)",        opt_b_en: "Protect the treasury (Treasury +8, Army −6)",
    opt_c_tr: "Kısmi yatırım (Hazine −7, Ordu +6)",        opt_c_en: "Partial investment (Treasury −7, Army +6)",
    fx_a: {"yeniçeri":10, hazine:-14}, fx_b: {hazine:8,"yeniçeri":-6}, fx_c: {hazine:-7,"yeniçeri":6},
  },
];

function showDivanSahnesi(c) {
  const isEN = window.LANG === 'en';
  const yr   = c._divan_year || year;
  const sc   = DIVAN_SCENARIOS[(yr / 5 - 1) % DIVAN_SCENARIOS.length];
  const title = isEN ? `YEAR ${yr} — DIVAN CONVENES` : `${yr}. YIL — DİVAN TOPLANDI`;

  const overlay = document.createElement('div');
  overlay.id = 'divan-overlay';
  overlay.innerHTML = `
    <div id="divan-box">
      <img src="assets/characters/divan-toplantisi.jpg" class="divan-bg" onerror="this.style.display='none'">
      <div class="divan-content">
        <div class="divan-ornament">✦ ✦ ✦</div>
        <div class="divan-title">${title}</div>
        <div class="divan-divider"></div>
        <div class="divan-conflict">${isEN ? sc.conflict_en : sc.conflict_tr}</div>
        <div class="divan-opts">
          <button class="divan-btn" id="dv-a">${isEN ? sc.opt_a_en : sc.opt_a_tr}</button>
          <button class="divan-btn" id="dv-b">${isEN ? sc.opt_b_en : sc.opt_b_tr}</button>
          <button class="divan-btn" id="dv-c">${isEN ? sc.opt_c_en : sc.opt_c_tr}</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const applyAndClose = (fx) => {
    overlay.style.opacity = '0';
    overlay.style.transition = 'opacity 0.35s';
    setTimeout(() => {
      overlay.remove();
      Object.entries(fx).forEach(([k, v]) => {
        stats[k] = Math.max(5, Math.min(95, (stats[k] || 50) + v));
      });
      updateStatUI();
      advanceEasterCard(c);
    }, 350);
  };
  document.getElementById('dv-a').onclick = () => applyAndClose(sc.fx_a);
  document.getElementById('dv-b').onclick = () => applyAndClose(sc.fx_b);
  document.getElementById('dv-c').onclick = () => applyAndClose(sc.fx_c);
}

// ── Şehzade Sistemi ───────────────────────────────────────────────
function updateSehzadePower(delta) {
  sehzadePower = Math.max(0, Math.min(100, sehzadePower + delta));
}

function trySehzadeMeydanOkuma() {
  if (cardsPlayed < SEHZADE_MIN_CARDS || isGameOver) return;
  if (sehzadePower < 70) return;
  // Olasılık: power 70→%40, 85→%65, 100→%90 — her 20 kartta bir kontrol
  if (cardsPlayed % 20 !== 0) return;
  const chance = 0.40 + (sehzadePower - 70) / 100;
  if (Math.random() > chance) return;
  _sehzadeChecked = true;
  const isEN = window.LANG === 'en';
  forcedQueue.push({
    id: 'sehzade_meydan_' + cardsPlayed,
    type: 'easter',
    easter_type: 'sehzade_meydan',
    character: 'sehzade-kart',
    character_name: isEN ? 'The Prince' : 'Şehzade',
    text: isEN
      ? "You have held power long enough, Grand Vizier. The palace whispers your name — but not in reverence. I have come to propose terms."
      : "Yeterince uzun süre güç tuttunuz, Sadrazam. Saray sizin adınızı fısıldıyor — ama saygıyla değil. Şartlarımı sunmaya geldim.",
    button: null,
    stat_effect: null,
    _sehzade_power: sehzadePower,
  });
}

function showSehzadeMeydan(c) {
  const isEN = window.LANG === 'en';
  const pow = c._sehzade_power || sehzadePower;
  const overlay = document.createElement('div');
  overlay.id = 'sehzade-meydan-overlay';
  overlay.innerHTML = `
    <div id="sm-box">
      <div class="sm-threat-bar" style="width:${pow}%"></div>
      <div class="sm-char-wrap">
        <img src="assets/characters/sehzade-kart.jpg" class="sm-img" onerror="this.style.display='none'">
      </div>
      <div class="sm-title">${GAME_ICONS.action_force} ${isEN ? 'CHALLENGE' : 'MEYDAN OKUMA'}</div>
      <div class="sm-text">${c.text}</div>
      <div class="sm-choices">
        <button class="sm-btn sm-a" id="sm-btn-a">
          ${GAME_ICONS.action_negotiate} ${isEN ? 'Negotiate — share power' : 'Uzlaş — gücü paylaş'}
          <span class="sm-hint">${isEN ? 'Saray −20, Prince power −40' : 'Saray −20, Güç −40'}</span>
        </button>
        <button class="sm-btn sm-b" id="sm-btn-b">
          ${GAME_ICONS.action_force} ${isEN ? 'Show force — silence him' : 'Güç göster — sustur'}
          <span class="sm-hint">${isEN ? 'Army −20, Treasury −15, Prince power −60' : 'Ordu −20, Hazine −15, Güç −60'}</span>
        </button>
        <button class="sm-btn sm-c" id="sm-btn-c">
          ${GAME_ICONS.action_gamble} ${isEN ? 'Gamble — all or nothing' : 'Risk al — ya hep ya hiç'}
          <span class="sm-hint">${isEN ? '50%: Prince defeated / 50%: You die' : '%50: Şehzade yenilir / %50: Ölürsün'}</span>
        </button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const close = (fn) => {
    overlay.style.opacity = '0';
    overlay.style.transition = 'opacity 0.3s';
    setTimeout(() => { overlay.remove(); fn(); advanceEasterCard(c); }, 320);
  };

  document.getElementById('sm-btn-a').onclick = () => close(() => {
    if (_endState) _endState.sehzadeOk = true;
    updateSehzadePower(-40);
    stats.saray = Math.max(5, (stats.saray || 50) - 20);
    updateStatUI();
  });
  document.getElementById('sm-btn-b').onclick = () => close(() => {
    if (_endState) _endState.sehzadeOk = true;
    updateSehzadePower(-60);
    stats["yeniçeri"] = Math.max(5, (stats["yeniçeri"] || 50) - 20);
    stats.hazine = Math.max(5, (stats.hazine || 50) - 15);
    updateStatUI();
  });
  document.getElementById('sm-btn-c').onclick = () => close(() => {
    if (Math.random() < 0.5) {
      if (_endState) _endState.sehzadeOk = true;
      updateSehzadePower(-100);
      stats.saray = Math.min(95, (stats.saray || 50) + 15);
      updateStatUI();
    } else {
      const isEN2 = window.LANG === 'en';
      triggerGameOver(isEN2
        ? "The Prince's gambit succeeded. You were removed from power."
        : "Şehzadenin hamlesi tuttu. İktidardan uzaklaştırıldınız.", "sehzade");
    }
  });
}

// ── Hekimbaşı Dinlenme Kartı ──────────────────────────────────────
let _hekimDinlenmeShown = false;
let _hekimDinlenme20Shown = false;

function tryHekimDinlenme() {
  if (isGameOver) return;

  // %20 altı: acil hekim (bir kez daha tetiklenebilir)
  if (!_hekimDinlenme20Shown && sadrazamHealth <= 20) {
    _hekimDinlenme20Shown = true;
    _hekimDinlenmeShown = true;
    forcedQueue.unshift({
      id: 'hekim_dinlenme_acil_' + cardsPlayed,
      type: 'easter',
      easter_type: 'hekim_dinlenme',
      character: '10-hekimbasi',
      character_name: window.LANG === 'en' ? 'Chief Physician' : 'Hekimbaşı',
      text: window.LANG === 'en'
        ? "Grand Vizier, you are in critical condition. You must rest immediately or you will not survive."
        : "Paşam, durumunuz kritik. Hemen dinlenmezseniz sabahı göremeyebilirsiniz.",
    });
    return;
  }

  if (_hekimDinlenmeShown || sadrazamHealth > 40 || isGameOver) return;
  _hekimDinlenmeShown = true;
  forcedQueue.push({
    id: 'hekim_dinlenme_' + cardsPlayed,
    type: 'easter',
    easter_type: 'hekim_dinlenme',
    character: '10-hekimbasi',
    character_name: window.LANG === 'en' ? 'Chief Physician' : 'Hekimbaşı',
    text: window.LANG === 'en'
      ? "Grand Vizier, your body gives warning signs. If you do not rest, the consequences will be severe. What do you decide?"
      : "Paşam, bedeniniz uyarı işaretleri veriyor. Dinlenmezseniz sonuçları ağır olur. Ne buyurursunuz?",
    button: null,
    stat_effect: null,
  });
}

function showHekimDinlenme(c) {
  const isEN = window.LANG === 'en';
  const overlay = document.createElement('div');
  overlay.id = 'hekim-dinlenme-overlay';
  overlay.innerHTML = `
    <div id="hd-box">
      <div class="hd-ornament">⚕</div>
      <div class="hd-title">${isEN ? 'REST OR REFUSE?' : 'DİNLENMEK İSTER MİSİNİZ?'}</div>
      <div class="hd-divider"></div>
      <div class="hd-text">${c.text}</div>
      <div id="hd-card-wrap">
        <div id="hd-card">
          <img id="hd-card-img-base" src="assets/characters/hekim-evet.jpg" alt="">
          <img id="hd-card-img-alt"  src="assets/characters/hekim-hayir.jpg" alt="">
          <div id="hd-card-overlay-left"></div>
          <div id="hd-card-overlay-right"></div>
          <div id="hd-card-hint-left">${isEN ? 'NO' : 'HAYIR'}</div>
          <div id="hd-card-hint-right">${isEN ? 'YES' : 'EVET'}</div>
        </div>
        <div class="hd-swipe-caption">
          <span>◀ ${isEN ? 'No change' : 'Hayır (etkisiz)'}</span>
          <span>${isEN ? 'Rest (+15 ❤) ▶' : 'Dinlen (+15 ❤) ▶'}</span>
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  // Bu popup açıkken ana karttaki klavye ok tuşu swipe'ı devreye girmesin —
  // overlay fareyle/dokunuşla zaten ana kartı örtüyor ama klavye olayı ayrı,
  // ana #card no-swipe olmadan bu popup açıkken de tetiklenebilirdi.
  card.classList.add('no-swipe');

  const hdCard    = document.getElementById('hd-card');
  const imgAlt    = document.getElementById('hd-card-img-alt');
  const ovlLeft   = document.getElementById('hd-card-overlay-left');
  const ovlRight  = document.getElementById('hd-card-overlay-right');
  const hintLeft  = document.getElementById('hd-card-hint-left');
  const hintRight = document.getElementById('hd-card-hint-right');

  // Ana oyun kartının global sürükleme durumundan (isDragging/isAnimating/curX vb.)
  // tamamen bağımsız, kendi kapalı state'i — ana kartla asla çakışmaz.
  const THRESHOLD_HD = 90;
  let startX = 0, curX = 0, dragging = false, resolved = false;

  function applyDragVisuals(dx) {
    const rot = Math.max(-14, Math.min(14, dx * 14 / THRESHOLD_HD));
    hdCard.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
    const progress = Math.min(1, Math.abs(dx) / THRESHOLD_HD);
    if (dx < -10) {
      imgAlt.style.opacity = String(progress);
      ovlLeft.style.opacity = String(progress * 0.55);
      ovlRight.style.opacity = '0';
      hintLeft.style.opacity = String(progress);
      hintRight.style.opacity = '0';
    } else if (dx > 10) {
      imgAlt.style.opacity = '0';
      ovlRight.style.opacity = String(progress * 0.5);
      ovlLeft.style.opacity = '0';
      hintRight.style.opacity = String(progress);
      hintLeft.style.opacity = '0';
    } else {
      imgAlt.style.opacity = '0';
      ovlLeft.style.opacity = ovlRight.style.opacity = '0';
      hintLeft.style.opacity = hintRight.style.opacity = '0';
    }
  }

  function snapBackHd() {
    hdCard.style.transition = 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1)';
    hdCard.style.transform = 'translateX(0) rotate(0deg)';
    imgAlt.style.opacity = '0';
    ovlLeft.style.opacity = ovlRight.style.opacity = '0';
    hintLeft.style.opacity = hintRight.style.opacity = '0';
    setTimeout(() => { hdCard.style.transition = ''; }, 360);
  }

  function cleanup() {
    hdCard.removeEventListener('mousedown', onDown);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    hdCard.removeEventListener('touchstart', onDown);
    window.removeEventListener('touchmove', onMove);
    window.removeEventListener('touchend', onUp);
  }

  function resolveHd(dir) {
    if (resolved) return;
    resolved = true;
    cleanup();
    const tx = dir === 'left' ? -520 : 520;
    hdCard.style.transition = 'transform 0.26s ease-in, opacity 0.22s ease-in';
    hdCard.style.transform = `translateX(${tx}px) rotate(${dir === 'left' ? -18 : 18}deg)`;
    hdCard.style.opacity = '0';
    if (window.playSwipeRight && dir === 'right') playSwipeRight();
    if (window.playSwipeLeft  && dir === 'left')  playSwipeLeft();
    setTimeout(() => {
      overlay.remove();
      card.classList.remove('no-swipe');
      if (dir === 'right') {
        _hekimYesCount++;
        changeHealth(+15);
        // 2 tur dinlenme — her biri stat -5 uygular
        const restCard = (turNo) => ({
          id: 'hekim_dinlenme_bos_' + turNo,
          type: 'easter',
          easter_type: 'hekim_dinlenme_bos',
          character: '10-hekimbasi',
          character_name: isEN ? 'Chief Physician' : 'Hekimbaşı',
          text: isEN
            ? 'Rest well, Grand Vizier. The empire can wait.'
            : 'Dinlenin Sadrazamım... İmparatorluk bekleyebilir.',
          button: isEN ? 'Very well' : 'Pekâlâ',
          _restStatDrain: true,
        });
        // unshift ile ilk önce tur-1 gelecek şekilde sırala
        forcedQueue.unshift(restCard(1), restCard(2));
        advanceEasterCard(c);
        _hekimDinlenmeShown = false;
        setTimeout(() => { tryHekimDinlenme._cooldown = cardsPlayed + 30; }, 0);
      } else {
        // Reddedince sağlık düşmez — sadece +15 kazanma fırsatı kaçırılmış olur
        advanceEasterCard(c);
        _hekimDinlenmeShown = false;
      }
    }, 260);
  }

  function onDown(e) {
    if (resolved) return;
    dragging = true;
    const p = e.touches ? e.touches[0] : e;
    startX = p.clientX; curX = startX;
    hdCard.classList.add('dragging');
    hdCard.style.transition = 'none';
  }
  function onMove(e) {
    if (!dragging) return;
    const p = e.touches ? e.touches[0] : e;
    curX = p.clientX;
    if (e.touches) e.preventDefault();
    applyDragVisuals(curX - startX);
  }
  function onUp() {
    if (!dragging) return;
    dragging = false;
    hdCard.classList.remove('dragging');
    const dx = curX - startX;
    if (dx <= -THRESHOLD_HD) resolveHd('left');
    else if (dx >= THRESHOLD_HD) resolveHd('right');
    else snapBackHd();
  }

  hdCard.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  hdCard.addEventListener('touchstart', onDown, { passive: true });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);
}

function showDonumEkrani() {
  _donumShownThisGame = true;
  _donumShownCount++;
  _donumNextCard = cardsPlayed + _donumRepeatGap;
  const overlay = document.createElement("div");
  overlay.id = "donum-overlay";
  const isEN = window.LANG === 'en';
  const donumChoices = (isEN && window.EN_DONUM_CHOICES) ? window.EN_DONUM_CHOICES : DONUM_CHOICES;
  overlay.innerHTML = `
    <div id="donum-box">
      <div id="donum-ornament">✦</div>
      <div id="donum-title">${isEN ? "TURNING POINT" : "DÖNÜM NOKTASI"}</div>
      <div id="donum-divider"></div>
      <div id="donum-text">${isEN ? "Years have passed, the Divan has been watching. What will be the legacy of this era?" : "Yıllar geçti, divan sizi izledi. Bu dönemin mirası ne olacak?"}</div>
      <div id="donum-choices">
        ${donumChoices.map((ch, i) => `
          <button class="donum-btn" data-idx="${i}">
            <div class="donum-btn-top">
              <span class="donum-label">${ch.label}</span>
              <span class="donum-bar-badge">${ch.barLabel}</span>
            </div>
            <span class="donum-desc">${ch.desc}</span>
          </button>`).join("")}
      </div>
    </div>`;
  document.body.appendChild(overlay);

  overlay.querySelectorAll(".donum-btn").forEach(btn => {
    btn.onclick = () => {
      if (window.playSelectConfirm) playSelectConfirm();
      // Her zaman orijinal (TR) DONUM_CHOICES'dan bar ve label al (localStorage tutarlılığı için)
      const chOrig = DONUM_CHOICES[parseInt(btn.dataset.idx)];
      localStorage.setItem("sadrazam_miras_bar", chOrig.bar);
      localStorage.setItem("sadrazam_miras_label", chOrig.label);
      const isENDonum = window.LANG === 'en';
      const displayLbl = (isENDonum && window.EN_DONUM_CHOICES) ? window.EN_DONUM_CHOICES[parseInt(btn.dataset.idx)].label : chOrig.label;
      showItemToast(isENDonum ? ("✦ Your legacy has been recorded: " + displayLbl) : ("✦ Mirasın kaydedildi: " + displayLbl));
      overlay.style.opacity = "0";
      overlay.style.transition = "opacity 0.3s ease";
      setTimeout(() => {
        overlay.remove();
        advanceEasterCard({ id:"donum" });
      }, 320);
    };
  });
}

// ── Eyalet Divanı — dönemsel eyalet tahsis kararı ─────────────────
const EYALET_ICONS = { rumeli:GAME_ICONS.province_rumeli, anadolu:GAME_ICONS.province_anadolu, misir:GAME_ICONS.province_misir, dogu:GAME_ICONS.province_dogu, akdeniz:GAME_ICONS.province_akdeniz };

function showEyaletEkrani() {
  _eyaletShownCount++;
  _eyaletNextCard = cardsPlayed + _eyaletRepeatGap;
  const overlay = document.createElement("div");
  overlay.id = "eyalet-overlay";
  const isEN = window.LANG === 'en';
  const choices = PROVINCES.map(p => ({
    id: p.id,
    label: getProvinceLabel(p),
    loyalty: Math.round(provinceLoyalty[p.id] ?? 50),
    icon: EYALET_ICONS[p.id] || '✦',
  }));
  overlay.innerHTML = `
    <div id="eyalet-box">
      <div id="eyalet-ornament">✦</div>
      <div id="eyalet-title">${isEN ? "PROVINCIAL COUNCIL" : "EYALET DİVANI"}</div>
      <div id="eyalet-divider"></div>
      <div id="eyalet-text">${isEN ? "Where should the empire's attention turn this term?" : "Bu dönem imparatorluğun dikkati hangi eyalete yönelsin?"}</div>
      <div id="eyalet-choices">
        ${choices.map(ch => `
          <button class="eyalet-btn" data-id="${ch.id}">
            <span class="eyalet-icon">${ch.icon}</span>
            <span class="eyalet-label">${ch.label}</span>
            <span class="eyalet-loyalty-badge">${ch.loyalty}</span>
          </button>`).join("")}
      </div>
    </div>`;
  document.body.appendChild(overlay);

  overlay.querySelectorAll(".eyalet-btn").forEach(btn => {
    btn.onclick = () => {
      if (window.playSelectConfirm) playSelectConfirm();
      updateProvince(btn.dataset.id, 12);
      // Uzun Vadeli Hafıza: seçilmeyen, zaten sadakati düşük eyaletler ~6 yıl sonra isyan riski taşır
      PROVINCES.forEach(p => {
        if (p.id !== btn.dataset.id && (provinceLoyalty[p.id] ?? 50) < 30) {
          const alreadyScheduled = _eyaletIsyanSchedule.some(sc => sc.provinceId === p.id);
          if (!alreadyScheduled) {
            _eyaletIsyanSchedule.push({ provinceId: p.id, afterCardsPlayed: cardsPlayed + 150 });
          }
        }
      });
      overlay.style.opacity = "0";
      overlay.style.transition = "opacity 0.3s ease";
      setTimeout(() => {
        overlay.remove();
        advanceEasterCard({ id:"eyalet" });
      }, 320);
    };
  });
}

// ── İki seçenekli özel kartlar (27 Eylül 2026) ─────────────────────────
// Eskiden tek "DEVAM" düğmesiyle geçilen özel kartlara iki seçenek.
// Kart tanımlarına dokunulmaz; seçenekler burada, kart türüne göre verilir.
// Seçenek alanları: tr/en (etiket), keep (kartın orijinal stat_effect'i de
// uygulansın), fx (applyEffects ile uygulanan stat etkisi), run (özel kod),
// flag (activeFlags), sched: [sonuç kartı id, gecikme] (oyun başına bir kez).
// Tek düğmeli kalanlar: yanlis_idam (3. Yanlış Adam), hekim dinlenme, yıl
// özeti, divan sahnesi, eyalet ve şehzade ekranları (onların kendi ekranı var).
function _easterChoice(tr, en, o) { return Object.assign({ tr: tr, en: en }, o || {}); }

function _felaketDamage(ratioOthers, ratioHazine) {
  // Zaman Yolcusu dinlendiyse bu felaketin etkisi yarıya iner (bir kez)
  let k = 1;
  if (activeFlags._zaman_uyari) {
    k = 0.5; delete activeFlags._zaman_uyari;
    showItemToast(window.LANG === 'en' ? "The Time Traveler's warning softened the blow." : "Zaman Yolcusu'nun uyarısı darbeyi hafifletti.");
  }
  for (const s of Object.keys(stats)) {
    const r = (s === "hazine" ? ratioHazine : ratioOthers) * k;
    const delta = -Math.round(stats[s] * r);
    stats[s] = Math.max(5, stats[s] + delta);
    showStatDelta(s, delta);
  }
  updateStatUI();
}
function _mucizeGain(ratioOthers, ratioHazine, ulemaBonus) {
  for (const s of Object.keys(stats)) {
    const r = s === "hazine" ? ratioHazine : ratioOthers;
    const delta = Math.round(stats[s] * r) + (s === "ulema" ? ulemaBonus : 0);
    stats[s] = Math.min(95, stats[s] + delta);
    showStatDelta(s, delta);
  }
  updateStatUI();
}

function getEasterChoices(c) {
  if (Array.isArray(c._choices)) return c._choices; // Asırlar düğüm kartları kendi seçeneklerini taşır
  const t = c.easter_type, id = String(c.id || "");
  const C = _easterChoice;
  if (t === "kedi") return [
    C("Kovun şu kediyi", "Shoo the cat", { keep: true, fx: { saray: 2 }, flag: "kedi_kovuldu", sched: ["kedi_sonuc_fareler", 20] }),
    C("Divan'da minderi olsun", "Give it a Divan cushion", { keep: true, fx: { ulema: 2, saray: -1 }, flag: "kedi_sahiplenildi", sched: ["kedi_sonuc_ambar", 20] }),
  ];
  if (t === "yanlis") return [
    C("Devrül karşımdan", "Out of my sight", {}),
    C("Kim olduğunu soruşturun", "Find out who he is", { fx: { saray: -1 }, flag: "yanlis_sorgulandi", sched: ["yanlis_adam_casus", 10] }),
  ];
  if (t === "kehanet") return [
    C("Yıkıl zındık!", "Begone, madman!", { fx: { ulema: 2 } }),
    C("Kehaneti kayda geçirin", "Record the prophecy", { fx: { ulema: -2, saray: 1 }, flag: "kehanet_kaydedildi", sched: ["kehanet_turbe", 25] }),
  ];
  if (t === "evliya") return [
    C("Eyvallah", "My regards", {}),
    C("Seyahatini finanse edin", "Fund his journey", { fx: { hazine: -4, ulema: 2 }, flag: "evliya_finanse", sched: ["evliya_seyahatname", 25] }),
  ];
  if (t === "tarihsel" && id.startsWith("easter_barbaros_")) return [
    C("Eyvallah Reis", "Well said, Admiral", {}),
    C("Donanmaya ödenek ayırın", "Fund the fleet", { fx: { hazine: -5, "yeniçeri": 3 }, flag: "barbaros_odenek", sched: ["barbaros_preveze", 20] }),
  ];
  if (t === "tarihsel" && id.startsWith("easter_leonardo_")) return [
    C("Ala Leo!", "Well done, Leo!", {}),
    C("Haliç köprüsünü yaptırın", "Build the Golden Horn bridge", { fx: { hazine: -6, saray: 2 }, flag: "leonardo_kopru", sched: ["leonardo_kopru_sonuc", 30] }),
  ];
  if (t === "tarihsel" && id.startsWith("easter_halit_")) return [
    C("Rolünüz muhteşemdi", "A magnificent role", { fx: { saray: 1 } }),
    C("Bu dizi bitsin artık", "Let this series end", { fx: { ulema: 1 } }),
  ];
  if (t === "zaman") return [
    C("Ne dersin zındık?", "What say you, madman?", {}),
    C("Anlatsın, dinleyin", "Let him speak", { fx: { ulema: -2 }, run: () => {
      activeFlags._zaman_uyari = true;
      showItemToast(window.LANG === 'en' ? "He described the next disaster. You will be ready." : "Bir sonraki felaketi anlattı. Hazırlıklı olacaksınız.");
    } }),
  ];
  if (t === "fisildayan") return [
    C("Kulağınızı tıkayın", "Cover your ears", {}),
    C("Fısıltıyı dinleyin", "Listen to the whisper", { flag: "_fisilti_dinlendi", run: () => {
      const en = window.LANG === 'en';
      if (typeof changeHealth === "function") changeHealth(-5);
      if (hiddenTraitor && !traitorRevealed) {
        const nm = en ? getCharacterDisplayName(hiddenTraitor, true) : getCharacterDisplayName(hiddenTraitor);
        showItemToast(en ? `The whisper named someone: the ${nm}.` : `Fısıltı bir isim söyledi: ${nm}.`);
      } else {
        showItemToast(en ? "The whisper faded into the dark." : "Fısıltı karanlıkta kayboldu.");
      }
    } }),
  ];
  if (t === "felaket") return [
    C("Kadere razı olun", "Accept your fate", { run: () => _felaketDamage(0.30, 0.30) }),
    C("Hazineden yardım dağıtın", "Send aid from the treasury", { run: () => _felaketDamage(0.15, 0.40) }),
  ];
  if (t === "mucize") return [
    C("Hazineye kaydedin", "Record it in the treasury", { run: () => _mucizeGain(0.30, 0.30, 0) }),
    C("Şükür kurbanı dağıtın", "Give thanks offerings", { run: () => _mucizeGain(0.30, 0.10, 5) }),
  ];
  if (t === "pargali") return [
    C("Ruhuna Fatiha okuyun", "Pray for his soul", { fx: { ulema: 3 }, flag: "_pargali_fatiha" }),
    C("Hayali kovun", "Banish the ghost", { fx: { saray: 2 } }),
  ];
  if (t === "pargali_final_secim") {
    const finish = (e) => () => { localStorage.setItem(PARGALI_END_KEY, e); updatePargaliMenuButton();
      showItemToast(window.LANG === 'en' ? "Pargalı's secret is solved." : "Pargalı'nın sırrı çözüldü."); };
    return [
      C("Mektubu yakın, sır bende kalsın", "Burn it, the secret stays with me", { fx: { saray: 3 }, run: finish("yak") }),
      C("Mektubu Sultan'a götürün", "Take it to the Sultan", { fx: { ulema: 3 }, run: finish("sultan") }),
    ];
  }
  if (t === "golge") return [
    C("Selefinizden ders alın", "Learn from your predecessor", { run: () => {
      for (const s of Object.keys(stats)) { const d = stats[s] < 50 ? Math.min(5, 50 - stats[s]) : -Math.min(5, stats[s] - 50); if (d) { stats[s] += d; showStatDelta(s, d); } }
      updateStatUI();
    } }),
    C("Geçmişi geride bırakın", "Leave the past behind", { fx: { saray: 3 } }),
  ];
  if (t === "miras") return [
    C("Mirası kabul edin", "Accept the legacy", { keep: true }),
    C("Halka dağıtın", "Share it with the people", { fx: { ulema: 4, saray: 2 }, run: () => {
      localStorage.removeItem("sadrazam_miras_bar"); localStorage.removeItem("sadrazam_miras_label");
    } }),
  ];
  if (t === "gizli_nitelik" && id.startsWith("gizli_halk_sevgisi_")) return [
    C("Halkın sesi Divan'a", "Their voice to the Divan", { fx: { ulema: 3, saray: -2 } }),
    C("Halktan gönüllü asker", "Raise volunteers", { fx: { "yeniçeri": 5 } }),
  ];
  if (t === "gizli_nitelik" && id.startsWith("gizli_casus_agi_")) return [
    C("Ağı Sultan için kullanın", "Use it for the Sultan", { fx: { saray: 5 } }),
    C("Ağı gizli tutun", "Keep the network hidden", { fx: { hazine: 3 } }),
  ];
  if (t === "sultan_favor") return [
    C("Pekâlâ", "Very well", { keep: true }),
    C("Haberciyi ödüllendirin", "Reward the messenger", { keep: true, fx: { hazine: -2, saray: 2 } }),
  ];
  return null;
}

// ── Kritik An Teklifi (27 Eylül 2026) ─────────────────────────────────
// Bir güç CRITICAL_THRESHOLD()'un altına düşünce, yeni kart gelir gelmez alttan
// küçük bir panel: Şifa Otu (en düşük güç +20) — reklamla ya da CRITICAL_COST (2) akçeyle,
// anında uygulanır. Kartı kapatmaz; K-A'dan beri kart kaydırılınca rozet olarak bekler (aşağıda).
// Sınırlar: en az CRITICAL_COOLDOWN kartta bir, oyun başına CRITICAL_MAX_PER_GAME.
// Çantada zaten Şifa Otu varsa teklif yok — o eşya parlatılır.
// 3 Ekim 2026: eşik 15 → 20, oyun başına 2 → YILDA 2, ara 20 → 12 kart.
const CRITICAL_THRESHOLD_BASE = 20;
// Sedef Kakma Barlar avantajı (13 Kasım 2026): eşik 20 → 23, ince bir güvenlik payı.
function CRITICAL_THRESHOLD() { return CRITICAL_THRESHOLD_BASE + (_barOn() ? 3 : 0); }
const CRITICAL_COOLDOWN = 12;
const CRITICAL_MAX_PER_YEAR = 2;
const CRITICAL_COST = 3; // E-C (10 Ekim 2026): 1 → 2 akçe; reklam seçeneği aynen
let _criticalYear = 0;
let _criticalShownCount = 0;
let _criticalLastAt = -999;
const _STAT_NAMES = { saray: ["Saray", "Palace"], "yeniçeri": ["Ordu", "Army"], ulema: ["Ulema", "Clergy"], hazine: ["Hazine", "Treasury"] };

function _hideCriticalOffer() {
  const el = document.getElementById("critical-offer");
  if (el) el.remove();
  document.getElementById("game")?.classList.remove("co-wait");
  document.querySelectorAll(".stat.critical-focus").forEach(x => x.classList.remove("critical-focus"));
}

// K-A (10 Ekim 2026): teklif kart kaydırılınca KAYBOLMAZ — küçülüp barların/başlığın altında rozet olarak bekler
// ("Şifa Otu hazır · Hazine %15 · AÇ"). Kalkış: kullanılınca ya da bütün güçler eşiğin üstüne çıkınca.
// Rozet beklerken yeni teklif sayılmaz (_criticalShownCount yalnız ilk açılışta artar).
function _criticalLow() {
  return Object.entries(stats).filter(([k, v]) => v <= CRITICAL_THRESHOLD()).sort((a, b) => a[1] - b[1])[0] || null;
}
function _collapseCriticalOffer() {
  const el = document.getElementById("critical-offer");
  if (!el || el.dataset.busy === "1") return; // reklam açıkken dokunma
  const low = _criticalLow();
  if (!low || playerItems.indexOf("sifa_otu") >= 0) { el.classList.remove("visible"); setTimeout(_hideCriticalOffer, 260); return; }
  const en = window.LANG === 'en', [key, val] = low;
  const pct = en ? Math.round(val) + "%" : "%" + Math.round(val);
  const mini = el.querySelector(".co-mini");
  if (mini) mini.innerHTML = `<img src="assets/icons/item-sifa-otu.png" alt=""><span>${en ? "Healing Herb ready" : "Şifa Otu hazır"} · ${_STAT_NAMES[key][en ? 1 : 0]} <b>${pct}</b></span><em>${en ? "OPEN" : "AÇ"}</em>`;
  document.querySelectorAll(".stat.critical-focus").forEach(x => x.classList.remove("critical-focus"));
  el.classList.add("mini");
  _placeCriticalMini(el);
}
// Rozet başlığın (yıl, ☰, ferman çipi) altına GERÇEK bir satır olarak girer: kart alanı o kadar daralır, böylece
// hiçbir ekranda kartın üstüne (Tahkik düğmesi) ya da Kader İpleri'ne binmez. Açılınca panel yine alttan çıkar.
function _placeCriticalMini(el) {
  const hr = document.getElementById("header-row");
  if (hr && el.parentElement !== hr) hr.appendChild(el);
  document.getElementById("game")?.classList.add("co-wait"); // portre rozet kadar kısalır, ekran taşmaz
  const ns = document.getElementById("notice-strip"); // açık bildirim şeridi rozetin altına kaysın
  if (ns && ns.classList.contains("on")) { try { _notifyTop(ns); } catch (e) {} }
}
function _expandCriticalOffer() {
  const el = document.getElementById("critical-offer");
  if (!el) return;
  const low = _criticalLow();
  if (low) {
    const en = window.LANG === 'en', [key, val] = low;
    const t = el.querySelector(".co-title");
    if (t) t.innerHTML = `${en ? `${_STAT_NAMES[key][1]} is in danger` : `${_STAT_NAMES[key][0]} tehlikede`} <span class="co-val">${en ? Math.round(val) + "%" : "%" + Math.round(val)}</span>`;
    document.querySelector('.stat[data-stat="' + (key === "yeniçeri" ? "yeniceri" : key) + '"]')?.classList.add("critical-focus");
  }
  if (el.parentElement !== document.body) document.body.appendChild(el);
  document.getElementById("game")?.classList.remove("co-wait");
  el.classList.remove("mini");
  if (window.playButtonTap) playButtonTap();
}

function _applyCriticalHeal() {
  const lowest = Object.entries(stats).reduce((a, b) => b[1] < a[1] ? b : a);
  stats[lowest[0]] = Math.min(100, stats[lowest[0]] + 20);
  showStatDelta(lowest[0], 20);
  updateStatUI();
  const en = window.LANG === 'en';
  showItemToast((en ? "Healing Herb — +20 " : "Şifa Otu — +20 ") + _STAT_NAMES[lowest[0]][en ? 1 : 0]);
  if (typeof Haptics !== "undefined" && Haptics.statPositive) Haptics.statPositive();
}

function maybeShowCriticalOffer() {
  if (isGameOver || isPaywalled || !currentCard || _nuxLock("kritik")) return;
  if (document.getElementById("critical-offer")) { _collapseCriticalOffer(); return; } // rozet bekliyor: yalnız tazele
  if (document.getElementById("katib-overlay")) return; // Kâtip/Müneccim notu açıkken üst üste binmesin
  if (_criticalYear !== year) { _criticalYear = year; _criticalShownCount = 0; }
  if (_criticalShownCount >= CRITICAL_MAX_PER_YEAR) return;
  if (cardsPlayed - _criticalLastAt < CRITICAL_COOLDOWN) return;
  const low = Object.entries(stats).filter(([k, v]) => v <= CRITICAL_THRESHOLD()).sort((a, b) => a[1] - b[1])[0];
  if (!low) return;
  const has = playerItems.indexOf("sifa_otu");
  if (has >= 0) { // zaten var — kullanmayı hatırlat
    const sl = document.getElementById("item-slot-" + has);
    if (sl) { sl.classList.remove("critical-hint"); void sl.offsetWidth; sl.classList.add("critical-hint"); setTimeout(() => sl.classList.remove("critical-hint"), 3200); }
    return;
  }
  _criticalShownCount++;
  _criticalLastAt = cardsPlayed;
  const en = window.LANG === 'en';
  const [key, val] = low;
  const statEl = document.querySelector('.stat[data-stat="' + (key === "yeniçeri" ? "yeniceri" : key) + '"]');
  if (statEl) statEl.classList.add("critical-focus");
  const bal = getAkceBalance();
  const el = document.createElement("div");
  el.id = "critical-offer";
  el.innerHTML = `
    <button type="button" class="co-mini"></button>
    <button class="co-x" aria-label="${en ? "Close" : "Kapat"}">✕</button>
    <div class="co-head">
      <img class="co-icon" src="assets/icons/item-sifa-otu.png" alt="">
      <div class="co-txt">
        <div class="co-title">${en ? `${_STAT_NAMES[key][1]} is in danger` : `${_STAT_NAMES[key][0]} tehlikede`} <span class="co-val">${en ? Math.round(val) + "%" : "%" + Math.round(val)}</span></div>
        <div class="co-desc">${en ? "Healing Herb raises your weakest power by 20, right now." : "Şifa Otu en düşük gücünü anında +20 yapar."}</div>
      </div>
    </div>
    <div class="co-btns">
      <button class="co-ad">${en ? "Watch Ad" : "Reklam İzle"}</button>
      <button class="co-akce">${_coAkceLabel(bal, en)}</button>
    </div>
    <div class="co-msg"></div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("visible"));
  const msg = el.querySelector(".co-msg");
  let used = false;
  const lock = (on) => { el.dataset.busy = on ? "1" : ""; el.querySelectorAll(".co-btns button").forEach(b => b.disabled = on); };
  const done = () => { if (used) return; used = true; lock(true); _applyCriticalHeal(); el.classList.remove("visible"); setTimeout(_hideCriticalOffer, 260); };
  el.querySelector(".co-mini").onclick = _expandCriticalOffer;
  el.querySelector(".co-x").onclick = _collapseCriticalOffer; // K-A: reddetmek geri dönülmez değil — rozet bekler
  el.querySelector(".co-ad").onclick = () => {
    if (used || el.dataset.busy === "1") return;
    lock(true); msg.textContent = "";
    RewardedAds.show(
      () => { el.dataset.busy = ""; if (!document.getElementById("critical-offer") || isGameOver) return; done(); },
      (why) => { lock(false); msg.textContent = _adFailText(why, en); }
    );
  };
  el.querySelector(".co-akce").onclick = () => {
    if (used || el.dataset.busy === "1") return;
    if (spendAkce(CRITICAL_COST)) { _an("critical_heal", { via: "akce", cost: CRITICAL_COST }); done(); return; }
    // Bakiye yok: Market'e git, dönünce panel yerinde (teklif hakkı yanmaz)
    redirectToAkcePurchase(() => {
      const b = el.querySelector(".co-akce");
      if (b) b.innerHTML = _coAkceLabel(getAkceBalance(), en);
    });
  };
}
function _coAkceLabel(bal, en) {
  return (bal >= CRITICAL_COST ? `${CRITICAL_COST} ${en ? "Akce" : "Akçe"}` : (en ? "Get Akce" : "Akçe Al")) + ` <span class="co-bal">(${bal})</span>`;
}

// ── Güce dokun: Hazineden Takviye (G-A, 10 Ekim 2026) ───────────────────
// Bir güç ≤ CRITICAL_THRESHOLD() iken o bara dokununca: +15, bedeli 3 akçe YA DA ödüllü reklam.
// Saltanat yılında BİR kez (_boostYear kayıtta, _v8Save). Kritik An (Şifa Otu +20) ayrı kalır.
// Akçe: tek adımda düşer + hemen uygulanır. Reklam: yalnız native "ödül kazanıldı" sinyalinde
// uygulanır (onEarned + onReward ikisi de aynı, tek seferlik success'i çağırır) — yarıda kapatılırsa ödül yok.
const BOOST_COST = 5, BOOST_AMT = 15;
var _boostYear = 0; // var: updateStatUI/_v8Save dosyada önce tanımlı
const _BOOST_KEY = { saray: "saray", yeniceri: "yeniçeri", ulema: "ulema", hazine: "hazine" };
function _boostOpen(k) { return !isGameOver && year > 0 && _boostYear !== year && (stats[k] ?? 50) <= CRITICAL_THRESHOLD(); }
function _boostApply(k, via) {
  if (_boostYear === year || isGameOver) return false;
  _boostYear = year;
  const from = Math.round(stats[k] ?? 50);
  stats[k] = Math.min(100, (stats[k] ?? 50) + BOOST_AMT);
  try { showStatDelta(k, BOOST_AMT); } catch (e) {}
  updateStatUI();
  _an("stat_boost", { k, via, from, year });
  try { saveGameState(); } catch (e) {}
  return true;
}
function showStatBoost(k) {
  if (!k || !currentCard || isAnimating || isPaywalled || document.getElementById("boost-overlay")) return;
  if (document.querySelector(".info-panel-overlay.on")) return; // başka pencere açıkken üst üste binmesin
  const en = window.LANG === 'en', nm = _STAT_NAMES[k] ? _STAT_NAMES[k][en ? 1 : 0] : k;
  if (!_boostOpen(k)) {
    if (_boostYear === year && (stats[k] ?? 50) <= CRITICAL_THRESHOLD()) _notify(en ? "You have already called for reinforcement this year." : "Bu yıl takviye zaten istendi.", 2600, "info");
    return;
  }
  const ov = document.createElement("div"); ov.id = "boost-overlay"; ov.className = "info-panel-overlay";
  let finished = false, busy = false;
  const finish = () => { if (finished) return; finished = true; ov.classList.remove("on"); setTimeout(() => ov.remove(), 280); };
  const draw = () => {
    const from = Math.round(stats[k] ?? 50), to = Math.min(100, from + BOOST_AMT), bal = getAkceBalance();
    ov.innerHTML = `<div class="ip-box lf-box">
      <div class="lf-k">${en ? "THE PRIVY PURSE · REINFORCEMENT" : "HAS HAZİNEDEN TAKVİYE"}</div>
      <div class="lf-img" style="background-image:url('assets/lutuf/lutuf-${LUTUF_IMG[k]}.jpg')"></div>
      <p class="lf-t">${en ? `${nm} is in danger. Once a year you may draw on the privy purse to shore it up.` : `${nm} tehlikede. Yılda bir kez has hazineden takviye isteyebilirsin.`}</p>
      <div class="lf-n">${nm.toLocaleUpperCase(en ? "en" : "tr")} ${from} → ${to}</div>
      <div class="lf-b">${AKCE_SYSTEM_ENABLED ? `<button type="button" class="lf-akce">${bal >= BOOST_COST ? `${BOOST_COST} ${AKCE_COIN_SVG} ${en ? "AKCE" : "AKÇE"}` : (en ? "GET AKCE" : "AKÇE AL")} <small>(${bal})</small></button>` : ""}<button type="button" class="lf-ad">${en ? "WATCH AD" : "REKLAM İZLE"}</button></div>
      <button type="button" class="lf-no">${en ? "Not now" : "Şimdi değil"}</button>
      <div class="lf-msg" aria-live="polite"></div></div>`;
    const msg = ov.querySelector(".lf-msg");
    const lock = (on) => { busy = on; ov.querySelectorAll("button").forEach(b => b.disabled = on); };
    const success = (via) => {
      if (finished || !_boostApply(k, via)) return;
      lock(true);
      try { Haptics.statPositive(); } catch (e) {}
      if (window.playSelectConfirm) playSelectConfirm();
      msg.textContent = en ? `${nm} +${BOOST_AMT}.` : `${nm} +${BOOST_AMT}.`;
      setTimeout(finish, 1100);
    };
    ov.querySelector(".lf-no").onclick = () => { if (!busy) finish(); };
    ov.onclick = (e) => { if (e.target === ov && !busy) finish(); };
    const ab = ov.querySelector(".lf-akce");
    if (ab) ab.onclick = () => {
      if (busy || finished || _boostYear === year) return;
      if (getAkceBalance() < BOOST_COST) {
        ov.style.display = "none"; // Market bu pencerenin altında kalmasın
        redirectToAkcePurchase(() => { ov.style.display = ""; if (!finished) draw(); });
        return;
      }
      if (!spendAkce(BOOST_COST)) { msg.textContent = en ? "Not enough akce." : "Akçe yetmiyor."; return; }
      updateAkceUI(); success("akce");
    };
    ov.querySelector(".lf-ad").onclick = () => {
      if (busy || finished || _boostYear === year) return;
      lock(true); msg.textContent = "";
      RewardedAds.show(
        () => success("ad"),
        (why) => { if (finished) return; lock(false); msg.textContent = _adFailText(why, en); },
        null,
        () => success("ad")
      );
    };
  };
  draw();
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
}
document.addEventListener("click", (e) => {
  if (!e.target.closest) return;
  const st = e.target.closest("#stats-bar .stat");
  if (st) {
    const k = _BOOST_KEY[st.dataset.stat];
    // G-A takviye önce (eski davranış aynen); bar takviyeye açık değilse GL-B açıklaması
    if (st.classList.contains("boostable") || (_boostYear === year && (stats[k] ?? 50) <= CRITICAL_THRESHOLD())) { showStatBoost(k); return; }
    _statGloss(st, st.dataset.stat);
    return;
  }
  const hr = e.target.closest("#health-bar-row");
  if (hr) _statGloss(hr.querySelector("#health-label") || hr, "saglik"); // ok "Sıhhat" yazısını göstersin
});

// ── GL-B Güç açıklamaları (13 Aralık 2026): bara/Sıhhat satırına dokununca küçük parşömen ──
// Metinler kullanıcı onaylı (öneriler 2. tur). Kutu bir sonraki dokunuşta kapanır; oyunu durdurmaz.
const STAT_GLOSS = {
  saray:   { w: ["Sultan'ın sarayı ve çevresi: sana duyulan güven.", "The Sultan's court and circle: their trust in you."],
             d: ["Sultan idam fermanı gönderir.", "The Sultan sends your death warrant."],
             u: ["Sultan gücünden korkar, seni ortadan kaldırır.", "The Sultan fears your power and has you removed."] },
  yeniceri:{ w: ["Yeniçeri Ocağı ve sefere çıkan askerler.", "The Janissary Corps and the soldiers who march to war."],
             d: ["Ordu dağılır, düşman surlara dayanır.", "The army scatters and the enemy reaches the walls."],
             u: ["Yeniçeriler ayaklanır, tahtı da seni de devirir.", "The Janissaries revolt and topple the throne, and you."] },
  ulema:   { w: ["Din âlimleri: kadılar, müderrisler, Şeyhülislam.", "The religious scholars: judges, teachers, the Grand Mufti."],
             d: ["Dinsizlikle suçlanırsın, halk ayaklanır.", "You are branded a heretic and the people rise."],
             u: ["Ulema senden değil Şeyhülislam'dan emir alır.", "The clergy take orders from the Grand Mufti, not you."] },
  hazine:  { w: ["Devletin kasası: vergi, maaş, yapılar.", "The state's coffers: taxes, wages, works."],
             d: ["Devlet iflas eder, asker maaşını alamaz.", "The state goes bankrupt; soldiers go unpaid."],
             u: ["Sultan seni zimmetçilikle suçlar.", "The Sultan accuses you of embezzlement."] },
  saglik:  { w: ["Senin sağlığın.", "Your own health."],
             d: ["Sıfırlanırsa saltanat biter.", "If it reaches zero, your reign ends."],
             r: ["Dört güç ortadayken toparlanır, uçlara kaydıkça azalır.", "Recovers while the four powers stay central; drains at the extremes."] },
};
function _statGlossClose() { const g = document.getElementById("stat-gloss"); if (g) g.remove(); }
function _statGloss(anchor, key) {
  const G = STAT_GLOSS[key]; if (!G || !anchor) return;
  const open = document.getElementById("stat-gloss");
  const same = open && open.dataset.k === key;
  _statGlossClose();
  if (same) return; // aynı bara ikinci dokunuş kapatır
  const en = window.LANG === 'en', L = en ? 1 : 0, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const name = key === "saglik" ? (window.t ? window.t("hud.health") : "Sıhhat") : (window.t ? window.t(key === "yeniceri" ? "stat.ordu" : "stat." + key) : key);
  const g = document.createElement("div"); g.id = "stat-gloss"; g.dataset.k = key; g.setAttribute("role", "tooltip");
  g.innerHTML = `<h5>${esc(String(name).toLocaleUpperCase(en ? "en" : "tr"))}</h5><div class="w">${esc(G.w[L])}</div>`
    + `<div class="d"><i>${en ? "IF IT FALLS" : "DÜŞERSE"}</i><span>${esc(G.d[L])}</span></div>`
    + (G.u ? `<div class="u"><i>${en ? "IF IT OVERFLOWS" : "TAŞARSA"}</i><span>${esc(G.u[L])}</span></div>` : "")
    + (G.r ? `<div class="u r"><i>${en ? "RECOVERY" : "TOPARLANIR"}</i><span>${esc(G.r[L])}</span></div>` : "")
    + (G.u ? `<div class="f">${en ? "Falling to 0 or rising to 100 both end your reign." : "0'a düşmek de 100'e çıkmak da saltanatı bitirir."}</div>` : "");
  document.body.appendChild(g);
  const r = anchor.getBoundingClientRect(), W = innerWidth, H = innerHeight, bw = g.offsetWidth, bh = g.offsetHeight;
  const left = Math.max(8, Math.min(W - bw - 8, r.left + r.width / 2 - bw / 2));
  const below = r.bottom + 10 + bh <= H - 8;
  g.style.left = left + "px";
  g.style.top = (below ? r.bottom + 10 : Math.max(8, r.top - 10 - bh)) + "px";
  g.style.setProperty("--ax", Math.round(Math.max(12, Math.min(bw - 24, r.left + r.width / 2 - left - 6))) + "px");
  g.classList.add(below ? "dn" : "up");
  try { _an("stat_gloss", { k: key }); } catch (e) {}
}
// Kutunun dışında ya da içinde her yeni dokunuş kapatır (bar dokunuşu kendi click'inde yeniden açar/kapatır)
document.addEventListener("pointerdown", (e) => {
  const g = document.getElementById("stat-gloss"); if (!g) return;
  if (e.target.closest && e.target.closest("#stats-bar .stat, #health-bar-row")) return;
  _statGlossClose();
}, true);

// "Çift Çerçeve Hat" (6 Kasım 2026): her menü butonuna (ana menü + Ayarlar/Market/
// Kozmetik gibi paylaşılan .intro-btn sınıfını kullanan her ekran) basılınca ışık
// huzmesi geçsin diye TEK delegeli dinleyici — tek tek her ekrana eklemeye gerek yok.
document.addEventListener("click", (e) => {
  const btn = e.target.closest && e.target.closest(".intro-btn.primary, .intro-btn.secondary, .intro-btn.ghost, #btn-play.play-main");
  if (!btn) return;
  btn.classList.remove("btn-sheen");
  void btn.offsetWidth;
  btn.classList.add("btn-sheen");
  setTimeout(() => btn.classList.remove("btn-sheen"), 750);
});

// ── Pargalı'nın Sırrı — oyunlar arası nihai gizem (27 Eylül 2026) ────────
// Pargalı İbrahim Paşa'nın halefine bıraktığı mektubun 7 sayfası farklı oyunlara
// dağılmış. Her sayfa belirli bir davranışla bulunur (bir kez, kalıcı). Metin
// BULUNMA SIRASINA göre verilir — hangi koşulla bulunursa bulunsun hikâye baştan
// sona akar. 7. sayfadan sonra 3 kartlık final ve kalıcı bir seçim.
const PARGALI_KEY = "sadrazam_pargali_pages";
const PARGALI_END_KEY = "sadrazam_pargali_ending";
// 5 Ekim 2026: önemli bir YAN GÖREV olarak görünür — ilk sayfa her oyuncuya ilk saltanatın
// 18. kartından sonra gelir (eskiden tamamen gizli koşullara bağlıydı, çoğu oyuncu hiç görmüyordu);
// mektupta eksik sayfalar için bilmece biçiminde ipuçları var (PARGALI_HINTS).
const PARGALI_CONDITIONS = [
  { id: "ilk",     check: () => cardsPlayed >= 18 },
  { id: "fatiha",  check: () => !!activeFlags._pargali_fatiha },
  { id: "kanuni",  check: () => selectedSultan && selectedSultan.id === "kanuni" && year >= 3 },
  { id: "valide",  check: () => ((characterMemory['5-valide-sultan'] || {}).right || 0) >= 3 },
  { id: "cocuk",   check: () => !!activeFlags["çocuk_affedildi"] },
  { id: "hain",    check: () => traitorInvestigated >= 2 },
  { id: "fisilti", check: () => !!activeFlags._fisilti_dinlendi },
];
const PARGALI_PAGES = [
  { tr: "Sen, benden sonra bu mührü taşıyan: bu satırları okuyorsan ben çoktan Topkapı'nın duvarlarına karışmışımdır. Dinle.",
    en: "You who carry this seal after me: if you read these lines, I have long since become part of Topkapı's walls. Listen." },
  { tr: "Süleyman'la aynı sofrada büyüdük. Bana kardeşim derdi. Kanunnameyi birlikte yazdık; her maddesinde benim de mürekkebim var.",
    en: "Süleyman and I grew up at the same table. He called me brother. We wrote the law together; my ink is in every article." },
  { tr: "Hürrem Sultan bana hiç düşman olmadı. Onun korktuğu ben değildim; benim bildiklerimdi.",
    en: "Hürrem Sultan was never my enemy. It was not me she feared; it was what I knew." },
  { tr: "Cellat o gece ağlıyordu. 'Paşam, elim gitmiyor' dedi. Ben ona 'Emir emirdir' dedim. Sen de bir gün aynı sözü duyacaksın.",
    en: "The executioner wept that night. 'My Pasha, my hand will not move,' he said. I told him, 'An order is an order.' One day you will hear those words too." },
  { tr: "Divan'da benden başka biri de Sultan'a yazıyordu. Mektuplarımı okuyan, sözlerimi çarpıtan. Adını hiç öğrenemedim; sen öğrenebilirsin.",
    en: "Someone else in the Divan was writing to the Sultan. Reading my letters, twisting my words. I never learned the name; you still can." },
  { tr: "Beni öldüren kılıç değildi; bir kez 'Serasker Sultan' diye imzalamamdı. Tahtın gölgesinde ikinci bir sultana yer yoktur. Bir kez yeter.",
    en: "It was not the sword that killed me; it was signing once as 'Serasker Sultan'. There is no room for a second sultan in the shadow of the throne. Once is enough." },
  { tr: "Son sayfa: Mühür, sahibini korumaz; onu tutsak eder. Bunu bilen sadrazam uzun yaşar. Bu gece rüyanda seni bekleyeceğim.",
    en: "The last page: the seal does not protect its bearer; it imprisons him. The vizier who knows this lives long. Tonight I will wait for you in your dream." },
];
const PARGALI_HINTS = {
  ilk:     ["Mühürle birlikte gelen ilk sayfa, ilk saltanatında.", "The first page comes with the seal, in your first reign."],
  fatiha:  ["Pargalı'nın ruhu Divan'a uğrarsa, ona dua eden bulur.", "Should Pargalı's spirit visit the Divan, whoever prays for him finds it."],
  kanuni:  ["Süleyman'ın sofrasında üçüncü kışını gören bulur.", "Whoever sees a third winter at Süleyman's table finds it."],
  valide:  ["Valide'nin sözünü üç kez yere düşürmeyen bulur.", "Whoever grants the Valide's wish three times finds it."],
  cocuk:   ["Bir çocuğa merhamet eden bulur.", "Whoever shows mercy to a child finds it."],
  hain:    ["İçerideki haini iki kez soruşturan bulur.", "Whoever investigates the traitor within twice finds it."],
  fisilti: ["Gecenin fısıltısını dinleyen bulur.", "Whoever listens to the whisper of the night finds it."],
};
function getPargaliPages() { try { const a = JSON.parse(localStorage.getItem(PARGALI_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function _savePargaliPages(a) { localStorage.setItem(PARGALI_KEY, JSON.stringify(a)); _an("secret_progress", { quest: "pargali", pages: a.length }); }
function getPargaliEnding() { return localStorage.getItem(PARGALI_END_KEY) || ""; }
let _pargaliQueuedThisCheck = false;

function _makePargaliPageCard(n) {
  const en = window.LANG === 'en';
  const pg = PARGALI_PAGES[n - 1];
  return { id: "pargali_sayfa_" + n, type: "easter", easter_type: "pargali_sayfa", character: "pargali-ibrahim",
    character_name: en ? `Pargalı's Letter — Page ${n}/7` : `Pargalı'nın Mektubu — Sayfa ${n}/7`,
    text: en ? pg.en : pg.tr, button: en ? "KEEP THE PAGE" : "SAYFAYI SAKLA", stat_effect: null };
}
function _pargaliFinaleCards() {
  const en = window.LANG === 'en';
  const base = { type: "easter", character: "pargali-ibrahim", character_name: en ? "Pargalı İbrahim Pasha" : "Pargalı İbrahim Paşa", stat_effect: null };
  return [
    { ...base, id: "pargali_final_1", easter_type: "pargali_final", button: en ? "..." : "...",
      text: en ? "You gathered all seven pages. Now you know what you must know: Süleyman did not kill me. What killed me was forgetting that his mercy was a gift, not a right."
               : "Yedi sayfayı topladın. Artık bilmen gerekeni biliyorsun: Beni Süleyman öldürmedi. Beni, onun merhametinin bir hak değil bir lütuf olduğunu unutmam öldürdü." },
    { ...base, id: "pargali_final_2", easter_type: "pargali_final", button: en ? "I UNDERSTAND" : "ANLADIM",
      text: en ? "Every night I kept the seal under my pillow. One morning I woke and understood: the seal was not carried by me; I was carried by the seal. Grand Vizier, which one are you?"
               : "Mührü her gece yastığımın altına koyardım. Bir sabah uyandım ve anladım: mührü ben taşımıyordum, mühür beni taşıyordu. Sadrazam, sen hangisisin?" },
    { ...base, id: "pargali_final_3", easter_type: "pargali_final_secim", button: "",
      text: en ? "What will you do with my letter?" : "Mektubumu ne yapacaksın?" },
  ];
}

// Her karardan / özel kart seçiminden sonra çağrılır; en fazla bir sayfa verir
function checkPargaliSecret() {
  if (isGameOver || isPaywalled) return;
  if (_nuxGame && year < 2) return; // Ç-A (6 Aralık 2026): yeni oyuncunun ilk yılında Pargalı sayfası yok, 2. yılda başlar
  if (getPargaliEnding()) return; // sır çözüldü
  const pages = getPargaliPages();
  if (pages.length >= 7) return;
  if (forcedQueue.some(c => c && typeof c.id === "string" && c.id.startsWith("pargali_"))) return; // bekleyen sayfa varken yenisini ekleme
  let foundId = null;
  if (pages.length === 6) { if (year >= 7) foundId = "son_sayfa"; }
  else { const c = PARGALI_CONDITIONS.find(k => !pages.includes(k.id) && (() => { try { return k.check(); } catch (e) { return false; } })()); if (c) foundId = c.id; }
  if (!foundId) return;
  pages.push(foundId); _savePargaliPages(pages);
  forcedQueue.unshift(_makePargaliPageCard(pages.length));
  if (pages.length === 7) forcedQueue.splice(1, 0, ..._pargaliFinaleCards());
  updatePargaliMenuButton();
}

function _applyPargaliEndingAtStart() {
  const e = getPargaliEnding();
  if (e === "yak") { stats.saray = Math.min(95, (stats.saray ?? 50) + 5); }
  if (e === "sultan") { sultanSabir = Math.min(95, sultanSabir + 10); }
}

function updatePargaliMenuButton() {
  const b = document.getElementById("btn-pargali"); if (!b) return;
  const n = getPargaliPages().length, en = window.LANG === 'en', done = !!getPargaliEnding();
  b.classList.toggle("hidden", n === 0);
  const lbl = b.querySelector(".pg-lbl");
  if (lbl) lbl.textContent = en ? (done ? "PARGALI'S SECRET" : `PARGALI'S LETTER ${n}/7`) : (done ? "PARGALI'NIN SIRRI" : `PARGALI'NIN MEKTUBU ${n}/7`);
}
function showPargaliLetter() {
  if (document.getElementById("pargali-letter-overlay")) return;
  const en = window.LANG === 'en', n = getPargaliPages().length, ending = getPargaliEnding();
  const el = document.createElement("div"); el.id = "pargali-letter-overlay";
  // Eksik sayfalar: henüz bulunmamış koşulların ipuçları sırayla; son sayfa her zaman yedinci
  const found = getPargaliPages();
  const hints = PARGALI_CONDITIONS.filter(k => !found.includes(k.id)).map(k => PARGALI_HINTS[k.id]).filter(Boolean);
  const pages = PARGALI_PAGES.map((p, i) => {
    if (i < n) return `<div class="pl-page"><span class="pl-no">${i + 1}</span>${en ? p.en : p.tr}</div>`;
    const h = i === 6 ? ["Son sayfa, yedinci yılını gören sadrazamı bekler.", "The last page waits for a vizier who sees his seventh year."] : hints[i - n];
    return `<div class="pl-page missing"><span class="pl-no">${i + 1}</span>${en ? "A torn page." : "Yırtık bir sayfa."}${h ? ` <i class="pl-hint">${en ? h[1] : h[0]}</i>` : ""}</div>`;
  }).join("");
  const end = ending ? `<div class="pl-end">${ending === "yak"
      ? (en ? "You burned the letter. The secret rests with you — each new reign begins with the Divan's trust (+5 Palace)." : "Mektubu yaktın. Sır seninle kaldı — her yeni saltanat Divan'ın güveniyle başlar (+5 Saray).")
      : (en ? "You took the letter to the Sultan. Each new reign begins with the Sultan's patience (+10)." : "Mektubu Sultan'a götürdün. Her yeni saltanat Sultan'ın sabrıyla başlar (+10).")}</div>` : "";
  el.innerHTML = `<div id="pargali-letter"><div class="pl-kicker">${en ? "SIDE QUEST" : "YAN GÖREV"}</div><div class="pl-title">${en ? "PARGALI'S LETTER" : "PARGALI'NIN MEKTUBU"}</div><div class="pl-sub">${n}/7</div>${pages}${end}<button class="pl-close">${en ? "Close" : "Kapat"}</button></div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("visible"));
  el.querySelector(".pl-close").onclick = () => { el.classList.remove("visible"); setTimeout(() => el.remove(), 220); };
}

function _hideEasterChoices() {
  const row = document.getElementById("easter-choice-row");
  if (row) { row.classList.add("hidden"); row.innerHTML = ""; }
  card.classList.remove("has-easter-choices");
}

function advanceEasterCard(c) {
  card.classList.remove("pargali-ghost", "no-swipe");
  cardsPlayed++;
  advanceHicriMonth();
  if (cardsPlayed % CARDS_PER_YEAR === 0) advanceYear();
  if (!isGameOver && !isPaywalled) { saveGameState(); setTimeout(dealNext, 200); }
}

function triggerYanlisIdam() {
  // Ekran yavaşça kırmızıya dolar
  const bloodEl = document.createElement("div");
  bloodEl.id = "yanlis-blood-overlay";
  document.body.appendChild(bloodEl);
  // Ses
  if (window.playGameOver) playGameOver();
  Haptics.gameOver();
  setTimeout(() => {
    bloodEl.remove();
    deathCharacterKey = "easter-yanlis";
    triggerGameOver(window.LANG === 'en' ? "That 'wrong room' story is over. They learned who he was — and who you are." : "O 'yanlış oda' hikayesi sona erdi. Kimliğini öğrendiler — ve seni de.", "yanlis_oda");
  }, 2200);
}

// ── Padişah Ziyareti — bizzat gelip konuşur, reddedince ölürsün ──
let _padisahZiyaretiNext = 100; // ilk ziyaret ~yıl 4
let _padisahZiyaretiCount = 0;

const PADISAH_ZIYARET_TEXTS = [
  { text: "Sadrazam. Seninle yüz yüze konuşmak istedim. Osmanlı'ya olan bağlılığın sürecek mi?", evet: "Canım ve kanım Devlet'e feda, Hünkarım.", hayir_trigger: true },
  { text: "Divan'dan haberler geldi. Seni doğrudan sormak istedim — bana sadık mısın?", evet: "Sadakatimden şüphe etmeyin Padişahım.", hayir_trigger: true },
  { text: "Vezirler hakkında söylentiler dolaşıyor. Sen bu söylentilerin dışında mısın, Sadrazam?", evet: "Evet Efendim, her zaman hizmetinizdeyim.", hayir_trigger: true },
  { text: "Bu gece sarayda kalmam gerekiyordu. Seninle oturup düşündüm. Seçimlerinden memnun musun?", evet: "Her kararım Devlet'in hayrınadır, Sultanım.", hayir_trigger: true },
  { text: "Topkapı'nın duvarları çok şey duyar. Ve ben çok şey bilirim. Anlıyor musun beni, Sadrazam?", evet: "Her zaman anlıyorum Efendim. Emrinizdeyim.", hayir_trigger: true },
];

function tryPadisahZiyareti() {
  if (isGameOver) return;
  if (cardsPlayed < _padisahZiyaretiNext) return;
  if (year < 3) return; // İlk 3 yıl gelmesin
  if (cardsPlayed % CARDS_PER_YEAR < 3) return; // Yıl Sonu'nun hemen ardından değil
  _padisahZiyaretiNext = cardsPlayed + Math.round(90 * (0.75 + Math.random() * 0.5));
  _padisahZiyaretiCount++;
  showPadisahZiyareti();
}

function showPadisahZiyareti() {
  renderKnotVisual(null); // dealNext'ten geçmiyor — önceki birleşik görünüm kalmasın
  _hideInvestigateBtn();
  _hideEasterChoices();
  _setCardChips(null);
  document.getElementById("soothe-chip")?.remove();
  const _isENpv = window.LANG === 'en';
  const _pvPool = (_isENpv && window.EN_PADISAH_ZIYARET_TEXTS) ? window.EN_PADISAH_ZIYARET_TEXTS : PADISAH_ZIYARET_TEXTS;
  const data = _pvPool[Math.floor(Math.random() * _pvPool.length)];

  hideNegotiationPanel();
  Haptics.crisisCard();
  if (window.playLetterArrival) playLetterArrival();

  // Normal kart boyutunda göster — sultan görseli tam ekran
  cardImage.removeAttribute("src");
  cardImage.style.visibility = "hidden";
  const preload = new Image();
  preload.onload = () => { cardImage.src = "assets/characters/1-sultan.jpg"; cardImage.style.visibility = ""; };
  preload.onerror = () => { cardImage.style.visibility = "hidden"; };
  preload.src = "assets/characters/1-sultan.jpg";

  charName.textContent = _isENpv ? "My Sultan" : "Padişahım";
  cardText.textContent = data.text;
  choiceLeft.textContent  = _isENpv ? "Refuse" : "Reddet";
  choiceRight.textContent = _isENpv ? "I Pledge Loyalty" : "Biat Et";
  choiceLeft.style.opacity  = "0";
  choiceRight.style.opacity = "0";
  overlayL.style.opacity = "0";
  overlayR.style.opacity = "0";
  card.classList.remove("letter-card", "pargali-ghost");
  // Bu kartın tek geçerli girdisi aşağıdaki "easter-action-btn" — sağa/sola
  // kaydırarak da tamamlanabiliyordu (character "1-sultan" değil, onStart'taki
  // swipe engeli buna uygulanmıyor), bu yüzden kazara swipe'ı bilerek engelliyoruz.
  card.classList.add("no-swipe");

  // Kart tipini özel olarak işaretle — decide() bu tipi yakalar
  currentCard = { type: "padisah_ziyaret", character: "padisah-ziyaret", _data: data };
  deathCharacterKey = "1-sultan";

  // Onay butonu
  let easterBtn = document.getElementById("easter-action-btn");
  if (!easterBtn) {
    easterBtn = document.createElement("button");
    easterBtn.id = "easter-action-btn";
    document.getElementById("card-bottom").appendChild(easterBtn);
  }
  easterBtn.textContent = data.evet;
  easterBtn.className = "easter-btn padisah-ziyaret" + (String(data.evet || "").length > 22 ? " long" : "");
  easterBtn.classList.remove("hidden");
  easterBtn.onclick = () => {
    if (maybeShowFunnyConfirmEasterEgg(() => {
      easterBtn.classList.add("hidden");
      flyOff("right");
    })) return;
    easterBtn.classList.add("hidden");
    flyOff("right");
  };

  const invBtn = document.getElementById("investigate-btn");
  if (invBtn) invBtn.classList.add("hidden");

  animateCardIn();
}

// ── Sultan Olay Kartı ─────────────────────────────────────────────
// Kartın kendi gerçek metni/seçenekleri gösterilir; karar normal decide()
// akışından geçer (etkiler, flag'ler, zincirler, eyalet etkisi vs. diğer
// tüm kartlarla aynı mekanizmayı kullanır).
function showSultanEventCard(c) {
  hideNegotiationPanel();
  Haptics.letterArrival();
  if (window.playLetterArrival) playLetterArrival();

  const isEN = window.LANG === 'en';
  const text      = (isEN && c.text_en)       ? c.text_en       : (c.text || "");
  const leftText  = (isEN && c.left_text_en)  ? c.left_text_en  : (c.left_text || "");
  const rightText = (isEN && c.right_text_en) ? c.right_text_en : (c.right_text || "");
  const title     = (isEN && c.character_name_en) ? c.character_name_en : (c.character_name || "Sultan");

  const overlay = document.createElement("div");
  overlay.id = "sultan-event-overlay";
  overlay.innerHTML = `
    <div id="sultan-event-box">
      <div id="sultan-event-label">${isEN ? 'MESSAGE FROM THE SULTAN' : "SULTAN'DAN HABER"}</div>
      <img id="sultan-event-img" src="assets/characters/1-sultan.jpg" alt="Sultan">
      <div id="sultan-event-title">${title}</div>
      <div id="sultan-event-divider"></div>
      <div id="sultan-event-text">${text}</div>
      <div id="sultan-event-choices">
        <button id="sultan-event-left">${leftText}</button>
        <button id="sultan-event-right">${rightText}</button>
      </div>
    </div>`;

  document.body.appendChild(overlay);

  const box = document.getElementById("sultan-event-box");
  let fired = false;

  const doChoice = (dir) => {
    if (fired) return; fired = true;
    box.style.transition = "transform 0.3s ease, opacity 0.3s ease";
    box.style.transform = dir === "right" ? "translateX(120%) rotate(12deg)" : "translateX(-120%) rotate(-12deg)";
    box.style.opacity = "0";
    setTimeout(() => {
      overlay.remove();
      applyProvinceEffect(c, dir); // eyalet etkisi (önceki davranışla aynı kapsam: sultan kararları)
      decide(dir);
    }, 320);
  };

  document.getElementById("sultan-event-left").onclick  = () => doChoice("left");
  document.getElementById("sultan-event-right").onclick = () => doChoice("right");

  // Klavye ok tuşu desteği (keydown handler zaten bunları arıyor)
  window._sultanAccept = () => doChoice("right");
  window._sultanReject = () => doChoice("left");
}

// ── Mektup Kartı ─────────────────────────────────────────────────
function showLetterCard(c) {
  Haptics.letterArrival();
  hideNegotiationPanel();

  const key = c.character || "";
  cardImage.src = "assets/characters/" + encodeURIComponent(key + ".jpg");
  cardImage.onerror = () => { cardImage.src = ""; };

  const _enL = window.LANG === 'en'; // 5 Ekim 2026: mektuplar EN'de de Türkçe görünüyordu (1.5.0'dan beri)
  charName.textContent = (_enL && c.character_name_en) || c.character_name || "Sultan";
  cardText.textContent = (_enL && c.text_en) || c.text || "";
  choiceLeft.textContent  = "";
  choiceRight.textContent = "";
  choiceLeft.style.opacity  = "0";
  choiceRight.style.opacity = "0";
  overlayL.style.opacity = "0";
  overlayR.style.opacity = "0";

  card.classList.add("letter-card");

  const btn = document.getElementById("investigate-btn");
  if (btn) btn.classList.add("hidden");

  if (window.playLetterArrival) playLetterArrival();

  card.classList.add("no-swipe");
  animateCardIn();

  // DEVAM butonu göster
  // NOT: bu fonksiyon az önce hideNegotiationPanel() çağırdı, o da bu butona
  // inline style="display:none" uyguluyor — sadece "hidden" class'ını kaldırmak
  // yetmez, inline stili de temizlemek gerekiyor yoksa buton hiç görünmez.
  const devamBtn = document.getElementById("letter-devam-btn");
  if (devamBtn) {
    devamBtn.classList.remove("hidden");
    devamBtn.style.display = "";
    devamBtn.textContent = _enL ? "CONTINUE →" : "DEVAM →";
  }

  window._letterDevamCard = c;

  // Ekrana herhangi bir yere dokunmak da geçiyor (iOS güvenilir yöntem)
  const tapAnywhere = (e) => {
    if (e.target.id === "letter-devam-btn") return; // buton zaten handle ediyor
    clearLetterTapHandler();
    handleLetterDevam();
  };
  window._letterTapHandler = tapAnywhere;
  // 600ms sonra aktif et (animasyon bitsin, yanlışlıkla kapanmasın)
  setTimeout(() => {
    document.getElementById("game")?.addEventListener("touchend", tapAnywhere, { once: true, passive: true });
  }, 600);
}

function clearLetterTapHandler() {
  if (window._letterTapHandler) {
    document.getElementById("game")?.removeEventListener("touchend", window._letterTapHandler);
    window._letterTapHandler = null;
  }
}

function handleLetterDevam(_skipEasterEgg) {
  clearLetterTapHandler();
  if (!_skipEasterEgg && maybeShowFunnyConfirmEasterEgg(() => handleLetterDevam(true))) return;
  const devamBtn = document.getElementById("letter-devam-btn");
  if (devamBtn) devamBtn.classList.add("hidden");

  const c = window._letterDevamCard;
  card.classList.remove("letter-card", "negot-card");
  card.classList.remove("no-swipe");

  if (c) {
    // Stat efektleri (mektup etkileri artık gerçek stat'ları etkiliyor)
    const effects = { ...(c.right_effects || {}) };
    delete effects.sultanSabir; // sultansabir ayrı işleniyor
    if (Object.keys(effects).length > 0) applyEffects(effects);

    // Sultan sabır etkisi
    if (c.right_effects && c.right_effects.sultanSabir) {
      sultanSabir = Math.min(100, Math.max(0, sultanSabir + c.right_effects.sultanSabir));
    }
    for (const f of (c.right_flags_set || [])) activeFlags[f] = true;
    receivedLetters++; // "Sultan'dan Haber" / "Tüm Mektuplar" başarımları için

    if (!isGameOver && !isPaywalled) {
      cardsPlayed++;
      advanceHicriMonth();
      if (cardsPlayed % CARDS_PER_YEAR === 0) advanceYear();
      if (!isGameOver && !isPaywalled) setTimeout(dealNext, 150);
    }
  }
  window._letterDevamCard = null;
}

// ── Müzakere ─────────────────────────────────────────────────────
function showNegotiationCard(c) {
  const key = c.character || "";
  cardImage.src = "assets/characters/" + encodeURIComponent(key + ".jpg");
  cardImage.onerror = () => { cardImage.src = ""; };
  const _enNg = window.LANG === 'en'; // müzakere kartı EN'de de Türkçe yazıyordu (6 Ekim 2026)
  charName.textContent = (_enNg && c.character_name_en) || c.character_name || "";
  cardText.textContent = (_enNg && c.text_en) || c.text || "";
  choiceLeft.style.opacity  = "0";
  choiceRight.style.opacity = "0";
  overlayL.style.opacity = "0";
  overlayR.style.opacity = "0";

  card.classList.remove("letter-card", "negot-card");
  card.classList.add("negot-card"); // S6: portre küçülür, 3 seçenek + eşya kutuları ekranda kalır
  const btn = document.getElementById("investigate-btn");
  if (btn) btn.classList.add("hidden");

  card.classList.add("no-swipe");
  animateCardIn();

  const panel = document.getElementById("negotiation-panel");
  const optList = document.getElementById("negotiation-options");
  optList.innerHTML = "";
  c.negotiation_options.forEach(opt => {
    const btn = document.createElement("button");
    btn.className = "negot-btn";
    btn.textContent = (_enNg && opt.label_en) || opt.label;
    btn.style.cssText += ";cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;";

    btn.onclick = () => {
      if (btn.dataset.used) return;
      btn.dataset.used = "1";
      if (window.playButtonTap) playButtonTap();
      Haptics.tap();
      for (const f of (opt.flags_set || [])) activeFlags[f] = true;
      applyEffects(opt.effects || {});
      card.classList.remove("no-swipe");
      hideNegotiationPanel();
      if (!isGameOver && !isPaywalled) {
        cardsPlayed++;
        advanceHicriMonth();
        if (cardsPlayed % CARDS_PER_YEAR === 0) advanceYear();
        if (!isGameOver && !isPaywalled) setTimeout(dealNext, 150);
      }
    };
    optList.appendChild(btn);
  });
  panel.classList.remove("hidden");
  cardChoices.style.display = "none";

  // Hide devam button if visible
  const devamBtn = document.getElementById("letter-devam-btn");
  if (devamBtn) devamBtn.style.display = "none";
}

function hideNegotiationPanel() {
  if (negotiationPanel) negotiationPanel.classList.add("hidden");
  if (cardChoices) cardChoices.style.display = "";
  const devamBtn = document.getElementById("letter-devam-btn");
  if (devamBtn) devamBtn.style.display = "none";
}

function showChanceCard(c) {
  document.getElementById("card-choices").style.display = "none";
  const panel = document.getElementById("chance-panel");
  if (panel) panel.classList.remove("hidden");

  const coin = document.getElementById("chance-coin");
  if (!coin) return;
  coin.classList.remove("spinning", "sealed");
  coin.style.setProperty("--coin-end", "1800deg");
  const en = window.LANG === 'en';
  // R1-A: "Kadere bırak %50" / "Kader Mührü %100 · 2 akçe" (paraya dokunmak = kadere bırak, eskisi gibi)
  let row = document.getElementById("kader-row");
  if (!row && panel) { row = document.createElement("div"); row.id = "kader-row"; panel.appendChild(row); }
  const renderRow = () => {
    if (!row) return;
    const can = _kaderAvailable();
    row.innerHTML = `<button type="button" class="kd-free">${en ? "LEAVE IT TO FATE" : "KADERE BIRAK"}<small>%50</small></button>` +
      (AKCE_SYSTEM_ENABLED ? `<button type="button" class="kd-seal"${can ? "" : " disabled"}>${can ? `${en ? "SEAL OF FATE" : "KADER MÜHRÜ"}<small>%100 · ${KADER_COST_CHANCE} ${AKCE_COIN_SVG}</small>` : `${en ? "SEAL OF FATE" : "KADER MÜHRÜ"}<small>${en ? "used this year" : "bu yıl kullanıldı"}</small>`}</button>` : "");
    row.querySelector(".kd-free").onclick = () => flip(false);
    const sb = row.querySelector(".kd-seal");
    if (sb) sb.onclick = () => {
      if (coin.classList.contains("spinning") || !_kaderAvailable()) return;
      if (getAkceBalance() < KADER_COST_CHANCE) { redirectToAkcePurchase(() => { if (panel && !panel.classList.contains("hidden") && !coin.classList.contains("spinning")) renderRow(); }); return; }
      if (!_kaderPay(KADER_COST_CHANCE, "chance")) { renderRow(); return; }
      flip(true);
    };
  };
  renderRow();

  const flip = (sealed) => {
    if (coin.classList.contains("spinning")) return;
    const win = sealed ? true : Math.random() < 0.5;
    coin.style.setProperty("--coin-end", win ? "1800deg" : "1980deg");
    coin.classList.add("spinning");
    if (sealed) coin.classList.add("sealed");
    row?.querySelectorAll("button").forEach(b => b.disabled = true);
    Haptics.coinSpin();

    if (window.playSwipeRight && win) playSwipeRight();
    if (window.playSwipeLeft && !win) playSwipeLeft();

    setTimeout(() => {
      if (panel) panel.classList.add("hidden");
      document.getElementById("card-choices").style.display = "";
      coin.classList.remove("spinning", "sealed");
      coin.onclick = null;
      card.classList.remove("no-swipe");

      if (win) Haptics.chanceWin();
      else Haptics.chanceLose();

      // 8 Ekim 2026: şans kartı decide()'dan geçmediği için bu sayaçlar HİÇ artmıyordu
      // (Kader Sınavı / Şans Tanrısı başarımları alınamıyordu). Mühürlü zafer seriyi ne büyütür ne bozar.
      if (sealed) _paidDone();
      chanceCardsPlayed++;
      if (!sealed) chanceStreak = win ? (chanceStreak || 0) + 1 : 0;
      if (c.character) seenCharacters.add(c.character);

      const effects = win ? (c.chance_win_effects || {}) : (c.chance_lose_effects || {});
      const flags = win ? (c.chance_win_flags || []) : (c.chance_lose_flags || []);
      for (const f of flags) activeFlags[f] = true;
      applyEffects(effects);
      if (!isGameOver && !isPaywalled) {
        cardsPlayed++;
        advanceHicriMonth();
        if (cardsPlayed % CARDS_PER_YEAR === 0) advanceYear();
        if (!isGameOver && !isPaywalled) setTimeout(dealNext, 200);
      }
    }, 1100);
  };
  coin.onclick = () => flip(false);
}

// ── Stats ─────────────────────────────────────────────────────────
function updatePortraitExpression() {
  const img = document.getElementById("card-image");
  if (!img) return;
  const vals = Object.values(stats);
  const hasDanger  = vals.some(v => v <= 20);
  const hasExcess  = vals.some(v => v >= 80);
  const isBlessed  = vals.every(v => v >= 45 && v <= 72);
  img.classList.remove("state-danger","state-excess","state-blessed","state-normal");
  if (hasDanger)      img.classList.add("state-danger");
  else if (hasExcess) img.classList.add("state-excess");
  else if (isBlessed) img.classList.add("state-blessed");
  else                img.classList.add("state-normal");
}

function updateHealthUI() {
  const hfill = document.getElementById("health-fill-h");
  const hval  = document.getElementById("health-val");
  const hicon = document.getElementById("health-icon-svg");
  if (!hfill) return;
  const h = Math.round(Math.max(0, Math.min(100, sadrazamHealth)));
  hfill.style.width = h + "%";
  let cls = "";
  let iconColor = "rgba(39,174,96,0.7)";
  if (h <= 20)      { cls = "danger"; iconColor = "rgba(192,57,43,0.9)"; }
  else if (h <= 40) { cls = "warn";   iconColor = "rgba(230,126,34,0.85)"; }
  hfill.className = cls;
  if (hicon) hicon.style.color = iconColor;
  if (hval) hval.textContent = h;
}

// Yıl sonunda o yılki yönetim kalitesine göre TEK bir sağlık düşüşü uygulanır
// (eskiden her kartta ayrı ayrı ±1 uygulanıyordu — bu, tek kötü bir seri
// yüzünden sağlığın "aniden" çökmüş gibi hissettiriyordu). 4 ana gücün 50
// merkeze olan ORTALAMA uzaklığı o yılın dengesini ölçer; 90 başlangıç
// sağlığıyla normal zorlukta: iyi yönetim ~56 yıl, ortalama ~13 yıl, kötü
// yönetim ~5-6 yıl yaşam sağlar (kasıtlı olarak sınırlı — mükemmel denge
// bile sonsuza kadar hayatta kalmayı sağlamaz).
function governanceHealthYearDelta() {
  const keys = ["saray", "yeniçeri", "ulema", "hazine"];
  const avgExtreme = keys.reduce((sum, k) => sum + Math.abs((stats[k] ?? 50) - 50), 0) / keys.length;
  let d = avgExtreme <= 12 ? -1.6 : avgExtreme <= 25 ? -7 : -16; // iyi / ortalama / kötü yönetim
  // Kış Gecesi Divan avantajı (13 Kasım 2026): kışın (mevsim 0) yıl sonu sağlık düşüşü %15 yumuşar.
  if (_odaSel() === "kis" && getCurrentSeason() === 0) d *= 0.85;
  return d;
}

function changeHealth(delta) {
  sadrazamHealth = Math.max(0, Math.min(100, sadrazamHealth + delta));
  updateHealthUI();
  if (sadrazamHealth <= 0 && !isGameOver) {
    const isEN = window.LANG === 'en';
    triggerGameOver(isEN
      ? "Your body could bear no more. You died of exhaustion."
      : "Bedeniniz artık dayanamadı. Yorgunluktan hayatını kaybettiniz.", "saglik");
  }
}

// ── FX-B Barda hayalet dilim (13 Aralık 2026) ──
// decide() başında güçlerin anlık görüntüsü alınır; sonraki 1,2 sn içindeki updateStatUI çağrıları eski→yeni arasını
// taralı dilimle (artış yeşil, düşüş kırmızı) gösterir, dolgu 0,35 sn gecikmeyle kayar. Yalnız görüntü — oyun durumuna dokunmaz.
let _fxSnap = null, _fxUntil = 0;
function _fxArm() {
  _fxSnap = { saray: stats.saray, "yeniçeri": stats["yeniçeri"], ulema: stats.ulema, hazine: stats.hazine };
  _fxUntil = Date.now() + 1200;
}
function _fxGhost(fill, key, val) {
  const tr = fill.parentElement; if (!tr) return false;
  let g = tr.querySelector(".fx-ghost");
  const live = _fxSnap && Date.now() < _fxUntil && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const from = live ? _fxSnap[key] : null, d = live && typeof from === "number" ? Math.round(val) - Math.round(from) : 0;
  if (!d) { if (g && !live) g.remove(); return false; }
  if (!g) { g = document.createElement("i"); g.className = "fx-ghost"; g.setAttribute("aria-hidden", "true"); tr.appendChild(g); }
  const lo = Math.max(0, Math.min(from, val)), hi = Math.min(100, Math.max(from, val));
  g.style.left = lo + "%"; g.style.width = Math.max(2, hi - lo) + "%";
  g.classList.toggle("p", d > 0); g.classList.toggle("m", d < 0);
  g.classList.remove("out"); void g.offsetWidth; g.classList.add("on");
  clearTimeout(g._t); g._t = setTimeout(() => { g.classList.add("out"); g._t = setTimeout(() => g.remove(), 450); }, 1050);
  return true;
}

function updateStatUI() {
  const map = { saray: "saray", "yeniçeri": "yeniceri", ulema: "ulema", hazine: "hazine" };
  let anyDanger = false;
  for (const [key, id] of Object.entries(map)) {
    const val = stats[key];
    const fill = document.getElementById("fill-" + id);
    if (!fill) continue;
    let fxOn = false; try { fxOn = _fxGhost(fill, key, val); } catch (e) {}
    fill.style.transitionDelay = fxOn ? "0.35s" : "";
    fill.style.width = val + "%";
    if (val <= 15)       fill.className = "stat-fill danger";
    else if (val >= 80)  fill.className = "stat-fill success";
    else if (val <= 30 || val >= 68) fill.className = "stat-fill warn";
    else                 fill.className = "stat-fill";
    if (val <= 15 || val >= 80) anyDanger = true;
    try { fill.closest(".stat")?.classList.toggle("boostable", _boostOpen(key)); } catch (e) {} // G-A: dokun → takviye
  }
  try { _statNums(); } catch (e) {} // SD-D Ayrıntılı: barlarda sayı
  _updateCrisisPulse();
  updateHealthUI();

  // Danger pulse
  if (anyDanger && !dangerPulseActive) {
    dangerPulseActive = true;
    if (window.startDangerPulse) startDangerPulse();
  Haptics.statDanger();
  } else if (!anyDanger && dangerPulseActive) {
    dangerPulseActive = false;
    if (window.stopDangerPulse) stopDangerPulse();
  }
  updatePortraitExpression();
}

// ── Kriz nabzı (3 Ekim 2026) ──
// Bir güç ≤15 ya da ≥85 olunca ekran kenarlarında kızıl, kalp ritminde nabız ve o
// barda titreme. Sadece görüntü: #crisis-vignette pointer-events:none, #game içinde
// (oyun ekranı gizlenince o da gizlenir). Hareketi azalt açıkken CSS animasyonu durur.
const CRISIS_LOW = 15, CRISIS_HIGH = 85;
function _updateCrisisPulse() {
  const game = document.getElementById("game");
  if (!game) return;
  let v = document.getElementById("crisis-vignette");
  if (!v) { v = document.createElement("div"); v.id = "crisis-vignette"; v.setAttribute("aria-hidden", "true"); game.appendChild(v); }
  const map = { saray: "saray", "yeniçeri": "yeniceri", ulema: "ulema", hazine: "hazine" };
  let n = 0;
  for (const [key, id] of Object.entries(map)) {
    const crit = !isGameOver && (stats[key] <= CRISIS_LOW || stats[key] >= CRISIS_HIGH);
    if (crit) n++;
    document.querySelector(`.stat[data-stat="${id}"] .stat-track`)?.classList.toggle("crisis-shake", crit);
  }
  game.classList.toggle("crisis-on", n > 0);
  game.classList.toggle("crisis-2", n > 1);
  _updateDivanBg(game);
}

// ── Yaşayan Divan: tek resim, üç ışık (4 Ekim 2026, kullanıcı seçimi C:2) ──
// Kartın arkasında önceden bulanıklaştırılmış, karartılmış Divan salonu (assets/divan-bg.jpg;
// canlı CSS blur YOK — kaydırmada her karede yeniden bulanıklaştırma eski cihazı yorar).
// Durum değişince sadece ışık katmanları değişir: Sakin (hepsi 25–75), Gergin (biri dışında),
// Kriz (biri ≤15 ya da ≥85; kriz nabzıyla aynı eşik). Mevsim Efekti kapalıyken de durur (statik).
function _updateDivanBg(game) {
  let bg = document.getElementById("divan-bg");
  if (!bg) {
    bg = document.createElement("div"); bg.id = "divan-bg"; bg.setAttribute("aria-hidden", "true");
    bg.innerHTML = '<i class="db-calm"></i><i class="db-tense"></i><i class="db-crisis"></i>';
    game.insertBefore(bg, game.firstChild);
    try { _applyOda(); } catch (e) {} // F-A
  }
  const vals = Object.values(stats);
  const crisis = !isGameOver && vals.some(v => v <= CRISIS_LOW || v >= CRISIS_HIGH);
  const tense = !crisis && vals.some(v => v < 25 || v > 75);
  bg.dataset.mode = crisis ? "crisis" : tense ? "tense" : "calm";
}

// ── Titreyen etki bölgesi (3 Ekim 2026) ──
// Kart sürüklenirken, o seçeneğin dokunacağı barlarda bir ışık bandı titrer: genişlik
// etkinin büyüklüğü, konum barın şimdiki değeri. Artı mı eksi mi GÖSTERMEZ.
// Sadece normal karar kartlarında; Deneyimli Mod açıkken (sayılar zaten görünür) yok.
function _effectShimmer(side) {
  const map = { saray: "saray", "yeniçeri": "yeniceri", ulema: "ulema", hazine: "hazine" };
  const fx = (side && currentCard && !currentCard.type && currentCard.character !== "1-sultan" && !window.previewMode)
    ? (currentCard[side + "_effects"] || null) : null;
  for (const [key, id] of Object.entries(map)) {
    const track = document.querySelector(`.stat[data-stat="${id}"] .stat-track`);
    if (!track) continue;
    let sh = track.querySelector(".stat-shim");
    const v = fx ? Math.abs(fx[key] || 0) : 0;
    if (!v) { if (sh) sh.classList.remove("on"); continue; }
    if (!sh) { sh = document.createElement("span"); sh.className = "stat-shim"; track.appendChild(sh); }
    const w = Math.max(8, Math.min(32, v * 2.2)), cur = Math.max(0, Math.min(100, stats[key] ?? 50));
    sh.style.width = w + "%";
    sh.style.left = Math.max(0, Math.min(100 - w, cur - w / 2)) + "%";
    sh.classList.add("on");
  }
}

// ── Zamanlı kriz kartı / fitil (3 Ekim 2026) ──
// Kriz kartlarından biri (yılda en fazla 1) süreli gelir: kartın çerçevesi fitil gibi
// yanarak kısalır. Süre dolarsa "KARARSIZ" mührü basılır, kart sola gider ama sol
// seçeneğin bayrak/zincirleri DEĞİL, iki seçeneğin olumsuzlarının yarısı işler.
// Uygulama arka plandayken ya da bir pencere açıkken süre durur. Ayarlar: Normal/Yavaş/Kapalı.
const TIMED_BASE_MS = 8000;
const TIMED_DIFF = { kolay: 1.5, normal: 1, zor: 0.75, zor_asc1: 0.75 };
let _timedUsedYear = 0;
let _fuse = null; // { card, total, left, last, raf, svg }
function _timedSetting() { try { return localStorage.getItem('sadrazam_timed') || 'normal'; } catch (e) { return 'normal'; } }
function _isCrisisCard(c) { return !!c && !c.type && c.character !== "1-sultan" && !c.knot_of && (c.is_crisis || c.category === "crisis"); }
function _timeoutEffects(c) {
  const out = {}; let any = false;
  ["saray", "yeniçeri", "ulema", "hazine"].forEach(k => {
    const v = Math.round((Math.min(0, (c.left_effects || {})[k] || 0) + Math.min(0, (c.right_effects || {})[k] || 0)) / 2);
    if (v) { out[k] = v; any = true; }
  });
  if (!any) out.saray = -4; // iki seçenek de bedelsizse kararsızlığın bedeli Saray'dan
  return out;
}
function _fusePaused() {
  if (document.hidden) return true;
  if (_settOv && _settOv.style.display === 'flex') return true;
  return !!document.querySelector("#katib-overlay, #item-confirm-popup, #empty-slot-tip, #game-menu-overlay, #item-unlock-overlay, #item-info-popup, #esya-dukkani-overlay, #akce-screen.visible, #second-chance-overlay, #ferman-overlay, #divan-overlay, #divan-oturumu, .info-panel-overlay, #rel-rescue-overlay, #yil-sonu, #ending-overlay, #dip-summit, #coach-overlay, #oteki-ov");
}
function _maybeStartFuse(c) {
  _stopFuse();
  const mode = _timedSetting();
  if (_nuxLock("fuse")) return;
  if (mode === 'off' || !_isCrisisCard(c) || _timedUsedYear === year || isGameOver) return;
  if (cardsPlayed % CARDS_PER_YEAR === 0) return; // yeni yılın ilk kartı (Yıl Sonu'ndan hemen sonra) fitilsiz
  _timedUsedYear = year;
  const total = TIMED_BASE_MS * (TIMED_DIFF[difficultyId] || 1) * (mode === 'slow' ? 1.5 : 1) * _kumSaatiMul();
  const r = card.getBoundingClientRect();
  const w = Math.max(10, card.offsetWidth || r.width), h = Math.max(10, card.offsetHeight || r.height);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "card-fuse"; svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="11" fill="none" class="fz-rope"/><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="11" fill="none" class="fz-burn"/><circle r="5" class="fz-spark"/><circle r="11" class="fz-glow"/>`;
  card.appendChild(svg);
  const burn = svg.querySelector(".fz-burn"); let len = 0;
  try { len = burn.getTotalLength(); } catch (e) { len = 2 * (w + h); }
  burn.style.strokeDasharray = len; burn.style.strokeDashoffset = 0;
  _fuse = { card: c, total, left: total, last: performance.now(), raf: 0, svg, burn, len };
  card.classList.add("fuse-on");
  try { if (localStorage.getItem('sadrazam_timed_seen') !== '1') { localStorage.setItem('sadrazam_timed_seen', '1'); _showTimedTip(); } } catch (e) {}
  try { Haptics.crisisCard(); } catch (e) {}
  const tick = (now) => {
    if (!_fuse || currentCard !== _fuse.card || isGameOver) { _stopFuse(); return; }
    const dt = now - _fuse.last; _fuse.last = now;
    if (!_fusePaused() && !isAnimating) _fuse.left -= dt;
    const p = Math.max(0, Math.min(1, 1 - _fuse.left / _fuse.total));
    _fuse.burn.style.strokeDashoffset = String(-_fuse.len * p);
    try {
      const pt = _fuse.burn.getPointAtLength(_fuse.len * p);
      ["fz-spark", "fz-glow"].forEach(cl => { const e = _fuse.svg.querySelector("." + cl); e.setAttribute("cx", pt.x); e.setAttribute("cy", pt.y); });
    } catch (e) {}
    card.classList.toggle("fuse-late", _fuse.left < 3000);
    if (_fuse.left <= 0) { _fuseTimeout(); return; }
    _fuse.raf = requestAnimationFrame(tick);
  };
  _fuse.raf = requestAnimationFrame(tick);
}
function _stopFuse() {
  if (_fuse) cancelAnimationFrame(_fuse.raf);
  _fuse = null;
  document.getElementById("card-fuse")?.remove();
  card.classList.remove("fuse-on", "fuse-late");
}
function _fuseTimeout() {
  const c = _fuse && _fuse.card;
  _stopFuse();
  if (!c || currentCard !== c || isGameOver || isAnimating) return;
  if (isDragging) { isDragging = false; card.classList.remove("dragging"); }
  const en = window.LANG === 'en';
  const st = document.createElement("div");
  st.id = "fuse-stamp"; st.textContent = en ? "UNDECIDED" : "KARARSIZ";
  card.appendChild(st);
  requestAnimationFrame(() => st.classList.add("on"));
  try { Haptics.statNegative(); } catch (e) {}
  // Kararsızlık: sol seçenek gibi uçar ama hiçbir bayrak/zincir/eşya tetiklemez
  currentCard = { ...c, _timeout: true,
    left_effects: _timeoutEffects(c), left_flags_set: [], triggers_on_left: null, triggers_arc_on_left: null, grants_item_on_left: null,
    left_text: "Kararsız kaldınız", left_text_en: "You hesitated" };
  setTimeout(() => { st.remove(); if (!isGameOver && currentCard && currentCard._timeout) flyOff("left"); }, 900);
}
function _showTimedTip() {
  const en = window.LANG === 'en';
  const t = document.createElement("div");
  t.id = "timed-tip";
  t.textContent = en ? "Crisis! Decide before the fuse burns out." : "Kriz! Fitil bitmeden karar ver.";
  document.getElementById("game")?.appendChild(t);
  requestAnimationFrame(() => t.classList.add("on"));
  setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 500); }, 2600);
}

// ── Sefer: harita oku (3 Ekim 2026) ──
// Savaş sonucu kartı gelince önce imparatorluk haritasında İstanbul'dan batıdaki
// prensliğe bir ok çizilir, varınca ZAFER / HEZİMET damgası basılır. Sonucu zar
// (rollSavasSonucu) zaten belirledi; bu sadece gösterim. Dokununca ya da 3 sn sonra kapanır.
function _showSeferMap(result) {
  document.getElementById("sefer-overlay")?.remove();
  const en = window.LANG === 'en', win = result === "win";
  const ov = document.createElement("div");
  ov.id = "sefer-overlay";
  ov.innerHTML = `
    <div class="sf-frame">
      <div class="sf-map" style="background-image:url('assets/characters/harita-overlay.jpg')"></div>
      <svg class="sf-svg" viewBox="0 0 100 142" preserveAspectRatio="none" aria-hidden="true">
        <path class="sf-path" d="M48.4 54 C 40 45, 27 44, 18 48.5" pathLength="100"/>
        <circle class="sf-city" cx="48.4" cy="54" r="1.6"/>
        <path class="sf-head" d="M0 0 L-3.2 -1.8 L-3.2 1.8 Z"/>
      </svg>
      <div class="sf-label">${en ? "CAMPAIGN · THE WESTERN PRINCIPALITY" : "SEFER · BATIDAKİ PRENSLİK"}</div>
      <div class="sf-stamp ${win ? "win" : "loss"}">${win ? (en ? "VICTORY" : "ZAFER") : (en ? "DEFEAT" : "HEZİMET")}</div>
    </div>`;
  document.body.appendChild(ov);
  try { if (window.playEvent_savas) playEvent_savas(); } catch (e) {}
  const path = ov.querySelector(".sf-path"), head = ov.querySelector(".sf-head");
  const t0 = performance.now(), DUR = 1500;
  const step = (now) => {
    if (!ov.isConnected) return;
    const p = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - p, 3);
    path.style.strokeDashoffset = String(100 - 100 * e);
    try {
      const L = path.getTotalLength(), a = path.getPointAtLength(L * e), b = path.getPointAtLength(Math.max(0, L * e - 0.6));
      head.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI})`);
    } catch (err) {}
    if (p < 1) requestAnimationFrame(step);
    else { ov.querySelector(".sf-stamp").classList.add("on"); try { win ? Haptics.statPositive() : Haptics.statNegative(); } catch (err) {} }
  };
  requestAnimationFrame(() => { ov.classList.add("on"); requestAnimationFrame(step); });
  const close = () => { if (!ov.isConnected) return; ov.classList.remove("on"); setTimeout(() => ov.remove(), 350); };
  ov.addEventListener("click", close);
  setTimeout(close, 3200);
}

// ── Padişah Fermanı (3 Ekim 2026) ─────────────────────────────────────
// Her yılın başında Sultan 1 (5. yıldan sonra 2) talep verir; yıl sonunda bakılır.
// Getirildi: Sultan sabrı +12, Vezirler Defteri'ne 1 mühür, ömür boyu her 3 fermanda
// 1 akçe. Getirilmedi: sabır −12; üst üste 2 başarısızlıkta "Sultan'ın Gazabı" kartı.
// Kişi talepleri "hiçbir isteğini geri çevirme" biçiminde: karakter o yıl hiç gelmezse
// de yerine getirilmiş sayılır (yılda ~1 kez geldikleri için "2 kez kabul et" adil olmazdı).
// Yılda 1 kez 1 akçeyle ferman değiştirilebilir. Durum kayıtla saklanır.
const FERMAN_STATS = { saray: ["Saray", "the Palace"], "yeniçeri": ["Ordu", "the Army"], ulema: ["Ulema", "the Ulema"], hazine: ["Hazine", "the Treasury"] };
const FERMAN_PEOPLE = [
  { key: "5-valide-sultan", dir: "left",  tr: "Valide Sultan'ın hiçbir isteğini geri çevirme.", en: "Refuse none of the Valide Sultan's requests." },
  { key: "3-seyhulislam",   dir: "left",  tr: "Bu yıl Şeyhülislam'ı hiç kırma.", en: "Do not slight the Şeyhülislam this year." },
  { key: "2-yeniceri",      dir: "left",  tr: "Yeniçeri Ağası'nın hiçbir isteğini reddetme.", en: "Refuse none of the Janissary Commander's demands." },
  { key: "8-rakip-vezir",   dir: "right", tr: "Rakip Vezir'in hiçbir teklifini kabul etme.", en: "Accept none of the Rival Vizier's offers." },
  { key: "15-halk_temsilcisi", dir: "left", tr: "Halkın temsilcisini hiç geri çevirme.", en: "Never turn away the people's representative." },
];
const FERMAN_BANS = [
  { flag: "defterdar_borc_alındı", tr: "Bu yıl borç alma.", en: "Take no loans this year." },
  { flag: "savaş_başladı", tr: "Bu yıl savaş ilan etme.", en: "Declare no war this year." },
];
const FERMAN_INTROS = {
  kanuni: ["Sadrazamım, kanun herkese eşittir; senin işin onu yaşatmak. Bu yılın sonuna dek:", "My Grand Vizier, the law is equal for all; your task is to keep it alive. By the end of this year:"],
  yavuz:  ["Uzun söze gerek yok. Yıl bitmeden:", "No need for long words. Before the year is out:"],
  murad3: ["Sarayın huzuru bozulmasın, Sadrazam. Bu yıl içinde:", "Let the palace's peace remain unbroken, Grand Vizier. Within this year:"],
  murad4: ["Yasak yasaktır, Sadrazam. Gevşeklik görmek istemem. Bu yıl:", "A ban is a ban, Grand Vizier. I will not tolerate laxity. This year:"],
  ahmed3: ["Bahçe güzel, Sadrazam; ama çarşı da sakin kalsın. Bu yıl içinde:", "The garden is lovely, Grand Vizier; but let the bazaar stay calm too. Within this year:"],
};
let _ferman = null;        // { year, demands:[...], rerolls } (eski kayıtlarda rerolled: true/false)
const FERMAN_REROLLS_BASE = 2;  // 8 Ekim 2026: yılda 2 değiştirme hakkı (eskiden 1), her biri 1 akçe
// Kişisel Mühür avantajı (13 Kasım 2026): Klasik/Bronz/Baskı takılıyken Ferman değiştirme hakkı +1/yıl.
function FERMAN_REROLLS() { return FERMAN_REROLLS_BASE + (["klasik", "bronz", "baski"].includes(_muhurKey()) ? 1 : 0); }
const _fermanRerollsUsed = (f) => f ? (typeof f.rerolls === "number" ? f.rerolls : (f.rerolled ? 1 : 0)) : 0;
let _fermanStreak = 0;     // üst üste başarısızlık
let _fermanQueue = [];     // gösterilecek pencereler
let _fermanShowing = false;

function _fermanPick(yr) {
  if (_nuxDengeFerman()) return [{ t: "denge", Y: 30 }]; // Y3-A: Ferman ile Kayırma aynı şeyi öğretsin
  const ds = [], keys = Object.keys(FERMAN_STATS);
  const low = keys.slice().sort((a, b) => stats[a] - stats[b]).slice(0, 2);
  const k = low[Math.floor(Math.random() * low.length)];
  if (Math.random() < 0.6) {
    const X = Math.min(75, Math.max(45, Math.round((stats[k] + 8 + yr) / 5) * 5));
    ds.push({ t: "target", k, X });
  } else {
    const Y = Math.min(40, 25 + 5 * Math.floor((yr - 1) / 2));
    const kk = keys.filter(x => stats[x] > Y + 6);
    const pick = kk.length ? kk[Math.floor(Math.random() * kk.length)] : k;
    ds.push({ t: "keep", k: pick, Y, min: stats[pick] });
  }
  if (yr >= 5 || _fermanWatch) { // F2-A: bir önceki ferman tutmadıysa erken yıllarda da iki madde
    const opts = [];
    FERMAN_BANS.forEach((b, i) => { if (!activeFlags[b.flag]) opts.push({ t: "ban", i }); });
    FERMAN_PEOPLE.forEach((p, i) => opts.push({ t: "person", i, base: (characterMemory[p.key] || {})[p.dir] || 0 }));
    if (opts.length) ds.push(opts[Math.floor(Math.random() * opts.length)]);
  }
  return ds;
}
function _fermanNew(show) {
  if (isGameOver || !selectedSultan || _nuxLock("ferman")) return; // Y2-A: ilk ferman yeni oyuncuda 2. yılın başında
  _ferman = { year, demands: _fermanPick(year), rerolls: 0, noRr: _fermanNoReroll };
  _renderFermanChip();
  if (show) _fermanEnqueue({ kind: "new" });
}
function _fermanDemandOk(d) {
  if (d.t === "target") return stats[d.k] >= d.X;
  if (d.t === "keep") return Math.min(d.min, stats[d.k]) >= d.Y;
  if (d.t === "denge") return Object.keys(FERMAN_STATS).every(k => stats[k] >= d.Y);
  if (d.t === "ban") return !activeFlags[FERMAN_BANS[d.i].flag];
  if (d.t === "person") { const p = FERMAN_PEOPLE[d.i]; return (((characterMemory[p.key] || {})[p.dir]) || 0) === d.base; }
  return false;
}
function _fermanDemandText(d, en) {
  const L = en ? 1 : 0;
  if (d.t === "target") return en ? `Raise ${FERMAN_STATS[d.k][1]} to at least ${d.X} by year's end.` : `Yıl sonunda ${FERMAN_STATS[d.k][0]} en az ${d.X} olsun.`;
  if (d.t === "denge") return en ? `By year's end, let no power stand below ${d.Y}.` : `Yıl sonunda hiçbir güç ${d.Y}'un altında olmasın.`;
  if (d.t === "keep") return en ? `Do not let ${FERMAN_STATS[d.k][1]} fall below ${d.Y} all year.` : `${FERMAN_STATS[d.k][0]} yıl boyunca ${d.Y}'in altına düşmesin.`;
  if (d.t === "ban") return [FERMAN_BANS[d.i].tr, FERMAN_BANS[d.i].en][L];
  if (d.t === "person") return [FERMAN_PEOPLE[d.i].tr, FERMAN_PEOPLE[d.i].en][L];
  return "";
}
function _fermanProgress(d, en) {
  if (d.t === "target") return `${FERMAN_STATS[d.k][en ? 1 : 0].replace(/^the /, "")} ${Math.round(stats[d.k])}/${d.X}`;
  if (d.t === "keep") return `${FERMAN_STATS[d.k][en ? 1 : 0].replace(/^the /, "")} ≥${d.Y}`;
  if (d.t === "denge") return `${en ? "Lowest" : "En düşük"} ${Math.round(Math.min(...Object.keys(FERMAN_STATS).map(k => stats[k])))}/${d.Y}`;
  return _fermanDemandOk(d) ? (en ? "kept" : "tutuldu") : (en ? "broken" : "bozuldu");
}
// decide() sonunda: "koru" talepleri için yılın en düşük değeri
function _fermanTrack() {
  if (!_ferman) return;
  _ferman.demands.forEach(d => { if (d.t === "keep") d.min = Math.min(d.min, stats[d.k]); });
  _renderFermanChip();
}
// advanceYear() başında (paywall kontrollerinden ÖNCE): biten yılın fermanına bakılır
function _fermanCloseYear() {
  if (!_ferman || _ferman.year !== year || isGameOver) return;
  const ok = _ferman.demands.every(_fermanDemandOk);
  const en = window.LANG === 'en';
  _fermanTotalThisGame++;
  if (_endState) _endState.lastF.push(ok);
  let reward = "";
  let pen = 0;
  if (ok) {
    _fermanStreak = 0; _fermanWatch = false; _fermanNoReroll = false;
    sultanSabir = Math.min(100, sultanSabir + 12);
    const total = _defterAddFerman();
    reward = en ? "Sultan's patience +12 · 1 seal to the Ledger" : "Sultan'ın sabrı +12 · Deftere 1 mühür";
    if (total % 3 === 0) { addAkce(1); reward += en ? " · +1 akce" : " · +1 akçe"; }
  } else {
    // F2-A (8 Ekim 2026): kademeli gazap. 1.: sabır −12 + gelecek ferman iki maddeli; üst üste 2.: Gazap
    // kartı; 3. ve sonrası: "son uyarı" sabır −25 ve bir sonraki fermanda değiştirme hakkı yok.
    _fermanStreak++;
    pen = _fermanStreak >= 3 ? 25 : 12;
    sultanSabir = Math.max(0, sultanSabir - pen);
    _fermanWatch = true;
    reward = en ? `Sultan's patience −${pen} · next decree has two demands` : `Sultan'ın sabrı −${pen} · gelecek ferman iki maddeli`;
    if (_fermanStreak === 2) { forcedQueue.unshift(_getGazapCard()); reward += en ? " · The Sultan is enraged" : " · Sultan öfkeli"; }
    if (_fermanStreak >= 3) { _fermanNoReroll = true; reward += en ? " · Final warning: no change of decree" : " · Son uyarı: ferman değiştirilemez"; }
  }
  try { _nux5Once("sadrazam_nux5_ferman", en ? "YOUR FIRST DECREE IS ON RECORD" : "İLK FERMANIN KAYDA GEÇTİ"); } catch (e) {}
  _an("ferman_close", { ok: ok ? 1 : 0, streak: _fermanStreak, pen, year });
  if (_ysCur) _ysCur.ferman = { ok, reward, pen };
  else _fermanEnqueue({ kind: "result", ok, reward, pen, ferman: _ferman });
  _ferman = null;
  _renderFermanChip();
  if (!ok) checkSultanSabir();
}
// F2-D (8 Ekim 2026): Af arzuhali — ferman tutmadığında sabır kaybının yarısı geri gelir. 2 akçe,
// saltanat başına bir kez. Akçe yetmezse pencere gizlenip Market açılır, kapanınca geri gelir.
const FERMAN_AF_COST = 3;
function _fermanAfAvailable(fr) { return AKCE_SYSTEM_ENABLED && !!fr && !fr.ok && (fr.pen || 0) > 0 && !_fermanAfUsed && !isGameOver; }
function _fermanAfHTML(fr, en) {
  if (!_fermanAfAvailable(fr)) return "";
  return `<button type="button" class="fm-af">${en ? "Petition for pardon" : "Af arzuhali sun"} · ${en ? "patience" : "sabır"} +${Math.round(fr.pen / 2)} <span>(${FERMAN_AF_COST} ${AKCE_COIN_SVG} ${en ? "akce" : "akçe"})</span></button>`;
}
function _fermanAfBind(root, fr) {
  const b = root.querySelector(".fm-af"); if (!b) return;
  b.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (!_fermanAfAvailable(fr) || b.disabled) return;
    const en = window.LANG === 'en';
    if (getAkceBalance() < FERMAN_AF_COST) {
      root.style.display = "none"; // Market bu pencerenin altında kalmasın
      redirectToAkcePurchase(() => { root.style.display = ""; });
      return;
    }
    if (!spendAkce(FERMAN_AF_COST)) return;
    b.disabled = true;
    const back = Math.round(fr.pen / 2);
    _fermanAfUsed = true;
    sultanSabir = Math.min(100, sultanSabir + back);
    updateAkceUI(); try { updateStatUI(); } catch (e) {}
    try { saveGameState(); } catch (e) {}
    _an("ferman_af", { back, year });
    const ok = document.createElement("div"); ok.className = "fm-af-ok";
    ok.textContent = en ? `The Sultan accepted your petition · patience +${back}` : `Sultan arzuhalini kabul etti · sabır +${back}`;
    b.replaceWith(ok);
    try { Haptics.statPositive(); } catch (e) {}
  });
}
function _getGazapCard() {
  return { id: "sultan_gazabi_" + cardsPlayed, character: "1-sultan", character_name: "Sultan", character_name_en: "The Sultan",
    text: "İki yıldır fermanlarım yerde sürünüyor. Ya Divan'dan bir başını feda edersin ya da hazinem senin kesenden dolar.",
    text_en: "For two years my decrees have been trampled. Either you sacrifice a head from the Divan, or my treasury is filled from your own purse.",
    left_text: "Bir veziri feda et", left_text_en: "Sacrifice a vizier", right_text: "Kendi kesenden öde", right_text_en: "Pay from your purse",
    left_effects: { saray: 6, "yeniçeri": -8, ulema: -6, hazine: 0 }, right_effects: { saray: 4, "yeniçeri": 0, ulema: 0, hazine: -14 },
    left_flags_set: [], right_flags_set: [], required_flags: [], excluded_flags: [], weight: 1, category: "royal" };
}
let _fermanKickT = 0;
function _fermanKick(ms) { if (_fermanShowing || _fermanKickT) return; _fermanKickT = setTimeout(() => { _fermanKickT = 0; _fermanNext(); }, ms); }
function _fermanEnqueue(item) { _fermanQueue.push(item); _fermanKick(350); }
function _fermanNext() {
  if (_fermanShowing) return; // bir pencere açık: kapanınca kuyruk kendisi ilerler
  // 12 Aralık 2026: mektup DEVAM'ındaki şaka penceresi (1/40) açıkken sıradaki pencere (ör. Öteki Oda gecesi) üstüne
  // açılıyordu (t_ot'ta yakalandı). Kapanmasını bekle.
  if (_fermanQueue.length && document.getElementById("funny-confirm-overlay")) { _fermanKick(400); return; }
  const item = _fermanQueue.shift();
  if (!item) { _fermanShowing = false; return; }
  if (item.kind === "new" && (!_ferman || isGameOver)) { _fermanNext(); return; }
  _fermanShowing = true;
  const after = () => { _fermanShowing = false; _fermanKick(250); };
  if (item.kind === "ending") { _showEndingOverlay(item.id, after); return; }
  if (item.kind === "yearend") { if (item.skip || isGameOver) { _fermanShowing = false; _fermanNext(); return; } _showYearEnd(item, after); return; }
  if (item.kind === "summit") { if (isGameOver) { _fermanShowing = false; _fermanNext(); return; } _showDipSummit(item.k, after); return; }
  if (item.kind === "lutuf") { if (isGameOver) { _fermanShowing = false; _fermanNext(); return; } _showLutuf(after); return; }
  if (item.kind === "oteki") { // Öteki Oda: 4 yılda bir gece
    if (isGameOver || !window.OtekiOda) { _fermanShowing = false; _fermanNext(); return; }
    try { OtekiOda.show(after); } catch (e) { document.getElementById("oteki-ov")?.remove(); after(); }
    return;
  }
  if (item.kind === "call") { _fermanShowing = false; if (!isGameOver) item.fn(); _fermanNext(); return; }
  _showFermanOverlay(item, after);
}
const _TUGRA_SVG = `<svg class="fm-tugra" viewBox="0 0 98 62" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M58 58V8" stroke-width="2.4"/><path d="M66 58V4" stroke-width="2.4"/><path d="M74 58V10" stroke-width="2.4"/><path d="M58 18c10-4 14 4 16-4" stroke-width="1.4"/><path d="M50 50C20 58 4 40 18 28c12-10 34 2 28 16-6 12-32 6-24-8" stroke-width="2"/><path d="M48 46c-18 6-30-6-20-12 8-4 18 4 12 10" stroke-width="1.5"/><path d="M40 58h52c4 0 4-6-2-6" stroke-width="2"/><path d="M80 52c4-10 10-8 12-2" stroke-width="1.4"/></g><circle cx="84" cy="34" r="2" fill="currentColor"/></svg>`;
function _waxSeal(kind) {
  // İnce, düzensiz kenarlı mum mühür. ok: kızıl mum + altın halka + "صح" (sahh: Osmanlı kâtiplerinin onay işareti)
  // fail: kurumuş koyu mum, ortadan çatlak
  // (50,50) merkezli, sabit "damla" sapmalarıyla düzensiz mum kenarı
  const J = [3, -2, 4, 1, -3, 2, 5, -1, 2, -4, 3, 0, 4, -2, 1, 3, -3, 2, 0, 4, -1, 2, -2, 3];
  const P = J.map((j, i) => { const a = i / J.length * Math.PI * 2, r = 43 + j * 0.55; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; });
  const M = P.map((p, i) => { const q = P[(i + 1) % P.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
  const f1 = (n) => n.toFixed(1);
  const edge = `M${f1(M[0][0])} ${f1(M[0][1])} ` + P.map((_, i) => { const p = P[(i + 1) % P.length], m = M[(i + 1) % P.length]; return `Q${f1(p[0])} ${f1(p[1])} ${f1(m[0])} ${f1(m[1])}`; }).join(" ") + "Z";
  if (kind === "ok") return `<svg class="fm-wax ok" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="wxg" cx="38%" cy="32%"><stop offset="0" stop-color="#d4473a"/><stop offset=".7" stop-color="#8a1d12"/><stop offset="1" stop-color="#5e110a"/></radialGradient></defs><path d="${edge}" fill="url(#wxg)"/><circle cx="50" cy="50" r="30" fill="none" stroke="#e8c84a" stroke-width="1.6"/><circle cx="50" cy="50" r="26" fill="none" stroke="#e8c84a" stroke-width=".6" stroke-dasharray="1.5 2"/><text x="50" y="60" text-anchor="middle" font-size="30" fill="#f3d98a" font-family="'Geeza Pro','Noto Naskh Arabic','Amiri',serif">صح</text></svg>`;
  return `<svg class="fm-wax fail" viewBox="0 0 100 100" aria-hidden="true"><path d="${edge}" fill="#2b211c"/><circle cx="50" cy="50" r="30" fill="none" stroke="#6d5a48" stroke-width="1.4"/><path d="M50 8 44 30 54 44 46 60 52 74 48 94" fill="none" stroke="#0b0806" stroke-width="3" stroke-linejoin="round"/><path d="M54 44 66 50M46 60 34 64" stroke="#0b0806" stroke-width="1.6"/></svg>`;
}
function _showFermanOverlay(item, done) {
  const en = window.LANG === 'en';
  const f = item.ferman || _ferman;
  if (!f) { done(); return; }
  const FROM = { kanuni: ["KANUNÎ SULTAN SÜLEYMAN'DAN", "FROM SULEIMAN THE MAGNIFICENT"], yavuz: ["YAVUZ SULTAN SELİM'DEN", "FROM SELIM THE GRIM"], murad3: ["SULTAN III. MURAD'DAN", "FROM SULTAN MURAD III"], murad4: ["SULTAN IV. MURAD'DAN", "FROM SULTAN MURAD IV"], ahmed3: ["SULTAN III. AHMED'DEN", "FROM SULTAN AHMED III"] };
  const fromTxt = (FROM[selectedSultan?.id] || FROM.kanuni)[en ? 1 : 0];
  const intro = (FERMAN_INTROS[selectedSultan?.id] || FERMAN_INTROS.kanuni)[en ? 1 : 0];
  const list = f.demands.map((d, i) => `<li><b>${["I", "II"][i]}.</b><span>${_fermanDemandText(d, en)}</span>${item.kind !== "new" ? `<em class="${_fermanDemandOk(d) ? "y" : "n"}">${_fermanDemandOk(d) ? "✓" : "✗"}</em>` : ""}</li>`).join("");
  const ov = document.createElement("div");
  ov.id = "ferman-overlay";
  // IAP/ilk-2-yıl (5 Kasım 2026): oyuncunun hayatında gördüğü ilk 3 "yeni ferman" anı, oyunun kalbi
  // olduğunu erken fark etsin diye hafif ekstra bir parıltı alır — yalnız görsel, mekanik hiç değişmez.
  if (item.kind === "new") {
    let seen = 0; try { seen = parseInt(localStorage.getItem('sadrazam_ferman_seen') || '0', 10); } catch (e) {}
    if (seen < 3) ov.classList.add("fm-first");
    try { localStorage.setItem('sadrazam_ferman_seen', String(seen + 1)); } catch (e) {}
  }
  let body;
  if (item.kind === "result") {
    body = `<div class="fm-kick">${en ? `DECREE OF ${f.year}` : `${f.year}. YILIN FERMANI`}</div>
      <ul class="fm-list">${list}</ul>
      <div class="fm-verdict ${item.ok ? "ok" : "fail"}">${_waxSeal(item.ok ? "ok" : "fail")}
        <div class="fm-vtext">${item.ok ? (en ? "FULFILLED" : "YERİNE GETİRİLDİ") : (en ? "NOT FULFILLED" : "YERİNE GETİRİLMEDİ")}</div>
        <div class="fm-vsub">${item.reward}</div></div>
      ${_fermanAfHTML(item, en)}
      <button class="fm-btn" type="button">${en ? "CONTINUE" : "DEVAM"}</button>`;
  } else {
    const rrLeft = FERMAN_REROLLS() - _fermanRerollsUsed(f);
    const canReroll = item.kind === "new" && rrLeft > 0 && !f.noRr;
    const _tg = _tugraFor(selectedSultan && selectedSultan.id); // K2: gerçek tuğra, 6 Kasım'dan beri herkeste ücretsiz
    body = `${_tg ? `<span class="fm-tugra fm-tugra-img" style="-webkit-mask-image:url('${_tg}');mask-image:url('${_tg}')" aria-hidden="true"></span>` : _TUGRA_SVG}<div class="fm-from">${fromTxt}</div>
      <p class="fm-intro">${intro}</p>
      <ul class="fm-list">${list}</ul>
      <div class="fm-stakes"><div class="ok">${en ? "If fulfilled" : "Yerine gelirse"}<b>${en ? "Patience +12 · 1 seal" : "Sabır +12 · 1 mühür"}</b></div><div class="no">${en ? "If not" : "Gelmezse"}<b>${(() => { const pn = _fermanStreak >= 2 ? 25 : 12, gz = _fermanStreak === 1; return en ? `Patience −${pn}${gz ? " · Sultan's wrath" : ""}` : `Sabır −${pn}${gz ? " · Sultan'ın gazabı" : ""}`; })()}</b></div></div>
      ${item.kind === "view" ? `<div class="fm-prog">${f.demands.map(d => _fermanProgress(d, en)).join(" · ")}</div>` : ""}
      <button class="fm-btn" type="button">${item.kind === "view" ? (en ? "CLOSE" : "KAPAT") : (en ? "AS YOU COMMAND" : "BAŞ ÜSTÜNE")}</button>
      ${canReroll ? `<button class="fm-reroll" type="button">${en ? "Ask for another decree" : "Başka ferman iste"} <span class="fm-rr-cost">(1 ${AKCE_COIN_SVG} ${en ? "akce" : "akçe"})</span></button><div class="fm-rr-left">${en ? `${rrLeft} of ${FERMAN_REROLLS()} changes left this year · your akce balance: ${getAkceBalance()}` : `Bu yıl ${FERMAN_REROLLS()} hakkın ${rrLeft} tanesi kaldı · akçen: ${getAkceBalance()}`}</div><div class="fm-status"></div>` : ""}`;
  }
  ov.innerHTML = `<div class="fm-scroll ${item.kind}"><div class="fm-rod"></div><div class="fm-paper">${body}</div><div class="fm-rod"></div></div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  try { if (item.kind !== "view") (item.kind === "result" && !item.ok) ? Haptics.statNegative() : Haptics.letterArrival(); } catch (e) {}
  if (item.kind === "result") { setTimeout(() => ov.querySelector(".fm-verdict")?.classList.add("stamped"), 650); _fermanAfBind(ov, item); }
  const close = () => { ov.classList.remove("on"); setTimeout(() => { ov.remove(); done(); }, 320); };
  ov.querySelector(".fm-btn").onclick = () => {
    if (item.kind !== "new") { close(); return; }
    // Kişisel mühür: kabul ederken fermanın altına basılır (sade de dahil, 6 Kasım 2026'dan beri herkeste var)
    const st = document.createElement("div"); st.className = "fm-pseal"; st.innerHTML = _personalSealSVG();
    ov.querySelector(".fm-paper").appendChild(st);
    requestAnimationFrame(() => st.classList.add("on"));
    try { Haptics.cardPickup(); } catch (e) {}
    setTimeout(close, 750);
  };
  const rr = ov.querySelector(".fm-reroll");
  if (rr) rr.onclick = () => {
    const st = ov.querySelector(".fm-status");
    if (!spendAkce(1)) { if (st) st.textContent = en ? "Not enough akce." : "Akçe yetmiyor."; return; }
    updateAkceUI();
    _ferman = { year, demands: _fermanPick(year), rerolls: _fermanRerollsUsed(_ferman) + 1, noRr: false };
    _renderFermanChip();
    try { _nuxChecklistMark("reroll"); } catch (e) {}
    ov.remove(); _showFermanOverlay({ kind: "new" }, done);
  };
}
function _renderFermanChip() {
  const game = document.getElementById("game"); if (!game) return;
  let chip = document.getElementById("ferman-chip");
  if (!_ferman || isGameOver) { chip?.remove(); game.classList.remove("has-ferman"); _cpSync(); return; }
  if (!chip) {
    chip = document.createElement("button"); chip.id = "ferman-chip"; chip.type = "button";
    chip.addEventListener("click", () => { if (_ferman && !_fermanShowing) { _fermanShowing = true; _showFermanOverlay({ kind: "view" }, () => { _fermanShowing = false; _fermanKick(250); }); } });
    _cpRow().prepend(chip); // CP-B: rozet satırının ilk rozeti
  }
  const en = window.LANG === 'en', d = _ferman.demands;
  const allOk = d.every(_fermanDemandOk);
  let _ot = ""; try { _ot = window.OtekiOda ? OtekiOda.chipHTML() : ""; } catch (e) {} // Öteki Oda: bekleyen tuzak sayısı
  // CP-B (13 Aralık 2026): halkalı yuvarlak rozet "F" — halka ilk talebin ilerlemesi, altta anlık değer; dokununca ferman penceresi
  const d0 = d[0], ok0 = _fermanDemandOk(d0), low = () => Math.min(...Object.keys(FERMAN_STATS).map(k => stats[k]));
  const frac = d0.t === "target" ? stats[d0.k] / d0.X : d0.t === "keep" ? (ok0 ? 1 : 0) : d0.t === "denge" ? low() / d0.Y : (ok0 ? 1 : 0);
  const val = d0.t === "target" || d0.t === "keep" ? Math.round(stats[d0.k]) : d0.t === "denge" ? Math.round(low()) : (ok0 ? "✓" : "✗");
  chip.innerHTML = _cpBadge(en ? "D" : "F", frac, val, allOk ? "ok" : "") + (d.length > 1 ? `<i class="cp-2" title="+1"></i>` : "") + _ot;
  chip.setAttribute("aria-label", `${en ? "Decree" : "Ferman"}: ${_fermanProgress(d0, en)}${d.length > 1 ? " +1" : ""}`);
  game.classList.add("has-ferman");
  _cpSync();
}
// ── CP-B rozet satırı (13 Aralık 2026): Ferman (F/D), Dönem (D/E), Arz (A/P) başlığın altında tek sırada ──
function _cpRow() {
  let r = document.getElementById("cp-row");
  if (!r) {
    r = document.createElement("div"); r.id = "cp-row";
    const sub = document.getElementById("dynamic-subtitle"), game = document.getElementById("game");
    if (sub && sub.parentNode) sub.insertAdjacentElement("afterend", r); else if (game) game.appendChild(r);
  }
  return r;
}
function _cpBadge(letter, frac, val, cls) {
  const f = Math.max(0, Math.min(1, Number(frac) || 0)), C = 100.53; // 2πr, r=16
  return `<span class="cp-b ${cls || ""}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle class="t" cx="18" cy="18" r="16"/><circle class="p" cx="18" cy="18" r="16" stroke-dasharray="${(f * C).toFixed(1)} ${C}"/></svg><b>${letter}</b></span><em>${val}</em>`;
}
// Satır yalnız içinde rozet varken yer kaplar; Arz rozeti satır yoksa eskisi gibi kartta durur (başlık kart kart zıplamasın)
function _cpSync() {
  const r = document.getElementById("cp-row"); if (!r) return;
  const any = !!r.querySelector("#ferman-chip, #era-chip");
  r.classList.toggle("on", any);
  if (!any) { const a = document.getElementById("arz-chip"); if (a && a.parentNode === r) a.classList.add("hidden"); } // sonraki kartta setupArzChip yerine koyar
}

// ── SD-D Görünüm: Sade / Ayrıntılı (13 Aralık 2026) ──
// Sade: barlar + kart. Ferman yalnız "F" rozeti (sayı yok), dönem rozeti yalnız tehlikede, yankılar kartın sağ üst köşesinde
// tek rozet (dokun → Kâtibin Notu), kayırma baklavası yalnız tehlikede, Tahkik + büyüteç tek ikonda (dokun → seçim).
// Ayrıntılı: bugünkü ekran + barların altında sayılar. Kayıt sadrazam_view; ilk okumada bugünkü oyuncu (en az 1 oyun) Ayrıntılı,
// yeni oyuncu Sade başlar (bugün oynayanların ekranı değişmesin). Ayarlar › Görünüm.
const VIEW_KEY = "sadrazam_view";
function _viewMode() {
  try {
    let v = localStorage.getItem(VIEW_KEY);
    if (v !== "sade" && v !== "detay") {
      const gp = parseInt(localStorage.getItem("sadrazam_games_played") || "0", 10) || 0;
      v = gp > 0 ? "detay" : "sade";
      localStorage.setItem(VIEW_KEY, v);
    }
    return v;
  } catch (e) { return "detay"; }
}
function _setView(v) {
  if (v !== "sade" && v !== "detay") return;
  try { localStorage.setItem(VIEW_KEY, v); } catch (e) {}
  try { _an("settings_changed", { k: "view", v }); } catch (e) {}
  _applyView();
}
function _applyView() {
  const g = document.getElementById("game"); if (!g) return;
  const v = _viewMode();
  g.classList.toggle("view-sade", v === "sade"); g.classList.toggle("view-detay", v === "detay");
  _statNums(); _sdEcho(); _sdMerge();
}
function _statNums() {
  const map = { saray: "saray", yeniceri: "yeniçeri", ulema: "ulema", hazine: "hazine" };
  document.querySelectorAll("#stats-bar .stat").forEach(st => {
    const k = map[st.dataset.stat]; if (!k) return;
    let n = st.querySelector(".st-num");
    if (!n) { n = document.createElement("span"); n.className = "st-num"; n.setAttribute("aria-hidden", "true"); st.appendChild(n); }
    n.textContent = Math.round(stats[k] ?? 50);
  });
}
function _sdEcho() {
  const c = document.getElementById("card"), g = document.getElementById("game"); if (!c || !g) return;
  let b = document.getElementById("sd-echo");
  const n = (typeof scheduledCards !== "undefined" && Array.isArray(scheduledCards)) ? scheduledCards.length : 0;
  const on = g.classList.contains("view-sade") && n > 0 && !(window.Talim && window.Talim.active) && !isGameOver;
  if (!on) { if (b) b.classList.add("hidden"); return; }
  if (!b) {
    b = document.createElement("button"); b.type = "button"; b.id = "sd-echo";
    b.addEventListener("mousedown", e => e.stopPropagation());
    b.addEventListener("touchstart", e => e.stopPropagation(), { passive: true });
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      if (isAnimating || !scheduledCards.length) return;
      const sc = scheduledCards.slice().sort((x, y) => x.afterCardsPlayed - y.afterCardsPlayed)[0]; // en yakın yankı
      try { showKatibNotu(sc); } catch (err) {}
    });
    c.appendChild(b);
  }
  const en = window.LANG === 'en';
  b.textContent = en ? `${n} ${n === 1 ? "ECHO" : "ECHOES"} ON THE WAY` : `${n} YANKI YOLDA`;
  b.setAttribute("aria-label", b.textContent);
  b.classList.remove("hidden");
}
// Sade: Tahkik ve büyüteç ikisi birden varsa tek ikon (büyüteç) — dokununca iki seçenekli küçük kutu
function _sdMerge() {
  const c = document.getElementById("card"), g = document.getElementById("game"); if (!c || !g) return;
  const vis = (id) => { const e = document.getElementById(id); return !!e && !e.classList.contains("hidden"); };
  c.classList.toggle("sd-both", g.classList.contains("view-sade") && vis("investigate-btn") && vis("tahkik-btn"));
  if (!c.classList.contains("sd-both")) document.getElementById("sd-pick")?.remove();
}
function _sdPick(inv) {
  document.getElementById("sd-pick")?.remove();
  const tk = document.getElementById("tahkik-btn"), en = window.LANG === 'en', cur = currentCard;
  const left = (typeof _tahkikLeft === "number") ? _tahkikLeft : 0;
  const p = document.createElement("div"); p.id = "sd-pick"; p.setAttribute("role", "menu");
  p.innerHTML = `<button type="button" data-k="inv" role="menuitem">${en ? "Investigate" : "Soruştur"}<small>${en ? "Is this person the traitor?" : "Hain bu mu?"}</small></button>`
    + `<button type="button" data-k="tk" role="menuitem">${en ? "Inquiry" : "Tahkik"} · ${left}<small>${en ? "Which powers each choice moves" : "Seçenekler hangi gücü oynatır"}</small></button>`;
  document.body.appendChild(p);
  const r = inv.getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left)) + "px";
  p.style.top = Math.min(innerHeight - p.offsetHeight - 8, r.bottom + 6) + "px";
  const close = () => { p.remove(); document.removeEventListener("pointerdown", outside, true); };
  const outside = (e) => { if (!p.contains(e.target)) close(); };
  setTimeout(() => document.addEventListener("pointerdown", outside, true), 0);
  p.addEventListener("click", (e) => {
    const k = e.target.closest("button")?.dataset.k; if (!k) return;
    close();
    if (currentCard !== cur || isAnimating) return;
    const fake = { stopPropagation() {}, preventDefault() {} };
    try { if (k === "inv") { inv.onclick && inv.onclick(fake); } else if (tk && tk.onclick) { tk.onclick(fake); } } catch (err) {}
    try { _sdMerge(); } catch (err) {}
  });
}
document.addEventListener("click", (e) => {
  const inv = e.target.closest && e.target.closest("#card #investigate-btn"); if (!inv) return;
  const c = document.getElementById("card");
  if (!c || !c.classList.contains("sd-both") || isInvestigating) return;
  e.stopPropagation(); e.preventDefault();
  _sdPick(inv);
}, true);

// ── Vezirler Defteri: kalıcı kayıt (Defter ekranı ayrı) ──
const DEFTER_KEY = "sadrazam_defter";
function _defterGet() { try { const d = JSON.parse(localStorage.getItem(DEFTER_KEY) || "{}"); const end = d.end && typeof d.end === "object" ? d.end : {}; return { seals: d.seals || 0, fermans: d.fermans || 0, claimed: d.claimed || 0, pages: Array.isArray(d.pages) ? d.pages : [], deaths: Array.isArray(d.deaths) ? d.deaths : [], end: { p: end.p || {}, done: Array.isArray(end.done) ? end.done : [], wars: end.wars || 0, dvSeyh: end.dvSeyh || 0, retired: end.retired || 0 } }; } catch (e) { return { seals: 0, fermans: 0, claimed: 0, pages: [], deaths: [], end: { p: {}, done: [], wars: 0, dvSeyh: 0, retired: 0 } }; } }
function _defterSet(d) { try { localStorage.setItem(DEFTER_KEY, JSON.stringify(d)); } catch (e) {} }
function _defterAddFerman() { const d = _defterGet(); d.fermans++; d.seals++; _defterSet(d); _fermanDoneThisGame++; return d.fermans; }
let _fermanDoneThisGame = 0, _fermanTotalThisGame = 0;

// ── Ana Kadro: ilişkiler (3 Ekim 2026) ─────────────────────────────────
// Altı karakter oyuncuyu hatırlar. Kendi kartlarında isteğini kabul (sağ) +1, ret (sol)
// −1 puan; 2 puan = 1 kademe (−3..+3). Divan Oturumu'nda destek ±2.
//   Müttefik (+2): o karakterin kendi kartlarındaki olumsuz etkiler −%20
//   Can Dostu (+3): saltanat başına bir kez, kendi alanındaki ölümden kurtarır
//   Hasım (−2): o karakterin kartlarındaki olumsuz etkiler +%20
//   Can Düşmanı (−3): saltanat başına bir kez, 15–25 kart sonra komplo kartı
// Sadece mevcut kartların etkisini çarpar; yeni kart akışı yalnız kurtarma/komplo/Divan.
const CAST = {
  "5-valide-sultan":  { tr: "Valide Sultan",   en: "Valide Sultan",        rescue: [["saray", 0, 30]] },
  "8-rakip-vezir":    { tr: "Rakip Vezir",     en: "Rival Vizier",         rescue: [["sabir", 0, 30]] },
  "2-yeniceri":       { tr: "Yeniçeri Ağası",  en: "Janissary Commander",  rescue: [["yeniçeri", 0, 30], ["yeniçeri", 100, 70]] },
  "3-seyhulislam":    { tr: "Şeyhülislam",     en: "Şeyhülislam",          rescue: [["ulema", 0, 30], ["ulema", 100, 70]] },
  "4-defterdar":      { tr: "Defterdar",       en: "Treasurer",            rescue: [["hazine", 0, 30], ["hazine", 100, 70]] },
  "14-casuslar_basi": { tr: "Casuslar Başı",   en: "Spymaster",            rescue: [["saray", 100, 70]] },
};
const REL_LEVELS = [
  { tr: "CAN DÜŞMANI", en: "SWORN ENEMY", c: "#c2412f" }, { tr: "HASIM", en: "ADVERSARY", c: "#d9774a" }, { tr: "SOĞUK", en: "COLD", c: "#b9a07a" },
  { tr: "TARAFSIZ", en: "NEUTRAL", c: "#8a8378" }, { tr: "YAKIN", en: "CLOSE", c: "#8fc79f" }, { tr: "MÜTTEFİK", en: "ALLY", c: "#4fae6c" }, { tr: "CAN DOSTU", en: "SWORN FRIEND", c: "#e8c84a" },
];
const RESCUE_TEXT = {
  "5-valide-sultan":  ["Valide Sultan, Sultan'ın kulağına eğildi: \"Oğlum, bu adam bize sadıktır.\" Ferman yırtıldı.", "The Valide Sultan leaned to her son's ear: \"My son, this man is loyal to us.\" The decree was torn up."],
  "8-rakip-vezir":    ["Rakip Vezir, beklenmedik biçimde senin için kefil oldu. Sultan azil kararını erteledi.", "Against all expectation, the Rival Vizier vouched for you. The Sultan postponed your dismissal."],
  "2-yeniceri":       ["Yeniçeri Ağası ocağı yatıştırdı: \"Sadrazam bizdendir.\" Kazanlar yerine kondu.", "The Janissary Commander calmed the corps: \"The Grand Vizier is one of us.\" The cauldrons were set back in place."],
  "3-seyhulislam":    ["Şeyhülislam cuma hutbesinde senin adını andırdı. Ulema saflarını yeniden düzenledi.", "The Şeyhülislam had your name spoken in the Friday sermon. The ulema closed ranks again."],
  "4-defterdar":      ["Defterdar, Hazine-i Enderun'un gizli sandığını açtı: \"Bu günler için saklamıştım, Paşam.\"", "The Treasurer opened the inner treasury's hidden chest: \"I kept this for days like these, Pasha.\""],
  "14-casuslar_basi": ["Casuslar Başı, Sultan'ın kuşkusunu besleyen mektubu yolda yakaladı ve yaktı.", "The Spymaster intercepted the letter feeding the Sultan's suspicion and burned it."],
};
const KOMPLO = {
  "5-valide-sultan":  { tr: ["Valide Sultan seni Haseki'yle aynı odaya çağırdı. \"Ya şehzadem için sancak, ya da Sultan'a senin mektuplarını okurum.\"", "Sancağı ver", "Mektupları yak, ne olursa olsun"], en: ["The Valide Sultan summoned you before the Haseki. \"Either a province for my prince, or I read your letters to the Sultan.\"", "Grant the province", "Burn the letters, come what may"], l: { saray: 6, "yeniçeri": -8, hazine: -8 }, r: { saray: -14, ulema: 4 } },
  "8-rakip-vezir":    { tr: ["Rakip Vezir, Divan'da senin aleyhine sahte bir zimmet defteri açtı. Herkes sana bakıyor.", "Defteri kabul et, öde", "Onu iftiracı ilan et"], en: ["In the Divan, the Rival Vizier opened a forged ledger accusing you of embezzlement. Every eye is on you.", "Accept the ledger, pay", "Denounce him as a slanderer"], l: { hazine: -14, saray: 4 }, r: { saray: -10, "yeniçeri": -5, ulema: 3 } },
  "2-yeniceri":       { tr: ["Yeniçeri Ağası, ocağı Et Meydanı'na topladı. \"Ya bahşiş, ya sadrazamın başı.\"", "Bahşişi dağıt", "Sipahileri çağır"], en: ["The Janissary Commander gathered the corps in the Meat Square. \"Either a bonus, or the Grand Vizier's head.\"", "Pay the bonus", "Call the cavalry"], l: { hazine: -14, "yeniçeri": 6 }, r: { "yeniçeri": -14, saray: 5 } },
  "3-seyhulislam":    { tr: ["Şeyhülislam, senin kararların için fetva hazırlattığını söyledi: \"Bid'at.\" Fetva cuma okunacak.", "Medreselere vakıf bağışla", "Fetvaya karşı çık"], en: ["The Şeyhülislam says he has had a fatwa drawn up against your rulings: \"Innovation.\" It will be read on Friday.", "Endow the madrasas", "Oppose the fatwa"], l: { hazine: -12, ulema: 6 }, r: { ulema: -14, saray: 4 } },
  "4-defterdar":      { tr: ["Defterdar hesapları kilitledi. \"Ya beni Hazine'nin tek sahibi yaparsın, ya maaş günü kasada akçe olmaz.\"", "Yetkiyi ver", "Defterleri el koy"], en: ["The Treasurer has locked the accounts. \"Make me sole master of the treasury, or there will be no coin on payday.\"", "Grant the authority", "Seize the ledgers"], l: { saray: -8, hazine: 4, ulema: -4 }, r: { hazine: -14, "yeniçeri": -4 } },
  "14-casuslar_basi": { tr: ["Casuslar Başı gece odana girdi. \"Senin hakkında bildiklerimi Venedik de bilmek istiyor. Fiyatımı biliyorsun.\"", "Fiyatını öde", "Onu zindana at"], en: ["The Spymaster entered your chamber at night. \"Venice wants to know what I know about you. You know my price.\"", "Pay his price", "Throw him in the dungeon"], l: { hazine: -13, saray: 3 }, r: { saray: -10, ulema: -4 } },
};
let relPoints = {};          // key -> -6..6
let _relRescued = {};        // key -> true (saltanat başına bir kez)
let _relKomploAt = {};       // key -> cardsPlayed (zamanlanmış komplo)
let _relKomploDone = {};
function relLevel(key) { const p = relPoints[key] || 0; return Math.max(-3, Math.min(3, Math.trunc(p / 2))); }
function _relName(lv, en) { return REL_LEVELS[lv + 3][en ? "en" : "tr"]; }
function _castName(key, en) { return CAST[key] ? CAST[key][en ? "en" : "tr"] : key; }
// decide(): kart etkileri uygulanmadan önce — kendi kartındaki olumsuzlar ilişkiye göre çarpılır
function _relAdjustEffects(card, fx) {
  if (!card || !CAST[card.character] || card._divan || card._mem) return fx;
  const lv = relLevel(card.character);
  const m = lv >= 2 ? 0.8 : lv <= -2 ? 1.2 : 1;
  if (m === 1) return fx;
  const out = {};
  for (const [k, v] of Object.entries(fx || {})) out[k] = (typeof v === "number" && v < 0) ? Math.round(v * m) : v;
  return out;
}
function relChange(key, delta, quiet) {
  if (!CAST[key] || !delta) return;
  const before = relLevel(key);
  relPoints[key] = Math.max(-6, Math.min(6, (relPoints[key] || 0) + delta));
  const after = relLevel(key);
  if (after !== before) {
    if (!quiet) _showRelToast(key, before, after);
    if (after === -3 && !_relKomploDone[key] && _relKomploAt[key] == null) _relKomploAt[key] = cardsPlayed + 15 + Math.floor(Math.random() * 11);
    _maybeRelTip();
  }
}
function _relOnDecision(card, dir) {
  if (!card || card._divan || card._timeout || card._mem || card._oteki || !CAST[card.character]) return; // Öteki Oda tuzağı: ilişki etkisi kartın kendi tanımından (oteki.js)
  relChange(card.character, dir === "right" ? 1 : -1);
}
// checkGameOver / checkSultanSabir: Can Dostu kurtarması
function _relTryRescue(stat, edge) {
  for (const [key, c] of Object.entries(CAST)) {
    if (relLevel(key) < 3 || _relRescued[key]) continue;
    const r = c.rescue.find(([s, e]) => s === stat && e === edge);
    if (!r) continue;
    _relRescued[key] = true;
    if (stat === "sabir") sultanSabir = r[2]; else stats[stat] = r[2];
    updateStatUI();
    _showRescue(key);
    return true;
  }
  return false;
}
function _relDueKomplo() {
  for (const [key, at] of Object.entries(_relKomploAt)) {
    if (at == null || cardsPlayed < at || _relKomploDone[key]) continue;
    _relKomploDone[key] = true; _relKomploAt[key] = null;
    if (relLevel(key) > -3) continue; // bu arada barışıldıysa komplo yok
    const k = KOMPLO[key];
    const card = { id: "komplo_" + key + "_" + cardsPlayed, character: key, character_name: CAST[key].tr, character_name_en: CAST[key].en,
      text: k.tr[0], text_en: k.en[0], left_text: k.tr[1], left_text_en: k.en[1], right_text: k.tr[2], right_text_en: k.en[2],
      left_effects: k.l, right_effects: k.r, left_flags_set: [], right_flags_set: [], required_flags: [], excluded_flags: [], weight: 1, category: "intrigue", _komplo: true };
    forcedQueue.unshift(card);
    // komplo çözülünce ilişki Hasım'a döner
    relPoints[key] = -4;
  }
}
function _showRelToast(key, before, after) {
  const game = document.getElementById("game"); if (!game) return;
  const en = window.LANG === 'en', up = after > before, L = REL_LEVELS[after + 3];
  _notify(`<span class="rt-med" style="background-image:url('assets/characters/${encodeURIComponent(key)}.jpg');--rc:${L.c}"></span><span class="rt-txt"><b>${_castName(key, en)}</b><em style="color:${L.c}">${up ? "▲" : "▼"} ${L[en ? "en" : "tr"]}</em></span>`, 2300, "rel"); // U-A
}
function _showRescue(key) {
  const en = window.LANG === 'en';
  const ov = document.createElement("div");
  ov.id = "rel-rescue-overlay";
  ov.innerHTML = `<div class="rr-box"><div class="rr-k">${en ? "SWORN FRIEND" : "CAN DOSTU"}</div><div class="rr-med" style="background-image:url('assets/characters/${encodeURIComponent(key)}.jpg')"></div><div class="rr-name">${_castName(key, en)}</div><p>${RESCUE_TEXT[key][en ? 1 : 0]}</p><button type="button">${en ? "CONTINUE" : "DEVAM"}</button></div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  try { Haptics.achievement(); } catch (e) {}
  ov.querySelector("button").onclick = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 300); };
}
// İlk kademe değişiminde bir kez: ilişkiler nasıl çalışır
// 13 Aralık 2026: yılın son kararı kademeyi değiştirince açıklama 0,9 sn sonra Yıl Sonu / Hüküm Fermanı özeti /
// ödeme ekranının ÜSTÜNE açılıp düğmelerini örtüyordu (t_sa). Artık açık pencere kapanana kadar bekler; oyun
// bitti/menüye dönüldüyse gösterilmez ve işaret yazılmaz (bir sonraki kademe değişiminde gösterilir).
let _relTipT = null;
function _maybeRelTip() {
  try { if (localStorage.getItem("sadrazam_rel_tip") === "1") return; } catch (e) { return; }
  if (_relTipT) return;
  let tries = 0;
  const attempt = () => {
    _relTipT = null;
    const gameEl = document.getElementById("game");
    if (isGameOver || !gameEl || getComputedStyle(gameEl).display === "none") return;
    let busy = true;
    try { busy = _ysModalOpen() || isPaywalled || !!document.querySelector("#seal-ov, #second-chance-overlay, .info-panel-overlay, #rel-rescue-overlay, #curse-overlay:not(.hidden)"); } catch (e) {}
    if (busy) { if (++tries < 120) _relTipT = setTimeout(attempt, 1000); return; }
    try { localStorage.setItem("sadrazam_rel_tip", "1"); } catch (e) { return; }
    _showRelTipNow();
  };
  _relTipT = setTimeout(attempt, 900);
}
function _showRelTipNow() {
  _showInfoPanel(window.LANG === 'en'
    ? ["THE PEOPLE OF THE DIVAN", "Six people remember you: the Valide Sultan, the Rival Vizier, the Janissary Commander, the Şeyhülislam, the Treasurer and the Spymaster. Grant their requests and they draw closer; refuse and they drift away.", "An Ally softens the harm their own requests do you. A Sworn Friend saves you from death once. A Sworn Enemy plots against you. You can see everyone in the menu, under Divan Circle."]
    : ["DİVAN'IN İNSANLARI", "Altı kişi seni hatırlar: Valide Sultan, Rakip Vezir, Yeniçeri Ağası, Şeyhülislam, Defterdar ve Casuslar Başı. İsteklerini kabul ettikçe yakınlaşır, reddettikçe uzaklaşırsın.", "Müttefikin kendi isteklerinin sana verdiği zararı azaltır. Can dostun seni bir kez ölümden kurtarır. Can düşmanın komplo kurar. Herkesi menüde, Divan Halkası'nda görebilirsin."]);
}
function _showInfoPanel([title, p1, p2]) {
  const ov = document.createElement("div");
  ov.className = "info-panel-overlay";
  ov.innerHTML = `<div class="ip-box"><div class="ip-title">${title}</div><div class="ip-div"></div><p>${p1}</p><p>${p2}</p><button type="button">${window.LANG === 'en' ? "UNDERSTOOD" : "ANLADIM"}</button></div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  ov.querySelector("button").onclick = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 300); };
}
// Kartta ilişki işareti (isim yanında 3 nokta)
function _renderCardRel(c) {
  let el = document.getElementById("card-rel");
  if (!el) { el = document.createElement("span"); el.id = "card-rel"; charName.insertAdjacentElement("afterend", el); }
  if (!c || !CAST[c.character] || c.type || _nuxLock("rel")) { el.innerHTML = ""; el.style.display = "none"; return; }
  const lv = relLevel(c.character), L = REL_LEVELS[lv + 3], n = Math.abs(lv), en = window.LANG === 'en';
  el.style.display = "";
  el.innerHTML = `<span class="cr-dots">${[0, 1, 2].map(i => `<i style="${i < n ? `background:${L.c};border-color:${L.c}` : `border-color:${L.c}`}"></i>`).join("")}</span><span class="cr-lbl" style="color:${L.c}">${L[en ? "en" : "tr"]}</span>`;
}
// Divan Halkası (oyun içi menü)
function showDivanHalkasi() {
  const en = window.LANG === 'en';
  const ov = document.createElement("div");
  ov.className = "info-panel-overlay";
  const rows = Object.keys(CAST).map(k => {
    const lv = relLevel(k), L = REL_LEVELS[lv + 3];
    const perk = lv >= 3 ? (_relRescued[k] ? (en ? "Rescue used" : "Kurtarma kullanıldı") : (en ? "Will save you once" : "Seni bir kez kurtarır")) : lv === 2 ? (en ? "Their harm −20%" : "Verdiği zarar −%20") : lv === -2 ? (en ? "Their harm +20%" : "Verdiği zarar +%20") : lv <= -3 ? (en ? "Plotting against you" : "Komplo kuruyor") : "";
    return `<div class="dh-row"><span class="dh-med" style="background-image:url('assets/characters/${encodeURIComponent(k)}.jpg');--rc:${L.c}"></span><span class="dh-info"><b>${_castName(k, en)}</b><em style="color:${L.c}">${L[en ? "en" : "tr"]}</em>${perk ? `<small>${perk}</small>` : ""}</span></div>`;
  }).join("");
  ov.innerHTML = `<div class="ip-box dh-box"><div class="ip-title">${en ? "DIVAN CIRCLE" : "DİVAN HALKASI"}</div><div class="ip-div"></div><div class="dh-list">${rows}</div>${_dipHalkaRows(en)}<p class="dh-note">${en ? "Grant requests to draw closer, refuse to drift apart." : "İsteklerini kabul ettikçe yakınlaşır, reddettikçe uzaklaşırsın."}</p><button type="button">${en ? "CLOSE" : "KAPAT"}</button></div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  ov.querySelector("button").onclick = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 300); };
}

// ── Divan Oturumu (3 Ekim 2026) ─────────────────────────────────────────
// Yılda bir (yılın 12. kartında) ana kadrodan üç kişi aynı meseleyi tartışır. Bir
// portreye dokun → etkileri ve kimin küseceğini gör → MÜHÜRLE. Desteklenen +2, diğer
// ikisi −2 puan. "Kararı Sultan'a bırak": etkisiz, ilişki değişmez, Sultan sabrı −5.
// Kart sayılır (cardsPlayed++), normal karar yolundan (decide) geçer.
const DIVAN_ISSUES = [
  { tr: "Sefer için hazineden ne kadar ayrılsın?", en: "How much of the treasury should go to the campaign?", seats: [
    ["4-defterdar", "Sefer hazineyi boşaltır. Önce borçları kapatalım.", "A campaign empties the treasury. Settle the debts first.", { hazine: 8, "yeniçeri": -6 }],
    ["2-yeniceri", "Ocak sefer bekliyor. Kılıç paslanırsa isyan çıkar.", "The corps awaits a campaign. A rusting sword breeds revolt.", { "yeniçeri": 10, hazine: -9 }],
    ["3-seyhulislam", "Fetva hazır: gaza farzdır. Ama önce halkın duası.", "The fatwa is ready: holy war is a duty. But first, the people's prayers.", { ulema: 8, saray: -4 }]] },
  { tr: "Venedik yeni ticaret ayrıcalıkları istiyor.", en: "Venice asks for new trade privileges.", seats: [
    ["4-defterdar", "Gümrük gelirimiz ikiye katlanır.", "Our customs revenue would double.", { hazine: 9, ulema: -5 }],
    ["3-seyhulislam", "Kâfire imtiyaz, ümmete zarardır.", "Privileges for the infidel harm the faithful.", { ulema: 8, hazine: -6 }],
    ["14-casuslar_basi", "Verelim; karşılığında Venedik'in sırlarını alırız.", "Grant it; in return we take Venice's secrets.", { saray: 6, "yeniçeri": -5 }]] },
  { tr: "Akçenin ayarını düşürelim mi?", en: "Should we debase the akce?", seats: [
    ["4-defterdar", "Gümüşü azaltırsak kasa nefes alır.", "Less silver in the coin, and the treasury breathes.", { hazine: 12, "yeniçeri": -8, ulema: -3 }],
    ["2-yeniceri", "Ocak, ayarı düşük akçeyle ödenmez!", "The corps will not be paid in debased coin!", { "yeniçeri": 8, hazine: -8 }],
    ["5-valide-sultan", "Akçeye dokunmayın; saray harcamasını kısarım.", "Leave the coin alone; I will cut the palace's spending.", { saray: -6, hazine: 6 }]] },
  { tr: "Yeni vakıf geliri medreseye mi, kışlaya mı?", en: "The new endowment income: the madrasa or the barracks?", seats: [
    ["3-seyhulislam", "İlim olmadan devlet ayakta durmaz.", "Without learning, no state endures.", { ulema: 9, "yeniçeri": -5 }],
    ["2-yeniceri", "Sınırda kılıç yoksa medreseyi kim korur?", "If there is no sword at the border, who guards the madrasa?", { "yeniçeri": 9, ulema: -5 }],
    ["4-defterdar", "İkisine de değil; hazinede kalsın.", "Neither; keep it in the treasury.", { hazine: 7, ulema: -3, "yeniçeri": -3 }]] },
  { tr: "Şehzade nerede yetişsin?", en: "Where should the prince be raised?", seats: [
    ["5-valide-sultan", "Manisa'ya gitsin; dedeleri gibi sancakta pişsin.", "Send him to Manisa; let him be forged in a province like his forefathers.", { saray: 8, "yeniçeri": -4 }],
    ["8-rakip-vezir", "İstanbul'da kalsın, göz önünde olsun.", "Let him stay in Istanbul, where we can watch him.", { saray: -5, ulema: 5 }],
    ["14-casuslar_basi", "Nereye giderse gitsin, yanına bizim adamımızı verelim.", "Wherever he goes, let him go with one of our men.", { saray: 4, hazine: -5 }]] },
  { tr: "Kahvehaneler fitne yuvası mı?", en: "Are the coffeehouses nests of sedition?", seats: [
    ["3-seyhulislam", "Kapatılsın; namaz vakti kahve içiliyor.", "Close them; they drink coffee at prayer time.", { ulema: 9, hazine: -5 }],
    ["4-defterdar", "Kapatmayın, vergilendirin.", "Don't close them, tax them.", { hazine: 8, ulema: -6 }],
    ["14-casuslar_basi", "Açık kalsınlar; şehrin kulağı oradadır.", "Let them stay open; the city's ear is there.", { saray: 5, ulema: -4 }]] },
  { tr: "Kıtlık var: ambarlardaki tahıl ne olsun?", en: "There is famine: what of the grain in the stores?", seats: [
    ["4-defterdar", "İhracat sürsün; Venedik iyi fiyat veriyor.", "Keep exporting; Venice pays well.", { hazine: 9, ulema: -6 }],
    ["2-yeniceri", "Önce ordunun ambarı dolsun.", "Fill the army's stores first.", { "yeniçeri": 8, saray: -5 }],
    ["5-valide-sultan", "Halka dağıtın; Valide'nin aşevleri açılsın.", "Give it to the people; open the Valide's soup kitchens.", { ulema: 6, hazine: -8 }]] },
  { tr: "Rakip Vezir'in sürgünü isteniyor.", en: "There are calls to exile the Rival Vizier.", seats: [
    ["14-casuslar_basi", "Elimizde mektupları var. Sürülsün.", "We have his letters. Exile him.", { saray: 6, "yeniçeri": -5 }],
    ["5-valide-sultan", "Affedin; affeden sultan güçlüdür.", "Pardon him; a sultan who pardons is strong.", { ulema: 5, saray: -4 }],
    ["8-rakip-vezir", "Beni Divan'da tutun; işinize yararım.", "Keep me in the Divan; I will be of use.", { hazine: 6, saray: -6 }]] },
];
let _divanYear = 0;
let _divanUsed = [];
// Ç-A (6 Aralık 2026): yeni oyuncunun ilk yılında Divan Oturumu 18. karta kayar (13. kartta Tarih Düğümü,
// Tahkik ipucu ve Sultan mektubuyla üst üste geliyordu; terk zirvesi 7–12) ve konu tanıdık dört güçten
// seçilir (NUX_DIVAN_ISSUE: Şeyhülislam / Yeniçeri Ağası / Defterdar — Rakip Vezir, Valide değil).
const NUX_DIVAN_AT = 17, NUX_DIVAN_ISSUE = 3;
function _maybeQueueDivan() {
  const nuxY1 = _nuxGame && year === 1;
  // 10 Aralık 2026: "tam 12. kart" yerine "12. karttan sonraki ilk karar". Olay/mektup/pazarlık/şans kartları ve
  // Padişah ziyareti cardsPlayed'i decide() dışında artırıyor — yılın 12. kartı onlardan biri olunca o yıl Divan
  // Oturumu HİÇ gelmiyordu (t_nuxy1 WebKit'te yakalandı). _divanYear (kayıtta) yılda bir kez sınırını korur.
  if (_divanYear === year || cardsPlayed % CARDS_PER_YEAR < (nuxY1 ? NUX_DIVAN_AT : 12)) return;
  _divanYear = year;
  let pool = DIVAN_ISSUES.map((_, i) => i).filter(i => !_divanUsed.includes(i));
  if (!pool.length) { _divanUsed = []; pool = DIVAN_ISSUES.map((_, i) => i); }
  const idx = nuxY1 && pool.includes(NUX_DIVAN_ISSUE) ? NUX_DIVAN_ISSUE : pool[Math.floor(Math.random() * pool.length)];
  _divanUsed.push(idx);
  forcedQueue.push({ id: "divan_oturumu_" + year, type: "divan", _issue: idx });
}
function showDivanOturumu(c) {
  const issue = DIVAN_ISSUES[c._issue] || DIVAN_ISSUES[0];
  const en = window.LANG === 'en';
  card.classList.add("no-swipe");
  _setSideTabs(null);
  const fxTxt = (fx) => Object.entries(fx).map(([k, v]) => `${({ saray: en ? "Palace" : "Saray", "yeniçeri": en ? "Army" : "Ordu", ulema: "Ulema", hazine: en ? "Treasury" : "Hazine" })[k]} ${v > 0 ? "+" : ""}${v}`).join(" · ");
  const ov = document.createElement("div");
  ov.id = "divan-oturumu";
  ov.innerHTML = `<div class="dv-box">
    <div class="dv-k">${en ? "IMPERIAL COUNCIL · UNDER THE DOME" : "DİVAN-I HÜMAYUN · KUBBEALTI"}</div>
    <div class="dv-issue">${issue[en ? "en" : "tr"]}</div>
    <div class="dv-seats">${issue.seats.map((s, i) => { const lv = relLevel(s[0]), L = REL_LEVELS[lv + 3]; return `
      <button type="button" class="dv-seat" data-i="${i}">
        <span class="dv-med" style="background-image:url('assets/characters/${encodeURIComponent(s[0])}.jpg');--rc:${L.c}"></span>
        <span class="dv-who">${_castName(s[0], en)}</span>
        <span class="dv-rel" style="color:${L.c}">${L[en ? "en" : "tr"]}</span>
        <span class="dv-say">“${en ? s[2] : s[1]}”</span>
        <span class="dv-fx">${fxTxt(s[3])}</span>
        <span class="dv-delta"></span>
      </button>`; }).join("")}</div>
    <div class="dv-hint">${en ? "Back one voice. The other two will remember." : "Bir görüşü destekle. Diğer ikisi bunu unutmaz."}</div>
    <button type="button" class="dv-seal" disabled><span class="dv-pseal">${_personalSealSVG()}</span>${en ? "SEAL THE DECISION" : "MÜHÜRLE"}</button>
    <button type="button" class="dv-sultan">${en ? "Leave it to the Sultan · Patience −5" : "Kararı Sultan'a bırak · Sabır −5"}</button>
  </div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  try { Haptics.letterArrival(); } catch (e) {}
  let sel = -1, done = false;
  const seats = [...ov.querySelectorAll(".dv-seat")], sealBtn = ov.querySelector(".dv-seal");
  seats.forEach(b => b.onclick = () => {
    sel = +b.dataset.i;
    ov.classList.add("chosen");
    seats.forEach((s, j) => { s.classList.toggle("sel", j === sel); const d = s.querySelector(".dv-delta"); d.textContent = j === sel ? (en ? "▲ closer" : "▲ yakınlaşır") : (en ? "▼ resents" : "▼ küser"); d.className = "dv-delta " + (j === sel ? "up" : "down"); });
    sealBtn.disabled = false;
  });
  const finish = (choice) => {
    if (done) return; done = true;
    ov.classList.remove("on");
    setTimeout(() => ov.remove(), 300);
    card.classList.remove("no-swipe");
    let synth;
    if (choice < 0) {
      sultanSabir = Math.max(0, sultanSabir - 5);
      synth = { id: c.id, _divan: true, _noCurse: true, character: "", right_effects: {}, right_flags_set: [] };
    } else {
      const s = issue.seats[choice];
      issue.seats.forEach((o, j) => relChange(o[0], j === choice ? 2 : -2));
      if (s[0] === "3-seyhulislam") { const d = _defterGet(); d.end.dvSeyh++; _defterSet(d); }
      synth = { id: c.id, _divan: true, _noCurse: true, character: s[0], character_name: CAST[s[0]].tr, character_name_en: CAST[s[0]].en,
        right_text: s[1], right_text_en: s[2], right_effects: { ...s[3] }, right_flags_set: [] };
    }
    currentCard = synth;
    decide("right");
    if (choice < 0) checkSultanSabir();
  };
  sealBtn.onclick = () => { if (sel >= 0) finish(sel); };
  ov.querySelector(".dv-sultan").onclick = () => finish(-1);
}

// ── Vezirler Defteri (3 Ekim 2026) ────────────────────────────────────
// Her saltanat bir sayfa (sultan, süre, ferman, ölüm, en büyük olay). Mühürler:
// yerine getirilen her ferman 1, ilk kez görülen her ölüm sebebi 1. Her 5 mühürde
// Divan'dan ihsan: 3 akçe. Ana menüden ve ölüm ekranından açılır.
const DEFTER_IHSAN_EVERY = 5, DEFTER_IHSAN_AKCE = 3, DEFTER_MAX_PAGES = 40;
const DEATH_TITLES = {
  saray_0: ["İdam Fermanı", "Death Warrant"], saray_100: ["Tahtın Gölgesi", "The Throne's Shadow"],
  yeniceri_0: ["Dağılan Ordu", "The Army Scattered"], yeniceri_100: ["Kazan Kalktı", "The Cauldrons Overturned"],
  ulema_0: ["Hutbede Okunmayan Ad", "A Name Left Unspoken"], ulema_100: ["Şeyhülislam'ın Divanı", "The Şeyhülislam's Divan"],
  hazine_0: ["İflas", "Bankruptcy"], hazine_100: ["Zimmet", "Embezzlement"], saglik: ["Son Nefes", "The Last Breath"],
  azil: ["Hac Yolu Sürgünü", "Exile on the Pilgrim Road"], sultan_guc: ["İki Cellat", "Two Executioners"],
  padisah_red: ["Sultan'ın Gazabı", "The Sultan's Wrath"], sehzade: ["Şehzadenin Hamlesi", "The Prince's Gambit"],
  yanlis_oda: ["Yanlış Oda", "The Wrong Room"], free_limit: ["Mühür Geri Döndü", "The Seal Returned"],
  emeklilik: ["Onurlu Veda", "An Honourable Farewell"],
};

// Menü, son saltanatın izini taşısın (5 Kasım 2026): yalnız görsel — hiçbir stat/denge etkisi yok.
const LAST_REIGN_KEY = "sadrazam_last_reign";
const REIGN_GOOD_YEARS = 8; // bu yıl ve üzeri "iyi biten saltanat" sayılır
function _saveLastReign() {
  try {
    if (!_deathCause || _deathCause === "free_limit") { localStorage.removeItem(LAST_REIGN_KEY); return; } // nötr: menüyü değiştirme
    localStorage.setItem(LAST_REIGN_KEY, JSON.stringify({ year, cause: _deathCause, sultan: selectedSultan && selectedSultan.id, title: window._lastReignTitle || "" }));
  } catch (e) {}
}
function _applyLastReignTint() {
  try {
    document.getElementById("intro-content")?.classList.remove("reign-good", "reign-bad");
    document.getElementById("last-reign-plaque")?.remove();
    const raw = localStorage.getItem(LAST_REIGN_KEY);
    if (!raw) return;
    const r = JSON.parse(raw);
    if (!r || !r.year || !r.cause) return;
    const isEN = window.LANG === 'en';
    const good = r.year >= REIGN_GOOD_YEARS;
    document.getElementById("intro-content")?.classList.add(good ? "reign-good" : "reign-bad");
    const sObj = (typeof SULTANS !== "undefined" ? SULTANS : []).find(s => s.id === r.sultan);
    const sName = sObj ? ((isEN && window.EN_SULTANS && window.EN_SULTANS[r.sultan]) ? window.EN_SULTANS[r.sultan].name : sObj.name) : "";
    const causeTxt = (DEATH_TITLES[r.cause] || [])[isEN ? 1 : 0] || "";
    const yrs = `${r.year} ${isEN ? (r.year === 1 ? "year" : "years") : "yıl"}`;
    const bits = [sName ? (isEN ? `Under ${sName}` : `${sName} döneminde`) : null, causeTxt, yrs].filter(Boolean);
    const plaque = document.createElement("div");
    plaque.id = "last-reign-plaque";
    plaque.className = good ? "good" : "bad";
    plaque.innerHTML = `<span class="lrp-ic">${good ? "✦" : "🕯"}</span><span class="lrp-t">${bits.join(" · ")}${(good && r.title) ? ` — ${r.title}` : ""}</span>`;
    document.getElementById("intro-header-block")?.insertAdjacentElement("afterend", plaque);
  } catch (e) {}
}
let _defterSealsThisGame = 0, _defterIhsanThisGame = 0;
function _defterRecordReign() {
  const d = _defterGet();
  const top = chronicle.slice().sort((a, b) => (b.sc - a.sc) || (b.hy - a.hy))[0];
  const cause = _deathCause || "";
  let deathSeal = 0;
  if (cause && cause !== "free_limit" && !d.deaths.includes(cause)) { d.deaths.push(cause); d.seals++; deathSeal = 1; }
  // Hattat Kalemi avantajı (6 Kasım 2026): altın varak takılıyken her saltanat sonunda +1 ekstra mühür
  let inkSeal = 0;
  if (_vakKey() === "altin") { d.seals++; inkSeal = 1; }
  // Lacivert Tezhip avantajı (13 Kasım 2026): takılıyken her saltanat sonunda +1 akçe.
  if (_vakKey() === "lacivert") { addAkce(1); updateAkceUI(); }
  d.pages.unshift({ s: selectedSultan?.id || "kanuni", y: year, h0: (selectedSultan && SULTAN_HICRI_START[selectedSultan.id]) || hicriYear, h1: hicriYear,
    f: _fermanDoneThisGame, ft: _fermanTotalThisGame, c: cause, ev: top ? [top.n, top.ne, top.t, top.te] : null, sl: _fermanDoneThisGame + deathSeal + inkSeal,
    tr: (_dipState && _dipState.treaties.slice()) || [] });
  d.pages = d.pages.slice(0, DEFTER_MAX_PAGES);
  _defterSet(d);
  _defterSealsThisGame = _fermanDoneThisGame + deathSeal + inkSeal;
  _defterIhsanThisGame = _defterClaimIhsan();
}
// Birikmiş mühür eşikleri için akçe ihsanı (bir kez)
function _defterClaimIhsan() {
  const d = _defterGet(); const due = Math.floor(d.seals / DEFTER_IHSAN_EVERY);
  const claimed = d.claimed || 0;
  if (due > claimed) { addAkce((due - claimed) * DEFTER_IHSAN_AKCE); d.claimed = due; _defterSet(d); updateAkceUI(); return (due - claimed) * DEFTER_IHSAN_AKCE; }
  return 0;
}
function _miniSeal(on, big) {
  const r = big ? 13 : 10.5;
  return on
    ? `<svg class="df-seal on${big ? " big" : ""}" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="${r + 1.5}" fill="#7a1a12" opacity=".35"/><circle cx="15" cy="15" r="${r}" fill="url(#dfw)"/><circle cx="15" cy="15" r="${r - 3.2}" fill="none" stroke="#e8c84a" stroke-width=".9"/><path d="M15 ${15 - r * 0.42}l1.3 3.4 3.6.2-2.8 2.2 1 3.5-3.1-2-3.1 2 1-3.5-2.8-2.2 3.6-.2z" fill="#e8c84a" transform="translate(0 0.6) scale(1)"/></svg>`
    : `<svg class="df-seal${big ? " big" : ""}" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="${r}" fill="none" stroke="#8a6a3a" stroke-width=".8" stroke-dasharray="1.6 1.6" opacity=".7"/>${big ? `<text x="15" y="18.2" text-anchor="middle" font-family="Cinzel, serif" font-size="8.5" font-weight="700" fill="#8a5a10">+${DEFTER_IHSAN_AKCE}</text>` : ""}</svg>`;
}
function showDefter(startPage) {
  const en = window.LANG === 'en', d = _defterGet();
  const S = { kanuni: ["Kanunî Sultan Süleyman", "Suleiman the Magnificent"], yavuz: ["Yavuz Sultan Selim", "Selim the Grim"], murad3: ["Sultan III. Murad", "Sultan Murad III"], murad4: ["Sultan IV. Murad", "Sultan Murad IV"], ahmed3: ["Sultan III. Ahmed", "Sultan Ahmed III"] };
  let idx = Math.max(0, Math.min(d.pages.length - 1, startPage || 0));
  const ov = document.createElement("div");
  ov.id = "defter-overlay";
  const pageHTML = () => {
    if (!d.pages.length) return `<div class="df-empty">${en ? "No reign has been recorded yet. Your first page is written when your first reign ends." : "Henüz kaydedilmiş bir saltanat yok. İlk sayfan, ilk saltanatın bittiğinde yazılır."}</div>`;
    const p = d.pages[idx], no = d.pages.length - idx;
    const ev = p.ev ? `<div class="df-ev"><span>${en ? "The great event" : "En büyük olay"}</span>${en ? p.ev[1] : p.ev[0]} · “${en ? p.ev[3] : p.ev[2]}”</div>` : "";
    const dt = DEATH_TITLES[p.c] ? DEATH_TITLES[p.c][en ? 1 : 0] : (en ? "Unknown" : "Bilinmiyor");
    return `<div class="df-no">${en ? `PAGE ${no}` : `SAYFA ${no}`}</div>
      ${_kaftanImg("df-kaftan")}<div class="df-name">${en ? `Grand Vizier under ${(S[p.s] || S.kanuni)[1]}` : `${(S[p.s] || S.kanuni)[0]}'ın Sadrazamı`.replace("Selim'ın", "Selim'in").replace("Murad'ın", "Murad'ın")}</div>
      <div class="df-rows">
        <div><span>${en ? "Reign" : "Saltanat"}</span><b>${p.h0}–${p.h1} ${en ? "AH" : "H."} · ${p.y} ${en ? (p.y === 1 ? "year" : "years") : "yıl"}</b></div>
        <div><span>${en ? "Decrees" : "Fermanlar"}</span><b>${p.f} / ${p.ft}</b></div>
        <div><span>${en ? "The end" : "Son"}</span><b>${dt}</b></div>
        <div><span>${en ? "Seals earned" : "Kazanılan mühür"}</span><b>${p.sl || 0}</b></div>
        ${Array.isArray(p.tr) && p.tr.length ? `<div><span>${en ? "Treaties" : "Antlaşmalar"}</span><b>${p.tr.filter(k => DIP_STATES[k]).map(k => DIP_STATES[k].treaty[en ? 1 : 0]).join(" · ")}</b></div>` : ""}
      </div>${ev}`;
  };
  const trackHTML = () => {
    const n = d.seals, nextM = (Math.floor(n / DEFTER_IHSAN_EVERY) + 1) * DEFTER_IHSAN_EVERY, from = nextM - DEFTER_IHSAN_EVERY;
    const cells = []; for (let i = from; i < nextM; i++) cells.push(_miniSeal(i < n, i === nextM - 1));
    return `<div class="df-total"><b>${n}</b><span>${en ? "SEALS" : "MÜHÜR"}</span></div>
      <div class="df-track">${cells.join("")}</div>
      <div class="df-next">${en ? `${nextM - n} more seal${nextM - n === 1 ? "" : "s"} · a gift of ${DEFTER_IHSAN_AKCE} akce from the Divan` : `${nextM - n} mühür sonra · Divan'dan ${DEFTER_IHSAN_AKCE} akçe ihsan`}</div>
      <div class="df-how"><span>${en ? "How seals are earned" : "Mühür nasıl kazanılır"}</span>${en ? "Fulfil the Sultan's decree: 1 seal. Meet an end you have never met before: 1 seal." : "Padişah fermanını yerine getir: 1 mühür. Daha önce görmediğin bir sonla karşılaş: 1 mühür."}</div>
      <div class="df-stat">${en ? `${d.fermans} decrees fulfilled · ${d.deaths.length} different ends` : `${d.fermans} ferman yerine getirildi · ${d.deaths.length} farklı son`}</div>`;
  };
  ov.innerHTML = `<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="dfw" cx="38%" cy="32%"><stop offset="0" stop-color="#d4473a"/><stop offset=".75" stop-color="#8a1d12"/><stop offset="1" stop-color="#5e110a"/></radialGradient></defs></svg>
    <div class="df-book">
      <div class="df-title">${en ? "THE VIZIERS' LEDGER" : "VEZİRLER DEFTERİ"}</div>
      <div class="df-spread">
        <div class="df-page df-left"><div class="df-pagein">${pageHTML()}</div>
          ${d.pages.length > 1 ? `<div class="df-nav"><button type="button" class="df-prev" aria-label="${en ? "Older" : "Önceki"}">‹</button><span>${idx + 1} / ${d.pages.length}</span><button type="button" class="df-next-btn" aria-label="${en ? "Newer" : "Sonraki"}">›</button></div>` : ""}</div>
        <div class="df-page df-right">${trackHTML()}<button type="button" class="df-paths">${en ? "PATHS OF FATE" : "KADER YOLLARI"} · ${d.end.done.length}/${ENDINGS.length}</button><div class="df-pseal">${_personalSealSVG()}</div></div>
      </div>
      <button type="button" class="df-close">${en ? "CLOSE" : "KAPAT"}</button>
    </div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  const flip = (dir) => {
    const ni = idx + dir; if (ni < 0 || ni >= d.pages.length) return;
    const pg = ov.querySelector(".df-left");
    pg.classList.remove("flip-l", "flip-r"); void pg.offsetWidth; pg.classList.add(dir > 0 ? "flip-l" : "flip-r");
    setTimeout(() => { idx = ni; ov.querySelector(".df-pagein").innerHTML = pageHTML(); const sp = ov.querySelector(".df-nav span"); if (sp) sp.textContent = `${idx + 1} / ${d.pages.length}`; }, 180);
  };
  ov.querySelector(".df-prev")?.addEventListener("click", () => flip(1));
  ov.querySelector(".df-next-btn")?.addEventListener("click", () => flip(-1));
  ov.querySelector(".df-close").onclick = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 300); };
  ov.querySelector(".df-paths").onclick = () => showKaderYollari();
}

// ── Sonlar ve Nişanlar (4 Ekim 2026, kullanıcı onayı D) ─────────────────────
// Her son 3 duraklı bir yol: I ve II herhangi bir saltanatta tamamlanır ve Defter'e
// KALICI işlenir; III tek ve uzun bir saltanatta (12+, Kanun 15+, Pargalı 10+ yıl) yıl
// sonunda bakılır. Son gelince oyun BİTMEZ: sahne + Nişan (o saltanatta hemen işler),
// Defter'e +2 mühür. Sonraki saltanatların başında kazanılmış nişanlardan biri "Miras"
// olarak seçilir (yarı güç). Ömür boyu 3 son + 20. yıl → menüde "Emekliliğini İste".
const ENDINGS = [
  { id: "amire", tr: "Hazine-i Amire", en: "The Imperial Treasury", minY: 12,
    st: [["Defterdar ile Müttefik ol.", "Become allies with the Treasurer."], ["Hazine yıl boyu 80'in üstünde dursun.", "Keep the Treasury above 80 for a whole year."], ["12. yıl · Defterdar Can Dostu · yıl sonunda Hazine ≥ 60", "Year 12 · the Treasurer a sworn friend · Treasury ≥ 60 at year's end"]],
    text: ["Defterdar'ın defterinde ilk kez kırmızı mürekkep kalmadı. Ceneviz bankerleri artık senden borç istiyor.", "For the first time there is no red ink left in the Treasurer's ledger. The Genoese bankers now ask you for loans."],
    nisan: ["Altın Akış", "Golden Flow"], nd: ["Her yıl başında Hazine +6", "Treasury +6 at the start of every year"] },
  { id: "fetih", tr: "Fetihname", en: "The Book of Conquest", minY: 12,
    st: [["Ömür boyu 2 sefer zaferi.", "Win 2 campaigns across your reigns."], ["Yeniçeri Ağası ile Can Dostu ol.", "Become sworn friends with the Janissary Commander."], ["12. yıl · son 3 fermanın hepsi yerine gelmiş · Ordu ≥ 60", "Year 12 · your last 3 decrees fulfilled · Army ≥ 60"]],
    text: ["Sancakların Belgrad'dan Bağdat'a kadar dalgalanıyor. Ocak, adını kazanların başında anıyor.", "Your banners fly from Belgrade to Baghdad. The corps speaks your name around its cauldrons."],
    nisan: ["Fetih Kılıcı", "Sword of Conquest"], nd: ["Ordu'ya gelen olumsuz etkiler −%20", "Negative effects on the Army −20%"] },
  { id: "kanun", tr: "Kanun-ı Divan", en: "The Law of the Divan", minY: 15,
    st: [["Bir Huzur Yılı yaşa (dört güç de yıl boyu 35–65).", "Live a Year of Peace (all four powers 35–65 all year)."], ["Ömür boyu 10 ferman yerine getir.", "Fulfil 10 decrees across your reigns."], ["15. yıl · son 3 yılın hepsi Huzur Yılı", "Year 15 · each of the last 3 years a Year of Peace"]],
    text: ["On beş yıldır Divan'da tek bir kılıç çekilmedi. Kadılar kararlarını senin kanunnamene bakarak veriyor.", "For fifteen years no sword has been drawn in the Divan. The judges rule by your book of law."],
    nisan: ["Adaletname", "Writ of Justice"], nd: ["Her yıl başında Sultan sabrı +5", "Sultan's patience +5 at the start of every year"] },
  { id: "fetva", tr: "Fetva Kalkanı", en: "The Fatwa Shield", minY: 12,
    st: [["Şeyhülislam ile Müttefik ol.", "Become allies with the Şeyhülislam."], ["Divan Oturumu'nda Şeyhülislam'ı ömür boyu 3 kez destekle.", "Back the Şeyhülislam 3 times in Divan sessions across your reigns."], ["12. yıl · Şeyhülislam Can Dostu · Ulema ≥ 60", "Year 12 · the Şeyhülislam a sworn friend · Ulema ≥ 60"]],
    text: ["Şeyhülislam cuma hutbesinde adını duaya kattı. Medreselerde artık senin vakfiyelerin okunuyor.", "The Şeyhülislam added your name to the Friday prayer. Your endowment deeds are now read in the madrasas."],
    nisan: ["Şeyhülislam'ın Duası", "The Şeyhülislam's Prayer"], nd: ["Ulema ölümünden bir kez kurtulursun", "Saves you once from an Ulema death"] },
  { id: "valide", tr: "Valide'nin Gölgesi", en: "The Valide's Shadow", minY: 12,
    st: [["Tek saltanatta 4 Sultan mektubunun hepsini al.", "Receive all 4 of the Sultan's letters in one reign."], ["Valide Sultan ile Can Dostu ol.", "Become sworn friends with the Valide Sultan."], ["12. yıl · Şehzade'nin meydan okumasını atlatmış ol", "Year 12 · having survived the Prince's challenge"]],
    text: ["Valide Sultan seni harem kapısında karşıladı: \"Oğlumun tahtı senin omzunda durdu.\"", "The Valide Sultan met you at the harem gate: \"My son's throne has rested on your shoulders.\""],
    nisan: ["Harem Kapısı", "The Harem Gate"], nd: ["Saray'a gelen olumlu etkiler +%15", "Positive effects on the Palace +15%"] },
  { id: "rakip", tr: "Rakibin Düşüşü", en: "The Rival's Fall", minY: 12,
    st: [["Gizli haini bul.", "Uncover the hidden traitor."], ["Rakip Vezir'in devrilme zincirini tamamla.", "Complete the Rival Vizier's downfall chain."], ["12. yıl · Rakip Vezir'in komplosunu atlatmış ol", "Year 12 · having survived the Rival Vizier's plot"]],
    text: ["Rakip Vezir'in koltuğu boş. Divan'da artık kimse senin sözünün üstüne söz söylemiyor.", "The Rival Vizier's seat is empty. No one in the Divan speaks over your word any more."],
    nisan: ["Boş Koltuk", "The Empty Seat"], nd: ["Rakip Vezir kartları gelmez", "The Rival Vizier's cards no longer come"] },
  { id: "pargali", tr: "Pargalı'nın İzinde", en: "In Pargalı's Footsteps", minY: 10, secret: true,
    st: [["Pargalı'nın Sırrı'nın 7 sayfasını topla.", "Collect all 7 pages of Pargalı's Secret."], ["Sırrın sonunu seç.", "Choose how the secret ends."], ["10. yıl · Casuslar Başı ile Müttefik", "Year 10 · allies with the Spymaster"]],
    text: ["Pargalı'nın son mektubu yerine ulaştı. Onun göremediğini sen gördün: mührü taşıyan elin kime ait olduğunu.", "Pargalı's last letter reached its destination. You saw what he never did: whose hand truly carries the seal."],
    nisan: ["Mektup Mührü", "The Letter Seal"], nd: ["Kâtibin Notu saltanat başına bir kez bedava", "One free Scribe's Note per reign"] },
];
const ENDING_RETIRE_ENDS = 3, ENDING_RETIRE_YEAR = 20;
let _endState = null;
function _endFresh() { return { yMin: { ...stats }, yMax: { ...stats }, huzur: 0, lastF: [], sehzadeOk: false, nisan: [], miras: null, katibFree: false, ulemaSaved: false }; }
function _endP(d, id) { d.end.p[id] = d.end.p[id] || [false, false]; return d.end.p[id]; }
function _endTrack() { // decide() sonunda: yılın en düşük/en yüksek değerleri
  if (!_endState) return;
  for (const k of Object.keys(stats)) { _endState.yMin[k] = Math.min(_endState.yMin[k] ?? stats[k], stats[k]); _endState.yMax[k] = Math.max(_endState.yMax[k] ?? stats[k], stats[k]); }
}
function _endStationDone(id, idx) {
  const d = _defterGet(), p = _endP(d, id);
  if (p[idx] || d.end.done.includes(id)) return;
  p[idx] = true; _defterSet(d);
  const e = ENDINGS.find(x => x.id === id), en = window.LANG === 'en';
  const txt = en ? `Path of ${e.en} · Station ${idx ? "II" : "I"} complete` : `${e.tr} yolu · Durak ${idx ? "II" : "I"} tamam`;
  if (_ysCur) _ysCur.stations.push(txt); else _showEndToast(txt);
}
function _showEndToast(txt) {
  const game = document.getElementById("game"); if (!game) return;
  _notify(`<b>✦ ${txt}</b>`, 2800, "end"); // U-A
}
// advanceYear(): ferman değerlendirmesinden hemen sonra, paywall kontrollerinden ÖNCE
function _endYearClose() {
  if (!_endState || isGameOver) return;
  const y = year, S = _endState, d0 = _defterGet();
  const huzur = Object.keys(stats).every(k => S.yMin[k] >= 35 && S.yMax[k] <= 65);
  S.huzur = huzur ? S.huzur + 1 : 0;
  const lv = (k) => relLevel(k);
  const s1 = { amire: lv("4-defterdar") >= 2, fetih: d0.end.wars >= 2, kanun: huzur, fetva: lv("3-seyhulislam") >= 2, valide: receivedLetters >= 4, rakip: traitorInvestigated >= 2, pargali: getPargaliPages().length >= 7 };
  const s2 = { amire: S.yMin.hazine >= 80, fetih: lv("2-yeniceri") >= 3, kanun: d0.fermans >= 10, fetva: d0.end.dvSeyh >= 3, valide: lv("5-valide-sultan") >= 3, rakip: false, pargali: !!getPargaliEnding() };
  const last3 = S.lastF.slice(-3);
  const s3 = { amire: lv("4-defterdar") >= 3 && stats.hazine >= 60, fetih: last3.length === 3 && last3.every(Boolean) && stats["yeniçeri"] >= 60,
    kanun: S.huzur >= 3, fetva: lv("3-seyhulislam") >= 3 && stats.ulema >= 60, valide: S.sehzadeOk, rakip: !!_relKomploDone["8-rakip-vezir"], pargali: lv("14-casuslar_basi") >= 2 };
  for (const e of ENDINGS) {
    if (s1[e.id]) _endStationDone(e.id, 0);
    if (s2[e.id]) _endStationDone(e.id, 1);
    const d = _defterGet(), p = _endP(d, e.id);
    if (!d.end.done.includes(e.id) && p[0] && p[1] && y >= e.minY && s3[e.id]) _endReach(e);
  }
  S.yMin = { ...stats }; S.yMax = { ...stats };
}
function _endReach(e) {
  const d = _defterGet();
  d.end.done.push(e.id); d.seals += 2; _defterSet(d); _defterClaimIhsan();
  _an("ending", { id: e.id, year });
  if (!_endState.nisan.includes(e.id)) _endState.nisan.push(e.id);
  _fermanEnqueue({ kind: "ending", id: e.id });
}
// Nişan gücü: bu saltanatta kazanıldıysa 1, Miras olarak seçildiyse 0.5
function _nisan(id) { if (!_endState) return 0; if (_endState.nisan.includes(id)) return 1; return _endState.miras === id ? 0.5 : 0; }
function _nisanAdjustEffects(fx) {
  const f = _nisan("fetih"), v = _nisan("valide");
  if (!f && !v) return fx;
  const out = { ...fx };
  if (f && typeof out["yeniçeri"] === "number" && out["yeniçeri"] < 0) out["yeniçeri"] = Math.round(out["yeniçeri"] * (1 - 0.2 * f));
  if (v && typeof out.saray === "number" && out.saray > 0) out.saray = Math.round(out.saray * (1 + 0.15 * v));
  return out;
}
function _nisanYearStart() { // advanceYear(), year++ sonrası
  const a = _nisan("amire"); if (a) stats.hazine = Math.min(100, stats.hazine + Math.round(6 * a));
  const k = _nisan("kanun"); if (k) sultanSabir = Math.min(100, sultanSabir + Math.round(5 * k));
}
function _nisanUlemaRescue() { // checkGameOver: Ulema 0'da bir kez
  if (!_nisan("fetva") || _endState.ulemaSaved) return false;
  _endState.ulemaSaved = true; stats.ulema = _nisan("fetva") === 1 ? 30 : 20; updateStatUI();
  _showEndToast(window.LANG === 'en' ? "The Şeyhülislam's Prayer saved you" : "Şeyhülislam'ın Duası seni kurtardı");
  return true;
}
function _showEndingOverlay(id, done) {
  const e = ENDINGS.find(x => x.id === id); if (!e) { done(); return; }
  const en = window.LANG === 'en', d = _defterGet(), n = d.end.done.length;
  const ov = document.createElement("div");
  ov.id = "ending-overlay";
  ov.innerHTML = `<div class="en-img"></div><div class="en-shade"></div>
    <div class="en-box"><div class="en-k">${en ? `AN ENDING · ${n}/${ENDINGS.length}` : `BİR SON · ${n}/${ENDINGS.length}`}</div>
      <svg class="en-medal" viewBox="0 0 70 76" aria-hidden="true"><path d="M22 2h26l-6 20H28z" fill="#6B1A1A" stroke="#e8c84a"/><circle cx="35" cy="46" r="25" fill="#2b1c0b" stroke="#e8c84a" stroke-width="2"/><circle cx="35" cy="46" r="19" fill="none" stroke="#e8c84a" stroke-dasharray="2 2"/><path d="M35 31l4 9.5 10 .4-8 6.3 2.8 9.8-8.8-5.8-8.8 5.8 2.8-9.8-8-6.3 10-.4z" fill="#e8c84a"/></svg>
      ${_kaftanImg("en-kaftan")}<div class="en-title">${en ? e.en : e.tr}</div><p class="en-text">${e.text[en ? 1 : 0]}</p>
      <div class="en-gain"><b>${en ? "ORDER" : "NİŞAN"} · ${e.nisan[en ? 1 : 0].toLocaleUpperCase(en ? 'en' : 'tr')}</b>${e.nd[en ? 1 : 0]}. ${en ? "Active for the rest of this reign; recorded in the Ledger as an Inheritance for future reigns (+2 seals)." : "Bu saltanatın geri kalanında işler; Defter'e Miras olarak işlendi (+2 mühür)."}</div>
      ${n >= ENDING_RETIRE_ENDS ? `<div class="en-ret">${en ? `You have met ${n} endings. Reach year ${ENDING_RETIRE_YEAR} and you may ask to retire from the menu.` : `${n} son gördün. ${ENDING_RETIRE_YEAR}. yıla ulaşınca menüden emekliliğini isteyebilirsin.`}</div>` : ""}
      <button type="button" class="en-btn">${en ? "THE REIGN CONTINUES" : "SALTANAT DEVAM EDİYOR"}</button></div>`;
  document.body.appendChild(ov);
  const pre = new Image(); pre.onload = () => { ov.querySelector(".en-img").style.backgroundImage = `url('${pre.src}')`; ov.classList.add("has-img"); }; pre.src = `assets/endings/end-${id}.jpg`;
  requestAnimationFrame(() => ov.classList.add("on"));
  try { Haptics.achievement(); if (window.playAchievement) playAchievement(); } catch (err) {}
  ov.querySelector(".en-btn").onclick = () => { ov.classList.remove("on"); setTimeout(() => { ov.remove(); done(); }, 400); };
}
// Yeni saltanat başında Miras seçimi (kazanılmış son varsa)
function _pickMiras(next) {
  const d = _defterGet();
  if (!d.end.done.length || !_endState) { next(); return; }
  const en = window.LANG === 'en';
  const ov = document.createElement("div"); ov.className = "info-panel-overlay"; ov.id = "miras-overlay";
  const half = (s) => s.replace(/\+6/, "+3").replace(/\+5/, "+3").replace(/−%20/, "−%10").replace(/−20%/, "−10%").replace(/\+%15/, "+%8").replace(/\+15%/, "+8%");
  ov.innerHTML = `<div class="ip-box"><div class="ip-title">${en ? "INHERITANCE" : "MİRAS"}</div><div class="ip-div"></div>
    <p>${en ? "Choose one Order your predecessors earned. It works at half strength in this reign." : "Seleflerinin kazandığı nişanlardan birini seç. Bu saltanatta yarı güçle işler."}</p>
    <div class="miras-list">${d.end.done.map(id => { const e = ENDINGS.find(x => x.id === id); return e ? `<button type="button" class="miras-opt" data-id="${id}"><b>${e.nisan[en ? 1 : 0]}</b><span>${half(e.nd[en ? 1 : 0])}${id === "fetva" ? (en ? " (Ulema returns to 20)" : " (Ulema 20'ye döner)") : ""}</span></button>` : ""; }).join("")}</div>
    <button type="button" class="miras-none">${en ? "Begin without an inheritance" : "Mirassız başla"}</button></div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("on"));
  const finish = (id) => { _endState.miras = id; ov.classList.remove("on"); setTimeout(() => { ov.remove(); next(); }, 300); };
  ov.querySelectorAll(".miras-opt").forEach(b => b.onclick = () => finish(b.dataset.id));
  ov.querySelector(".miras-none").onclick = () => finish(null);
}
// Defter → Kader Yolları
function showKaderYollari() {
  const en = window.LANG === 'en', d = _defterGet();
  const ov = document.createElement("div"); ov.className = "info-panel-overlay";
  const rows = ENDINGS.map(e => {
    const p = d.end.p[e.id] || [false, false], done = d.end.done.includes(e.id);
    const hidden = e.secret && !p[0] && !done;
    const st = e.st.map((s, i) => { const ok = done || (i < 2 && p[i]); return `<li class="${ok ? "ok" : ""}"><i>${ok ? "✓" : ["I", "II", "III"][i]}</i>${hidden && i > 0 ? "???" : s[en ? 1 : 0]}</li>`; }).join("");
    return `<div class="ky-row ${done ? "done" : ""}"><div class="ky-h"><b>${hidden ? "???" : (en ? e.en : e.tr)}</b>${done ? `<em>${en ? "REACHED" : "ULAŞILDI"}</em>` : ""}</div><ol>${st}</ol><div class="ky-n">${en ? "Order" : "Nişan"}: ${hidden ? "???" : `${e.nisan[en ? 1 : 0]} · ${e.nd[en ? 1 : 0]}`}</div></div>`;
  }).join("");
  ov.innerHTML = `<div class="ip-box ky-box"><div class="ip-title">${en ? "PATHS OF FATE" : "KADER YOLLARI"}</div><div class="ip-div"></div>
    <p class="dh-note">${en ? "Stations I and II can be completed in any reign and are kept forever. Station III needs one long reign." : "I. ve II. duraklar herhangi bir saltanatta tamamlanır ve hep kalır. III. durak tek, uzun bir saltanat ister."}</p>
    <div class="ky-list">${rows}</div>
    <div class="ky-ret">${en ? `Grand ending · Ask to Retire: ${d.end.done.length}/${ENDING_RETIRE_ENDS} endings and a reign reaching year ${ENDING_RETIRE_YEAR}.` : `Büyük son · Emekliliğini İste: ${d.end.done.length}/${ENDING_RETIRE_ENDS} son ve ${ENDING_RETIRE_YEAR}. yıla ulaşan bir saltanat.`}</div>
    <button type="button">${en ? "CLOSE" : "KAPAT"}</button></div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("on"));
  ov.querySelector(".ip-box > button").onclick = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 300); };
}
function _canRetire() { return !isGameOver && year >= ENDING_RETIRE_YEAR && _defterGet().end.done.length >= ENDING_RETIRE_ENDS; }
function askRetirement() {
  const en = window.LANG === 'en';
  const ov = document.createElement("div"); ov.className = "info-panel-overlay";
  ov.innerHTML = `<div class="ip-box"><div class="ip-title">${en ? "ASK TO RETIRE" : "EMEKLİLİĞİNİ İSTE"}</div><div class="ip-div"></div>
    <p>${en ? "You will hand the seal back to the Sultan with honour. This reign ends here, not in death: a golden page in the Ledger and 5 seals." : "Mührü Sultan'a onurla geri vereceksin. Bu saltanat ölümle değil, burada biter: Defter'e altın sayfa ve 5 mühür."}</p>
    <button type="button" class="se-save">${en ? "HAND BACK THE SEAL" : "MÜHRÜ TESLİM ET"}</button><button type="button" class="miras-none">${en ? "Not yet" : "Henüz değil"}</button></div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("on"));
  const close = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 300); };
  ov.querySelector(".miras-none").onclick = close;
  ov.querySelector(".se-save").onclick = () => {
    close();
    const d = _defterGet(); d.end.retired = (d.end.retired || 0) + 1; d.seals += 5; _defterSet(d); _defterClaimIhsan();
    isGameOver = false;
    _actuallyTriggerGameOver(en ? "The Sultan called you before him and took back the seal with his own hand: \"You have served this state enough.\" You grew old in a waterside mansion, looking out over the Bosphorus."
      : "Sultan seni huzuruna çağırdı ve mührü kendi eliyle geri aldı: \"Bu devlete yetecek kadar hizmet ettin.\" Boğaz'a bakan bir yalıda yaşlandın.", "emeklilik");
  };
}

// ── Yıl Sonu (4 Ekim 2026) ─────────────────────────────────────────────
// Yıl dönümünde art arda açılan pencereler (ferman sonucu, durak bildirimleri,
// 5. yıllarda Yıl Özeti kartı, paywall) tek bir ekranda birleşti. Sıra ferman
// kuyruğu üzerinden: Yıl Sonu → (varsa) Son → (ücretsiz 2. yıl) paywall → yeni
// ferman. Hiçbir pencere kendiliğinden kapanmaz; Yıl Sonu kendi düğmesini bekler.
// Dönümde biriken özel kartlar (_ysDefer) birkaç kart sonraya dağıtılır.
let _ysCur = null;          // advanceYear sürerken doldurulan ekran verisi
let _ysSnap1 = null, _ysSnap5 = null; // yıl / beş yıl başındaki barlar
let _ysDeferred = [];       // [{ at, card }]
let _ysLastYear = 0;        // ekranı gösterilen son yıl (satın alma sonrası ikinci çağrı için)
function _ysReset(saved) {
  const o = saved && typeof saved === "object" ? saved : {};
  _ysCur = null; _ysSnap1 = o.s1 || null; _ysSnap5 = o.s5 || null;
  _ysDeferred = Array.isArray(o.def) ? o.def.filter(d => d && d.card && typeof d.at === "number") : [];
  _ysLastYear = o.last || 0;
  document.getElementById("yil-sonu")?.remove();
}
function _ysStart() {
  const item = { kind: "yearend", endedYear: year, stations: [], ferman: null };
  if (_yearClosedFor !== year) _an("year_end", { year, saray: stats.saray, ordu: stats["yeniçeri"], ulema: stats.ulema, hazine: stats.hazine, sabir: sultanSabir, cards: cardsPlayed });
  _fermanQueue.push(item); // önce Yıl Sonu, sonra bu dönümde sıraya girenler
  return item;
}
function _ysAfter(fn) {
  if (_ysCur) _fermanEnqueue({ kind: "call", fn }); else fn();
}
function _ysDefer(card, n) { _ysDeferred.push({ at: cardsPlayed + n, card }); }
function _ysReleaseDeferred() {
  if (!_ysDeferred.length) return;
  const due = _ysDeferred.filter(d => cardsPlayed >= d.at);
  if (!due.length) return;
  _ysDeferred = _ysDeferred.filter(d => cardsPlayed < d.at);
  due.forEach(d => forcedQueue.push(d.card));
}
function _ysModalOpen() {
  if (_fermanShowing || _fermanKickT || _fermanQueue.length) return true; // pencereler arası boşluk da sayılır
  return !!document.querySelector("#dip-summit, #yil-sonu, #ferman-overlay, #ending-overlay, #sultan-event-overlay, #paywall-screen.visible, #free-limit-overlay, #death-scene, #divan-overlay, #divan-oturumu, #culus-overlay, #miras-overlay, #lutuf-overlay, #oteki-ov");
}
function _ysFinish() {
  const item = _ysCur; _ysCur = null;
  if (!item) return;
  const ey = item.endedYear, base = (selectedSultan && selectedSultan.stats) || stats;
  const five = ey > 0 && ey % 5 === 0;
  const from = five ? (_ysSnap5 || base) : (_ysSnap1 || base);
  item.five = five;
  item.d = {}; Object.keys(stats).forEach(k => { item.d[k] = Math.round((stats[k] ?? 50) - (from[k] ?? 50)); });
  item.hy = hicriYear;
  item.lines = chronicle.filter(e => e.y === ey).sort((a, b) => b.sc - a.sc).slice(0, 3);
  if (ey === _ysLastYear || isGameOver) item.skip = true; else _ysLastYear = ey;
  _ysSnap1 = { ...stats };
  if (five) _ysSnap5 = { ...stats };
  try { _nuxYearReward(item); } catch (e) {} // Y5-A
  try { _earnY2(item); } catch (e) {} // kazanılan kozmetik (2. yıl, bir kez)
  _fermanKick(350);
}
const YS_NAMES = { // [artı, eksi] × [tr, en]
  saray:      [["İhtişam Yılı", "Year of Splendour"], ["Entrika Yılı", "Year of Intrigue"]],
  "yeniçeri": [["Kılıç Yılı", "Year of the Sword"], ["Kazan Kaldırma Yılı", "Year of Unrest"]],
  ulema:      [["Takva Yılı", "Year of Piety"], ["Fitne Yılı", "Year of Discord"]],
  hazine:     [["Bereket Yılı", "Year of Plenty"], ["Kıtlık Yılı", "Year of Want"]],
};
function _ysYearName(d, en) {
  let best = null, mag = 0;
  for (const [k, v] of Object.entries(d)) if (YS_NAMES[k] && Math.abs(v) > mag) { mag = Math.abs(v); best = k; }
  if (!best || mag < 8) return en ? "Year of Calm" : "Huzur Yılı";
  return YS_NAMES[best][d[best] > 0 ? 0 : 1][en ? 1 : 0];
}
// K6 (7 Ekim 2026): "Tarihte bu yıl" — yalnız iyi belgelenmiş olaylar, yalnız kendi sultanının
// döneminde, yalnız hesaplanan miladi yıl olayın yılına eşitse. Olayın gerçek yılı satırda yazar.
// Bilerek DIŞARIDA: oyunda oynanan Devletin Kaderi düğümleri (1517, 1519, 1529, 1538, 1589, 1590, 1635, 1638, 1711, 1730),
// oyuncunun sultanının ölümü/tahttan inişi ve gerçek sadrazamların idamı (oyuncu sadrazamdır).
const TARIH_OLAYLARI = [
  ["yavuz", 1514, "Çaldıran'da Safevi ordusu yenildi.", "The Safavid army was defeated at Chaldiran."],
  ["yavuz", 1516, "Mercidabık'ta Memlük ordusu yenildi.", "The Mamluk army was defeated at Marj Dabiq."],
  ["kanuni", 1521, "Belgrad fethedildi.", "Belgrade was conquered."],
  ["kanuni", 1522, "Rodos, uzun bir kuşatmanın ardından teslim oldu.", "Rhodes surrendered after a long siege."],
  ["kanuni", 1526, "Mohaç'ta Macar ordusu yenildi.", "The Hungarian army was defeated at Mohács."],
  ["kanuni", 1532, "Alman Seferi'nde Güns kalesi kuşatıldı.", "On the German campaign the fortress of Güns (Kőszeg) was besieged."],
  ["kanuni", 1534, "Irakeyn Seferi'nde Bağdat alındı.", "Baghdad was taken in the campaign of the Two Iraqs."],
  ["kanuni", 1541, "Budin, Osmanlı eyaleti oldu.", "Buda became an Ottoman province."],
  ["kanuni", 1551, "Trablusgarp alındı.", "Tripoli in North Africa was taken."],
  ["kanuni", 1553, "Şehzade Mustafa, Ereğli'de idam edildi.", "Prince Mustafa was executed at Ereğli."],
  ["kanuni", 1555, "Safevilerle Amasya Antlaşması imzalandı.", "The Peace of Amasya was signed with the Safavids."],
  ["kanuni", 1557, "Mimar Sinan'ın Süleymaniye Camii tamamlandı.", "Mimar Sinan's Süleymaniye Mosque was completed."],
  ["kanuni", 1559, "Şehzade Bayezid, Konya'da Şehzade Selim'e yenildi.", "Prince Bayezid was defeated by Prince Selim near Konya."],
  ["kanuni", 1565, "Malta kuşatması başarısız oldu.", "The Siege of Malta failed."],
  ["murad3", 1577, "Takiyüddin'in İstanbul Rasathanesi kuruldu.", "Taqi al-Din's Istanbul Observatory was founded."],
  ["murad3", 1578, "Safevilerle uzun bir savaş başladı.", "A long war with the Safavids began."],
  ["murad3", 1580, "Rasathane yıktırıldı; İngiliz tüccarlarına ticaret ahidnamesi verildi.", "The observatory was demolished; English merchants were granted trading privileges."],
  ["murad3", 1585, "Tebriz alındı.", "Tabriz was taken."],
  ["murad3", 1593, "Habsburglarla Uzun Savaş başladı.", "The Long War with the Habsburgs began."],
  ["murad4", 1624, "Bağdat, Safevilerin eline geçti.", "Baghdad fell to the Safavids."],
  ["murad4", 1633, "Büyük Cibali yangını; ardından kahvehaneler kapatıldı.", "The great Cibali fire; the coffeehouses were closed afterwards."],
  ["murad4", 1639, "Safevilerle Kasr-ı Şirin Antlaşması imzalandı.", "The Treaty of Qasr-e Shirin (Zuhab) was signed with the Safavids."],
  ["ahmed3", 1709, "İsveç Kralı XII. Karl, Poltava yenilgisinden sonra Osmanlı topraklarına sığındı.", "King Charles XII of Sweden took refuge in Ottoman lands after Poltava."],
  ["ahmed3", 1715, "Mora geri alındı.", "The Morea was recovered."],
  ["ahmed3", 1716, "Petervaradin'de Avusturya ordusuna yenilgi.", "Defeat by the Austrian army at Petrovaradin."],
  ["ahmed3", 1717, "Belgrad, Avusturya'nın eline geçti.", "Belgrade fell to Austria."],
  ["ahmed3", 1718, "Pasarofça Antlaşması imzalandı.", "The Treaty of Passarowitz was signed."],
  ["ahmed3", 1720, "Yirmisekiz Çelebi Mehmed Efendi elçi olarak Paris'e gönderildi.", "Yirmisekiz Çelebi Mehmed Efendi was sent to Paris as ambassador."],
  ["ahmed3", 1727, "İbrahim Müteferrika'ya matbaa izni verildi.", "İbrahim Müteferrika was granted permission to open a printing press."],
  ["ahmed3", 1729, "Müteferrika matbaasında ilk kitap, Vankulu Lügati basıldı.", "The first book of Müteferrika's press, the Vankulu Dictionary, was printed."]
];
function _showYearEnd(item, done) {
  document.getElementById("yil-sonu")?.remove();
  const en = window.LANG === 'en', ey = item.endedYear;
  const esc = (t) => String(t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const greg = Math.round(item.hy * 0.970224 + 621.5643);
  const sub = item.five
    ? (en ? `AD ${greg} · YEARS ${Math.max(1, ey - 4)}–${ey}` : `M. ${greg} · ${Math.max(1, ey - 4)}–${ey}. YILLAR`)
    : (en ? `AD ${greg} · YEAR ${ey} COMPLETE` : `M. ${greg} · ${ey}. YIL TAMAM`);
  const lines = item.lines.length
    ? item.lines.map(e => `<li${e.k === "crisis" || e.k === "knot" ? ' class="h"' : ""}><b>${esc(en ? e.ne : e.n)}</b> — ${esc(en ? e.te : e.t)}</li>`).join("")
    : `<li class="h">${en ? "A quiet year in the Divan." : "Divan sakin bir yıl geçirdi."}</li>`;
  const SL = [["saray", "SARAY", "PALACE"], ["yeniçeri", "ORDU", "ARMY"], ["ulema", "ULEMA", "CLERGY"], ["hazine", "HAZİNE", "TREASURY"]];
  const deltas = SL.map(([k, tr, enL]) => { const v = item.d[k] || 0; return `<div>${en ? enL : tr}<b class="${v > 0 ? "up" : v < 0 ? "dn" : ""}">${v > 0 ? "+" + v : v < 0 ? "−" + Math.abs(v) : "0"}</b></div>`; }).join("");
  const f = item.ferman;
  const fm = f ? `<div class="ys-a6 ${f.ok ? "ok" : "fail"}">${_waxSeal(f.ok ? "ok" : "fail")}<span><b>${f.ok ? (en ? "DECREE FULFILLED" : "FERMAN YERİNE GETİRİLDİ") : (en ? "DECREE FAILED" : "FERMAN YERİNE GETİRİLEMEDİ")}</b>${esc(f.reward)}</span></div>${_fermanAfHTML(f, en)}` : "";
  const st = item.stations.map(t => `<div class="ys-stn">✦ ${esc(t)}</div>`).join("");
  const goesOn = !isPaywalled && !_fermanQueue.some(q => q.kind === "ending" || q.kind === "call");
  const btn = goesOn ? (en ? "NEW DECREE ›" : "YENİ FERMAN ›") : (en ? "CONTINUE ›" : "DEVAM ›");
  const ov = document.createElement("div");
  ov.id = "yil-sonu";
  ov.innerHTML = `<div class="ys-in">
    <div class="ys-a1">${item.five ? (en ? "FIVE YEARS HAVE PASSED" : "BEŞ YILIN SONU") : (en ? "ANOTHER YEAR HAS PASSED" : "BİR YIL DAHA GEÇTİ")}</div>
    <div class="ys-a2">${item.hy}<small>${sub}</small></div>
    <div class="ys-a3">— ${_ysYearName(item.d, en)} —</div>
    ${(() => { const ev = selectedSultan && !isPasaMode ? TARIH_OLAYLARI.find(e => e[0] === selectedSultan.id && e[1] === greg) : null;
      return ev ? `<div class="ys-tarih"><span>${en ? "IN HISTORY" : "TARİHTE"} · ${ev[1]}</span>${esc(en ? ev[3] : ev[2])}</div>` : ""; })()}
    <ul class="ys-a4">${lines}</ul>
    <div class="ys-a5">${deltas}</div>
    ${fm}${st ? `<div class="ys-a6b">${st}</div>` : ""}
    <div class="ys-na"></div>
    <button type="button" class="ys-a7">${btn}</button></div>`;
  document.body.appendChild(ov);
  // B-B (2 Aralık 2026): ilk yılın sonunda, tören içinde satır içi bildirim sorusu (yarınki hediye somut)
  if (ey === 1) { try { if (window.Notif && !isGameOver) Notif.ask("y1", ov.querySelector(".ys-na"), { gift: _tomorrowGiftAmt() }); } catch (e) {} }
  if (f) _fermanAfBind(ov, f);
  if (window.playYearAdvance) { /* yıl sesi advanceYear'da zaten çaldı */ }
  const steps = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"];
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timers = [];
  const showAll = () => { timers.forEach(clearTimeout); steps.forEach(c => ov.classList.add(c)); };
  requestAnimationFrame(() => {
    ov.classList.add("on");
    if (reduce) showAll(); else steps.forEach((c, i) => timers.push(setTimeout(() => ov.classList.add(c), 200 + i * 340)));
  });
  ov.addEventListener("click", (ev) => { if (!ev.target.closest(".ys-a7")) showAll(); });
  const b = ov.querySelector(".ys-a7");
  b.onclick = () => {
    b.disabled = true; showAll();
    ov.classList.remove("on");
    setTimeout(() => { ov.remove(); done(); }, 320);
  };
}

// ── Dönemler (4 Ekim 2026) ─────────────────────────────────────────────
// Her sultanın dönemi kendi kart setini getirir (cards.json "era" alanı). Dönem
// kartları normal havuzda değildir; her kartta ERA_PICK_CHANCE ile ayrı çekilir,
// oyun başına en çok 2 kez (sayaçsız dönemde 1). Sayaç tek sayıdır (0–100):
//   murad3 Harem Nüfuzu — 60+ iken Saray kayıpları %25 hafif; 80+ "taslaklar" krizi
//   murad4 Sultan'ın Gözü — 75+ her kart sabır +, 20− her kart sabır −; dönemde sabır 2x
//   ahmed3 Halkın Öfkesi — sayaçsız dönem kartı +2, yıl sonu +5; 50+ Patrona, 90+ isyan
const ERA_DEFS = {
  kanuni: { tr: "Zirve", en: "The Zenith", meter: null },
  murad3: { tr: "Kadınlar Saltanatı", en: "Sultanate of Women", meter: ["HAREM NÜFUZU", "HAREM INFLUENCE"], start: 20, hot: 80 },
  murad4: { tr: "Yasaklar", en: "The Prohibitions", meter: ["SULTAN'IN GÖZÜ", "SULTAN'S EYE"], start: 40, hot: 75, cold: 20 },
  ahmed3: { tr: "Lale Devri", en: "Tulip Era", meter: ["HALKIN ÖFKESİ", "PUBLIC ANGER"], start: 20, hot: 50 },
};
const ERA_PICK_CHANCE = 0.3;
const ERA_REPEAT_GAP = 24; // kriz/isyan kartı en erken bu kadar kart sonra yeniden
let _eraState = { m: 0, crisisAt: -999 };
function _eraDef() { return (selectedSultan && ERA_DEFS[selectedSultan.id]) || null; }
function _eraReset(saved) {
  const def = _eraDef();
  // Lale Bahçesi avantajı (13 Kasım 2026): III. Ahmed'de Halkın Öfkesi göstergesi 5 puan daha düşük başlar.
  const laleBonus = (def && selectedSultan && selectedSultan.id === "ahmed3" && _odaSel() === "lale") ? 5 : 0;
  _eraState = (saved && typeof saved === "object")
    ? { m: Math.max(0, Math.min(100, +saved.m || 0)), crisisAt: typeof saved.crisisAt === "number" ? saved.crisisAt : -999, yc: saved.yc }
    : { m: def && def.meter ? Math.max(0, def.start - laleBonus) : 0, crisisAt: -999 };
  _renderEraChip();
}
function _eraSabirMul() { return selectedSultan && selectedSultan.id === "murad4" ? 2 : 1; }
function _eraPick() {
  const def = _eraDef();
  if (!def || isPaywalled || Math.random() >= ERA_PICK_CHANCE) return null;
  const sid = selectedSultan.id, maxPlays = def.meter ? 2 : 1;
  const pool = allCards.filter(c => c.era === sid && !c.era_forced && (playCounts[c.id] || 0) < maxPlays &&
    !(c.era_min && _eraState.m < c.era_min) && passesFilters(c) && !scheduledCards.some(sc => sc.cardId === c.id));
  if (!pool.length) return null;
  const fresh = pool.filter(c => !playCounts[c.id]); // önce görülmemişler
  return weightedPick(fresh.length ? fresh : pool);
}
function _eraAdjustEffects(card, dir, fx) {
  const ex = card && card[dir + "_era"];
  if (ex && ex.chance) {
    const win = Math.random() < 0.5, en = window.LANG === 'en';
    fx = { ...fx, ...(win ? ex.chance[0] : ex.chance[1]) };
    _eraToast(win ? (en ? "The bulbs doubled in value!" : "Soğanlar ikiye katlandı!") : (en ? "Tulip prices crashed!" : "Lale fiyatları çöktü!"), win);
  }
  if (selectedSultan && selectedSultan.id === "murad3" && _eraState.m >= 60 && typeof fx.saray === "number" && fx.saray < 0) {
    fx = { ...fx, saray: Math.round(fx.saray * 0.75) };
  }
  return fx;
}
function _eraQueueCrisis(id) {
  if (cardsPlayed - _eraState.crisisAt < ERA_REPEAT_GAP) return;
  if (forcedQueue.some(c => c.id === id)) return;
  const c = allCards.find(x => x.id === id);
  if (!c) return;
  _eraState.crisisAt = cardsPlayed;
  forcedQueue.unshift(c);
}
function _eraMeterAdd(dm) {
  if (!dm) return;
  _eraState.m = Math.max(0, Math.min(100, _eraState.m + dm));
}
function _eraOnDecision(card, dir) {
  const def = _eraDef();
  if (!def || !def.meter || !card) return;
  const sid = selectedSultan.id, ex = card[dir + "_era"] || {};
  if (card.era === sid) {
    _eraMeterAdd(ex.m || (sid === "ahmed3" ? 2 : 0));
    for (const [k, v] of Object.entries(ex.rel || {})) relChange(k, v);
  }
  if (sid === "murad3" && _eraState.m >= 80) _eraQueueCrisis("era_saf_taslak");
  if (sid === "ahmed3" && _eraState.m >= 90 && card.id !== "era_pat_isyan") _eraQueueCrisis("era_pat_isyan");
  if (sid === "murad4") {
    const d = _eraState.m >= def.hot ? 1 : _eraState.m <= def.cold ? -1 : 0;
    if (d) { sultanSabir = Math.min(100, Math.max(0, sultanSabir + d * _eraSabirMul())); updateStatUI(); checkSultanSabir(); }
  }
  _renderEraChip();
}
function _eraYearClose() {
  if (_eraState.yc === year) return;
  _eraState.yc = year;
  if (selectedSultan && selectedSultan.id === "ahmed3") { _eraMeterAdd(5); _renderEraChip(); }
}
function _renderEraChip() {
  const game = document.getElementById("game"); if (!game) return;
  let chip = document.getElementById("era-chip");
  const def = _eraDef();
  if (!def || !def.meter) { chip?.remove(); _cpSync(); return; }
  if (!chip) {
    chip = document.createElement("div"); chip.id = "era-chip"; chip.setAttribute("role", "button"); chip.tabIndex = 0;
    const row = _cpRow(), f = document.getElementById("ferman-chip");
    if (f && f.parentNode === row) f.insertAdjacentElement("afterend", chip); else row.prepend(chip);
    chip.addEventListener("click", () => { // CP-B: dokununca ayrıntı
      const df = _eraDef(); if (!df || !df.meter) return;
      const e2 = window.LANG === 'en', mm = Math.round(_eraState.m), L = e2 ? 1 : 0;
      const note = mm >= df.hot ? (e2 ? "Dangerously high." : "Tehlikeli derecede yüksek.") : (df.cold != null && mm <= df.cold) ? (e2 ? "Dangerously low." : "Tehlikeli derecede düşük.") : (e2 ? "Under control." : "Kontrol altında.");
      _notifyTap(`<b>${_nEsc(df.meter[L])} · ${mm}</b><span>${_nEsc([df.tr, df.en][L])}. ${_nEsc(note)}</span>`, 2800);
    });
  }
  const en = window.LANG === 'en', m = Math.round(_eraState.m);
  const hot = m >= def.hot, cold = def.cold != null && m <= def.cold;
  chip.className = hot ? "hot" : cold ? "cold" : "";
  chip.innerHTML = _cpBadge(en ? "E" : "D", m / 100, m, hot ? "hot" : cold ? "cold" : "");
  chip.setAttribute("aria-label", `${def.meter[en ? 1 : 0]} ${m}`);
  _cpSync();
}
function _eraToast(text, good) {
  const game = document.getElementById("game"); if (!game) return;
  _notify(_nEsc(text), 2300, good ? "good" : "bad"); // U-A
}

// ── Diplomasi verisi (4 Ekim 2026) — game.js'e modül olarak eklenecek
const DIP_STATES = {
  venedik: { char: "venedik-sansolye", tr: "Venedik Büyük Şansölyesi", en: "Grand Chancellor of Venice", st: ["Venedik", "Venice"],
    treaty: ["Ticaret Antlaşması", "Trade Treaty", "Her yıl başında Hazine +4; Venedik kartlarında Hazine kayıpları %25 hafif.", "Treasury +4 at the start of each year; Treasury losses on Venetian cards are 25% lighter."] },
  safevi: { char: "safevi-itimaduddevle", tr: "Safevi İtimadüddevlesi", en: "Safavid Grand Vizier", st: ["Safevi", "Safavid"],
    treaty: ["Sınır Barışı", "Border Peace", "Ordu kayıpları %15 hafif.", "Army losses are 15% lighter."] },
  habsburg: { char: "habsburg-sansolye", tr: "Habsburg Saray Şansölyesi", en: "Habsburg Court Chancellor", st: ["Habsburg", "Habsburg"],
    treaty: ["Sulhname", "Peace Treaty", "Savaşlarda zafer şansı +%15.", "+15% chance of victory in wars."] },
  fransa: { char: "fransa-kardinal", tr: "Fransa Kardinal-Bakanı", en: "Cardinal-Minister of France", st: ["Fransa", "France"],
    treaty: ["Kapitülasyon İttifakı", "Capitulation Alliance", "Sultan sabrı kayıpları %20 hafif.", "Losses to the Sultan's patience are 20% lighter."] },
  moskova: { char: "moskova-elci-basi", tr: "Moskova Elçilik Dairesi Başı", en: "Head of the Muscovite Ambassadorial Office", st: ["Moskova", "Muscovy"],
    treaty: ["Karadeniz Ticareti", "Black Sea Trade", "Her yıl başında Hazine +2 ve Ordu +2.", "Treasury +2 and Army +2 at the start of each year."] },
};
// Mevcut kartlardan itibar: bu kartlarda sağ (isteği kabul) +1, sol −1
const DIP_CARD_STATE = { venedikbalyosu: "venedik", "23-safevi_elcisi": "safevi" };
const DIP_CARD_ID_STATE = { elci_fransız_ittifak: "fransa", fransiz_ittifak_haberi: "fransa", dugum_venedik_gumruk: "venedik", venedik_2: "venedik", venedik_1: "venedik", elci_ticaret_imtiyazı: "venedik" };
// Mektuplar: [metin_tr, metin_en, [sol_tr, sol_en, etki, itibar], [sağ_tr, sağ_en, etki, itibar]]
const DIP_LETTERS = {
  venedik: [
    ["Galata'daki tüccarlarımız gümrükte bekletiliyor. Bu yıl vergiyi indirirseniz Doç efendimiz Divan'a iki gemi Murano camı hediye edecek.",
     "Our merchants in Galata are being held at customs. If you lower the tax this year, our Doge will send the Divan two shiploads of Murano glass.",
     ["Vergi aynı kalsın", "The tax stays", { hazine: 3 }, -1], ["İndirelim", "Lower it", { hazine: -4, saray: 3 }, 1]],
    ["Korsanlar Adriyatik'te gemilerimizi vuruyor. Donanmanız bir sefer devriye gezerse Venedik bunu unutmaz.",
     "Pirates are striking our ships in the Adriatic. If your fleet patrols for one season, Venice will not forget it.",
     ["Kendi denizinizi koruyun", "Guard your own sea", { "yeniçeri": 2 }, -1], ["Devriye gönderelim", "Send a patrol", { "yeniçeri": -3, hazine: 2 }, 1]],
    ["Bir Venedik kâtibi casuslukla suçlanıp tutuklandı. Masum olduğuna yemin ederim. Serbest bırakılmasını rica ediyorum.",
     "A Venetian secretary has been arrested for spying. I swear he is innocent. I ask for his release.",
     ["Yargılanacak", "He will stand trial", { saray: 3, ulema: 1 }, -1], ["Serbest bırakılsın", "Release him", { saray: -2 }, 1]]],
  safevi: [
    ["Tebriz'de tuttuğumuz otuz Osmanlı askerini, Erzurum'daki yüz tüccarımızla takas etmeyi öneriyorum. Sınırda bir kış daha kan dökülmesin.",
     "I propose to exchange the thirty Ottoman soldiers we hold in Tabriz for our hundred merchants in Erzurum. Let no more blood be shed on the border this winter.",
     ["Önce tüccarlar döner", "The merchants return first", { hazine: 2 }, -1], ["Takas kabul", "Accept the exchange", { "yeniçeri": 4, ulema: -2 }, 1]],
    ["Hacca giden kafilelerimiz Bağdat'ta vergi ödüyor. Bu vergi kalkarsa şahımız sınırda sükûnet sözü veriyor.",
     "Our pilgrim caravans pay a toll in Baghdad. If the toll is lifted, our Shah promises calm on the border.",
     ["Vergi kalkmaz", "The toll stays", { hazine: 3, ulema: 1 }, -1], ["Kaldırılsın", "Lift it", { hazine: -4, "yeniçeri": 2 }, 1]],
    ["Bir Safevi şehzadesi sizin topraklarınıza sığındı. Onu iade ederseniz aramızdaki en büyük kıvılcım söner.",
     "A Safavid prince has fled to your lands. If you hand him over, the greatest spark between us will be put out.",
     ["Sığınana kıyılmaz", "A refugee is not betrayed", { ulema: 3, saray: -1 }, -1], ["İade edilsin", "Hand him over", { ulema: -4, saray: 2 }, 1]]],
  habsburg: [
    ["İmparatorumuz Macaristan sınırında yirmi yıllık bir sulh öneriyor. Karşılığında yıllık haracın yarıya inmesini istiyor.",
     "Our Emperor proposes a twenty-year peace on the Hungarian border. In return he asks that the yearly tribute be halved.",
     ["Haraç aynen ödenir", "The tribute stays as it is", { hazine: 3 }, -1], ["Sulh konuşulabilir", "Peace can be discussed", { "yeniçeri": -2, saray: 2 }, 1]],
    ["Viyana'dan bir hekim heyeti İstanbul'a gelmek istiyor; veba üzerine bilgi alışverişi. Kapılarınızı açar mısınız?",
     "A delegation of physicians from Vienna wishes to come to Istanbul to exchange knowledge on the plague. Will you open your doors?",
     ["Gerek yok", "No need", { ulema: 2 }, -1], ["Gelsinler", "Let them come", { ulema: -2, saray: 2, hazine: -1 }, 1]],
    ["Sınırdaki akıncılarınız köylerimizi yaktı. Bir özür ve tazminat bekliyoruz; yoksa İmparator sefer hazırlığına başlayacak.",
     "Your raiders on the border burned our villages. We expect an apology and compensation, or the Emperor will begin preparing for war.",
     ["Akıncı akıncıdır", "Raiders will raid", { "yeniçeri": 3 }, -1], ["Tazminat ödensin", "Pay compensation", { hazine: -5, saray: 2 }, 1]]],
  fransa: [
    ["Kralımız Habsburglara karşı ortak bir cephe öneriyor. Akdeniz'de donanmanız, Ren'de ordumuz. Tüccarlarımıza Mısır'da imtiyaz yeter.",
     "Our King proposes a common front against the Habsburgs: your fleet in the Mediterranean, our army on the Rhine. Privileges for our merchants in Egypt would suffice.",
     ["İttifak olmaz", "No alliance", { ulema: 2 }, -1], ["Konuşalım", "Let us talk", { saray: 3, hazine: -2 }, 1]],
    ["Kudüs'teki Latin keşişlerin kiliseleri yıkılmak üzere. Onarım izni verirseniz Kralımız minnettar kalır.",
     "The churches of the Latin monks in Jerusalem are about to collapse. If you allow repairs, our King will be grateful.",
     ["İzin yok", "No permission", { ulema: 3 }, -1], ["Onarsınlar", "Let them repair", { ulema: -3, saray: 2 }, 1]],
    ["Paris'e bir elçi gönderirseniz sarayımızın kapıları ardına kadar açılır. Kralımız Osmanlı'nın inceliklerini merak ediyor.",
     "If you send an envoy to Paris, the doors of our court will be thrown wide open. Our King is curious about Ottoman refinement.",
     ["Elçiye gerek yok", "No need for an envoy", { hazine: 2 }, -1], ["Elçi gitsin", "Send an envoy", { hazine: -3, saray: 3, ulema: 1 }, 1]]],
  moskova: [
    ["Kırım hanının akınları ticaretimizi bitiriyor. Hanı dizginlerseniz Çar efendimiz her yıl samur kürk ve kereste yollar.",
     "The Crimean Khan's raids are ruining our trade. If you rein in the Khan, our Tsar will send sable furs and timber every year.",
     ["Han bizim tebamızdır", "The Khan is our subject", { "yeniçeri": 3 }, -1], ["Hana mektup yazılsın", "Write to the Khan", { hazine: 3, "yeniçeri": -2 }, 1]],
    ["Azak'ta bir ticaret iskelesi açmak istiyoruz. Gümrüğü sizin olsun, yeter ki gemilerimiz yanaşabilsin.",
     "We wish to open a trading pier at Azov. Keep the customs for yourselves, so long as our ships may dock.",
     ["Azak kapalı", "Azov stays closed", { "yeniçeri": 2 }, -1], ["İskele açılsın", "Open the pier", { hazine: 3, "yeniçeri": -2 }, 1]],
    ["İstanbul'daki Rus tüccarlarının kendi kiliselerinde ayin yapmasına izin verir misiniz? Çar efendimiz bunu soruyor.",
     "Will you allow the Russian merchants in Istanbul to hold services in their own church? Our Tsar asks this of you.",
     ["Patrikhaneye gitsinler", "Let them go to the Patriarchate", { ulema: 2 }, -1], ["İzin verilsin", "Allow it", { ulema: -2, hazine: 2 }, 1]]],
};
// Hasım olunca: tehdit mektubu. Sol = geri çevir (Kapı Dışarı sayacı), sağ = yatıştır
const DIP_THREATS = {
  venedik: ["Gümrükte uğradığımız haksızlıklar yüzünden Venedik gemileri artık İstanbul'a uğramayacak. Bunu düzeltmezseniz ticaretiniz kurur.",
            "Because of the injustices at customs, Venetian ships will no longer call at Istanbul. Unless you correct this, your trade will dry up.",
            { hazine: -4, saray: 2 }, { hazine: -6 }],
  safevi: ["Şah efendimiz sınırdaki kalelerinizi tehdit sayıyor. Geri çekilmezseniz baharda Tebriz'den ordu yürüyecek.",
           "Our Shah considers your border fortresses a threat. If you do not withdraw, an army will march from Tabriz in spring.",
           { "yeniçeri": -4, saray: 2 }, { "yeniçeri": -2, hazine: -4 }],
  habsburg: ["İmparator haracı reddetmeye hazırlanıyor. Bir elçi ve hediyeler gelmezse sınır kaleleri kuşatılacak.",
             "The Emperor is preparing to refuse the tribute. Unless an envoy and gifts arrive, the frontier fortresses will be besieged.",
             { "yeniçeri": -3, saray: 2 }, { hazine: -6, saray: -1 }],
  fransa: ["Kralımız Habsburglarla barış masasına oturmayı düşünüyor. Dostluğumuzu hor görürseniz yalnız kalırsınız.",
           "Our King is considering making peace with the Habsburgs. If you scorn our friendship, you will stand alone.",
           { saray: -3, ulema: 2 }, { hazine: -5, saray: 1 }],
  moskova: ["Çar efendimiz Kırım hanının akınlarına artık sabretmiyor. Kazaklar Karadeniz'e inmeye hazır.",
            "Our Tsar will no longer tolerate the Khan's raids. The Cossacks are ready to come down to the Black Sea.",
            { "yeniçeri": -4, saray: 2 }, { hazine: -5, "yeniçeri": 1 }],
};
const DIP_INVITE = ["{n} sizi bir görüşmeye davet ediyor. Mektubunda “iki devletin geleceğini masada konuşalım” yazıyor.",
                    "The {n} invites you to a meeting. The letter reads: “Let us discuss the future of our two states at the table.”"];
// Görüşme turları: [soru_tr, soru_en, güç, [sert_tr, sert_en], [yumuşak_tr, yumuşak_en]]
const DIP_ROUNDS = {
  venedik: [["Gümrükte imtiyaz istiyoruz.", "We ask for privileges at customs.", "hazine", ["Gümrük açık, karşılığında donanma desteği", "Open customs in exchange for naval support"], ["İmtiyaz verelim, kalıcı dostluk", "Grant them, for lasting friendship"]],
            ["Korsanlara karşı ortak devriye?", "A joint patrol against pirates?", "yeniçeri", ["Donanmamız yeter", "Our fleet is enough"], ["Ortak devriye", "A joint patrol"]],
            ["Haremde bir dostumuz var; işinizi kolaylaştırabilir.", "We have a friend in the harem who could ease your work.", "saray", ["Saray işi bizimdir", "Palace matters are ours"], ["Dostluğa açığız", "We are open to friendship"]]],
  safevi: [["Bağdat yolunda serbest hac geçişi istiyoruz.", "We ask for free passage for pilgrims on the Baghdad road.", "ulema", ["Hac yolu açık, propaganda yasak", "The road is open, preaching forbidden"], ["Kayıtsız şartsız açalım", "Open it without conditions"]],
            ["Sınırdaki kalelerden ikisi boşaltılsın.", "Let two of the border fortresses be emptied.", "yeniçeri", ["Kaleler yerinde kalır", "The fortresses stay"], ["Biri boşaltılsın", "Empty one of them"]],
            ["İpek yolu vergisini birlikte belirleyelim.", "Let us set the silk road toll together.", "hazine", ["Vergiyi biz belirleriz", "We set the toll"], ["Ortak tarife", "A joint tariff"]]],
  habsburg: [["Haracın kaldırılmasını istiyoruz.", "We ask that the tribute be abolished.", "hazine", ["Haraç sürer, sınır sakin", "The tribute stays, the border stays calm"], ["Yarıya inebilir", "It can be halved"]],
             ["Sınır garnizonları azaltılsın.", "Let the border garrisons be reduced.", "yeniçeri", ["Garnizonlar kalır", "The garrisons stay"], ["Karşılıklı azaltalım", "Reduce them on both sides"]],
             ["Sultanınız İmparatorumuza “kardeş” desin.", "Let your Sultan call our Emperor “brother”.", "saray", ["Sultan unvanını kimseyle paylaşmaz", "The Sultan shares his title with no one"], ["Mektuplarda “dost” yazılsın", "Letters may say “friend”"]]],
  fransa: [["Mısır ticaretinde imtiyaz.", "Privileges in the Egyptian trade.", "hazine", ["Sınırlı imtiyaz, gümrük bizde", "Limited privileges, customs stay ours"], ["Geniş imtiyaz", "Broad privileges"]],
           ["Kudüs'teki kiliselerin bakımı bize verilsin.", "Give us the care of the churches in Jerusalem.", "ulema", ["Kutsal yerler bizim himayemizde", "The holy places are under our protection"], ["Kısmi izin", "Partial permission"]],
           ["Habsburglara karşı ortak sefer.", "A joint campaign against the Habsburgs.", "yeniçeri", ["Sefer kararını Sultan verir", "The Sultan decides on campaigns"], ["Söz verelim", "Let us promise"]]],
  moskova: [["Azak'ta bir ticaret iskelesi istiyoruz.", "We want a trading pier at Azov.", "hazine", ["İskele bizim gümrüğümüzle", "A pier under our customs"], ["Serbest iskele", "A free pier"]],
            ["Kırım akınları dursun.", "Let the Crimean raids stop.", "yeniçeri", ["Han dizginlenir, sınır bizde", "The Khan is reined in, the border is ours"], ["Hana yazılsın", "Write to the Khan"]],
            ["Ortodoks tebanın hamisi biz olalım.", "Let us be the protectors of the Orthodox subjects.", "ulema", ["Tebamızın hamisi Sultan'dır", "The Sultan protects his subjects"], ["Patrikhaneyle görüşsünler", "Let them speak with the Patriarchate"]]],
};

// İtibar −6..6 puan, kademe = trunc(p/2) → −3..3 (Ana Kadro ile aynı ölçek).
// Mektup: 2. yıldan sonra yıl başında %50, yılda en çok 1, Yıl Sonu'ndan 5 kart sonra.
// Davet: 4. yıldan sonra, son görüşmeden en az 4 yıl geçmişse, Dost (+2) ya da Müttefik
// devlet varsa %30. Görüşme penceresi ferman kuyruğundan açılır (üst üste binmez).
const DIP_KEY = "sadrazam_diplomasi"; // oyunlar arası: görüşülen muadiller, reddedilen tehditler
const DIP_ERA_START = { murad3: { venedik: 2 }, murad4: { safevi: -2 }, ahmed3: { fransa: 2 } };
let _dipState = null;
function _dipFresh() {
  const rel = {}; Object.keys(DIP_STATES).forEach(k => rel[k] = 0);
  Object.assign(rel, (selectedSultan && DIP_ERA_START[selectedSultan.id]) || {});
  // Boğaz Köşkü avantajı (13 Kasım 2026): tüm devletlerle itibar +1 başlangıcı.
  if (_odaSel() === "bogaz") Object.keys(rel).forEach(k => rel[k] += 1);
  return { rel, sent: {}, lastLetterYear: 0, lastSummitYear: -99, treaties: [] };
}
function _dipReset(saved) {
  _dipState = (saved && typeof saved === "object" && saved.rel) ? { ..._dipFresh(), ...saved } : _dipFresh();
}
function _dipGlobal() { try { const o = JSON.parse(localStorage.getItem(DIP_KEY) || "{}"); return { met: Array.isArray(o.met) ? o.met : [], refused: o.refused || 0 }; } catch (e) { return { met: [], refused: 0 }; } }
function _dipGlobalSet(o) { try { localStorage.setItem(DIP_KEY, JSON.stringify(o)); } catch (e) {} }
function _dipLevel(k) { const p = (_dipState && _dipState.rel[k]) || 0; return Math.max(-3, Math.min(3, Math.trunc(p / 2))); }
function _dipRel(k, d) { if (!_dipState || !DIP_STATES[k] || !d) return; _dipState.rel[k] = Math.max(-6, Math.min(6, (_dipState.rel[k] || 0) + d)); }
function _dipTreaty(k) { return !!(_dipState && _dipState.treaties.includes(k)); }
function _dipCardState(c) { return c ? (DIP_CARD_ID_STATE[c.id] || DIP_CARD_STATE[c.character] || null) : null; }
function _dipCard(k, kind, txt, L, Rr) {
  const S = DIP_STATES[k];
  return { id: "dip_" + kind + "_" + k + "_" + cardsPlayed, character: S.char, character_name: S.tr, character_name_en: S.en,
    text: txt[0], text_en: txt[1], left_text: L[0], left_text_en: L[1], right_text: Rr[0], right_text_en: Rr[1],
    left_effects: L[2] || {}, right_effects: Rr[2] || {}, left_flags_set: [], right_flags_set: [], required_flags: [], excluded_flags: [],
    weight: 1, category: "diplomatic", _noCurse: true, _dip: { k, kind, rel: { left: L[3] || 0, right: Rr[3] || 0 } } };
}
function _dipLetterCard(k) {
  if (_dipLevel(k) <= -3) { // hasım: tehdit
    const t = DIP_THREATS[k];
    return _dipCard(k, "threat", [t[0], t[1]], ["Geri çevir", "Turn it down", t[2], -1], ["Yatıştır", "Appease them", t[3], 2]);
  }
  const list = DIP_LETTERS[k], i = (_dipState.sent[k] || 0);
  if (i >= list.length) return null;
  _dipState.sent[k] = i + 1;
  const L = list[i];
  return _dipCard(k, "letter", [L[0], L[1]], L[2], L[3]);
}
function _dipInviteCard(k) {
  const S = DIP_STATES[k];
  return _dipCard(k, "invite", [DIP_INVITE[0].replace("{n}", S.tr), DIP_INVITE[1].replace("{n}", S.en)],
    ["Davete gitme", "Decline", {}, -2], ["Masaya otur", "Take a seat at the table", {}, 0]);
}
// advanceYear içinde, year++ ve ertelemelerden sonra
function _dipYearStart() {
  if (!_dipState || isGameOver) return;
  if (_dipTreaty("venedik")) stats.hazine = Math.min(100, stats.hazine + 4);
  if (_dipTreaty("moskova")) { stats.hazine = Math.min(100, stats.hazine + 2); stats["yeniçeri"] = Math.min(100, stats["yeniçeri"] + 2); }
  const keys = Object.keys(DIP_STATES);
  // davet (mektuptan önce; aynı yıl ikisi birden gelmez)
  if (year >= 4 && year - _dipState.lastSummitYear >= 4) {
    const friends = keys.filter(k => _dipLevel(k) >= 2 && !_dipTreaty(k));
    if (friends.length && Math.random() < 0.3) {
      const k = friends[Math.floor(Math.random() * friends.length)];
      _dipState.lastSummitYear = year; _dipState.lastLetterYear = year;
      _ysDefer(_dipInviteCard(k), 7);
      return;
    }
  }
  if (year >= 2 && _dipState.lastLetterYear !== year && Math.random() < 0.5) {
    const hostile = keys.filter(k => _dipLevel(k) <= -3);
    const pool = hostile.length ? hostile : keys.filter(k => (_dipState.sent[k] || 0) < DIP_LETTERS[k].length);
    if (!pool.length) return;
    const c = _dipLetterCard(pool[Math.floor(Math.random() * pool.length)]);
    if (c) { _dipState.lastLetterYear = year; _ysDefer(c, 5); }
  }
}
function _dipOnDecision(card, dir) {
  if (!card || !_dipState) return;
  if (card._dip) {
    const d = card._dip;
    _dipRel(d.k, d.rel[dir]);
    if (d.kind === "threat" && dir === "left") { const g = _dipGlobal(); g.refused++; _dipGlobalSet(g); }
    if (d.kind === "invite" && dir === "right") _fermanEnqueue({ kind: "summit", k: d.k });
    return;
  }
  const k = _dipCardState(card);
  if (k && !card._divan && !card._timeout) _dipRel(k, dir === "right" ? 1 : -1);
}
// Antlaşma etkileri (decide'da applyEffects'ten önce)
function _dipAdjustEffects(card, fx) {
  if (!_dipState || !_dipState.treaties.length) return fx;
  const out = { ...fx };
  if (_dipTreaty("safevi") && typeof out["yeniçeri"] === "number" && out["yeniçeri"] < 0) out["yeniçeri"] = Math.round(out["yeniçeri"] * 0.85);
  if (_dipTreaty("fransa") && typeof out.sultanSabir === "number" && out.sultanSabir < 0) out.sultanSabir = Math.round(out.sultanSabir * 0.8);
  if (_dipTreaty("venedik") && _dipCardState(card) === "venedik" && typeof out.hazine === "number" && out.hazine < 0) out.hazine = Math.round(out.hazine * 0.75);
  return out;
}
function _dipChance(k) {
  const v = stats, avg = (v.saray + v["yeniçeri"] + v.ulema + v.hazine) / 4, lo = Math.min(v.saray, v["yeniçeri"], v.ulema, v.hazine);
  let c = 30 + 10 * _dipLevel(k) + Math.max(-15, Math.min(15, (avg - 50) * 0.6));
  if (lo < 25) c -= 15;
  if (sultanSabir >= 70) c += 5;
  return Math.max(5, Math.min(90, Math.round(c)));
}
function _showDipSummit(k, done) {
  document.getElementById("dip-summit")?.remove();
  const en = window.LANG === 'en', S = DIP_STATES[k], rounds = DIP_ROUNDS[k];
  const SN = { saray: ["SARAY", "PALACE"], "yeniçeri": ["ORDU", "ARMY"], ulema: ["ULEMA", "CLERGY"], hazine: ["HAZİNE", "TREASURY"] };
  let chance = _dipChance(k), i = 0; const log = [];
  const ov = document.createElement("div"); ov.id = "dip-summit";
  document.body.appendChild(ov);
  const head = () => `<div class="dsm-med" style="background-image:url('assets/characters/${encodeURIComponent(S.char)}.jpg')"></div>
    <div class="dsm-k">${en ? "SUMMIT" : "GÖRÜŞME"}</div><div class="dsm-n">${en ? S.en : S.tr}</div>
    <div class="dsm-ch"><span>${en ? "CHANCE" : "ŞANS"} %${chance}</span><i style="width:${chance}%"></i></div>`;
  const render = () => {
    const r = rounds[i];
    ov.innerHTML = `<div class="dsm-in">${head()}<div class="dsm-r">${en ? `ROUND ${i + 1}/3` : `TUR ${i + 1}/3`}</div>
      <p class="dsm-say">“${en ? r[1] : r[0]}”</p>
      <div class="dsm-opts"><button type="button" data-k="hard">${en ? r[3][1] : r[3][0]}<small>${en ? `Strong if ${SN[r[2]][1]} is high` : `${SN[r[2]][0]} güçlüyse kazandırır`}</small></button>
      <button type="button" data-k="soft">${en ? r[4][1] : r[4][0]}<small>${en ? "Safe, small gain" : "Güvenli, küçük kazanç"}</small></button></div>
      <div class="dsm-log">${log.join("<br>")}</div></div>`;
    ov.querySelectorAll(".dsm-opts button").forEach(b => b.onclick = () => {
      const val = stats[r[2]] ?? 50; let d, m;
      if (b.dataset.k === "hard") { d = val >= 55 ? 10 : -10; m = val >= 55 ? (en ? `<b class="ok">Round won</b> · ${SN[r[2]][1]} ${val}` : `<b class="ok">Tur kazanıldı</b> · ${SN[r[2]][0]} ${val}`) : (en ? `<b class="bad">Round lost</b> · ${SN[r[2]][1]} ${val}` : `<b class="bad">Tur kaybedildi</b> · ${SN[r[2]][0]} ${val}`); }
      else { d = 3; m = en ? `<b class="ok">Eased through</b> · +3%` : `<b class="ok">Yumuşak geçildi</b> · +%3`; }
      chance = Math.max(5, Math.min(90, chance + d)); log.push(m); i++;
      if (i < 3) render(); else finish();
    });
  };
  const finish = () => {
    const win = Math.random() * 100 < chance;
    const g = _dipGlobal(); if (!g.met.includes(k)) g.met.push(k); _dipGlobalSet(g);
    if (win) { _dipState.treaties.push(k); _dipRel(k, 2); }
    else { _dipRel(k, -4); sultanSabir = Math.max(0, sultanSabir - 10); updateStatUI();
      const t = DIP_THREATS[k]; _ysDefer(_dipCard(k, "threat", [t[0], t[1]], ["Geri çevir", "Turn it down", t[2], -1], ["Yatıştır", "Appease them", t[3], 2]), 12); }
    ov.innerHTML = `<div class="dsm-in">${head()}
      <p class="dsm-say">${win ? (en ? `Hands are shaken. <b class="ok">${S.treaty[1]}</b> is signed.` : `El sıkışıldı. <b class="ok">${S.treaty[0]}</b> imzalandı.`) : (en ? "You rise from the table without an agreement." : "Masadan anlaşmadan kalkıldı.")}</p>
      <div class="dsm-log">${log.join("<br>")}<br><br>${win ? `<b class="ok">${en ? "TREATY" : "ANTLAŞMA"}</b> · ${en ? S.treaty[3] : S.treaty[2]}` : `<b class="bad">${en ? "COST" : "BEDEL"}</b> · ${en ? "Relations fall · Sultan's patience −10" : "İlişki düştü · Sultan sabrı −10"}`}</div>
      <button type="button" class="dsm-go">${en ? "CONTINUE" : "DEVAM"}</button></div>`;
    ov.querySelector(".dsm-go").onclick = () => { ov.classList.remove("on"); setTimeout(() => { ov.remove(); checkSultanSabir(); done(); }, 300); };
  };
  render();
  requestAnimationFrame(() => ov.classList.add("on"));
}
function _dipHalkaRows(en) {
  if (!_dipState) return "";
  const rows = Object.entries(DIP_STATES).map(([k, S]) => {
    const lv = _dipLevel(k), L = REL_LEVELS[lv + 3];
    return `<div class="dh-row"><span class="dh-med" style="background-image:url('assets/characters/${encodeURIComponent(S.char)}.jpg');--rc:${L.c}"></span><span class="dh-info"><b>${S.st[en ? 1 : 0]} · ${en ? S.en : S.tr}</b><em style="color:${L.c}">${L[en ? "en" : "tr"]}</em>${_dipTreaty(k) ? `<small>${en ? S.treaty[1] : S.treaty[0]}</small>` : ""}</span></div>`;
  }).join("");
  return `<div class="ip-title dh-sub">${en ? "FOREIGN RELATIONS" : "DIŞ İLİŞKİLER"}</div><div class="ip-div"></div><div class="dh-list">${rows}</div>`;
}

// ── Kozmetikler (4 Ekim 2026) — akçeyle bir kez alınır, kalıcı, dengeyi değiştirmez ──
// Çini Kart Çerçevesi (3 desen, Market'ten seçilir) · Sadrazam Kaftanı (3 renk; Defter
// sayfası, ölüm ve son sahneleri) · Hattat Kalemi (Vakayiname + paylaşım görseli varaklı).
const COSM_KEY = "sadrazam_cosmetics";
// 8 Ekim 2026: çini çerçeveler tek tek satılır (kullanıcının 5 gerçek çini görseli, assets/frames).
// Eski kayıt {cini:true} = ilk üç desen (İznik/Kütahya/Lale) satın alınmış sayılır; yeniler ciniOwn listesinde.
// 13 Kasım 2026: kullanıcının 5 yeni görseli eklendi. Bunlar eski 5 desen gibi TEKRARLANAN bir
// çini dokusu değil, kartın TAMAMINI kaplayan hazır bir arka yüz illüstrasyonu (kendi çerçevesi
// dahil) — bu yüzden ön yüze (kartın kendisine) border-image olarak uygulanmazlar, yalnız kart
// arkasını (#card-back) tam kapatan bir background-image olarak kullanılırlar (bkz. _frameK /
// _cardBackKey ayrımı ve style.css'teki #card-back.frame-<k> kuralları). "hilal" ücretsiz ve
// CINI_FRAMES dizisinin DIŞINDA tutulur — "off" gibi özel bir sentinel, satın alma/emanet
// mantığına hiç girmez (bkz. _frameK, _cosmSel).
// KF-B (9 Aralık 2026): tüm kozmetik akçe fiyatları ~1,5 kat (3→5, 5→8, 8→12, 12→18, 15→22, 18→25); eşyalar aynen.
const CINI_FRAMES = [
  { k: "iznik",   tr: "İznik",          en: "Iznik",          price: 12 },
  { k: "kutahya", tr: "Kütahya",        en: "Kütahya",        price: 12 },
  { k: "lale",    tr: "Lale",           en: "Tulip",          price: 12 },
  { k: "tekfur",  tr: "Tekfur Sarayı",  en: "Tekfur Palace",  price: 12 },
  { k: "rustem",  tr: "Rüstem Paşa",    en: "Rüstem Pasha",   price: 12 },
  { k: "padisah_muhru", tr: "Padişah Mührü", en: "Imperial Seal",  price: 12 },
  { k: "yildiznama",    tr: "Yıldıznama",    en: "Star Chart",     price: 12 },
  { k: "hareli_ipek",   tr: "Hareli İpek",   en: "Watered Silk",   price: 12 },
  { k: "mucevher_tac",  tr: "Mücevher Taç",  en: "Jewelled Crown", price: 12 },
];
const CINI_LEGACY = ["iznik", "kutahya", "lale"];
const CINI_TILE_KEYS = ["iznik", "kutahya", "lale", "tekfur", "rustem"];
const CINI_FULLART_KEYS = ["padisah_muhru", "yildiznama", "hareli_ipek", "mucevher_tac"];
function _ciniSwatchUrl(k) {
  if (k === "hilal" || CINI_FULLART_KEYS.includes(k)) return `assets/frames/cb-${(k === "hilal" ? "sade-hilal" : k).replace(/_/g, "-")}.jpg`;
  return `assets/frames/cini-${k}.png`;
}
// F-A (10 Ekim 2026): Divan Odası — kartın arkasındaki salon (Yaşayan Divan'ın üç ışığı aynen kalır).
// Kullanıcının 4 görseli; assets/oda/oda-X.jpg = bulanık+karartılmış arka plan, oda-X-on.jpg = net önizleme.
// 13 Kasım 2026: fiyatlar ×1.5, buçuklu kalanlar üst tam sayıya yuvarlandı (kullanıcı kararı).
const ODA_ROOMS = [
  { k: "arz",   tr: "Arz Odası",        en: "Audience Chamber", price: 18 },
  { k: "lale",  tr: "Lale Bahçesi",     en: "Tulip Garden",     price: 22 },
  { k: "bogaz", tr: "Boğaz Köşkü",      en: "Bosphorus Yalı",   price: 22 },
  { k: "kis",   tr: "Kış Gecesi Divan", en: "Winter Divan",     price: 25 },
];
// 13 Kasım 2026 (C1): Market kozmetik satırlarında sahip olunan ama takılı olmayan seçeneklerde
// artık "SENİN/YOURS" yazısı yerine bu altın tik rozeti gösterilir (fiyatın göründüğü yerde).
const CF_TICK_SVG = `<svg class="cf-tick" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#E8C84A"/><circle cx="12" cy="12" r="10.5" fill="none" stroke="#B38D1C" stroke-width="1"/><path d="M7.3 12.4l3 3 6.4-7" stroke="#1a1405" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const COSMETICS = {
  oda:    { price: 12, icon: "assets/oda/oda-arz-on.jpg", tr: "Divan Odası", en: "Divan Chamber",
            dtr: "Kartlarının arkasındaki salon değişir. Dört oda, her biri ayrı; dokun, önizle. Her odanın kendi avantajı var: Arz Odası'nda Arz kabul şansı +5, Lale Bahçesi'nde Lale Devri daha sakin başlar, Boğaz Köşkü'nde dış itibar +1, Kış Divanı'nda kışın sağlık düşüşü yumuşar.", den: "Change the hall behind your cards. Four chambers, each sold separately; tap to preview. Each has its own perk: Audience Chamber +5% petition approval, Tulip Garden a calmer Tulip Era, Bosphorus Yalı +1 starting foreign standing, Winter Divan a softer winter health drain.",
            opts: ODA_ROOMS.map(r => [r.k, r.tr, r.en]) },
  cini:   { price: 5, icon: "assets/icons/item-cini-cerceve.png", tr: "Çini Kart Çerçevesi", en: "Tile Card Frame",
            dtr: "Kartlarının kenarı gerçek çini deseniyle döşenir. Beş desen, her biri ayrı; dokun, önizle. Hangisini taksan, her saltanat başında en zayıf gücüne +5 verir.", den: "Your cards are framed in real tile patterns. Five patterns, each sold separately; tap to preview. Whichever you wear, your weakest power starts +5 higher each reign.",
            opts: CINI_FRAMES.map(f => [f.k, f.tr, f.en]) },
  // 6 Kasım 2026: kaftan/kalem/tuğra artık tek fiyatla hepsi açılan paket değil — her renk/mürekkep/
  // tuğra AYRI satılıyor (opts: [key, tr, en, akçe]). Her birinin "sade/varsayılan" seçeneği (sırayla
  // basit/sade/auto) her zaman ücretsiz ve opts dışında tutulur — bkz. _kaftanOwnedK/_kalemOwnedK/_tugraOwnedK.
  kaftan: { icon: "assets/icons/item-kaftan-zumrut.png", tr: "Sadrazam Kaftanı", en: "Grand Vizier's Kaftan",
            dtr: "Üç gerçek kaftan, her biri ayrı satılır. Zümrüt +5 Saray, Lacivert +5 Hazine, Hünkâr +3 Sultan sabrıyla başlatır. Sade kaftan zaten ücretsiz senin.", den: "Three real kaftans, each sold separately. Emerald starts +5 Palace, Navy +5 Treasury, Imperial +3 Sultan's patience. The plain kaftan is already yours for free.",
            opts: [["zumrut", "Zümrüt", "Emerald", 8], ["lacivert", "Lacivert", "Navy", 8], ["hunkar", "Hünkâr", "Imperial", 18]] },
  kalem:  { icon: "assets/icons/item-kalem-sade.png", tr: "Hattat Kalemi", en: "Calligrapher's Pen",
            dtr: "Üç mürekkep, her biri ayrı satılır. Gümüş Vakayiname'ye +1 satır, Altın Varak her saltanat sonunda Defter'e +1 mühür, Lacivert Tezhip +1 akçe kazandırır. Sade hokka zaten ücretsiz senin.", den: "Three inks, each sold separately. Silver adds +1 Chronicle line, Gilded Gold +1 Ledger seal, Indigo Illumination +1 akce — each at reign's end. The plain inkwell is already yours for free.",
            opts: [["gumus", "Gümüş Mürekkep", "Silver Ink", 8], ["altin", "Altın Varak", "Gilded Gold", 8], ["lacivert", "Lacivert Tezhip", "Indigo Illumination", 8]] },
  // K2 (8 Ekim 2026): gerçek padişah tuğraları (Wikimedia Commons, kamu malı) — fermanın başında o anki
  // sultanın tuğrası ARTIK HERKESTE ücretsiz; kart arkasının madalyonundaki 5 isimli tuğra ayrı ayrı satılır.
  tugra:  { icon: "assets/tugra/tugra-kanuni.png", tr: "Padişah Tuğraları", en: "Imperial Tughras",
            dtr: "Fermanlarına o anki sultanın gerçek tuğrası zaten ücretsiz çekilir. Kart arkasında parlayacak 5 tuğra, her biri ayrı satılır — o sultan tahttayken ilgili güce +5 verir (Yavuz: Ordu, Kanunî: Ulema, III. Murad: Saray, IV. Murad: Sultan sabrı, III. Ahmed: Hazine).", den: "The reigning Sultan's real tughra already appears on your decrees for free. The 5 tughras that shine on your card backs are each sold separately — while that sultan reigns, it grants +5 to its stat (Selim I: Army, Suleiman: Ulema, Murad III: Palace, Murad IV: Sultan's patience, Ahmed III: Treasury).",
            opts: [["yavuz", "Yavuz", "Selim I", 8], ["kanuni", "Kanunî", "Suleiman", 8], ["murad3", "III. Murad", "Murad III", 8], ["murad4", "IV. Murad", "Murad IV", 8], ["ahmed3", "III. Ahmed", "Ahmed III", 8]] },
  // K7 (8 Ekim 2026): Divan kedisi — ara sıra ekranın altından yürüyerek geçer (dokunmayı engellemez)
  kedi:   { price: 12, icon: "assets/cat/cat-full.png", tr: "Divan Kedisi", en: "The Divan Cat",
            dtr: "Topkapı'nın tekir kedisi ara sıra Divan'dan ve ana menüden geçer. Günlük hediyeni bir gün kaçırsan bile (ayda bir) serini bozmaz — kedi uğur getirir.", den: "Topkapı's tabby cat strolls through the Divan and the main menu now and then. If you miss one daily gift (once a month), your streak holds — the cat brings luck.",
            opts: [["on", "Açık", "On"], ["off", "Kapalı", "Off"]] },
  // K1-B (12 Kasım 2026): güç barı takımı — dört bar sedef kakma olur; yalnız görüntü (kriz/uyarı renkleri aynen)
  bar:    { price: 18, icon: "assets/icons/cosm-bar-sedef.svg", tr: "Sedef Kakma Barlar", en: "Mother-of-Pearl Bars",
            dtr: "Dört güç barın ceviz yuvada sedef kakma olur. Kritik An eşiğin 20'den 23'e yükselir — biraz daha erken uyarır.", den: "Your four power bars become mother-of-pearl inlaid in walnut. Your Critical Moment threshold rises from 20 to 23 — a little more warning.",
            opts: [["on", "Takılı", "On"], ["off", "Sade", "Plain"]] },
  // K2-C (12 Kasım 2026): karar tozu — kart kaydırılırken ardında altın tozu bırakır
  toz:    { price: 12, icon: "assets/icons/cosm-toz-altin.svg", tr: "Altın Toz", en: "Gold Dust",
            dtr: "Her kararında kartın ardında altın tozu savrulur. Küçük bir ihtimalle bu toz bir akçeye dönüşür.", den: "Every decision leaves a trail of gold dust behind the card. Now and then that dust turns into an akce.",
            opts: [["on", "Açık", "On"], ["off", "Kapalı", "Off"]] },
  // 6 Kasım 2026: Market'te KENDİ satırında çizilir (renderMarketCosmetics) — burada yalnız
  // showCosmVariantPreview'ün opts/fiyat okuyabilmesi için tanımlı; renderCosmeticRows'ta atlanır.
  muhur:  { icon: "assets/icons/item-muhur-klasik.png", tr: "Kişisel Mühür", en: "Personal Seal",
            dtr: "", den: "",
            opts: [["klasik", "Klasik", "Classic", 12], ["bronz", "Bronz Madalyon", "Bronze Medallion", 12], ["baski", "Mühür Baskısı", "Ink Stamp", 12], ["mucevher", "Mücevherli Saltanat", "Jewelled Imperial", 18]] },
};
function _cosmGet() { try { const o = JSON.parse(localStorage.getItem(COSM_KEY) || "{}"); return (o && typeof o === "object") ? o : {}; } catch (e) { return {}; } }
function _cosmSet(o) { try { localStorage.setItem(COSM_KEY, JSON.stringify(o)); } catch (e) {} }

// 6 Kasım 2026: tuğra/kaftan/kalem artık "tek fiyata hepsi açılır" değil — her biri AYRI satılır,
// aynı oda/çini deseni (Own dizisi + Sel seçili anahtar). Her birinin "sade/varsayılan" hâli
// (auto/basit/sade) HERKESTE ücretsiz, opts dizisinin dışında, hiç satın alma gerektirmez.
// Eski tek seferlik satın almalar (o.kaftan/o.kalem/o.tugra === true) geriye dönük hepsini açık sayar.
const TUGRA_SULTANS = ["yavuz", "kanuni", "murad3", "murad4", "ahmed3"];
// Tuğra avantajı (13 Kasım 2026): o sultan sahnedeyken +5 verdiği güç, sultanın temasına göre.
const TUGRA_STAT_BONUS = { yavuz: "yeniçeri", kanuni: "ulema", murad3: "saray", murad4: "sabir", ahmed3: "hazine" };
function _tugraFor(sid) { return TUGRA_SULTANS.includes(sid) ? `assets/tugra/tugra-${sid}.png` : null; }
function _tugraOwnedK(k) { const o = _cosmGet(); if (o.tugra === true) return true; return Array.isArray(o.tugraOwn) && o.tugraOwn.includes(k); }
function _tugraAny() { return TUGRA_SULTANS.some(_tugraOwnedK); }
function _tugraAll() { return TUGRA_SULTANS.every(_tugraOwnedK); }
function _tugraBuy(k) { const o = _cosmGet(); const own = Array.isArray(o.tugraOwn) ? o.tugraOwn : []; if (!own.includes(k)) own.push(k); o.tugraOwn = own; o.tugraSel = k; _cosmSet(o); }
function _tugraSelK() { const k = _cosmGet().tugraSel; return (k && TUGRA_SULTANS.includes(k) && _tugraOwnedK(k)) ? k : null; }
// Kart arkasındaki madalyonda yalnız SATIN ALINMIŞ ve SEÇİLMİŞ bir tuğra görünür; fermanlardaki
// gerçek sultan tuğrası (8161. satır civarı) bundan bağımsız, herkeste zaten ücretsiz.
function _tugraCardBack() { const sel = _tugraSelK(); return sel ? _tugraFor(sel) : null; }

const KAFTAN_IMG = {
  basit:    "assets/icons/item-kaftan-basit.png",
  zumrut:   "assets/icons/item-kaftan-zumrut.png",
  lacivert: "assets/icons/item-kaftan-lacivert.png",
  hunkar:   "assets/icons/item-kaftan-hunkar.png",
};
const KAFTAN_KEYS = ["zumrut", "lacivert", "hunkar"];
// Hattat Kaftanı (13 Aralık 2026 önerisi): Ramazan Hikâyesi'nin (donem.js) 6. bölüm ödülü, SATILMAZ, +5 Ulema ile başlatır.
// 13 Aralık 2026: kullanıcı ONAYLADI → bayrak açık. Test/deneme için localStorage "__hattat_demo"="0" (web'de ?hattat=0) kapatır,
// "1" (?hattat=1) açar ("sadrazam_" öneki YOK: yedeğe girmez). Kapalıyken hiçbir yerde görünmez, sahiplik sayılmaz.
// Satılan kaftanlardan AYRI: KAFTAN_KEYS'e girmez (Market sayacı/"hepsi senin" kontrolleri değişmesin); eski tek seferlik
// "kaftan: true" satın alımı bunu AÇMAZ.
const HATTAT_KAFTAN_ON = true;
try { const q = location.search || ""; if (/[?&]hattat=([01])(&|$)/.test(q)) localStorage.setItem("__hattat_demo", RegExp.$1); } catch (e) {}
function _hattatOn() { let d = null; try { d = localStorage.getItem("__hattat_demo"); } catch (e) {} if (d === "0") return false; if (d === "1") return true; return HATTAT_KAFTAN_ON; }
KAFTAN_IMG.hattat = "assets/icons/item-kaftan-hattat.png";
const HATTAT_NM = ["Hattat Kaftanı", "Calligrapher's Kaftan"];
function _kaftanOwnedK(k) { const o = _cosmGet();
  if (k === "hattat") return _hattatOn() && Array.isArray(o.kaftanOwn) && o.kaftanOwn.includes("hattat");
  if (o.kaftan === true) return true; return Array.isArray(o.kaftanOwn) && o.kaftanOwn.includes(k); }
function _kaftanAny() { return KAFTAN_KEYS.some(_kaftanOwnedK) || _kaftanOwnedK("hattat"); }
function _kaftanAll() { return KAFTAN_KEYS.every(_kaftanOwnedK); }
function _kaftanBuy(k) { const o = _cosmGet(); const own = Array.isArray(o.kaftanOwn) ? o.kaftanOwn : []; if (!own.includes(k)) own.push(k); o.kaftanOwn = own; o.kaftanSel = k; _cosmSet(o); }
function _kaftanKey() {
  const sel = _cosmGet().kaftanSel;
  // "basit" kullanıcının bilinçli seçimiyse (Market önizlemesinde sade swatch'ine dönülmüşse)
  // sahip olunan başka bir kaftan varsa bile ona geri düşme — 6 Kasım 2026 gerçek bug'dı.
  if (sel === "basit") return "basit";
  if (sel === "hattat" && _kaftanOwnedK("hattat")) return "hattat";
  if (sel && KAFTAN_KEYS.includes(sel) && _kaftanOwnedK(sel)) return sel;
  return KAFTAN_KEYS.find(_kaftanOwnedK) || "basit";
}

const KALEM_IMG = {
  sade:     "assets/icons/item-kalem-sade.png",
  gumus:    "assets/icons/item-kalem-gumus.png",
  altin:    "assets/icons/item-kalem-altin.png",
  lacivert: "assets/icons/item-kalem-lacivert.png",
};
const VAKAYINAME_INKS = ["gumus", "altin", "lacivert"];
function _kalemOwnedK(k) { const o = _cosmGet(); if (o.kalem === true) return true; return Array.isArray(o.kalemOwn) && o.kalemOwn.includes(k); }
function _kalemAny() { return VAKAYINAME_INKS.some(_kalemOwnedK); }
function _kalemAll() { return VAKAYINAME_INKS.every(_kalemOwnedK); }
function _kalemBuy(k) { const o = _cosmGet(); const own = Array.isArray(o.kalemOwn) ? o.kalemOwn : []; if (!own.includes(k)) own.push(k); o.kalemOwn = own; o.kalemSel = k; _cosmSet(o); }
// null = sade (ücretsiz, varsayılan); aksi hâlde sahip olunan + seçili mürekkep
function _vakKey() {
  const sel = _cosmGet().kalemSel;
  // "sade" bilinçli seçimse sahip olunan başka bir mürekkep varsa bile ona geri düşme.
  if (sel === "sade") return null;
  if (sel && VAKAYINAME_INKS.includes(sel) && _kalemOwnedK(sel)) return sel;
  return VAKAYINAME_INKS.find(_kalemOwnedK) || null;
}
function _kalemImg(cls) {
  const k = _vakKey() || "sade";
  return `<img class="${cls || ""}" src="${KALEM_IMG[k]}" alt="">`;
}

function _ciniOwned(k) { const o = _cosmGet(); return (o.cini === true && CINI_LEGACY.includes(k)) || (Array.isArray(o.ciniOwn) && o.ciniOwn.includes(k)); }
function _ciniAny() { return CINI_FRAMES.some(f => _ciniOwned(f.k)); }
function _ciniAll() { return CINI_FRAMES.every(f => _ciniOwned(f.k)); }
// "cini" için: en az bir desene sahip mi (Vakayiname/ölüm ekranı gibi yerler için); diğerleri: alındı mı
function _cosmOwned(id) { return id === "cini" ? _ciniAny() : id === "oda" ? _odaAny() : !!_cosmGet()[id]; }
// 13 Kasım 2026: "hilal" (Sade Hilal) artık "off" gibi ikinci bir ÜCRETSİZ seçenek — hiç satın
// alma gerektirmez, CINI_FRAMES dizisinin dışında tutulur (emanet/sahiplik mantığına girmez).
// DİKKAT: ciniSel'i HİÇ dokunulmamış bir profilde doğrudan "off"/"hilal" yazmak Padişah'ın
// Emaneti'ni kırardı (emanet yalnız "bu türden hiçbir şeyi olmayana, seçimini ezmeden" verilir —
// ciniSel dolu görününce emanet kontrolü hiç çalışmazdı). Bunun yerine rastgele görsel varsayılan
// AYRI bir alana (ciniAutoDefault) yazılır; ciniSel gerçekten dokunulana kadar undefined kalır,
// böylece _frameK/_cardBackK emanet'i hâlâ devreye sokabilir. Bkz. _ciniDeliberate().
function _ciniDeliberate() { const k = _cosmGet().ciniSel; return k === "off" || k === "hilal" || (!!k && _ciniOwned(k)); }
function _cosmSel(id) {
  const o = _cosmGet();
  if (id === "cini") {
    const k = o.ciniSel;
    if (k === "off" || k === "hilal") return k;
    if (k && _ciniOwned(k)) return k;
    if (!o.ciniAutoDefault) { o.ciniAutoDefault = Math.random() < 0.5 ? "off" : "hilal"; _cosmSet(o); }
    return o.ciniAutoDefault;
  }
  return o[id] ? (o[id + "Sel"] || (COSMETICS[id].opts ? COSMETICS[id].opts[0][0] : true)) : null;
}
function _odaOwned(k) { const o = _cosmGet(); return Array.isArray(o.odaOwn) && o.odaOwn.includes(k); }
function _odaAny() { return ODA_ROOMS.some(r => _odaOwned(r.k)); }
function _odaAll() { return ODA_ROOMS.every(r => _odaOwned(r.k)); }
function _odaSel() { const k = _cosmGet().odaSel; return (k && k !== "off" && _odaOwned(k)) ? k : null; }
function _odaBuy(k) { // akçe düşmüşse çağrılır; kalıcı yaz + tak
  const o = _cosmGet(); const own = Array.isArray(o.odaOwn) ? o.odaOwn : [];
  if (!own.includes(k)) own.push(k); o.odaOwn = own; o.odaSel = k; _cosmSet(o);
}
function _applyOda() {
  const bg = document.getElementById("divan-bg"); if (!bg) return;
  const k = _odaSel();
  bg.style.backgroundImage = k ? `url('assets/oda/oda-${k}.jpg')` : "";
  bg.classList.toggle("oda", !!k);
}
function _ciniBuy(k) { // akçe düşmüşse çağrılır; kalıcı yaz + tak
  const o = _cosmGet(); const own = Array.isArray(o.ciniOwn) ? o.ciniOwn : [];
  if (!own.includes(k)) own.push(k); o.ciniOwn = own; o.ciniSel = k; _cosmSet(o);
}
function _applyCosmetics() {
  const c = document.getElementById("card"); if (!c) return;
  c.classList.remove("has-frame", ...CINI_FRAMES.map(f => "frame-" + f.k));
  const f = _frameK(); if (f) c.classList.add("has-frame", "frame-" + f);
  _applyOda();
  try { // K1-B barlar · K3-A kaftan köşesi
    const g = document.getElementById("game"); if (g) g.classList.toggle("bar-sedef", _barOn());
    const kb = document.querySelector("#kf-badge img"), want = KAFTAN_IMG[_kaftanKey()];
    if (kb && kb.getAttribute("src") !== want) kb.setAttribute("src", want);
  } catch (e) {}
}
// 1-A+B (13 Kasım 2026): kaftan rozetine dokununca Market'teki kaftan önizlemesiyle AYNI pencere açılır
// (showCosmVariantPreview zaten var — görsel, ad, avantaj metni, SATIN AL/GİY hepsi oradan gelir).
// Başka bir pencere açıkken (ör. ferman, yıl sonu) tetiklenmez — _fusePaused() aynı listeyi kontrol eder.
function _kfBadgeTap() {
  if (typeof isGameOver !== "undefined" && isGameOver) return;
  if (_fusePaused()) return;
  const btn = document.getElementById("kf-badge");
  if (btn) { btn.classList.add("kf-tap"); setTimeout(() => btn.classList.remove("kf-tap"), 140); }
  if (window.playButtonTap) playButtonTap();
  showCosmVariantPreview("kaftan", _kaftanKey());
}
// ── "Divan'da Kalmak" kozmetikleri (12 Kasım 2026 · K1-B K2-C K3-A + E emanet + kazanılan kozmetik) ──
// Hepsi YALNIZ GÖRÜNTÜ: kurala, sayıya, kart boyutuna dokunmaz. Takılı olan = sahip olunan seçim ya da
// o saltanatın emaneti (_emanet). Kaftan köşesi (#kf-badge) herkeste vardır; sade kaftan da orada durur.
function _barOn() { const o = _cosmGet(); return (!!o.bar && o.barSel !== "off") || _emanetIs("bar"); }
function _tozOn() { const o = _cosmGet(); return (!!o.toz && o.tozSel !== "off") || _emanetIs("toz"); }
// _frameK(): yalnız ÖN YÜZE (gerçek oynanan karta) border-image uygulanacak "eski desen" (tile)
// anahtarını döndürür. Yeni 4 tam-görsel desen (ve ücretsiz Sade Hilal) kendi çerçevesini zaten
// taşıyor — ön yüze border-image olarak uygulanmazlar (bkz. yorum CINI_FRAMES tanımının üstünde).
function _frameK() {
  if (_ciniDeliberate()) {
    const f = _cosmSel("cini");
    return (CINI_TILE_KEYS.includes(f) && _ciniOwned(f)) ? f : null;
  }
  return (_emanetIs("cini") && CINI_TILE_KEYS.includes(_emanet.k)) ? _emanet.k : null;
}
// _cardBackKey(): KART ARKASINDA (#card-back) gösterilecek gerçek anahtar — tile desenler, 4 yeni
// tam-görsel desen, ücretsiz Sade Hilal ya da Padişah'ın emaneti, hepsi buradan geçer. Oyuncu
// bilinçli bir şey seçtiyse (_ciniDeliberate) emanet onu asla ezmez; seçmediyse (rastgele
// varsayılan AÇIK/Hilal) emanet varsa o gösterilir, yoksa varsayılan görsel.
function _cardBackKey() {
  if (_ciniDeliberate()) {
    const f = _cosmSel("cini");
    if (f === "hilal") return "hilal";
    return (f !== "off" && _ciniOwned(f)) ? f : null;
  }
  if (_emanetIs("cini")) return _emanet.k;
  const f = _cosmSel("cini");
  return f === "hilal" ? "hilal" : null;
}
// K2-C Altın Toz: kart sürüklenirken ve uçarken ardında (hareketin tersindeki kenarda) zerreler.
// onMove/flyOff içinden try/catch ile çağrılır — buradaki bir hata kaydırmayı asla kesemez.
var _dustLastX = null, _dustLive = 0, _dustRM = false;
function _dustBegin() { _dustLastX = null; try { _dustRM = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { _dustRM = false; } }
function _dustSpawn(r, dx, n) {
  for (let i = 0; i < n && _dustLive < 70; i++) {
    const d = document.createElement("div"); d.className = "km-dust"; d.setAttribute("aria-hidden", "true");
    const edge = dx > 0 ? r.left + 10 : r.right - 10, sz = 3 + Math.random() * 5;
    d.style.left = (edge + (Math.random() * 30 - 15)) + "px";
    d.style.top = (r.top + Math.random() * r.height) + "px";
    d.style.width = d.style.height = sz + "px";
    d.style.setProperty("--dx", ((dx > 0 ? -1 : 1) * (20 + Math.random() * 50)) + "px");
    d.style.setProperty("--dy", (Math.random() * 60 - 10) + "px");
    document.body.appendChild(d); _dustLive++;
    setTimeout(() => { d.remove(); _dustLive = Math.max(0, _dustLive - 1); }, 950);
  }
}
function _dustDrag(dx) {
  if (_dustRM || !_tozOn()) return;
  if (_dustLastX !== null && Math.abs(dx - _dustLastX) > 2.5 && Math.abs(dx) > 14) {
    _dustSpawn(card.getBoundingClientRect(), dx, 2);
    _dustLastX = dx;
  } else if (_dustLastX === null) _dustLastX = dx;
}
function _dustFly(dir) {
  if (_dustRM || !_tozOn()) return;
  const sign = dir === "right" ? 1 : -1; let k = 0;
  const step = () => { if (k++ >= 5) return; try { const r = card.getBoundingClientRect(); if (r.right > -40 && r.left < innerWidth + 40) _dustSpawn(r, sign, 4); } catch (e) {} setTimeout(step, 45); };
  step();
}
// ── E · Padişah'ın emaneti: her saltanatın başında oyuncunun SAHİP OLMADIĞI bir kozmetik o saltanat
// boyunca ödünç verilir (çini çerçeve / sedef barlar / altın toz). Saltanat bitince geri alınır; özet
// ekranında EMANET_PRICE akçeye kalıcı alınabilir. Yalnız o türden HİÇBİR şeyi olmayana verilir (seçimini
// ezmesin). Kayıtta v8.em; art arda iki saltanatta aynı emanet gelmez (sadrazam_emanet_last).
const EMANET_PRICE = 8, EMANET_LAST_KEY = "sadrazam_emanet_last";
var _emanet = null;    // { t: "cini"|"bar"|"toz", k?: desen, said: 0|1 }
var _earnedNow = null; // bu saltanatta kazanılan kozmetik (özet ekranı çipi)
function _emanetIs(t, k) { return !!(_emanet && _emanet.t === t && (k == null || _emanet.k === k)); }
function _emanetClean(o) {
  if (!o || typeof o !== "object") return null;
  if (o.t === "bar" || o.t === "toz") return { t: o.t, said: o.said ? 1 : 0 };
  if (o.t === "cini" && CINI_FRAMES.some(f => f.k === o.k)) return { t: "cini", k: o.k, said: o.said ? 1 : 0 };
  return null;
}
function _emanetOwned(e) { e = e || _emanet; if (!e) return false; const o = _cosmGet(); return e.t === "cini" ? _ciniOwned(e.k) : !!o[e.t]; }
function _emanetName(en, e) {
  e = e || _emanet; if (!e) return "";
  if (e.t === "cini") { const f = CINI_FRAMES.find(x => x.k === e.k); return en ? `${f.en} Tile Frame` : `${f.tr} Çini Çerçevesi`; }
  return en ? COSMETICS[e.t].en : COSMETICS[e.t].tr;
}
function _emanetStart() {
  _emanet = null;
  if (!AKCE_SYSTEM_ENABLED) return;
  const o = _cosmGet(), pool = [];
  if (!_ciniAny()) CINI_FRAMES.forEach(f => pool.push({ t: "cini", k: f.k }));
  if (!o.bar) pool.push({ t: "bar" }, { t: "bar" }); // tek seçenekli türler desenler arasında kaybolmasın
  if (!o.toz) pool.push({ t: "toz" }, { t: "toz" });
  if (!pool.length) return;
  let last = ""; try { last = localStorage.getItem(EMANET_LAST_KEY) || ""; } catch (e) {}
  const id = (e) => e.t + (e.k ? ":" + e.k : "");
  const fresh = pool.filter(e => id(e) !== last);
  const pick = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length ? fresh.length : pool.length))];
  _emanet = { t: pick.t, said: 0 }; if (pick.k) _emanet.k = pick.k;
  try { localStorage.setItem(EMANET_LAST_KEY, id(pick)); } catch (e) {}
  _an("emanet_given", { id: id(pick) });
}
// dealNext: ilk kart(lar)dan sonra tek bildirim (yeni oyuncuda öğretici kartlar bitince)
function _emanetAnnounce() {
  if (!_emanet || _emanet.said || isGameOver || _emanetOwned()) return;
  if (cardsPlayed < (_nuxGame ? 4 : 1)) return;
  _emanet.said = 1;
  const en = window.LANG === 'en';
  _notify(`<b>${en ? "THE SULTAN'S LOAN" : "PADİŞAH'IN EMANETİ"}</b><span>${_nEsc(en ? `${_emanetName(true)}: yours for this reign.` : `${_emanetName(false)}: bu saltanat boyunca sende.`)}</span>`, 4200, "cag");
}
function _emanetGrant() {
  const e = _emanet; if (!e) return;
  if (e.t === "cini") _ciniBuy(e.k);
  else { const o = _cosmGet(); o[e.t] = true; o[e.t + "Sel"] = "on"; _cosmSet(o); }
}
function _emanetThumb(e) {
  e = e || _emanet;
  return e.t === "cini" ? `<span class="em-th em-cini" style="background-image:url('${_ciniSwatchUrl(e.k)}')"></span>`
    : `<span class="em-th"><img src="${COSMETICS[e.t].icon}" alt=""></span>`;
}
// Saltanat sonu teklifi (Hüküm Fermanı ve ölüm ekranı ortak). where: "ferman" | "olum"
function _emanetOfferEl(where) {
  if (!_emanet || _emanetOwned() || !AKCE_SYSTEM_ENABLED) return null;
  const en = window.LANG === 'en', el = document.createElement("div");
  el.className = "em-offer";
  el.innerHTML = `${_emanetThumb()}<div class="em-tx"><div class="em-k">${en ? "THE LOAN RETURNS TO THE SULTAN" : "EMANET PADİŞAH'A DÖNÜYOR"}</div>
    <div class="em-n">${_nEsc(_emanetName(en))}</div>
    <div class="em-msg" aria-live="polite">${en ? `Keep it for ${EMANET_PRICE} akce.` : `${EMANET_PRICE} akçeye senin olsun.`}</div></div>
    <button type="button" class="mi-buy em-buy">${EMANET_PRICE} ${AKCE_COIN_SVG}</button>`;
  const btn = el.querySelector(".em-buy"), msg = el.querySelector(".em-msg");
  btn.onclick = () => {
    if (_emanetOwned()) return;
    if (!spendAkce(EMANET_PRICE)) {
      msg.textContent = en ? `You need ${EMANET_PRICE} akce. You have ${getAkceBalance()}.` : `${EMANET_PRICE} akçe gerekiyor. Sende ${getAkceBalance()} var.`;
      msg.classList.add("no");
      if (where === "olum") { try { showAkceScreen(); setTimeout(_marketShowAkce, 250); } catch (e) {} }
      return;
    }
    _emanetGrant();
    if (window.playSelectConfirm) playSelectConfirm();
    _an("cosmetic_buy", { id: _emanet.t, where: "emanet_" + where });
    updateAkceUI(); _applyCosmetics();
    msg.classList.remove("no"); msg.textContent = en ? "It is yours for good." : "Artık kalıcı olarak senin.";
    btn.remove(); el.classList.add("own");
  };
  return el;
}
// Kazanılan kozmetik: 2. yılı İLK KEZ bitiren oyuncuya Zümrüt kaftan (varsa İznik çini). _ysFinish'ten.
const EARN_Y2_KEY = "sadrazam_earned_y2";
function _earnY2(item) {
  if (!item || item.endedYear !== 2 || item.skip || isGameOver) return;
  try { if (localStorage.getItem(EARN_Y2_KEY) === "1") return; localStorage.setItem(EARN_Y2_KEY, "1"); } catch (e) { return; }
  const en = window.LANG === 'en'; let got = null;
  if (!_kaftanOwnedK("zumrut")) {
    const o = _cosmGet(), own = Array.isArray(o.kaftanOwn) ? o.kaftanOwn : [], had = _kaftanAny();
    own.push("zumrut"); o.kaftanOwn = own;
    if (!had) o.kaftanSel = "zumrut"; // ilk kaftanı: giydir (başka kaftanı varsa seçimine dokunma)
    _cosmSet(o);
    got = { id: "kaftan", tr: "Zümrüt Kaftan", en: "Emerald Kaftan", img: KAFTAN_IMG.zumrut };
  } else if (!_ciniOwned("iznik")) {
    const sel = _cosmGet().ciniSel; _ciniBuy("iznik");
    if (sel) { const o = _cosmGet(); o.ciniSel = sel; _cosmSet(o); }
    got = { id: "cini", tr: "İznik Çini Çerçevesi", en: "Iznik Tile Frame", img: "assets/icons/item-cini-cerceve.png" };
  }
  if (!got) return;
  _earnedNow = got; _applyCosmetics();
  item.stations.unshift(en ? `TWO YEARS IN THE DIVAN · the Sultan's gift: ${got.en.toUpperCase()}, yours for good` : `DİVAN'DA İKİ YIL · Sultan'ın ihsanı: ${got.tr.toLocaleUpperCase("tr")}, artık senin`);
  _an("cosmetic_earned", { id: got.id });
}
function _kaftanImg(cls) {
  return `<img class="cosm-kaftan ${cls || ""}" src="${KAFTAN_IMG[_kaftanKey()]}" alt="">`;
}
// Yetersiz akçe: pencereyi kapat, Market'in akçe sekmesine geç (oyuncu kese alıp geri dönebilsin)
function _cosmNeedAkce(msgEl, price, closeFn) {
  const en = window.LANG === 'en';
  if (msgEl) msgEl.textContent = en ? `You need ${price} akce. Pouches are in the Akce tab.` : `${price} akçe gerekiyor. Keseler Akçe sekmesinde.`;
  setTimeout(() => { if (closeFn) closeFn(); _marketShowAkce(); }, 1100);
}
// C1 (13 Kasım 2026): Market'teki tüm kozmetiklerin toplam/sahip olunan sayısı (ücretsiz
// varsayılanlar hariç — yalnız gerçekten satın alınabilenler sayılır).
function _cosmProgress() {
  let owned = 0, total = 0;
  const count = (keys, ownedFn) => { total += keys.length; owned += keys.filter(ownedFn).length; };
  count(COSMETICS.kaftan.opts.map(o => o[0]), _kaftanOwnedK);
  count(COSMETICS.kalem.opts.map(o => o[0]), _kalemOwnedK);
  count(COSMETICS.tugra.opts.map(o => o[0]), _tugraOwnedK);
  count(COSMETICS.muhur.opts.map(o => o[0]), _muhurOwnedK);
  count(ODA_ROOMS.map(r => r.k), _odaOwned);
  count(CINI_FRAMES.map(f => f.k), _ciniOwned);
  for (const id of ["kedi", "bar", "toz"]) { total++; if (_cosmOwned(id)) owned++; }
  return { owned, total };
}
function _renderCosmProgress() {
  const box = document.getElementById("market-cosmetic-list"); if (!box) return;
  const en = window.LANG === 'en';
  let pill = document.getElementById("cosm-progress-pill");
  if (!pill) { pill = document.createElement("div"); pill.id = "cosm-progress-pill"; box.prepend(pill); }
  const { owned, total } = _cosmProgress();
  pill.textContent = en ? `${owned} / ${total} COSMETICS COLLECTED` : `${owned} / ${total} KOZMETİK TOPLANDI`;
}
function renderCosmeticRows() {
  const box = document.getElementById("market-cosmetic-list"); if (!box) return;
  const en = window.LANG === 'en';
  box.querySelectorAll(".mc-cosm").forEach(e => e.remove());
  _renderCosmProgress();
  for (const [id, c] of Object.entries(COSMETICS)) {
    if (id === "muhur") continue; // kendi satırı var, bkz. renderMarketCosmetics
    const row = document.createElement("div"); row.className = "mc-row mc-cosm"; row.dataset.id = id;
    let extra = "", ctrl = "";
    if (id === "cini") {
      const sel = _cosmSel("cini");
      const hilalTile = { k: "hilal", tr: "Sade Hilal", en: "Plain Crescent" };
      extra = `<div class="cf-tiles">${[hilalTile, ...CINI_FRAMES].map(f => { const free = f.k === "hilal", own = free || _ciniOwned(f.k), on = own && sel === f.k;
        return `<button type="button" class="cf-tile${own ? " own" : ""}${on ? " on" : ""}" data-k="${f.k}" aria-label="${en ? f.en : f.tr}"><span class="cf-sw" style="background-image:url('${_ciniSwatchUrl(f.k)}')"></span><span class="cf-l">${en ? f.en : f.tr}</span><span class="cf-p">${on ? (en ? "ON" : "TAKILI") : free ? (en ? "FREE" : "ÜCRETSİZ") : own ? CF_TICK_SVG : `${f.price} ${AKCE_COIN_SVG}`}</span></button>`; }).join("")}</div>`;
    } else if (id === "oda") {
      const sel = _odaSel();
      extra = `<div class="cf-tiles oda-tiles">${ODA_ROOMS.map(r => { const own = _odaOwned(r.k), on = sel === r.k;
        return `<button type="button" class="cf-tile${own ? " own" : ""}${on ? " on" : ""}" data-k="${r.k}" aria-label="${en ? r.en : r.tr}"><span class="cf-sw oda-sw" style="background-image:url('assets/oda/oda-${r.k}-on.jpg')"></span><span class="cf-l">${en ? r.en : r.tr}</span><span class="cf-p">${on ? (en ? "ON" : "AÇIK") : own ? CF_TICK_SVG : `${r.price} ${AKCE_COIN_SVG}`}</span></button>`; }).join("")}</div>`;
    } else if (id === "kaftan" || id === "kalem" || id === "tugra") {
      // 6 Kasım 2026: üçü de artık ayrı ayrı satılan "varyant" ürünler — çini/oda ile aynı kalıp.
      const ownedFn = id === "kaftan" ? _kaftanOwnedK : id === "kalem" ? _kalemOwnedK : _tugraOwnedK;
      const selNow = id === "kaftan" ? _kaftanKey() : id === "kalem" ? _vakKey() : _tugraSelK();
      const imgFor = id === "kaftan" ? (k => KAFTAN_IMG[k]) : id === "kalem" ? (k => KALEM_IMG[k]) : (k => _tugraFor(k));
      // kaftan/kalem gerçek görselleri 1:1 kare, tuğra yatay — .cf-sw'nin varsayılan 3:4+stretch'i (çini için
      // yazılmıştı) hepsini dikey uzatıyordu; her birine kendi oranına uygun sınıf veriliyor (6 Kasım 2026).
      const swCls = id === "tugra" ? "cf-sw tugra-sw" : "cf-sw muhur-sw";
      const optList = id === "kaftan" && _hattatOn() ? [...c.opts, ["hattat", "Hattat", "Calligrapher", null]] : c.opts;
      extra = `<div class="cf-tiles">${optList.map(([k, tr, enN, price]) => { const own = ownedFn(k), on = own && selNow === k, gift = price == null;
        return `<button type="button" class="cf-tile${own ? " own" : ""}${on ? " on" : ""}${gift ? " gift" : ""}${gift && !own ? " locked" : ""}" data-k="${k}" aria-label="${en ? enN : tr}"><span class="${swCls}" style="background-image:url('${imgFor(k)}')"></span><span class="cf-l">${en ? enN : tr}</span><span class="cf-p">${on ? (en ? "ON" : "TAKILI") : own ? CF_TICK_SVG : gift ? (en ? "NOT SOLD" : "SATILMAZ") : `${price} ${AKCE_COIN_SVG}`}</span></button>`; }).join("")}</div>`;
      if (id === "kaftan" && _hattatOn()) extra = `<div class="mc-gift">${en ? "The fourth, the <b>Calligrapher's Kaftan</b>, is never sold: it is the Ramadan Tale's reward (+5 Ulema)." : "Dördüncüsü <b>Hattat Kaftanı</b> satılmaz: Ramazan Hikâyesi'nin ödülü (+5 Ulema)."}</div>` + extra;
    } else if (c.opts && _cosmOwned(id)) { // kedi: sahibine seçenekler
      const sel = _cosmSel(id);
      extra = `<div class="mc-opts">${c.opts.map(([k, tr, enN]) => `<button type="button" class="mc-opt${sel === k ? " on" : ""}" data-k="${k}">${en ? enN : tr}</button>`).join("")}</div>`;
    } else {
      ctrl = _cosmOwned(id) ? `<span class="mc-owned">${en ? "OWNED" : "SENİN"}</span>` : `<button type="button" class="mi-buy mc-btn mc-buy">${c.price} ${AKCE_COIN_SVG}</button>`;
    }
    if (id === "oda" || id === "kaftan" || id === "kalem" || id === "tugra") ctrl = "";
    const ico = id === "kaftan" ? _kaftanImg()
              : id === "kalem" ? _kalemImg()
              : id === "tugra" ? `<img src="${_tugraCardBack() || c.icon}" alt="">`
              : `<img src="${c.icon}" alt="">`;
    row.innerHTML = `<div class="mc-prev mc-ico">${ico}</div><div class="mc-info"><div class="mc-name">${en ? c.en : c.tr}</div><div class="mc-desc">${en ? c.den : c.dtr}</div>${extra}</div>${ctrl}`;
    box.appendChild(row);
    if (id === "cini") row.querySelectorAll(".cf-tile").forEach(b => b.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); showCiniPreview(b.dataset.k); }));
    if (id === "oda") { row.querySelectorAll(".cf-tile").forEach(b => b.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); showOdaPreview(b.dataset.k); }));
      row.querySelector(".mc-ico")?.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); showOdaPreview(_odaSel() || ODA_ROOMS[0].k); }); }
    if (id === "kaftan" || id === "kalem" || id === "tugra") {
      row.querySelectorAll(".cf-tile").forEach(b => b.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); showCosmVariantPreview(id, b.dataset.k); }));
    }
    row.querySelectorAll(".mc-opt").forEach(b => b.addEventListener("click", () => {
      const o = _cosmGet(); o[id + "Sel"] = b.dataset.k; _cosmSet(o);
      if (window.playSelectConfirm) playSelectConfirm();
      _applyCosmetics(); renderCosmeticRows();
      if (id === "kedi" && b.dataset.k === "on") setTimeout(() => DivanCat.walk(true), 400);
    }));
    row.querySelector(".mc-buy")?.addEventListener("click", () => {
      const status = document.getElementById("akce-status");
      if (_cosmOwned(id)) return;
      if (!spendAkce(c.price)) { _cosmNeedAkce(status, c.price); return; }
      const o = _cosmGet(); o[id] = true; if (c.opts) o[id + "Sel"] = c.opts[0][0]; _cosmSet(o);
      if (window.playSelectConfirm) playSelectConfirm();
      if (status) status.textContent = en ? "It is yours." : "Artık senin.";
      _an("cosmetic_buy", { id, where: "market" });
      if (id === "kedi") setTimeout(() => DivanCat.walk(true), 600);
      updateAkceUI(); _applyCosmetics(); renderCosmeticRows();
    });
  }
}
// 6 Kasım 2026: kaftan/kalem/tuğra için ortak önizleme penceresi — çini/oda'daki desenle aynı:
// büyük görsel, mini önizleme şeridi, fiyat, SATIN AL/GİY, sahip olunca "varsayılana dön".
function _cosmVariantImgFor(id) { return id === "kaftan" ? KAFTAN_IMG : id === "kalem" ? KALEM_IMG : id === "muhur" ? MUHUR_IMG : null; }
function showCosmVariantPreview(id, k0) {
  document.getElementById("cv-preview")?.remove();
  const en = window.LANG === 'en', c = COSMETICS[id];
  const ownedFn = id === "kaftan" ? _kaftanOwnedK : id === "kalem" ? _kalemOwnedK : id === "muhur" ? _muhurOwnedK : _tugraOwnedK;
  const selFn = id === "kaftan" ? _kaftanKey : id === "kalem" ? _vakKey : id === "muhur" ? _muhurKey : _tugraSelK;
  const buyFn = id === "kaftan" ? _kaftanBuy : id === "kalem" ? _kalemBuy : id === "muhur" ? _muhurBuy : _tugraBuy;
  const imgMap = _cosmVariantImgFor(id);
  const imgFor = (k) => imgMap ? imgMap[k] : _tugraFor(k);
  const freeKey = id === "kaftan" ? "basit" : id === "kalem" ? "sade" : id === "muhur" ? "sade" : null; // tuğra'da "sade" yok, ferman tuğrası zaten ayrı/ücretsiz
  // 6 Kasım 2026 (kullanıcı bulgusu): ücretsiz varsayılan artık ayrı bir "varsayılana dön" linki
  // DEĞİL, diğerleriyle AYNI şeritte seçilebilir bir küçük görsel (kaftan/kalem 3→4, muhur 4→5).
  // Açılışta da hep ilk ücretli seçenek değil, O AN GİYİLİ/TAKILI olan gösterilir.
  const allKeys0 = freeKey ? [[freeKey, "Sade", "Plain"], ...c.opts] : c.opts;
  const allKeys = id === "kaftan" && _hattatOn() ? [...allKeys0, ["hattat", "Hattat", "Calligrapher", null]] : allKeys0;
  const ov = document.createElement("div"); ov.id = "cv-preview"; ov.className = "info-panel-overlay cosm-pop";
  // selFn() bazılarında (kalem/tuğra) hiçbir şey sahiplenilmemişken null döner — bu durumda
  // ücretsiz varsayılana (varsa) ya da ilk ücretli seçeneğe (tuğra'da olduğu gibi) düş.
  let k = allKeys.some(o => o[0] === k0) ? k0 : (selFn() || freeKey || c.opts[0][0]), busy = false;
  const close = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 250); };
  const render = () => {
    const isFree = freeKey && k === freeKey;
    const opt = allKeys.find(o => o[0] === k);
    const price = isFree ? 0 : opt[3];
    const own = isFree ? true : ownedFn(k);
    const gift = !isFree && price == null; // Hattat Kaftanı: satılmaz, Ramazan Hikâyesi'nde kazanılır
    // selFn() null dönünce (kalem/tuğra, hiçbir şey seçilmemiş) fiilen ücretsiz varsayılan
    // kullanılıyor demektir (bkz. _kalemImg) — "on" durumunu buna göre normalize et.
    const on = (selFn() || freeKey) === k;
    ov.innerHTML = `<div class="ip-box cp-box">
      <div class="ip-title">${(en ? c.en : c.tr).toLocaleUpperCase(en ? "en" : "tr")}</div>
      <img class="kp-img${gift && !own ? " locked" : ""}" src="${imgFor(k)}" alt="">
      <div class="kp-sw">${allKeys.map(([key, tr, enN]) => `<button type="button" class="sw img-sw${key === k ? " on" : ""}" data-k="${key}" aria-label="${en ? enN : tr}"><img src="${imgFor(key)}" alt=""></button>`).join("")}</div>
      <div class="kp-name">${opt[en ? 2 : 1]}</div>
      ${gift ? `<div class="kp-gift">${en ? "Starts you +5 Ulema. Earned in the Ramadan Tale's sixth chapter." : "+5 Ulema ile başlatır. Ramazan Hikâyesi'nin 6. bölümünde kazanılır."}</div>` : ""}
      <div class="cp-price">${isFree ? (en ? "Free" : "Ücretsiz") : (own ? (en ? "Yours" : "Senin") : gift ? (en ? "Ramadan Tale reward · never sold" : "Ramazan Hikâyesi ödülü · satılmaz") : `${AKCE_COIN_SVG} ${price} ${en ? "AKCE" : "AKÇE"}`)}</div>
      <div class="cp-actions"><button type="button" class="cp-close">${en ? "CLOSE" : "KAPAT"}</button>
        ${gift && !own ? "" : own ? `<button type="button" class="cp-main cp-wear"${on ? " disabled" : ""}>${on ? (en ? "WORN ✓" : "GİYİLİ ✓") : (en ? "WEAR" : "GİY")}</button>` : `<button type="button" class="cp-main cp-buy">${en ? "BUY" : "SATIN AL"}</button>`}</div>
      <div class="cp-msg" aria-live="polite"></div></div>`;
    ov.querySelector(".cp-close").onclick = close;
    ov.querySelectorAll(".kp-sw .sw").forEach(b => b.onclick = () => { if (busy) return; k = b.dataset.k; render(); });
    const buy = ov.querySelector(".cp-buy");
    if (buy) buy.onclick = () => {
      if (busy || ownedFn(k)) return; busy = true; buy.disabled = true;
      if (!spendAkce(price)) { busy = false; buy.disabled = false; _cosmNeedAkce(ov.querySelector(".cp-msg"), price, close); return; }
      buyFn(k);
      if (window.playSelectConfirm) playSelectConfirm();
      _an("cosmetic_buy", { id: id + "_" + k, where: "market" });
      updateAkceUI(); _applyCosmetics(); renderCosmeticRows(); if (id === "muhur") renderMarketCosmetics();
      busy = false; render();
      ov.querySelector(".cp-msg").textContent = en ? "It is yours." : "Artık senin.";
    };
    const wear = ov.querySelector(".cp-wear");
    if (wear) wear.onclick = () => { const o = _cosmGet(); o[id + "Sel"] = k; _cosmSet(o); if (window.playSelectConfirm) playSelectConfirm(); _applyCosmetics(); renderCosmeticRows(); if (id === "muhur") renderMarketCosmetics(); render(); };
  };
  render();
  ov.addEventListener("click", e => { if (e.target === ov) close(); });
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
}
// M2-A (8 Ekim 2026): çini önizleme penceresi — gerçek kart, seçili çerçeve, arka yüzden dönüş,
// desenler arası geçiş, fiyat düğmenin üstünde. Sahip olunan desende SATIN AL pasif "SENİN"; TAK / TAKILI.
// 13 Kasım 2026: "hilal" artık listenin başında, CINI_FRAMES'in dışında ama aynı önizlemede —
// her zaman sahip olunan (ücretsiz) tek seçenek. Tam-görsel desenlerde (hilal dahil) ön yüz
// önizlemesine (.cf-card) border eklenmez — gerçek oyundaki davranışla aynı.
function _ciniPopTiles() { return [{ k: "hilal", tr: "Sade Hilal", en: "Plain Crescent", price: 0 }, ...CINI_FRAMES]; }
function showCiniPreview(k0) {
  document.getElementById("cini-preview")?.remove();
  const en = window.LANG === 'en';
  const ov = document.createElement("div"); ov.id = "cini-preview"; ov.className = "info-panel-overlay cosm-pop";
  const all = _ciniPopTiles();
  let k = all.some(f => f.k === k0) ? k0 : "hilal", busy = false;
  const close = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 250); };
  const render = () => {
    const f = all.find(x => x.k === k), free = k === "hilal", own = free || _ciniOwned(k), on = own && _cosmSel("cini") === k;
    const isTile = CINI_TILE_KEYS.includes(k);
    ov.innerHTML = `<div class="ip-box cp-box">
      <div class="ip-title">${en ? "TILE" : "ÇİNİ"} · ${(en ? f.en : f.tr).toLocaleUpperCase(en ? "en" : "tr")}</div>
      <div class="cf-card${isTile ? " has-frame frame-" + k : ""}"><div class="cf-img" style="background-image:url('assets/characters/1-sultan.jpg')"></div>
        <div class="cf-bt"><b>${en ? "MY SULTAN" : "PADİŞAHIM"}</b><span>${en ? "News has come from the Divan. Are you loyal to me?" : "Divan'dan haberler geldi. Bana sadık mısın?"}</span></div><div class="cf-back frame-${k}"></div></div>
      <div class="cf-tiles cf-pop-tiles">${all.map(x => `<button type="button" class="cf-tile mini${x.k === k ? " on" : ""}${(x.k === "hilal" || _ciniOwned(x.k)) ? " own" : ""}" data-k="${x.k}" aria-label="${en ? x.en : x.tr}"><span class="cf-sw" style="background-image:url('${_ciniSwatchUrl(x.k)}')"></span></button>`).join("")}</div>
      <div class="cp-price">${free ? (en ? "Free" : "Ücretsiz") : own ? (en ? "This pattern is yours" : "Bu desen senin") : `${AKCE_COIN_SVG} ${f.price} ${en ? "AKCE" : "AKÇE"}`}</div>
      <div class="cp-actions"><button type="button" class="cp-close">${en ? "CLOSE" : "KAPAT"}</button>
        ${own ? `<button type="button" class="cp-main cp-wear"${on ? " disabled" : ""}>${on ? (en ? "ON ✓" : "TAKILI ✓") : (en ? "WEAR" : "TAK")}</button>` : `<button type="button" class="cp-main cp-buy">${en ? "BUY" : "SATIN AL"}</button>`}</div>
      ${own && on && !free ? `<button type="button" class="cp-off">${en ? "Remove frame" : "Çerçeveyi çıkar"}</button>` : ""}
      <div class="cp-msg" aria-live="polite"></div></div>`;
    ov.querySelector(".cp-close").onclick = close;
    ov.querySelectorAll(".cf-pop-tiles .cf-tile").forEach(b => b.onclick = () => { if (busy) return; k = b.dataset.k; render(); });
    const buy = ov.querySelector(".cp-buy");
    if (buy) buy.onclick = () => {
      if (busy || _ciniOwned(k)) return; busy = true; buy.disabled = true;
      const price = CINI_FRAMES.find(x => x.k === k).price;
      if (!spendAkce(price)) { busy = false; buy.disabled = false; _cosmNeedAkce(ov.querySelector(".cp-msg"), price, close); return; }
      _ciniBuy(k);
      if (window.playSelectConfirm) playSelectConfirm();
      _an("cosmetic_buy", { id: "cini_" + k, where: "market" });
      updateAkceUI(); _applyCosmetics(); renderCosmeticRows();
      busy = false; render();
      ov.querySelector(".cp-msg").textContent = en ? "It is yours, and it is on your cards." : "Artık senin; kartlarına takıldı.";
    };
    const wear = ov.querySelector(".cp-wear");
    if (wear) wear.onclick = () => { const o = _cosmGet(); o.ciniSel = k; _cosmSet(o); if (window.playSelectConfirm) playSelectConfirm(); _applyCosmetics(); renderCosmeticRows(); render(); };
    const off = ov.querySelector(".cp-off");
    if (off) off.onclick = () => { const o = _cosmGet(); o.ciniSel = "off"; _cosmSet(o); _applyCosmetics(); renderCosmeticRows(); render(); };
  };
  render();
  ov.addEventListener("click", e => { if (e.target === ov) close(); });
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
}
// F-A (10 Ekim 2026): Divan Odası önizleme — net oda görseli, üstünde örnek kart; odalar arası geçiş;
// alınmadıysa fiyat + SATIN AL, alındıysa KULLAN / AÇIK + "Varsayılan salona dön".
function showOdaPreview(k0) {
  document.getElementById("oda-preview")?.remove();
  const en = window.LANG === 'en';
  const ov = document.createElement("div"); ov.id = "oda-preview"; ov.className = "info-panel-overlay cosm-pop";
  let k = ODA_ROOMS.some(r => r.k === k0) ? k0 : ODA_ROOMS[0].k, busy = false;
  const close = () => { ov.classList.remove("on"); setTimeout(() => ov.remove(), 250); };
  const render = () => {
    const r = ODA_ROOMS.find(x => x.k === k), own = _odaOwned(k), on = _odaSel() === k;
    ov.innerHTML = `<div class="ip-box cp-box">
      <div class="ip-title">${en ? "CHAMBER" : "ODA"} · ${(en ? r.en : r.tr).toLocaleUpperCase(en ? "en" : "tr")}</div>
      <div class="oda-view" style="background-image:url('assets/oda/oda-${k}-on.jpg')"><div class="oda-card"><div class="oda-ci" style="background-image:url('assets/characters/1-sultan.jpg')"></div><b>${en ? "MY SULTAN" : "PADİŞAHIM"}</b></div></div>
      <div class="cf-tiles cf-pop-tiles">${ODA_ROOMS.map(x => `<button type="button" class="cf-tile mini${x.k === k ? " on" : ""}${_odaOwned(x.k) ? " own" : ""}" data-k="${x.k}" aria-label="${en ? x.en : x.tr}"><span class="cf-sw oda-sw" style="background-image:url('assets/oda/oda-${x.k}-on.jpg')"></span></button>`).join("")}</div>
      <div class="cp-price">${own ? (en ? "This chamber is yours" : "Bu oda senin") : `${AKCE_COIN_SVG} ${r.price} ${en ? "AKCE" : "AKÇE"}`}</div>
      <div class="cp-actions"><button type="button" class="cp-close">${en ? "CLOSE" : "KAPAT"}</button>
        ${own ? `<button type="button" class="cp-main cp-wear"${on ? " disabled" : ""}>${on ? (en ? "IN USE ✓" : "AÇIK ✓") : (en ? "USE" : "KULLAN")}</button>` : `<button type="button" class="cp-main cp-buy">${en ? "BUY" : "SATIN AL"}</button>`}</div>
      ${on ? `<button type="button" class="cp-off">${en ? "Back to the default hall" : "Varsayılan salona dön"}</button>` : ""}
      <div class="cp-msg" aria-live="polite"></div></div>`;
    ov.querySelector(".cp-close").onclick = close;
    ov.querySelectorAll(".cf-pop-tiles .cf-tile").forEach(b => b.onclick = () => { if (busy) return; k = b.dataset.k; render(); });
    const buy = ov.querySelector(".cp-buy");
    if (buy) buy.onclick = () => {
      if (busy || _odaOwned(k)) return; busy = true; buy.disabled = true;
      const price = ODA_ROOMS.find(x => x.k === k).price;
      if (!spendAkce(price)) { busy = false; buy.disabled = false; _cosmNeedAkce(ov.querySelector(".cp-msg"), price, close); return; }
      _odaBuy(k);
      if (window.playSelectConfirm) playSelectConfirm();
      _an("cosmetic_buy", { id: "oda_" + k, where: "market" });
      updateAkceUI(); _applyCosmetics(); renderCosmeticRows();
      busy = false; render();
      ov.querySelector(".cp-msg").textContent = en ? "It is yours; your cards now sit in this chamber." : "Artık senin; kartların bu odada.";
    };
    const wear = ov.querySelector(".cp-wear");
    if (wear) wear.onclick = () => { const o = _cosmGet(); o.odaSel = k; _cosmSet(o); if (window.playSelectConfirm) playSelectConfirm(); _applyCosmetics(); renderCosmeticRows(); render(); };
    const off = ov.querySelector(".cp-off");
    if (off) off.onclick = () => { const o = _cosmGet(); o.odaSel = "off"; _cosmSet(o); _applyCosmetics(); renderCosmeticRows(); render(); };
  };
  render();
  ov.addEventListener("click", e => { if (e.target === ov) close(); });
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
}
// ── K7 (8 Ekim 2026, kullanıcının gönderdiği görselle 1 Kasım 2026'da güncellendi):
// Divan kedisi — sahibi açtıysa ara sıra ekranın en altından yürüyerek geçer.
// pointer-events: none (dokunmayı engellemez), kartın altındaki şeritte; açık bir pencere varken çıkmaz.
// Elle çizilmiş düz SVG yerine gerçek bir illüstrasyon (assets/cat/). 3 katman:
// gövde+kuyruk (cat_body.png, but/kalça dahil — sabit), arka alt bacak+pati
// (cat_hind.png, dizden sallanır), ön alt bacak+pati (cat_front.png, omuzdan
// sallanır). Kesim çizgisi DİZİN ALTINDA tutulmalı — but'a kadar çıkınca tuhaf
// görünüyordu (kullanıcı geri bildirimi). Gövdeye senkron bir iniş-kalkış/denge
// sallantısı (.cat-bob) eklendi; onsuz bacak hareketi zayıf/sabit duruyordu.
const DIVAN_CAT_HTML = `<div class="cat-rig"><div class="cat-bob">
  <img class="cat-body" src="assets/cat/cat_body.png" alt="">
  <img class="cat-leg" src="assets/cat/cat_hind.png" alt="">
  <img class="cat-leg front" src="assets/cat/cat_front.png" alt="">
</div></div>`;
const DivanCat = (() => {
  let timer = 0, walking = false;
  const on = () => { try { return _cosmOwned("kedi") && _cosmSel("kedi") === "on"; } catch (e) { return false; } };
  const reduce = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const screenOk = () => {
    const intro = document.getElementById("intro-screen"), game = document.getElementById("game");
    if (intro && intro.style.display !== "none" && getComputedStyle(intro).display !== "none") return "menu";
    if (game && !game.classList.contains("hidden") && !isGameOver) return "game";
    return null;
  };
  const busy = () => !!document.querySelector(".info-panel-overlay, #ferman-overlay, #yil-sonu, #death-scene, #culus-overlay, #akce-screen.visible, #daily-gift-overlay, #trivia-overlay, #game-menu-overlay, #brand-splash, #ls-splash, #sultan-event-overlay");
  function walk(force) {
    if (!on() || walking || document.hidden || reduce()) return false;
    const where = screenOk(); if (!where || (!force && busy())) return false;
    walking = true;
    const el = document.createElement("div");
    el.className = "divan-cat " + where + (Math.random() < 0.5 ? " rtl" : "");
    el.innerHTML = DIVAN_CAT_HTML;
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("go")));
    setTimeout(() => { el.remove(); walking = false; }, 11500);
    return true;
  }
  function loop() { clearTimeout(timer); timer = setTimeout(() => { walk(false); loop(); }, 45000 + Math.random() * 75000); }
  setTimeout(() => { walk(false); loop(); }, 9000);
  return { walk, _walking: () => walking };
})();

// ── Market eşyaları (4 Ekim 2026) ─────────────────────────────────────
let _usturlapLeft = 0; // Müneccim Usturlabı: kalan önizlemeli kart
let _usturlapCard = null; // sayaç düşerken önizlemesi gösterilen kart
function _usturlapShownFor(c) { return c === _usturlapCard; }
function _itemSlotUsed(slotIndex, id) {
  itemsUsed++; if (id) uniqueItemsCollected.add(id);
  try { _nuxChecklistMark("item"); } catch (e) {}
  playerItems[slotIndex] = null; playerItemExpiry[slotIndex] = null;
  if (activeItemIndex === slotIndex) { activeItemIndex = null; pendingItemEffect = null; card.style.boxShadow = ""; }
  updateItemBar();
}
function _slotOf(id) { return playerItems.indexOf(id); }
function _previewOn(c) { return !!c && !c.type && (window.previewMode || _usturlapLeft > 0 || c === _usturlapCard || c === _tahkikCard); }
function _renderChoicePreview(c) {
  if (!_previewOn(c) || !c.left_effects || !c.right_effects) return;
  const en = window.LANG === 'en';
  const l = (en && c.left_text_en) ? c.left_text_en : (c.left_text || ""), r = (en && c.right_text_en) ? c.right_text_en : (c.right_text || "");
  choiceLeft.innerHTML = l + getEffectPreviewHTML(c.left_effects);
  choiceRight.innerHTML = r + getEffectPreviewHTML(c.right_effects);
}
// Kum Saati: fitil başlarken kutuda varsa süre iki katı, eşya tükenir
function _kumSaatiMul() {
  const i = _slotOf("kum_saati"); if (i < 0) return 1;
  _itemSlotUsed(i, "kum_saati");
  const en = window.LANG === 'en';
  showItemToast((en ? "Hourglass" : "Kum Saati") + (en ? " — the fuse burns at half speed" : " — fitil yarı hızda yanıyor"));
  return 2;
}
// Mehter Kösü: Ordu 15'in altına inince bir kez +15
function _mehterCheck() {
  if (isGameOver || (stats["yeniçeri"] ?? 50) >= 15) return;
  const i = _slotOf("mehter_kosu"); if (i < 0) return;
  _itemSlotUsed(i, "mehter_kosu");
  stats["yeniçeri"] = Math.min(100, stats["yeniçeri"] + 15); showStatDelta("yeniçeri", 15);
  const en = window.LANG === 'en';
  showItemToast((en ? "Kettle Drum" : "Mehter Kösü") + (en ? " — the army rallies: +15" : " — ordu toparlandı: +15"));
}

// ── Metin varyantları (4 Ekim 2026) ───────────────────────────────────
// En sık çıkan kartlarda aynı karar, aynı seçenekler, farklı sahne (cards.json
// "text_variants"). Kart her gelişinde orijinal ya da bir varyant gösterilir; aynı
// oyunda yeniden gelirse sıradaki sahneye geçer. Etkiler ve bayraklar değişmez.
let _variantLast = {};
function _applyTextVariant(c) {
  if (!c || c._mem || !Array.isArray(c.text_variants) || !c.text_variants.length) return c;
  const n = c.text_variants.length + 1; // 0 = orijinal metin
  const last = _variantLast[c.id];
  const i = last === undefined ? Math.floor(Math.random() * n) : (last + 1) % n;
  _variantLast[c.id] = i;
  if (i === 0) return c;
  const v = c.text_variants[i - 1] || {};
  return { ...c, text: v.text || c.text, text_en: v.text_en || c.text_en };
}

// ── Hafıza kartları (4 Ekim 2026) ─────────────────────────────────────
// Karakterler 15–40 kart önce verilen bir kararı geri getirir. Dört tür:
//   sinav    aynı karakter kararını sorar; doğru Saray +6 (+ilişki), yanlış Saray −5
//   yuzlesme aynı karakter: "arkasındayım" → seçtiğin tarafın artılarının yarısı + Saray +2;
//            "hata ettim" → öbür tarafın artılarının yarısı, Saray −4
//   tuzak    Rakip Vezir vermediğin kararı vermişsin gibi anlatır; kabul Saray −7, ret Saray +5
//   dedikodu Saray kedisi eski kaydı anar; etkisiz (easter egg)
// Kararlar yalnızca cards.json kartlarından kaydedilir (id + taraf); kart her zaman
// allCards'tan yeniden okunur. Oyun başına en çok 3, aralarında en az 25 kart.
// Doğru seçenek rastgele tarafta durur (konum ipucu vermesin). İlişki ve lanet sistemine
// otomatik etki etmez (_mem / _noCurse); Vakayiname'ye yazılmaz.
const MEM_MIN_CARDS = 25, MEM_GAP = 25, MEM_MAX = 3, MEM_CHANCE = 0.3, MEM_AGE = [15, 40], MEM_LOG_MAX = 50;
let _memLog = [], _memN = 0, _memAt = -999;
function _memEligibleSrc(c) {
  return !!c && !c.type && !c.is_event && !c.arc_id && c.character && c.character !== "1-sultan" &&
    c.text && c.text_en && c.left_text && c.right_text && c.left_text_en && c.right_text_en &&
    c.left_text !== c.right_text && !c._mem && !c._divan && !c._timeout && !c._komplo;
}
function _memOnDecision(card, dir) {
  if (!card) return;
  if (card._mem) {
    const m = card._mem, en = window.LANG === 'en';
    for (const [k, v] of Object.entries(m.rel || {})) if (v && v[dir]) relChange(k, v[dir]);
    if (m.ok) {
      const ok = dir === m.ok;
      if (ok) updateCrossGame({ memCorrect: 1 });
      _eraToast(m.msg[ok ? 0 : 1][en ? 1 : 0], ok);
    }
    return;
  }
  const src = card.id ? allCards.find(c => c.id === card.id) : null; // dağıtılan kart bazen kopya
  if (src && _memEligibleSrc(src)) {
    const ent = { id: card.id, dir, at: cardsPlayed };
    if (card.text !== src.text) { ent.tx = card.text; ent.txe = card.text_en; } // metin varyantı gösterildiyse
    _memLog.push(ent);
    if (_memLog.length > MEM_LOG_MAX) _memLog.splice(0, _memLog.length - MEM_LOG_MAX);
  }
}
function _memSnippet(t, max) {
  const str = String(t || "").trim(), m = str.match(/^[\s\S]*?[.!?…](?=\s|$)/); // eski iOS'ta lookbehind yok
  const first = (m ? m[0] : str).trim();
  if (first.length <= max) return first;
  const cut = first.slice(0, max); return cut.slice(0, Math.max(cut.lastIndexOf(" "), 20)).replace(/[,;:]$/, "") + "…";
}
function _memHalfPlus(fx) {
  const out = {};
  for (const [k, v] of Object.entries(fx || {})) if (k !== "sultanSabir" && typeof v === "number" && v > 0) out[k] = Math.min(5, Math.ceil(v / 2));
  return out;
}
const _memPick = (a) => a[Math.floor(Math.random() * a.length)];
function _memBuild(type, e, src) {
  const nm = src.character_name || "", nmEn = src.character_name_en || nm;
  const q = _memSnippet(e.tx || src.text, 90), qe = _memSnippet(e.txe || src.text_en, 100);
  const ch = src[e.dir + "_text"], chEn = src[e.dir + "_text_en"];
  const other = e.dir === "left" ? "right" : "left";
  const oth = src[other + "_text"], othEn = src[other + "_text_en"];
  const base = { id: "mem_" + type + "_" + cardsPlayed, character: src.character, character_name: nm, character_name_en: nmEn,
    left_flags_set: [], right_flags_set: [], required_flags: [], excluded_flags: [], weight: 1, category: "intrigue", _noCurse: true };
  const swap = Math.random() < 0.5; // doğru/tutarlı seçenek hangi tarafta
  const L = swap ? "right" : "left", R = swap ? "left" : "right"; // L: "doğru" tarafın yeri
  const put = (card, side, tr, en, fx) => { card[side + "_text"] = tr; card[side + "_text_en"] = en; card[side + "_effects"] = fx; };
  if (type === "sinav") {
    const T = _memPick([
      ["Paşam, kâtipler kayıtları karıştırmış. Size “" + q + "” diye geldiğimde ne buyurmuştunuz?", "Pasha, the scribes have muddled the records. When I came to you saying “" + qe + "”, what did you order?"],
      ["Paşam, defterde o günün sayfası boş kalmış. “" + q + "” dediğimde kararınız neydi?", "Pasha, that day's page in the ledger is blank. When I said “" + qe + "”, what was your decision?"],
      ["Hatırlarsınız, “" + q + "” demiştim. Kâtip sizin cevabınızı yazmayı unutmuş.", "You will remember I said “" + qe + "”. The scribe forgot to write down your answer."]]);
    const card = { ...base, text: T[0], text_en: T[1] };
    put(card, L, "“" + ch + "” dedim", "I said “" + chEn + "”", { saray: 6 });
    put(card, R, "“" + oth + "” dedim", "I said “" + othEn + "”", { saray: -5 });
    const rel = {}; if (CAST[src.character]) rel[src.character] = { [L]: 1 };
    card._mem = { type, ok: L, rel, msg: [["Doğru hatırladın, kayıtlar düzeltildi", "You remembered right; the records are fixed"], ["Yanlış hatırladın; Divan bunu konuşuyor", "You remembered wrong; the Divan is talking"]] };
    return card;
  }
  if (type === "yuzlesme") {
    const T = _memPick([
      ["“" + ch + "” demiştiniz. O kararın sonuçları ortada, Paşam. Hâlâ arkasında mısınız?", "You said “" + chEn + "”. The results of that decision are plain to see, Pasha. Do you still stand by it?"],
      ["Divan'da hâlâ “" + ch + "” kararınız konuşuluyor. Fikriniz değişti mi?", "The Divan is still talking about your decision: “" + chEn + "”. Have you changed your mind?"]]);
    const card = { ...base, text: T[0], text_en: T[1] };
    const keep = _memHalfPlus(src[e.dir + "_effects"]); keep.saray = (keep.saray || 0) + 2;
    const flip = _memHalfPlus(src[other + "_effects"]); flip.saray = (flip.saray || 0) - 4;
    put(card, L, "Arkasındayım", "I stand by it", keep);
    put(card, R, "Hata ettim", "I was wrong", flip);
    card._mem = { type, ok: null, rel: {} };
    return card;
  }
  if (type === "tuzak") {
    const T = _memPick([
      ["Herkes biliyor ki " + nm + " size geldiğinde “" + oth + "” dediniz. Divan'da bunu konuşuyorlar, Paşam.", "Everyone knows that when " + nmEn + " came to you, you said “" + othEn + "”. The Divan is talking about it, Pasha."],
      [nm + " meselesinde “" + oth + "” dediğinizi duydum. Cesur bir karardı.", "I heard that in the matter of " + nmEn + " you said “" + othEn + "”. A bold decision."]]);
    const card = { ...base, character: "8-rakip-vezir", character_name: "Rakip Vezir", character_name_en: "Rival Vizier", text: T[0], text_en: T[1] };
    put(card, L, "Yanlış biliyorsun", "You heard wrong", { saray: 5 });
    put(card, R, "Öyle dedim", "I did say that", { saray: -7 });
    card._mem = { type, ok: L, rel: { "8-rakip-vezir": { [L]: -1 } }, msg: [["Tuzağı fark ettin", "You saw through the trap"], ["Vermediğin bir kararın yükünü üstlendin", "You took the blame for a decision you never made"]] };
    return card;
  }
  // dedikodu
  const card = { ...base, character: "easter-kedi", character_name: "Saray Kedisi", character_name_en: "Palace Cat",
    text: "Kâtibin masasına kurulmuş, pençesi bir kaydın üstünde: “" + nm + ": " + ch + "”. Miyav.",
    text_en: "It has settled on the scribe's desk, one paw on a record: “" + nmEn + ": " + chEn + "”. Meow." };
  put(card, "left", "Kaydı kaldır", "Lift the record", {});
  put(card, "right", "Kediyi okşa", "Pet the cat", {});
  card._mem = { type: "dedikodu", ok: null, rel: {} };
  return card;
}
function _maybeQueueMemory() {
  if (isGameOver || isPaywalled || !selectedSultan || _nuxLock("memory")) return;
  if (_memN >= MEM_MAX || cardsPlayed < MEM_MIN_CARDS || cardsPlayed - _memAt < MEM_GAP) return;
  if (forcedQueue.length) return;
  if (Math.random() >= MEM_CHANCE) return;
  const pool = _memLog.filter(e => { const age = cardsPlayed - e.at; return age >= MEM_AGE[0] && age <= MEM_AGE[1]; })
    .map(e => ({ e, src: allCards.find(c => c.id === e.id) })).filter(x => _memEligibleSrc(x.src));
  if (!pool.length) return;
  const { e, src } = _memPick(pool);
  const rakipOk = _nisan("rakip") !== 1 && src.character !== "8-rakip-vezir" && year >= 2;
  const r = Math.random();
  const type = r < 0.4 ? "sinav" : r < 0.65 ? "yuzlesme" : (r < 0.85 && rakipOk) ? "tuzak" : "dedikodu";
  const card = _memBuild(type, e, src);
  _memN++; _memAt = cardsPlayed;
  forcedQueue.push(card);
}

function hasAdvisor(id) {
  return selectedAdvisors.some(a => a.id === id);
}

function amplify(stat, delta) {
  const val = stats[stat] ?? 50;
  if (delta === 0) return 0;

  if (delta > 0) {
    // Stat yükselirken: 65+ üzerinde yavaşla (saray 100'e gitmesin)
    if (val >= 75) return Math.round(delta * 0.5);
    if (val >= 65) return Math.round(delta * 0.75);
    return delta;
  } else {
    // Stat düşerken: 30- altında hafif güçlen (tehlike gerçek hissettirsin)
    if (val <= 25) return Math.round(delta * 1.3);
    if (val <= 35) return Math.round(delta * 1.15);
    return delta;
  }
}

function showStatDelta(statKey, delta) {
  if (delta === 0) return;
  // Haptik
  if (delta > 0) Haptics.statPositive();
  else Haptics.statNegative();

  const statMap = { saray: "saray", "yeniçeri": "yeniceri", ulema: "ulema", hazine: "hazine" };
  const id = statMap[statKey];
  if (!id) return;
  const el = document.querySelector(`.stat[data-stat="${id}"]`);
  if (!el) return;
  const d = document.createElement("div");
  d.className = "stat-delta " + (delta > 0 ? "positive" : "negative");
  d.textContent = (delta > 0 ? "+" : "") + delta;
  el.appendChild(d);
  setTimeout(() => d.remove(), 1300);
}

// persistent: akçeyle SATIN ALINAN eşya kullanılana kadar kalır (eskiden kazanılan
// eşyalar gibi 3 kartta tükeniyordu — oyuncu parasını verip kullanamadan kaybediyordu).
function gainItem(itemId, persistent) {
  if (!ITEMS[itemId]) return;
  uniqueItemsCollected.add(itemId);
  const emptySlot = playerItems.indexOf(null);
  const slot = emptySlot === -1 ? 0 : emptySlot;
  playerItems[slot] = itemId;
  playerItemExpiry[slot] = persistent ? null : 3; // kazanılan eşya 3 kart sonra tükenir
  updateItemBar();
  showItemUnlockAnimation(itemId);
  if (!persistent) _coach("esya"); // Y1: kartlardan gelen ilk eşya
}

function showItemUnlockAnimation(itemId) {
  const itm = ITEMS[itemId];
  if (!itm) return;
  if (isGameOver) return;
  if (_ysModalOpen()) { setTimeout(() => showItemUnlockAnimation(itemId), 500); return; } // pencere kapanınca

  // Overlay — karartma
  const overlay = document.createElement("div");
  overlay.id = "item-unlock-overlay";
  overlay.innerHTML = `
    <div id="iu-glow"></div>
    <img id="iu-img" src="${itm.icon}" alt="${itm.name}">
    <div id="iu-label">${window.LANG === 'en' ? "NEW ITEM" : "YENİ EŞYA"}</div>`;
  document.body.appendChild(overlay);

  // Ses + haptik
  Haptics.achievement();
  if (window.playAchievement) playAchievement();

  // 2.8 sn ekranda kal, sonra popup'a geç
  setTimeout(() => {
    overlay.classList.add("iu-fade-out");
    setTimeout(() => {
      overlay.remove();
      showItemInfoPopup(itemId);
    }, 400);
  }, 2800);
}

function showItemInfoPopup(itemId) {
  const itm = ITEMS[itemId];
  if (!itm) return;
  if (isGameOver) return;
  if (_ysModalOpen()) { setTimeout(() => showItemInfoPopup(itemId), 500); return; } // Yıl Sonu / ferman kapanınca

  const _isENiip = window.LANG === 'en';
  const _itmEN = (_isENiip && window.EN_ITEMS) ? window.EN_ITEMS[itemId] : null;
  const _itmName = _itmEN ? _itmEN.name : itm.name;
  const howToUse = (_isENiip && window.EN_ITEM_HOW_TO_USE && window.EN_ITEM_HOW_TO_USE[itemId])
    ? window.EN_ITEM_HOW_TO_USE[itemId]
    : (ITEM_HOW_TO_USE[itemId] || itm.desc);
  const cond = ITEM_GRANT_CONDITIONS[itemId];
  const _condDesc = cond
    ? (_isENiip && window.EN_ITEM_GRANT_CONDITIONS && window.EN_ITEM_GRANT_CONDITIONS[itemId]
        ? window.EN_ITEM_GRANT_CONDITIONS[itemId]
        : cond.desc)
    : null;
  const _howToDesc = _isENiip
    ? "Tap the item slot at the bottom of the screen → Select 'Use' → It activates automatically when the next card arrives."
    : "Ekranın altındaki eşya slotuna dokun → \"Kullan\" seç → Sonraki kart geldiğinde otomatik devreye girer.";

  const popup = document.createElement("div");
  popup.id = "item-info-popup";
  popup.innerHTML = `
    <div id="iip-box">
      <div id="iip-header">
        <img id="iip-img" src="${itm.icon}" alt="${_itmName}">
        <div id="iip-titles">
          <div id="iip-tag">${_isENiip ? 'NEW ITEM ACQUIRED' : 'YENİ EŞYA KAZANILDI'}</div>
          <div id="iip-name">${_itmName}</div>
        </div>
      </div>
      <div id="iip-divider"></div>
      <div id="iip-section-title">${_isENiip ? 'WHAT DOES IT DO?' : 'NE İŞE YARAR?'}</div>
      <div id="iip-desc">${howToUse}</div>
      <div id="iip-section-title">${_isENiip ? 'HOW TO USE?' : 'NASIL KULLANILIR?'}</div>
      <div id="iip-how">${_howToDesc}</div>
      ${_condDesc ? `<div id="iip-condition">${_isENiip ? '✦ Unlock condition:' : '✦ Kazanım koşulu:'} <em>${_condDesc}</em></div>` : ""}
      <button id="iip-ok">${_isENiip ? 'GOT IT →' : 'ANLADIM →'}</button>
    </div>`;
  document.body.appendChild(popup);

  const close = () => {
    popup.style.opacity = "0";
    setTimeout(() => popup.remove(), 300);
  };
  const okBtn = document.getElementById("iip-ok");
  okBtn.addEventListener("click",    close);
  okBtn.addEventListener("touchend", close, { passive: true });
}

// ── Eşya Dükkanı — nadir kartlarla kazanılan eşyaları akçeyle doğrudan satın al ──
const ITEM_AKCE_COST = 3; // E-C (10 Ekim 2026): 1 → 2 akçe (kendi fiyatı olan Market eşyaları değişmez)
// Bilinçli olarak dükkanda satılmayan eşyalar — bu ikisi sadece nadir kartlarla
// kazanılabilir kalsın diye (altın_muhur = hazine cezası bloğu, sultan_ferman =
// saray cezası bloğu), akçeyle garantiye bağlanamaz.
const ESYA_DUKKANI_EXCLUDED = ["altin_muhur", "sultan_ferman"];
function _itemPrice(id) { return (ITEMS[id] && ITEMS[id].price) || ITEM_AKCE_COST; }

function showEsyaDukkani() {
  if (isGameOver) return;
  const isENes = window.LANG === 'en';
  const overlay = document.createElement("div");
  overlay.id = "esya-dukkani-overlay";

  const rowsHtml = Object.keys(ITEMS).filter(id => !ESYA_DUKKANI_EXCLUDED.includes(id)).map(id => {
    const itm = ITEMS[id];
    const en = (isENes && window.EN_ITEMS) ? window.EN_ITEMS[id] : null;
    const name = en ? en.name : itm.name;
    const desc = en ? en.desc : itm.desc;
    return `
      <div class="esya-row">
        <img class="esya-icon" src="${itm.icon}" alt="${name}">
        <div class="esya-info">
          <div class="esya-name">${name}</div>
          <div class="esya-desc">${desc}</div>
        </div>
        <button class="esya-buy-btn" data-id="${id}">${_itemPrice(id)} ${AKCE_COIN_SVG}</button>
      </div>`;
  }).join("");

  overlay.innerHTML = `
    <div id="esya-box">
      <svg id="esya-ornament" viewBox="0 0 24 24" fill="none">
        <path d="M4.5 10.5h15v7.2a1.3 1.3 0 0 1-1.3 1.3H5.8a1.3 1.3 0 0 1-1.3-1.3v-7.2z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M4.5 10.5l1.3-4.2A1.8 1.8 0 0 1 7.5 5h9a1.8 1.8 0 0 1 1.7 1.3l1.3 4.2" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M9 10.5V9a3 3 0 0 1 6 0v1.5" stroke="currentColor" stroke-width="1.1"/>
        <circle cx="12" cy="14.2" r="1.3" stroke="currentColor" stroke-width="1"/>
      </svg>
      <div id="esya-title">${isENes ? "ITEM SHOP" : "EŞYA DÜKKANI"}</div>
      <div id="esya-divider"></div>
      <div id="esya-balance">${isENes ? "Balance" : "Bakiye"}: <span class="akce-balance-display">${getAkceBalance()}</span> ${AKCE_COIN_SVG}</div>
      <div class="esya-note">${isENes ? "Items bought here go straight into your slots (if all three are full, the oldest is replaced)." : "Buradan aldığın eşya hemen kutuna konur (üç kutu da doluysa en eskisinin yerini alır)."}</div>
      <div id="esya-list">${rowsHtml}</div>
      <button id="esya-close-btn" class="intro-btn ghost">${isENes ? "Close" : "Kapat"}</button>
    </div>`;
  document.body.appendChild(overlay);

  // NOT: satın alma butonları bakiye yetersizken KİLİTLENMİYOR/gizlenmiyor —
  // bilerek. Tıklanabilir kalmalılar ki aşağıdaki akış (bakiye yetersizse
  // akçe satın alma ekranına yönlendir) her zaman çalışabilsin. Buton devre
  // dışı bırakılırsa tıklama hiç gerçekleşmez ve yönlendirme de olmaz.

  overlay.querySelectorAll(".esya-buy-btn").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const finalizePurchase = () => {
        // spendAkce() bakiye yetersizse false döner ve hiçbir şey düşürmez —
        // dönüş değeri kontrol edilmeden gainItem() çağrılırsa akçe düşmeden
        // eşya verilmiş olur. Burada asla o duruma düşülmediğinden emin oluyoruz.
        if (!spendAkce(_itemPrice(id))) {
          closeEsyaDukkani();
          redirectToAkcePurchase(() => showEsyaDukkani());
          return;
        }
        gainItem(id, true);
        if (window.playSelectConfirm) playSelectConfirm();
        closeEsyaDukkani();
      };
      if (getAkceBalance() < _itemPrice(id)) {
        closeEsyaDukkani();
        redirectToAkcePurchase(() => showEsyaDukkani());
        return;
      }
      const inventoryFull = playerItems.every(slot => slot !== null);
      if (inventoryFull) {
        showEsyaReplaceConfirm(finalizePurchase);
      } else {
        finalizePurchase();
      }
    };
  });
  document.getElementById("esya-close-btn").onclick = closeEsyaDukkani;

  function closeEsyaDukkani() { overlay.remove(); }
}

// Envanter doluyken (3/3) satın alma — en eski eşyanın (slot 0) yerini alacağını
// söyleyip onay ister; onaylanmadan gainItem() hiç çağrılmaz.
function showEsyaReplaceConfirm(onConfirm) {
  document.getElementById("esya-replace-overlay")?.remove(); // önceki açık kalmışsa temizle
  const isENrc = window.LANG === 'en';
  const oldItemId = playerItems[0];
  const oldItem = ITEMS[oldItemId];
  const oldEn = (isENrc && window.EN_ITEMS && oldItemId) ? window.EN_ITEMS[oldItemId] : null;
  const oldName = oldEn ? oldEn.name : (oldItem ? oldItem.name : (isENrc ? "your item" : "eşyan"));

  const popup = document.createElement("div");
  popup.id = "esya-replace-overlay";
  popup.innerHTML = `
    <div id="esya-replace-box">
      ${oldItem ? `<img id="esya-replace-icon" src="${oldItem.icon}" alt="${oldName}">` : ""}
      <div id="esya-replace-text">${isENrc
        ? `Your inventory is full (3/3). This will replace your oldest item — <strong>${oldName}</strong>. Continue?`
        : `Envanterin dolu (3/3). En eski eşyanla — <strong>${oldName}</strong> — değişecek. Onaylıyor musun?`}</div>
      <div id="esya-replace-btns">
        <button class="esya-replace-btn confirm" id="esya-replace-yes">${isENrc ? "Confirm" : "Onayla"}</button>
        <button class="esya-replace-btn cancel" id="esya-replace-no">${isENrc ? "Cancel" : "Vazgeç"}</button>
      </div>
    </div>`;
  document.body.appendChild(popup);

  let _resolved = false;
  const cleanup = () => popup.remove();
  document.getElementById("esya-replace-yes").onclick = () => {
    if (_resolved) return;
    _resolved = true;
    cleanup();
    onConfirm();
  };
  document.getElementById("esya-replace-no").onclick = () => {
    if (_resolved) return;
    _resolved = true;
    cleanup();
  };
}

function activateItem(slotIndex) {
  if (window.Talim && window.Talim.active) { window.Talim.useItem(slotIndex); return; } // Çaylaklık: Usturlap talimde
  if (isGameOver) return;
  const itemId = playerItems[slotIndex];
  if (!itemId) { showEmptySlotTip(slotIndex); return; }
  const item = ITEMS[itemId];
  Haptics.tap();
  showItemConfirm(slotIndex, item);
}

function showItemConfirm(slotIndex, item) {
  // Var olan popup'ı kaldır
  document.getElementById("item-confirm-popup")?.remove();

  const popup = document.createElement("div");
  popup.id = "item-confirm-popup";
  const _isENicp = window.LANG === 'en';
  const _icpId = Object.keys(ITEMS).find(k => ITEMS[k] === item) || '';
  const _icpEN = (_isENicp && window.EN_ITEMS && _icpId) ? window.EN_ITEMS[_icpId] : null;
  const _icpName = _icpEN ? _icpEN.name : item.name;
  const _icpDesc = _icpEN ? _icpEN.desc : item.desc;
  popup.innerHTML = `
    <div class="icp-icon"><img src="${item.icon}" alt="${_icpName}"></div>
    <div class="icp-name">${_icpName}</div>
    <div class="icp-desc">${_icpDesc}</div>
    <div class="icp-btns">
      <button class="icp-use" id="icp-use-btn">${_isENicp ? 'Use ✓' : 'Kullan ✓'}</button>
      <button class="icp-cancel" id="icp-cancel-btn">${_isENicp ? 'Cancel' : 'Vazgeç'}</button>
    </div>`;

  document.getElementById("game")?.appendChild(popup);

  const doUse = (e) => {
    if(e) e.preventDefault();
    popup.remove();
    executeItem(slotIndex, item);
  };
  const doCancel = (e) => {
    if(e) e.preventDefault();
    popup.remove();
  };

  const useBtn    = document.getElementById("icp-use-btn");
  const cancelBtn = document.getElementById("icp-cancel-btn");
  useBtn   ?.addEventListener("click",    doUse);
  useBtn   ?.addEventListener("touchend", doUse,    { passive: false });
  cancelBtn?.addEventListener("click",    doCancel);
  cancelBtn?.addEventListener("touchend", doCancel, { passive: false });

  // Dışarı tıklama kapatır
  setTimeout(() => {
    const outside = (e) => {
      if (!popup.contains(e.target)) { popup.remove(); document.removeEventListener("touchend", outside); }
    };
    document.addEventListener("touchend", outside, { passive: true });
  }, 200);
}

function executeItem(slotIndex, item) {
  const _en = window.LANG === 'en', _id = Object.keys(ITEMS).find(k => ITEMS[k] === item);
  const _nm = (_en && window.EN_ITEMS && window.EN_ITEMS[_id]) ? window.EN_ITEMS[_id].name : item.name;
  if (item.passive) { // kutuda bekler, kendiliğinden çalışır — dokununca harcanmaz
    showItemToast(_nm + (_en ? " — works by itself when needed" : " — gerektiğinde kendiliğinden çalışır"));
    return;
  }
  if (item.effect === "delay_8") {
    const sc = scheduledCards.filter(x => x.afterCardsPlayed > cardsPlayed).sort((a, b) => a.afterCardsPlayed - b.afterCardsPlayed)[0];
    if (!sc) { showItemToast(_nm + (_en ? " — no pending consequence" : " — bekleyen sonuç yok")); return; }
    sc.afterCardsPlayed += 8;
    _itemSlotUsed(slotIndex, _id);
    showItemToast(_nm + (_en ? " — a consequence was delayed 8 cards" : " — bir sonuç 8 kart ertelendi"));
    try { updateFateBar(); } catch (e) {}
    return;
  }
  if (item.effect === "preview_3") {
    _usturlapLeft = 3;
    _itemSlotUsed(slotIndex, _id);
    showItemToast(_nm + (_en ? " — effects visible for 3 cards" : " — 3 kart boyunca etkiler görünür"));
    _renderChoicePreview(currentCard);
    return;
  }
  if (item.effect === "lale") {
    _itemSlotUsed(slotIndex, _id);
    if (selectedSultan && selectedSultan.id === "ahmed3") { _eraMeterAdd(-15); _renderEraChip(); showItemToast(_nm + (_en ? " — Public Anger −15" : " — Halkın Öfkesi −15")); }
    else { stats.saray = Math.min(100, stats.saray + 6); showStatDelta("saray", 6); updateStatUI(); showItemToast(_nm + (_en ? " — Palace +6" : " — Saray +6")); }
    Haptics.statPositive();
    return;
  }
  itemsUsed++;
  uniqueItemsCollected.add(Object.keys(ITEMS).find(k => ITEMS[k] === item));
  try { _nuxChecklistMark("item"); } catch (e) {}

  if (item.effect === "heal_20") {
    const lowestStat = Object.entries(stats).reduce((a, b) => b[1] < a[1] ? b : a);
    stats[lowestStat[0]] = Math.min(100, stats[lowestStat[0]] + 20);
    showStatDelta(lowestStat[0], 20);
    updateStatUI();
    playerItems[slotIndex] = null;
    playerItemExpiry[slotIndex] = null;
    updateItemBar();
    showItemToast(_nm + " — +20 " + ((_STAT_NAMES[lowestStat[0]] || [lowestStat[0], lowestStat[0]])[_en ? 1 : 0]));
    Haptics.statPositive();
    return;
  }
  if (item.effect === "skip_card") {
    playerItems[slotIndex] = null;
    playerItemExpiry[slotIndex] = null;
    updateItemBar();
    showItemToast(_nm + (_en ? " — card skipped" : " — Kart geçildi"));
    card.style.opacity = "0";
    setTimeout(dealNext, 300);
    return;
  }

  // Pasif efektler (bir sonraki kart için)
  if (activeItemIndex === slotIndex) {
    activeItemIndex = null;
    pendingItemEffect = null;
  } else {
    activeItemIndex = slotIndex;
    pendingItemEffect = item.effect;
    showItemToast(_nm + (_en ? " — ready for your next decision" : " — Sonraki karar için hazır"));
    // Kart üzerinde aktif gösterge
    card.style.boxShadow = `0 0 0 2px ${item.color || "var(--gold)"}, 0 8px 40px rgba(0,0,0,0.8)`;
  }
  updateItemBar();
}

function consumeActiveItem() {
  if (activeItemIndex === null) return;
  playerItems[activeItemIndex] = null;
  playerItemExpiry[activeItemIndex] = null;
  activeItemIndex = null;
  pendingItemEffect = null;
  card.style.boxShadow = "";
  updateItemBar();
}

// ── Boş eşya kutuları (27 Eylül 2026) ──────────────────────────────────
// Boş kutu artık bomboş durmuyor: her kutuda Eşya Dükkânı'nda satılan farklı
// bir eşyanın soluk silueti ve "+" var; dokununca o eşyanın ne yaptığı ve
// nereden alındığı kısaca yazar, "Dükkânı aç" düğmesi dükkâna götürür.
const EMPTY_SLOT_GHOSTS = ["sifa_otu", "yeniceri_nisan", "dervis_muska"];
function showEmptySlotTip(slotIndex) {
  const game = document.getElementById("game");
  if (!game || isGameOver) return;
  document.getElementById("empty-slot-tip")?.remove();
  const en = window.LANG === 'en';
  const id = EMPTY_SLOT_GHOSTS[slotIndex] || "sifa_otu";
  const itm = ITEMS[id], e = (en && window.EN_ITEMS) ? window.EN_ITEMS[id] : null;
  const name = e ? e.name : itm.name, desc = e ? e.desc : itm.desc;
  const tip = document.createElement("div");
  tip.id = "empty-slot-tip";
  tip.innerHTML = `<div class="est-row"><img src="${itm.icon}" alt=""><div><b>${name}</b><div class="est-desc">${desc}.</div></div></div>
    <div class="est-where">${en ? `Empty slot. Items are earned on rare cards or bought in the Item Shop for ${ITEM_AKCE_COST} akce.` : `Boş kutu. Eşyalar nadir kartlarla kazanılır ya da Eşya Dükkânı'ndan ${ITEM_AKCE_COST} akçeye alınır.`}</div>
    <button class="est-shop" type="button">${en ? "OPEN ITEM SHOP" : "EŞYA DÜKKÂNINI AÇ"}</button>`;
  game.appendChild(tip);
  const close = () => { clearTimeout(tip._t); tip.remove(); document.removeEventListener("pointerdown", outside, true); };
  const outside = (ev) => { if (!tip.contains(ev.target) && !ev.target.closest?.(".item-slot")) close(); };
  tip.querySelector(".est-shop").onclick = () => { close(); showEsyaDukkani(); };
  tip._t = setTimeout(close, 5000);
  setTimeout(() => document.addEventListener("pointerdown", outside, true), 0);
  if (typeof Haptics !== "undefined") Haptics.tap();
}

function updateItemBar() {
  try { document.getElementById("game")?.classList.toggle("items-empty", playerItems.every(x => x === null)); } catch (e) {} // Y2-A: yeni oyuncuda boş kutular gizli
  for (let i = 0; i < 3; i++) {
    const slot = document.getElementById("item-slot-" + i);
    if (!slot) continue;
    const itemId = playerItems[i];
    const icon = slot.querySelector(".item-icon");
    const name = slot.querySelector(".item-name");
    if (itemId && ITEMS[itemId]) {
      const itm = ITEMS[itemId];
      const _en = (window.LANG === 'en' && window.EN_ITEMS) ? window.EN_ITEMS[itemId] : null;
      icon.innerHTML = `<img src="${itm.icon}" alt="${_en ? _en.name : itm.name}" onerror="this.parentElement.textContent='?'">`;
      icon.style.fontSize = "";
      name.textContent = _en ? _en.name : itm.name;
      slot.classList.remove("ghost");
      slot.querySelector(".item-plus")?.remove();
      slot.style.borderColor = activeItemIndex === i ? (itm.color || "var(--gold)") : "";
      slot.classList.remove("empty");
      slot.classList.toggle("active", activeItemIndex === i);
      // Expiry sayacı badge
      let badge = slot.querySelector(".item-expiry-badge");
      const exp = playerItemExpiry[i];
      if (exp !== null && exp <= 3) {
        if (!badge) { badge = document.createElement("span"); badge.className = "item-expiry-badge"; slot.appendChild(badge); }
        badge.textContent = exp;
        badge.style.color = exp <= 1 ? "#e05555" : exp <= 2 ? "#e0a020" : "rgba(201,162,39,0.7)";
      } else if (badge) {
        badge.remove();
      }
    } else {
      // Boş kutu: dükkânda satılan bir eşyanın soluk silueti + "+" (27 Eylül 2026)
      const ghostId = EMPTY_SLOT_GHOSTS[i];
      icon.innerHTML = `<img src="${ITEMS[ghostId].icon}" alt="" aria-hidden="true">`;
      icon.style.fontSize = "";
      name.textContent = "";
      if (!slot.querySelector(".item-plus")) { const pl = document.createElement("span"); pl.className = "item-plus"; pl.textContent = "+"; slot.appendChild(pl); }
      slot.classList.add("ghost");
      slot.style.borderColor = "";
      slot.classList.add("empty");
      slot.classList.remove("active");
      // Badge varsa kaldır
      const oldBadge = slot.querySelector(".item-expiry-badge");
      if (oldBadge) oldBadge.remove();
    }
  }
}

function showItemExpiredToast(itemId) {
  const itm = ITEMS[itemId];
  if (!itm) return;
  // (29 Haziran'dan beri burada tanımsız 'expiredId' vardı → İngilizce oyunda
  // eşya süresi dolunca dealNext hata verip sıradaki kart gelmiyordu)
  const _expEN = (window.LANG === 'en' && window.EN_ITEMS) ? window.EN_ITEMS[itemId] : null;
  const _expName = _expEN ? _expEN.name : itm.name;
  const _expiredLabel = window.LANG === 'en' ? 'Expired' : 'Tükendi';
  _notify(`<img class="ns-ico gray" src="${itm.icon}" alt=""><span>${_nEsc(_expName)} · <em>${_expiredLabel}</em></span>`, 2200, "item"); // U-A
}

function showItemToast(msg) { _notify(_nEsc(msg), 2700, "item"); } // U-A

function applyEffects(effects) {
  const blockMap = { block_hazine: "hazine", block_saray: "saray", block_yeniceri: "yeniçeri" };
  let shouldConsumeItem = false;

  for (let [stat, raw] of Object.entries(effects || {})) {
    // sultanSabir özel işlem
    if (stat === "sultanSabir") {
      if (pendingItemEffect === "block_sabir") {
        shouldConsumeItem = true;
      } else {
        let sc = raw * _eraSabirMul();
        if (hasAdvisor("semsi")) sc = Math.round(sc * 0.5);
        sultanSabir = Math.min(100, Math.max(0, sultanSabir + sc));
      }
      continue;
    }

    if (_sultanFavorTurns > 0 && raw < 0) raw = 0; // Padişah Ödülü tılsımı — 3 tur boyunca negatif etki yok
    if (hasAdvisor("sokollu")) raw = Math.round(raw * 0.85);
    if (hasAdvisor("sinan") && (stat === "saray" || stat === "ulema")) raw = Math.round(raw * 1.2);
    if (hasAdvisor("hurrem") && stat === "yeniçeri" && raw < 0) raw = Math.round(raw * 0.75);
    // Hazine dengelemesi: kart bazlı negatif hazine etkileri %30 azaltılır (429 kartın tekini
    // değiştirmek yerine tek noktadan, tüm kartlarda tutarlı şekilde) — pasif yıllık drain
    // (PASSIVE_HAZINE_DRAIN) bu kapsamda değil, o zaten çok küçük ve zorluk çarpanına bağlı.
    if (stat === "hazine" && raw < 0) raw = Math.round(raw * 0.7);

    // Item block kontrolü
    const blockedStat = blockMap[pendingItemEffect];
    if (blockedStat && stat === blockedStat && raw < 0) {
      raw = 0;
      shouldConsumeItem = true;
    }

    const amp = amplify(stat, raw);
    stats[stat] = Math.min(100, Math.max(0, (stats[stat] ?? 50) + amp));
    showStatDelta(stat, amp);

    if (stat === "saray" && pendingItemEffect !== "block_sabir") {
      let sabirChange = (raw < 0 ? -3 : 2) * _eraSabirMul();
      if (hasAdvisor("semsi")) sabirChange = Math.round(sabirChange * 0.5);
      sultanSabir = Math.min(100, Math.max(0, sultanSabir + sabirChange));
    }
  }
  if (shouldConsumeItem) consumeActiveItem();
  _mehterCheck();
  updateStatUI();
  checkSultanSabir();
  checkGameOver();
}

let _sultanWarningShown = false; // Çok güçlenince uyarı mektubu

function checkSultanSabir() {
  if (isGameOver) return;
  if (sultanSabir <= 0 && _relTryRescue("sabir", 0)) return;
  if (sultanSabir <= 0) {
    triggerGameOver(window.LANG === 'en' ? "The Sultan dismissed you. You were sent on pilgrimage — as an exile." : "Sultan seni azletti. Hac yolculuğuna — sürgün olarak — gönderildin.", "azil");
  } else if (sultanSabir >= 85 && !_sultanWarningShown) {
    _sultanWarningShown = true;
    showGucUyarisi();
  } else if (sultanSabir >= 100) {
    triggerSultanGucOlumu();
  }
}

function showGucUyarisi() {
  const overlay = document.createElement("div");
  overlay.id = "guc-uyarisi-overlay";
  const _isENgu = window.LANG === 'en';
  overlay.innerHTML = `
    <div id="guc-uyarisi-box">
      <div id="guc-uyarisi-label">${_isENgu ? 'FROM AN UNKNOWN HAND' : "BİLİNMEYEN BİR EL'DEN"}</div>
      <img id="guc-uyarisi-img" src="assets/characters/mysterious-letter.jpg" alt="Mektup" onerror="this.style.display='none'">
      <div id="guc-uyarisi-divider"></div>
      <div id="guc-uyarisi-text">${_isENgu ? '"Your shadow grows too long, Pasha. Some shadows, when they grow too large, devour their owner. Be careful."' : '"Gölgeniz fazla uzuyor, Paşa. Bazı gölgeler çok büyüyünce sahibini yer. Dikkat edin."'}</div>
      <div id="guc-uyarisi-imza">${_isENgu ? '— You need not know the name' : '— İsmini bilmenize gerek yok'}</div>
      <button id="guc-uyarisi-kapat">${_isENgu ? 'Burn the Letter' : 'Mektubu Yak'}</button>
    </div>`;
  document.body.appendChild(overlay);
  Haptics.crisisCard();
  setTimeout(() => {
    const btn = document.getElementById("guc-uyarisi-kapat");
    if (btn) btn.onclick = () => { overlay.style.opacity = "0"; overlay.style.transition = "opacity 0.3s"; setTimeout(() => overlay.remove(), 320); };
  }, 200);
}

let _sultanGucCinematicActive = false; // ★ triggerSultanGucOlumu sinematiği sürerken duraklatma menüsünü de kilitler

function triggerSultanGucOlumu() {
  if (isGameOver) return;
  // isGameOver'ı burada DEĞİL, sinematik bittiğinde çağrılan triggerGameOver() içinde true
  // yapıyoruz — aksi halde triggerGameOver zaten isGameOver=true görüp hiçbir şey yapmadan
  // çıkar (İkinci Şans teklifi hiç sunulmaz VE showGameOver hiç çağrılmaz, oyun sinematikten
  // sonra tamamen asılı kalır). Sinematik sırasında kartla etkileşimi no-swipe ile, duraklatma
  // menüsünü de _sultanGucCinematicActive ile engelliyoruz.
  card.classList.add('no-swipe');
  _sultanGucCinematicActive = true;
  stopAllMusic();
  if (window.playCinematicDeath) playCinematicDeath();
  Haptics.gameOver();

  // Göz kırpma — 2 kez kapanıp açılır, 3. açılışta cellatlar görünür
  const eyeEl = document.createElement("div");
  eyeEl.id = "eye-blink-overlay";
  document.body.appendChild(eyeEl);

  let blinkCount = 0;
  const doNextBlink = () => {
    eyeEl.classList.add("blink-closed");
    setTimeout(() => {
      eyeEl.classList.remove("blink-closed");
      blinkCount++;
      if (blinkCount < 2) {
        setTimeout(doNextBlink, 650);
      } else {
        // Son açılış: urgan animasyonu başlasın
        setTimeout(() => {
          eyeEl.remove();
          showHangingAnimation(() => {
            _sultanGucCinematicActive = false;
            triggerGameOver(window.LANG === 'en' ? "You were the most powerful Grand Vizier in the palace. That is why two executioners brought the bowstring." : "Sarayın en güçlü sadrazamıydın. Bu yüzden urganı iki cellat getirdi.", "sultan_guc");
          });
        }, 500);
      }
    }, 220);
  };

  eyeEl.classList.add("blink-closed");
  setTimeout(doNextBlink, 500);
}

function showHangingAnimation(onDone) {
  const el = document.createElement("div");
  el.id = "hanging-overlay";
  el.innerHTML = `
    <div id="hang-flash"></div>
    <svg id="hang-svg" viewBox="0 0 320 520" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
      <!-- Sol maskeli cellat -->
      <g class="hang-cellat" id="hang-left">
        <path d="M68,520 L32,215 Q52,145 68,133 Q84,145 104,215 Z" fill="#0d0808"/>
        <ellipse cx="68" cy="120" rx="28" ry="33" fill="#0d0808"/>
        <rect x="55" y="109" width="11" height="6" rx="3" fill="rgba(170,8,8,0.8)"/>
        <rect x="72" y="109" width="11" height="6" rx="3" fill="rgba(170,8,8,0.8)"/>
        <rect x="53" y="127" width="30" height="4" rx="2" fill="rgba(40,0,0,0.5)"/>
        <path d="M93,175 Q132,188 156,210" stroke="#0d0808" stroke-width="19" fill="none" stroke-linecap="round"/>
      </g>
      <!-- Sağ maskeli cellat -->
      <g class="hang-cellat" id="hang-right">
        <path d="M252,520 L216,215 Q236,145 252,133 Q268,145 288,215 Z" fill="#0d0808"/>
        <ellipse cx="252" cy="120" rx="28" ry="33" fill="#0d0808"/>
        <rect x="239" y="109" width="11" height="6" rx="3" fill="rgba(170,8,8,0.8)"/>
        <rect x="256" y="109" width="11" height="6" rx="3" fill="rgba(170,8,8,0.8)"/>
        <rect x="237" y="127" width="30" height="4" rx="2" fill="rgba(40,0,0,0.5)"/>
        <path d="M227,175 Q188,188 164,210" stroke="#0d0808" stroke-width="19" fill="none" stroke-linecap="round"/>
      </g>
      <!-- Urgan (yukarıdan düşüyor, ilik düğümü) -->
      <g id="hang-rope-wrap">
        <line x1="160" y1="0" x2="160" y2="215" stroke="#7a5615" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M160,215 Q178,222 181,238 Q184,256 170,263 Q156,271 142,263 Q128,255 131,238 Q134,222 160,215 Z"
              stroke="#7a5615" stroke-width="4.5" fill="none"/>
        <path d="M142,263 Q130,280 137,292 Q144,305 160,302 Q176,305 183,292 Q190,280 178,263"
              stroke="#7a5615" stroke-width="4" fill="none"/>
      </g>
    </svg>`;
  document.body.appendChild(el);

  // Urgan ses efekti (mevcut sistemi kullan)
  if (window.playGameOver) playGameOver();

  setTimeout(() => {
    onDone();
    el.style.opacity = "0";
    el.style.transition = "opacity 0.7s ease";
    setTimeout(() => el.remove(), 720);
  }, 2800);
}

function checkGameOver() {
  if (isGameOver) return false;
  for (const stat of Object.keys(stats)) {
    if (stats[stat] <= 0 && stat === "ulema" && _nisanUlemaRescue()) return false;
    if (stats[stat] <= 0 && _relTryRescue(stat, 0)) return false;
    if (stats[stat] >= 100 && _relTryRescue(stat, 100)) return false;
    if (stats[stat] <= 0)   { triggerGameOver(getRichDeathText(DEATH_TABLE[stat]?.[0]   || "Oyun bitti.", stat, 0), (stat === "yeniçeri" ? "yeniceri" : stat) + "_0");   return true; }
    if (stats[stat] >= 100) { triggerGameOver(getRichDeathText(DEATH_TABLE[stat]?.[100] || "Oyun bitti.", stat, 100), (stat === "yeniçeri" ? "yeniceri" : stat) + "_100"); return true; }
  }
  return false;
}

// ── Çekirdek: Kayırma Dengesi · Tahkik · Arz (5 Ekim 2026) ─────────
// Kayırma Dengesi eski "lanet" kuralının (aynı YÖNE 3 kaydırma → 4 güç −5) yerini aldı.
// Artık yön değil, KİMİN kayrıldığı sayılır: son FAV_WINDOW kararın FAV_NEED'inde aynı
// zümre en çok kazanan olursa öteki üç güç FAV_COST düşer ("Divan bölündü"). Zorluk eski
// kurala göre kalibre edildi (scratchpad sim2.py: rastgele oyunda medyan 38 → 41 kart).
// İç adlar (checkCurse, triggerCurse, cursedEver, _noCurse) ve başarım kimlikleri
// geriye dönük uyum için korundu.
const FAV_WINDOW = 4, FAV_NEED = 3, FAV_COST = 6;
const FAV_NAMES = { saray: ["Saray", "the Palace"], "yeniçeri": ["Ordu", "the Army"], ulema: ["Ulema", "the Clergy"], hazine: ["Hazine", "the Treasury"] };
const FAV_BAR = { saray: "saray", "yeniçeri": "yeniceri", ulema: "ulema", hazine: "hazine" };
let _favHist = [];
function _favOf(fx) {
  let best = null, bv = 0;
  for (const k of Object.keys(FAV_NAMES)) { const v = (fx && typeof fx[k] === "number") ? fx[k] : 0; if (v > bv) { bv = v; best = k; } }
  return best;
}
function _favMark(k) {
  document.querySelectorAll(".stat.fav-warn").forEach(el => el.classList.remove("fav-warn"));
  if (k) document.querySelector(`.stat[data-stat="${FAV_BAR[k]}"]`)?.classList.add("fav-warn");
  try { _favPips(); } catch (e) {}
}
// D-A (12 Kasım 2026): her gücün altında üç baklava — son FAV_WINDOW karardan kaçı o zümreyi kayırdı.
// Yalnız görüntü (pointer-events yok, yerleşimi değiştirmez); kural ve sayılar aynen. İkinci kayırmada kızarır.
var _reignSplit = 0; // bu saltanatta "Divan Bölündü" sayısı (Hüküm Fermanı özeti; kayıtta cag.sp)
function _favPips() {
  let off = false; try { off = _nuxLock("kayirma"); } catch (e) {}
  document.querySelectorAll("#stats-bar .stat").forEach(st => {
    const k = Object.keys(FAV_BAR).find(x => FAV_BAR[x] === st.dataset.stat);
    let p = st.querySelector(".fv-pips");
    if (!k || off) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("div"); p.className = "fv-pips"; p.setAttribute("aria-hidden", "true"); p.innerHTML = "<i></i><i></i><i></i>"; st.appendChild(p); }
    const n = Math.min(FAV_NEED, _favHist.filter(x => x === k).length);
    p.classList.toggle("hot", n >= FAV_NEED - 1);
    for (let i = 0; i < p.children.length; i++) p.children[i].classList.toggle("on", i < n);
  });
}
// decide() içinden, efektler uygulanmadan önce çağrılır (adı geriye dönük uyum için aynı)
function checkCurse(dir) {
  if (_nuxLock("kayirma")) return; // Y2-A: ilk saltanatın 1. yılında Kayırma Dengesi yok
  const f = _favOf(currentCard && currentCard[dir + "_effects"]);
  if (f && _reignFav[f] != null) _reignFav[f]++; // K1: saltanat unvanı için
  _favHist.push(f);
  if (_favHist.length > FAV_WINDOW) _favHist.shift();
  if (!f) { _favMark(null); return; }
  const n = _favHist.filter(x => x === f).length;
  if (n >= FAV_NEED) { _favHist = []; _favMark(null); triggerCurse(f); }
  else if (n === FAV_NEED - 1) { _favMark(f); _showCurseWhisper(f); }
  else _favMark(null);
}
function _showCurseWhisper(f) {
  const game = document.getElementById("game");
  if (!game || isGameOver) return;
  const nm = FAV_NAMES[f] || FAV_NAMES.saray;
  _notify(_nEsc(window.LANG === 'en'
    ? `The Divan whispers: ${nm[1]} always wins, the others grow jealous…`
    : `Divan fısıldıyor: hep ${nm[0]} kazanıyor, ötekiler kıskanıyor…`), 3000, "whisper"); // U-A: koyu zeminli şeritte
  _coachFav = f; _coach("kayirma"); // Y1
}
// ── Y1 (7 Ekim 2026): oynarken bir kerelik bağlamsal ipuçları ──────────────────────────
// Altı an, her biri bir kez (localStorage sadrazam_coach): ferman çipi, Tahkik, Arz, kriz (bir güç
// ≤20 ya da ≥80), ilk eşya, Kayırma uyarısı. İlgili öğeye ışık tutulur, tek kısa metin, "Anladım".
// Kurallar: başka bir pencere / animasyon varken beklenir (kuyruk), bir kartta en fazla bir yeni
// ipucu, ipucu açıkken kart sürüklenemez (katman tüm ekranı kaplar), fitil durur (_fusePaused),
// klavye kararları engellenir (keydown). Kurallara ve sayılara dokunmaz.
// ── Yeni oyuncu (NUX, 9 Ekim 2026 · kullanıcı seçimi Y1-A Y2-A Y3-A Y5-A) ──────────────
// YALNIZ hiç oynamamış oyuncunun İLK saltanatı değişir (öğretici görülmemiş + hiç oyun bitmemiş);
// bugünkü oyuncular aynı oyunu oynar. Karar startGame'de verilir ve kayıtta (v8.nx) taşınır.
// Y1-A: seçim ekranları + 7 adımlı öğretici atlanır, ilk 3 kart Divan Kâtibi'nin öğretici kartı.
// Y2-A: sistemler kart takvimiyle açılır (_nuxLock). Y3-A: ilk iki oyunda yalnız "denge" fermanı.
// Y5-A: yıl çizgisi, 18. kartta vaat, ilk yıl sonunda Defter mührü + 3 akçe.
const NUX_KEY = "sadrazam_nux_v1";          // "1": yeni oyuncu yolundan başladı (Y3-A için kalıcı iz)
const NUX_Y1_KEY = "sadrazam_nux_y1";       // ilk yıl ödülü verildi
const NUX_ADVISORS = ["sokollu", "semsi"];  // değişimler %15 yumuşak + sabır yavaş azalır
var _nuxGame = false, _nuxPending = false, _nuxT0 = 0, _nuxFirstCardSent = false, _nuxPromised = false; // var: startGame/_v8Save dosyada önce tanımlı
function _nuxEligible() {
  try { return !localStorage.getItem("sadrazam_tutorial_done") && parseInt(localStorage.getItem("sadrazam_games_played") || "0", 10) === 0; } catch (e) { return false; }
}
// Y2-A takvimi: true = bu sistem ilk saltanatta henüz açılmadı
function _nuxLock(f) {
  if (!_nuxGame) return false;
  switch (f) {
    case "tahkik": return cardsPlayed < 6;   // 7. kart
    case "asir":   return cardsPlayed < 13;  // Ç-A (6 Aralık 2026): Tarih Düğümü girişi 14. karta (eskiden 10.)
    case "arz":    return cardsPlayed < 15;  // 16. kart
    case "ferman": case "kayirma": case "rel": case "soothe": case "investigate":
    case "kritik": case "fuse": case "memory": return year < 2;
  }
  return false;
}
// Y3-A: yeni oyuncu yolundan gelenin ilk iki oyununda Sultan yalnız denge ister
function _nuxDengeFerman() {
  try { return localStorage.getItem(NUX_KEY) === "1" && parseInt(localStorage.getItem("sadrazam_games_played") || "0", 10) < 2; } catch (e) { return false; }
}
function _nuxCards() {
  const fx = (o) => ({ saray: 0, "yeniçeri": 0, ulema: 0, hazine: 0, ...o });
  const mk = (i, tr, en, l, r) => ({ id: "nux_katip_" + i, character: "hazine-katibi", character_name: "Divan Kâtibi", character_name_en: "Divan Scribe",
    text: tr, text_en: en, left_text: l[0], left_text_en: l[1], right_text: r[0], right_text_en: r[1], left_effects: fx(l[2]), right_effects: fx(r[2]),
    left_flags_set: [], right_flags_set: [], required_flags: [], excluded_flags: [], weight: 1, min_year: 1, category: "nux", _noCurse: true, _nux: true });
  return [
    mk(1, "Hoş geldiniz, Paşam. Ben Divan kâtibiyim. Buraya gelen her iş dört gücü oynatır: Saray, Ordu, Ulema, Hazine. Kartı sağa ya da sola kaydırarak karar verirsiniz. İlk iş: Yeniçeri kışlasının çatısı akıyor.",
      // EN-B (6 Aralık 2026): İngilizce oyuncu bağlamı bilmiyor (ilk yılı bitiren %32, TR %70) — önce sahne ve rol
      // 320px ekranda metin kutusu kaydırmalı — talimat öne alındı, eski metinden kısa tutuldu (≤ 219 karakter)
      "Istanbul, 1520. Suleiman has just taken the throne; you are his Grand Vizier. Swipe the card right or left to decide. Each choice moves four powers: Palace, Army, Clergy, Treasury. First matter: the barracks roof leaks.",
      ["Beklesinler", "Let them wait", { "yeniçeri": -5, hazine: 3 }], ["Tamir ettirin", "Have it repaired", { "yeniçeri": 5, hazine: -4 }]),
    mk(2, "Üstteki dört çubuğa dikkat edin. Biri boşalırsa ya da tamamen dolarsa görevden düşersiniz; fazla güç de tehlikelidir. Medrese yeni bir vakıf istiyor.",
      "Watch the four bars at the top. If one empties or fills completely, you fall from office; too much power is dangerous too. The madrasa asks for a new endowment.",
      ["Şimdilik olmaz", "Not for now", { ulema: -4, saray: 2 }], ["Vakfı onaylayın", "Approve the endowment", { ulema: 5, hazine: -4 }]),
    mk(3, "Son bir şey: kararlarınız unutulmaz, bazıları aylar sonra kapınızı çalar. Saray kethüdası bir düğün için para istiyor.",
      "One last thing: your decisions are not forgotten; some will knock on your door months later. The palace steward asks for money for a wedding.",
      ["Sade tutulsun", "Keep it simple", { saray: -4, hazine: 3 }], ["Görkemli olsun", "Make it grand", { saray: 5, hazine: -5 }]),
  ];
}
// OYNA → (yeni oyuncu) hazır kadroyla doğrudan göreve başlama
function _nuxStart() {
  const s = SULTANS.find(x => x.id === "kanuni"); if (!s) return false;
  selectedSultan = s;
  selectedAdvisors = NUX_ADVISORS.map(id => ADVISORS.find(a => a.id === id)).filter(Boolean);
  if (selectedAdvisors.length !== 2) return false;
  try { localStorage.setItem(NUX_KEY, "1"); localStorage.setItem("sadrazam_tutorial_done", "1"); } catch (e) {}
  _nuxT0 = Date.now(); _nuxPending = true;
  _maybeShowInterstitialThenStartGame();
  return true;
}
// dealNext'te, kart ekrana konduktan sonra
function _nuxOnDeal() {
  const g = document.getElementById("game"); if (!g) return;
  g.classList.toggle("nux-y1", _nuxGame && year === 1);
  // 16 Aralık 2026 (kullanıcı kararı C): başlıktaki yıl çubuğu (#year-prog) KALDIRILDI — "kalan süre" olduğu
  // anlaşılmıyordu, ucundaki nokta da başlık kutusunda kesik görünüyordu. Eski kayıt/sürümden kalmışsa silinir.
  document.getElementById("year-prog")?.remove();
  if (!(_nuxGame && year === 1)) return;
  const done = cardsPlayed % CARDS_PER_YEAR;
  if (!_nuxFirstCardSent && _nuxT0) { _nuxFirstCardSent = true; _an("nux_first_card", { sec: Math.round((Date.now() - _nuxT0) / 1000) }); }
  if (!_nuxPromised && done >= 18) {
    _nuxPromised = true;
    const left = CARDS_PER_YEAR - done, en = window.LANG === 'en';
    setTimeout(() => _cagToast(en ? `<b>${left} CARDS TO YEAR'S END</b><span>The Sultan will receive you and seal your first year.</span>`
                                   : `<b>YIL SONUNA ${left} KART</b><span>Sultan seni kabul edecek ve ilk yılını mühürleyecek.</span>`, 3600), 900);
  }
}
// Ölçüm bağlamı: analytics.js uygulama arka plana geçerken okur (app_hidden). Oyun dışında null.
window.__anCtx = () => {
  if (isGameOver || !selectedSultan || document.getElementById("game")?.classList.contains("hidden")) return null;
  let n = 0; try { n = parseInt(localStorage.getItem("sadrazam_games_played") || "0", 10) + 1; } catch (e) {}
  return { cp: cardsPlayed, year, n, nux: _nuxGame ? 1 : 0 };
};
// _ysFinish'te: ilk yılın sonu töreni (Defter mührü + 3 akçe), bir kez
function _nuxYearReward(item) {
  if (!_nuxGame || item.endedYear !== 1 || isGameOver) return;
  try { if (localStorage.getItem(NUX_Y1_KEY) === "1") return; localStorage.setItem(NUX_Y1_KEY, "1"); } catch (e) { return; }
  const d = _defterGet(); d.seals++; _defterSet(d);
  addAkce(3); updateAkceUI();
  const en = window.LANG === 'en';
  item.stations.unshift(en ? "FIRST YEAR SEALED · 1 seal to the Viziers' Ledger · +3 akce" : "İLK YILIN MÜHRÜ · Vezirler Defteri'ne 1 mühür · +3 akçe");
  _an("first_year_end", { cards: cardsPlayed });
}

const COACH_KEY = "sadrazam_coach";
const COACH_TIPS = {
  ferman:  { sel: "#ferman-chip",
             tr: ["BU YILIN FERMANI", "Sultan her yıl bir istekte bulunur. Yıl sonunda yerine getirirsen sabrı artar ve Vezirler Defteri'ne bir mühür kazanırsın. Çipe dokunarak ne kaldığını görebilirsin."],
             en: ["THIS YEAR'S DECREE", "Each year the Sultan makes a demand. Fulfil it by year's end and his patience grows, and you earn a seal in the Viziers' Ledger. Tap the badge to see what is left."] },
  tahkik:  { sel: "#tahkik-btn",
             tr: ["TAHKİK", "Bu dosya, seçeneklerin hangi gücü artırıp azalttığını gösterir. Yılda 3 hak; her kullanım Sultan'ın sabrını biraz düşürür."],
             en: ["INQUIRY", "This file shows which powers each choice raises or lowers. Three per year; each use costs a little of the Sultan's patience."] },
  arz:     { sel: "#arz-chip",
             tr: ["ARZ", "Bu büyük kararı Sultan verir, sen tavsiye edersin. Rozetteki oran seni dinleme ihtimali; Sultan'ın sabrı yükseldikçe artar. Dinlemezse öbür seçenek uygulanır."],
             en: ["PETITION", "The Sultan makes this big decision; you only advise. The figure on the badge is the chance he follows you, and it rises with his patience. If he refuses, the other choice is applied."] },
  kriz:    { sel: () => { const k = _coachCrisisKey(); return k ? document.querySelector(`.stat[data-stat="${FAV_BAR[k]}"]`) : null; },
             tr: ["{S} TEHLİKEDE", "Bir güç 0'a ya da 100'e ulaşırsa saltanat biter. {S} {DIR}; bir süre onu {FIX} seçenekleri kolla."],
             en: ["{S} IN DANGER", "If a power reaches 0 or 100, your reign ends. {S} is {DIR}; for a while, look for choices that {FIX} it."] },
  esya:    { sel: () => document.querySelector("#item-bar .item-slot:not(.empty)") || document.getElementById("item-bar"),
             tr: ["YENİ EŞYA", "Kazandığın eşya alttaki kutuya girdi. Kutuya dokunarak kullanırsın; kartlardan gelen eşya 3 kart içinde kullanılmazsa tükenir."],
             en: ["NEW ITEM", "The item you earned went into a box at the bottom. Tap the box to use it; items from cards fade if not used within 3 cards."] },
  kayirma: { sel: () => document.querySelector(".stat.fav-warn"),
             tr: ["KAYIRMA DENGESİ", "Son kararlarında hep {F} kazandı. Bir kez daha kayırırsan öteki üç güç kırılır (−6). Bu kez bir başkasını gözet."],
             en: ["BALANCE OF FAVOUR", "{F} has won your recent decisions. Favour them once more and the other three are offended (−6). Look after someone else this time."] },
};
let _coachPending = [], _coachTimer = null, _coachFav = null;
function _coachSeenList() { try { const a = JSON.parse(localStorage.getItem(COACH_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function _coachSeen(k) { return _coachSeenList().includes(k); }
function _coachMark(k) { try { const a = _coachSeenList(); if (!a.includes(k)) { a.push(k); localStorage.setItem(COACH_KEY, JSON.stringify(a)); } } catch (e) {} }
function _coachCrisisKey() {
  for (const k of Object.keys(FAV_NAMES)) { const v = stats[k]; if (typeof v === "number" && (v <= 20 || v >= 80)) return k; }
  return null;
}
function _coachBusy() {
  if (isGameOver || isAnimating || isDragging) return true;
  if (!gameScreen || gameScreen.classList.contains("hidden")) return true;
  try { if (_fusePaused() || _ysModalOpen()) return true; } catch (e) {}
  return !!document.querySelector("#coach-overlay, #tutorial-overlay, #sultan-event-overlay, #curse-overlay:not(.hidden), #second-chance-overlay, #execution-overlay, #guc-uyarisi-overlay, #notice-strip.on");
}
function _coach(k) {
  if (!COACH_TIPS[k] || _coachSeen(k) || _coachPending.includes(k)) return;
  _coachPending.push(k);
  _coachPump(0);
}
function _coachPump(tries) {
  clearTimeout(_coachTimer);
  if (!_coachPending.length) return;
  if (_coachBusy()) {
    if (tries < 40) _coachTimer = setTimeout(() => _coachPump(tries + 1), 500);
    else _coachPending = [];
    return;
  }
  const k = _coachPending.shift(), t = COACH_TIPS[k];
  const el = typeof t.sel === "function" ? t.sel() : document.querySelector(t.sel);
  if (!el || !el.getClientRects().length || el.classList.contains("hidden")) { _coachTimer = setTimeout(() => _coachPump(0), 50); return; }
  _coachShow(k, t, el);
}
function _coachShow(k, t, el) {
  const en = window.LANG === 'en';
  let [title, text] = en ? t.en : t.tr;
  if (k === "kriz") {
    const s = _coachCrisisKey() || "hazine", low = (stats[s] ?? 50) <= 20, nm = FAV_NAMES[s] || FAV_NAMES.hazine;
    const name = en ? nm[1].replace(/^the /, "") : nm[0];
    const N = en ? name.charAt(0).toUpperCase() + name.slice(1) : name;
    title = title.replace("{S}", N.toLocaleUpperCase(en ? "en" : "tr"));
    text = text.replace(/\{S\}/g, N).replace("{DIR}", en ? (low ? "running low" : "running too high") : (low ? "çok düştü" : "çok yükseldi"))
               .replace("{FIX}", en ? (low ? "raise" : "lower") : (low ? "yükselten" : "düşüren"));
  }
  if (k === "kayirma") {
    const nm = FAV_NAMES[_coachFav] || FAV_NAMES.saray;
    text = text.replace("{F}", en ? nm[1].charAt(0).toUpperCase() + nm[1].slice(1) : nm[0]);
  }
  if (_nuxGame && (k === "tahkik" || k === "arz" || k === "ferman")) title = (en ? "NEW AUTHORITY · " : "YENİ YETKİ · ") + title; // Y2-A
  _coachMark(k);
  _an("coach_tip", { k });
  const r = el.getBoundingClientRect(), pad = 6;
  const ov = document.createElement("div");
  ov.id = "coach-overlay"; ov.dataset.k = k;
  ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", title);
  const hx = Math.max(4, r.left - pad), hy = Math.max(4, r.top - pad), hw = Math.min(innerWidth - hx - 4, r.width + pad * 2), hh = r.height + pad * 2;
  const below = (r.bottom + 220 < innerHeight) || r.top < 240;
  ov.innerHTML = `<div class="coach-hole" style="left:${hx}px;top:${hy}px;width:${hw}px;height:${hh}px"></div>
    <div class="coach-tip ${below ? "below" : "above"}" style="${below ? `top:${Math.round(hy + hh + 14)}px` : `bottom:${Math.round(innerHeight - hy + 14)}px`}">
      <i class="coach-arrow" style="left:${Math.round(Math.min(innerWidth - 40, Math.max(28, hx + hw / 2 - 16)))}px"></i>
      <b>${title}</b><p>${text}</p>
      <div class="coach-foot"><span>${en ? "Shown only once" : "Yalnız bir kez"} · ${_coachSeenList().length} / 6</span><button type="button" class="coach-ok">${en ? "GOT IT" : "ANLADIM"}</button></div>
    </div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  const stop = (e) => { e.stopPropagation(); };
  ["mousedown", "touchstart", "touchmove"].forEach(ev => ov.addEventListener(ev, stop, { passive: true }));
  const close = () => {
    if (!ov.isConnected) return;
    ov.classList.remove("on");
    setTimeout(() => { ov.remove(); _coachTimer = setTimeout(() => _coachPump(0), 400); }, 220);
  };
  ov.querySelector(".coach-ok").onclick = (e) => { e.stopPropagation(); if (window.playButtonTap) playButtonTap(); close(); };
}
// Kart ekrana gelince: en fazla BİR yeni ipucu sıraya girer (ilk uygun olan)
function _coachCheckCard(c) {
  if (!c || isGameOver) return;
  setTimeout(() => {
    if (isGameOver || currentCard !== c || _coachPending.length || document.getElementById("coach-overlay")) return;
    const order = [
      ["ferman", () => { const f = document.getElementById("ferman-chip"); return f && f.getClientRects().length; }],
      ["arz", () => { const a = document.getElementById("arz-chip"); return a && !a.classList.contains("hidden"); }],
      ["tahkik", () => { const b = document.getElementById("tahkik-btn"); return b && !b.classList.contains("hidden"); }],
      ["kriz", () => !!_coachCrisisKey()],
    ];
    for (const [k, ok] of order) if (!_coachSeen(k) && ok()) { _coach(k); return; }
  }, 900);
}

// D-A (10 Ekim 2026): "Divan Bölündü" = kırık mühür. Karartma + ortada oyunun mum mührü ikiye çatlar,
// altın Cinzel başlık, italik alt satır, üç gücün −6 çipleri. ~1,9 sn; dokununca kapanır.
function triggerCurse(f) {
  cursedEver = true; _reignSplit++;
  Haptics.curseTriggered();
  const en = window.LANG === 'en';
  let overlay = document.getElementById("curse-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "curse-overlay";
    overlay.className = "hidden";
    overlay.addEventListener("click", () => { clearTimeout(overlay._t); overlay.classList.add("hidden"); });
    document.body.appendChild(overlay);
  }
  const nm = FAV_NAMES[f] || FAV_NAMES.saray;
  const seal = _imperialSealSVG("cb-svg");
  const others = Object.keys(stats).filter(s => s !== f);
  overlay.innerHTML = `<div class="cb-seal" aria-hidden="true"><div class="cb-half l">${seal}</div><div class="cb-half r">${seal}</div>
      <svg class="cb-crack" viewBox="0 0 100 100"><path d="M52 4 L47 22 L55 36 L45 52 L54 66 L46 82 L50 96" fill="none" stroke="#e8c84a" stroke-width="1.6" stroke-linejoin="round"/></svg></div>
    <div class="curse-text">${en ? "THE DIVAN IS DIVIDED" : "DİVAN BÖLÜNDÜ"}</div>
    <div class="curse-sub">${en ? `You favoured ${nm[1]} again and again. The other three broke away.` : `Hep ${nm[0]} kayrıldı. Öteki üçü kırıldı.`}</div>
    <div class="cb-chips">${others.map(k => `<span>${(_STAT_NAMES[k] || [k, k])[en ? 1 : 0]} −${FAV_COST}</span>`).join("")}</div>`;
  overlay.classList.remove("hidden");
  others.forEach(s => { stats[s] = Math.max(0, stats[s] - FAV_COST); });
  updateStatUI();
  _an("favor_triggered", { faction: f, year, cards: cardsPlayed });
  clearTimeout(overlay._t);
  overlay._t = setTimeout(() => overlay.classList.add("hidden"), 1900);
}

// Ölçüm kısayolu: asla hata fırlatmaz, oyunu etkilemez (analytics.js)
function _an(type, p) { try { if (window.Analytics) window.Analytics.track(type, p); } catch (e) {} }

// ── U-A Tek bildirim şeridi (10 Ekim 2026) ─────────────────────────────
// Bütün küçük bildirimler (_cagToast, Divan fısıltısı, eşya/iade/lütuf iletileri, ilişki, dönem, son, eşya
// tükendi) TEK kuyrukta, koyu zeminli TEK şeritte, sırayla gösterilir; birden çoksa köşede "1/2". Şerit
// başlığın (yıl, ☰, ferman çipi) hemen altında açılır, dokunuşu engellemez. Aynı ileti kuyruğa iki kez girmez.
// Başarım mührü (altta, kendi töreni) bunun dışında.
var _NQ = []; // var: dosyada önce tanımlı yükleme/kurtarma yolları da çağırabilir
var _nCur = null, _nShown = 0, _nTimer = null;
function _nEsc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch])); }
// İlk 5 Dakika Rozeti (13 Kasım 2026): yaşam boyu YALNIZ BİR KEZ gösterilen 3 kısa bildirim —
// ilk karar, ilk ferman, ilk büyük (puan≥3) Vakayiname olayı. _notify ile aynı şerit, satın alma
// yok, yalnız ilerleme hissi erken verilsin diye. Reign/oyun sayısından bağımsız, hesap ömrü boyunca.
function _nux5Once(key, html) {
  try { if (localStorage.getItem(key) === "1") return; localStorage.setItem(key, "1"); } catch (e) { return; }
  _notify(html, 2600, "info");
}
function _notify(html, ms, kind) {
  if (!html) return;
  if ((_nCur && _nCur.html === html) || _NQ.some(x => x.html === html)) return;
  if (_NQ.length >= 4) _NQ.shift(); // kuyruk sonsuz uzamasın
  _NQ.push({ html, ms: ms || 2800, kind: kind || "info" });
  if (!_nCur) _notifyNext(); else _notifyCount();
}
function _notifyStrip() {
  let s = document.getElementById("notice-strip");
  if (!s) {
    s = document.createElement("div"); s.id = "notice-strip"; s.setAttribute("aria-live", "polite");
    s.innerHTML = '<div class="ns-body"></div><span class="ns-n"></span>';
    document.body.appendChild(s);
  }
  return s;
}
function _notifyCount() {
  const n = document.querySelector("#notice-strip .ns-n"); if (!n) return;
  const tot = _nShown + _NQ.length;
  n.textContent = tot > 1 ? `${_nShown}/${tot}` : "";
}
function _notifyTop(s) {
  // S7 (6 Ekim 2026) kuralı korunur: üst satırı asla örtmez — başlığın o anki alt kenarının altında açılır
  let top = 0;
  // Pencere açıkken (Market, Lütuf/takviye, Kâtip, Yıl Sonu, ferman…) şerit ekranın en üstünde açılır — pencerenin başlığını örtmesin
  try { if (document.querySelector(".info-panel-overlay.on, #akce-screen.visible, #katib-overlay, #yil-sonu, #ferman-overlay, #paywall-screen.visible, #trivia-overlay, #daily-gift-overlay")) { s.style.top = ""; s.classList.add("ns-top"); return; } } catch (e) {}
  s.classList.remove("ns-top");
  try {
    const g = document.getElementById("game");
    if (g && !g.classList.contains("hidden") && getComputedStyle(g).display !== "none") { // #game sabit konumlu: offsetParent hep null
      top = ["header-row", "ferman-chip", "critical-offer"].map(id => document.getElementById(id))
        .filter(el => el && el.getClientRects().length && (el.id !== "critical-offer" || el.classList.contains("mini"))) // rozet sabit konumlu: offsetParent null
        .reduce((m, el) => Math.max(m, el.getBoundingClientRect().bottom), 0);
    }
  } catch (e) {}
  s.style.top = top > 0 ? Math.round(top + 6) + "px" : "";
}
function _notifyNext() {
  clearTimeout(_nTimer);
  const s = _notifyStrip();
  if (!_NQ.length) { _nCur = null; _nShown = 0; s.classList.remove("on"); return; }
  _nCur = _NQ.shift(); _nShown++;
  s.className = "k-" + _nCur.kind;
  s.querySelector(".ns-body").innerHTML = _nCur.html;
  _notifyCount(); _notifyTop(s);
  void s.offsetWidth; s.classList.add("on");
  const cur = _nCur;
  _nTimer = setTimeout(() => {
    s.classList.remove("on");
    _nTimer = setTimeout(() => { if (_nCur === cur) _nCur = null; _notifyNext(); }, 320);
  }, cur.ms);
}
// Dokunuşla istenen ayrıntı (CP-B rozetleri, 13 Aralık 2026): sırayı beklemez, hemen gösterilir. Ekrandaki ya da bekleyen
// bildirimler KAYBOLMAZ — ayrıntıdan sonra sırayla yeniden gösterilir. Aynı türden eski ayrıntı istekleri silinir.
function _notifyTap(html, ms) {
  if (!html) return;
  if (_nCur && _nCur.html === html) return;
  for (let i = _NQ.length - 1; i >= 0; i--) if (_NQ[i].tap || _NQ[i].html === html) _NQ.splice(i, 1);
  const cur = _nCur;
  if (cur && !cur.tap) { _NQ.unshift(cur); if (_nShown > 0) _nShown--; }
  _NQ.unshift({ html, ms: ms || 2800, kind: "cag", tap: true }); // "cag": başlık üstte, metin altta
  while (_NQ.length > 5) _NQ.pop();
  _nCur = null; _notifyNext();
}
// Bekleyen/açık bildirimleri hemen kaldırır (tam ekran özet penceresi açılırken başlığın üstüne binmesin)
function _notifyFlush() {
  try { _NQ.length = 0; clearTimeout(_nTimer); _nCur = null; _nShown = 0; document.getElementById("notice-strip")?.classList.remove("on"); } catch (e) {}
}
// Ortak küçük bildirim (satır kırabilir) — U-A'dan beri tek şeride yazar
function _cagToast(html, ms) { _notify(html, ms || 3200, "cag"); }

// ── Tahkik: yılda sınırlı hak; bir kartın iki seçeneğinin hangi gücü artırıp azalttığını
// gösterir (yön, sayı değil — Usturlap/Deneyimli Mod ile aynı görünüm). Her kullanım Sultan'ın
// sabrından 2 götürür (Şemsi Paşa danışmansa 1). Mevcut "Soruştur" (büyüteç) düğmesi AYNEN
// duruyor; Tahkik ayrı bir düğme, kartın sağ üst köşesinde.
const TAHKIK_PER_YEAR = 3;
let _tahkikLeft = TAHKIK_PER_YEAR, _tahkikCard = null, _tahkikTexts = null;
function _tahkikYearStart() {
  // Mücevherli Saltanat mührü avantajı (13 Kasım 2026): takılıyken Tahkik hakkı +1/yıl.
  _tahkikLeft = TAHKIK_PER_YEAR + ((typeof relLevel === "function" && relLevel("14-casuslar_basi") >= 2) ? 1 : 0) + (_muhurKey() === "mucevher" ? 1 : 0);
}
// Hak bitince yılda BİR kez ödüllü reklamla +1 Tahkik (6 Ekim 2026). Akçeyle satılan bir
// şeyin yerine geçmez; sabır bedeli aynen düşer. Onay penceresi item-confirm-popup'ı
// kullanır (açıkken kart kaydırma zaten kilitli, ölümde kaldırılıyor).
let _tahkikAdYear = 0;
function _offerTahkikAd(c, btn) {
  const en = window.LANG === 'en';
  document.getElementById("item-confirm-popup")?.remove();
  const popup = document.createElement("div");
  popup.id = "item-confirm-popup";
  popup.className = "tahkik-ad";
  popup.innerHTML = `
    <div class="icp-name">${en ? "NO INQUIRIES LEFT" : "TAHKİK HAKKIN BİTTİ"}</div>
    <div class="icp-desc">${en ? "Watch an ad and the Scribe opens one more file this year. The Sultan's patience still drops." : "Reklam izle, Kâtip bu yıl bir dosya daha açsın. Sultan'ın sabrı yine düşer."}</div>
    <div class="icp-btns">
      <button class="icp-use">${en ? "Watch Ad · +1" : "Reklam İzle · +1"}</button>
      <button class="icp-cancel">${en ? "Cancel" : "Vazgeç"}</button>
    </div>`;
  document.getElementById("game")?.appendChild(popup);
  const use = popup.querySelector(".icp-use");
  popup.querySelector(".icp-cancel").onclick = (e) => { e.stopPropagation(); popup.remove(); };
  use.onclick = (e) => {
    e.stopPropagation();
    use.disabled = true;
    RewardedAds.show(() => {
      popup.remove();
      if (isGameOver) return;
      _tahkikAdYear = year;
      _tahkikLeft++;
      _an("investigate_ad", { year });
      if (currentCard === c) btn.onclick(); // hakkı hemen bu kartta kullan
      else _cagToast(en ? "<b>+1 INQUIRY</b><span>Use it on any card this year.</span>" : "<b>+1 TAHKİK</b><span>Bu yıl dilediğin kartta kullan.</span>", 2600);
    }, (why) => {
      use.disabled = false;
      const d = popup.querySelector(".icp-desc");
      if (d) d.textContent = _adFailText(why, en);
    });
  };
}
function _tahkikEligible(c) {
  return !!c && !_nuxLock("tahkik") && !c.type && !c._mem && !c._timeout && c.character !== "1-sultan" && !!c.left_effects && !!c.right_effects;
}
function _hideTahkikBtn() { const b = document.getElementById("tahkik-btn"); if (b) b.classList.add("hidden"); }
function _renderTahkikChoices(c) {
  if (!_tahkikTexts || _tahkikTexts.c !== c) return;
  choiceLeft.innerHTML  = _escHtml(_tahkikTexts.l) + getEffectPreviewHTML(c.left_effects);
  choiceRight.innerHTML = _escHtml(_tahkikTexts.r) + getEffectPreviewHTML(c.right_effects);
}
function _escHtml(t) { return String(t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch])); }
// ── A2 (8 Ekim 2026): kriz kartında "Hazineden yatıştır" — 2 akçe (E-C), yılda 2 kez ──────────────
// Kriz kartının altında küçük bir şerit. Ödenirse bu kartta hangi taraf seçilirse seçilsin EKSİ etkiler
// yarıya iner (artılar aynı). Akçe tek adımda düşer; kart kimliği kayda yazılır (kayıttan dönülürse korunur).
const SOOTHE_COST = 3, SOOTHE_PER_YEAR = 2; // E-C (10 Ekim 2026): 1 → 2
function _sootheLeft() { return SOOTHE_PER_YEAR - (_sootheYear === year ? _sootheN : 0); }
function _sootheAdjust(c, fx) {
  if (!c || !_sootheCardId || c.id !== _sootheCardId) return fx;
  _sootheCardId = null;
  _paidDone();
  const out = {};
  for (const [k, v] of Object.entries(fx || {})) out[k] = (typeof v === "number" && v < 0) ? Math.trunc(v / 2) : v;
  _an("soothe_used", { card: c.id });
  return out;
}
function setupSootheChip(c) {
  let el = document.getElementById("soothe-chip");
  const show = AKCE_SYSTEM_ENABLED && !_nuxLock("soothe") && _isCrisisCard(c) && !isGameOver && (_sootheCardId === c.id || _sootheLeft() > 0);
  if (!show) { el?.remove(); if (_sootheCardId && (!c || c.id !== _sootheCardId)) _sootheCardId = null; return; }
  if (!el) { el = document.createElement("button"); el.type = "button"; el.id = "soothe-chip"; }
  const bottom = document.getElementById("card-bottom");
  if (el.parentNode !== bottom) bottom.insertBefore(el, bottom.firstChild);
  const en = window.LANG === 'en';
  const draw = () => {
    const done = _sootheCardId === c.id;
    el.classList.toggle("done", done);
    el.disabled = done;
    el.innerHTML = done
      ? (en ? "Soothed with treasury coin · losses halved" : "Hazineden yatıştırıldı · zararlar yarıya iner")
      : `${en ? "Soothe with the treasury" : "Hazineden yatıştır"} <span>· ${en ? "halves the losses" : "zararlar yarıya"} · ${SOOTHE_COST} ${AKCE_COIN_SVG}</span>`;
  };
  draw();
  el.onclick = (ev) => {
    ev.stopPropagation();
    if (currentCard !== c || _sootheCardId === c.id || _sootheLeft() <= 0 || isAnimating) return;
    if (getAkceBalance() < SOOTHE_COST) { redirectToAkcePurchase(() => { if (currentCard === c) draw(); }); return; }
    if (!spendAkce(SOOTHE_COST)) return;
    if (_sootheYear !== year) { _sootheYear = year; _sootheN = 0; }
    _sootheN++; _sootheCardId = c.id;
    _paidPending("soothe", SOOTHE_COST);
    updateAkceUI();
    try { Haptics.statPositive(); } catch (e) {}
    if (window.playSelectConfirm) playSelectConfirm();
    _an("soothe", { card: c.id, year });
    try { saveGameState(); } catch (e) {}
    draw();
  };
  ["touchstart", "mousedown", "pointerdown"].forEach(t => el.addEventListener(t, e => e.stopPropagation(), { passive: true }));
}
function setupTahkikBtn(c, leftTxt, rightTxt) {
  let btn = document.getElementById("tahkik-btn");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "tahkik-btn";
    btn.type = "button";
    btn.addEventListener("mousedown", e => e.stopPropagation());
    btn.addEventListener("touchstart", e => e.stopPropagation(), { passive: true });
    card.appendChild(btn);
  }
  _tahkikTexts = { c, l: leftTxt, r: rightTxt };
  // Önceki kartta açık kalmış Tahkik reklam teklifi yeni kartta kalmasın (reklam
  // ekrandaysa ödül yine verilir — RewardedAds callback'i bu pencereye bağlı değil)
  const oldOffer = document.querySelector("#item-confirm-popup.tahkik-ad");
  if (oldOffer && !oldOffer.querySelector(".icp-use:disabled")) oldOffer.remove();
  const shownAlready = window.previewMode || _usturlapShownFor(c) || _tahkikCard === c;
  if (!_tahkikEligible(c) || shownAlready) { btn.classList.add("hidden"); btn.onclick = null; return; }
  const en = window.LANG === 'en';
  btn.classList.remove("hidden");
  btn.classList.toggle("empty", _tahkikLeft <= 0);
  btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M6 3h9l3 3v15H6z"/><path d="M15 3v3h3M9 11h6M9 14h6M9 17h4"/></svg><span class="tk-n">${_tahkikLeft}</span>`;
  btn.title = en ? `Inquiry (${_tahkikLeft} left this year)` : `Tahkik (bu yıl ${_tahkikLeft} hak)`;
  _btnFirstHint(btn, "sadrazam_hint_tk", en ? "Inquiry" : "Tahkik");
  btn.setAttribute("aria-label", btn.title);
  btn.onclick = (e) => {
    if (e) e.stopPropagation();
    if (isAnimating || currentCard !== c) return;
    if (_tahkikLeft <= 0) {
      if (_tahkikAdYear !== year && typeof RewardedAds !== 'undefined') { _offerTahkikAd(c, btn); return; }
      _cagToast(en ? "<b>NO INQUIRIES LEFT</b><span>The Scribe can open three files a year.</span>"
                   : "<b>TAHKİK HAKKIN BİTTİ</b><span>Kâtip yılda üç dosya açabilir.</span>", 2600);
      return;
    }
    _tahkikLeft--;
    _tahkikCard = c;
    const pen = hasAdvisor("semsi") ? 1 : 2;
    sultanSabir = Math.max(0, sultanSabir - pen);
    updateStatUI();
    _renderTahkikChoices(c);
    btn.classList.add("hidden");
    _cagToast(en ? `<b>THE SCRIBE INQUIRED</b><span>Drag the card a little: under each choice you will see which powers rise ▲ and fall ▼. ${_tahkikLeft} left this year · Sultan's patience −${pen}</span>`
                 : `<b>KÂTİP TAHKİK ETTİ</b><span>Kartı hafifçe sürükle: her seçeneğin altında hangi gücün artıp ▲ azaldığı ▼ görünür. Bu yıl ${_tahkikLeft} hak kaldı · Sultan'ın sabrı −${pen}</span>`, 4200);
    _an("investigate_used", { card: c.id, left: _tahkikLeft, year });
    checkSultanSabir();
  };
}

// ── Arz: büyük devlet kararlarında (cards.json'da "arz": true) Sadrazam yalnızca tavsiye
// eder; Sultan sabrına göre kabul eder ya da öbür seçeneği uygular. Ret olursa 8–15 kart
// sonra sonuç gelir: tavsiyen o anki dengeye göre daha iyiyse "haklı çıktın" (sabır +8,
// Saray +3), değilse "Sultan haklıydı" (sabır +3).
let _arzPending = [];
// Arz Odası avantajı (13 Kasım 2026): Arz kabul şansı +5 puan (üst sınır %90).
function _arzChance() {
  const base = sultanSabir >= 60 ? 0.85 : sultanSabir >= 30 ? 0.65 : 0.45;
  return _odaSel() === "arz" ? Math.min(0.90, base + 0.05) : base;
}
function _arzEligible(c) { return !!c && !_nuxLock("arz") && c.arz === true && !c.type && !c._mem && !c._timeout && !c._noCurse; }
function _hideArzChip() { const ch = document.getElementById("arz-chip"); if (ch) ch.classList.add("hidden"); }
function setupArzChip(c) {
  let chip = document.getElementById("arz-chip");
  if (!chip) {
    chip = document.createElement("div"); chip.id = "arz-chip"; card.appendChild(chip);
    chip.addEventListener("click", () => { // CP-B: satırdayken dokununca açıklama (kartta pointer-events yok)
      const e2 = window.LANG === 'en', p2 = Math.round(_arzChance() * 100);
      _notifyTap(e2 ? `<b>PETITION TO THE SULTAN</b><span>Here the Sultan decides; you only advise. The more patient he is, the likelier he follows you (now ${p2}%).</span>`
                    : `<b>ARZ</b><span>Bu kararı Sultan verir, sen tavsiye edersin. Sabrı ne kadar yüksekse seni o kadar dinler (şu an %${p2}).</span>`, 4600);
    });
  }
  if (!_arzEligible(c)) { chip.classList.add("hidden"); return; }
  const en = window.LANG === 'en', pct = Math.round(_arzChance() * 100);
  // CP-B: rozet satırı açıksa Arz da orada yuvarlak rozet; değilse eskisi gibi kartın köşesinde hap
  const row = document.getElementById("cp-row");
  if (row && row.classList.contains("on")) {
    if (chip.parentNode !== row) row.appendChild(chip);
    chip.classList.add("cp"); chip.innerHTML = _cpBadge(en ? "P" : "A", pct / 100, en ? `${pct}%` : `%${pct}`, "arz");
  } else {
    if (chip.parentNode !== card) card.appendChild(chip);
    chip.classList.remove("cp"); chip.textContent = en ? `PETITION · ${pct}%` : `ARZ · %${pct}`;
  }
  chip.setAttribute("aria-label", en ? `Petition ${pct}%` : `Arz %${pct}`);
  chip.classList.remove("hidden");
  let seen = 0; try { seen = parseInt(localStorage.getItem("sadrazam_arz_tip") || "0", 10); } catch (e) {}
  if (seen < 2 && _coachSeen("arz")) { // Y1: ilk Arz'ı ışıklı ipucu anlatır; bildirim sonrakilerde
    try { localStorage.setItem("sadrazam_arz_tip", String(seen + 1)); } catch (e) {}
    setTimeout(() => { if (currentCard === c) _cagToast(en
      ? `<b>PETITION TO THE SULTAN</b><span>Here the Sultan decides; you only advise. The more patient he is, the likelier he follows you (now ${pct}%).</span>`
      : `<b>ARZ</b><span>Bu kararı Sultan verir, sen tavsiye edersin. Sabrı ne kadar yüksekse seni o kadar dinler (şu an %${pct}).</span>`, 4600); }, 700);
  }
}
function _arzBalance(fx) {
  let sc = 0;
  for (const k of Object.keys(stats)) { const v = stats[k], d = (fx && typeof fx[k] === "number") ? fx[k] : 0; sc += Math.abs(v - 50) - Math.abs(v + d - 50); }
  return sc;
}
// decide()'in başında: kabul edilirse aynı yön, reddedilirse öbür yön döner
function _arzResolve(c, dir) {
  if (!_arzEligible(c) || (dir !== "left" && dir !== "right")) return dir;
  const p = _arzChance();
  if (Math.random() < p) { _an("arz_result", { card: c.id, ok: 1, sabir: sultanSabir }); return dir; }
  const other = dir === "left" ? "right" : "left";
  const en = window.LANG === 'en';
  const good = _arzBalance(c[dir + "_effects"]) > _arzBalance(c[other + "_effects"]) + 2;
  const advTxt = (en && c[dir + "_text_en"]) ? c[dir + "_text_en"] : (c[dir + "_text"] || "");
  _arzPending.push({ at: cardsPlayed + 8 + Math.floor(Math.random() * 8), id: c.id, adv: advTxt, good });
  const otherTxt = (en && c[other + "_text_en"]) ? c[other + "_text_en"] : (c[other + "_text"] || "");
  _cagToast(en ? `<b>THE SULTAN OVERRULED YOU</b><span>“${_escHtml(otherTxt)}”</span>`
               : `<b>SULTAN ARZINI DİNLEMEDİ</b><span>“${_escHtml(otherTxt)}”</span>`, 3600);
  try { _nuxChecklistMark("arz"); } catch (e) {}
  _an("arz_result", { card: c.id, ok: 0, sabir: sultanSabir });
  return other;
}
// decide() enjeksiyon bloğunda: vakti gelen sonuçları kuyruğa ekler
function _arzDue() {
  if (!_arzPending.length) return;
  const due = _arzPending.filter(x => cardsPlayed >= x.at);
  if (!due.length) return;
  _arzPending = _arzPending.filter(x => cardsPlayed < x.at);
  due.slice(0, 1).forEach(x => forcedQueue.push(_arzResultCard(x)));
  if (due.length > 1) _arzPending.push(...due.slice(1).map(x => ({ ...x, at: cardsPlayed + 4 })));
}
function _arzResultCard(x) {
  const en = window.LANG === 'en';
  const txt = x.good
    ? (en ? `The Sultan summoned you. “You advised ‘${x.adv}’ and I did not listen. Time has proven you right, Grand Vizier.”`
          : `Sultan seni huzuruna çağırdı: “‘${x.adv}’ demiştin, dinlemedim. Zaman seni haklı çıkardı, Sadrazam.”`)
    : (en ? `The Sultan smiled. “You advised ‘${x.adv}’. Had I listened, we would be worse off. Remember that.”`
          : `Sultan gülümsedi: “‘${x.adv}’ demiştin. Seni dinleseydim daha kötü olurdu. Bunu unutma.”`);
  return { id: "arz_sonuc_" + cardsPlayed, type: "easter", easter_type: "arz_sonuc", character: "1-sultan",
    character_name: en ? "The Sultan" : "Sultan", text: txt,
    button: x.good ? (en ? "AS YOU COMMAND" : "EMRİNİZ OLUR") : (en ? "I SHALL REMEMBER" : "UNUTMAM"),
    stat_effect: () => {
      if (x.good) { sultanSabir = Math.min(100, sultanSabir + 8); stats.saray = Math.min(99, stats.saray + 3); showStatDelta("saray", 3); }
      else sultanSabir = Math.min(100, sultanSabir + 3);
      updateStatUI();
    } };
}
function _cagSave() { return { fav: _favHist, tk: _tahkikLeft, tka: _tahkikAdYear, arz: _arzPending, asir: _asirSave(), rf: _reignFav, sp: _reignSplit }; }
function _cagReset(s) {
  _favHist = (s && Array.isArray(s.fav)) ? s.fav.slice(-FAV_WINDOW) : [];
  _reignFav = { saray: 0, "yeniçeri": 0, ulema: 0, hazine: 0 };
  if (s && s.rf && typeof s.rf === "object") for (const k of Object.keys(_reignFav)) if (typeof s.rf[k] === "number") _reignFav[k] = s.rf[k];
  _tahkikLeft = (s && typeof s.tk === "number") ? s.tk : TAHKIK_PER_YEAR;
  _tahkikAdYear = (s && typeof s.tka === "number") ? s.tka : 0;
  _arzPending = (s && Array.isArray(s.arz)) ? s.arz.filter(x => x && typeof x.at === "number") : [];
  _tahkikCard = null; _tahkikTexts = null;
  _reignSplit = (s && typeof s.sp === "number") ? s.sp : 0;
  _favMark(null);
  _asirReset(s ? s.asir : null);
  if (!s) _asirStartBonus(); // yeni saltanat: önceki dönemlerin tarih düğümü mirası
}

// ── Asırlar: Devletin Kaderi (5 Ekim 2026) ─────────────────────────
// Oyunun temel hedefi. Her sultanın döneminde bir TARİH DÜĞÜMÜ var; oyuncu o yıla hazırlıklı
// ulaşıp düğümü çözerse tarih değişir (ya da tarihteki zafer tekrarlanır). Sonuç kalıcıdır
// (localStorage sadrazam_asirlar) ve sonraki dönemlerin başlangıcını etkiler. Beş düğüm de
// sonuçlanınca "Senin Osmanlın" açılır (menüde DEVLETİN KADERİ).
// YENİ BİR KATMAN: mevcut kart akışına dokunmaz. Kancalar: decide() enjeksiyon bloğunda
// _asirTick(), _advanceYearInner'da _asirYearClose(), getEasterChoices'ta c._choices,
// _cagSave/_cagReset (kayıt + başlangıç mirası), sultan ekranında rozet, menüde #btn-asir.
// Düğüm kartları "easter" tipi özel kartlardır (decide()'dan geçmez: kayırma/arz/ilişki yok).
const ASIR_KEY = "sadrazam_asirlar";
const ASIR_AT_CARD = 10; // düğüm yılının kaçıncı kartında başlar
const ASIR_STAT = { saray: ["Saray", "Palace"], "yeniçeri": ["Ordu", "Army"], ulema: ["Ulema", "Clergy"], hazine: ["Hazine", "Treasury"], sabir: ["Sultan'ın sabrı", "Sultan's patience"] };
const ASIR_KNOTS = [
  { id: "misir", sultan: "yavuz", y: 2, cal: 1517, hist: "win",
    tr: "Mısır Seferi", en: "The Egyptian Campaign",
    intro: ["Sultan Selim haritayı önüne serdi: “Memlük zayıf. İkinci yılın bitmeden Ridaniye'deyiz. Çölü geçecek bir ordu ve onu besleyecek bir hazine istiyorum, Sadrazam.”",
            "Sultan Selim spread the map before you: “The Mamluks are weak. Before your second year ends we will be at Ridaniye. I want an army that can cross the desert and a treasury to feed it, Grand Vizier.”"],
    prep: [["yeniçeri", ">=", 55], ["hazine", ">=", 45], ["sabir", ">=", 35]],
    cards: [
      { ch: "2-yeniceri", t: ["Sina çölü önümüzde, Paşam. Su kafilesi ağır ve yavaş. Onu mu bekleyelim, yoksa hızla mı geçelim?", "The Sinai lies ahead, my Pasha. The water caravan is heavy and slow. Do we wait for it, or cross fast?"],
        a: ["Su kafilesini bekleyin", "Wait for the water caravan", { hazine: -4 }], b: ["Hızla geçin", "Cross fast", { "yeniçeri": -3 }] },
      { ch: "6-kaptan-i-derya", t: ["Donanma İskenderiye'yi denizden sarabilir. Ama o zaman Rodos şövalyeleri arkamızda kalır.", "The fleet can close Alexandria from the sea. But then the Knights of Rhodes are left behind us."],
        a: ["Donanma Mısır'a", "Send the fleet to Egypt", { saray: -3 }], b: ["Donanma Rodos'u gözlesin", "Let the fleet watch Rhodes", { ulema: 2 }] },
    ],
    win: ["Ridaniye'de Memlük ordusu dağıldı. Kutsal emanetler İstanbul'a yola çıktı. Tarih, yazıldığı gibi tekrarlandı.", "The Mamluk army broke at Ridaniye. The sacred relics set out for Istanbul. History repeated itself as written."],
    lose: ["Çöl orduyu yuttu. Kahire Memlük'te kaldı; hilafet bu kez İstanbul'a gelmeyecek.", "The desert swallowed the army. Cairo stayed Mamluk; this time the caliphate will not come to Istanbul."],
    frag: { good: ["Yavuz'un ordusu Kahire'ye girdi; hilafet İstanbul'a taşındı.", "Selim's army entered Cairo; the caliphate moved to Istanbul."],
            bad: ["Mısır hiç alınamadı; hilafet Kahire'de kaldı.", "Egypt was never taken; the caliphate stayed in Cairo."] },
    bonus: { good: ["ulema", 3], bad: ["hazine", -3] } },
  // Y4-B (9 Ekim 2026): Kanuni'nin 2. yıl düğümü — ücretsiz sürümde de yaşanan büyük an. Viyana 4. yılda kalır.
  { id: "belgrad", sultan: "kanuni", y: 2, cal: 1521, hist: "win",
    tr: "Belgrad Seferi", en: "The Belgrade Campaign",
    intro: ["Sultan Süleyman: “Büyük dedem Fatih'in önünde durduğu kapı Belgrad'dır. İkinci yılın bitmeden o kale bizim olacak. Bana diri bir ordu ve dolu bir hazine getir, Sadrazam.”",
            "Sultan Süleyman: “Belgrade is the gate my great-grandfather the Conqueror could not pass. Before your second year ends, that fortress will be ours. Bring me a living army and a full treasury, Grand Vizier.”"],
    prep: [["yeniçeri", ">=", 55], ["hazine", ">=", 45], ["ulema", ">=", 40]],
    cards: [
      { ch: "2-yeniceri", t: ["Sava taştı, Paşam. Köprü kurmak haftalar alır. Bekleyelim mi, yoksa sallarla mı geçelim?", "The Sava has flooded, my Pasha. A bridge will take weeks. Do we wait, or cross on rafts?"],
        a: ["Köprüyü kurun", "Build the bridge", { hazine: -4 }], b: ["Sallarla geçin", "Cross on rafts", { "yeniçeri": -3 }] },
      { ch: "6-kaptan-i-derya", t: ["Kaleye Tuna'dan erzak giriyor. Nehri gemilerle kesersek kuşatma kısalır; ama donanma Akdeniz'den çekilir.", "Supplies reach the fortress by the Danube. If our ships cut the river the siege will be short; but the fleet leaves the Mediterranean."],
        a: ["Nehri kesin", "Cut the river", { saray: -3 }], b: ["Donanma yerinde kalsın", "Keep the fleet where it is", { ulema: 2 }] },
    ],
    win: ["Belgrad ağustosun sonunda teslim oldu. Macaristan'ın kapısı artık açık. Tarih, yazıldığı gibi tekrarlandı.", "Belgrade surrendered at the end of August. The gate to Hungary now stands open. History repeated itself as written."],
    lose: ["Kuşatma güz yağmurlarında dağıldı. Belgrad bu kez Macar'da kaldı.", "The siege broke up in the autumn rains. This time Belgrade stayed Hungarian."],
    frag: { good: ["Belgrad 1521'de alındı; Tuna yolu açıldı.", "Belgrade was taken in 1521; the Danube road opened."],
            bad: ["Belgrad 1521'de alınamadı; Tuna yolu kapalı kaldı.", "Belgrade was not taken in 1521; the Danube road stayed shut."] },
    bonus: { good: ["yeniçeri", 3], bad: ["hazine", -2] } },
  { id: "viyana", sultan: "kanuni", y: 4, cal: 1529, hist: "loss",
    tr: "Viyana Önlerinde", en: "Before Vienna",
    intro: ["Sultan Süleyman: “Mohaç bitti. Dördüncü yılında Viyana surlarının önünde olacağız. Bu kez kış bizi geri çevirmesin, Sadrazam.”",
            "Sultan Süleyman: “Mohács is done. In your fourth year we will stand before the walls of Vienna. This time the winter must not turn us back, Grand Vizier.”"],
    prep: [["yeniçeri", ">=", 60], ["hazine", ">=", 50], ["saray", ">=", 40]],
    cards: [
      { ch: "2-yeniceri", t: ["Yağmur yolları çamura çevirdi, Paşam. Ağır toplar geride kalıyor.", "The rain has turned the roads to mud, my Pasha. The heavy guns are falling behind."],
        a: ["Topları bekleyin", "Wait for the guns", { hazine: -5 }], b: ["Topsuz ilerleyin, lağım kazarız", "Advance without them, we will mine the walls", { "yeniçeri": -3 }] },
      { ch: "4-defterdar", t: ["Kuşatma uzarsa ulufe biter. Askere ganimet sözü mü verelim, yoksa hazineden mi ödeyelim?", "If the siege drags on, the pay runs out. Do we promise the troops plunder, or pay from the treasury?"],
        a: ["Hazineden ödeyin", "Pay from the treasury", { hazine: -6 }], b: ["Ganimet sözü verin", "Promise plunder", { ulema: -3 }] },
    ],
    win: ["Viyana'nın kapıları ekim sonunda açıldı. Habsburg sarayı Prag'a çekildi. Tarih değişti.", "The gates of Vienna opened at the end of October. The Habsburg court withdrew to Prague. History has changed."],
    lose: ["İlk kar düştüğünde kuşatma kaldırıldı. Tarihteki gibi: Viyana bu kez de düşmedi.", "When the first snow fell, the siege was lifted. As in history: Vienna did not fall."],
    frag: { good: ["Viyana 1529'da düştü; Orta Avrupa'nın kapısı açıldı.", "Vienna fell in 1529; the gate to Central Europe opened."],
            bad: ["Viyana 1529'da düşmedi, tıpkı tarihteki gibi.", "Vienna did not fall in 1529, just as in history."] },
    bonus: { good: ["hazine", 4] } },
  { id: "beylerbeyi", sultan: "murad3", y: 4, cal: 1589, hist: "loss",
    tr: "Beylerbeyi Vakası", en: "The Beylerbeyi Incident",
    intro: ["III. Murad: “Hazine sıkışık, Sadrazam. Defterdar ulufeyi ayarı düşük akçeyle ödemeyi öneriyor. Dördüncü yılında ödeme günü gelecek.” Tarihte bu gün, ilk büyük yeniçeri isyanıyla bitti.",
            "Murad III: “The treasury is tight, Grand Vizier. The Treasurer proposes paying the troops in debased coin. Pay day comes in your fourth year.” In history, that day ended in the first great Janissary revolt."],
    prep: [["hazine", ">=", 55], ["yeniçeri", ">=", 45], ["era", "<=", 60]],
    cards: [
      { ch: "4-defterdar", t: ["Kasada eksik var, Paşam. Akçenin gümüşünü azaltırsak ulufe tamam olur.", "The coffers fall short, my Pasha. If we thin the silver in the akçe, the pay will be complete."],
        a: ["Ayarı bozmayın, saray masrafını kısın", "Keep the coin pure, cut palace spending", { saray: -5 }], b: ["Ayarı düşük akçeyi basın", "Mint the debased coin", { hazine: 4 }] },
      { ch: "2-yeniceri", t: ["Ocak, Beylerbeyi Mehmed Paşa'nın kellesini istiyor. Akçeyi o bozdu diyorlar.", "The corps demands the head of Mehmed Pasha, the Beylerbeyi. They say he debased the coin."],
        a: ["Ağalarla bizzat konuşun", "Speak with the officers yourself", { saray: -3 }], b: ["Paşayı teslim edin", "Hand the Pasha over", { "yeniçeri": 4, ulema: -3 }] },
    ],
    win: ["Ulufe tam ayarlı akçeyle ödendi. Kazanlar kalkmadı; Beylerbeyi Vakası tarihe hiç geçmedi. Tarih değişti.", "The troops were paid in pure coin. The cauldrons were never overturned; the Beylerbeyi Incident never entered history. History has changed."],
    lose: ["Ocak saraya yürüdü, Beylerbeyi'nin kellesi istendi. Tarihteki gibi: ilk büyük yeniçeri isyanı yaşandı.", "The corps marched on the palace and took the Beylerbeyi's head. As in history: the first great Janissary revolt broke out."],
    frag: { good: ["1589'da akçe bozulmadı; Ocak saraya hiç yürümedi.", "In 1589 the coin was not debased; the corps never marched on the palace."],
            bad: ["1589'da akçe bozuldu ve ilk büyük yeniçeri isyanı çıktı.", "In 1589 the coin was debased and the first great Janissary revolt broke out."] },
    bonus: { good: ["yeniçeri", 4] } },
  { id: "bagdat", sultan: "murad4", y: 4, cal: 1638, hist: "win",
    tr: "Bağdat", en: "Baghdad",
    intro: ["IV. Murad: “Bağdat on beş yıldır Acem'in elinde. Dördüncü yılında sancağımı surlarına dikeceğim. Gevşeklik görürsem kelleni alırım, Sadrazam.”",
            "Murad IV: “Baghdad has been in Persian hands for fifteen years. In your fourth year I will plant my banner on its walls. If I see slackness, I will have your head, Grand Vizier.”"],
    prep: [["yeniçeri", ">=", 60], ["hazine", ">=", 45], ["sabir", ">=", 40]],
    cards: [
      { ch: "11-sipahi_agasi", t: ["Surlar kalın, Paşam. Gedik açılınca topyekûn mu saldıralım, yoksa kuşatmayı uzatıp şehri aç mı bırakalım?", "The walls are thick, my Pasha. Once a breach opens, do we storm with everything, or prolong the siege and starve the city?"],
        a: ["Gedikten topyekûn hücum", "Storm the breach with everything", { "yeniçeri": -5 }], b: ["Kuşatmayı uzatın", "Prolong the siege", { hazine: -4 }] },
      { ch: "2-yeniceri", t: ["Sultan hücumun önünde bizzat yürümek istiyor, Paşam.", "The Sultan wants to lead the assault himself, my Pasha."],
        a: ["Yanında siz de yürüyün", "March beside him", { ulema: -2 }], b: ["Sultan'ı geride tutmaya çalışın", "Try to keep the Sultan back", { saray: -3 }] },
    ],
    win: ["Bağdat surlarına sancak dikildi. Kasr-ı Şirin'le çizilen sınır iki yüz yıl değişmeyecek. Tarih tekrarlandı.", "The banner rose over the walls of Baghdad. The border drawn at Qasr-e Shirin will hold for two hundred years. History repeated itself."],
    lose: ["Hücum geri püskürtüldü; Bağdat Safevi'de kaldı. Doğu sınırı yıllarca kan kaybedecek.", "The assault was thrown back; Baghdad stayed Safavid. The eastern border will bleed for years."],
    frag: { good: ["Bağdat 1638'de geri alındı; doğu sınırı iki asır sustu.", "Baghdad was retaken in 1638; the eastern border fell silent for two centuries."],
            bad: ["Bağdat 1638'de alınamadı; doğu sınırı kanamaya devam etti.", "Baghdad was not taken in 1638; the eastern border kept bleeding."] },
    bonus: { good: ["saray", 3], bad: ["yeniçeri", -3] } },
  { id: "patrona", sultan: "ahmed3", y: 4, cal: 1730, hist: "loss",
    tr: "Patrona Halil", en: "Patrona Halil",
    intro: ["III. Ahmed: “Saadabad'da lale şenlikleri sürsün, Sadrazam.” Çarşıda bir hamam tellağının adı dolaşıyor: Patrona Halil. Tarihte bu isyan, Lale Devri'nin sadrazamının canına mal oldu.",
            "Ahmed III: “Let the tulip feasts at Saadabad go on, Grand Vizier.” In the bazaar a bathhouse attendant's name is going around: Patrona Halil. In history this revolt cost the Tulip Era's Grand Vizier his life."],
    prep: [["era", "<", 50], ["yeniçeri", ">=", 45], ["hazine", ">=", 40]],
    cards: [
      { ch: "patrona-halil", t: ["Çarşı kapandı, Paşam. Patrona Halil ve adamları Bayezid Meydanı'nda toplanıyor.", "The bazaar has shut, my Pasha. Patrona Halil and his men are gathering in Bayezid Square."],
        a: ["Şenlikleri durdurun, esnafın vergisini indirin", "Stop the feasts, lower the guilds' taxes", { saray: -6 }], b: ["Bostancıları gönderin", "Send the palace guards", { "yeniçeri": -3 }] },
      { ch: "2-yeniceri", t: ["Ocağın bir kısmı isyancılara katılmak üzere. Ulufelerini hemen ödersek dururlar.", "Part of the corps is about to join the rebels. If we pay them now, they will stay."],
        a: ["Ulufeyi hemen ödeyin", "Pay them at once", { hazine: -6 }], b: ["Elebaşılara af çıkarın", "Pardon the ringleaders", { ulema: -3 }] },
    ],
    win: ["Patrona Halil'in kalabalığı dağıldı, Lale Devri sürdü. Matbaa susmadı; Lale Devri'nin sadrazamı yatağında öldü. Tarih değişti.", "Patrona Halil's crowd dispersed and the Tulip Era went on. The printing press was not silenced; the Tulip Era's Grand Vizier died in his bed. History has changed."],
    lose: ["İsyancılar sadrazamın kellesini istedi. Sultan seni bu kez feda etmedi, ama Lale Devri tarihteki gibi bitti.", "The rebels demanded the Grand Vizier's head. This time the Sultan did not sacrifice you, but the Tulip Era ended as in history."],
    frag: { good: ["1730'da Patrona isyanı bastırıldı; Lale Devri ve matbaa sürdü.", "In 1730 the Patrona revolt was put down; the Tulip Era and the press went on."],
            bad: ["1730'da Lale Devri, tarihteki gibi Patrona Halil'le bitti.", "In 1730 the Tulip Era ended with Patrona Halil, as in history."] },
    bonus: {} },
  // ── D-A (8 Ekim 2026): her sultanın İKİNCİ düğümü — ilki iyi bitmeden gelmez, 6. yılda ──
  { id: "tersane", sultan: "yavuz", y: 6, cal: 1519, hist: "loss", n: 2,
    tr: "Haliç Tersanesi", en: "The Golden Horn Arsenal",
    intro: ["Sultan Selim tersaneyi gezdi: “Doğu da güney de bizim. Sıra denizde. Altıncı yılında Rodos'un önünde yüz kadırga görmek istiyorum, Sadrazam.”",
            "Sultan Selim walked through the arsenal: “The east and the south are ours. Now the sea. In your sixth year I want a hundred galleys before Rhodes, Grand Vizier.”"],
    prep: [["hazine", ">=", 60], ["saray", ">=", 45], ["sabir", ">=", 40]],
    cards: [
      { ch: "tersaneemini", t: ["Kereste Kocaeli ormanlarından gelecek, Paşam. Ya köylüyü angaryaya koşarız ya da kerestenin parasını öderiz.", "The timber will come from the forests of Kocaeli, my Pasha. Either we press the villagers into labour, or we pay for the wood."],
        a: ["Kerestenin parasını ödeyin", "Pay for the timber", { hazine: -4 }], b: ["Angaryaya koşun", "Use forced labour", { ulema: -3 }] },
      { ch: "6-kaptan-i-derya", t: ["Kadırgalar hazır ama kürekçi eksik. Mevsimi bekleyip tayfayı mı tamamlayalım, yoksa eksik tayfayla mı açılalım?", "The galleys are ready but short of oarsmen. Do we wait for the season and fill the crews, or sail short-handed?"],
        a: ["Mevsimi bekleyin, tayfayı tamamlayın", "Wait and fill the crews", { saray: -3 }], b: ["Eksik tayfayla açılın", "Sail short-handed", { "yeniçeri": -3 }] },
    ],
    win: ["Yüz kadırga Rodos'u kuşattı; şövalyeler adayı Sultan Selim'e bıraktı. Tarih değişti: Rodos üç yıl erken düştü.", "A hundred galleys besieged Rhodes; the Knights surrendered the island to Sultan Selim. History has changed: Rhodes fell three years early."],
    lose: ["Tersane bitmeden Sultan Selim'in ömrü bitti. Tarihteki gibi: Rodos'u oğlu alacak.", "Sultan Selim's life ended before the arsenal was finished. As in history: his son will take Rhodes."],
    frag: { good: ["Rodos 1519'da Yavuz'un donanmasına düştü.", "Rhodes fell to Selim's fleet in 1519."],
            bad: ["Rodos, tarihteki gibi, Yavuz'dan sonra alındı.", "Rhodes, as in history, was taken only after Selim."] },
    bonus: { good: ["hazine", 3] } },
  { id: "preveze", sultan: "kanuni", y: 6, cal: 1538, hist: "win", n: 2,
    tr: "Preveze", en: "Preveza",
    intro: ["Sultan Süleyman: “Papa, Venedik ve İmparator aynı donanmada birleşti. Barbaros'u Preveze'ye gönderiyorum. Altıncı yılında Akdeniz ya bizim olacak ya onların, Sadrazam.”",
            "Sultan Süleyman: “The Pope, Venice and the Emperor have joined in one fleet. I am sending Barbarossa to Preveza. In your sixth year the Mediterranean will be either ours or theirs, Grand Vizier.”"],
    prep: [["hazine", ">=", 55], ["yeniçeri", ">=", 45], ["sabir", ">=", 40]],
    cards: [
      { ch: "barbaros-hayreddin", t: ["Paşam, Andrea Doria'nın gemileri bizimkinin iki katı. Ya bana tam yetki verirsiniz ya da savaş kurulu her hamlemi tartar.", "My Pasha, Andrea Doria's ships outnumber ours two to one. Either you give me full command, or a war council weighs my every move."],
        a: ["Barbaros'a tam yetki", "Full command to Barbarossa", { saray: -3 }], b: ["Savaş kurulu karar versin", "Let the war council decide", { "yeniçeri": -2 }] },
      { ch: "6-kaptan-i-derya", t: ["Düşman açıkta bekliyor. Körfezin dar ağzını tutup onları üstümüze mi çekelim, yoksa açığa çıkıp mı vuralım?", "The enemy waits in open water. Do we hold the narrow mouth of the gulf and draw them in, or sail out and strike?"],
        a: ["Körfezi tutun, bekleyin", "Hold the gulf and wait", { hazine: -3 }], b: ["Açık denize çıkın", "Sail out to open sea", { "yeniçeri": -4 }] },
    ],
    win: ["Andrea Doria'nın donanması gece karanlığında çekildi. Akdeniz otuz yıl Osmanlı gölü olacak. Tarih tekrarlandı.", "Andrea Doria's fleet slipped away in the night. The Mediterranean will be an Ottoman lake for thirty years. History repeated itself."],
    lose: ["Haçlı donanması körfezi kapattı; Barbaros İstanbul'a eli boş döndü. Akdeniz ikiye bölündü.", "The Holy League closed the gulf; Barbarossa returned to Istanbul empty-handed. The Mediterranean was split in two."],
    frag: { good: ["Preveze 1538'de kazanıldı; Akdeniz Osmanlı gölü oldu.", "Preveza was won in 1538; the Mediterranean became an Ottoman lake."],
            bad: ["Preveze 1538'de kaybedildi; Akdeniz Haçlı donanmasının elinde kaldı.", "Preveza was lost in 1538; the Mediterranean stayed in the Holy League's hands."] },
    bonus: { good: ["hazine", 3], bad: ["saray", -3] } },
  { id: "ferhat", sultan: "murad3", y: 6, cal: 1590, hist: "win", n: 2,
    tr: "Ferhat Paşa Barışı", en: "The Peace of Ferhad Pasha",
    intro: ["Sultan Murad: “On iki yıldır Safevi'yle savaştayız, Sadrazam. Altıncı yılında elçileri İstanbul'a gelecek. Tebriz'i ve Kafkasya'yı masada da kazanmalıyız.”",
            "Sultan Murad: “For twelve years we have been at war with the Safavids, Grand Vizier. In your sixth year their envoys come to Istanbul. We must win Tabriz and the Caucasus at the table too.”"],
    prep: [["yeniçeri", ">=", 55], ["hazine", ">=", 50], ["era", "<=", 55]],
    cards: [
      { ch: "safevi-elcisi", t: ["Şah'ın elçisi Tebriz'i bırakmaya razı, ama Gence'yi istiyor. Gence'yi verirseniz imza bu akşam atılır.", "The Shah's envoy agrees to give up Tabriz but asks for Ganja. Grant him Ganja and the treaty is signed tonight."],
        a: ["Gence de bizde kalsın, sabredin", "Keep Ganja too, be patient", { saray: -3 }], b: ["Gence'yi verin, imzalayın", "Give Ganja, sign now", { "yeniçeri": -3 }] },
      { ch: "2-yeniceri", t: ["Serhat askerleri ulufe bekliyor, Paşam. Barış imzalanmadan önce ödersek ordu sınırda kalır; sonra ödersek yükü hafifler.", "The frontier troops await their pay, my Pasha. Pay before the peace and the army stays on the border; pay after and the burden is lighter."],
        a: ["Ulufeyi şimdi ödeyin", "Pay them now", { hazine: -4 }], b: ["Barıştan sonra ödeyin", "Pay after the peace", { "yeniçeri": -3 }] },
    ],
    win: ["Safevi elçisi Tebriz'in anahtarlarını teslim etti. Kafkasya'dan Hazar'a kadar sınır Osmanlı'nın. Tarih tekrarlandı.", "The Safavid envoy surrendered the keys of Tabriz. From the Caucasus to the Caspian, the border is Ottoman. History repeated itself."],
    lose: ["Elçiler masadan kalktı; on iki yıllık savaşın kazancı yarım kaldı. Tebriz yeniden Şah'ın oldu.", "The envoys rose from the table; twelve years of war were left half-won. Tabriz went back to the Shah."],
    frag: { good: ["1590'da Ferhat Paşa Barışı'yla Tebriz ve Kafkasya Osmanlı'ya geçti.", "In 1590 the Peace of Ferhad Pasha brought Tabriz and the Caucasus to the Ottomans."],
            bad: ["1590'da barış masası çöktü; Tebriz Şah'ta kaldı.", "In 1590 the peace talks collapsed; Tabriz stayed with the Shah."] },
    bonus: { good: ["yeniçeri", 3] } },
  { id: "revan", sultan: "murad4", y: 6, cal: 1635, hist: "win", n: 2,
    tr: "Revan", en: "Yerevan",
    intro: ["Sultan Murad zırhını kuşandı: “Revan'ı bizzat alacağım, Sadrazam. Altıncı yılında ordu Erzurum'dan yola çıkacak; arkamda ne isyan ne ihanet istiyorum.”",
            "Sultan Murad buckled on his armour: “I will take Yerevan myself, Grand Vizier. In your sixth year the army marches from Erzurum; I want neither revolt nor treason behind me.”"],
    prep: [["yeniçeri", ">=", 55], ["hazine", ">=", 45], ["era", ">=", 40]],
    cards: [
      { ch: "2-yeniceri", t: ["Kale sağlam, Paşam. Lağımcıları surların altına mı salalım, yoksa hemen hücuma mı kalkalım?", "The fortress is strong, my Pasha. Do we send the sappers under the walls, or storm it at once?"],
        a: ["Lağımcıları çalıştırın", "Set the sappers to work", { hazine: -3 }], b: ["Hemen hücum", "Storm it now", { "yeniçeri": -5 }] },
      { ch: "safevi-elcisi", t: ["Kale komutanı Emirgûne Han eman istiyor: kaleyi teslim edecek, karşılığında canını ve malını istiyor.", "The commander Emir Güne Khan asks for quarter: he will surrender the fortress in exchange for his life and property."],
        a: ["Eman verin", "Grant him quarter", { ulema: -2 }], b: ["Kılıçtan geçirin", "Put them to the sword", { saray: -3 }] },
    ],
    win: ["Revan kalesi teslim oldu; Emirgûne Han Sultan'ın yanında İstanbul'a geldi, Boğaz'daki köşkü ona verildi. Tarih tekrarlandı.", "Yerevan surrendered; Emir Güne Khan came to Istanbul at the Sultan's side and was given a mansion on the Bosphorus. History repeated itself."],
    lose: ["Hücum surlarda kırıldı; ordu kışın Erzurum'a geri çekildi.", "The assault broke on the walls; the army fell back to Erzurum for the winter."],
    frag: { good: ["Revan 1635'te alındı; Emirgûne Han Boğaz'a adını verdi.", "Yerevan was taken in 1635; Emir Güne Khan gave his name to a Bosphorus shore."],
            bad: ["Revan 1635'te alınamadı.", "Yerevan was not taken in 1635."] },
    bonus: { good: ["yeniçeri", 3] } },
  { id: "prut", sultan: "ahmed3", y: 6, cal: 1711, hist: "win", n: 2,
    tr: "Prut", en: "The Pruth",
    intro: ["Sultan Ahmed: “Çar Petro, İsveç kralını kovalarken topraklarımıza girdi. Altıncı yılında ordumuz Prut kıyısında olacak, Sadrazam. Çar ya elimize düşer ya elimizden kaçar.”",
            "Sultan Ahmed: “Tsar Peter entered our lands chasing the King of Sweden. In your sixth year our army will be on the Pruth, Grand Vizier. The Tsar will either fall into our hands or slip through them.”"],
    prep: [["yeniçeri", ">=", 50], ["hazine", ">=", 50], ["era", "<=", 40]],
    cards: [
      { ch: "11-sipahi_agasi", t: ["Çar'ın ordusu bataklıkla nehir arasında sıkıştı, Paşam. Kuşatıp aç mı bırakalım, yoksa saldırıp kanla mı bitirelim?", "The Tsar's army is trapped between the marsh and the river, my Pasha. Do we besiege and starve them, or attack and end it in blood?"],
        a: ["Kuşatın, bekleyin", "Besiege and wait", { hazine: -3 }], b: ["Saldırın", "Attack", { "yeniçeri": -5 }] },
      { ch: "moskova-elci-basi", t: ["Çar barış istiyor: Azak'ı geri verecek, Karadeniz kalelerini yıkacak. Karşılığında ordusunun çekilip gitmesine izin istiyor.", "The Tsar sues for peace: he will return Azov and raze his Black Sea forts, if his army may withdraw."],
        a: ["Azak'ı alın, barışı imzalayın", "Take Azov, sign the peace", { saray: -2 }], b: ["Daha ağır şart koyun", "Demand harsher terms", { hazine: -3 }] },
    ],
    win: ["Prut'ta Çar Petro'nun ordusu kuşatıldı; Azak geri alındı, Rus donanması Karadeniz'den çekildi. Tarih tekrarlandı.", "On the Pruth Tsar Peter's army was encircled; Azov was retaken and the Russian fleet left the Black Sea. History repeated itself."],
    lose: ["Çar'ın ordusu kuşatmayı yarıp kaçtı; Azak Rus'ta kaldı.", "The Tsar's army broke the encirclement and escaped; Azov stayed Russian."],
    frag: { good: ["1711'de Prut'ta Çar kuşatıldı, Azak geri alındı.", "In 1711 the Tsar was encircled on the Pruth and Azov was retaken."],
            bad: ["1711'de Prut'ta Çar kaçtı; Azak Rus'ta kaldı.", "In 1711 the Tsar escaped on the Pruth; Azov stayed Russian."] },
    bonus: { good: ["saray", 3] } },
];
// Sultanların tarih sırası (başlangıç mirası için). D-A sonrası her sultanın iki düğümü var.
const ASIR_SULTANS = ["yavuz", "kanuni", "murad3", "murad4", "ahmed3"];
const ASIR_ORDER = ASIR_SULTANS;
let _asirRun = null; // { k, intro, started, stage, prep, score, done }

function _asirGet() { try { const d = JSON.parse(localStorage.getItem(ASIR_KEY) || "{}"); return (d && typeof d === "object") ? { knots: d.knots || {}, finalSeen: !!d.finalSeen } : { knots: {}, finalSeen: false }; } catch (e) { return { knots: {}, finalSeen: false }; } }
function _asirSet(d) { try { localStorage.setItem(ASIR_KEY, JSON.stringify(d)); } catch (e) {} }
function _asirGood(r) { return r === "kept" || r === "changed"; }
// D-A: sultanın düğümleri (ilki eski düğüm). Sıradaki = iyi bitmemiş ilk düğüm; hepsi iyiyse sonuncusu.
function _asirKnotsFor(sultanId) { return ASIR_KNOTS.filter(k => k.sultan === sultanId); }
function _asirKnotFor(sultanId) {
  const ks = _asirKnotsFor(sultanId), d = _asirGet().knots;
  return ks.find(k => !(d[k.id] && _asirGood(d[k.id].r))) || ks[ks.length - 1] || null;
}
// Bu saltanatta oynanacak düğüm: çözülmemiş ya da kötü bitmiş (yeniden denenebilir)
function _asirActiveKnot() {
  if (!selectedSultan || isPasaMode) return null;
  const k = _asirKnotFor(selectedSultan.id); if (!k) return null;
  const r = _asirGet().knots[k.id];
  return (r && _asirGood(r.r)) ? null : k;
}
function _asirVal(key) {
  if (key === "sabir") return Math.round(sultanSabir);
  if (key === "era") return Math.round((_eraState && _eraState.m) || 0);
  return Math.round(stats[key] ?? 0);
}
function _asirCondOk(c) { const v = _asirVal(c[0]); return c[1] === ">=" ? v >= c[2] : c[1] === "<=" ? v <= c[2] : v < c[2]; }
// R2-B (8 Ekim 2026): "Hazine 50/≥55 ✗" yerine düz dil: "Hazine 50 → en az 55 ✗"; kartta simgeli çipler
function _asirCondName(c, en) {
  const def = _eraDef && _eraDef();
  const nm = c[0] === "era" ? ((def && def.meter) ? (en ? def.meter[1] : def.meter[0]) : (en ? "Era meter" : "Dönem göstergesi")) : ASIR_STAT[c[0]][en ? 1 : 0];
  return c[0] === "era" ? nm.charAt(0) + nm.slice(1).toLocaleLowerCase(en ? "en" : "tr") : nm;
}
function _asirCondGoal(c, en) { return (c[1] === ">=" ? (en ? "min " : "en az ") : (en ? "max " : "en çok ")) + (c[1] === "<" ? c[2] - 1 : c[2]); }
function _asirCondLabel(c, en) { return `${_asirCondName(c, en)} ${_asirVal(c[0])} → ${_asirCondGoal(c, en)} ${_asirCondOk(c) ? "✓" : "✗"}`; }
const _ASIR_ICON = { saray: "icon-saray", "yeniçeri": "icon-ordu", ulema: "icon-ulema", hazine: "icon-hazine" };
function _asirPrepChips(k, en) {
  return `<div class="pc-row">${k.prep.map(c => { const ok = _asirCondOk(c), ic = _ASIR_ICON[c[0]];
    return `<span class="pc ${ok ? "y" : "n"}">${ic ? `<img src="assets/icons/${ic}.png" alt="">` : `<i class="pc-dot">◈</i>`}<span>${_asirCondName(c, en)} <b>${_asirVal(c[0])}</b> → ${_asirCondGoal(c, en)}</span><em>${ok ? "✓" : "✗"}</em></span>`; }).join("")}</div>`;
}
function _asirPrepLine(k, en) { return k.prep.map(c => _asirCondLabel(c, en)).join(" · "); }

// Kayıt (kayıt dosyasına _cagSave içinden yazılır)
function _asirSave() { return _asirRun; }
function _asirReset(saved) {
  if (saved && typeof saved === "object" && saved.k) { _asirRun = saved; return; }
  const k = _asirActiveKnot();
  _asirRun = k ? { k: k.id, intro: false, started: false, stage: 0, prep: 0, score: 0, done: false } : null;
}
// Göreve başlarken önceki dönemlerin sonuçlarından gelen miras (yalnız sonraki dönemlere)
function _asirStartBonus() {
  if (!selectedSultan || isPasaMode) return;
  const idx = ASIR_SULTANS.indexOf(selectedSultan.id); if (idx <= 0) return;
  const d = _asirGet();
  for (const k of ASIR_KNOTS.filter(x => ASIR_SULTANS.indexOf(x.sultan) < idx)) {
    const r = d.knots[k.id]; if (!r) continue;
    const b = _asirGood(r.r) ? k.bonus.good : k.bonus.bad;
    if (b && stats[b[0]] !== undefined) stats[b[0]] = Math.max(10, Math.min(90, stats[b[0]] + b[1]));
  }
}

function _asirCard(k, idx) {
  const en = window.LANG === 'en', L = (p) => en ? p[1] : p[0];
  const base = { type: "easter", easter_type: "asir", _asir: idx, id: `asir_${k.id}_${idx}_${cardsPlayed}`, stat_effect: null };
  if (idx === "intro") return { ...base, character: "1-sultan", character_name: (en ? "Knot of History · " : "Tarih Düğümü · ") + `${L([k.tr, k.en])} ${k.cal}`,
    text: L(k.intro), _chipsHead: en ? "PREPARE" : "HAZIRLIK", _chips: _asirPrepChips(k, en),
    button: en ? "AS YOU COMMAND" : "BAŞ ÜSTÜNE", stat_effect: () => { if (_asirRun) _asirRun.intro = true; } };
  if (idx === 0) return { ...base, character: "1-sultan", character_name: `${L([k.tr, k.en])} · ${k.cal}`,
    text: en ? "The hour has come. Two decisions remain." : "Vakit geldi. Geriye iki karar kaldı.", _chipsHead: en ? "YOUR PREPARATION" : "HAZIRLIĞIN", _chips: _asirPrepChips(k, en),
    button: en ? "TO THE FIELD" : "SEFERE", stat_effect: () => {
      if (!_asirRun) return; _asirRun.prep = k.prep.filter(_asirCondOk).length; _asirRun.stage = 1; forcedQueue.unshift(_asirCard(k, 1)); } };
  if (idx === 1 || idx === 2) {
    const cd = k.cards[idx - 1];
    const pick = (good, fx) => () => { if (!_asirRun) return; if (good) _asirRun.score++; _asirRun.stage = idx + 1; forcedQueue.unshift(_asirCard(k, idx + 1)); };
    return { ...base, character: cd.ch, character_name: `${L([k.tr, k.en])} · ${k.cal}`, text: L(cd.t), button: "",
      _choices: (() => { const ch = [_easterChoice(cd.a[0], cd.a[1], { fx: cd.a[2], run: pick(true) }), _easterChoice(cd.b[0], cd.b[1], { fx: cd.b[2], run: pick(false) })];
        return Math.random() < 0.5 ? ch : ch.reverse(); })() }; // D-A: doğru seçenek hep solda olmasın
  }
  // idx 3: sonuç
  const total = (_asirRun ? _asirRun.prep + _asirRun.score : 0);
  const ok = total >= 4 || (total === 3 && Math.random() < 0.5);
  const res = ok ? (k.hist === "win" ? "kept" : "changed") : (k.hist === "win" ? "lost" : "history");
  const tail = en ? ` (Preparation ${_asirRun ? _asirRun.prep : 0}/3 · decisions ${_asirRun ? _asirRun.score : 0}/2)` : ` (Hazırlık ${_asirRun ? _asirRun.prep : 0}/3 · kararlar ${_asirRun ? _asirRun.score : 0}/2)`;
  return { ...base, character: "1-sultan", character_name: `${L([k.tr, k.en])} · ${k.cal}`, text: L(ok ? k.win : k.lose) + tail,
    button: ok ? (en ? "HISTORY IS WRITTEN" : "TARİH YAZILDI") : (en ? "SO BE IT" : "KADER BÖYLEYMİŞ"),
    stat_effect: () => {
      if (ok) { sultanSabir = Math.min(100, sultanSabir + 10); stats.saray = Math.min(95, stats.saray + 5); showStatDelta("saray", 5); }
      else { sultanSabir = Math.max(5, sultanSabir - 8); }
      updateStatUI();
      const d = _asirGet(); const prev = d.knots[k.id];
      d.knots[k.id] = { r: res, n: ((prev && prev.n) || 0) + 1 }; _asirSet(d);
      if (_asirRun) { _asirRun.stage = 4; _asirRun.done = true; }
      _an("asir", { knot: k.id, result: res, prep: _asirRun ? _asirRun.prep : 0, score: _asirRun ? _asirRun.score : 0, year });
      _asirMenuLabel();
      const n = ASIR_KNOTS.filter(x => d.knots[x.id]).length;
      if (n === ASIR_KNOTS.length) showItemToast(en ? `All ${ASIR_KNOTS.length} knots of history are tied. Read “Your Ottoman Empire” in the menu.` : `${ASIR_KNOTS.length} düğümün hepsi bağlandı. “Senin Osmanlın” menüde seni bekliyor.`);
    } };
}
function _asirQueued() { return forcedQueue.some(c => c && c.easter_type === "asir") || (currentCard && currentCard.easter_type === "asir"); }
// decide() enjeksiyon bloğunda çağrılır
function _asirTick() {
  if (!_asirRun || _asirRun.done || isPasaMode) return;
  const k = ASIR_KNOTS.find(x => x.id === _asirRun.k); if (!k) return;
  if (_asirQueued()) return;
  // kayıttan dönüşte yarım kalan düğüm sahnesi kaldığı yerden sürer (kuyruk kayda yalnız kimlikle yazılır)
  if (_asirRun.started) { if (_asirRun.stage < 4) forcedQueue.unshift(_asirCard(k, _asirRun.stage)); return; }
  if (!_asirRun.intro && cardsPlayed >= 2 && !_nuxLock("asir") && year <= k.y) { forcedQueue.push(_asirCard(k, "intro")); return; }
  if (year === k.y && (cardsPlayed % CARDS_PER_YEAR) >= ASIR_AT_CARD) { _asirRun.started = true; _asirRun.intro = true; forcedQueue.unshift(_asirCard(k, 0)); }
}
// Yıl Sonu ekranına hazırlık satırı
function _asirYearClose() {
  if (!_asirRun || _asirRun.done || isPasaMode || !_ysCur) return;
  const k = ASIR_KNOTS.find(x => x.id === _asirRun.k); if (!k || year >= k.y) return;
  const en = window.LANG === 'en', left = k.y - year;
  _ysCur.stations.push(en ? `${k.en} ${k.cal} · ${left} year${left > 1 ? "s" : ""} left · ${_asirPrepLine(k, true)}`
                          : `${k.tr} ${k.cal} · ${left} yıl kaldı · ${_asirPrepLine(k, false)}`);
}
function _asirBadge(sultanId) {
  const k = _asirKnotFor(sultanId); if (!k) return "";
  const en = window.LANG === 'en', r = _asirGet().knots[k.id];
  const st = !r ? (en ? "unresolved" : "çözülmedi") : ({ kept: en ? "history repeated ✓" : "tarih tekrarlandı ✓", changed: en ? "history changed ✓" : "tarih değişti ✓",
    lost: en ? "lost · retry" : "kaybedildi · yeniden dene", history: en ? "as in history · retry" : "tarihteki gibi · yeniden dene" })[r.r];
  return `<div class="sc-knot">${en ? "Knot" : "Düğüm"}: ${en ? k.en : k.tr} ${k.cal} · ${st}</div>`;
}
function _asirMenuLabel() {
  const b = document.getElementById("btn-asir"); if (!b) return;
  const n = ASIR_KNOTS.filter(x => _asirGet().knots[x.id]).length, en = window.LANG === 'en';
  // G1-A1: ad kutuda sabit (data-i18n), sayaç ayrı rozette
  const c = b.querySelector(".asir-cnt"); if (c) { c.textContent = `${n} / ${ASIR_KNOTS.length}`; c.classList.toggle("z", n === 0); }
}
function showAsirlar() {
  if (document.getElementById("asir-overlay")) return;
  const en = window.LANG === 'en', d = _asirGet(), L = (p) => en ? p[1] : p[0];
  const sname = (id) => { const s = SULTANS.find(x => x.id === id); const e = (en && window.EN_SULTANS && window.EN_SULTANS[id]) || {}; return e.name || (s ? s.name : id); };
  const stTxt = { kept: en ? "History repeated" : "Tarih tekrarlandı", changed: en ? "History changed" : "Tarih değişti", lost: en ? "Lost" : "Kaybedildi", history: en ? "As in history" : "Tarihteki gibi" };
  const rows = ASIR_KNOTS.slice().sort((a, b) => a.cal - b.cal).map(k => {
    const r = d.knots[k.id];
    const cls = !r ? "open" : _asirGood(r.r) ? "good" : "bad";
    const cond = k.prep.map(c => { const def = ERA_DEFS[k.sultan]; const em = def && def.meter ? L(def.meter) : "?"; const nm = c[0] === "era" ? em.charAt(0) + em.slice(1).toLocaleLowerCase(en ? "en" : "tr") : ASIR_STAT[c[0]][en ? 1 : 0]; return `${nm} ${_asirCondGoal(c, en)}`; }).join(" · ");
    return `<div class="as-row ${cls}"><div class="as-yr">${k.cal}</div><div class="as-body"><b>${L([k.tr, k.en])}</b><span class="as-who">${sname(k.sultan)} · ${en ? `year ${k.y}` : `${k.y}. yıl`}${k.y <= FREE_YEAR_LIMIT ? (en ? " · free" : " · ücretsiz") : ""}</span>
      <span class="as-st">${r ? stTxt[r.r] : (en ? "Unresolved" : "Çözülmedi")}</span><span class="as-cond">${en ? "Prepare" : "Hazırlık"}: ${cond}</span></div></div>`;
  }).join("");
  const n = ASIR_KNOTS.filter(k => d.knots[k.id]).length;
  let fin = "";
  if (n === ASIR_KNOTS.length) {
    const good = ASIR_KNOTS.filter(k => _asirGood(d.knots[k.id].r)).length;
    const verdict = good === ASIR_KNOTS.length ? (en ? "You lifted the Sublime State above its history." : "Devlet-i Aliyye'yi tarihinin üstüne çıkardın.")
      : good >= Math.ceil(ASIR_KNOTS.length * 0.6) ? (en ? "You bent history, but did not break it." : "Tarihi büktün, ama kırmadın.")
      : (en ? "In your hands too, history walked its known road." : "Tarih, senin elinde de bildiği yoldan yürüdü.");
    fin = `<div class="as-final"><div class="as-ft">${en ? "YOUR OTTOMAN EMPIRE" : "SENİN OSMANLIN"}</div>${ASIR_KNOTS.slice().sort((a, b) => a.cal - b.cal).map(k => `<p>${L(_asirGood(d.knots[k.id].r) ? k.frag.good : k.frag.bad)}</p>`).join("")}<p class="as-verdict">${verdict}</p>
      <p class="as-note">${en ? "A knot that ended badly can be played again with its Sultan." : "Kötü biten bir düğüm, o sultanla yeniden oynanabilir."}</p></div>`;
  }
  const el = document.createElement("div"); el.id = "asir-overlay";
  el.innerHTML = `<div id="asir-panel"><div class="as-kicker">${en ? "THE MAIN GOAL" : "ASIL HEDEF"}</div><div class="as-title">${en ? "FATE OF THE EMPIRE" : "DEVLETİN KADERİ"}</div>
    <p class="as-lead">${en ? "Every Sultan's reign hides knots of history; the next opens once the one before ends well. Reach the year prepared and decide well: change what was lost, repeat what was won." : "Her sultanın saltanatında tarih düğümleri var; sıradaki, bir öncekisi iyi bitince açılır. O yıla hazırlıklı ulaş, doğru karar ver: kaybedileni değiştir, kazanılanı tekrarla."}</p>
    <div class="as-sub">${n}/${ASIR_KNOTS.length}</div>${rows}${fin}<button class="as-close" type="button">${en ? "Close" : "Kapat"}</button></div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("visible"));
  el.querySelector(".as-close").onclick = () => { el.classList.remove("visible"); setTimeout(() => el.remove(), 220); };
  if (n === ASIR_KNOTS.length && !d.finalSeen) { d.finalSeen = true; _asirSet(d); }
}
document.getElementById("btn-asir")?.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); showAsirlar(); });
_asirMenuLabel();
try { const _st = document.querySelector("#card-stamp i"); if (_st) _st.textContent = window.LANG === 'en' ? "RESULT" : "SONUÇ"; } catch (e) {}

// ── Karar ─────────────────────────────────────────────────────────
let _cardShownAt = 0;
function decide(dir) {
  // Çaylaklık (talim.js): talimdeki kararlar gerçek oyunun HİÇBİR koduna dokunmaz (kayıt, sayaç, başarım, ölçüm yok)
  if (window.Talim && window.Talim.active) { window.Talim.decide(dir); return; }
  if (!currentCard) return;
  try { _fxArm(); } catch (e) {} // FX-B: kararın getirdiği değişim barda önce taralı dilim olarak görünsün
  try { _nux5Once("sadrazam_nux5_card", window.LANG === 'en' ? "YOUR FIRST DECISION · The Divan is listening" : "İLK KARARIN · Divan seni dinliyor"); } catch (e) {}
  _collapseCriticalOffer(); // K-A: oyuncu karar verdi — teklif rozet olarak bekler
  const _advisedDir = dir;
  dir = _arzResolve(currentCard, dir); // Arz: Sultan tavsiyeni reddederse öbür seçenek uygulanır
  if (!currentCard.type && currentCard.left_effects) {
    try { window.Analytics?.card({ card: currentCard.id, dir: _advisedDir, applied: dir,
      ms: _cardShownAt ? Math.min(600000, Date.now() - _cardShownAt) : 0, tahkik: _tahkikCard === currentCard ? 1 : 0, year }); } catch (e) {}
  }
  _setLastDecision(currentCard, dir);
  try { if (window.OtekiOda) OtekiOda.onDecide(currentCard, dir); } catch (e) {} // Öteki Oda: tuzak bozuldu mu
  try { if (window.Donem) Donem.onDecide(currentCard, dir); } catch (e) {} // DP-F: bölüm tamamlandı

  // Altın Toz avantajı (13 Kasım 2026): normal karar kartlarında küçük ihtimalle (%4.5) +1 akçe.
  if (_tozOn() && !currentCard.type && currentCard.left_effects && Math.random() < 0.045) {
    addAkce(1); updateAkceUI();
    try { _notify(window.LANG === 'en' ? "Gold dust settles into a coin · +1 akce" : "Altın toz bir akçeye dönüştü · +1 akçe", 2200, "info"); } catch (e) {}
  }

  // Padişah bizzat ziyaret — sağ = kabul, sol = ölüm
  if (currentCard.type === "padisah_ziyaret") {
    const btn = document.getElementById("easter-action-btn");
    if (btn) btn.classList.add("hidden");
    if (dir === "right") {
      sultanSabir = Math.min(100, sultanSabir + 5);
      cardsPlayed++;
      advanceHicriMonth();
      if (cardsPlayed % CARDS_PER_YEAR === 0) advanceYear();
      if (!isGameOver && !isPaywalled) { saveGameState(); setTimeout(dealNext, 200); }
    } else {
      deathCharacterKey = "1-sultan";
      const rageOvl = document.createElement("div");
      rageOvl.style.cssText = "position:fixed;inset:0;z-index:100;";
      document.body.appendChild(rageOvl);
      triggerSultanRage(rageOvl, () => {
        rageOvl.remove();
        showExecutionAnimation(() => {
          triggerGameOver(window.LANG === 'en' ? "How dare you defy me, you scoundrel! — Those were the last words you heard." : "Sen bana nasıl karşı gelirsin BRE DEYYUS! — Son sözlerin bunlar oldu.", "padisah_red");
        });
      });
    }
    return;
  }

  // İnvestigating state temizle - sultanSabir cezası
  // Ceza SADECE kendi özel soruşturma metni olan kartlarda (orijinal tasarım, ~15
  // kart). Gizli hain ipucu soruşturmaları ücretsiz: düğme 18 karakterin bütün
  // kartlarında olduğundan, ceza her kartta uygulanınca her şeyi soruşturan oyuncu
  // ortalama 28 kartta Sultan sabrından ölüyordu (denge simülasyonu, 27 Eylül 2026).
  if (isInvestigating && !currentCard.investigate_text) {
    isInvestigating = false;
  }
  if (isInvestigating) {
    let sabirPenalty = -3;
    if (hasAdvisor("semsi")) sabirPenalty = Math.round(sabirPenalty * 0.5);
    sultanSabir = Math.min(100, Math.max(0, sultanSabir + sabirPenalty));
    isInvestigating = false;
  }

  // Paşa terfi
  if (currentCard.is_pasa_terfi) {
    pasaPromoted = true;
    currentTitle = "SADRAZAM";
    if (titleLabel) titleLabel.textContent = currentTitle;
  }

  // Lanet kontrolü (süresi dolan kriz kartı bir "yön" seçimi sayılmaz)
  if (!currentCard._timeout && !currentCard._noCurse) checkCurse(dir);

  // Savaş sonucu: sabit gecikme/her zaman zafer yerine — 2-10 kart arası rastgele
  // gecikme, sonuç (zafer/yenilgi) o anki askeri güce (Ordu statı + donanma müttefikliği) bağlı.
  if (currentCard.id === 'savaş_teklifi' && dir === 'right') {
    const delay = 2 + Math.floor(Math.random() * 9); // 2-10 arası
    _savasSonucSchedule = { afterCardsPlayed: cardsPlayed + delay };
    updateFateBar();
  } else {
    // Zincirleme kartlar (genel mekanizma)
    const triggerKey = "triggers_on_" + dir;
    if (currentCard[triggerKey]) {
      const delay = currentCard.trigger_delay ?? 3;
      scheduleConsequence(currentCard[triggerKey], delay);
      updateFateBar();
    }
  }

  // Arc tetikleme
  const arcKey = "triggers_arc_on_" + dir;
  if (currentCard[arcKey]) {
    const arcId = currentCard[arcKey];
    if (!triggeredArcs[arcId] && ARCS[arcId]) {
      triggeredArcs[arcId] = true;
      activeArcs[arcId] = 0;
    }
  }

  // Flag'ler
  const newFlags = currentCard[dir + "_flags_set"] || [];
  for (const f of newFlags) activeFlags[f] = true;
  // Zincir tetikleyici kontrolü
  if (newFlags.length) checkChainTriggers(newFlags);

  // Vezirlik Günlüğü — kayda değer (flag üreten) kararları kronolojik kaydet
  if (newFlags.length && currentCard.type !== 'easter') {
    const _isENlog = window.LANG === 'en';
    decisionLog.push({
      year,
      character: (_isENlog && currentCard.character_name_en) ? currentCard.character_name_en : (currentCard.character_name || ""),
      choice: (_isENlog && currentCard[dir + "_text_en"]) ? currentCard[dir + "_text_en"] : (currentCard[dir + "_text"] || ""),
    });
    if (decisionLog.length > 40) decisionLog.shift();
  }
  _recordChronicle(currentCard, dir, newFlags);

  // Item grant — koşul kontrolü
  const grantKey = "grants_item_on_" + dir;
  if (currentCard[grantKey] && checkItemGrantCondition(currentCard.id)) {
    gainItem(currentCard[grantKey]);
  }

  // Karakter hafızası
  const charKey = currentCard.character || "";
  const charNameKey = currentCard.character_name || "";
  [charKey, charNameKey].filter(Boolean).forEach(k => {
    if (!characterMemory[k]) characterMemory[k] = { left: 0, right: 0, last: null };
    characterMemory[k][dir]++;
    characterMemory[k].last = dir;
  });

  // Faction favor
  const faction = currentCard.faction;
  if (faction) {
    if (dir === "right") {
      factionFavors[faction] = (factionFavors[faction] || 0) + 1;
      checkFactionPressure(faction);
    }
  }

  applyEffects(_sootheAdjust(currentCard, _dipAdjustEffects(currentCard, _eraAdjustEffects(currentCard, dir, _nisanAdjustEffects(_relAdjustEffects(currentCard, currentCard[dir + "_effects"] || {}))))));
  if (isGameOver) return;
  _relOnDecision(currentCard, dir);
  _eraOnDecision(currentCard, dir);
  if (dir === _advisedDir) _memOnDecision(currentCard, dir); // Sultan'ın reddettiği Arz oyuncunun kararı değil: hafıza kartı onu sormasın
  _dipOnDecision(currentCard, dir);
  if (isGameOver) return;
  _fermanTrack();
  try { if (window.GunFerman) GunFerman.track(); } catch (e) {} // Günün Fermanı (gunferman.js)
  _endTrack();
  if (currentCard.id === "savaş_zafer") { const d = _defterGet(); d.end.wars++; _defterSet(d); }
  if (currentCard.id === "rakip_devrilme_3") _endStationDone("rakip", 1);

  // Yeni karakterlerin özel etkileri
  if (currentCard.id === "genc_hain_ipucu" && dir === "right" && !traitorRevealed) {
    traitorInvestigated = Math.max(traitorInvestigated, 2); // hain fark edilmiş sayılır
  }
  if (currentCard.id === "muneccim_fal_1" || currentCard.id === "muneccim_fal_2") _muneccimRead(currentCard.id, dir);

  // ── Achievement tracking ──────────────────────────────────────
  if (charKey) { seenCharacters.add(charKey); updateCrossGame({ seenCharactersEver: [charKey] }); }
  if (currentCard.type === 'chance') chanceCardsPlayed++;
  if (currentCard.type === 'letter') receivedLetters++;
  if (currentCard.type === 'chance' && dir === 'right') {
    chanceStreak = (chanceStreak||0) + 1;
  } else if (currentCard.type === 'chance') {
    chanceStreak = 0;
  }
  if (currentCard.id === 'savaş_zafer') { warVictory = true; warVictories++; }
  if (currentCard.triggers_on_right || currentCard.triggers_on_left) chainsCompleted++;

  // Stat min/max track
  for (const [s, v] of Object.entries(stats)) {
    if (s === 'hazine') { minHazine = Math.min(minHazine, v); maxHazine = Math.max(maxHazine, v); }
    if (s === 'saray') maxSaray = Math.max(maxSaray, v);
    minAnyStat = Math.min(minAnyStat, v);
  }

  // Ses
  if (dir === "right" && window.playSwipeRight) playSwipeRight();
  if (dir === "left"  && window.playSwipeLeft)  playSwipeLeft();

  cardsPlayed++;
  advanceHicriMonth();

  if (cardsPlayed % CARDS_PER_YEAR === 0) advanceYear();

  // Easter egg injection'ları (sayaç bazlı — seyrek)
  if (!isGameOver && !isPaywalled) {

    // Rastgele varyasyon: hedef aralığın ±%25'i
    const _rndIv = (base) => Math.round(base * (0.75 + Math.random() * 0.5));

    // Bu 7 "sırf eğlence" easter egg'i (+ aşağıdaki Pargalı) paylaşılan bir 40-kart
    // bekleme süresine tabi — her biri kendi aralığına uysa bile üst üste binip
    // "çok sık easter egg geliyor" hissi yaratıyordu. Süre dolmadıysa hiçbiri
    // ateşlenmez (kendi eşiği geçmiş olsa da bir sonraki uygun ana ertelenir).
    if (cardsPlayed - _lastEasterEggAt >= 40) {
      const _eggQueueLenBefore = forcedQueue.length;
      // Saray Kedisi: ortalama 65 kart, aralık 49-81
      if (cardsPlayed >= _easterKediNext) {
        _easterKediNext = cardsPlayed + _rndIv(65);
        forcedQueue.push({ ...EASTER_CARDS.saray_kedisi });
      }
      // Yanlış Adam: ortalama 55 kart, aralık 41-69
      else if (cardsPlayed >= _easterYanlisNext) {
        _easterYanlisNext = cardsPlayed + _rndIv(55);
        _easterYanlisCount++;
        const yanlis = { ...EASTER_CARDS.yanlis_adam };
        if (_easterYanlisCount >= 3) yanlis.easter_type = "yanlis_idam";
        forcedQueue.push(yanlis);
      }
      // Tarihsel Kehanet: ortalama 60 kart, aralık 45-75
      else if (cardsPlayed >= _easterKehanetNext) {
        _easterKehanetNext = cardsPlayed + _rndIv(60);
        forcedQueue.push(getKehanetCard());
      }
      // Evliya Çelebi: ortalama 45 kart, aralık 34-56
      else if (cardsPlayed > 0 && cardsPlayed >= _easterEvliyaNext) {
        _easterEvliyaNext = cardsPlayed + _rndIv(45);
        forcedQueue.push(getEvliyaCard());
      }
      // Tarihsel figürler (Barbaros / Leonardo / Mahidevran): ortalama 70 kart, aralık 53-88
      else if (cardsPlayed >= _easterHistNext) {
        _easterHistNext = cardsPlayed + _rndIv(70);
        forcedQueue.push(getNextHistoricalCard());
      }
      // Zaman Yolcusu: ortalama 80 kart, aralık 60-100
      else if (cardsPlayed >= _easterZamanNext) {
        _easterZamanNext = cardsPlayed + _rndIv(80);
        forcedQueue.push(getZamanCard());
      }
      // Fısıltı karakteri: ortalama 95 kart, aralık 71-119, sadece gece
      else if (isNight && cardsPlayed >= _easterFisildayanNext) {
        _easterFisildayanNext = cardsPlayed + _rndIv(95);
        forcedQueue.push(getFisildayanCard());
      }
      if (forcedQueue.length > _eggQueueLenBefore) _lastEasterEggAt = cardsPlayed;
    }
    // Dönüm Noktası: her ~5 yılda bir tekrarlanır (oyun başına en fazla _donumMaxShows kez)
    if (_donumShownCount < _donumMaxShows && cardsPlayed >= _donumNextCard) {
      forcedQueue.push(getDonumCard());
    }
    // Eyalet Divanı: Dönüm Noktası'na paralel, kaydırılmış bir kaynak tahsis kararı
    if (_eyaletShownCount < _eyaletMaxShows && cardsPlayed >= _eyaletNextCard) {
      forcedQueue.push({ id: "eyalet_tetik_" + cardsPlayed, type: "easter", easter_type: "eyalet_trigger" });
    }
    // Miras Kartı: bir önceki oyunda miras bırakıldıysa ~15. karttan sonra 1 kez
    // (rastgele eşik: her oyunda tam olarak aynı kartta gelmesin)
    if (cardsPlayed >= _mirasThreshold && localStorage.getItem("sadrazam_miras_bar")) {
      const mirasCard = getMirasCard();
      if (mirasCard) {
        forcedQueue.push(mirasCard);
        localStorage.removeItem("sadrazam_miras_bar"); // kuyruktan sonra sil (duplicate önle)
      }
    }
    // Hanedan Hafızası: bir önceki oyunun ölüm hafızası, oyun başına 1 kez
    if (!_golgeShownThisGame && cardsPlayed >= _golgeThreshold) {
      _golgeShownThisGame = true;
      const golgeCard = getGolgeCard();
      if (golgeCard) forcedQueue.push(golgeCard);
    }
    // Gizli Nitelikler: mevcut sessiz sayaçlar eşiğe ulaşınca, oyun başına 1 kez
    if (!_halkSevgisiShownThisGame && (factionFavors.halk || 0) >= 10) {
      _halkSevgisiShownThisGame = true;
      forcedQueue.push(getHalkSevgisiCard());
    }
    if (!_casusAgiShownThisGame && traitorInvestigated >= 3) {
      _casusAgiShownThisGame = true;
      forcedQueue.push(getCasusAgiCard());
    }
    // Sultan Mektupları: weight:1 olduğu için normal havuzdan çıkmaz, oyun başına
    // birer kez, farklı (rastgele belirlenmiş, min_year'larıyla kabaca uyumlu) kart
    // sayılarında gelir — sabit sayı olursa kartlar her oyunda aynı sırada gelir
    if (!_mektup1Shown && cardsPlayed >= _mektup1Threshold) {
      _mektup1Shown = true;
      const m1 = allCards.find(x => x.id === 'sultan_mektup_1');
      if (m1) forcedQueue.push(m1);
    }
    if (!_mektup3Shown && cardsPlayed >= _mektup3Threshold) {
      _mektup3Shown = true;
      const m3 = allCards.find(x => x.id === 'sultan_mektup_3');
      if (m3) forcedQueue.push(m3);
    }
    if (!_mektup2Shown && cardsPlayed >= _mektup2Threshold) {
      _mektup2Shown = true;
      const m2 = allCards.find(x => x.id === 'sultan_mektup_2');
      if (m2) forcedQueue.push(m2);
    }
    if (!_mektup4Shown && cardsPlayed >= _mektup4Threshold) {
      _mektup4Shown = true;
      const m4 = allCards.find(x => x.id === 'sultan_mektup_4');
      if (m4) forcedQueue.push(m4);
    }
    // Arz: Sultan'ın reddettiği tavsiyelerin sonucu
    _arzDue();
    _asirTick(); // Asırlar: tarih düğümü
    try { if (window.OtekiOda) OtekiOda.tick(); } catch (e) {} // Öteki Oda: vadesi gelen tuzak / 4 yılda bir gece
    try { if (window.Donem) Donem.tick(); } catch (e) {} // DP-F: Dönem Hikâyesi (donem.js) — saltanat başına bir bölüm
    // Savaş Sonucu: gecikme dolunca askeri güce göre zafer ya da yenilgi kartı gelir
    // R1-A (8 Ekim 2026): önce "Sefer kararı" kartı (Kadere bırak / Kader Mührü). Zamanlama karar
    // verilene kadar kayıtta kalır: kayıttan dönülürse (sentetik kart kayda yazılmaz) yeniden kuyruğa girer.
    if (_savasSonucSchedule && cardsPlayed >= _savasSonucSchedule.afterCardsPlayed
        && !forcedQueue.some(x => x && x.easter_type === "sefer_zar") && !(currentCard && currentCard.easter_type === "sefer_zar")) {
      forcedQueue.push(_seferZarCard());
    }
    // Eyalet Divanı Uzun Vadeli Hafıza: ihmal edilen eyalet çok sonra isyan eder
    if (_eyaletIsyanSchedule.length) {
      const due = _eyaletIsyanSchedule.filter(sc => cardsPlayed >= sc.afterCardsPlayed);
      _eyaletIsyanSchedule = _eyaletIsyanSchedule.filter(sc => cardsPlayed < sc.afterCardsPlayed);
      due.forEach(sc => {
        const isyanCard = getEyaletIsyanCard(sc.provinceId);
        if (isyanCard) forcedQueue.push(isyanCard);
      });
    }
    // Padişah Ödülü: nezaketle reddedilmiş bir teklif memnuniyetle sonuçlandıysa
    // gecikmeli ek avantaj gelir (bkz. showSultanOdulu)
    if (_sultanFavorSchedule.length) {
      const dueFavor = _sultanFavorSchedule.filter(sc => cardsPlayed >= sc.afterCardsPlayed);
      _sultanFavorSchedule = _sultanFavorSchedule.filter(sc => cardsPlayed < sc.afterCardsPlayed);
      dueFavor.forEach(sc => forcedQueue.push(getSultanFavorCard(sc.provinceLabel)));
    }
    // Padişah Ödülü tılsımı: 3 tur boyunca 4 ana güçte hiçbir negatif etki uygulanmaz
    if (_sultanFavorTurns > 0) _sultanFavorTurns--;
    // Pargalı İbrahim: en erken 35. kart, oyun başına 1 kez, %4 — o da paylaşılan
    // 40-kart easter egg bekleme süresine tabi.
    if (!_easterPargaliDone && cardsPlayed >= 35 && (cardsPlayed - _lastEasterEggAt >= 40) && Math.random() < 0.04) {
      _easterPargaliDone = true;
      _lastEasterEggAt = cardsPlayed;
      forcedQueue.push({ ...EASTER_CARDS.pargali });
    }

    // Felaket kartı: ortalama stat ≥ 65 ve %6
    // Mucize kartı: ortalama stat ≤ 40 ve %6
    const _avgStat = Object.values(stats).reduce((a,b) => a+b, 0) / 4;
    if (_avgStat >= 65 && Math.random() < 0.06) {
      forcedQueue.unshift(getFelaketCard());
    } else if (_avgStat <= 40 && Math.random() < 0.06) {
      forcedQueue.unshift(getMucizeCard());
    }

    // Divan Oturumu (yılın 12. kartı) ve Can Düşmanı komplosu — 3 Ekim 2026
    _maybeQueueDivan();
    _relDueKomplo();
    // Padişah ziyareti: her ~45 kartta 1, yıl 3+
    tryPadisahZiyareti();
  tryHekimDinlenme();
  _maybeQueueMuneccim(); // sonda: kuyruk boşsa gelir
  _maybeQueueMemory();   // hafıza kartı: kuyruk boşsa, seyrek
  if (isChallengeMode) updateChallengeUI();
  checkPargaliSecret();
  // Şehzade her yıl sonu güçlenir
  if (sultanSabir < 40) updateSehzadePower(8);
  else updateSehzadePower(3);
  trySehzadeMeydanOkuma();
  }

  if (!isGameOver && !isPaywalled) {
    saveGameState();
    setTimeout(dealNext, 200);
  }

  // Hain açıklama kontrolü (yıl 6 = 60 kart)
  if (cardsPlayed >= 60 && !traitorRevealed) {
    traitorRevealed = true;
    const revCard = allCards.find(c => c.is_traitor_reveal);
    if (revCard) {
      const enriched = { ...revCard };
      if (window.playTraitorReveal) playTraitorReveal();
      // İngilizce oyunda da doğru dilde (eskiden text_en yoktu → her zaman Türkçe)
      const _tName = getCharacterDisplayName(hiddenTraitor);
      const _tNameEN = getCharacterDisplayName(hiddenTraitor, true);
      if (traitorInvestigated >= 2) {
        enriched.text = `Paşam, yıllardır aramızda bir hain vardı: ${_tName}. Ama siz bunu zaten fark etmişsiniz! Sultan'a rapor hazırlandı. Sarayınız güçlendi.`;
        enriched.text_en = `Pasha, there was a traitor among us for years: the ${_tNameEN}. But you had already noticed! A report has been prepared for the Sultan. Your palace grows stronger.`;
        enriched.right_effects = { saray: 10 };
      } else {
        enriched.text = `Paşam, çok geç! ${_tName} bu gece sizi Sultan'a şikâyet etti. Belgeler sahte ama Sultan inanıyor...`;
        enriched.text_en = `Pasha, it is too late! Tonight the ${_tNameEN} denounced you to the Sultan. The documents are forged, but the Sultan believes them...`;
        enriched.right_effects = { saray: -15 };
      }
      forcedQueue.unshift(enriched);
    }
  }
}

function getCharacterDisplayName(key, en) {
  if (!key) return en ? "Unknown" : "Bilinmeyen";
  // Birleşik kartlar "A · B" adı taşır — tek karakter adı için onları atla
  const c = allCards.find(x => x.character === key && !x.knot_of);
  if (!c) return key;
  return (en && c.character_name_en) ? c.character_name_en : (c.character_name || key);
}

// ── Faction Pressure ──────────────────────────────────────────────
const FACTION_RIVALS = { saray: "halk", halk: "saray", ordu: "din", din: "ordu" };

function checkFactionPressure(faction) {
  const count = factionFavors[faction] || 0;
  if (count >= 5) {
    const rival = FACTION_RIVALS[faction];
    if (rival && !factionPressureSent[rival]) {
      factionPressureSent[rival] = true;
      activeFlags["faction_pressure_" + rival] = true;
      // Baskı kartını kuyruğa ekle
      const pressureCard = allCards.find(c => c.required_faction_pressure === rival);
      if (pressureCard) {
        scheduleConsequence(pressureCard.id, 2);
        updateFateBar();
      }
    }
  }
}

// ── Swipe / Drag ──────────────────────────────────────────────────
const THRESHOLD = 100;
let startX = 0, startY = 0, curX = 0, isDragging = false, isAnimating = false;

let _haptThresholdFired = false;

function onStart(x, y) {
  if (card.classList.contains('no-swipe') || isAnimating || isGameOver) return;
  if (currentCard && (currentCard.type === "negotiation" || currentCard.type === "letter")) return;
  if (currentCard && currentCard.character === "1-sultan") return; // sultan event overlay gösteriliyor
  startX = x; startY = y; curX = x; isDragging = true;
  _haptThresholdFired = false;
  try { _dustBegin(); } catch (e) {} // K2-C
  card.classList.add("dragging");
  card.style.transition = "none";
  Haptics.cardPickup();
}

function onMove(x) {
  if (!isDragging) return;
  curX = x;
  const dx = curX - startX;
  const rot = Math.max(-14, Math.min(14, dx * 14 / THRESHOLD));
  card.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;

  const progress = Math.min(1, Math.abs(dx) / THRESHOLD);

  // Eşik haptiği — %80'e ulaşınca bir kez tetikle
  if (progress >= 0.8 && !_haptThresholdFired) {
    _haptThresholdFired = true;
    Haptics.swipeThresholdCrossed();
  } else if (progress < 0.5) {
    _haptThresholdFired = false;
  }

  _sideTabsDrag(dx);
  try { _dustDrag(dx); } catch (e) {} // K2-C
  _effectShimmer(dx < -20 ? "left" : dx > 20 ? "right" : null);
  if (dx < -15) {
    overlayL.style.opacity = String(progress * 0.6);
    overlayR.style.opacity = "0";
    choiceLeft.style.opacity  = String(progress);
    choiceRight.style.opacity = "0";
  } else if (dx > 15) {
    overlayR.style.opacity = String(progress * 0.6);
    overlayL.style.opacity = "0";
    choiceRight.style.opacity = String(progress);
    choiceLeft.style.opacity  = "0";
  } else {
    overlayL.style.opacity = overlayR.style.opacity = "0";
    choiceLeft.style.opacity = choiceRight.style.opacity = "0";
  }

  // Söz balonu
  const bubble = document.getElementById("speech-bubble");
  const speechText = document.getElementById("speech-text");
  if (bubble && currentCard) {
    if (Math.abs(dx) > 50) {
      const _spEN = window.LANG === 'en';
      const text = dx < 0
        ? ((_spEN && currentCard.speech_left_en)  ? currentCard.speech_left_en  : (currentCard.speech_left  || ""))
        : ((_spEN && currentCard.speech_right_en) ? currentCard.speech_right_en : (currentCard.speech_right || ""));
      if (text) {
        speechText.textContent = text;
        bubble.className = dx < 0 ? "left-dir" : "right-dir";
        bubble.style.opacity = String(Math.min(1, (Math.abs(dx) - 50) / 60));
      } else {
        bubble.style.opacity = "0";
      }
    } else {
      bubble.style.opacity = "0";
    }
  }
}

function onEnd() {
  if (!isDragging) return;
  isDragging = false;
  card.classList.remove("dragging");
  const dx = curX - startX;
  if (dx < -THRESHOLD) flyOff("left");
  else if (dx > THRESHOLD) flyOff("right");
  else snapBack();
}

function showCardTrail(dir) {
  const cardEl = document.getElementById('card');
  if (!cardEl) return;
  const rect = cardEl.getBoundingClientRect();
  const isRight = dir === 'right';

  // ── Hayalet (ghost) katmanı ──
  const ghost = document.createElement('div');
  ghost.className = 'card-trail-ghost ' + (isRight ? 'trail-right' : 'trail-left');
  ghost.style.cssText =
    'position:fixed' +
    ';left:'  + rect.left   + 'px' +
    ';top:'   + rect.top    + 'px' +
    ';width:' + rect.width  + 'px' +
    ';height:'+ rect.height + 'px' +
    ';pointer-events:none;z-index:8;border-radius:14px';
  document.body.appendChild(ghost);
  ghost.animate(
    [{ opacity: 0.75 }, { opacity: 0 }],
    { duration: 520, easing: 'ease-out', fill: 'forwards' }
  ).finished.then(() => ghost.remove());

  // ── Duman parçacıkları ──
  const smokeColors = isRight
    ? ['rgba(212,175,55,0.55)', 'rgba(240,205,90,0.38)', 'rgba(255,240,170,0.22)']
    : ['rgba(65,85,155,0.48)',  'rgba(85,105,175,0.32)', 'rgba(45,58,100,0.2)'];

  for (let i = 0; i < 7; i++) {
    const p   = document.createElement('div');
    const sz  = 20 + Math.random() * 42;
    const px  = rect.left + rect.width  * (0.18 + Math.random() * 0.64);
    const py  = rect.top  + rect.height * (0.22 + Math.random() * 0.56);
    const col = smokeColors[Math.floor(Math.random() * smokeColors.length)];
    const blr = 6 + Math.random() * 12;
    p.style.cssText =
      'position:fixed' +
      ';left:'  + (px - sz / 2) + 'px' +
      ';top:'   + (py - sz / 2) + 'px' +
      ';width:' + sz + 'px;height:' + sz + 'px' +
      ';border-radius:50%' +
      ';background:' + col +
      ';pointer-events:none;z-index:7' +
      ';filter:blur(' + blr + 'px)';
    document.body.appendChild(p);
    const dx   = (Math.random() - 0.5) * 55;
    const dy   = -(28 + Math.random() * 55);
    const scl  = 1.3 + Math.random() * 1.4;
    const dur  = 560 + Math.random() * 360;
    p.animate([
      { opacity: 1, transform: 'translate(0,0) scale(1)' },
      { opacity: 0, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scl + ')' }
    ], { duration: dur, easing: 'ease-out', fill: 'forwards' })
      .finished.then(() => p.remove());
  }
}

function flyOff(dir) {
  if (isAnimating) return;
  // Çaylaklık (talim.js): kâtibin kilitlediği yöne kaydırılırsa kart geri döner. Talim yokken hiçbir şey yapmaz.
  if (window.Talim && window.Talim.active && !window.Talim.allow(dir)) { snapBack(); try { window.Talim.locked(dir); } catch (e) {} return; }
  // Parmak, kart HENÜZ swipe edilebilirken (no-swipe eklenmeden) basılmış olabilir; onEnd()
  // tetiklendiğinde araya giren dealNext() kartı butonlu (no-swipe) bir karta çevirmiş olabilir.
  // Bu durumda swipe'ı tamamlamak butonlu kartın atlanmasına yol açar — burada tekrar kontrol
  // edip öyleyse swipe'ı iptal edip kartı geri sek (snapBack).
  if (isGameOver || card.classList.contains('no-swipe')) { snapBack(); return; }
  showCardTrail(dir);
  _effectShimmer(null);
  _stopFuse();
  const bubble = document.getElementById("speech-bubble");
  if (bubble) bubble.style.opacity = "0";
  isAnimating = true;
  // Ses/haptik asla kaydırmayı kesemez: burada bir hata fırlarsa isAnimating
  // true kalır, kart yarı yolda asılı kalır ve oyun donar (ses efektleri
  // kapalıyken 1.2.0–1.5.0 arası tam olarak bu oluyordu — bkz. sounds.js sonu).
  try {
    if (dir === "right") { Haptics.swipeRight(); if (window.playSwipeRight) playSwipeRight(); }
    else                 { Haptics.swipeLeft();  if (window.playSwipeLeft)  playSwipeLeft();  }
  } catch (e) { console.warn('[flyOff] ses/haptik', e); }
  try { _dustFly(dir); } catch (e) {} // K2-C
  const tx = dir === "left" ? -680 : 680;
  card.style.transition = "transform 0.28s ease-in, opacity 0.22s ease-in";
  card.style.transform = `translateX(${tx}px) rotate(${dir === "left" ? -22 : 22}deg)`;
  card.style.opacity = "0";
  setTimeout(() => {
    // Kartı sıfırla — içerik temizle
    card.style.transition = "none";
    card.style.transform = "translateX(0) rotate(0deg)";
    cardImage.src = "";
    renderKnotVisual(null);
    _hideInvestigateBtn();
    _hideTahkikBtn(); _hideArzChip();
    _hideEasterChoices();
    _collapseCriticalOffer(); // K-A: kapanmaz, rozet olur
    charName.textContent = "";
    cardText.textContent = "";
    choiceLeft.style.opacity = "0";
    choiceRight.style.opacity = "0";
    overlayL.style.opacity = "0";
    overlayR.style.opacity = "0";
    _sideTabsDrag(0);
    isAnimating = false;
    decide(dir);
  }, 300);
}

function snapBack() {
  const bubble = document.getElementById("speech-bubble");
  if (bubble) bubble.style.opacity = "0";
  Haptics.snapBack();
  card.style.transition = "transform 0.4s cubic-bezier(0.34,1.56,0.64,1), opacity 0.2s";
  card.style.transform = "translateX(0) rotate(0deg)";
  _effectShimmer(null);
  overlayL.style.opacity = overlayR.style.opacity = "0";
  choiceLeft.style.opacity = choiceRight.style.opacity = "0";
  _sideTabsDrag(0);
}

// ── Kenar sekmeleri (28 Eylül 2026) ──────────────────────────────────
// Kartın iki yanındaki eski soluk "← Hayır / Evet →" yazıları yerine kırmızı/
// yeşil dikey sekmeler: içinde kartın gerçek seçenek metni + kıpırdayan oklar.
// SADECE GÖRÜNTÜ — pointer-events:none; kaydırma/dokunma yine kartın kendisinde.
// Sürükledikçe o taraf parlar, öbürü söner. Butonlu özel kartlarda gizli.
function _setSideTabs(leftTxt, rightTxt) {
  const area = document.getElementById("card-area");
  const l = document.querySelector("#swipe-hint-left .st-text"), r = document.querySelector("#swipe-hint-right .st-text");
  if (!area || !l || !r) return;
  if (leftTxt == null) { area.classList.add("tabs-off"); _sideTabsDrag(0); return; }
  l.textContent = leftTxt; r.textContent = rightTxt;
  area.classList.remove("tabs-off");
  _sideTabsDrag(0);
}
function _sideTabsDrag(dx) {
  const L = document.getElementById("swipe-hint-left"), R = document.getElementById("swipe-hint-right");
  if (!L || !R) return;
  L.classList.toggle("hot", dx < -25); R.classList.toggle("hot", dx > 25);
  L.classList.toggle("dim", dx > 25);  R.classList.toggle("dim", dx < -25);
}

// Mouse
card.addEventListener("mousedown",  e => onStart(e.clientX, e.clientY));
window.addEventListener("mousemove", e => { if (isDragging) onMove(e.clientX); });
window.addEventListener("mouseup",   () => onEnd());

// Keyboard
window.addEventListener("keydown", e => {
  // İşletim sistemi tuş-tekrarı (basılı tutma / odak kaybından dönüşte "takılı tuş") —
  // buna izin verirsek her tekrar keydown'ı ayrı bir kart kaydırmaya çalışır ve
  // "kendi kendine peş peşe kart kayması" hissi yaratır. Sadece gerçek ilk basışı işle.
  if (e.repeat) return;
  if (document.getElementById("coach-overlay")) return; // Y1: ipucu açıkken karar yok
  if (document.getElementById("oteki-ov")) return; // Öteki Oda gecesi: arkadaki kart kaydırılmaz
  // Sultan overlay açıkken ok tuşları sultana yönlendir
  if (document.getElementById("sultan-event-overlay")) {
    if (e.key === "ArrowRight" && window._sultanAccept) { e.preventDefault(); window._sultanAccept(); }
    if (e.key === "ArrowLeft"  && window._sultanReject) { e.preventDefault(); window._sultanReject(); }
    return;
  }
  if (card.classList.contains('no-swipe') || isAnimating || isGameOver || currentCard === null) return;
  if (currentCard && (currentCard.type === "negotiation" || currentCard.type === "letter")) return;
  if (currentCard && currentCard.character === "1-sultan") return;
  if (e.key === "ArrowLeft")  flyOff("left");
  if (e.key === "ArrowRight") flyOff("right");
});

// Touch
card.addEventListener("touchstart", e => {
  const t = e.touches[0];
  onStart(t.clientX, t.clientY);
}, { passive: true });
window.addEventListener("touchmove", e => {
  if (isDragging) { e.preventDefault(); onMove(e.touches[0].clientX); }
}, { passive: false });
window.addEventListener("touchend",  () => onEnd());

// ── Yıl Geçişi ───────────────────────────────────────────────────
function advanceYear() {
  _ysCur = _ysStart();
  try { _advanceYearInner(); } finally { _ysFinish(); }
}
function _advanceYearInner() {
  // Paywall/sınırdan sonra (satın alma ya da mühür açılınca) advanceYear aynı yıl için ikinci kez çağrılır:
  // kapanışlar yalnız bir kez (eskiden _endYearClose huzur sayacını iki kez işleyebiliyordu).
  if (_yearClosedFor !== year) {
    _fermanCloseYear(); // biten yılın fermanı — paywall/sınır kontrollerinden önce
    _endYearClose();    // kader yolu durakları + son kontrolü (aynı sebeple önce)
    _eraYearClose();
    _asirYearClose(); // Asırlar: Yıl Sonu'na düğüm hazırlığı satırı
    try { if (window.GunFerman) GunFerman.yearClose(_ysCur); } catch (e) {} // Günün Fermanı: pasif kesintiden ÖNCE
    _yearClosedFor = year;
  }
  // Paywall daha önce reddedildiyse: bir daha hiç paywall çıkmaz — bunun yerine
  // her oyun 2. yılın sonunda "ölümle" biter (Tam Sürüm alınana kadar kalıcı).
  // Bu ölüm kesin olmalı: normal triggerGameOver() İkinci Şans (reklam/akçe) teklifi
  // sunar ve bu, satın almadan sınırı atlatmaya yarar — burada bilerek atlanıyor.
  if (FREEMIUM_ENABLED && !isFullVersionUnlocked()
      && localStorage.getItem('sadrazam_paywall_declined') === '1'
      && (year + 1) > DECLINED_YEAR_LIMIT + (_sealBonus ? 1 : 0)) {
    isPaywalled = true;
    _ysAfter(showFreeLimitPopup);
    return;
  }
  if (FREEMIUM_ENABLED && !isPaywalled && (year + 1) > _freeLimitY() && !isFullVersionUnlocked()) {
    isPaywalled = true;
    _ysAfter(() => showPaywallScreen());
    return;
  }
  year++;
  Haptics.yearAdvance();
  if (window.playYearAdvance) playYearAdvance();

  if (hasAdvisor("piri_reis")) {
    stats.hazine = Math.min(100, stats.hazine + 8);
  }
  _nisanYearStart(); // Altın Akış / Adaletname

  const _diffMod = getDifficultyMod();
  stats.hazine = Math.max(0, stats.hazine - Math.round(PASSIVE_HAZINE_DRAIN * _diffMod.drain));
  // Yıl sonu sağlık düşüşü — o yılki yönetim kalitesine göre kademeli
  changeHealth(governanceHealthYearDelta() * _diffMod.healthDecay);
  updateStatUI();
  if (checkGameOver()) return;

  // R3: Sultan'ın Lütfu (3 yılda bir; Yıl Sonu'ndan sonra, yeni fermandan önce)
  if (_lutufDue()) _fermanEnqueue({ kind: "lutuf" });

  // Paşa terfi (yıl 3)
  if (isPasaMode && !pasaPromoted && year === 3) {
    const terfiCard = allCards.find(c => c.is_pasa_terfi);
    if (terfiCard) forcedQueue.unshift(terfiCard);
  }

  // Sultan mektupları kaldırıldı — sultan kartları showSultanEventCard ile yönetiliyor

  // Yıllık event kartı
  const eventCards = getEventCards().filter(c => c.id !== 'event_vergi_reformu');
  if (eventCards.length > 0) {
    const ev = eventCards[Math.floor(Math.random() * eventCards.length)];
    forcedQueue.push(ev);
    if (ev.sound === "veba" && window.playEvent_veba) playEvent_veba();
    if (ev.sound === "savas" && window.playEvent_savas) playEvent_savas();
    if (ev.sound === "hasat" && window.playEvent_hasat) playEvent_hasat();
  }

  // Sultan'a özgü kartlar (yılda 1 kez, %40 ihtimalle)
  if (selectedSultan && Math.random() < 0.40) {
    const sultanId = selectedSultan.id;
    const sultanSpecific = allCards.filter(c =>
      c.sultan_specific === sultanId &&
      (c.min_year || 1) <= year &&
      (c.max_year || 999) >= year &&
      (c.required_flags || []).every(f => activeFlags[f]) &&
      (c.excluded_flags || []).every(f => !activeFlags[f]) &&
      !(playCounts[c.id] && playCounts[c.id] > 1) &&
      !(_cardLastAt[c.id] !== undefined && cardsPlayed - _cardLastAt[c.id] < CARD_RECENT_GAP)
    );
    if (sultanSpecific.length > 0) {
      const pick = sultanSpecific[Math.floor(Math.random() * sultanSpecific.length)];
      _ysDefer(pick, 6);
    }
  }

  // 5 yılda bir vergi ödülü event'i
  if (year % 5 === 0) {
    const vergiEvent = allCards.find(c => c.id === 'event_vergi_reformu');
    if (vergiEvent) _ysDefer(vergiEvent, 3);
  }

  // Divan Sahnesi — yıl 5, 10, 15, 20
  if ([5, 10, 15, 20].includes(year)) {
    _ysDefer({
      id: 'divan_sahnesi_' + year,
      type: 'easter',
      easter_type: 'divan_sahnesi',
      character: 'divan-toplantisi',
      character_name: '',
      text: '',
      button: null,
      stat_effect: null,
      _divan_year: year,
    }, 4);
  }

  // 5 yılda bir Yıl Özeti kartı kaldırıldı (4 Ekim 2026): Yıl Sonu ekranı 5. yıllarda
  // beş yılın bar değişimlerini gösteriyor.

  // Tarihsel olaylar (sultan_specific olmayan, genel)
  const histCards = allCards.filter(c =>
    c.category === 'historical' && !c.sultan_specific &&
    (c.min_year || 1) <= year &&
    (c.max_year || 999) >= year &&
    !playCounts[c.id]
  );
  if (histCards.length > 0 && Math.random() < 0.25) {
    _ysDefer(histCards[Math.floor(Math.random() * histCards.length)], 8);
  }
  _dipYearStart();
  _tahkikYearStart();

  // ── ÖZELLİK 1: MÜTTEFİK FLAG'LERİNİ GÜNCELLE ───────────────────
  updateAllyFlags();

  // ── ÖZELLİK 2: SADAKAT / İNTİKAM MATEMATİĞİ ─────────────────
  checkRelationshipEffects();

  updateDynamicSubtitle();
}

// ── Müttefik Flag Sistemi ─────────────────────────────────────────
// Karakterle net pozitif ilişki kurulduysa ally flag'ini set et
const ALLY_THRESHOLDS = {
  "2-yeniceri":      { flag: "yeniceri_ally_ready",   threshold: 3 },
  "3-seyhulislam":   { flag: "ulema_ally_ready",       threshold: 3 },
  "4-defterdar":     { flag: "defterdar_ally_ready",   threshold: 3 },
  "5-valide-sultan": { flag: "valide_ally_ready",      threshold: 3 },
  "6-kaptan-i-derya":{ flag: "kaptan_ally_ready",      threshold: 3 },
};

function updateAllyFlags() {
  for (const [charKey, cfg] of Object.entries(ALLY_THRESHOLDS)) {
    const mem = characterMemory[charKey];
    if (!mem) continue;
    const netScore = (mem.right || 0) - (mem.left || 0);
    if (netScore >= cfg.threshold) {
      activeFlags[cfg.flag] = true;
    } else if (activeFlags[cfg.flag] && netScore < 1) {
      // İlişki bozulduysa flag'i kaldır
      delete activeFlags[cfg.flag];
    }
  }
}

// ── Sadakat / İntikam Matematiği ─────────────────────────────────
const CHAR_FACTION_MAP = {
  "2-yeniceri":       "yeniçeri",
  "18-yeniceri_isyancisi": "yeniçeri",
  "11-sipahi_agasi":  "yeniçeri",
  "3-seyhulislam":    "ulema",
  "10-hekimbasi":     "ulema",
  "25-deli_dervis":   "ulema",
  "1-sultan":         "saray",
  "5-valide-sultan":  "saray",
  "8-rakip-vezir":    "saray",
  "16-saray_agasi":   "saray",
  "4-defterdar":      "hazine",
  "13-buyuk_tuccar":  "hazine",
  "22-yahudi_bankaci":"hazine",
  "kizlaragasi":      "saray",
  "haremkahyasi":     "saray",
  "basmuhasip":       "hazine",
  "venedikbalyosu":   "hazine",
  "tersaneemini":     "yeniçeri",
  "akincibeyi":       "yeniçeri",
};

const LOYALTY_THRESHOLD = 4;
const REVENGE_THRESHOLD = -4;

function checkRelationshipEffects() {
  for (const [charKey, mem] of Object.entries(characterMemory)) {
    const netScore = (mem.right || 0) - (mem.left || 0);
    const loyaltyFlagKey = `loyalty_${charKey}`;
    const revengeFlagKey = `revenge_${charKey}`;

    // Sadakat flag'i — kart sistemini tetikler
    if (netScore >= LOYALTY_THRESHOLD && !activeFlags[loyaltyFlagKey]) {
      activeFlags[loyaltyFlagKey] = true;
    }

    // İntikam flag'i
    if (netScore <= REVENGE_THRESHOLD && !activeFlags[revengeFlagKey]) {
      activeFlags[revengeFlagKey] = true;
    }

    // Pasif etki: çok güçlü ilişkilerde küçük bonus/ceza
    const faction = CHAR_FACTION_MAP[charKey];
    if (faction && stats[faction] !== undefined) {
      if (netScore >= 7) {
        // Sadık dost: her yıl +2 ilgili stat
        stats[faction] = Math.min(100, stats[faction] + 2);
      } else if (netScore <= -7) {
        // Açık düşman: her yıl -2 ilgili stat
        stats[faction] = Math.max(0, stats[faction] - 2);
      }
    }
  }

  // Stat değişimi olduysa UI güncelle
  updateStatUI();
}

// ── Game Over ─────────────────────────────────────────────────────
function triggerGameOver(reason, cause) {
  if (isGameOver) return;
  _deathCause = cause || null;
  _hideCriticalOffer(); // İkinci Şans / ölüm ekranının üstünde kalmasın
  // İkinci Şans ekranı gösterilirken de oyunu HEMEN "bitmiş" say — decide()/dealNext()/
  // checkGameOver() hepsi isGameOver'a bakıp durur. Bu satır olmadan teklif ekranı açıkken
  // arka planda kart dağıtılmaya devam ediyor (bkz. resolveSecondChance) ve bazen ölüm
  // ikinci kez tetiklenip teklif ekranının ALTINDA gerçek game-over'ı işleyip isGameOver'ı
  // true'da kilitliyordu — reklam/akçe ödülü verildikten sonra oyun sessizce devam etmiyordu.
  isGameOver = true;
  if (!_secondChanceOfferedThisGame) {
    const adsLeft = SECOND_CHANCE_DAILY_AD_LIMIT - getSecondChanceAdsUsedToday();
    if (adsLeft > 0 || getAkceBalance() >= SECOND_CHANCE_AKCE_COST || _quickPackAvailable() || getAfBalance() > 0 || _afAvailable()) { // A1: kese alınabiliyorsa da sun · Af'ı varsa/alınabiliyorsa da
      _secondChanceOfferedThisGame = true; // bu oyun boyunca bir daha teklif edilmeyecek
      showSecondChanceOffer(reason);
      return;
    }
  }
  _actuallyTriggerGameOver(reason);
}

let _execPlayedFor = null; // aynı ölüm için kılıç sahnesi iki kez oynamasın
function _actuallyTriggerGameOver(reason, cause) {
  isGameOver = true;
  _stopFuse();
  if (cause) _deathCause = cause;
  // İdam Fermanı (Saray 0): kesinleşen ölümde kılıç sahnesi. Padişah ziyareti
  // reddi 3. yıldan önce gelmediği için ücretsiz oyuncu bu sahneyi hiç görmüyordu.
  if (_deathCause === "saray_0" && _execPlayedFor !== reason) {
    _execPlayedFor = reason;
    try { showExecutionAnimation(() => _actuallyTriggerGameOver(reason, cause)); return; }
    catch (e) { console.warn('[exec]', e); }
  }
  // Açık kalmış oyun içi pencereler ölüm ekranının üstünde kalmasın
  ["katib-overlay", "empty-slot-tip", "item-confirm-popup", "eyalet-overlay", "donum-overlay"].forEach(id => document.getElementById(id)?.remove());
  clearSave();
  stopAmbientMusic();
  Haptics.gameOver();
  if (window.stopDangerPulse) stopDangerPulse();

  // Sinematik ölüm
  if (window.playCinematicDeath) playCinematicDeath();

  // Ölüm sahnesi (4 Ekim 2026): HER ölüm tam ekran sahneyle biter. Eski portre
  // sinematiği (son kartın büyüyüp solması) kullanıcı isteğiyle kaldırıldı; görsel bir
  // sebepten yüklenemezse doğrudan ölüm ekranına geçilir.
  const toGameOver = () => _gameOverInterstitial(() => showGameOver(reason));
  _playDeathScene(reason, _deathCause, toGameOver, () => setTimeout(toGameOver, 400));
}

// ── Ölüm sahnesi (4 Ekim 2026) ──
// Kullanıcının ürettiği çerçevesiz, sinematik görseller (assets/deaths/death-<sebep>.jpg).
// Resim 8 sn'de yaklaşır; başlık, ölüm metni ve tarih alttan belirir; dokununca ölüm ekranı.
const DEATH_SCENE_KEYS = ["saray_0", "saray_100", "yeniceri_0", "yeniceri_100", "ulema_0", "ulema_100", "hazine_0", "hazine_100",
  "saglik", "azil", "sultan_guc", "padisah_red", "sehzade", "free_limit", "emeklilik"];
// Kendi görseli olmayan sebepler: en yakın sahne (başlık kendi adıyla kalır)
const DEATH_SCENE_ALIAS = { yanlis_oda: "sultan_guc" };
function _deathSceneImage(key) { return DEATH_SCENE_KEYS.includes(key) ? key : (DEATH_SCENE_ALIAS[key] || "saray_0"); }
function _playDeathScene(reason, key, onDone, onFail) {
  const pre = new Image();
  let started = false;
  const failT = setTimeout(() => { if (!started) { started = true; onFail(); } }, 2500);
  pre.onerror = () => { if (started) return; started = true; clearTimeout(failT); onFail(); };
  pre.onload = () => {
    if (started) return; started = true; clearTimeout(failT);
    const en = window.LANG === 'en';
    const title = (DEATH_TITLES[key] || ["", ""])[en ? 1 : 0];
    const months = (en && window.EN_HICRI_MONTHS) ? window.EN_HICRI_MONTHS : HICRI_MONTHS;
    const esc = (t) => String(t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
    const ov = document.createElement("div");
    ov.id = "death-scene";
    ov.innerHTML = `<div class="ds-img" style="background-image:url('${pre.src}')"></div><div class="ds-shade"></div><div class="ds-vig"></div>
      <div class="ds-txt">${_kaftanImg("ds-kaftan")}<div class="ds-kick">${en ? "THE END OF A REIGN" : "SALTANATIN SONU"}</div><div class="ds-title">${esc(title)}</div><div class="ds-rule"></div>
      <div class="ds-text">${esc(reason)}</div><div class="ds-yr">${en ? `${year} ${year === 1 ? "YEAR" : "YEARS"}` : `${year} YIL`} · ${esc(String(months[hicriMonth % 12]).toLocaleUpperCase(en ? 'en' : 'tr'))} ${hicriYear}</div></div>
      <div class="ds-tap">${en ? "TAP TO CONTINUE" : "DEVAM ETMEK İÇİN DOKUN"}</div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("on"));
    let done = false;
    const finish = () => { if (done) return; done = true; ov.classList.add("out"); setTimeout(() => ov.remove(), 450); onDone(); };
    setTimeout(() => ov.addEventListener("click", finish), 1200); // kazara dokunuşla atlanmasın
    setTimeout(finish, 14000); // dokunulmazsa kendiliğinden
  };
  pre.src = "assets/deaths/death-" + _deathSceneImage(key) + ".jpg";
}


function showGameOver(reason) {
  if (window.playGameOver) playGameOver();
  _an("game_over", { cause: _deathCause || "?", year, cards: cardsPlayed, sultan: selectedSultan?.id,
    ferman: _fermanDoneThisGame, favor: cursedEver ? 1 : 0, sc: _secondChanceOfferedThisGame ? 1 : 0 });

  saveHighScore();
  saveDeathArchive(reason);
  try { _defterRecordReign(); } catch (e) { console.warn('[defter]', e); }
  GameCenter.submitScore(year);

  const newAchievements = checkAchievements(reason);
  if (newAchievements.length > 0) {
    newAchievements.forEach((a, i) => {
      setTimeout(() => showAchievementToast(a), 600 + i * 3600);
    });
  }

  const best = parseInt(localStorage.getItem("sadrazam_best_year") || "0");
  const isNewRecord = year >= best;

  // Dinamik başlık
  currentDeathTitle = getDynamicDeathTitle(reason);
  document.getElementById("gameover-title").textContent = currentDeathTitle;

  gameoverReason.textContent = reason;

  const months = (window.LANG === 'en' && window.EN_HICRI_MONTHS) ? window.EN_HICRI_MONTHS : HICRI_MONTHS;
  const isEN = window.LANG === 'en';
  let yearText = isEN
    ? `${year} years, ${months[hicriMonth % 12]} ${hicriYear}`
    : `${year} yıl, ${months[hicriMonth % 12]} ${hicriYear}`;
  document.getElementById("gameover-year").textContent = yearText;

  // Yeni rekor banner
  let recBanner = document.getElementById("new-record-banner");
  if (!recBanner) {
    recBanner = document.createElement("div");
    recBanner.id = "new-record-banner";
    const divider = document.getElementById("gameover-divider");
    if (divider) divider.parentNode.insertBefore(recBanner, divider.nextSibling);
  }
  const shareBtn = document.getElementById("share-btn");
  if (isNewRecord) {
    recBanner.innerHTML = isEN ? `${GAME_ICONS.trophy} NEW RECORD!` : `${GAME_ICONS.trophy} YENİ REKOR!`;
    recBanner.style.display = "block";
    if (shareBtn) { shareBtn.textContent = t('btn.share_record'); shareBtn.classList.add("record-pulse"); }
  } else {
    recBanner.style.display = "none";
    if (shareBtn) { shareBtn.textContent = t('btn.share'); shareBtn.classList.remove("record-pulse"); }
    const oldBest = document.getElementById("gameover-year");
    if (oldBest) oldBest.textContent += isEN ? ` · Record: ${best} years` : ` · Rekor: ${best} yıl`;
  }

  // Achievement badge'ler
  renderAchievementBadges();

  // Ölüm arşivi
  renderDeathArchive();

  // Tarihçilerin Notu (epilog)
  renderEpilog();

  // Yarım kalan sonuçlar
  const _goPanel = document.getElementById("gameover-panel");
  let _pc = document.getElementById("gameover-pending");
  if (!_pc) { _pc = document.createElement("div"); _pc.id = "gameover-pending"; const y = document.getElementById("gameover-year"); if (y && y.parentNode === _goPanel) y.insertAdjacentElement("afterend", _pc); }
  _pc.innerHTML = _pendingConsequencesHTML(3);
  // Vezirler Defteri satırı (3 Ekim 2026)
  let _dl = document.getElementById("gameover-defter");
  if (!_dl) { _dl = document.createElement("div"); _dl.id = "gameover-defter"; _pc.insertAdjacentElement("afterend", _dl); }
  {
    const en = window.LANG === 'en';
    _dl.innerHTML = `<span>${en ? "Recorded in the Viziers' Ledger" : "Vezirler Defteri'ne işlendi"}${_defterSealsThisGame ? ` · +${_defterSealsThisGame} ${en ? "seal" + (_defterSealsThisGame > 1 ? "s" : "") : "mühür"}` : ""}${_defterIhsanThisGame ? ` · +${_defterIhsanThisGame} ${en ? "akce gift" : "akçe ihsan"}` : ""}</span><button type="button">${en ? "OPEN THE LEDGER" : "DEFTERİ AÇ"}</button>`;
    _dl.querySelector("button").onclick = () => showDefter(0);
  }
  // K1 / Y2 / A7 (7 Ekim 2026) — her biri kendi try içinde: biri hata verse ölüm ekranı yine açılır
  let _goAfter = _dl;
  try { _goAfter = _renderReignTitle(_goPanel, _goAfter) || _goAfter; } catch (e) { console.warn('[unvan]', e); }
  try { _goAfter = _renderDeathLesson(_goPanel, _goAfter) || _goAfter; } catch (e) { console.warn('[ders]', e); }
  try { if (!_renderEmanetOffer(_goPanel, _goAfter)) _renderCosmPreview(_goPanel, _goAfter); } catch (e) { console.warn('[kozmetik]', e); }
  try { _saveLastReign(); } catch (e) { console.warn('[son-saltanat]', e); }
  gameoverScreen.classList.add("visible");

  // Rating prompt — her 3. oyundan sonra, en az 2 yıl hayatta kaldıysa göster
  const gamesPlayed = parseInt(localStorage.getItem('sadrazam_games_played') || '0') + 1;
  localStorage.setItem('sadrazam_games_played', String(gamesPlayed));
  _weekLogGame(year); // N-E4 haftalık özet bildirimi için (8 Ekim 2026)
  const alreadyRated = localStorage.getItem('sadrazam_rated');
  if (!alreadyRated && gamesPlayed % 3 === 0 && year >= 2) {
    setTimeout(() => showRatingPrompt(), 2500);
  }
}

// ── Ölüm ekranı ekleri (7 Ekim 2026): K1 saltanat unvanı · Y2 ders + sıradaki hedef · A7 kozmetik önizleme ──
// Hepsi yalnız görüntü; kurallara, sayılara ve kayda (unvan dışında) dokunmaz.

// K1: saltanat boyunca hangi zümrenin kayrıldığı (checkCurse içinde sayılır, kayıtta cag.rf)
let _reignFav = { saray: 0, "yeniçeri": 0, ulema: 0, hazine: 0 };
const REIGN_TITLES = {
  saray:   { tr: "Sarayın Gölgesi", en: "Shadow of the Palace",
             qtr: "Sultan'ın kulağı hep ondaydı; Divan onu saray adamı bildi.", qen: "The Sultan's ear was always his; the Divan knew him as a man of the palace." },
  "yeniçeri": { tr: "Yeniçerinin Babası", en: "Father of the Janissaries",
             qtr: "Ocak onu kendinden saydı; kazanlar onun adıyla kaynadı.", qen: "The Corps counted him as one of their own; the cauldrons boiled in his name." },
  ulema:   { tr: "Ulemanın Dostu", en: "Friend of the Ulema",
             qtr: "Medreseler ona dua etti; fetvalar hep onun yanında çıktı.", qen: "The madrasas prayed for him; every fatwa came down on his side." },
  hazine:  { tr: "Hazinenin Bekçisi", en: "Keeper of the Treasury",
             qtr: "Kasayı Divan'dan çok sevdi; ordu maaş bekledi, o defter tuttu.", qen: "He loved the treasury more than the Divan; the army waited for pay while he kept ledgers." },
  denge:   { tr: "Divanın Terazisi", en: "Scales of the Divan",
             qtr: "Kimseyi kayırmadı, kimseyi küstürmedi; terazinin iki kefesi hep eşitti.", qen: "He favoured no one and offended no one; the two pans of the scale stayed level." },
  kisa:    { tr: "Kısa Mühür", en: "The Brief Seal",
             qtr: "Mühür eline yeni değmişti ki geri alındı.", qen: "The seal had barely touched his hand before it was taken back." },
};
function _reignTitleId() {
  const tot = Object.values(_reignFav).reduce((a, b) => a + b, 0);
  if (tot < 10) return "kisa";
  let best = null, bv = -1;
  for (const [k, v] of Object.entries(_reignFav)) if (v > bv) { bv = v; best = k; }
  return (bv / tot) >= 0.36 ? best : "denge";
}
function _renderReignTitle(panel, after) {
  let el = document.getElementById("gameover-unvan");
  if (!el) { el = document.createElement("div"); el.id = "gameover-unvan"; }
  after.insertAdjacentElement("afterend", el);
  const en = window.LANG === 'en', id = _reignTitleId(), t = REIGN_TITLES[id];
  const sid = selectedSultan && selectedSultan.id;
  const sName = sid ? ((en && window.EN_SULTANS && window.EN_SULTANS[sid]) ? window.EN_SULTANS[sid].name : selectedSultan.name) : "";
  const st = (k) => Math.max(0, Math.min(100, Math.round(stats[k] ?? 0)));
  const yrs = `${year} ${en ? (year === 1 ? "YEAR" : "YEARS") : "YIL"}`;
  el.className = "gu-" + id;
  el.innerHTML = `<div class="gu-kick">${en ? "YOUR TITLE" : "UNVANIN"}${sName ? " · " + sName.toLocaleUpperCase(en ? "en" : "tr") : ""} · ${yrs}</div>
    <div class="ferman gu-seal"><div class="famt">${id === "denge" ? "⚖" : id === "kisa" ? "I" : "✦"}</div></div>
    <div class="gu-title">${en ? t.en : t.tr}</div>
    <div class="gu-quote">“${en ? t.qen : t.qtr}”</div>
    <div class="gu-stats"><div><b>${st("saray")}</b>${en ? "PALACE" : "SARAY"}</div><div><b>${st("yeniçeri")}</b>${en ? "ARMY" : "ORDU"}</div><div><b>${st("ulema")}</b>${en ? "CLERGY" : "ULEMA"}</div><div><b>${st("hazine")}</b>${en ? "TREASURY" : "HAZİNE"}</div></div>`;
  window._lastReignTitle = en ? t.en : t.tr;
  _an("reign_title", { t: id, year });
  return el;
}

// Y2: ölüm sebebine göre tek somut ders + Devletin Kaderi'nden sıradaki hedef
const DEATH_LESSONS = {
  saray_0:      ["Saray sıfıra indi: Sultan'ın güveni bitti. Saray 25'in altına inince Sultan'ın isteklerini kabul eden ve sarayı ödüllendiren seçenekleri tart.",
                 "The Palace fell to zero: the Sultan's trust ran out. When the Palace drops below 25, weigh the choices that grant the Sultan's wishes and reward the court."],
  saray_100:    ["Saray çok güçlendi ve tahtı gölgeledi. Saray 75'i geçince sarayı kısan, ordu ya da halktan yana seçenekleri kolla.",
                 "The Palace grew too strong and overshadowed the throne. Above 75, look for choices that curb the court and side with the army or the people."],
  yeniceri_0:   ["Ordu dağıldı. Ordu 25'in altına inince maaş, sefer ve ocak kararlarında yeniçeriden yana olanı seç; Mehter Kösü de burada kurtarır.",
                 "The army scattered. Below 25, side with the Janissaries on pay, campaign and barracks decisions; the Kettle Drum also saves you here."],
  yeniceri_100: ["Ocak fazla güçlendi ve kazan kaldırdı. Ordu 75'i geçince yeniçeriyi kısan seçenekleri seç.",
                 "The Corps grew too strong and overturned the cauldrons. Above 75, pick the choices that rein in the Janissaries."],
  ulema_0:      ["Ulema desteğini çekti. Ulema 25'in altına inince Şeyhülislam ve medrese kararlarında onlardan yana ol.",
                 "The clergy withdrew their support. Below 25, side with the Şeyhülislam and the madrasas."],
  ulema_100:    ["Ulema Divan'a hükmetti. Ulema 75'i geçince fetvaya değil devlete yaslanan seçenekleri seç.",
                 "The clergy came to rule the Divan. Above 75, choose what leans on the state rather than the fatwa."],
  hazine_0:     ["Hazine tükendi. Hazine 25'in altına inince vergi, inşaat ve sefer kararlarında Hazine'yi koruyan seçeneği tart; Tahkik burada işe yarar.",
                 "The treasury ran dry. Below 25, weigh the choice that protects the Treasury on tax, building and campaign decisions; an Inquiry helps here."],
  hazine_100:   ["Kasa taştı ve zimmetle suçlandın. Hazine 75'i geçince harcamayı seç: inşaat, maaş, sefer.",
                 "The coffers overflowed and you were accused of embezzlement. Above 75, choose to spend: buildings, pay, campaigns."],
  saglik:       ["Sıhhatin tükendi. Dört güç 35 ile 65 arasındayken sıhhat toparlanır; Hekimbaşı'nın dinlenme teklifini geri çevirme.",
                 "Your health gave out. While all four powers stay between 35 and 65 your health recovers; don't turn down the Chief Physician's rest."],
  azil:         ["Sultan'ın sabrı tükendi. Fermanı yerine getirmek sabrı artırır; Tahkik'i sabrı düşükken az kullan.",
                 "The Sultan's patience ran out. Fulfilling his decree raises it; use Inquiries sparingly when patience is low."],
  sultan_guc:   ["Sultan'ın gözünde fazla güçlendin: sabrı 100'e ulaştı. 85'te gelen uyarıdan sonra sabrı biraz harca; Tahkik bunu yapar.",
                 "You grew too powerful in the Sultan's eyes: his patience reached 100. After the warning at 85, spend a little of it; an Inquiry does that."],
  padisah_red:  ["Padişah'ın ziyaret isteğini geri çevirmek bu kez ölümcül oldu.",
                 "Refusing the Sultan's visit proved fatal this time."],
  sehzade:      ["Şehzadenin hamlesi tuttu. Meydan okumayı kabul etmek yazı turaydı; diğer seçenekler daha güvenliydi.",
                 "The Prince's gambit worked. Accepting his challenge was a coin toss; the other options were safer."],
};
function _nextGoalHTML(en) {
  const d = _asirGet();
  const k = ASIR_KNOTS.find(x => !(d.knots[x.id] && _asirGood(d.knots[x.id].r)));
  if (!k) return "";
  const s = SULTANS.find(x => x.id === k.sultan);
  const sName = s ? ((en && window.EN_SULTANS && window.EN_SULTANS[s.id]) ? window.EN_SULTANS[s.id].name : s.name) : "";
  const lock = s && s.unlockSeals ? s.unlockSeals - _defterGet().seals : 0;
  const done = ASIR_KNOTS.filter(x => d.knots[x.id] && _asirGood(d.knots[x.id].r)).length;
  const sub = lock > 0
    ? (en ? `${sName} · ${lock} more seals in the Ledger to unlock` : `${sName} · açmak için Defter'de ${lock} mühür daha`)
    : (en ? `Reach year ${k.y} with ${sName}` : `${sName} ile ${k.y}. yıla ulaş`);
  return `<div class="gl-next"><span class="gl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M4 19h16M6 19V10l6-4.5 6 4.5v9M10 19v-5h4v5"/></svg></span>
    <div><b>${en ? "NEXT GOAL" : "SIRADAKİ HEDEF"} · ${done}/${ASIR_KNOTS.length}</b><span>${en ? k.en : k.tr} ${k.cal}</span><small>${sub}</small></div></div>`;
}
function _renderDeathLesson(panel, after) {
  let el = document.getElementById("gameover-lesson");
  const en = window.LANG === 'en';
  const les = DEATH_LESSONS[_deathCause];
  const next = isPasaMode ? "" : _nextGoalHTML(en);
  if (!les && !next) { el?.remove(); return null; }
  if (!el) { el = document.createElement("div"); el.id = "gameover-lesson"; }
  after.insertAdjacentElement("afterend", el);
  const icon = { saray: "icon-saray", yeniceri: "icon-ordu", ulema: "icon-ulema", hazine: "icon-hazine" }[String(_deathCause || "").split("_")[0]];
  el.innerHTML = (les ? `<div class="gl-les">${icon ? `<img src="assets/icons/${icon}.png" alt="">` : `<span class="gl-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v5M12 16.2h.01"/></svg></span>`}
      <div><b>${en ? "NEXT TIME" : "BİR DAHAKİ SEFERE"}</b><span>${les[en ? 1 : 0]}</span></div></div>` : "") + next;
  return el;
}

// E: bu saltanatın emaneti hâlâ alınmadıysa ölüm ekranında A7 yerine emanet teklifi çıkar (true = çizildi)
function _renderEmanetOffer(panel, after) {
  const offer = _emanetOfferEl("olum");
  let el = document.getElementById("gameover-cosm");
  if (!offer) return false;
  if (!el) { el = document.createElement("div"); el.id = "gameover-cosm"; }
  after.insertAdjacentElement("afterend", el);
  el.className = "go-emanet"; el.innerHTML = ""; el.appendChild(offer);
  return true;
}
// A7: sahip olunmayan bir kozmetiği bu saltanatın kendi görüntüsüyle göster (ilk oyunda yok)
function _renderCosmPreview(panel, after) {
  let el = document.getElementById("gameover-cosm");
  let games = 0; try { games = parseInt(localStorage.getItem('sadrazam_games_played') || '0', 10); } catch (e) {}
  const free = Object.keys(COSMETICS).filter(id => id === "cini" ? !_ciniAll() : id === "oda" ? !_odaAll()
    : id === "kaftan" ? !_kaftanAll() : id === "kalem" ? !_kalemAll() : id === "tugra" ? !_tugraAll() : !_cosmOwned(id));
  if (!AKCE_SYSTEM_ENABLED || games < 1 || !free.length) { el?.remove(); return; }
  if (!el) { el = document.createElement("div"); el.id = "gameover-cosm"; }
  el.className = "";
  after.insertAdjacentElement("afterend", el);
  const en = window.LANG === 'en', id = free[games % free.length], c = COSMETICS[id];
  const cf = id === "cini" ? CINI_FRAMES.find(f => !_ciniOwned(f.k)) : null; // tek tek satılan desenlerden sahip olunmayan ilki
  const rm = id === "oda" ? ODA_ROOMS.find(r => !_odaOwned(r.k)) : null; // F-A: sahip olunmayan ilk oda
  // 6 Kasım 2026: kaftan/kalem/tuğra da artık ayrı ayrı satılıyor — cf/rm ile aynı mantık, sahip olunmayan ilk varyant
  const kv = id === "kaftan" ? c.opts.map(([k, tr, enN, price]) => ({ k, tr, en: enN, price })).find(x => !_kaftanOwnedK(x.k))
    : id === "kalem" ? c.opts.map(([k, tr, enN, price]) => ({ k, tr, en: enN, price })).find(x => !_kalemOwnedK(x.k))
    : id === "tugra" ? c.opts.map(([k, tr, enN, price]) => ({ k, tr, en: enN, price })).find(x => !_tugraOwnedK(x.k))
    : null;
  const price = cf ? cf.price : rm ? rm.price : kv ? kv.price : c.price;
  const chr = (currentCard && currentCard.character && !String(currentCard.character).includes("/")) ? currentCard.character : "1-sultan";
  const prev = rm ? `<div class="cp-thumb cp-oda" style="background-image:url('assets/oda/oda-${rm.k}-on.jpg')"></div>`
    : id === "kaftan"
    ? `<div class="cp-thumb cp-death" style="background-image:url('assets/deaths/death-${_deathSceneImage(_deathCause || "saray_0")}.jpg')"><img class="cosm-kaftan cp-kaftan" src="${KAFTAN_IMG[kv.k]}" alt=""></div>`
    : id === "cini"
      ? `<div class="cp-thumb cp-card cf-card has-frame frame-${cf.k}"><img src="assets/characters/${encodeURIComponent(chr)}.jpg" alt="" onerror="this.src='assets/characters/1-sultan.jpg'"></div>`
      : id === "tugra" ? `<div class="cp-thumb cp-tg"><img src="${_tugraFor(kv.k) || c.icon}" alt=""></div>`
      : id === "kedi" ? `<div class="cp-thumb cp-cat"><img src="assets/cat/cat-full.png" alt=""></div>`
      : id === "kalem" ? `<div class="cp-thumb cp-pen"><img src="${KALEM_IMG[kv.k]}" alt=""></div>`
      : (id === "bar" || id === "toz") ? `<div class="cp-thumb cp-pen"><img src="${c.icon}" alt=""></div>`
      : `<div class="cp-thumb cp-gild"><span class="cp-dc">${en ? "T" : "S"}</span><i></i><i></i><i></i><i></i></div>`;
  el.innerHTML = `${prev}<div class="cp-info"><div class="cp-kick">${en ? "IT COULD HAVE LOOKED LIKE THIS" : "BÖYLE DE GÖRÜNEBİLİRDİ"}</div>
    <div class="cp-name">${en ? c.en : c.tr}${cf ? ` · ${en ? cf.en : cf.tr}` : rm ? ` · ${en ? rm.en : rm.tr}` : kv ? ` · ${en ? kv.en : kv.tr}` : ""}</div><div class="cp-desc">${en ? c.den : c.dtr}</div>
    <button type="button" class="mi-buy cp-buy">${price} ${AKCE_COIN_SVG}</button><div class="cp-msg" aria-live="polite"></div></div>`;
  const btn = el.querySelector(".cp-buy"), msg = el.querySelector(".cp-msg");
  btn.onclick = () => {
    if (cf ? _ciniOwned(cf.k) : rm ? _odaOwned(rm.k) : kv ? (id === "kaftan" ? _kaftanOwnedK : id === "kalem" ? _kalemOwnedK : _tugraOwnedK)(kv.k) : _cosmOwned(id)) return;
    if (!spendAkce(price)) {
      msg.textContent = en ? `You need ${price} akce.` : `${price} akçe gerekiyor.`;
      showAkceScreen();
      setTimeout(_marketShowAkce, 250);
      return;
    }
    if (cf) _ciniBuy(cf.k);
    else if (rm) _odaBuy(rm.k);
    else if (kv) (id === "kaftan" ? _kaftanBuy : id === "kalem" ? _kalemBuy : _tugraBuy)(kv.k);
    else { const o = _cosmGet(); o[id] = true; if (c.opts) o[id + "Sel"] = c.opts[0][0]; _cosmSet(o); }
    if (id === "kedi") setTimeout(() => DivanCat.walk(true), 800);
    if (window.playSelectConfirm) playSelectConfirm();
    updateAkceUI(); _applyCosmetics();
    _an("cosmetic_buy", { id: cf ? "cini_" + cf.k : rm ? "oda_" + rm.k : kv ? id + "_" + kv.k : id, where: "gameover" });
    btn.disabled = true; btn.textContent = en ? "YOURS" : "SENİN";
    msg.textContent = en ? "It is yours. Change it any time in the Market." : "Artık senin. Market'ten istediğin zaman değiştirebilirsin.";
  };
}

function getDynamicDeathTitle(reason) {
  const isEN = window.LANG === 'en';
  if (_deathCause === "emeklilik") return isEN ? "AN HONOURABLE FAREWELL" : "ONURLU VEDA";
  // EN metinlerde Türkçe anahtar kelime yok: başlığı ölüm sebebinden seç (TR davranışı aynen kalır)
  if (isEN) {
    const byCause = { saray_0: "EXECUTION ORDER ARRIVED", padisah_red: "EXECUTION ORDER ARRIVED", sultan_guc: "MIDNIGHT'S END",
      yeniceri_100: "THE THRONE HAS FALLEN", yeniceri_0: "ISTANBUL HAS FALLEN", ulema_0: "THE PEOPLE RISE",
      hazine_0: "THE TREASURY IS EMPTY", azil: "THE DISMISSAL ORDER" };
    if (byCause[_deathCause]) return byCause[_deathCause];
  }
  if (reason.includes("idam"))                                    return isEN ? "EXECUTION ORDER ARRIVED"              : "İDAM FERMANI GELDİ";
  if (reason.includes("cellat"))                                  return isEN ? "MIDNIGHT'S END"                       : "GECE YARISI SONU";
  if (reason.includes("isyan") || reason.includes("Yeniçeri"))    return isEN ? "THE THRONE HAS FALLEN"                : "TAHT DEVRİLDİ";
  if (reason.includes("linç") || reason.includes("dinsizlik"))    return isEN ? "THE PEOPLE RISE"                      : "HALK AYAKTA";
  if (reason.includes("düşman") || reason.includes("surlarına"))  return isEN ? "ISTANBUL HAS FALLEN"                  : "İSTANBUL DÜŞTÜ";
  if (reason.includes("iflas"))                                   return isEN ? "THE TREASURY IS EMPTY"                : "HAZİNE BOŞALDI";
  if (reason.includes("zimmet"))                                  return isEN ? "THE ACCUSATION ARRIVED"               : "SUÇLAMA GELDİ";
  if (reason.includes("ihanet") || reason.includes("şikâyet"))    return isEN ? "BETRAYAL EXPOSED"                     : "İHANET AÇIĞA ÇIKTI";
  if (reason.includes("sürgün") || reason.includes("azletti"))    return isEN ? "THE DISMISSAL ORDER"                  : "AZIL FERMANI";
  return isEN ? "YOUR TENURE AS GRAND VIZIER HAS ENDED" : "SADRAZAMLIK SONA ERDİ";
}

// ── Başarımlar ────────────────────────────────────────────────────
// Eski kayıtlar ölüm METNİNİ saklıyordu (deathsSeen) — sebebe çevir ki ilerleme kaybolmasın.
function _deathCausesFromCrossGame(cg) {
  if (Array.isArray(cg.deathCauses)) return cg.deathCauses;
  const out = new Set();
  const pools = [DEATH_TEXTS, window.EN_DEATH_TEXTS || {}];
  const special = [["Bedeniniz", "saglik"], ["Your body", "saglik"], ["Sultan seni azletti", "azil"],
    ["urganı iki cellat", "sultan_guc"], ["BRE DEYYUS", "padisah_red"], ["Şehzadenin hamlesi", "sehzade"],
    ["Prince's gambit", "sehzade"], ["yanlış oda", "yanlis_oda"]];
  (cg.deathsSeen || []).forEach(t => {
    if (typeof t !== "string") return;
    for (const pool of pools) for (const [k, arr] of Object.entries(pool)) {
      if ((arr || []).some(x => t.startsWith(x))) out.add(k);
    }
    for (const [needle, k] of special) if (t.includes(needle)) out.add(k);
  });
  return [...out];
}

function buildAchievementState(deathReason) {
  const cg = getCrossGameData();
  return {
    year, stats, isPasaMode, pasaPromoted, cursedEver, sultanId: selectedSultan?.id,
    traitorInvestigated, seenCharacters, receivedLetters, chanceCardsPlayed,
    chanceStreak, chainsCompleted, warVictory, warWins: warVictories, scUsed: _scUsedThisGame, itemsUsed, uniqueItemsCollected,
    fermanDone: _fermanDoneThisGame, cardsPlayed,
    minHazine, maxSaray, maxHazine, minAnyStat, characterMemory,
    deathReason: deathReason || "",
    deathCause: _deathCause,
    secretsRevealed: [_halkSevgisiShownThisGame, _casusAgiShownThisGame, traitorInvestigated >= 2, _knotIdsSeenThisGame.size > 0].filter(Boolean).length,
    // Cross-game
    deathsSeen: [...new Set([...(cg.deathsSeen||[]), ...(deathReason?[deathReason]:[])])],
    deathCauses: [...new Set([..._deathCausesFromCrossGame(cg), ...(_deathCause && _deathCause !== "free_limit" ? [_deathCause] : [])])],
    totalCurses: (cg.totalCurses||0) + (cursedEver?1:0),
    memCorrect: cg.memCorrect || 0,
    otekiBeat: cg.otekiBeat || 0, otekiExile: cg.otekiExile || 0,
    dipMet: _dipGlobal().met.length, dipRefused: _dipGlobal().refused, dipTreaties: (_dipState && _dipState.treaties.length) || 0,
  };
}

// ── E4 (8 Ekim 2026): başarım ilerleme çubukları ─────────────────────────
// Her oyun sonunda ölçülerin EN İYİSİ saklanır (sadrazam_ach_best); kilitli başarımda "7 / 12" çubuğu.
// Ölçü, başarımın koşuluyla birebir aynı; iki koşullu başarımlarda (yanıltmasın diye) çubuk yok.
const ACH_BEST_KEY = "sadrazam_ach_best";
const ACH_PROGRESS = {
  first_step: ["ferman", 1], three_years: ["yearNoSc", 3], five_chars: ["chars", 12], first_letter: ["letters", 2],
  first_chance: ["chance", 3], first_death: ["cards", 48], item_user: ["items", 3], saray_high: ["maxSaray3", 90],
  chain_complete: ["chains", 3], traitor_found: ["traitor", 3], war_victory: ["wars", 2], all_letters: ["letters", 4],
  ten_years: ["year", 10], kanuni_ten: ["year_kanuni", 10], yavuz_eight: ["year_yavuz", 8], murad_treasure: ["hz_murad3", 90],
  all_deaths: ["@deaths", 8], curse_master: ["@curses", 5], no_curse: ["yearNoCurse", 5], sabir_imtihani: ["yearNoCurse", 15],
  legend: ["year", 20], all_chars: ["chars", 26], item_collector: ["uniq", 5], gizli_ustat: ["secrets", 3],
  memory_sharp: ["@mem", 8], oteki_reader: ["@oteki", 5], dip_all: ["@dip", 5], rival_five: ["rival", 8], diplomat: ["elci", 6], deli_dervis_right: ["dervis", 3],
};
function _achBestGet() { try { const o = JSON.parse(localStorage.getItem(ACH_BEST_KEY) || "{}"); return (o && typeof o === "object") ? o : {}; } catch (e) { return {}; } }
function _achBestUpdate(st) {
  const cm = st.characterMemory || {}, sum = (k) => ((cm[k] || {}).left || 0) + ((cm[k] || {}).right || 0);
  const m = {
    ferman: st.fermanDone || 0, year: st.year || 0, yearNoSc: st.scUsed ? 0 : (st.year || 0), chars: (st.seenCharacters && st.seenCharacters.size) || 0,
    letters: st.receivedLetters || 0, chance: st.chanceCardsPlayed || 0, cards: st.cardsPlayed || 0, items: st.itemsUsed || 0,
    maxSaray3: (st.year || 0) >= 3 ? (st.maxSaray || 0) : 0, chains: st.chainsCompleted || 0, traitor: st.traitorInvestigated || 0, wars: st.warWins || 0,
    yearNoCurse: st.cursedEver ? 0 : (st.year || 0), uniq: (st.uniqueItemsCollected && st.uniqueItemsCollected.size) || 0, secrets: st.secretsRevealed || 0,
    rival: sum("8-rakip-vezir"), elci: sum("7-yabanci-elci"), dervis: sum("25-deli_dervis"),
  };
  if (st.sultanId) { m["year_" + st.sultanId] = st.year || 0; if (st.sultanId === "murad3") m.hz_murad3 = st.maxHazine || 0; }
  const b = _achBestGet();
  for (const [k, v] of Object.entries(m)) if (typeof v === "number" && isFinite(v) && v > (b[k] || 0)) b[k] = v;
  b["@deaths"] = (st.deathCauses || []).length; b["@curses"] = st.totalCurses || 0; b["@mem"] = st.memCorrect || 0; b["@dip"] = st.dipMet || 0; b["@oteki"] = st.otekiBeat || 0;
  try { localStorage.setItem(ACH_BEST_KEY, JSON.stringify(b)); } catch (e) {}
}
function _achProgress(id) {
  const p = ACH_PROGRESS[id]; if (!p) return null;
  const b = _achBestGet(); let cur = +b[p[0]] || 0;
  if (p[0] === "@mem") { try { cur = getCrossGameData().memCorrect || cur; } catch (e) {} }
  if (p[0] === "@dip") { try { cur = _dipGlobal().met.length; } catch (e) {} }
  if (p[0] === "@oteki") { try { cur = getCrossGameData().otekiBeat || 0; } catch (e) {} }
  if (p[0] === "@deaths") { try { cur = _deathCausesFromCrossGame(getCrossGameData()).length; } catch (e) {} }
  if (p[0] === "@curses") { try { cur = getCrossGameData().totalCurses || 0; } catch (e) {} }
  return [Math.min(cur, p[1]), p[1]];
}
function checkAchievements(deathReason) {
  const state = buildAchievementState(deathReason);
  try { _achBestUpdate(state); } catch (e) {}
  // Cross-game güncelle
  updateCrossGame({
    deathsSeen: state.deathsSeen,
    deathCauses: state.deathCauses,
    totalCurses: cursedEver ? 1 : 0,
  });

  const saved = JSON.parse(localStorage.getItem("sadrazam_achievements") || "[]");
  const newlyUnlocked = [];
  ACHIEVEMENTS.forEach(a => {
    if (!saved.includes(a.id) && a.check(state)) {
      saved.push(a.id);
      newlyUnlocked.push(a);
    }
  });
  localStorage.setItem("sadrazam_achievements", JSON.stringify(saved));
  newlyUnlocked.forEach(a => GameCenter.reportAchievement(a.id));
  return newlyUnlocked;
}

function showAchievementToast(a) {
  Haptics.achievement();
  const tierColors = { bronze:"#cd7f32", silver:"#aaa", gold:"#C9A227", platinum:"#e5e4e2", secret:"#9b59b6" };
  const color = tierColors[a.tier] || "#C9A227";
  const toast = document.createElement("div");
  toast.className = "achievement-toast";
  const _isENach = window.LANG === 'en';
  const _aEN = (_isENach && window.EN_ACHIEVEMENTS && window.EN_ACHIEVEMENTS[a.id]) || {};
  const _aName = _aEN.name || a.name;
  const _secretLabel = _isENach ? 'Secret Achievement' : 'Gizli Başarım';
  // K7 (7 Ekim 2026): mühür töreni — kademe renginde balmumu mühür basılır, halka yayılır
  const _tierTR = { bronze: "BRONZ", silver: "GÜMÜŞ", gold: "ALTIN", platinum: "PLATİN", secret: "GİZLİ" };
  const _tierLbl = a.tier === 'secret' ? _secretLabel.toLocaleUpperCase(_isENach ? 'en' : 'tr') : (_isENach ? String(a.tier).toUpperCase() : (_tierTR[a.tier] || String(a.tier).toUpperCase()));
  toast.classList.add("ach-seal", "t-" + a.tier);
  toast.style.setProperty("--tier", color);
  toast.innerHTML = `<span class="as-ring"></span><span class="as-seal"><span class="as-ic">${a.icon}</span></span>
    <span class="as-txt"><span class="as-k">${_isENach ? "ACHIEVEMENT" : "BAŞARIM"} · ${_tierLbl}</span><span class="as-n">${_aName}</span></span>`;
  document.body.appendChild(toast);
  if (window.playAchievement) playAchievement();
  setTimeout(() => toast.remove(), 3400);
}

function renderAchievementBadges() {
  const saved = JSON.parse(localStorage.getItem("sadrazam_achievements") || "[]");
  if (!saved.length) return;

  let section = document.getElementById("achievements-section");
  if (!section) {
    section = document.createElement("div");
    section.id = "achievements-section";
    const panel = document.getElementById("gameover-panel");
    if (panel) {
      const restartBtn = document.getElementById("restart-btn");
      panel.insertBefore(section, restartBtn);
    }
  }
  section.innerHTML = "";

  const title = document.createElement("div");
  title.style.cssText = "font-family:'Alegreya SC',serif;font-size:10px;color:rgba(201,162,39,0.5);letter-spacing:2px;text-transform:uppercase;margin-bottom:6px;text-align:center;";
  title.textContent = window.LANG === 'en' ? "ACHIEVEMENTS EARNED" : "KAZANILAN BAŞARIMLAR";
  section.appendChild(title);

  const badgesDiv = document.createElement("div");
  badgesDiv.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;justify-content:center;";
  saved.forEach(id => {
    const a = ACHIEVEMENTS.find(x => x.id === id);
    if (a) {
      const badge = document.createElement("div");
      badge.className = "achievement-badge tier-" + a.tier;
      const _badgeEN = (window.LANG === 'en' && window.EN_ACHIEVEMENTS && window.EN_ACHIEVEMENTS[a.id]) || {};
      badge.innerHTML = a.icon + " " + (_badgeEN.name || a.name);
      badge.title = _badgeEN.desc || a.desc;
      badgesDiv.appendChild(badge);
    }
  });
  section.appendChild(badgesDiv);
}

// ── Ölüm Arşivi ───────────────────────────────────────────────────
function saveDeathArchive(reason) {
  const _isENdeath = window.LANG === 'en';
  const _enS = (_isENdeath && window.EN_SULTANS && selectedSultan) ? window.EN_SULTANS[selectedSultan.id] : null;
  const _sultanName = _enS ? _enS.name : (selectedSultan ? selectedSultan.name : "—");
  const _advisorNames = selectedAdvisors.map(a => {
    if (_isENdeath && window.EN_ADVISORS && window.EN_ADVISORS[a.id]) return window.EN_ADVISORS[a.id].name;
    return a.name;
  }).join(", ");
  const archive = JSON.parse(localStorage.getItem("sadrazam_deaths") || "[]");
  archive.unshift({
    year,
    reason: reason.slice(0, 80),
    sultan: _sultanName,
    advisors: _advisorNames,
    date: new Date().toLocaleDateString(_isENdeath ? "en-US" : "tr")
  });
  // Max 10
  if (archive.length > 10) archive.pop();
  localStorage.setItem("sadrazam_deaths", JSON.stringify(archive));
}

function renderDeathArchive() {
  const archive = JSON.parse(localStorage.getItem("sadrazam_deaths") || "[]").slice(1, 4); // son 3 (1 = şimdiki)
  if (!archive.length) return;

  let section = document.getElementById("death-archive-section");
  if (!section) {
    section = document.createElement("div");
    section.id = "death-archive-section";
    const panel = document.getElementById("gameover-panel");
    if (panel) {
      const restartBtn = document.getElementById("restart-btn");
      panel.insertBefore(section, restartBtn);
    }
  }
  const _isENarch = window.LANG === 'en';
  section.innerHTML = `<div class="death-archive-title">${_isENarch ? 'PAST DEATHS' : 'GEÇMİŞ ÖLÜMLER'}</div>`;

  archive.forEach(d => {
    const entry = document.createElement("div");
    entry.className = "death-entry";
    const _yearStr = _isENarch ? `${d.year} years` : `${d.year} yıl`;
    entry.innerHTML = `<strong>${d.sultan}</strong> · ${_yearStr} · ${d.date}<br><span>${d.reason}</span>`;
    section.appendChild(entry);
  });
}

// ── Epilog (Tarihçilerin Notu) ─────────────────────────────────────
const EPILOG_STAT_LABEL_TR = { saray: "Saray", "yeniçeri": "Ordu", ulema: "Ulema", hazine: "Hazine" };
const EPILOG_STAT_LABEL_EN = { saray: "the Palace", "yeniçeri": "the Army", ulema: "the Clergy", hazine: "the Treasury" };

function getEpilogText() {
  const isEN = window.LANG === 'en';
  const lines = [];

  const enS = (isEN && window.EN_SULTANS && selectedSultan) ? window.EN_SULTANS[selectedSultan.id] : null;
  const sultanName = enS ? enS.name : (selectedSultan ? selectedSultan.name : "Sultan");
  lines.push(isEN
    ? `${year} years as Grand Vizier under ${sultanName} have been recorded in the Divan registers.`
    : `${sultanName} döneminde geçen ${year} yıllık sadrazamlığınız Divan kayıtlarına şöyle geçti:`);

  const entries = Object.entries(stats);
  if (entries.length) {
    const highest = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
    const lowest  = entries.reduce((a, b) => (b[1] < a[1] ? b : a));
    if (highest[0] !== lowest[0]) {
      lines.push(isEN
        ? `${EPILOG_STAT_LABEL_EN[highest[0]]} remembers you fondly; ${EPILOG_STAT_LABEL_EN[lowest[0]]} does not.`
        : `${EPILOG_STAT_LABEL_TR[highest[0]]} sizi iyi anıyor; ${EPILOG_STAT_LABEL_TR[lowest[0]]} ise pek değil.`);
    }
  }

  let best = null, worst = null;
  for (const [k, mem] of Object.entries(characterMemory || {})) {
    if (!mem || /^\d+-/.test(k)) continue; // yalnızca insan-okunur isim anahtarları
    const net = (mem.right || 0) - (mem.left || 0);
    if (!best  || net > best.net)  best  = { name: k, net };
    if (!worst || net < worst.net) worst = { name: k, net };
  }
  if (best && best.net >= 3) {
    lines.push(isEN ? `Your closest ally in the Divan was ${best.name}.` : `Divan'daki en güçlü bağınız ${best.name} ile kuruldu.`);
  }
  if (worst && worst.net <= -3 && worst.name !== best?.name) {
    lines.push(isEN ? `Your deepest rivalry was with ${worst.name}.` : `En derin husumetiniz ${worst.name} ile oldu.`);
  }

  lines.push(isEN
    ? `You crossed paths with ${seenCharacters.size} figures of the court.`
    : `Divan'da ${seenCharacters.size} farklı simayla yüzleştiniz.`);

  return lines;
}

// ── Vakayiname (27 Eylül 2026) ───────────────────────────────────────
// Oyun boyunca önemli olaylar kaydedilir (Hicri yıl + mevsim, TR/EN metin,
// önem puanı); ölüm ekranında en önemli 7'si kronolojik sırayla bir Osmanlı
// tarih kitabı sayfası olarak yazılır. Puan: birleşik olay 5, kriz ve geri
// dönen sonuç 4, sonuç doğuran karar ve olay 3, iz bırakan karar 1.
const CHRONICLE_MAX = 60, CHRONICLE_SHOW_BASE = 7;
// Gümüş Mürekkep avantajı (13 Kasım 2026): takılıyken Vakayiname'de +1 ekstra satır (7 → 8).
function CHRONICLE_SHOW() { return CHRONICLE_SHOW_BASE + (_vakKey() === "gumus" ? 1 : 0); }
function _recordChronicle(c, dir, newFlags) {
  if (!c || !dir || c.type === "easter" || c.type === "padisah_ziyaret" || c._mem) return;
  const srcMap = _getConsequenceSources();
  let k = null, sc = 0;
  if (c.knot_of) { k = "knot"; sc = 5; }
  else if (c.is_crisis) { k = "crisis"; sc = 4; }
  else if (srcMap[c.id]) { k = "result"; sc = 4; }
  else if (c["triggers_on_" + dir]) { k = "seed"; sc = 3; }
  else if (c.is_event) { k = "event"; sc = 3; }
  else if ((newFlags || []).some(f => !/_resolved$/.test(f))) { k = "mark"; sc = 1; }
  if (!k) return;
  const tr = c[dir + "_text"], en = c[dir + "_text_en"];
  if (!tr) return;
  chronicle.push({ hy: hicriYear, y: year, s: getCurrentSeason(), k, sc,
    n: c.character_name || "", ne: c.character_name_en || c.character_name || "", t: tr, te: en || tr });
  if (chronicle.length > CHRONICLE_MAX) { // en düşük puanlı en eskiyi at
    let drop = 0; chronicle.forEach((e, i) => { if (e.sc < chronicle[drop].sc) drop = i; });
    chronicle.splice(drop, 1);
  }
  if (sc >= 3) { try { _nux5Once("sadrazam_nux5_event", window.LANG === 'en' ? "This line was written to the Chronicle for the first time" : "Bu satır Vakayiname'ye ilk kez yazıldı"); } catch (e) {} }
}
function _chronicleHTML() {
  const en = window.LANG === 'en';
  const esc = (t) => String(t).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const seasons = en ? SEASONS_EN : SEASONS_TR;
  // Puan sırasıyla doldur; sığmayan puan grubundan saltanat boyunca eşit
  // aralıklarla seç (hep en yeniler seçilirse ilk yıllar sayfadan düşüyordu)
  const all = chronicle.map((e, i) => ({ e, i }));
  let pick = [];
  for (const sc of [...new Set(all.map(x => x.e.sc))].sort((a, b) => b - a)) {
    const tier = all.filter(x => x.e.sc === sc), room = CHRONICLE_SHOW() - pick.length;
    if (room <= 0) break;
    if (tier.length <= room) { pick = pick.concat(tier); continue; }
    for (let j = 0; j < room; j++) pick.push(tier[room === 1 ? 0 : Math.round(j * (tier.length - 1) / (room - 1))]);
  }
  pick.sort((a, b) => a.i - b.i);
  const enS = (en && window.EN_SULTANS && selectedSultan) ? window.EN_SULTANS[selectedSultan.id] : null;
  const sultanName = enS ? enS.name : (selectedSultan ? selectedSultan.name : "Sultan");
  const start = (selectedSultan && SULTAN_HICRI_START[selectedSultan.id]) || hicriYear;
  const epilog = getEpilogText();
  const items = pick.length
    ? pick.map(({ e }) => `<li class="vk-${e.k}"><span class="vk-yr">${e.hy} · ${seasons[e.s] ? seasons[e.s].toLocaleUpperCase(en ? 'en' : 'tr') : ""}</span><br>${e.k === "knot" ? "✦ " : ""}${esc(en ? e.ne : e.n)} · “${esc(en ? e.te : e.t)}”</li>`).join("")
    : `<li class="vk-empty">${en ? "Nothing great enough to record was decided in so brief a vizierate." : "Bu kısa sadrazamlıkta kayda geçecek büyük bir karar alınamadı."}</li>`;
  return `<div class="vk-title">${en ? "CHRONICLE" : "VAKAYİNAME"}</div>
    <div class="vk-sub">${en ? `Grand Vizier under ${esc(sultanName)} · ${start}–${hicriYear} AH` : `${esc(sultanName)} devrinin sadrazamı · ${start}–${hicriYear} H.`}</div>
    <div class="vk-orn">✦ ✦ ✦</div>
    <p class="vk-intro">${esc(epilog[0] || "")}</p>
    <ol class="vk-list">${items}</ol>
    <div class="vk-end">${epilog.slice(1).map(l => `<p>${esc(l)}</p>`).join("")}</div>
    <div class="vk-stamps"><div class="vk-stamp"><b>${year}</b><span>${en ? (year === 1 ? "YEAR" : "YEARS") : "YIL"}</span></div><div class="vk-pseal">${_personalSealSVG()}</div></div>`;
}

function renderEpilog() {
  let section = document.getElementById("gameover-epilog");
  if (!section) {
    section = document.createElement("div");
    section.id = "gameover-epilog";
    const panel = document.getElementById("gameover-panel");
    if (panel) {
      const restartBtn = document.getElementById("restart-btn");
      panel.insertBefore(section, restartBtn);
    }
  }
  // Vakayiname sayfası (Tarihçilerin Notu cümleleri sayfanın açılışı ve kapanışı oldu)
  { const vk = _vakKey(); section.className = "vakayiname" + (vk ? " ink-" + vk : ""); }
  section.innerHTML = _chronicleHTML();
}

function saveHighScore() {
  const best = parseInt(localStorage.getItem("sadrazam_best_year") || "0");
  if (year > best) {
    localStorage.setItem("sadrazam_best_year", String(year));
  }
  // Ascension: 20+ yıl hayatta kalınca "Kadim Vezir +1" kilidi açılır
  if (year >= 20 && !isAscensionUnlocked()) {
    localStorage.setItem('sadrazam_ascension_unlocked', '1');
  }
}

// ── Paylaşım ─────────────────────────────────────────────────────
document.getElementById("share-btn").addEventListener("click", showShareMenu);
document.getElementById("btn-leaderboard")?.addEventListener("click", () => GameCenter.showLeaderboard());
document.getElementById("btn-invite-friend")?.addEventListener("click", inviteFriend);

const INVITE_SEND_REWARD = 3; // tek seferlik, davet eden kişiye; davet edilenin oynayıp oynamadığını doğrulayacak bir sunucumuz yok

function _maybeRewardInviteSend() {
  try {
    if (localStorage.getItem('sadrazam_invite_rewarded') === '1') return;
    localStorage.setItem('sadrazam_invite_rewarded', '1');
    addAkce(INVITE_SEND_REWARD);
    _notify(t('share.invite_reward'), 2400, "invite");
  } catch (e) {}
}

function inviteFriend() {
  const isEN = window.LANG === 'en';
  const text = t('share.invite_text');
  const url = isEN ? "https://apps.apple.com/app/id6783881003" : "https://apps.apple.com/tr/app/divan-sadrazam/id6783881003";
  try {
    if (navigator.share) {
      navigator.share({ title: "Divan: Sadrazam", text, url }).then(_maybeRewardInviteSend).catch(() => {});
      return;
    }
  } catch (e) {}
  try {
    navigator.clipboard.writeText(text + " " + url).catch(() => {});
    _notify(t('share.invite_copied'), 2200, "invite");
    _maybeRewardInviteSend();
  } catch (e) {}
}

function getShareText() {
  const _isENshare = window.LANG === 'en';
  const _enS = (_isENshare && window.EN_SULTANS && selectedSultan) ? window.EN_SULTANS[selectedSultan.id] : null;
  const sultanName = _enS ? _enS.name : (selectedSultan ? selectedSultan.name : "Sultan");
  if (_isENshare) {
    return `I survived ${year} years in Divan: Sadrazam during the reign of ${sultanName}!${window._lastReignTitle ? ` My title: “${window._lastReignTitle}”.` : ""} How long can YOU last? 🗡️\n\nDownload on the App Store!\nhttps://apps.apple.com/app/id6783881003`;
  }
  return `Divan: Sadrazam'da ${sultanName} döneminde ${year} yıl ayakta kalabildim!${window._lastReignTitle ? ` Unvanım: “${window._lastReignTitle}”.` : ""} Sen kaç yıl dayanabilirsin? 🗡️\n\nApp Store'dan İndir!\nhttps://apps.apple.com/tr/app/divan-sadrazam/id6783881003`;
}

function showShareMenu() {
  document.getElementById("share-menu")?.remove();
  const menu = document.createElement("div");
  menu.id = "share-menu";
  const _isENsm = window.LANG === 'en';
  menu.innerHTML = `
    <div id="share-menu-box">
      <div id="share-menu-title">${_isENsm ? 'SHARE' : 'PAYLAŞ'}</div>
      <button class="share-opt" id="share-story">${_isENsm ? 'Share as Story' : 'Hikâye Olarak Paylaş'}</button>
      <button class="share-opt" id="share-wp">WhatsApp</button>
      <button class="share-opt" id="share-x">X (Twitter)</button>
      <button class="share-opt" id="share-ferman">${_isENsm ? 'Share as Decree' : 'Ferman Olarak Paylaş'}</button>
      <button class="share-opt ghost" id="share-cancel">${_isENsm ? 'Cancel' : 'İptal'}</button>
    </div>`;
  document.body.appendChild(menu);

  const text = getShareText();
  const encoded = encodeURIComponent(text);
  let _storyPrep = null; // PY-A: hikâye görseli şimdiden hazırlansın
  try { _storyPrep = _storyBlob(); } catch (e) {}

  document.getElementById("share-wp").onclick = () => {
    menu.remove();
    window.open("https://api.whatsapp.com/send?text=" + encoded, "_blank");
  };
  document.getElementById("share-x").onclick = () => {
    menu.remove();
    window.open("https://x.com/intent/tweet?text=" + encoded, "_blank");
  };
  document.getElementById("share-story").onclick = async () => { // PY-A
    menu.remove();
    await shareStory(_storyPrep);
  };
  document.getElementById("share-ferman").onclick = async () => {
    menu.remove();
    await shareFerman();
  };
  document.getElementById("share-cancel").onclick = () => menu.remove();
  menu.addEventListener("click", e => { if (e.target === menu) menu.remove(); });
}

// ── PY-A Hikâye kartı (13 Aralık 2026): seni bitiren ölüm sahnesi tam ekran + yıl, sultan, sebep. 1080×1920 (Instagram hikâyesi).
// Ölüm sahnesiyle aynı görsel (_deathSceneImage) ve başlık (DEATH_TITLES); metin gameover-reason'dan (dil zaten doğru).
const STORY_W = 1080, STORY_H = 1920;
function _storyLoadImg(src) {
  return new Promise(res => {
    const im = new Image(); let done = false;
    const end = (v) => { if (!done) { done = true; res(v); } };
    im.onload = () => end(im); im.onerror = () => end(null);
    setTimeout(() => end(null), 4000);
    im.src = src;
  });
}
async function _storyFonts() {
  try {
    if (!document.fonts || !document.fonts.load) return;
    await Promise.race([
      Promise.all(['700 60px "Alegreya SC"', '400 40px "Alegreya SC"', 'italic 40px "Alegreya"', '400 40px "Alegreya"'].map(f => document.fonts.load(f))),
      new Promise(r => setTimeout(r, 2500)),
    ]);
  } catch (e) {}
}
function _storyWrap(c, text, maxW) {
  const words = String(text || "").split(/\s+/).filter(Boolean), lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
async function _storyCanvas() {
  const en = window.LANG === 'en';
  const key = _deathCause || "";
  const sceneKey = _deathSceneImage(key);
  const [img] = await Promise.all([_storyLoadImg("assets/deaths/death-" + sceneKey + ".jpg"), _storyFonts()]);
  const cv = document.createElement("canvas");
  cv.width = STORY_W; cv.height = STORY_H;
  const c = cv.getContext("2d");
  const W = STORY_W, H = STORY_H, CX = W / 2;
  const GOLD = "#E8C84A", GOLD_D = "rgba(232,200,74,0.55)", CREAM = "#F3E9D2";
  c.fillStyle = "#070511"; c.fillRect(0, 0, W, H);
  // Sahne: ekranı kaplar (cover), yatayda ortalı, dikeyde üste yakın (metin alt üçte birde)
  if (img && img.naturalWidth) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    c.drawImage(img, (W - dw) / 2, Math.min(0, (H - dh) * 0.3), dw, dh);
  }
  // Üst ve alt karartma (yazı okunaklı olsun)
  let g = c.createLinearGradient(0, 0, 0, 360);
  g.addColorStop(0, "rgba(7,5,17,0.82)"); g.addColorStop(1, "rgba(7,5,17,0)");
  c.fillStyle = g; c.fillRect(0, 0, W, 360);
  g = c.createLinearGradient(0, H * 0.42, 0, H);
  g.addColorStop(0, "rgba(7,5,17,0)"); g.addColorStop(0.38, "rgba(7,5,17,0.78)"); g.addColorStop(1, "rgba(7,5,17,0.97)");
  c.fillStyle = g; c.fillRect(0, H * 0.42, W, H * 0.58);
  // Kenar çerçevesi (çift altın hat)
  c.strokeStyle = "rgba(232,200,74,0.6)"; c.lineWidth = 3; c.strokeRect(36, 36, W - 72, H - 72);
  c.strokeStyle = "rgba(232,200,74,0.25)"; c.lineWidth = 1.5; c.strokeRect(50, 50, W - 100, H - 100);
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  const spaced = (t, px) => { try { c.letterSpacing = px + "px"; } catch (e) {} return t; };
  const unspace = () => { try { c.letterSpacing = "0px"; } catch (e) {} };
  // Üst: oyun adı
  c.font = '400 38px "Alegreya SC", Georgia, serif'; c.fillStyle = GOLD;
  c.fillText(spaced(en ? "DIVAN · GRAND VIZIER" : "DİVAN · SADRAZAM", 10), CX, 150); unspace();
  c.fillStyle = GOLD_D; c.fillRect(CX - 90, 180, 180, 2);

  // Alt blok — aşağıdan yukarı yerleştir (taşma olmasın)
  const MAXW = W - 200;
  const sultanName = (() => {
    const s = selectedSultan; if (!s) return "Sultan";
    const e = en && window.EN_SULTANS ? window.EN_SULTANS[s.id] : null;
    return (e && e.name) || s.name || "Sultan";
  })();
  const reason = (document.getElementById("gameover-reason")?.textContent || "").trim();
  const title = ((DEATH_TITLES[key] || DEATH_TITLES[sceneKey] || ["", ""])[en ? 1 : 0]) || (en ? "THE END OF A REIGN" : "SALTANATIN SONU");
  let y = H - 120;
  c.font = '400 30px "Alegreya SC", Georgia, serif'; c.fillStyle = "rgba(232,200,74,0.7)";
  c.fillText(spaced(en ? "HOW LONG CAN YOU LAST? · APP STORE" : "SEN KAÇ YIL DAYANIRSIN? · APP STORE", 4), CX, y); unspace();
  y -= 90;
  // Ölüm sebebi (en çok 4 satır)
  c.font = 'italic 40px "Alegreya", Georgia, serif'; c.fillStyle = "rgba(243,233,210,0.9)";
  let rl = _storyWrap(c, reason, MAXW);
  if (rl.length > 4) { rl = rl.slice(0, 4); let l = rl[3]; while (l && c.measureText(l + "…").width > MAXW) l = l.replace(/\s*\S+$/, ""); rl[3] = l + "…"; }
  for (let i = rl.length - 1; i >= 0; i--) { c.fillText(rl[i], CX, y); y -= 56; }
  y -= 30;
  c.fillStyle = GOLD_D; c.fillRect(CX - 140, y, 280, 2);
  y -= 50;
  // Sultan
  c.font = '400 40px "Alegreya SC", Georgia, serif'; c.fillStyle = CREAM;
  const sl = en ? `IN THE REIGN OF ${sultanName.toUpperCase()}` : `${sultanName.toLocaleUpperCase('tr')} DÖNEMİNDE`;
  const sll = _storyWrap(c, sl, MAXW);
  for (let i = sll.length - 1; i >= 0; i--) { c.fillText(sll[i], CX, y); y -= 52; }
  y -= 24;
  // Yıl (büyük)
  c.font = '400 44px "Alegreya SC", Georgia, serif'; c.fillStyle = GOLD;
  c.fillText(spaced(en ? (year === 1 ? "YEAR AS GRAND VIZIER" : "YEARS AS GRAND VIZIER") : "YIL SADRAZAMLIK", 6), CX, y); unspace();
  y -= 60;
  c.font = '700 230px "Alegreya SC", Georgia, serif'; c.fillStyle = CREAM;
  c.shadowColor = "rgba(0,0,0,0.6)"; c.shadowBlur = 24;
  c.fillText(String(year), CX, y);
  c.shadowBlur = 0;
  y -= 230 + 40;
  // Başlık (sahne başlığı)
  c.font = '700 60px "Alegreya SC", Georgia, serif'; c.fillStyle = GOLD;
  const tl = _storyWrap(c, String(title).toLocaleUpperCase(en ? 'en' : 'tr'), MAXW);
  for (let i = tl.length - 1; i >= 0; i--) { c.fillText(tl[i], CX, y); y -= 72; }
  y -= 10;
  c.font = '400 30px "Alegreya SC", Georgia, serif'; c.fillStyle = GOLD_D;
  c.fillText(spaced(en ? "THE END OF A REIGN" : "SALTANATIN SONU", 8), CX, y); unspace();
  cv._storyMeta = { sceneKey, img: !!img, top: y, title, reason, lines: rl.length, sultanName };
  return cv;
}
// Görsel, Paylaş menüsü açılırken hazırlanır: iOS paylaşım sayfası yalnız dokunuştan hemen sonra açılabiliyor
// (dokunuştan sonra görsel/yazı tipi yüklemesi beklenirse izin düşebilir).
function _storyBlob() {
  return _storyCanvas().then(cv => new Promise(res => cv.toBlob(b => res(b || null), "image/png"))).catch(e => { console.warn('[story]', e); return null; });
}
async function shareStory(prep) {
  _an("share_story", { cause: _deathCause || "?", year });
  const blob = await (prep || _storyBlob());
  if (!blob) return;
  const file = new File([blob], "sadrazam-hikaye.png", { type: "image/png" });
  try {
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Divan: Sadrazam" });
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "sadrazam-hikaye.png"; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  } catch (e) {} // kullanıcı paylaşım sayfasını kapattı (AbortError) vb.
}

async function shareFerman() {
  const canvas = document.createElement("canvas");
  canvas.width = 800; canvas.height = 1100;
  const c = canvas.getContext("2d");
  const sultanName = selectedSultan ? selectedSultan.name : "Sultan";
  const deathText = document.getElementById("gameover-reason")?.textContent || "";

  // Arka plan
  c.fillStyle = "#070511";
  c.fillRect(0, 0, 800, 1100);

  // Dış çerçeve (çift altın hat)
  c.strokeStyle = "rgba(201,162,39,0.7)";
  c.lineWidth = 2;
  c.strokeRect(18, 18, 764, 1064);
  c.strokeStyle = "rgba(201,162,39,0.3)";
  c.lineWidth = 1;
  c.strokeRect(28, 28, 744, 1044);

  { // Hattat Kalemi: sade (owned değil) = alttaki ince çerçeve yeterli; 3 mürekkepten biri sahipse varaklı çift çerçeve + köşe gülleri
    const vk = _vakKey();
    const VK_COLORS = { // [gradient 3 durak, köşe gülü dolgu]
      gumus:    ["#eef2f6", "#9aa7b4", "#eef2f6", "#3a4452"],
      altin:    ["#f3d98a", "#b8892a", "#f3d98a", "#9a1d12"],
      lacivert: ["#9fb3e8", "#1e3a7a", "#9fb3e8", "#13224a"],
    };
    if (vk && VK_COLORS[vk]) {
      const [s1, s2, s3, dot] = VK_COLORS[vk];
      const gg = c.createLinearGradient(0, 0, 800, 1100); gg.addColorStop(0, s1); gg.addColorStop(0.5, s2); gg.addColorStop(1, s3);
      c.strokeStyle = gg; c.lineWidth = 7; c.strokeRect(8, 8, 784, 1084);
      c.lineWidth = 2; c.strokeRect(40, 40, 720, 1020);
      [[40,40],[760,40],[40,1060],[760,1060]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.fillStyle = dot; c.fill(); c.lineWidth = 2; c.strokeStyle = gg; c.stroke(); c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fillStyle = s1; c.fill(); });
    }
  }
  // Köşe bezemeleri
  const corners = [[28,28],[772,28],[28,1072],[772,1072]];
  corners.forEach(([x,y]) => {
    c.beginPath();
    c.arc(x, y, 8, 0, Math.PI*2);
    c.strokeStyle = "rgba(201,162,39,0.6)";
    c.lineWidth = 1.5;
    c.stroke();
  });

  // Üst süsleme çizgisi
  c.strokeStyle = "rgba(201,162,39,0.25)";
  c.lineWidth = 1;
  c.beginPath(); c.moveTo(50, 90); c.lineTo(750, 90); c.stroke();
  c.beginPath(); c.moveTo(50, 95); c.lineTo(750, 95); c.stroke();

  // Orta çizgi
  c.beginPath(); c.moveTo(80, 560); c.lineTo(720, 560); c.stroke();

  // Alt çizgi
  c.beginPath(); c.moveTo(50, 1005); c.lineTo(750, 1005); c.stroke();
  c.beginPath(); c.moveTo(50, 1010); c.lineTo(750, 1010); c.stroke();

  // Tuğra sembolü
  c.fillStyle = "rgba(201,162,39,0.15)";
  c.beginPath(); c.arc(400, 200, 70, 0, Math.PI*2); c.fill();
  c.strokeStyle = "rgba(201,162,39,0.5)"; c.lineWidth = 1.5;
  c.beginPath(); c.arc(400, 200, 70, 0, Math.PI*2); c.stroke();

  // Hilal
  c.beginPath(); c.arc(400, 200, 45, 0, Math.PI*2);
  c.strokeStyle = "rgba(201,162,39,0.7)"; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.arc(415, 194, 36, 0, Math.PI*2);
  c.fillStyle = "#070511"; c.fill();

  // Metin fonksiyonu
  function drawText(text, y, size, color, align="center", maxW=680) {
    c.font = `${size}px Georgia, serif`;
    c.fillStyle = color;
    c.textAlign = align;
    // Uzun metni wrap et
    const words = text.split(" ");
    let line = "", lines = [];
    for (const w of words) {
      const test = line + w + " ";
      if (c.measureText(test).width > maxW && line !== "") { lines.push(line.trim()); line = w + " "; }
      else line = test;
    }
    if (line) lines.push(line.trim());
    lines.forEach((l, i) => c.fillText(l, align==="center" ? 400 : 60, y + i*(size*1.4)));
    return lines.length;
  }

  // İçerik
  drawText("✦  S A D R A Z A M  ✦", 60, 22, "rgba(201,162,39,0.55)");
  const _isENferman = window.LANG === 'en';
  drawText(_isENferman ? "YOUR TENURE AS GRAND VIZIER HAS ENDED" : "SADRAZAMLIK SONA ERDİ", 310, _isENferman ? 20 : 28, "#C9A227");
  drawText(_isENferman ? (sultanName + " Era · " + year + " Years") : (sultanName + " Dönemi · " + year + " Yıl"), 360, 18, "rgba(240,230,208,0.7)");

  c.font = "italic 15px Georgia, serif";
  c.fillStyle = "rgba(201,162,39,0.4)";
  c.textAlign = "center";
  c.fillText("· · ·", 400, 410);

  const reasonLines = drawText(deathText, 440, 16, "rgba(240,230,208,0.85)");
  const barY = 440 + reasonLines * 22 + 30;

  // Stat barları (basit)
  const barStats = [
    { label:"SARAY",   val: Math.round(stats.saray || 0) },
    { label:"ORDU",    val: Math.round(stats["yeniçeri"] || 0) },
    { label:"ULEMA",   val: Math.round(stats.ulema || 0) },
    { label:"HAZİNE",  val: Math.round(stats.hazine || 0) }
  ];
  let by = Math.max(barY, 590);
  barStats.forEach(({label, val}) => {
    c.font = "11px Georgia, serif";
    c.fillStyle = "rgba(201,162,39,0.5)";
    c.textAlign = "left";
    c.fillText(label, 80, by);
    c.fillStyle = "rgba(255,255,255,0.08)";
    c.fillRect(200, by-12, 500, 10);
    c.fillStyle = val < 30 ? "#e05555" : val > 70 ? "#C9A227" : "rgba(201,162,39,0.6)";
    c.fillRect(200, by-12, Math.round(val * 5), 10);
    c.font = "11px Georgia, serif";
    c.fillStyle = "rgba(240,230,208,0.5)";
    c.textAlign = "right";
    c.fillText(val + "%", 720, by);
    by += 30;
  });

  // Alt imza
  drawText(_isENferman ? "Download on the App Store · apps.apple.com/app/id6783881003" : "App Store'dan İndir · apps.apple.com/tr/app/divan-sadrazam/id6783881003", 1040, 11, "rgba(201,162,39,0.3)");

  // Paylaş
  canvas.toBlob(async (blob) => {
    if (!blob) return;
    const file = new File([blob], "sadrazam-ferman.png", { type: "image/png" });
    try {
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Sadrazam Fermanı" });
      } else {
        // Fallback: indir
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = "sadrazam-ferman.png"; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch(e) {}
  }, "image/png");
}

// ── Rating Prompt ────────────────────────────────────────────────
function showRatingPrompt() {
  if (document.getElementById('rating-overlay')) return;
  const overlay = document.createElement('div');
  overlay.id = 'rating-overlay';
  const en = window.LANG === 'en'; // 8 Ekim 2026: pencere EN'de de Türkçe çıkıyordu
  overlay.innerHTML = `
    <div id="rating-box">
      <div id="rating-stars">★★★★★</div>
      <div id="rating-title">${en ? "Enjoying the Divan?" : "Beğendin mi?"}</div>
      <div id="rating-text">${en ? "We would love to hear from you. A rating on the App Store helps the game grow." : "Değerlendirmeni duymak isteriz. App Store'da puan vermen oyunu büyütmeye yardım ediyor."}</div>
      <button id="rating-yes">${en ? "Rate ✦" : "Puan Ver ✦"}</button>
      <button id="rating-no">${en ? "Not Now" : "Şimdi Değil"}</button>
    </div>`;
  document.body.appendChild(overlay);

  document.getElementById('rating-yes').onclick = () => {
    localStorage.setItem('sadrazam_rated', '1');
    overlay.remove();
    window.open('itms-apps://itunes.apple.com/app/id6783881003?action=write-review', '_blank');
  };
  document.getElementById('rating-no').onclick = () => overlay.remove();
}

// ── Restart ───────────────────────────────────────────────────────
function restartGame() {
  clearSave();
  gameoverScreen.classList.remove("visible");
  gameScreen.classList.add("hidden");
  gameScreen.classList.remove("night-mode");
  card.style.opacity = "0";
  currentCard = null;
  selectedSultan = null;
  selectedAdvisors = [];
  hideNegotiationPanel();
  // Challenge panelini temizle, modu sıfırla
  document.getElementById('challenge-panel')?.remove();
  isChallengeMode   = false;
  challengeGoals    = [];
  challengeComplete = false;

  // Clean up extra elements
  ["new-record-banner","death-archive-section","achievements-section"].forEach(id => {
    const el = document.getElementById(id);
    if (el && el.parentNode) { /* keep for next round */ }
  });

  const cinematicEl = document.getElementById("cinematic-death");
  if (cinematicEl) cinematicEl.classList.add("hidden");
  // 13 Aralık 2026: saltanatın açık kalmış oyun içi pencereleri ana menüye taşınmasın (OYNA'yı örtüyordu)
  ["eyalet-overlay", "donum-overlay", "katib-overlay", "empty-slot-tip", "item-confirm-popup", "item-info-popup", "guc-uyarisi-overlay", "rel-rescue-overlay", "sd-pick"].forEach(id => document.getElementById(id)?.remove());
  document.querySelectorAll(".info-panel-overlay").forEach(e => e.remove());
  if (_relTipT) { clearTimeout(_relTipT); _relTipT = null; }

  introScreen.style.display = "";
  try { _applyLastReignTint(); } catch (e) {}
  setTimeout(maybeShowStarterOffer, 700); // 5. oyundan sonra Başlangıç Kesesi (bir kez)
  // 8 Ekim 2026: ilk saltanat bittikten sonra ana menüde (başka pencere yoksa) bildirim izni yumuşak sorusu
  setTimeout(() => { try { if (window.Notif && introScreen.style.display !== "none") Notif.ask("menu"); } catch (e) {} }, 1600);
}

// ── Oyun İçi Menü ────────────────────────────────────────────────
// ── Harita Overlay ────────────────────────────────────────────────
// ── Ayarlar Overlay ───────────────────────────────────────────────
const _settOv = document.getElementById('settings-overlay');

function _settUpdateUI() {
  document.getElementById('sett-mus-on').classList.toggle('active', window.musicEnabled !== false);
  document.getElementById('sett-mus-off').classList.toggle('active', window.musicEnabled === false);
  document.getElementById('sett-sfx-on').classList.toggle('active', window.sfxEnabled !== false);
  document.getElementById('sett-sfx-off').classList.toggle('active', window.sfxEnabled === false);
  document.getElementById('sett-lang-tr').classList.toggle('active', window.LANG !== 'en');
  document.getElementById('sett-lang-en').classList.toggle('active', window.LANG === 'en');
  const _sfxOn = (() => { try { return localStorage.getItem('sadrazam_season_fx') !== 'off'; } catch (e) { return true; } })();
  document.getElementById('sett-season-on').classList.toggle('active', _sfxOn);
  document.getElementById('sett-season-off').classList.toggle('active', !_sfxOn);
  const isEN = window.LANG === 'en';
  document.getElementById('sett-mus-on').textContent  = isEN ? 'On'  : 'Açık';
  document.getElementById('sett-mus-off').textContent = isEN ? 'Off' : 'Kapalı';
  document.getElementById('sett-sfx-on').textContent  = isEN ? 'On'  : 'Açık';
  document.getElementById('sett-sfx-off').textContent = isEN ? 'Off' : 'Kapalı';
  document.getElementById('sett-season-on').textContent  = isEN ? 'On'  : 'Açık';
  document.getElementById('sett-season-off').textContent = isEN ? 'Off' : 'Kapalı';
  const _nOn = !!(window.Notif && Notif.enabled());
  document.getElementById('sett-notif-on')?.classList.toggle('active', _nOn);
  document.getElementById('sett-notif-off')?.classList.toggle('active', !_nOn);
  if (document.getElementById('sett-notif-on')) { document.getElementById('sett-notif-on').textContent = isEN ? 'On' : 'Açık'; document.getElementById('sett-notif-off').textContent = isEN ? 'Off' : 'Kapalı'; }
  const _tm = _timedSetting();
  [['normal', 'Normal', 'Normal'], ['slow', 'Yavaş', 'Slow'], ['off', 'Kapalı', 'Off']].forEach(([k, tr, enL]) => {
    const b = document.getElementById('sett-timed-' + k);
    if (b) { b.classList.toggle('active', _tm === k); b.textContent = isEN ? enL : tr; }
  });
  const _vw = _viewMode();
  [['sade', 'Sade', 'Simple'], ['detay', 'Ayrıntılı', 'Detailed']].forEach(([k, tr, enL]) => {
    const b = document.getElementById('sett-view-' + k);
    if (b) { b.classList.toggle('active', _vw === k); b.textContent = isEN ? enL : tr; }
  });
}

function showSettingsOverlay() {
  _settUpdateUI();
  _settOv.style.display = 'flex';
}

function hideSettingsOverlay() {
  _settOv.style.display = 'none';
}

document.getElementById('sett-mus-on').addEventListener('click',  () => { window.musicEnabled = true;  localStorage.setItem('sadrazam_music','on');  playMenuMusic(); _settUpdateUI(); _an("settings_changed", { music:'on' }); });
document.getElementById('sett-mus-off').addEventListener('click', () => { window.musicEnabled = false; localStorage.setItem('sadrazam_music','off'); stopAllMusic();  _settUpdateUI(); _an("settings_changed", { music:'off' }); });
document.getElementById('sett-sfx-on').addEventListener('click',  () => { window.sfxEnabled = true;  localStorage.setItem('sadrazam_sfx','on');  _settUpdateUI(); _an("settings_changed", { sfx:'on' }); });
document.getElementById('sett-sfx-off').addEventListener('click', () => { window.sfxEnabled = false; localStorage.setItem('sadrazam_sfx','off'); _settUpdateUI(); _an("settings_changed", { sfx:'off' }); });
document.getElementById('sett-notif-on')?.addEventListener('click',  async () => { if (window.Notif) await Notif.setEnabled(true);  _settUpdateUI(); _an("settings_changed", { notif:'on' }); });
document.getElementById('sett-notif-off')?.addEventListener('click', async () => { if (window.Notif) await Notif.setEnabled(false); _settUpdateUI(); _an("settings_changed", { notif:'off' }); });
document.getElementById('sett-season-on').addEventListener('click',  () => { try { localStorage.setItem('sadrazam_season_fx','on'); } catch (e) {} _settUpdateUI(); _seasonTint(); });
document.getElementById('sett-season-off').addEventListener('click', () => { try { localStorage.setItem('sadrazam_season_fx','off'); } catch (e) {} _settUpdateUI(); _seasonTint(); });
// Görsel Efektler paneli (13 Kasım 2026): Mevsim Efekti (var) + Ana Menü Manzarası (yeni, ücretsiz,
// 4 seçenek — yalnız ana menünün arkasına yumuşak bir renk yıkaması, "Varsayılan" bugünküyle birebir
// aynı). Mevsim Efekti'nin kendi düğmeleri (#sett-season-on/off) ID'leri değişmediği için yukarıdaki
// dinleyiciler aynen çalışır, yalnız artık bu yeni panelin içindeler.
const MANZARA_KEY = "sadrazam_manzara";
function _manzaraGet() { try { const v = localStorage.getItem(MANZARA_KEY); return ["default", "sunset", "snow", "bayram"].includes(v) ? v : "default"; } catch (e) { return "default"; } }
function _applyManzara() {
  // 13 Kasım 2026: artık yalnız ana menüde değil, #game ve oyun içi duraklatma menüsü hariç TÜM
  // menü ekranlarında — tek bir body[data-manzara] özniteliğiyle, her ekranın kendi .manzara-wash
  // katmanı buna tepki verir (bkz. style.css). Seçilince ANINDA uygulanır (ekran değişmesini beklemez).
  document.body.dataset.manzara = _manzaraGet();
  document.querySelectorAll(".manzara-sw").forEach(b => b.classList.toggle("active", b.dataset.k === _manzaraGet()));
}
document.getElementById('sett-fx-open')?.addEventListener('click', () => { hideSettingsOverlay(); document.getElementById('fx-overlay').style.display = 'flex'; _settUpdateUI(); _applyManzara(); });
document.getElementById('fx-close')?.addEventListener('click', () => { document.getElementById('fx-overlay').style.display = 'none'; showSettingsOverlay(); });
document.getElementById('fx-overlay')?.addEventListener('click', e => { if (e.target.id === 'fx-overlay') { document.getElementById('fx-overlay').style.display = 'none'; showSettingsOverlay(); } });
document.querySelectorAll('.manzara-sw').forEach(b => b.addEventListener('click', () => {
  try { localStorage.setItem(MANZARA_KEY, b.dataset.k); } catch (e) {}
  if (window.playSelectConfirm) playSelectConfirm();
  _applyManzara();
  _an("settings_changed", { manzara: b.dataset.k });
}));
_applyManzara();
['sade', 'detay'].forEach(k => document.getElementById('sett-view-' + k)?.addEventListener('click', () => { _setView(k); _settUpdateUI(); }));
['normal', 'slow', 'off'].forEach(k => document.getElementById('sett-timed-' + k)?.addEventListener('click', () => { try { localStorage.setItem('sadrazam_timed', k); } catch (e) {} if (k === 'off') _stopFuse(); _settUpdateUI(); }));
document.getElementById('sett-lang-tr').addEventListener('click', () => { setLang('tr'); _settUpdateUI(); window.applyI18nHTML && window.applyI18nHTML(); });
document.getElementById('sett-lang-en').addEventListener('click', () => { setLang('en'); _settUpdateUI(); window.applyI18nHTML && window.applyI18nHTML(); });
document.getElementById('sett-preview-on')?.addEventListener('click',  () => {
  const enable = () => { window.previewMode = true; localStorage.setItem('sadrazam_preview_mode','on'); _settUpdateUI(); };
  if (window.previewMode === true) return;
  let seen = false; try { seen = localStorage.getItem('sadrazam_preview_intro_seen') === '1'; } catch (e) {}
  if (seen) { enable(); return; }
  const isEN = window.LANG === 'en';
  const sample = getEffectPreviewHTML({ saray: 5, "yeniçeri": -8, hazine: -12 });
  showModeIntro({
    icon: '<svg class="gi" viewBox="0 0 24 24" fill="none"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.3"/></svg>',
    title: isEN ? "EXPERIENCED MODE" : "DENEYİMLİ MOD",
    body: isEN
      ? `<p>While you drag a card left or right, the choice shows <b>which powers it will raise or lower</b>:</p><div class="mi-sample"><span class="mi-choice">Raise taxes</span>${sample}</div><p>Only the direction is shown, not the amount. Decisions become more deliberate. You can change this any time in Settings.</p>`
      : `<p>Kartı sağa ya da sola sürüklerken, seçeneğin altında <b>hangi güçleri artırıp azaltacağı</b> görünür:</p><div class="mi-sample"><span class="mi-choice">Vergileri artırın</span>${sample}</div><p>Sadece yön gösterilir, miktar değil. Kararlar daha bilinçli olur. Ayarlar'dan istediğin zaman değiştirebilirsin.</p>`,
    cta: isEN ? "Turn On" : "Aç",
    onContinue: () => { try { localStorage.setItem('sadrazam_preview_intro_seen', '1'); } catch (e) {} enable(); },
  });
});
document.getElementById('sett-preview-off')?.addEventListener('click', () => { window.previewMode = false; localStorage.setItem('sadrazam_preview_mode','off'); _settUpdateUI(); });
// 6 Kasım 2026: Apple'ın App Store promosyon kodu sistemi (presentCodeRedemptionSheet) yerine
// kendi kampanya kodlarımız — "oyunu indir, kodu gir, akçe kazan" gibi basit pazarlama kodları
// için. Apple'ın sistemi yalnız gerçek IAP ürünlerine kod üretir, rastgele metin kodu kabul etmez;
// bu yüzden kendi doğrulamamızı yapıyoruz. Kodlar büyük/küçük harf ve boşluğa duyarsız, her kod bu
// cihazda yalnız bir kez kullanılabilir (sadrazam_promo_used).
const PROMO_CODES = { "DIVANA2026": 5 }; // KOD: ödül (akçe) — yeni kampanya kodu eklemek için buraya satır ekle
function _promoUsed(code) { try { const u = JSON.parse(localStorage.getItem('sadrazam_promo_used') || '{}'); return !!u[code]; } catch (e) { return false; } }
function _promoMarkUsed(code) { try { const u = JSON.parse(localStorage.getItem('sadrazam_promo_used') || '{}'); u[code] = true; localStorage.setItem('sadrazam_promo_used', JSON.stringify(u)); } catch (e) {} }
function showPromoCodeModal() {
  document.getElementById('promo-modal')?.remove();
  const en = window.LANG === 'en';
  const ov = document.createElement('div'); ov.id = 'promo-modal'; ov.className = 'info-panel-overlay cosm-pop';
  ov.innerHTML = `<div class="ip-box cp-box">
    <div class="ip-title">${en ? 'PROMO CODE' : 'PROMOSYON KODU'}</div>
    <p class="kp-d">${en ? 'Got a code from a Divan: Sadrazam campaign? Enter it below.' : 'Divan: Sadrazam kampanyasından bir kodun mu var? Aşağıya yaz.'}</p>
    <input id="promo-input" class="se-txt" type="text" maxlength="20" autocomplete="off" autocapitalize="characters" placeholder="${en ? 'CODE' : 'KOD'}" style="width:100%;text-align:center;margin:10px 0;">
    <div class="cp-actions"><button type="button" class="cp-close">${en ? 'CLOSE' : 'KAPAT'}</button><button type="button" class="cp-main cp-promo-use">${en ? 'USE' : 'KULLAN'}</button></div>
    <div class="cp-msg" aria-live="polite"></div></div>`;
  const close = () => { ov.classList.remove('on'); setTimeout(() => ov.remove(), 250); };
  ov.querySelector('.cp-close').onclick = close;
  const msg = ov.querySelector('.cp-msg'), input = ov.querySelector('#promo-input');
  ov.querySelector('.cp-promo-use').onclick = () => {
    const code = (input.value || '').trim().toLocaleUpperCase('en');
    if (!code) { msg.textContent = en ? 'Write a code.' : 'Bir kod yaz.'; return; }
    const reward = PROMO_CODES[code];
    if (!reward) { msg.textContent = en ? 'This code is not valid.' : 'Bu kod geçerli değil.'; return; }
    if (_promoUsed(code)) { msg.textContent = en ? 'You already used this code.' : 'Bu kodu zaten kullandın.'; return; }
    _promoMarkUsed(code);
    addAkce(reward);
    if (window.playSelectConfirm) playSelectConfirm();
    _an('promo_code', { code });
    msg.textContent = en ? `+${reward} akce! It is yours.` : `+${reward} akçe! Artık senin.`;
    input.disabled = true; ov.querySelector('.cp-promo-use').disabled = true;
  };
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  document.body.appendChild(ov);
  requestAnimationFrame(() => { ov.classList.add('on'); input.focus(); });
}
document.getElementById('sett-promo-btn')?.addEventListener('click', () => { if (window.playButtonTap) playButtonTap(); showPromoCodeModal(); });
document.getElementById('sett-close').addEventListener('click',   hideSettingsOverlay);
_settOv.addEventListener('click', e => { if (e.target === _settOv) hideSettingsOverlay(); });

// ── Hakkında Popup ───────────────────────────────────────────────
const _aboutOv = document.getElementById('about-overlay');
function showAboutOverlay() {
  // Rakamlar oyundan canlı okunur: yeni kart/karakter/sultan/son eklendikçe kendiliğinden güncellenir
  const set = (id, v) => { const e = document.getElementById(id); if (e && v) e.textContent = v; };
  try {
    set('ab-n-cards', allCards.length);
    set('ab-n-chars', new Set(allCards.map(c => c.character).filter(Boolean)).size);
    set('ab-n-sultans', SULTANS.length);
    set('ab-n-ends', ENDINGS.length);
  } catch (e) {}
  _aboutOv.style.display = 'flex';
}
function hideAboutOverlay() { _aboutOv.style.display = 'none'; }
document.getElementById('sett-about-btn').addEventListener('click', showAboutOverlay);
document.getElementById('about-close').addEventListener('click', hideAboutOverlay);
document.getElementById('about-rate')?.addEventListener('click', () => {
  try { localStorage.setItem('sadrazam_rated', '1'); } catch (e) {}
  window.open('itms-apps://itunes.apple.com/app/id6783881003?action=write-review', '_blank');
});
_aboutOv.addEventListener('click', e => { if (e.target === _aboutOv) hideAboutOverlay(); });

function showHaritaOverlay() {
  document.getElementById('harita-overlay')?.remove();
  const isEN = window.LANG === 'en';

  const PROV_ICONS = { rumeli:GAME_ICONS.province_rumeli, anadolu:GAME_ICONS.province_anadolu, misir:GAME_ICONS.province_misir, dogu:GAME_ICONS.province_dogu, akdeniz:GAME_ICONS.province_akdeniz };
  const rows = PROVINCES.map(p => {
    const loy = Math.round(provinceLoyalty[p.id] || 50);
    const cls = loy <= 25 ? 'prov-danger' : loy >= 70 ? 'prov-ok' : 'prov-warn';
    const badge = loy <= 25 ? GAME_ICONS.loyalty_low : loy >= 70 ? GAME_ICONS.loyalty_high : '';
    return `<div class="prov-row ${cls}">
      <span class="prov-icon">${PROV_ICONS[p.id] || '✦'}</span>
      <div class="prov-info">
        <div class="prov-header">
          <span class="prov-name">${getProvinceLabel(p)}</span>
          <span class="prov-badge">${badge}</span>
          <span class="prov-val">${loy}</span>
        </div>
        <div class="prov-track"><div class="prov-fill" style="width:${loy}%"></div></div>
      </div>
    </div>`;
  }).join('');

  const overallLoy = Math.round(Object.values(provinceLoyalty).reduce((a,b)=>a+b,0)/5);
  const statusLabel = overallLoy >= 70
    ? (isEN ? 'STABLE' : 'KARARLI')
    : overallLoy >= 40
    ? (isEN ? 'TENSE' : 'GERGİN')
    : (isEN ? 'CRITICAL' : 'KRİTİK');
  const statusCls = overallLoy >= 70 ? 'hs-stable' : overallLoy >= 40 ? 'hs-tense' : 'hs-critical';

  const ov = document.createElement('div');
  ov.id = 'harita-overlay';
  ov.innerHTML = `
    <div id="harita-box">
      <div id="harita-bg" style="background-image:url(assets/characters/harita-overlay.jpg)"></div>
      <div id="harita-glass">
        <div id="harita-header">
          <div id="harita-ornament">✦</div>
          <div id="harita-title">${isEN ? 'IMPERIAL MAP' : 'İMPARATORLUK HARİTASI'}</div>
          <div id="harita-status" class="${statusCls}">
            ${isEN ? 'Empire Status' : 'İmparatorluk Durumu'}: <strong>${statusLabel}</strong>
          </div>
        </div>
        <div id="harita-divider-top"></div>
        <div id="harita-provinces">${rows}</div>
        <div id="harita-divider-bot"></div>
        <div id="harita-footer">
          <div id="harita-avg">
            <span class="ha-label">${isEN ? 'Average Loyalty' : 'Ort. Sadakat'}</span>
            <div class="ha-bar-wrap"><div class="ha-bar" style="width:${overallLoy}%"></div></div>
            <span class="ha-val">${overallLoy}</span>
          </div>
          <button id="harita-close-btn">${isEN ? '× Close' : '× Kapat'}</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  document.getElementById('harita-close-btn').onclick = () => ov.remove();
}

// ── Vezirlik Günlüğü — kronolojik karar hatıratı ──────────────────
function showVezirlikGunlugu() {
  document.getElementById('gunluk-overlay')?.remove();
  const isEN = window.LANG === 'en';
  const entries = [...decisionLog].reverse();
  const rows = entries.length
    ? entries.map(e => `
      <div class="gunluk-entry">
        <div class="gunluk-year">${isEN ? 'Year' : 'Yıl'} ${e.year}</div>
        <div class="gunluk-char">${e.character}</div>
        <div class="gunluk-choice">“${e.choice}”</div>
      </div>`).join('')
    : `<div class="gunluk-empty">${isEN ? 'No major decisions recorded yet.' : 'Henüz kayda değer bir karar yok.'}</div>`;

  const ov = document.createElement('div');
  ov.id = 'gunluk-overlay';
  ov.innerHTML = `
    <div id="gunluk-box">
      <div id="gunluk-ornament">✦</div>
      <div id="gunluk-title">${isEN ? "VIZIER'S JOURNAL" : 'VEZİRLİK GÜNLÜĞÜ'}</div>
      <div id="gunluk-divider"></div>
      <div id="gunluk-list">${rows}</div>
      <button id="gunluk-close-btn">${isEN ? '× Close' : '× Kapat'}</button>
    </div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  document.getElementById('gunluk-close-btn').onclick = () => ov.remove();
}

// ── Osmanlı Kodeksi — görülen karakterlerin kalıcı galerisi ───────
// K2 (7 Ekim 2026): albüm ilerlemesi — ilerleme çubuğu, görülmeyenler karartılmış gölge,
// son açılıştan beri tanışılanlarda "YENİ", zümre süzgeci (kişinin kartlarında en sık zümre).
const KODEKS_OPEN_KEY = "sadrazam_kodeks_seen_at_open";
const KODEKS_GROUPS = [["all", "TÜMÜ", "ALL"], ["saray", "SARAY", "PALACE"], ["ordu", "ORDU", "ARMY"], ["din", "ULEMA", "CLERGY"], ["halk", "HALK", "PEOPLE"], ["dış", "YABANCI", "FOREIGN"]];
function getAllCodexCharacters() {
  const seen = new Set();
  const list = [];
  const fac = {};
  for (const c of allCards) {
    if (!c.character || c.character === '1-sultan') continue;
    if (c.faction) { const f = fac[c.character] || (fac[c.character] = {}); f[c.faction] = (f[c.faction] || 0) + 1; }
    if (seen.has(c.character)) continue;
    seen.add(c.character);
    list.push({ key: c.character, name: c.character_name, name_en: c.character_name_en });
  }
  for (const ch of list) { const f = fac[ch.key]; ch.group = f ? Object.entries(f).sort((x, y) => y[1] - x[1])[0][0] : null; }
  return list.sort((a, b) => a.key.localeCompare(b.key, 'tr'));
}

function showKartKodeksi() {
  document.getElementById('kodeks-overlay')?.remove();
  const isEN = window.LANG === 'en';
  const everSeen = new Set(getCrossGameData().seenCharactersEver || []);
  const chars = getAllCodexCharacters();
  const count = chars.filter(ch => everSeen.has(ch.key)).length;
  let lastOpen = null; try { const a = JSON.parse(localStorage.getItem(KODEKS_OPEN_KEY) || "null"); if (Array.isArray(a)) lastOpen = new Set(a); } catch (e) {}
  const pct = chars.length ? Math.round(count / chars.length * 100) : 0;
  const groups = KODEKS_GROUPS.filter(([g]) => g === "all" || chars.some(ch => ch.group === g));

  const rows = chars.map(ch => {
    const isSeen = everSeen.has(ch.key);
    const isNew = isSeen && lastOpen && !lastOpen.has(ch.key);
    const name = isSeen ? ((isEN && ch.name_en) ? ch.name_en : ch.name) : '???';
    const imgPath = "assets/characters/" + encodeURIComponent(ch.key + ".jpg");
    const fb = CHARACTER_IMAGE_FALLBACK[ch.key] ? `if(!this.dataset.fb){this.dataset.fb=1;this.src='assets/characters/${CHARACTER_IMAGE_FALLBACK[ch.key]}.jpg'}else{this.style.display='none'}` : `this.style.display='none'`;
    return `<div class="kodeks-card ${isSeen ? '' : 'locked'}${isNew ? ' new' : ''}" data-g="${ch.group || ''}">
      ${isSeen
        ? `<img src="${imgPath}" loading="lazy" onerror="${fb}">`
        : `<div class="kodeks-silhouette"><img src="${imgPath}" alt="" loading="lazy" onerror="this.remove()"><span>?</span></div>`}
      <span class="kodeks-name">${name}</span>
    </div>`;
  }).join('');

  const ov = document.createElement('div');
  ov.id = 'kodeks-overlay';
  ov.innerHTML = `
    <div id="kodeks-box">
      <div id="kodeks-header">
        <div id="kodeks-title">${isEN ? 'IMPERIAL CODEX' : 'OSMANLI KODEKSİ'}</div>
        <div id="kodeks-count">${count} / ${chars.length}</div>
      </div>
      <div id="kodeks-prog" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <div id="kodeks-chips">${groups.map(([g, tr, en], i) => `<button type="button" class="kodeks-chip${i ? '' : ' on'}" data-g="${g}">${isEN ? en : tr}</button>`).join('')}</div>
      <div id="kodeks-divider"></div>
      <div id="kodeks-grid">${rows}</div>
      <p id="kodeks-note">${isEN ? "People you have not met wait in the shadows." : "Tanışmadığın kişiler gölgede bekler."}</p>
      <button id="kodeks-close-btn">${isEN ? '× Close' : '× Kapat'}</button>
    </div>`;
  document.body.appendChild(ov);
  ov.querySelectorAll('.kodeks-chip').forEach(btn => btn.addEventListener('click', () => {
    ov.querySelectorAll('.kodeks-chip').forEach(b => b.classList.toggle('on', b === btn));
    const g = btn.dataset.g;
    ov.querySelectorAll('.kodeks-card').forEach(c => { c.hidden = g !== 'all' && c.dataset.g !== g; });
  }));
  try { localStorage.setItem(KODEKS_OPEN_KEY, JSON.stringify([...everSeen])); } catch (e) {}
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  document.getElementById('kodeks-close-btn').onclick = () => ov.remove();
}

function showGameMenu() {
  if (isGameOver || _sultanGucCinematicActive) return;
  const overlay = document.createElement("div");
  overlay.id = "game-menu-overlay";
  const isENMenu = window.LANG === 'en';
  // G2-B (7 Ekim 2026): alttan açılan pencere — başlıkta tarih/sultan/dört güç, 3 sütunlu kutular,
  // altta büyük Devam Et. Düğme kimlikleri (gm-*) aynı; S1/S2 mantığı değişmedi.
  const _gmMonths = (isENMenu && window.EN_HICRI_MONTHS) ? window.EN_HICRI_MONTHS : HICRI_MONTHS;
  const _gmS = selectedSultan ? ((isENMenu && window.EN_SULTANS && window.EN_SULTANS[selectedSultan.id]) ? window.EN_SULTANS[selectedSultan.id].name : selectedSultan.name) : "";
  const _gmWhen = `${_gmMonths[hicriMonth % 12]} ${hicriYear} · ${isENMenu ? "year" : ""} ${year}${isENMenu ? "" : ". yıl"}${_gmS ? " · " + _gmS.split(" ")[0] : ""}`.replace("·  ", "· ");
  const _gmBar = (k, tr, en) => `<div class="gm-bar"><span>${isENMenu ? en : tr}</span><i><b style="width:${Math.max(0, Math.min(100, Math.round(stats[k] ?? 50)))}%"></b></i></div>`;
  const _gmT = (id, icon, tr, en) => `<button class="gm-tile" id="${id}"><span class="gm-ic">${icon}</span><span class="gm-tl">${isENMenu ? en : tr}</span></button>`;
  overlay.innerHTML = `
    <div id="game-menu-box" class="gm-sheet" role="dialog" aria-label="${isENMenu ? "Paused" : "Duraklat"}">
      <div class="gm-grab"></div>
      <div class="gm-head"><div id="game-menu-title">${isENMenu ? "PAUSED" : "DURAKLAT"}</div><div class="gm-when">${_gmWhen}</div></div>
      <div class="gm-bars">${_gmBar("saray", "SARAY", "PALACE")}${_gmBar("yeniçeri", "ORDU", "ARMY")}${_gmBar("ulema", "ULEMA", "CLERGY")}${_gmBar("hazine", "HAZİNE", "TREASURY")}</div>
      <div class="gm-grid">
        ${_gmT("gm-halka", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="5" r="1.6"/><circle cx="18.5" cy="14" r="1.6"/><circle cx="5.5" cy="14" r="1.6"/></svg>', "DİVAN<br>HALKASI", "DIVAN<br>CIRCLE")}
        ${_gmT("gm-journal", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M6 3.5h9.5L19 7v13.5H6z"/><path d="M15.5 3.5V7H19M9 11h7M9 14h7M9 17h4"/></svg>', "GÜNLÜK", "JOURNAL")}
        ${_gmT("gm-harita", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/></svg>', "HARİTA", "MAP")}
        ${_gmT("gm-kodeks", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>', "KODEKS", "CODEX")}
        ${AKCE_SYSTEM_ENABLED ? _gmT("gm-esya", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M6 8h12l-1 12H7z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>', "EŞYA<br>DÜKKÂNI", "ITEM<br>SHOP") : ""}
        ${_canRetire() ? _gmT("gm-retire", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M4 19h16M6 19V10l6-4.5 6 4.5v9"/><path d="M10 19v-5h4v5"/></svg>', "EMEKLİLİĞİNİ<br>İSTE", "ASK TO<br>RETIRE") : ""}
      </div>
      <div class="gm-sound">
        <button class="gm-snd" id="gm-mus"><span>${isENMenu ? "Music" : "Müzik"}</span><b></b></button>
        <button class="gm-snd" id="gm-sfx"><span>${isENMenu ? "Effects" : "Efektler"}</span><b></b></button>
      </div>
      <button class="game-menu-option primary gm-continue" id="gm-resume">${isENMenu ? "CONTINUE" : "DEVAM ET"}</button>
      <button class="gm-quit-link" id="gm-quit">${isENMenu ? "END GAME" : "OYUNU BİTİR"}</button>
      <div class="gm-confirm hidden" id="gm-confirm">
        <div class="gm-confirm-t">${isENMenu ? "End this reign? Your progress in it will be lost." : "Saltanatı bitirmek istiyor musun? Bu saltanattaki ilerlemen silinir."}</div>
        <div class="gm-confirm-b">
          <button class="game-menu-option secondary" id="gm-quit-no">${isENMenu ? "CANCEL" : "VAZGEÇ"}</button>
          <button class="game-menu-option danger" id="gm-quit-yes">${isENMenu ? "END" : "BİTİR"}</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  document.getElementById("gm-halka").addEventListener("click", () => { overlay.remove(); showDivanHalkasi(); });
  document.getElementById("gm-retire")?.addEventListener("click", () => { overlay.remove(); askRetirement(); });
  document.getElementById("gm-journal").addEventListener("click", () => { overlay.remove(); showVezirlikGunlugu(); });
  document.getElementById("gm-harita").addEventListener("click",  () => { overlay.remove(); showHaritaOverlay(); });
  document.getElementById("gm-kodeks").addEventListener("click",  () => { overlay.remove(); showKartKodeksi(); });
  if (AKCE_SYSTEM_ENABLED) {
    document.getElementById("gm-esya").addEventListener("click", () => { overlay.remove(); showEsyaDukkani(); });
  }

  let menuFired = false;
  const doQuit = () => {
    if (menuFired) return; menuFired = true;
    overlay.remove();
    clearSave();
    isGameOver = true;
    stopAmbientMusic();
    gameScreen.classList.add("hidden");
    gameoverScreen.classList.remove("visible");
    gameScreen.classList.remove("night-mode");
    card.style.opacity = "0";
    currentCard = null;
    selectedSultan = null;
    selectedAdvisors = [];
    hideNegotiationPanel();
    const cinematicEl = document.getElementById("cinematic-death");
    if (cinematicEl) cinematicEl.classList.add("hidden");
    introScreen.style.display = "";
  };

  const doResume = () => { if (!document.body.contains(overlay)) return; overlay.remove(); };

  // S1 (6 Ekim 2026): "Oyunu bitir" artık onay ister; kayıt ancak "BİTİR" ile silinir.
  // Eskiden tek dokunuşta (touchend dahil) siliniyordu ve "Devam Et"in hemen üstündeydi.
  const confirmEl = document.getElementById("gm-confirm");
  document.getElementById("gm-quit").addEventListener("click", () => {
    confirmEl.classList.remove("hidden");
    document.getElementById("gm-quit").classList.add("hidden");
    confirmEl.scrollIntoView({ block: "nearest" });
  });
  document.getElementById("gm-quit-no").addEventListener("click", () => {
    confirmEl.classList.add("hidden");
    document.getElementById("gm-quit").classList.remove("hidden");
  });
  document.getElementById("gm-quit-yes").addEventListener("click", doQuit);

  // S2: oyun içinden müzik / efekt (Ayarlar ile aynı kayıt ve davranış)
  const isENs = isENMenu;
  const sndUI = () => {
    const on = (v) => v !== false;
    document.querySelector("#gm-mus b").textContent = on(window.musicEnabled) ? (isENs ? "On" : "Açık") : (isENs ? "Off" : "Kapalı");
    document.querySelector("#gm-sfx b").textContent = on(window.sfxEnabled) ? (isENs ? "On" : "Açık") : (isENs ? "Off" : "Kapalı");
    document.getElementById("gm-mus").classList.toggle("off", window.musicEnabled === false);
    document.getElementById("gm-sfx").classList.toggle("off", window.sfxEnabled === false);
  };
  document.getElementById("gm-mus").addEventListener("click", () => {
    const next = window.musicEnabled === false;
    window.musicEnabled = next;
    localStorage.setItem('sadrazam_music', next ? 'on' : 'off');
    if (next) playGameMusic(); else stopAllMusic();
    sndUI(); _an("settings_changed", { music: next ? 'on' : 'off', where: 'pause' });
  });
  document.getElementById("gm-sfx").addEventListener("click", () => {
    const next = window.sfxEnabled === false;
    window.sfxEnabled = next;
    localStorage.setItem('sadrazam_sfx', next ? 'on' : 'off');
    sndUI(); _an("settings_changed", { sfx: next ? 'on' : 'off', where: 'pause' });
  });
  sndUI();

  document.getElementById("gm-resume").addEventListener("click",    doResume);
  document.getElementById("gm-resume").addEventListener("touchend", doResume, { passive: true });
  overlay.addEventListener("click", e => { if (e.target === overlay) doResume(); });
}

// ── Başarımlar Ekranı ─────────────────────────────────────────────
const achievementsScreen = document.getElementById("achievements-screen");

function openAchievementsScreen() {
  introScreen.style.display = "none";
  achievementsScreen.classList.remove("hidden");
  renderAchievementsScreen("all");
}

function renderAchievementsScreen(filterTier) {
  const unlocked = JSON.parse(localStorage.getItem("sadrazam_achievements") || "[]");
  const total = ACHIEVEMENTS.length;
  const count = unlocked.length;
  const pct = Math.round(count / total * 100);

  // Progress
  const progText = document.getElementById("ach-progress-text");
  const progFill = document.getElementById("ach-progress-fill");
  if (progText) progText.textContent = window.LANG === 'en'
    ? `${count} / ${total} Achievements · ${pct}%`
    : `${count} / ${total} Başarım · %${pct}`;
  if (progFill) progFill.style.width = pct + "%";

  // Intro badge
  const badge = document.getElementById("ach-count-badge");
  if (badge) { badge.textContent = `${count}/${total}`; badge.classList.toggle("zero", count === 0); }

  // Filter tabs
  document.querySelectorAll(".ach-tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.tier === filterTier);
    tab.onclick = () => renderAchievementsScreen(tab.dataset.tier);
  });

  // Grid
  const grid = document.getElementById("ach-grid");
  if (!grid) return;
  grid.innerHTML = "";

  const TIER_ORDER = ["bronze","silver","gold","platinum","secret"];
  const isEN = window.LANG === 'en';
  const tierLabels = isEN
    ? { bronze:"Bronze", silver:"Silver", gold:"Gold", platinum:"Platinum", secret:"Secret" }
    : { bronze:"Bronz",  silver:"Gümüş",  gold:"Altın", platinum:"Platin",   secret:"Gizli"  };

  const toShow = filterTier === "all"
    ? [...ACHIEVEMENTS].sort((a,b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier))
    : ACHIEVEMENTS.filter(a => a.tier === filterTier);

  toShow.forEach(a => {
    const isUnlocked = unlocked.includes(a.id);
    const isSecret = a.tier === "secret";
    const card = document.createElement("div");
    card.className = `ach-card ${a.tier} ${isUnlocked ? "unlocked" : "locked"} ${isSecret ? "secret" : ""}`;

    const icon = isUnlocked ? a.icon : GAME_ICONS.locked;
    const enA = (window.LANG === 'en' && window.EN_ACHIEVEMENTS && window.EN_ACHIEVEMENTS[a.id]) || {};
    const name = (isSecret && !isUnlocked) ? "???" : (enA.name || a.name);
    const desc = (isSecret && !isUnlocked)
      ? (window.LANG === 'en' ? "A mysterious achievement…" : "Gizemli bir başarım…")
      : (enA.desc || a.desc);

    card.innerHTML = `
      <div class="ach-icon ${isUnlocked ? "" : "locked-icon"}">${icon}</div>
      <div class="ach-info">
        <div class="ach-name">${name}</div>
        <div class="ach-desc">${desc}</div>
        ${(() => { if (isUnlocked || isSecret) return ""; const pr = _achProgress(a.id); if (!pr) return "";
          return `<div class="ach-prog"><i style="width:${Math.round(pr[0] / pr[1] * 100)}%"></i></div><div class="ach-pn">${pr[0]} / ${pr[1]}</div>`; })()}
      </div>
      <div class="ach-tier-badge tier-${a.tier}">${tierLabels[a.tier]}</div>
    `;
    grid.appendChild(card);
  });
}

// Ekran butonları
document.getElementById("btn-achievements")?.addEventListener("click", openAchievementsScreen);
document.getElementById("btn-defter")?.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); showDefter(0); });
document.getElementById("btn-ach-back")?.addEventListener("click", () => {
  achievementsScreen.classList.add("hidden");
  introScreen.style.display = "";
});

// Intro yüklendiğinde badge'i güncelle
(function initAchBadge() {
  const unlocked = JSON.parse(localStorage.getItem("sadrazam_achievements") || "[]");
  const badge = document.getElementById("ach-count-badge");
  // D3 (6 Ekim 2026): hiç başarım yokken boş altın kutu bir "—" gibi görünüyordu; sayı hep yazılır
  if (badge) { badge.textContent = `${unlocked.length}/${ACHIEVEMENTS.length}`; badge.classList.toggle("zero", unlocked.length === 0); }
})();

// A4: bant sayacı — yalnız ana menü görünürken saniyede bir
setInterval(() => { try { if (introScreen.style.display !== "none") { _updateStarterBand(); _updateMenuCounts(); } } catch (e) {} }, 1000);

// G1-A1 (7 Ekim 2026): ana menü — mod seçici (hatırlanır), OYNA, ilerleme sayaçları
(function initMenuG1() {
  const KEY = "sadrazam_menu_mode";
  const opts = [...document.querySelectorAll("#mode-seg .mode-opt")];
  const pick = (id) => {
    if (!document.getElementById(id)) id = "btn-start";
    opts.forEach(o => { const on = o.dataset.mode === id; o.classList.toggle("on", on); o.setAttribute("aria-checked", on ? "true" : "false"); });
    try { localStorage.setItem(KEY, id); } catch (e) {}
  };
  let saved = "btn-start"; try { saved = localStorage.getItem(KEY) || "btn-start"; } catch (e) {}
  pick(saved);
  opts.forEach(o => o.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); pick(o.dataset.mode); }));
  document.getElementById("btn-play")?.addEventListener("click", () => {
    const on = opts.find(o => o.classList.contains("on"));
    _askResumeThen(() => document.getElementById(on ? on.dataset.mode : "btn-start")?.click());
  });
})();
function _updateMenuCounts() {
  const en = window.LANG === 'en';
  const d = document.querySelector("#btn-defter .defter-cnt");
  if (d) { const n = _defterGet().seals; d.textContent = en ? `${n} seal${n === 1 ? "" : "s"}` : `${n} mühür`; d.classList.toggle("z", n === 0); }
  try { _asirMenuLabel(); } catch (e) {}
}
setTimeout(_updateMenuCounts, 0);

// G3-A2: Market sekmeleri ve üst köşedeki kapat
// EK-F: "Akçe, Af, Mühür ne işe yarar" — dokununca üç satır açılır/kapanır
(function () {
  const q = document.getElementById("ek-q"), o = document.getElementById("ek-open");
  if (!q || !o) return;
  q.addEventListener("click", () => {
    const open = o.hidden; o.hidden = !open; q.setAttribute("aria-expanded", open ? "true" : "false"); q.classList.toggle("on", open);
    if (window.playButtonTap) try { playButtonTap(); } catch (e) {}
    if (open) try { _an("market_help", {}); } catch (e) {}
  });
})();
document.querySelectorAll("#market-tabs .market-tab").forEach(b => b.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); _marketTab(b.dataset.tab); document.getElementById("akce-screen") && (document.getElementById("akce-screen").scrollTop = 0); }));
document.getElementById("akce-x")?.addEventListener("click", () => hideAkceScreen());

// A3 (7 Ekim 2026): ana menü akçe göstergesi → Market, akçe keselerine kaydırılmış
(function initIntroWallet() {
  const w = document.getElementById("intro-wallet");
  if (!w) return;
  if (!AKCE_SYSTEM_ENABLED) { w.remove(); return; }
  w.setAttribute("aria-label", window.LANG === 'en' ? "Akce · open the Market" : "Akçe · Market'i aç");
  w.addEventListener("click", (e) => {
    if (window.playButtonTap) playButtonTap();
    // AM-B: cüzdanın Af bölümüne dokunulduysa Market'in AF sekmesi
    if (e && e.target && e.target.closest && e.target.closest(".iw-af")) { showAkceScreen("af"); _an("wallet_tap", { part: "af" }); return; }
    showAkceScreen();
    _an("wallet_tap", {});
    setTimeout(_marketShowAkce, 250);
  });
  updateAkceUI();
})();

// Mini Başarı Çizelgesi (13 Kasım 2026): yalnız ilk birkaç oyunda, İlerlemen çekmecesinin üstünde
// 3 maddelik "bugün dene" kartı — keşfi yönlendirir, kalıcı bir ürün değil. 3 metin/davranış
// varyantından biri hesap başına bir kez rastgele seçilir (ciniAutoDefault ile aynı kalıp).
const NUX_CL_KEY = "sadrazam_nux_checklist";
const NUX_CL_ITEMS = [
  { k: "arz", tr: "Bir Arz'ı reddet", en: "Have an Arz rejected" },
  { k: "item", tr: "Bir eşya kullan", en: "Use an item" },
  { k: "reroll", tr: "Bir ferman değiştir", en: "Reroll a decree" },
];
function _nuxChecklistEligible() {
  try {
    if (localStorage.getItem(NUX_CL_KEY + "_done") === "1") return false;
    return (parseInt(localStorage.getItem("sadrazam_games_played") || "0", 10)) < 3;
  } catch (e) { return false; }
}
function _nuxChecklistVariant() {
  try {
    let v = localStorage.getItem(NUX_CL_KEY + "_variant");
    if (!v) { v = ["A", "B", "C"][Math.floor(Math.random() * 3)]; localStorage.setItem(NUX_CL_KEY + "_variant", v); }
    return v;
  } catch (e) { return "A"; }
}
function _nuxChecklistProgress() { try { return JSON.parse(localStorage.getItem(NUX_CL_KEY + "_progress") || "{}"); } catch (e) { return {}; } }
function _nuxChecklistMark(field) {
  if (!_nuxChecklistEligible()) return;
  try {
    const p = _nuxChecklistProgress(); if (p[field]) return;
    p[field] = 1; localStorage.setItem(NUX_CL_KEY + "_progress", JSON.stringify(p));
    if (NUX_CL_ITEMS.every(i => p[i.k])) {
      localStorage.setItem(NUX_CL_KEY + "_done", "1");
      if (_nuxChecklistVariant() === "C") { const d = _defterGet(); d.seals++; _defterSet(d); }
    }
    _renderNuxChecklist();
  } catch (e) {}
}
function _renderNuxChecklist() {
  const grid = document.getElementById("progress-grid"); if (!grid || !grid.parentNode) return;
  document.getElementById("nux-checklist")?.remove();
  if (!_nuxChecklistEligible()) return;
  const en = window.LANG === 'en', p = _nuxChecklistProgress(), variant = _nuxChecklistVariant();
  const card = document.createElement("div"); card.id = "nux-checklist";
  let body;
  if (variant === "B") {
    const next = NUX_CL_ITEMS.find(i => !p[i.k]);
    body = `<div class="nux-cl-hint">${next ? (en ? `Not tried yet: ${next.en}` : `Henüz denemedin: ${next.tr}`) : (en ? "All tried!" : "Hepsini denedin!")}</div>`;
  } else {
    body = `<ul class="nux-cl-list">${NUX_CL_ITEMS.map(i => `<li class="${p[i.k] ? "done" : ""}">${en ? i.en : i.tr}</li>`).join("")}</ul>`
      + (variant === "C" ? `<div class="nux-cl-reward">${en ? "Try all three, earn 1 Ledger seal" : "Üçünü de dene, Defter'e 1 mühür kazan"}</div>` : "");
  }
  card.innerHTML = `<div class="nux-cl-title">${en ? "TRY TODAY" : "BUGÜN DENE"}</div>${body}`;
  grid.parentNode.insertBefore(card, grid);
}
// İLERLEMEN çekmecesi (5 Kasım 2026): tetikleyici satır + alttan açılan sheet
(function initProgressSheet() {
  const trig = document.getElementById("progress-trigger");
  const sheet = document.getElementById("progress-sheet");
  const backdrop = document.getElementById("progress-sheet-backdrop");
  if (!trig || !sheet || !backdrop) return;
  const open = () => { _renderNuxChecklist(); sheet.classList.add("on"); backdrop.classList.add("on"); trig.setAttribute("aria-expanded", "true"); };
  const close = () => { sheet.classList.remove("on"); backdrop.classList.remove("on"); trig.setAttribute("aria-expanded", "false"); };
  trig.addEventListener("click", () => { if (window.playButtonTap) playButtonTap(); open(); });
  backdrop.addEventListener("click", close);
  // İçerideki herhangi bir karta dokunulunca (başka bir ekran açılacağı için) sheet de kapanır
  document.getElementById("progress-grid")?.addEventListener("click", e => { if (e.target.closest(".prog-tile")) close(); });
})();

// Kandil Halkası (6 Kasım 2026): SADRAZAM başlığının çevresindeki 6 nokta kendi rastgele
// ritminde yanıp sönsün diye her birine farklı animation-duration/delay veriliyor —
// hepsi aynı CSS keyframe'ini paylaşsaydı eş zamanlı (düzenli) titrerdi.
(function initKandil() {
  document.querySelectorAll('#intro-title .kandil').forEach(k => {
    const dur = (1.3 + Math.random() * 2.3).toFixed(2);
    const del = (Math.random() * 3).toFixed(2);
    k.style.animationDuration = dur + 's';
    k.style.animationDelay = '-' + del + 's';
  });
})();

// D6 (6 Ekim 2026): uzun ekranlarda "aşağıda daha var" ipucu — yalnız ekran en üstteyken ve
// gerçekten aşağıda içerik varken; dokunmayı engellemez (pointer-events: none).
(function initScrollHint() {
  const ids = ["intro-screen", "akce-screen", "achievements-screen"];
  const hint = document.createElement("div");
  hint.id = "scroll-hint";
  hint.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  document.body.appendChild(hint);
  const check = () => {
    let show = false, gf = false;
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el || el.classList.contains("hidden") || getComputedStyle(el).display === "none") continue;
      if (el.scrollHeight - el.scrollTop - el.clientHeight <= 48) continue; // yalnız sürüm yazısı taşıyorsa ipucu yok
      const top = document.elementFromPoint(innerWidth / 2, innerHeight - 30);
      if (top && el.contains(top)) { show = true; gf = id === "intro-screen" && el.classList.contains("gf-on"); break; }
    }
    hint.classList.toggle("on", show);
    hint.classList.toggle("over-gf", gf); // Günün Fermanı kartı altta: ok kartın üstünde dursun
  };
  document.addEventListener("scroll", check, true);
  window.addEventListener("resize", check);
  setInterval(check, 700);
})();

// ── Init ──────────────────────────────────────────────────────────
updateStatUI();
try { _applyLastReignTint(); } catch (e) {}
