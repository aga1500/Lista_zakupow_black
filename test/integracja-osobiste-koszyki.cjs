const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');

test('osobne koszyki zachowują niezależność, uprawnienia i zakończenie zakupów', async () => {
  const { url, kluczPubliczny } = konfiguracjaTestowa(process.env);
  assert.equal(new URL(url).port, '65321', 'Test wymaga odizolowanego stosu osobistych koszyków.');
  const nowy = () => createClient(url, kluczPubliczny, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const a = nowy(), b = nowy(), c = nowy(), anon = nowy();
  for (const osoba of [a, b, c]) {
    const wynik = await osoba.auth.signUp({ email: `test-${randomUUID()}@example.test`, password: `Test-${randomUUID()}-aA1!` });
    assert.ifError(wynik.error);
    assert.ok(wynik.data.session);
  }
  const lista = await a.rpc('utworz_liste_domyslna', { kategorie_wejscie: [{ nazwa: 'Test', produkty: ['Produkt'] }] });
  assert.ifError(lista.error);
  const dane = await a.from('kategorie').select('produkty(id,nazwa,wersja)').eq('lista_id', lista.data).single();
  assert.ifError(dane.error);
  const produkt = dane.data.produkty[0];
  const wybor = await a.rpc('zapisz_produkt', { produkt_id: produkt.id, oczekiwana_wersja: 1, nowa_nazwa: produkt.nazwa, nowy_wybor: true, nowa_jednostka: 'szt.', nowa_ilosc: 1 });
  assert.equal(wybor.data, true);
  async function zapros() {
    const kod = randomBytes(32).toString('hex');
    const zaproszenie = await a.rpc('utworz_zaproszenie', { wybrana_lista: lista.data, kod_wejscie: kod });
    assert.ifError(zaproszenie.error);
    const wynik = await b.rpc('przyjmij_zaproszenie', { kod_zaproszenia: kod });
    assert.equal(wynik.data, lista.data);
  }
  async function koszyk(osoba) {
    const wynik = await osoba.from('osobiste_koszyki').select('produkt_id').eq('produkt_id', produkt.id);
    assert.ifError(wynik.error);
    return wynik.data.length;
  }
  await zapros();
  assert.equal(await koszyk(a), 0);
  assert.equal(await koszyk(b), 0);
  assert.equal((await a.rpc('ustaw_koszyk', { produkt_id: produkt.id, oczekiwana_wersja: 2, nowy_stan: true })).data, true);
  assert.equal(await koszyk(a), 1);
  assert.equal(await koszyk(b), 0);
  assert.equal((await c.rpc('ustaw_koszyk', { produkt_id: produkt.id, oczekiwana_wersja: 3, nowy_stan: true })).data, false);
  assert.equal(await koszyk(c), 0);
  assert.ok((await anon.from('osobiste_koszyki').select('produkt_id')).error);
  assert.ok((await b.from('osobiste_koszyki').insert({ produkt_id: produkt.id, uzytkownik: (await b.auth.getUser()).data.user.id })).error);
  assert.equal((await b.rpc('ustaw_koszyk', { produkt_id: produkt.id, oczekiwana_wersja: 3, nowy_stan: true })).data, true);
  assert.equal(await koszyk(a), 1);
  assert.equal(await koszyk(b), 1);
  const bId = (await b.auth.getUser()).data.user.id;
  const cudzyKoszyk = await a.from('osobiste_koszyki').select('produkt_id').eq('uzytkownik', bId);
  assert.ifError(cudzyKoszyk.error);
  assert.equal(cudzyKoszyk.data.length, 0);
  const koniec = await b.rpc('zakoncz_zakupy', { wybrana_lista: lista.data, operacja_wejscie: randomUUID(), potwierdz_braki: false });
  assert.ifError(koniec.error);
  assert.equal(koniec.data.status, 'zakonczono');
  assert.equal(await koszyk(b), 0);
  assert.equal(await koszyk(a), 1);
  const wersja = await b.from('produkty').select('wersja').eq('id', produkt.id).single();
  assert.equal((await b.rpc('ustaw_koszyk', { produkt_id: produkt.id, oczekiwana_wersja: wersja.data.wersja, nowy_stan: true })).data, true);
  assert.equal((await a.rpc('odbierz_dostep', { wybrana_lista: lista.data, uczestnik: bId })).data, true);
  assert.equal(await koszyk(b), 0);
  await zapros();
  assert.equal(await koszyk(b), 0);
  assert.equal(await koszyk(a), 1);
  const obecny = await a.from('produkty').select('wersja').eq('id', produkt.id).single();
  assert.equal((await b.rpc('ustaw_koszyk', { produkt_id: produkt.id, oczekiwana_wersja: obecny.data.wersja, nowy_stan: true })).data, true);
  const przedUsunieciem = await a.from('produkty').select('wersja').eq('id', produkt.id).single();
  assert.equal((await a.rpc('zapisz_produkt', { produkt_id: produkt.id, oczekiwana_wersja: przedUsunieciem.data.wersja, nowa_nazwa: produkt.nazwa, nowy_wybor: false, nowa_jednostka: 'szt.', nowa_ilosc: 1 })).data, true);
  assert.equal(await koszyk(a), 0);
  assert.equal(await koszyk(b), 0);
  const poWyborze = await a.from('produkty').select('wersja').eq('id', produkt.id).single();
  assert.equal((await a.rpc('zapisz_produkt', { produkt_id: produkt.id, oczekiwana_wersja: poWyborze.data.wersja, nowa_nazwa: produkt.nazwa, nowy_wybor: true, nowa_jednostka: 'szt.', nowa_ilosc: 1 })).data, true);
  const wspolnaWersja = (await a.from('produkty').select('wersja').eq('id', produkt.id).single()).data.wersja;
  const rownoczesne = await Promise.all([a, b].map(osoba => osoba.rpc('ustaw_koszyk', { produkt_id: produkt.id, oczekiwana_wersja: wspolnaWersja, nowy_stan: true })));
  assert.ok(rownoczesne.every(w => !w.error));
  assert.equal(rownoczesne.filter(w => w.data === true).length, 1);
  const przegrany = rownoczesne[0].data ? b : a;
  const aktualnaWersja = (await przegrany.from('produkty').select('wersja').eq('id', produkt.id).single()).data.wersja;
  assert.equal((await przegrany.rpc('ustaw_koszyk', { produkt_id: produkt.id, oczekiwana_wersja: aktualnaWersja, nowy_stan: true })).data, true);
  assert.equal(await koszyk(a), 1);
  assert.equal(await koszyk(b), 1);
});
