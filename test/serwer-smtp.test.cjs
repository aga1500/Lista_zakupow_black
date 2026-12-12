const { test } = require('node:test');
const assert = require('node:assert/strict');

const dane = {
  F05_APP_ORIGIN: 'https://app.example.test', F05_SUPABASE_URL: 'https://baza.example.test',
  F05_SUPABASE_PUBLIC_KEY: 'sb_publishable_fikcyjny', F05_SMTP_HOST: 'smtp.example.test',
  F05_SMTP_PORT: '587', F05_SMTP_SECURITY: 'starttls', F05_SMTP_USER: 'fikcyjny',
  F05_SMTP_PASSWORD: 'fikcyjne-haslo', F05_SMTP_FROM: 'aplikacja@example.test'
};

test('konfiguracja SMTP wymaga HTTPS, publicznego klucza i szyfrowania bez ujawniania wartości', async () => {
  const { konfiguracjaSMTP } = await import('../src/serwer-smtp.mjs');
  const wynik = konfiguracjaSMTP(dane);
  assert.equal(wynik.smtp.requireTLS, true); assert.equal(wynik.smtp.tls.rejectUnauthorized, true);
  assert.equal(konfiguracjaSMTP({ ...dane, F05_SMTP_SECURITY: 'tls' }).smtp.secure, true);
  assert.equal(konfiguracjaSMTP({ ...dane, F05_APP_PATH: '/Lista_zakupow_black/' }).sciezkaAplikacji, '/Lista_zakupow_black/');
  for (const zmiana of [
    { F05_APP_ORIGIN: 'http://app.example.test' }, { F05_SUPABASE_URL: 'http://baza.example.test' },
    { F05_SUPABASE_PUBLIC_KEY: 'sb_secret_fikcyjny' }, { F05_SMTP_SECURITY: 'brak' }, { F05_SMTP_PASSWORD: '' }, { F05_APP_PATH: '/a/../' }
  ]) {
    assert.throws(() => konfiguracjaSMTP({ ...dane, ...zmiana }), blad => !blad.message.includes(dane.F05_SMTP_PASSWORD));
  }
});

test('serwer SMTP wysyła po autoryzacji i cofa zaproszenie przy błędzie', async () => {
  const { konfiguracjaSMTP, utworzSerwerSMTP } = await import('../src/serwer-smtp.mjs');
  const konfiguracja = konfiguracjaSMTP({ ...dane, F05_APP_PATH: '/Lista_zakupow_black/' });
  const kod = 'b'.repeat(64), listaId = '00000000-0000-4000-8000-000000000001', email = 'odbiorca@example.test';
  let cofniecia = 0, wiadomosc, awaria = false, wysylki = 0;
  const rezerwacje = new Set();
  const transport = async (url, opcje) => {
    const adres = String(url);
    if (adres.endsWith('/auth/v1/user')) return { ok: true };
    if (adres.endsWith('/rezerwuj_wysylke_zaproszenia')) {
      const operacja = JSON.parse(opcje.body).operacja_wejscie;
      const nowa = !rezerwacje.has(operacja); rezerwacje.add(operacja);
      return { ok: true, json: async () => nowa };
    }
    if (adres.endsWith('/utworz_zaproszenie_do_wyslania')) return { ok: true, json: async () => ({ id: listaId, kod }) };
    if (adres.endsWith('/cofnij_zaproszenie')) { cofniecia++; return { ok: true }; }
    throw new Error();
  };
  const smtp = { sendMail: async daneMaila => { wysylki++; wiadomosc = daneMaila; if (awaria) throw new Error('Fikcyjna awaria'); return { accepted: [email] }; } };
  const serwer = utworzSerwerSMTP(konfiguracja, { transport, smtp });
  await new Promise(resolve => serwer.listen(0, '127.0.0.1', resolve));
  try {
    const adres = `http://127.0.0.1:${serwer.address().port}/api/zaproszenie`;
    const preflight = (origin, naglowki = 'authorization,content-type') => fetch(adres, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': naglowki } });
    const pozwolenie = await preflight(dane.F05_APP_ORIGIN);
    assert.equal(pozwolenie.status, 204); assert.equal(pozwolenie.headers.get('access-control-allow-origin'), dane.F05_APP_ORIGIN);
    const obce = await preflight('https://inne.example.test');
    assert.equal(obce.status, 403); assert.equal(obce.headers.get('access-control-allow-origin'), null);
    assert.equal((await preflight(dane.F05_APP_ORIGIN, 'x-niedozwolony')).status, 403);
    const wyslij = (origin, adresEmail = email, operacja = require('node:crypto').randomUUID()) => fetch(adres, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', Authorization: 'Bearer fikcyjny' }, body: JSON.stringify({ email: adresEmail, listaId, operacja }) });
    assert.equal((await wyslij('https://inne.example.test')).status, 403);
    assert.equal((await wyslij(dane.F05_APP_ORIGIN, 'jeden,dwa@example.test')).status, 400);
    assert.equal((await wyslij(dane.F05_APP_ORIGIN, 'jeden\n@example.test')).status, 400);
    const operacja = require('node:crypto').randomUUID();
    const poprawne = await wyslij(dane.F05_APP_ORIGIN, email, operacja);
    assert.equal(poprawne.status, 200);
    assert.ok(wiadomosc.to === email && wiadomosc.text.includes(`${dane.F05_APP_ORIGIN}/Lista_zakupow_black/#zaproszenie=${kod}`));
    const tresc = await poprawne.text(); assert.ok(!tresc.includes(kod) && !tresc.includes(email));
    assert.equal((await wyslij(dane.F05_APP_ORIGIN, email, operacja)).status, 409);
    assert.equal(wysylki, 1);
    awaria = true;
    assert.equal((await wyslij(dane.F05_APP_ORIGIN)).status, 502);
    assert.equal(cofniecia, 1);
  } finally { await new Promise(resolve => serwer.close(resolve)); }
});
