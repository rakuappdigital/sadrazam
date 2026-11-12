#!/bin/bash
# Sürüm tek komutla: ana menü altındaki yazı (ölçüm sürümü BURADAN okur — analytics.js) + Xcode projesi.
#   tools/surum.sh            → yalnız denetler (uyuşmazlıkta çıkış kodu 1)
#   tools/surum.sh 1.7.5 56   → sürüm + build numarasını iki yere de yazar, sonra denetler
cd "$(dirname "$0")/.."
PBX=ios/App/App.xcodeproj/project.pbxproj
if [ -n "$1" ]; then
  sed -i '' -E "s/(<div id=\"intro-footer\">v)[0-9]+\.[0-9]+\.[0-9]+/\1$1/" index.html
  sed -i '' -E "s/MARKETING_VERSION = [0-9.]+;/MARKETING_VERSION = $1;/g" "$PBX"
  [ -n "$2" ] && sed -i '' -E "s/CURRENT_PROJECT_VERSION = [0-9]+;/CURRENT_PROJECT_VERSION = $2;/g" "$PBX"
fi
F=$(sed -n -E 's/.*<div id="intro-footer">v([0-9]+\.[0-9]+\.[0-9]+).*/\1/p' index.html)
M=$(sed -n -E 's/.*MARKETING_VERSION = ([0-9.]+);.*/\1/p' "$PBX" | sort -u | tr '\n' ' ' | sed 's/ $//')
B=$(sed -n -E 's/.*CURRENT_PROJECT_VERSION = ([0-9]+);.*/\1/p' "$PBX" | sort -u | tr '\n' ' ' | sed 's/ $//')
echo "menü yazısı: v$F · Xcode: $M ($B)"
[ "$F" = "$M" ] && echo SURUM_OK || { echo "HATA: menü yazısı ile Xcode sürümü farklı — ölçüm yanlış sürüm yazar"; exit 1; }
