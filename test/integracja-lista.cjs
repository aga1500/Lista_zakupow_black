const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');

test('listy domyślne: izolacja kont, kopia, ponowne logowanie i wycofanie błędu', async () => {
  const { url, kluczPubliczny } = konfiguracjaTestowa(process.env);
  const nowy = () => createClient(url, kluczPubliczny, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const a = nowy(); const c = nowy(); const anonim = nowy();
  const haslo = `Test-${randomUUID()}-aA1!`;
  const emailA = `test-${randomUUID()}@example.com`;
  for (const [klient, email] of [[a, emailA], [c, `test-${randomUUID()}@example.com`]]) {
    const wynik = await klient.auth.signUp({ email, password: haslo });
    assert.ok(!wynik.error && wynik.data.session, 'Nie udało się utworzyć konta testowego.');
  }
  const dane = [{ nazwa: 'Przykładowa kategoria', produkty: ['Przykładowy produkt'] }];
  const niepoprawne = await c.rpc('utworz_liste_domyslna', { kategorie_wejscie: [{ nazwa: '', produkty: ['Produkt'] }] });
  assert.ok(niepoprawne.error);
  assert.equal((await c.from('listy').select('id')).data.length, 0);
  assert.equal((await c.from('listy_domyslne').select('lista_id')).data.length, 0);
  const listaA = await a.rpc('utworz_liste_domyslna', { kategorie_wejscie: dane });
  const listaC = await c.rpc('utworz_liste_domyslna', { kategorie_wejscie: dane });
  assert.ok(!listaA.error && !listaC.error, 'Nie udało się utworzyć list testowych.');
  const katA = await a.from('kategorie').select('id,produkty(id,nazwa)').eq('lista_id', listaA.data).single();
  const katC = await c.from('kategorie').select('id,produkty(id,nazwa)').eq('lista_id', listaC.data).single();
  assert.ok(!katA.error && !katC.error);
  const produkt = katA.data.produkty[0].id;
  assert.equal((await c.from('listy').select('id').eq('id', listaA.data)).data.length, 0);
  assert.equal((await c.from('kategorie').select('id').eq('id', katA.data.id)).data.length, 0);
  assert.equal((await c.from('produkty').select('id').eq('id', produkt)).data.length, 0);
  assert.ok((await c.from('produkty').update({ nazwa: 'Obca zmiana' }).eq('id', produkt).select()).error);
  assert.equal((await c.from('produkty').delete().eq('id', produkt).select()).data.length, 0);
  assert.ok((await c.from('kategorie').update({ nazwa: 'Obca zmiana' }).eq('id', katA.data.id).select()).error);
  assert.equal((await c.from('listy').delete().eq('id', listaA.data).select()).data.length, 0);
  assert.ok((await c.from('produkty').insert({ kategoria_id: katA.data.id, nazwa: 'Obcy produkt' })).error);
  assert.ok((await c.from('kategorie').insert({ lista_id: listaA.data, nazwa: 'Obca kategoria' })).error);
  assert.ok((await anonim.from('listy').select('id')).error);
  const edycja = await a.rpc('zapisz_produkt', { produkt_id: produkt, oczekiwana_wersja: 1, nowa_nazwa: 'Zmieniony produkt', nowy_wybor: false, nowa_jednostka: 'szt.', nowa_ilosc: 1 });
  assert.ok(!edycja.error && edycja.data);
  const niezmieniona = await c.from('produkty').select('nazwa').eq('id', katC.data.produkty[0].id).single();
  assert.equal(niezmieniona.data.nazwa, 'Przykładowy produkt');
  await a.auth.signOut({ scope: 'local' });
  assert.ok(!(await a.auth.signInWithPassword({ email: emailA, password: haslo })).error);
  const domyslna = await a.from('listy_domyslne').select('lista_id').single();
  assert.equal(domyslna.data.lista_id, listaA.data);
  const zapisany = await a.from('produkty').select('nazwa').eq('id', produkt).single();
  assert.equal(zapisany.data.nazwa, 'Zmieniony produkt');
  const przed = await c.from('listy').select('id');
  const blad = await c.rpc('utworz_liste_domyslna', { kategorie_wejscie: dane });
  assert.ok(blad.error);
  const po = await c.from('listy').select('id');
  assert.equal(po.data.length, przed.data.length);
  await a.auth.signOut({ scope: 'local' }); await c.auth.signOut({ scope: 'local' });
});

test('równoczesne tworzenie listy domyślnej przez dwie sesje pozostawia jedną listę', async () => {
  const { url, kluczPubliczny } = konfiguracjaTestowa(process.env);
  const nowy = () => createClient(url, kluczPubliczny, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const pierwsza = nowy(); const druga = nowy();
  const haslo = `Test-${randomUUID()}-aA1!`;
  const email = `test-${randomUUID()}@example.com`;
  const rejestracja = await pierwsza.auth.signUp({ email, password: haslo });
  assert.ok(!rejestracja.error && rejestracja.data.session, 'Nie udało się utworzyć konta testowego.');
  assert.ok(!(await druga.auth.signInWithPassword({ email, password: haslo })).error, 'Nie udało się otworzyć drugiej sesji.');
  const warianty = ['Pierwsza kategoria', 'Druga kategoria'];
  const wyniki = await Promise.all([pierwsza, druga].map((klient, i) => klient.rpc('utworz_liste_domyslna', {
    kategorie_wejscie: [{ nazwa: warianty[i], produkty: ['Produkt testowy'] }]
  })));
  const udane = wyniki.filter(wynik => !wynik.error);
  const odrzucone = wyniki.filter(wynik => wynik.error);
  assert.equal(udane.length, 1, 'Dokładnie jedna próba powinna się powieść.');
  assert.equal(odrzucone.length, 1, 'Druga próba powinna zostać odrzucona.');
  const listy = await pierwsza.from('listy').select('id');
  assert.ok(!listy.error);
  assert.deepEqual(listy.data.map(lista => lista.id), [udane[0].data]);
  const domyslna = await druga.from('listy_domyslne').select('lista_id').single();
  assert.ok(!domyslna.error);
  assert.equal(domyslna.data.lista_id, udane[0].data);
  const zawartosc = await druga.from('kategorie').select('nazwa,produkty(nazwa)').eq('lista_id', udane[0].data);
  assert.ok(!zawartosc.error);
  assert.deepEqual(zawartosc.data, [{ nazwa: warianty[wyniki.indexOf(udane[0])], produkty: [{ nazwa: 'Produkt testowy' }] }]);
  await pierwsza.auth.signOut({ scope: 'local' }); await druga.auth.signOut({ scope: 'local' });
});
