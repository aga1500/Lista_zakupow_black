const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');

test('czyszczenie listy jest atomowe, sprawdza wersje i uprawnienia oraz czyści koszyki', async () => {
  const { url, kluczPubliczny } = konfiguracjaTestowa(process.env);
  const nowy = () => createClient(url, kluczPubliczny, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const a = nowy(), b = nowy(), c = nowy();
  for (const klient of [a, b, c]) {
    const wynik = await klient.auth.signUp({ email: `test-${randomUUID()}@example.test`, password: `Test-${randomUUID()}-aA1!` });
    assert.ok(!wynik.error && wynik.data.session);
  }
  const lista = await a.rpc('utworz_liste_domyslna', { kategorie_wejscie: [{ nazwa: 'Test', produkty: ['A', 'B', 'C'] }] });
  assert.ok(!lista.error);
  const odczyt = async () => {
    const wynik = await a.from('kategorie').select('produkty(id,nazwa,wybrany,wersja)').eq('lista_id', lista.data).single();
    assert.ok(!wynik.error); return wynik.data.produkty;
  };
  const produkty = await odczyt();
  const zaznacz = async p => a.rpc('zapisz_produkt', { produkt_id: p.id, oczekiwana_wersja: p.wersja, nowa_nazwa: p.nazwa, nowy_wybor: true, nowa_jednostka: 'szt.', nowa_ilosc: 1 });
  for (const p of produkty.slice(0, 2)) assert.equal((await zaznacz(p)).data, true);
  const historia = await a.rpc('zapisz_kopie_historii', { wybrana_lista: lista.data, operacja_wejscie: randomUUID() });
  assert.ok(!historia.error);
  const historiaPrzed = await a.from('historia_list').select('dane').eq('id', historia.data.id).single();
  assert.ok(!historiaPrzed.error);
  const kod = randomBytes(32).toString('hex');
  assert.ok(!(await a.rpc('utworz_zaproszenie', { wybrana_lista: lista.data, kod_wejscie: kod })).error);
  assert.equal((await b.rpc('przyjmij_zaproszenie', { kod_zaproszenia: kod })).data, lista.data);
  let wybrane = await odczyt();
  const migawka = () => wybrane.filter(p => p.wybrany).map(({ id, wersja }) => ({ id, wersja }));
  assert.ok((await c.rpc('wyczysc_wybor_listy', { wybrana_lista: lista.data, oczekiwane: migawka() })).error);
  const pierwszy = wybrane.find(p => p.wybrany);
  assert.equal((await a.rpc('ustaw_koszyk', { produkt_id: pierwszy.id, oczekiwana_wersja: pierwszy.wersja, nowy_stan: true })).data, true);
  wybrane = await odczyt();
  const poPierwszym = wybrane.find(p => p.id === pierwszy.id);
  assert.equal((await b.rpc('ustaw_koszyk', { produkt_id: pierwszy.id, oczekiwana_wersja: poPierwszym.wersja, nowy_stan: true })).data, true);
  wybrane = await odczyt();
  const oczekiwane = migawka();
  const nieaktualne = oczekiwane.map((p, index) => index === 0 ? { ...p, wersja: p.wersja + 1 } : p);
  assert.equal((await a.rpc('wyczysc_wybor_listy', { wybrana_lista: lista.data, oczekiwane: nieaktualne })).data, false);
  assert.equal((await a.rpc('wyczysc_wybor_listy', { wybrana_lista: lista.data, oczekiwane: [...oczekiwane, oczekiwane[0]] })).data, false);
  assert.equal((await a.rpc('wyczysc_wybor_listy', { wybrana_lista: lista.data, oczekiwane: oczekiwane.slice(0, 1) })).data, false);
  assert.equal((await odczyt()).filter(p => p.wybrany).length, 2);
  assert.equal((await b.rpc('wyczysc_wybor_listy', { wybrana_lista: lista.data, oczekiwane })).data, true);
  const po = await odczyt();
  assert.equal(po.length, 3); assert.ok(po.every(p => !p.wybrany));
  const poprzednioNiewybrany = wybrane.find(p => !p.wybrany);
  assert.equal(po.find(p => p.id === poprzednioNiewybrany.id).wersja, poprzednioNiewybrany.wersja);
  const historiaPo = await a.from('historia_list').select('dane').eq('id', historia.data.id).single();
  assert.ok(!historiaPo.error); assert.deepEqual(historiaPo.data, historiaPrzed.data);
  for (const klient of [a, b]) {
    const koszyk = await klient.from('osobiste_koszyki').select('produkt_id').in('produkt_id', po.map(p => p.id));
    assert.ok(!koszyk.error); assert.equal(koszyk.data.length, 0);
  }
  assert.equal((await a.rpc('wyczysc_wybor_listy', { wybrana_lista: lista.data, oczekiwane })).data, false);
  assert.equal((await zaznacz(po[0])).data, true);
  assert.equal((await a.rpc('wyczysc_wybor_listy', { wybrana_lista: lista.data, oczekiwane: [] })).data, false);
  assert.equal((await odczyt()).filter(p => p.wybrany).length, 1);
  const uczestnik = (await b.auth.getUser()).data.user.id;
  assert.ok(!(await a.rpc('odbierz_dostep', { wybrana_lista: lista.data, uczestnik })).error);
  assert.ok((await b.rpc('wyczysc_wybor_listy', { wybrana_lista: lista.data, oczekiwane: [] })).error);
});
