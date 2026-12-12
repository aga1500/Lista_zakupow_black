const { test } = require('node:test');
const assert = require('node:assert/strict');
const { konfiguracjaTestowa, konfiguracjaPodgladu } = require('../src/konfiguracja.cjs');

const testowe = { APP_ENV: 'test', SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fikcyjny' };

test('brak wymaganych ustawień wskazuje nazwę bez ujawniania wartości', () => {
  for (const nazwa of Object.keys(testowe)) {
    const dane = { ...testowe, [nazwa]: '' };
    assert.throws(() => konfiguracjaTestowa(dane), (blad) => {
      assert.equal(blad.message, `Brak wymaganego ustawienia: ${nazwa}`);
      return true;
    });
  }
});

test('podgląd wymaga jawnego HTTPS Supabase, publicznego klucza i poprawnej ścieżki', () => {
  const dane = { APP_ENV: 'preview', SUPABASE_URL: 'https://przyklad.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fikcyjny', PUBLIC_BASE_PATH: '/Lista_zakupow_black/' };
  assert.equal(konfiguracjaPodgladu(dane).baza, '/Lista_zakupow_black/');
  assert.equal(konfiguracjaPodgladu(dane).adresZaproszen, '');
  assert.equal(konfiguracjaPodgladu({ ...dane, PUBLIC_INVITE_API_URL: 'https://poczta.example.test/api/zaproszenie' }).adresZaproszen, 'https://poczta.example.test/api/zaproszenie');
  assert.equal(konfiguracjaPodgladu({ ...dane, PUBLIC_INVITE_API_URL: 'https://przyklad.supabase.co/functions/v1/wyslij-zaproszenie' }).adresZaproszen, 'https://przyklad.supabase.co/functions/v1/wyslij-zaproszenie');
  assert.throws(() => konfiguracjaPodgladu({ ...dane, PUBLIC_INVITE_API_URL: 'https://inne.supabase.co/functions/v1/wyslij-zaproszenie' }), /PUBLIC_INVITE_API_URL/);
  for (const adres of ['http://poczta.example.test/api/zaproszenie', 'https://u:p@poczta.example.test/api/zaproszenie', 'https://poczta.example.test/', 'https://poczta.example.test/api/zaproszenie?x=1']) assert.throws(() => konfiguracjaPodgladu({ ...dane, PUBLIC_INVITE_API_URL: adres }), /PUBLIC_INVITE_API_URL/);
  for (const url of ['http://przyklad.supabase.co', 'https://przyklad.supabase.co.evil.test', 'https://przyklad.supabase.co/sciezka', 'https://u:p@przyklad.supabase.co', 'https://localhost']) {
    assert.throws(() => konfiguracjaPodgladu({ ...dane, SUPABASE_URL: url }), /SUPABASE_URL/);
  }
  for (const sciezka of ['//evil/', '/a/../', '/a/b/', 'repo/']) assert.throws(() => konfiguracjaPodgladu({ ...dane, PUBLIC_BASE_PATH: sciezka }), /PUBLIC_BASE_PATH/);
  for (const klucz of ['sb_secret_fikcyjny', `a.${Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url')}.c`]) {
    assert.throws(() => konfiguracjaPodgladu({ ...dane, SUPABASE_PUBLISHABLE_KEY: klucz }), (blad) => !blad.message.includes(klucz));
  }
  assert.throws(() => konfiguracjaPodgladu({ ...dane, APP_ENV: 'production' }), /APP_ENV/);
});

test('odrzuca klucze uprzywilejowane bez ujawniania ich wartości', () => {
  for (const klucz of ['sb_secret_fikcyjny', `a.${Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url')}.c`]) {
    assert.throws(() => konfiguracjaTestowa({ ...testowe, SUPABASE_PUBLISHABLE_KEY: klucz }), (blad) => !blad.message.includes(klucz));
  }
});

test('testy akceptują jedynie jawne środowisko testowe i lokalny adres', () => {
  assert.equal(konfiguracjaTestowa(testowe).url, 'http://127.0.0.1:54321/');
  assert.throws(() => konfiguracjaTestowa({ ...testowe, APP_ENV: 'production' }), /APP_ENV/);
  for (const url of ['https://example.invalid', 'http://localhost.example.invalid', 'http://u:p@localhost', 'niepoprawny-adres']) {
    assert.throws(() => konfiguracjaTestowa({ ...testowe, SUPABASE_URL: url }), (blad) => {
      assert.match(blad.message, /SUPABASE_URL/);
      assert.ok(!blad.message.includes(url));
      return true;
    });
  }
});
