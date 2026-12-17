#!/bin/zsh
# Tüm otomatik testler tek komutla (7 Aralık 2026). Build ÖNCESİ zorunlu: herhangi bir FAIL / sayfa hatası → çıkış kodu 1.
#   tools/test_hepsi.sh          # tam paket (Chromium + WebKit), ~25-35 dk
#   tools/test_hepsi.sh hizli    # yalnız Chromium, kısa paket, ~10 dk
# Yerel sunucu (8791) yoksa kendisi açar ve sonunda kapatır. t_geo (eski sürümle yerleşim) yalnız 8792'de eski sürüm
# sunucusu açıksa koşar (bkz. CLAUDE.md §3n).
cd "$(dirname "$0")/.." || exit 1
ROOT=$PWD
T=design-sources/oneriler-2026-11/testler
MODE=${1:-tam}

SRV=""
if ! curl -s -o /dev/null http://localhost:8791/index.html; then
  python3 -m http.server 8791 --bind 127.0.0.1 >/dev/null 2>&1 &
  SRV=$!
  sleep 1
fi
trap '[ -n "$SRV" ] && kill $SRV 2>/dev/null' EXIT

# ön denetimler
python3 tools/denge.py >/dev/null || { echo "DENGE HATASI (tools/denge.py)"; exit 1; }
for f in game.js analytics.js notifications.js vault.js langpick.js translations.js oteki.js gunferman.js donem.js talim.js; do node --check $f || { echo "SÖZDİZİMİ HATASI: $f"; exit 1; }; done

if [ "$MODE" = "hizli" ]; then
  LIST=("t_fit.js" "t_baslik.js" "t_mm.js" "t_hattat.js" "t_reltip.js" "t_eyalet.js" "t_py.js" "t_dp.js" "t_gf.js" "t_gl.js" "t_menu.js" "t_yz.js" "t_ek.js" "t_fx.js" "t_cp.js" "t_sd.js" "t_akce.js" "t_af.js" "t_divan.js" "t_funny.js" "t_talim.js" "t_lang.js" "t_limit.js" "t_vault.js" "t_nuxy1.js" "t_seal.js" "t_last.js" "t_fuzz.js chromium tr off new" "t_sa.js chromium tr new" "t_go.js chromium tr" "t_feat.js chromium tr")
else
  LIST=("t_fit.js" "t_fit.js webkit tr" "t_baslik.js" "t_baslik.js webkit" "t_mm.js" "t_mm.js webkit" "t_hattat.js" "t_hattat.js webkit en" "t_reltip.js" "t_reltip.js webkit" "t_eyalet.js" "t_eyalet.js webkit" "t_py.js" "t_py.js webkit en" "t_dp.js" "t_dp.js webkit en" "t_gf.js" "t_gf.js webkit en" "t_gl.js" "t_gl.js webkit en" "t_menu.js" "t_menu.js webkit en" "t_yz.js" "t_yz.js webkit en" "t_ek.js" "t_ek.js webkit en" "t_fx.js" "t_fx.js webkit en" "t_cp.js" "t_cp.js webkit en" "t_sd.js" "t_sd.js webkit en" "t_akce.js" "t_akce.js webkit" "t_af.js" "t_af.js webkit" "t_divan.js" "t_divan.js webkit" "t_funny.js" "t_funny.js webkit" "t_talim.js" "t_talim.js webkit" "t_lang.js" "t_lang.js webkit" "t_limit.js" "t_limit.js webkit" "t_vault.js" "t_vault.js webkit" "t_nuxy1.js" "t_nuxy1.js webkit" "t_seal.js" "ENGINE=webkit t_seal.js" "t_last.js"
        "t_repeat.js chromium 4" "t_fuzz.js chromium tr off new" "t_fuzz.js webkit en on vet" "t_fuzz.js chromium en off new 320 568"
        "t_ot.js chromium tr vet play" "t_ys.js chromium tr" "t_ys.js webkit en" "t_sa.js chromium tr new" "t_sa.js webkit en vet"
        "t_go.js chromium tr" "t_go.js webkit en" "t_feat.js chromium tr" "t_feat.js webkit en")
fi
curl -s -o /dev/null http://localhost:8792/index.html && LIST+=("t_geo.js")

cd $T || exit 1
mkdir -p out
BAD=0
for c in "${LIST[@]}"; do
  if [[ "$c" == ENGINE=* ]]; then e=${c%% *}; c=${c#* }; OUT=$(env $e node ${=c} 2>&1); else OUT=$(node ${=c} 2>&1); fi
  RC=$?
  F=$(print -r -- "$OUT" | grep -aE "^FAIL" )
  E=$(print -r -- "$OUT" | grep -aE "^errs " | grep -avE "^errs \[\] bad \[\]$|^errs \[\]$" )
  X=$(print -r -- "$OUT" | grep -aE "fark sayısı [1-9]|yakinTekrar\":[1-9]|Error:|TimeoutError" | head -3)
  S=$(print -r -- "$OUT" | grep -aE "geçti, [0-9]+ kaldı" | tail -1)
  N=$(print -r -- "$OUT" | grep -aE "^NOT:" | head -1)
  if [ -n "$F" ] || [ -n "$E" ] || [ -n "$X" ] || { [ $RC -ne 0 ] && [ -z "$N" ]; }; then
    BAD=1; echo "✗ $c  $S"; [ -n "$F" ] && print -r -- "$F" | head -5; [ -n "$E" ] && print -r -- "$E"; [ -n "$X" ] && print -r -- "$X"
    mkdir -p "$ROOT/.calisma"; HL="$ROOT/.calisma/hata_${${c// /_}//\//_}.log"; print -r -- "$OUT" > "$HL"; echo "  tam çıktı: $HL"
  else
    echo "✓ $c  ${S:-tamam}${N:+  ($N)}"
  fi
done
rm -rf out
cd "$ROOT"
if [ $BAD -eq 0 ]; then echo "\nTÜM TESTLER GEÇTİ"; exit 0; else echo "\nHATA VAR — build alma"; exit 1; fi
