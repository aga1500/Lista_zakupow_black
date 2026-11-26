const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
const { createClient } = require('@supabase/supabase-js');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');

test('fikcyjne zaproszenie e-mail jest autoryzowane i trafia do lokalnej poczty', async () => {
  const { url, kluczPubliczny } = konfiguracjaTestowa(process.env);
  const nowy = () => createClient(url, kluczPubliczny, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const a = nowy(), b = nowy(), c = nowy(); const haslo = `Test-${randomUUID()}-aA1!`;
  const odbiorca = `test-${randomUUID()}@example.test`;
  for (const [klient, email] of [[a, `test-${randomUUID()}@example.com`], [b, odbiorca], [c, `test-${randomUUID()}@example.com`]]) {
    const wynik = await klient.auth.signUp({ email, password: haslo });
    assert.ok(!wynik.error && wynik.data.session, 'Nie udało się utworzyć fikcyjnego konta.');
  }
  const lista = await a.rpc('utworz_liste_domyslna', { kategorie_wejscie: [] }); assert.ok(!lista.error);
  const vite = path.join(__dirname, '..', 'node_modules', 'vite', 'bin', 'vite.js');
  const proces = spawn(process.execPath, [vite, '--host', '127.0.0.1', '--port', '0', '--strictPort'], { cwd: path.join(__dirname, '..'), env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
  let wyjscie = '';
  proces.stderr.on('data', dane => { wyjscie += dane; });
  try {
    const adres = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Serwer testowy nie uruchomił się na czas.')), 10000);
      proces.stdout.on('data', dane => {
        wyjscie += dane;
        const wynik = wyjscie.match(/http:\/\/127\.0\.0\.1:\d+\//);
        if (wynik) { clearTimeout(timer); resolve(wynik[0]); }
      });
      proces.once('error', () => { clearTimeout(timer); reject(new Error('Błąd serwera testowego.')); });
      proces.once('exit', () => { clearTimeout(timer); reject(new Error('Serwer testowy zakończył pracę.')); });
    });
    const wyslij = async (klient, email, origin = adres.slice(0, -1), operacja = randomUUID()) => {
      const { data } = await klient.auth.getSession();
      return fetch(new URL('/api/zaproszenie', adres), {
        method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ listaId: lista.data, email, operacja })
      });
    };
    assert.equal((await wyslij(c, odbiorca)).status, 403);
    assert.equal((await wyslij(a, 'test@example.com')).status, 400);
    assert.equal((await wyslij(a, odbiorca, 'http://example.invalid')).status, 403);
    assert.equal((await a.rpc('lista_zaproszen', { wybrana_lista: lista.data })).data.length, 0);
    const operacja = randomUUID();
    const wyniki = await Promise.all([wyslij(a, odbiorca, adres.slice(0, -1), operacja), wyslij(a, odbiorca, adres.slice(0, -1), operacja)]);
    assert.deepEqual(wyniki.map(w => w.status).sort(), [200, 409]);
    assert.equal((await a.rpc('lista_zaproszen', { wybrana_lista: lista.data })).data.length, 1);
    assert.equal((await wyslij(a, odbiorca, adres.slice(0, -1), operacja)).status, 409);
    assert.ok((await c.rpc('rezerwuj_wysylke_zaproszenia', { wybrana_lista: lista.data, operacja_wejscie: randomUUID() })).error);
    const wynik = wyniki.find(w => w.status === 200);
    assert.equal(wynik.status, 200);
    const potwierdzenie = await wynik.json(); assert.ok(potwierdzenie.wyslano && /^[A-Za-z0-9-]+$/.test(potwierdzenie.idTestowe));
    const mail = await fetch(`http://127.0.0.1:54324/api/v1/message/${potwierdzenie.idTestowe}`);
    assert.ok(mail.ok);
    const wiadomosc = await mail.json();
    assert.ok(wiadomosc.To.some(adresat => adresat.Address === odbiorca), 'Wiadomość nie trafiła do fikcyjnego odbiorcy.');
    const kod = wiadomosc.Text.match(/#zaproszenie=([a-f0-9]{64})/)?.[1];
    assert.ok(kod, 'Brakuje linku w wiadomości testowej.');
    assert.ok(!wyjscie.includes(odbiorca) && !wyjscie.includes(kod), 'Dane wiadomości nie mogą trafić do wyjścia serwera.');
    assert.ok((await b.rpc('przyjmij_zaproszenie', { kod_zaproszenia: kod })).data === lista.data);
    assert.ok((await c.rpc('przyjmij_zaproszenie', { kod_zaproszenia: kod })).error);
    assert.equal((await b.rpc('rezerwuj_wysylke_zaproszenia', { wybrana_lista: lista.data, operacja_wejscie: randomUUID() })).data, true);
    const { data: uzytkownikB } = await b.auth.getUser();
    assert.equal((await a.rpc('odbierz_dostep', { wybrana_lista: lista.data, uczestnik: uzytkownikB.user.id })).data, true);
    assert.ok((await b.rpc('rezerwuj_wysylke_zaproszenia', { wybrana_lista: lista.data, operacja_wejscie: randomUUID() })).error);
  } finally {
    proces.kill();
    for (const klient of [a, b, c]) await klient.auth.signOut({ scope: 'local' });
  }
});
