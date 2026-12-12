// Wyłącznie własne, odizolowane usługi testowe na localhost; bez prawdziwych danych.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { spawnSync } = require('node:child_process');

// Żądania wykonuje curl w izolowanym kontenerze, bez dostępu do sieci zewnętrznej.
function lokalneZadanie(url, opcje = {}) {
  const cel = new URL(String(url));
  if (cel.origin === 'http://127.0.0.1:65321') { cel.hostname = 'codex-odzyskiwanie-auth2'; cel.port = '9999'; }
  else if (cel.origin === 'http://127.0.0.1:65324') { cel.hostname = 'codex-odzyskiwanie-poczta'; cel.port = '8025'; }
  else throw new Error('Test dopuszcza wyłącznie izolowane usługi.');
  const argumenty = ['exec', '-i', 'codex-odzyskiwanie-db', 'curl', '-sS', '--max-time', '10', '-D', '-', '-X', opcje.method ?? 'GET'];
  for (const [k, v] of new Headers(opcje.headers)) argumenty.push('-H', `${k}: ${v}`);
  if (opcje.body != null) argumenty.push('--data-binary', '@-');
  argumenty.push(cel.href);
  const wynik = spawnSync('docker', argumenty, { input: opcje.body ?? '', encoding: 'utf8' });
  if (wynik.status !== 0) throw new Error('Nie udało się połączyć z izolowaną usługą.');
  const rozdziel = wynik.stdout.indexOf('\r\n\r\n');
  if (rozdziel < 0) throw new Error('Niepoprawna odpowiedź usługi testowej.');
  const linie = wynik.stdout.slice(0, rozdziel).split('\r\n');
  const status = Number(linie.shift().split(' ')[1]);
  const naglowki = new Headers();
  for (const linia of linie) { const i = linia.indexOf(':'); if (i > 0) naglowki.append(linia.slice(0, i), linia.slice(i + 1).trim()); }
  const body = wynik.stdout.slice(rozdziel + 4);
  return Promise.resolve(new Response([204, 205, 304].includes(status) ? null : body, { status, headers: naglowki }));
}

test('fikcyjne konto odzyskuje hasło przez lokalną wiadomość', async () => {
  const adres = 'http://127.0.0.1:65321';
  const poczta = 'http://127.0.0.1:65324';
  const klient = createClient(adres, 'sb_publishable_fikcyjny', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (url, opcje) => {
      const cel = new URL(String(url));
      if (cel.origin !== adres) throw new Error('Test dopuszcza wyłącznie lokalny serwer.');
      cel.pathname = cel.pathname.replace(/^\/auth\/v1/, '');
      return lokalneZadanie(cel, opcje);
    } }
  });
  const email = `f01-${randomUUID()}@example.com`;
  const stare = `Test-${randomUUID()}-aA1!`;
  const nowe = `Test-${randomUUID()}-bB2!`;
  const konto = await klient.auth.signUp({ email, password: stare });
  assert.ok(!konto.error && konto.data.session, `Nie udało się utworzyć fikcyjnego konta (kod: ${konto.error?.code ?? konto.error?.name ?? 'brak sesji'}, status: ${konto.error?.status ?? 'brak'}).`);
  await klient.auth.signOut({ scope: 'local' });
  const prosba = await klient.auth.resetPasswordForEmail(email, { redirectTo: 'http://127.0.0.1:65320/' });
  assert.equal(prosba.error, null, 'Prośba o odzyskanie hasła nie powiodła się.');
  const nieznane = await klient.auth.resetPasswordForEmail(`brak-${randomUUID()}@example.com`, { redirectTo: 'http://127.0.0.1:65320/' });
  assert.equal(nieznane.error, null, 'Odpowiedź nie powinna ujawniać, czy konto istnieje.');
  let wiadomosc;
  for (let i = 0; i < 30 && !wiadomosc; i++) {
    const wyniki = await (await lokalneZadanie(`${poczta}/api/v1/messages`)).json();
    wiadomosc = wyniki.messages?.find(m => m.To?.some(o => o.Address === email));
    if (!wiadomosc) await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(wiadomosc, 'Nie znaleziono wiadomości w lokalnej skrzynce.');
  const tresc = await (await lokalneZadanie(`${poczta}/api/v1/message/${encodeURIComponent(wiadomosc.ID)}`)).json();
  const link = tresc.HTML?.match(/href="([^"]+)"/)?.[1];
  assert.ok(link, 'Brak linku w wiadomości testowej.');
  const url = new URL(link.replaceAll('&amp;', '&'));
  assert.equal(url.origin, adres, 'Link nie wskazuje lokalnej usługi testowej.');
  const potwierdzenie = await lokalneZadanie(url, { redirect: 'manual' });
  const powrot = new URL(potwierdzenie.headers.get('location'));
  assert.equal(powrot.origin, 'http://127.0.0.1:65320');
  const parametry = new URLSearchParams(powrot.hash.slice(1));
  assert.equal(parametry.get('type'), 'recovery');
  const sesja = await klient.auth.setSession({ access_token: parametry.get('access_token'), refresh_token: parametry.get('refresh_token') });
  assert.ok(!sesja.error && sesja.data.session, 'Nie udało się potwierdzić sesji odzyskiwania.');
  const zmiana = await klient.auth.updateUser({ password: nowe });
  assert.equal(zmiana.error, null, 'Nie udało się zmienić hasła.');
  await klient.auth.signOut({ scope: 'local' });
  assert.ok((await klient.auth.signInWithPassword({ email, password: stare })).error, 'Poprzednie hasło nadal działa.');
  assert.ok(!(await klient.auth.signInWithPassword({ email, password: nowe })).error, 'Nowe hasło nie działa.');
  await klient.auth.signOut({ scope: 'local' });
});
