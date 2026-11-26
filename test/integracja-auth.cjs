const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');

test('lokalne konto testowe: rejestracja, logowanie, błędne hasło i wylogowanie', async () => {
  const konfiguracja = konfiguracjaTestowa(process.env);
  const klient = createClient(konfiguracja.url, konfiguracja.kluczPubliczny, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
  const email = `test-${randomUUID()}@example.com`;
  const password = `Test-${randomUUID()}-aA1!`;
  const rejestracja = await klient.auth.signUp({ email, password });
  assert.ok(!rejestracja.error, 'Rejestracja testowa nie powiodła się.');
  assert.ok(rejestracja.data.session, 'Brak sesji po rejestracji.');
  const wylogowanie = await klient.auth.signOut({ scope: 'local' });
  assert.ok(!wylogowanie.error, 'Wylogowanie nie powiodło się.');
  assert.equal((await klient.auth.getSession()).data.session, null);
  const blad = await klient.auth.signInWithPassword({ email, password: 'bledne-testowe-haslo' });
  assert.ok(blad.error);
  assert.equal(blad.data.session, null);
  const logowanie = await klient.auth.signInWithPassword({ email, password });
  assert.ok(!logowanie.error, 'Logowanie testowe nie powiodło się.');
  assert.ok(logowanie.data.session);
  await klient.auth.signOut({ scope: 'local' });
});

test('niedostępna usługa nie tworzy sesji', async () => {
  const klient = createClient('http://127.0.0.1:1', 'sb_publishable_fikcyjny', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async () => { throw new Error('Niedostępna usługa testowa'); } }
  });
  const wynik = await klient.auth.signInWithPassword({ email: 'test@example.com', password: 'fikcyjne-haslo' });
  assert.ok(wynik.error);
  assert.equal(wynik.data.session, null);
});
