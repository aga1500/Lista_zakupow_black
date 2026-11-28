const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { createClient } = require('@supabase/supabase-js');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');
const utworzZaproszenie = (klient, lista) => klient.rpc('utworz_zaproszenie', { wybrana_lista: lista, kod_wejscie: randomBytes(32).toString('hex') });

function sprawdzStos(url) {
  const port = new URL(url).port;
  const stosy = { '54321': ['Lista_zakupow_black', '54322', 'lista_zakupow_f00_local'], '60321': ['moje_zakupy_rollback', '60322', 'supabase_network_moje_zakupy_rollback'], '61321': ['moje_zakupy_czysta', '61322', 'supabase_network_moje_zakupy_czysta'] };
  assert.ok(Object.hasOwn(stosy, port), 'Test wymaga jednego z jawnie wskazanych lokalnych stosów testowych.');
  const [projekt, portBazy, siec] = stosy[port];
  const api = `supabase_kong_${projekt}`, baza = `supabase_db_${projekt}`;
  const docker = args => execFileSync('docker', args, { encoding: 'utf8' }).trim();
  const sprawdzPort = (kontener, wewnetrzny, oczekiwany) => {
    const adresy = docker(['port', kontener, `${wewnetrzny}/tcp`]).split(/\r?\n/);
    assert.ok(adresy.length > 0 && adresy.every(adres => adres === `127.0.0.1:${oczekiwany}` || adres === `[::1]:${oczekiwany}`), 'Port testowy nie jest ograniczony do oczekiwanego adresu lokalnego.');
  };
  sprawdzPort(api, 8000, port);
  sprawdzPort(baza, 5432, portBazy);
  const format = '{{range $name, $_ := .NetworkSettings.Networks}}{{println $name}}{{end}}';
  for (const kontener of [api, baza]) {
    assert.ok(docker(['inspect', '--format', format, kontener]).split(/\r?\n/).includes(siec), 'API i baza muszą należeć do oczekiwanego stosu testowego.');
  }
  return baza;
}

test('usunięcie konta przekazuje wspólną listę i usuwa prywatną wraz z historią', async () => {
  const { url, kluczPubliczny } = konfiguracjaTestowa(process.env);
  const kontenerBazy = sprawdzStos(url);
  const nowy = () => createClient(url, kluczPubliczny, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const a = nowy(), b = nowy(), c = nowy(), anonim = nowy(); const haslo = `Test-${randomUUID()}-aA1!`;
  const konta = [];
  for (const klient of [a, b, c]) {
    const wynik = await klient.auth.signUp({ email: `test-${randomUUID()}@example.com`, password: haslo });
    assert.ok(!wynik.error && wynik.data.session); konta.push(wynik.data.user.id);
  }
  const wspolna = await a.rpc('utworz_liste_domyslna', { kategorie_wejscie: [{ nazwa: 'Test', produkty: ['Produkt'] }] });
  assert.ok(!wspolna.error);
  for (const klient of [b, c]) {
    const zap = await utworzZaproszenie(a, wspolna.data);
    assert.ok(!(await klient.rpc('przyjmij_zaproszenie', { kod_zaproszenia: zap.data })).error);
  }
  assert.ok(!(await a.rpc('zapisz_kopie_historii', { wybrana_lista: wspolna.data, operacja_wejscie: randomUUID() })).error);
  const przedHistoria = await b.from('historia_list').select('dane').eq('lista_id', wspolna.data).single();
  assert.ok(!przedHistoria.error);
  const prywatna = await a.from('listy').insert({ wlasciciel: konta[0] }).select('id').single();
  assert.ok(!prywatna.error);
  const katPrywatna = await a.from('kategorie').insert({ lista_id: prywatna.data.id, nazwa: 'Test' }).select('id').single();
  assert.ok(!katPrywatna.error);
  assert.ok(!(await a.from('produkty').insert({ kategoria_id: katPrywatna.data.id, nazwa: 'Produkt prywatny' })).error);
  assert.ok(!(await a.rpc('zapisz_kopie_historii', { wybrana_lista: prywatna.data.id, operacja_wejscie: randomUUID() })).error);
  assert.ok((await anonim.rpc('usun_wlasne_konto')).error);
  const usunieto = await a.rpc('usun_wlasne_konto');
  assert.ok(!usunieto.error && usunieto.data, `Usunięcie fikcyjnego konta nie powiodło się (kod: ${usunieto.error?.code ?? 'brak'}).`);
  const dostep = await b.from('listy').select('wlasciciel').eq('id', wspolna.data).single();
  assert.ok(!dostep.error && dostep.data.wlasciciel === konta[1], 'Własność powinna przejść na najwcześniejszego uczestnika.');
  assert.equal((await b.from('historia_list').select('id').eq('lista_id', wspolna.data)).data.length, 1);
  const poHistoria = await b.from('historia_list').select('dane').eq('lista_id', wspolna.data).single();
  assert.ok(JSON.stringify(przedHistoria.data.dane) === JSON.stringify(poHistoria.data.dane), 'Przekazanie listy nie powinno zmieniać historii.');
  assert.equal((await c.from('listy').select('id').eq('id', wspolna.data)).data.length, 1);
  assert.match(prywatna.data.id, /^[a-f0-9-]{36}$/);
  const pozostale = execFileSync('docker', ['exec', kontenerBazy, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atc', `select (select count(*) from public.listy where id = '${prywatna.data.id}') + (select count(*) from public.historia_list where lista_id = '${prywatna.data.id}')`], { encoding: 'utf8' }).trim();
  assert.equal(pozostale, '0', 'Prywatna lista powinna zostać usunięta.');
  assert.equal((await a.from('listy').select('id').eq('id', wspolna.data)).data.length, 0);
  assert.equal((await b.rpc('odbierz_dostep', { wybrana_lista: wspolna.data, uczestnik: konta[2] })).data, true);
  assert.equal((await c.from('listy').select('id').eq('id', wspolna.data)).data.length, 0);
  assert.ok(!(await a.rpc('usun_wlasne_konto')).data);
  assert.ok((await a.auth.getUser()).error);
  for (const klient of [b, c]) await klient.auth.signOut({ scope: 'local' });
});
