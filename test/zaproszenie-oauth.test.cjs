const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createClient } = require('@supabase/supabase-js');

test('logowanie Google przekazuje ścieżkę podglądu i prośbę o wybór konta', async () => {
  const { opcjeGoogle } = await import('../app/zaproszenie-oauth.mjs');
  const opcje = opcjeGoogle('/projekt-testowy/', 'https://example.test');
  const klient = createClient('http://127.0.0.1:1', 'sb_publishable_fikcyjny', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
  const wynik = await klient.auth.signInWithOAuth({ provider: 'google', options: { ...opcje, skipBrowserRedirect: true } });
  assert.equal(wynik.error, null);
  assert.equal(new URL(wynik.data.url).searchParams.get('redirect_to'), 'https://example.test/projekt-testowy/');
  assert.equal(new URL(wynik.data.url).searchParams.get('prompt'), 'select_account');
});

test('zaproszenie przetrwa przekierowanie w tej karcie i jest ograniczone czasowo', async () => {
  const { pobierzZaproszenieOAuth, zachowajZaproszenieOAuth, usunZaproszenieOAuth } = await import('../app/zaproszenie-oauth.mjs');
  const dane = new Map();
  const pamiec = { getItem: k => dane.get(k) ?? null, setItem: (k, v) => dane.set(k, v), removeItem: k => dane.delete(k) };
  const kod = 'a'.repeat(64);
  assert.equal(zachowajZaproszenieOAuth(pamiec, kod, 1000), true);
  assert.equal(pobierzZaproszenieOAuth(pamiec, 2000), kod);
  assert.equal(pobierzZaproszenieOAuth(pamiec, 30 * 60 * 1000 + 1001), null);
  assert.equal(dane.size, 0);
  assert.equal(zachowajZaproszenieOAuth(pamiec, 'niepoprawny', 1000), false);
  assert.equal(zachowajZaproszenieOAuth(null, kod, 1000), false);
  assert.equal(zachowajZaproszenieOAuth({ setItem() { throw new Error(); } }, kod, 1000), false);
  assert.equal(zachowajZaproszenieOAuth(pamiec, kod, 1000), true);
  assert.equal(pobierzZaproszenieOAuth(pamiec, 999), null);
  assert.equal(zachowajZaproszenieOAuth(pamiec, kod, 1000), true);
  usunZaproszenieOAuth(pamiec);
  assert.equal(pobierzZaproszenieOAuth(pamiec, 1000), null);
});
