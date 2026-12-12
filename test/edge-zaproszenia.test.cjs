const { test } = require('node:test');
const assert = require('node:assert/strict');

test('Edge dopuszcza właściwe źródło, autoryzuje i cofa zaproszenie przy awarii', async () => {
  const { utworzObslugeEdge } = await import('../src/edge-zaproszenia.mjs');
  const konfiguracja = { origin: 'https://app.example.test', url: 'https://baza.example.test', sciezkaAplikacji: '/lista/', kluczPubliczny: 'sb_publishable_fikcyjny' };
  const id = '00000000-0000-4000-8000-000000000001', kod = 'a'.repeat(64);
  let cofniecia = 0, otrzymanyLink = '', awaria = false, dostep = true, sesja = true;
  const rezerwacje = new Set();
  const transport = async (url, opcje) => {
    const adres = String(url);
    if (adres.endsWith('/auth/v1/user')) return { ok: sesja };
    if (adres.endsWith('/rezerwuj_wysylke_zaproszenia')) {
      if (!dostep) return { ok: false };
      const operacja = JSON.parse(opcje.body).operacja_wejscie;
      const nowa = !rezerwacje.has(operacja); rezerwacje.add(operacja);
      return { ok: true, json: async () => nowa };
    }
    if (adres.endsWith('/utworz_zaproszenie_do_wyslania')) return { ok: true, json: async () => ({ id, kod }) };
    if (adres.endsWith('/cofnij_zaproszenie')) { cofniecia++; return { ok: true }; }
    throw new Error();
  };
  const obsluga = utworzObslugeEdge({ konfiguracja, transport, walidujEmail: e => e === 'odbiorca@example.test', wyslij: async ({ link }) => { otrzymanyLink = link; if (awaria) throw new Error(); return {}; } });
  const opcje = origin => ({ method: 'OPTIONS', headers: { origin, 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization,content-type,apikey' } });
  const wyslij = (origin, operacja = require('node:crypto').randomUUID()) => obsluga(new Request('https://baza.example.test/functions/v1/wyslij-zaproszenie', { method: 'POST', headers: { origin, authorization: 'Bearer fikcyjny', 'content-type': 'application/json' }, body: JSON.stringify({ email: 'odbiorca@example.test', listaId: id, operacja }) }));
  assert.equal((await obsluga(new Request('https://baza.example.test/', opcje(konfiguracja.origin)))).status, 204);
  assert.equal((await obsluga(new Request('https://baza.example.test/', opcje('https://obce.example.test')))).status, 403);
  assert.equal((await wyslij('https://obce.example.test')).status, 403);
  const operacja = require('node:crypto').randomUUID();
  const poprawne = await wyslij(konfiguracja.origin, operacja);
  assert.equal(poprawne.status, 200); assert.equal(otrzymanyLink, `${konfiguracja.origin}/lista/#zaproszenie=${kod}`);
  assert.ok(!(await poprawne.text()).includes(kod));
  assert.equal((await wyslij(konfiguracja.origin, operacja)).status, 409);
  sesja = false; assert.equal((await wyslij(konfiguracja.origin)).status, 403); sesja = true;
  dostep = false; assert.equal((await wyslij(konfiguracja.origin)).status, 403); dostep = true;
  awaria = true; assert.equal((await wyslij(konfiguracja.origin)).status, 502); assert.equal(cofniecia, 1);
});
