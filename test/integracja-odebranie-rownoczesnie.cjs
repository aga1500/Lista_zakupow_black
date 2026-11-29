const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { spawn, execFileSync } = require('node:child_process');
const { createClient } = require('@supabase/supabase-js');
const { konfiguracjaTestowa } = require('../src/konfiguracja.cjs');

const kontener = 'supabase_db_moje_zakupy_rollback';
const sql = tekst => execFileSync('docker', ['exec', '-i', kontener, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1'], { input: tekst, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const uuid = wartosc => { assert.match(wartosc, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/); return wartosc; };
const odczekaj = ms => new Promise(resolve => setTimeout(resolve, ms));
async function czekajNaBlokade(warunek) {
  for (let i = 0; i < 100; i++) { if (sql(warunek) !== '0') return; await odczekaj(50); }
  throw new Error('Nie potwierdzono oczekiwania na blokadę.');
}
function sesjaSql(polecenia) {
  const proces = spawn('docker', ['exec', '-i', kontener, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atq', '-v', 'ON_ERROR_STOP=1'], { stdio: ['pipe', 'pipe', 'pipe'] });
  const gotowa = new Promise((resolve, reject) => {
    let wynik = '';
    proces.stdout.on('data', dane => { wynik += dane; if (wynik.includes('PROBA_GOTOWA')) resolve(); });
    proces.once('error', reject); proces.once('exit', () => reject(new Error('Sesja testowa została przerwana.')));
  });
  proces.stdin.write(`${polecenia}\n\\echo PROBA_GOTOWA\n`);
  return { proces, gotowa };
}

test('odebranie dostępu i zapisy listy są uporządkowane', { timeout: 60000 }, async () => {
  const { url, kluczPubliczny } = konfiguracjaTestowa(process.env);
  assert.equal(new URL(url).port, '60321', 'Test wymaga odrębnego stosu moje_zakupy_rollback.');
  const api = 'supabase_kong_moje_zakupy_rollback';
  for (const [nazwa, wewnetrzny, zewnetrzny] of [[kontener, '5432/tcp', '60322'], [api, '8000/tcp', '60321']]) {
    const port = execFileSync('docker', ['port', nazwa, wewnetrzny], { encoding: 'utf8' }).trim().split(/\r?\n/);
    assert.ok(port.length && port.every(adres => [`127.0.0.1:${zewnetrzny}`, `[::1]:${zewnetrzny}`].includes(adres)), 'Nieprawidłowy port lokalnego stosu.');
    const sieci = execFileSync('docker', ['inspect', '--format', '{{range $name, $_ := .NetworkSettings.Networks}}{{println $name}}{{end}}', nazwa], { encoding: 'utf8' }).trim().split(/\r?\n/);
    assert.ok(sieci.includes('supabase_network_moje_zakupy_rollback'), 'API i baza muszą należeć do stosu testowego.');
  }
  const nowy = () => createClient(url, kluczPubliczny, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const konta = [];
  async function fixture() {
    const a = nowy(), b = nowy(), haslo = `Test-${randomUUID()}-aA1!`;
    for (const klient of [a, b]) {
      const konto = await klient.auth.signUp({ email: `test-${randomUUID()}@example.test`, password: haslo });
      assert.ok(!konto.error && konto.data.session);
    }
    konta.push(a, b);
    const idA = uuid((await a.auth.getUser()).data.user.id), idB = uuid((await b.auth.getUser()).data.user.id);
    const lista = await a.rpc('utworz_liste_domyslna', { kategorie_wejscie: [{ nazwa: 'Kategoria testowa', produkty: ['Produkt testowy'] }] });
    assert.ok(!lista.error); uuid(lista.data);
    const odczyt = await a.from('kategorie').select('id,produkty(id,wersja)').eq('lista_id', lista.data).single();
    assert.ok(!odczyt.error && odczyt.data.produkty.length === 1);
    uuid(odczyt.data.id);
    const produkt = odczyt.data.produkty[0]; uuid(produkt.id);
    const wybrany = await a.rpc('zapisz_produkt', { produkt_id: produkt.id, oczekiwana_wersja: produkt.wersja, nowa_nazwa: 'Produkt testowy', nowy_wybor: true, nowa_jednostka: 'szt.', nowa_ilosc: 1 });
    assert.equal(wybrany.data, true);
    const kod = randomBytes(32).toString('hex');
    assert.ok(!(await a.rpc('utworz_zaproszenie', { wybrana_lista: lista.data, kod_wejscie: kod })).error);
    assert.equal((await b.rpc('przyjmij_zaproszenie', { kod_zaproszenia: kod })).data, lista.data);
    const historia = await a.rpc('zapisz_kopie_historii', { wybrana_lista: lista.data, operacja_wejscie: randomUUID() });
    assert.ok(!historia.error); uuid(historia.data.id);
    return { a, b, idA, idB, lista: lista.data, kategoria: odczyt.data.id, produkt: produkt.id, wersja: produkt.wersja + 1, historia: historia.data.id };
  }
  const zapisz = (f, typ) => typ === 'koszyk'
    ? f.b.rpc('ustaw_koszyk', { produkt_id: f.produkt, oczekiwana_wersja: f.wersja, nowy_stan: true })
    : f.b.rpc('zapisz_produkt', { produkt_id: f.produkt, oczekiwana_wersja: f.wersja, nowa_nazwa: 'Zmiana testowa', nowy_wybor: true, nowa_jednostka: 'szt.', nowa_ilosc: 2 });
  try {
    for (const typ of ['koszyk', 'produkt']) {
      const f = await fixture();
      sql(`create function public.test_f05_wstrzymaj() returns trigger language plpgsql as $$ begin if new.id='${f.produkt}'::uuid then perform pg_advisory_xact_lock(78811223); end if; return new; end $$; create trigger test_f05_wstrzymaj before update on public.produkty for each row execute function public.test_f05_wstrzymaj();`);
      const blokada = sesjaSql('select pg_advisory_lock(78811223);');
      try {
        await blokada.gotowa;
        const zapis = zapisz(f, typ).then(wynik => wynik);
        await czekajNaBlokade("select count(*) from pg_locks where locktype='advisory' and objid=78811223 and not granted;");
        const odebranie = f.a.rpc('odbierz_dostep', { wybrana_lista: f.lista, uczestnik: f.idB }).then(wynik => wynik);
        await czekajNaBlokade("select count(*) from pg_stat_activity where wait_event_type='Lock' and query like '%odbierz_dostep%';");
        blokada.proces.stdin.write('select pg_advisory_unlock(78811223);\n');
        assert.equal((await zapis).data, true);
        assert.equal((await odebranie).data, true);
        assert.equal((await zapisz(f, typ)).data, false);
      } finally {
        blokada.proces.stdin.end(); blokada.proces.kill();
        sql('drop trigger if exists test_f05_wstrzymaj on public.produkty; drop function if exists public.test_f05_wstrzymaj();');
      }
      const g = await fixture();
      const odbieranie = sesjaSql(`begin; select set_config('request.jwt.claim.sub','${g.idA}',true); select public.odbierz_dostep('${g.lista}'::uuid,'${g.idB}'::uuid);`);
      try {
        await odbieranie.gotowa;
        const zapis = zapisz(g, typ).then(wynik => wynik);
        const funkcja = typ === 'koszyk' ? 'ustaw_koszyk' : 'zapisz_produkt';
        await czekajNaBlokade(`select count(*) from pg_stat_activity where wait_event_type='Lock' and query like '%${funkcja}%';`);
        odbieranie.proces.stdin.write('commit;\n');
        const wynik = await zapis;
        assert.ok(!wynik.error); assert.equal(wynik.data, false);
        const stan = await g.a.from('produkty').select('nazwa,ilosc,w_koszyku,wersja').eq('id', g.produkt).single();
        assert.ok(!stan.error);
        assert.deepEqual(stan.data, { nazwa: 'Produkt testowy', ilosc: 1, w_koszyku: false, wersja: g.wersja });
      } finally { odbieranie.proces.stdin.end(); odbieranie.proces.kill(); }
    }
    {
      const f = await fixture();
      sql(`create function public.test_f05_wstrzymaj_zaproszenie() returns trigger language plpgsql as $$ begin if new.autor='${f.idB}'::uuid then perform pg_advisory_xact_lock(78811225); end if; return new; end $$; create trigger test_f05_wstrzymaj_zaproszenie before insert on public.zaproszenia_list for each row execute function public.test_f05_wstrzymaj_zaproszenie();`);
      const blokada = sesjaSql('select pg_advisory_lock(78811225);');
      try {
        await blokada.gotowa;
        const kod = randomBytes(32).toString('hex');
        const zaproszenie = f.b.rpc('utworz_zaproszenie', { wybrana_lista: f.lista, kod_wejscie: kod }).then(wynik => wynik);
        await czekajNaBlokade("select count(*) from pg_locks where locktype='advisory' and objid=78811225 and not granted;");
        const odebranie = f.a.rpc('odbierz_dostep', { wybrana_lista: f.lista, uczestnik: f.idB }).then(wynik => wynik);
        await czekajNaBlokade("select count(*) from pg_stat_activity where wait_event_type='Lock' and query like '%odbierz_dostep%';");
        blokada.proces.stdin.write('select pg_advisory_unlock(78811225);\n');
        assert.ok(!(await zaproszenie).error);
        assert.equal((await odebranie).data, true);
        const aktywne = await f.a.rpc('lista_zaproszen', { wybrana_lista: f.lista });
        assert.ok(!aktywne.error); assert.equal(aktywne.data.length, 0);
        assert.ok((await f.b.rpc('przyjmij_zaproszenie', { kod_zaproszenia: kod })).error);
      } finally {
        blokada.proces.stdin.end(); blokada.proces.kill();
        sql('drop trigger if exists test_f05_wstrzymaj_zaproszenie on public.zaproszenia_list; drop function if exists public.test_f05_wstrzymaj_zaproszenie();');
      }
    }
    for (const pierwsze of ['przyjecie', 'odebranie']) {
      const f = await fixture();
      const c = nowy();
      const konto = await c.auth.signUp({ email: `test-${randomUUID()}@example.test`, password: `Test-${randomUUID()}-aA1!` });
      assert.ok(!konto.error && konto.data.session);
      konta.push(c);
      const kod = randomBytes(32).toString('hex');
      assert.ok(!(await f.b.rpc('utworz_zaproszenie', { wybrana_lista: f.lista, kod_wejscie: kod })).error);
      if (pierwsze === 'przyjecie') {
        sql(`create function public.test_f05_wstrzymaj_przyjecie() returns trigger language plpgsql as $$ begin if old.autor='${f.idB}'::uuid and new.wykorzystane is not null then perform pg_advisory_xact_lock(78811227); end if; return new; end $$; create trigger test_f05_wstrzymaj_przyjecie before update on public.zaproszenia_list for each row execute function public.test_f05_wstrzymaj_przyjecie();`);
        const blokada = sesjaSql('select pg_advisory_lock(78811227);');
        try {
          await blokada.gotowa;
          const przyjecie = c.rpc('przyjmij_zaproszenie', { kod_zaproszenia: kod }).then(wynik => wynik);
          await czekajNaBlokade("select count(*) from pg_locks where locktype='advisory' and objid=78811227 and not granted;");
          const odebranie = f.a.rpc('odbierz_dostep', { wybrana_lista: f.lista, uczestnik: f.idB }).then(wynik => wynik);
          await czekajNaBlokade("select count(*) from pg_stat_activity where wait_event_type='Lock' and query like '%odbierz_dostep%';");
          blokada.proces.stdin.write('select pg_advisory_unlock(78811227);\n');
          const wynik = await przyjecie;
          assert.ok(!wynik.error); assert.equal(wynik.data, f.lista);
          assert.equal((await odebranie).data, true);
          const dostep = await c.from('listy').select('id').eq('id', f.lista);
          assert.ok(!dostep.error); assert.equal(dostep.data.length, 1);
        } finally {
          blokada.proces.stdin.end(); blokada.proces.kill();
          sql('drop trigger if exists test_f05_wstrzymaj_przyjecie on public.zaproszenia_list; drop function if exists public.test_f05_wstrzymaj_przyjecie();');
        }
      } else {
        const odbieranie = sesjaSql(`begin; select set_config('request.jwt.claim.sub','${f.idA}',true); select public.odbierz_dostep('${f.lista}'::uuid,'${f.idB}'::uuid);`);
        try {
          await odbieranie.gotowa;
          const przyjecie = c.rpc('przyjmij_zaproszenie', { kod_zaproszenia: kod }).then(wynik => wynik);
          await czekajNaBlokade("select count(*) from pg_stat_activity where wait_event_type='Lock' and query like '%przyjmij_zaproszenie%';");
          odbieranie.proces.stdin.write('commit;\n');
          assert.ok((await przyjecie).error);
          const dostep = await c.from('listy').select('id').eq('id', f.lista);
          assert.ok(!dostep.error); assert.equal(dostep.data.length, 0);
        } finally { odbieranie.proces.stdin.end(); odbieranie.proces.kill(); }
      }
      const zaproszenia = await f.a.rpc('lista_zaproszen', { wybrana_lista: f.lista });
      assert.ok(!zaproszenia.error); assert.equal(zaproszenia.data.length, 0);
      const dostepUczestnika = await f.b.from('listy').select('id').eq('id', f.lista);
      assert.ok(!dostepUczestnika.error); assert.equal(dostepUczestnika.data.length, 0);
    }
    for (const [tabela, rodzaj] of [['produkty', 'INSERT'], ['produkty', 'DELETE'], ['kategorie', 'INSERT'], ['kategorie', 'DELETE']]) {
      const f = await fixture();
      const warunek = tabela === 'produkty'
        ? (rodzaj === 'INSERT' ? `new.kategoria_id='${f.kategoria}'::uuid` : `old.id='${f.produkt}'::uuid`)
        : (rodzaj === 'INSERT' ? `new.lista_id='${f.lista}'::uuid` : `old.id='${f.kategoria}'::uuid`);
      const zwrot = rodzaj === 'INSERT' ? 'new' : 'old';
      sql(`create function public.test_f05_wstrzymaj_element() returns trigger language plpgsql as $$ begin if ${warunek} then perform pg_advisory_xact_lock(78811226); end if; return ${zwrot}; end $$; create trigger test_f05_wstrzymaj_element before ${rodzaj} on public.${tabela} for each row execute function public.test_f05_wstrzymaj_element();`);
      const blokada = sesjaSql('select pg_advisory_lock(78811226);');
      try {
        await blokada.gotowa;
        const operacja = tabela === 'produkty'
          ? (rodzaj === 'INSERT' ? f.b.from('produkty').insert({ kategoria_id: f.kategoria, nazwa: 'Nowy produkt' }).select('id') : f.b.from('produkty').delete().eq('id', f.produkt).select('id'))
          : (rodzaj === 'INSERT' ? f.b.from('kategorie').insert({ lista_id: f.lista, nazwa: 'Nowa kategoria' }).select('id') : f.b.from('kategorie').delete().eq('id', f.kategoria).select('id'));
        const zapis = operacja.then(wynik => wynik);
        await czekajNaBlokade("select count(*) from pg_locks where locktype='advisory' and objid=78811226 and not granted;");
        const odebranie = f.a.rpc('odbierz_dostep', { wybrana_lista: f.lista, uczestnik: f.idB }).then(wynik => wynik);
        await czekajNaBlokade("select count(*) from pg_stat_activity where wait_event_type='Lock' and query like '%odbierz_dostep%';");
        blokada.proces.stdin.write('select pg_advisory_unlock(78811226);\n');
        const wynik = await zapis;
        assert.ok(!wynik.error); assert.equal(wynik.data.length, 1);
        assert.equal((await odebranie).data, true);
        assert.equal((await f.b.from('listy').select('id').eq('id', f.lista)).data.length, 0);
      } finally {
        blokada.proces.stdin.end(); blokada.proces.kill();
        sql(`drop trigger if exists test_f05_wstrzymaj_element on public.${tabela}; drop function if exists public.test_f05_wstrzymaj_element();`);
      }
    }
    const proby = [
      ['produkty', f => f.b.from('produkty').insert({ kategoria_id: f.kategoria, nazwa: 'Nowy produkt' }).select('id')],
      ['produkty', f => f.b.from('produkty').delete().eq('id', f.produkt).select('id')],
      ['kategorie', f => f.b.from('kategorie').insert({ lista_id: f.lista, nazwa: 'Nowa kategoria' }).select('id')],
      ['kategorie', f => f.b.from('kategorie').delete().eq('id', f.kategoria).select('id')],
      ['listy_domyslne', f => f.b.from('listy_domyslne').insert({ uzytkownik: f.idB, lista_id: f.lista }).select('lista_id')],
      ['utworz_zaproszenie', f => f.b.rpc('utworz_zaproszenie', { wybrana_lista: f.lista, kod_wejscie: randomBytes(32).toString('hex') })],
      ['utworz_zaproszenie_do_wyslania', f => f.b.rpc('utworz_zaproszenie_do_wyslania', { wybrana_lista: f.lista })],
      ['rezerwuj_wysylke_zaproszenia', f => f.b.rpc('rezerwuj_wysylke_zaproszenia', { wybrana_lista: f.lista, operacja_wejscie: randomUUID() })],
      ['wczytaj_historie', f => f.b.rpc('wczytaj_historie', { historia_id: f.historia, operacja_wejscie: randomUUID() })]
    ];
    for (const [nazwa, operacja] of proby) {
      const f = await fixture();
      const odbieranie = sesjaSql(`begin; select set_config('request.jwt.claim.sub','${f.idA}',true); select public.odbierz_dostep('${f.lista}'::uuid,'${f.idB}'::uuid);`);
      try {
        await odbieranie.gotowa;
        const zapis = operacja(f).then(wynik => wynik);
        await czekajNaBlokade(`select count(*) from pg_stat_activity where wait_event_type='Lock' and query like '%${nazwa}%';`);
        odbieranie.proces.stdin.write('commit;\n');
        const wynik = await zapis;
        assert.ok(wynik.error || (Array.isArray(wynik.data) && wynik.data.length === 0), 'Operacja po odebraniu dostępu powinna być odrzucona.');
        const kategorie = await f.a.from('kategorie').select('id,produkty(id)').eq('lista_id', f.lista);
        assert.ok(!kategorie.error);
        assert.equal(kategorie.data.length, 1); assert.equal(kategorie.data[0].id, f.kategoria);
        assert.deepEqual(kategorie.data[0].produkty, [{ id: f.produkt }]);
        const domyslna = await f.a.from('listy_domyslne').select('lista_id').eq('uzytkownik', f.idA).single();
        assert.ok(!domyslna.error); assert.equal(domyslna.data.lista_id, f.lista);
        const zaproszenia = await f.a.rpc('lista_zaproszen', { wybrana_lista: f.lista });
        assert.ok(!zaproszenia.error); assert.equal(zaproszenia.data.length, 0);
      } finally { odbieranie.proces.stdin.end(); odbieranie.proces.kill(); }
    }
  } finally { for (const klient of konta) await klient.auth.signOut({ scope: 'local' }); }
});
