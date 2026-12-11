const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');

test('zmiana nazwy i usuwanie produktów oraz kategorii wymaga dostępu', async () => {
  const { url, kluczPubliczny } = konfiguracjaTestowa(process.env);
  const nowy = () => createClient(url, kluczPubliczny, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const a = nowy(), b = nowy(), c = nowy();
  for (const klient of [a, b, c]) {
    const wynik = await klient.auth.signUp({ email: `test-${randomUUID()}@example.test`, password: `Test-${randomUUID()}-aA1!` });
    assert.ok(!wynik.error && wynik.data.session);
  }
  const lista = await a.rpc('utworz_liste_domyslna', { kategorie_wejscie: [{ nazwa: 'Kategoria', produkty: ['Pierwszy', 'Drugi'] }] });
  assert.ok(!lista.error);
  const kat = await a.from('kategorie').select('id,nazwa,wersja_kolejnosci,produkty(id,nazwa,wersja)').eq('lista_id', lista.data).single();
  assert.ok(!kat.error);
  const zmien = (klient, poprzednia, nowa) => klient.rpc('zmien_nazwe_kategorii', { kategoria_wejscie: kat.data.id, poprzednia_nazwa: poprzednia, nowa_nazwa: nowa });
  assert.ok((await zmien(c, 'Kategoria', 'Obca')).error);
  assert.ok((await zmien(a, 'Kategoria', '   ')).error);
  const kod = randomBytes(32).toString('hex');
  assert.ok(!(await a.rpc('utworz_zaproszenie', { wybrana_lista: lista.data, kod_wejscie: kod })).error);
  assert.equal((await b.rpc('przyjmij_zaproszenie', { kod_zaproszenia: kod })).data, lista.data);
  assert.equal((await zmien(b, 'Kategoria', 'Zmieniona')).data, true);
  assert.equal((await zmien(a, 'Kategoria', 'Nieaktualna')).data, false);
  const pierwszy = kat.data.produkty.find(p => p.nazwa === 'Pierwszy');
  assert.equal((await c.from('produkty').delete().eq('id', pierwszy.id).select('id')).data.length, 0);
  assert.equal((await b.from('produkty').delete().eq('id', pierwszy.id).eq('wersja', pierwszy.wersja + 1).select('id')).data.length, 0);
  assert.equal((await b.from('produkty').delete().eq('id', pierwszy.id).eq('wersja', pierwszy.wersja).select('id')).data.length, 1);
  assert.equal((await a.from('kategorie').delete().eq('id', kat.data.id).eq('wersja_kolejnosci', kat.data.wersja_kolejnosci).select('id')).data.length, 0);
  const aktualna = await a.from('kategorie').select('wersja_kolejnosci,produkty(id)').eq('id', kat.data.id).single();
  assert.equal(aktualna.data.produkty.length, 1);
  assert.equal((await c.from('kategorie').delete().eq('id', kat.data.id).select('id')).data.length, 0);
  assert.equal((await b.from('kategorie').delete().eq('id', kat.data.id).eq('wersja_kolejnosci', aktualna.data.wersja_kolejnosci).select('id')).data.length, 1);
  assert.equal((await a.from('produkty').select('id').eq('id', aktualna.data.produkty[0].id)).data.length, 0);
  const kolejna = await a.from('kategorie').insert({ lista_id: lista.data, nazwa: 'Pozostaje' }).select('id').single();
  assert.ok(!kolejna.error);
  assert.ok(!(await a.rpc('odbierz_dostep', { wybrana_lista: lista.data, uczestnik: (await b.auth.getUser()).data.user.id })).error);
  assert.ok((await b.rpc('zmien_nazwe_kategorii', { kategoria_wejscie: kolejna.data.id, poprzednia_nazwa: 'Pozostaje', nowa_nazwa: 'Brak dostępu' })).error);
  assert.equal((await b.from('kategorie').delete().eq('id', kolejna.data.id).select('id')).data.length, 0);
  assert.equal((await a.from('kategorie').select('nazwa').eq('id', kolejna.data.id).single()).data.nazwa, 'Pozostaje');
});
