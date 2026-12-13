#!/bin/bash
echo "📦 Web dosyaları kopyalanıyor..."
cp index.html style.css game.js analytics.js sounds.js haptics.js translations.js gamecenter.js revenuecat.bundle.js rewardedads.js interstitialads.js notifications.js oteki.js vault.js langpick.js talim.js www/  # 7 Aralık 2026: eksik JS dosyaları eklendi
cp -r assets data www/
echo "🔄 Capacitor sync..."
./node_modules/.bin/cap sync ios
echo "🌐 Vercel deploy..."
vercel --prod --yes 2>&1 | grep -E "Aliased|Error|✓"
echo "✅ Hazır! Xcode'dan ⌘+R, web: https://sadrazam-web.vercel.app"
