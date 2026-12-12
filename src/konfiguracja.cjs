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

// Oddzielny, jawny tryb budowania dla projektu Supabase przeznaczonego do prób.
function konfiguracjaPodgladu(srodowisko) {
  if (srodowisko.APP_ENV !== 'preview') throw new Error('Ustawienie APP_ENV musi wskazywać środowisko podglądu.');
  for (const nazwa of ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'PUBLIC_BASE_PATH']) {
    if (typeof srodowisko[nazwa] !== 'string' || !srodowisko[nazwa].trim()) throw new Error(`Brak wymaganego ustawienia: ${nazwa}`);
  }
  let url;
  try { url = new URL(srodowisko.SUPABASE_URL); } catch { throw new Error('Nieprawidłowe ustawienie: SUPABASE_URL'); }
  if (url.protocol !== 'https:' || !/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname) || url.port || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Ustawienie SUPABASE_URL musi wskazywać projekt Supabase przez HTTPS.');
  }
  const klucz = srodowisko.SUPABASE_PUBLISHABLE_KEY;
  let publiczny = /^sb_publishable_[A-Za-z0-9_-]+$/.test(klucz);
  if (!publiczny && klucz.split('.').length === 3) {
    try { publiczny = JSON.parse(Buffer.from(klucz.split('.')[1], 'base64url').toString()).role === 'anon'; } catch { /* odrzuć niepoprawny klucz */ }
  }
  if (!publiczny) throw new Error('Ustawienie SUPABASE_PUBLISHABLE_KEY musi być kluczem publicznym.');
  const baza = srodowisko.PUBLIC_BASE_PATH;
  if (!/^\/(?:[A-Za-z0-9._-]+\/)?$/.test(baza) || baza.includes('..')) throw new Error('Nieprawidłowe ustawienie: PUBLIC_BASE_PATH');
  let adresZaproszen = '';
  if (srodowisko.PUBLIC_INVITE_API_URL) {
    let adres;
    try { adres = new URL(srodowisko.PUBLIC_INVITE_API_URL); } catch { throw new Error('Nieprawidłowe ustawienie: PUBLIC_INVITE_API_URL'); }
    const edge = adres.origin === url.origin && adres.pathname === '/functions/v1/wyslij-zaproszenie';
    if (adres.protocol !== 'https:' || adres.username || adres.password || (!edge && adres.pathname !== '/api/zaproszenie') || adres.search || adres.hash) throw new Error('Nieprawidłowe ustawienie: PUBLIC_INVITE_API_URL');
    adresZaproszen = adres.href;
  }
  return { url: url.href, kluczPubliczny: klucz, baza, adresZaproszen };
}

module.exports = { konfiguracjaTestowa, konfiguracjaPodgladu };
