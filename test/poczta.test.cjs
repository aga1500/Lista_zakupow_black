const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

test('błąd poczty cofa utworzone zaproszenie i nie ujawnia danych', async () => {
  const { pocztaTestowa } = await import('../src/poczta-testowa.mjs');
  const kod = 'a'.repeat(64), email = 'fikcyjny@example.test', listaId = '00000000-0000-4000-8000-000000000001';
  const wywolania = [];
  const transport = async (url, opcje) => {
    const adres = String(url); wywolania.push(adres);
    if (adres.endsWith('/auth/v1/user')) return { ok: true };
    if (adres.endsWith('/rezerwuj_wysylke_zaproszenia')) return { ok: true, json: async () => true };
    if (adres.endsWith('/utworz_zaproszenie_do_wyslania')) return { ok: true, json: async () => ({ id: listaId, kod }) };
    if (adres.endsWith('/api/v1/send')) throw new Error('Fikcyjna awaria');
    if (adres.endsWith('/cofnij_zaproszenie')) return { ok: true };
    throw new Error();
  };
  let handler;
  pocztaTestowa({ url: 'http://127.0.0.1:54321', kluczPubliczny: 'sb_publishable_fikcyjny' }, transport)
    .configureServer({ middlewares: { use: (_sciezka, funkcja) => { handler = funkcja; } } });
  const serwer = http.createServer(handler);
  await new Promise(resolve => serwer.listen(0, '127.0.0.1', resolve));
  try {
    const origin = `http://127.0.0.1:${serwer.address().port}`;
    const wynik = await fetch(`${origin}/api/zaproszenie`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', Authorization: 'Bearer fikcyjny' }, body: JSON.stringify({ email, listaId, operacja: require('node:crypto').randomUUID() }) });
    assert.equal(wynik.status, 502);
    const tresc = await wynik.text();
    assert.ok(!tresc.includes(kod) && !tresc.includes(email));
    assert.equal(wywolania.filter(adres => adres.endsWith('/cofnij_zaproszenie')).length, 1);
  } finally { await new Promise(resolve => serwer.close(resolve)); }
});
