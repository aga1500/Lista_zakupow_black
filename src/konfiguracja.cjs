'use strict';

// Wartości przekazuje proces uruchamiający; ten moduł nie czyta plików .env.
function konfiguracjaTestowa(srodowisko) {
  for (const nazwa of ['APP_ENV', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']) {
    if (typeof srodowisko[nazwa] !== 'string' || !srodowisko[nazwa].trim()) {
      throw new Error(`Brak wymaganego ustawienia: ${nazwa}`);
    }
  }
  if (srodowisko.APP_ENV !== 'test') {
    throw new Error('Ustawienie APP_ENV musi wskazywać środowisko testowe.');
  }
  let url;
  try {
    url = new URL(srodowisko.SUPABASE_URL);
  } catch {
    throw new Error('Nieprawidłowe ustawienie: SUPABASE_URL');
  }
  if (!['http:', 'https:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
      url.username || url.password) {
    throw new Error('Ustawienie SUPABASE_URL musi wskazywać lokalny serwer testowy.');
  }
  const klucz = srodowisko.SUPABASE_PUBLISHABLE_KEY;
  let publiczny = klucz.startsWith('sb_publishable_');
  if (!publiczny && klucz.split('.').length === 3) {
    try { publiczny = JSON.parse(Buffer.from(klucz.split('.')[1], 'base64url').toString()).role === 'anon'; } catch { /* odrzuć niepoprawny klucz */ }
  }
  if (!publiczny) throw new Error('Ustawienie SUPABASE_PUBLISHABLE_KEY musi być kluczem publicznym.');
  return { url: url.href, kluczPubliczny: srodowisko.SUPABASE_PUBLISHABLE_KEY };
}

module.exports = { konfiguracjaTestowa };
