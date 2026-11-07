// Vercel Edge Middleware — SADECE deploy katmanında çalışır, index.html/game.js'e
// dokunmaz, native (App Store) build'ini etkilemez (native hiç Vercel'e uğramaz).
//
// GÜVENLİK NOTU: GitHub deposu (rakuappdigital/sadrazam) PUBLIC. Şifreyi burada
// sabit metin olarak yazmak, repoyu okuyan herkese şifreyi vermek demektir —
// bu yüzden şifre KOD İÇİNDE DEĞİL, Vercel proje ayarlarındaki (yalnız o
// projeye özel, repoya hiç girmeyen) SD_GATE_PASSWORD ortam değişkeninde.
const COOKIE = 'sd_ok';

export default function middleware(request) {
  const url = new URL(request.url);
  const host = request.headers.get('host') || '';

  // Eski adres: oyun KALICI OLARAK kapalı, şifreyle de açılmaz. Destek/gizlilik açık.
  if (host.startsWith('sadrazam-web')) {
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return Response.redirect(new URL('/support.html', url), 302);
    }
    return;
  }

  // Yeni adres: gerçek şifre kapısı (env var, repoda yok).
  const PASSWORD = process.env.SD_GATE_PASSWORD;
  if (!PASSWORD) {
    // Ortam değişkeni ayarlanmadıysa güvenli taraf: hiçbir şey göstermez.
    return new Response('Service unavailable', { status: 503 });
  }

  const cookieHeader = request.headers.get('cookie') || '';
  const authed = cookieHeader.split(';').some((c) => c.trim() === `${COOKIE}=1`);

  const pw = url.searchParams.get('pw');
  if (pw !== null) {
    if (pw === PASSWORD) {
      const dest = new URL(url.pathname, url);
      return new Response(null, {
        status: 302,
        headers: {
          Location: dest.toString(),
          'Set-Cookie': `${COOKIE}=1; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
        },
      });
    }
    return new Response(loginHtml(true), {
      status: 401,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  }

  if (!authed) {
    return new Response(loginHtml(false), {
      status: 401,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  }
  return;
}

function loginHtml(wrong) {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Giriş</title>
<style>
body{display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#14100b;font-family:-apple-system,sans-serif;}
form{background:#241b11;padding:28px 32px;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.5);text-align:center;}
input{padding:10px 12px;border-radius:8px;border:1px solid #6b5636;margin:0 8px 0 0;font-size:16px;background:#1a140c;color:#eee;}
button{padding:10px 18px;border-radius:8px;border:none;background:#c9a24b;color:#1a140c;font-weight:bold;font-size:16px;cursor:pointer;}
p{color:#d66;margin:0 0 12px;font-size:14px;}
</style></head><body>
<form method="GET" action="/">
${wrong ? '<p>Yanlış şifre.</p>' : ''}
<input type="password" name="pw" placeholder="Şifre" autofocus required>
<button type="submit">Gir</button>
</form></body></html>`;
}
