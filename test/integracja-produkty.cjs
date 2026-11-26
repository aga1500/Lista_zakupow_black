const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');

test('ilości, uprawnienia i konflikt edycji produktów w lokalnej bazie', async () => {
  const { url, kluczPubliczny } = konfiguracjaTestowa(process.env);
  const klient = () => createClient(url, kluczPubliczny, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const a = klient(), drugaSesja = klient(), c = klient();
  const email = `test-${randomUUID()}@example.com`, haslo = `Test-${randomUUID()}-aA1!`;
  const konto = await a.auth.signUp({ email, password: haslo });
  const obcy = await c.auth.signUp({ email: `test-${randomUUID()}@example.com`, password: haslo });
  assert.ok(!konto.error && !obcy.error && konto.data.session && obcy.data.session);
  assert.ok(!(await drugaSesja.auth.signInWithPassword({ email, password: haslo })).error);
  const lista = await a.rpc('utworz_liste_domyslna', { kategorie_wejscie: [] });
  assert.ok(!lista.error);
  const kategoria = await a.from('kategorie').insert({ lista_id: lista.data, nazwa: 'Kategoria testowa' }).select('id').single();
  assert.ok(!kategoria.error);
  const utworzony = await a.from('produkty').insert({ kategoria_id: kategoria.data.id, nazwa: 'Produkt testowy' }).select('id,wersja').single();
  assert.ok(!utworzony.error);
  const produkt = utworzony.data;
  const zapis = (osoba, wersja, ilosc, jednostka = 'szt.', nazwa = 'Produkt testowy') => osoba.rpc('zapisz_produkt', { produkt_id: produkt.id, oczekiwana_wersja: wersja, nowa_nazwa: nazwa, nowy_wybor: true, nowa_jednostka: jednostka, nowa_ilosc: ilosc });
  for (const [ilosc, jednostka] of [[0, 'szt.'], [1.5, 'szt.'], [1000, 'szt.'], [0, 'kg'], [0.001, 'kg'], [999.999, 'kg'], [1000, 'kg']]) {
    assert.ok((await zapis(a, 1, ilosc, jednostka)).error, 'Niepoprawna ilość musi zostać odrzucona.');
  }
  assert.ok((await zapis(a, 1, 1, 'szt.', '   ')).error, 'Pusta nazwa musi zostać odrzucona.');
  assert.ok((await a.from('produkty').insert({ kategoria_id: kategoria.data.id, nazwa: 'Test', ilosc: 1.5, jednostka: 'szt.' })).error);
  assert.ok(!(await zapis(c, 1, 1)).data, 'Obce konto nie może zapisać produktu.');
  assert.ok((await a.from('produkty').update({ nazwa: 'Zmiana bez wersji' }).eq('id', produkt.id)).error);
  assert.equal((await zapis(a, 1, 2)).data, true);
  assert.equal((await zapis(drugaSesja, 1, 3)).data, false, 'Nieaktualna wersja nie może nadpisać zmian.');
  const aktualny = await drugaSesja.from('produkty').select('ilosc,wersja').eq('id', produkt.id).single();
  assert.equal(aktualny.data.ilosc, 2);
  assert.equal(aktualny.data.wersja, 2);
  assert.equal((await zapis(drugaSesja, 2, 0.5, 'kg')).data, true);
  const po = await a.from('produkty').select('ilosc,jednostka,wybrany,wersja').eq('id', produkt.id).single();
  assert.equal(po.data.ilosc, 0.5); assert.equal(po.data.jednostka, 'kg'); assert.equal(po.data.wybrany, true); assert.equal(po.data.wersja, 3);
  assert.equal((await zapis(a, 3, 999.99, 'kg')).data, true);
  assert.equal((await zapis(a, 4, 0.01, 'kg')).data, true);
  assert.equal((await zapis(a, 5, 999, 'szt.')).data, true);
  assert.equal((await zapis(a, 6, 1, 'szt.')).data, true);
  const poOdswiezeniu = await a.from('kategorie').select('id,produkty(id)').eq('lista_id', lista.data).single();
  assert.equal(poOdswiezeniu.data.produkty[0].id, produkt.id);
  await a.auth.signOut({ scope: 'local' }); await drugaSesja.auth.signOut({ scope: 'local' }); await c.auth.signOut({ scope: 'local' });
});
