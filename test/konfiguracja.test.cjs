const { test } = require('node:test');
const assert = require('node:assert/strict');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');

const testowe = { APP_ENV: 'test', SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_PUBLISHABLE_KEY: 'fikcyjny-klucz-publiczny' };

test('brak wymaganych ustawień wskazuje nazwę bez ujawniania wartości', () => {
  for (const nazwa of Object.keys(testowe)) {
    const dane = { ...testowe, [nazwa]: '' };
    assert.throws(() => konfiguracjaTestowa(dane), (blad) => {
      assert.equal(blad.message, `Brak wymaganego ustawienia: ${nazwa}`);
      return true;
    });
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
