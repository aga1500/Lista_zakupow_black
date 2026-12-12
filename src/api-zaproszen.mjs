// Wspólna autoryzacja i tworzenie zaproszenia dla serwera SMTP i lokalnego testu.
export function obslugaZaproszen({ konfiguracja, origin, walidujEmail, wyslij, sciezkaAplikacji = '/', transport = fetch }) {
  return async (req, res) => {
    const odpowiedz = (status, dane) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(dane));
    };
    let zaproszenie;
    let naglowki;
    try {
      const adresAplikacji = origin(req);
      if (req.method !== 'POST' || !adresAplikacji || req.headers.origin !== adresAplikacji ||
          !/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '') ||
          !/^Bearer [A-Za-z0-9._-]+$/.test(req.headers.authorization ?? '')) {
        odpowiedz(403, { blad: 'Operacja niedostępna.' }); return;
      }
      let body = '';
      for await (const part of req) {
        body += part;
        if (body.length > 4096) throw new Error();
      }
      const dane = JSON.parse(body);
      if (typeof dane.email !== 'string' || !walidujEmail(dane.email) ||
          typeof dane.listaId !== 'string' || !/^[a-f0-9-]{36}$/i.test(dane.listaId) ||
          typeof dane.operacja !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(dane.operacja)) {
        odpowiedz(400, { blad: 'Sprawdź adres e-mail i spróbuj ponownie.' }); return;
      }
      naglowki = { apikey: konfiguracja.kluczPubliczny, Authorization: req.headers.authorization, 'Content-Type': 'application/json' };
      const konto = await transport(new URL('/auth/v1/user', konfiguracja.url), { headers: naglowki, signal: AbortSignal.timeout(5000) });
      if (!konto.ok) { odpowiedz(403, { blad: 'Operacja niedostępna.' }); return; }
      const rezerwacja = await transport(new URL('/rest/v1/rpc/rezerwuj_wysylke_zaproszenia', konfiguracja.url), {
        method: 'POST', headers: naglowki, body: JSON.stringify({ wybrana_lista: dane.listaId, operacja_wejscie: dane.operacja }), signal: AbortSignal.timeout(5000)
      });
      if (!rezerwacja.ok) { odpowiedz(403, { blad: 'Operacja niedostępna.' }); return; }
      if (await rezerwacja.json() !== true) {
        odpowiedz(409, { blad: 'Nie udało się potwierdzić wysyłki. Sprawdź aktywne zaproszenia przed nową próbą.' }); return;
      }
      const tworzenie = await transport(new URL('/rest/v1/rpc/utworz_zaproszenie_do_wyslania', konfiguracja.url), {
        method: 'POST', headers: naglowki, body: JSON.stringify({ wybrana_lista: dane.listaId }), signal: AbortSignal.timeout(5000)
      });
      if (!tworzenie.ok) { odpowiedz(403, { blad: 'Operacja niedostępna.' }); return; }
      zaproszenie = await tworzenie.json();
      if (!/^[a-f0-9]{64}$/.test(zaproszenie.kod) || !/^[a-f0-9-]{36}$/.test(zaproszenie.id)) throw new Error();
      const dodatkowe = await wyslij({ email: dane.email, link: `${adresAplikacji}${sciezkaAplikacji}#zaproszenie=${zaproszenie.kod}` });
      odpowiedz(200, { wyslano: true, ...dodatkowe });
    } catch {
      if (zaproszenie?.id && naglowki) {
        try {
          await transport(new URL('/rest/v1/rpc/cofnij_zaproszenie', konfiguracja.url), {
            method: 'POST', headers: naglowki, body: JSON.stringify({ zaproszenie_id: zaproszenie.id }), signal: AbortSignal.timeout(5000)
          });
        } catch { /* stan zaproszenia należy sprawdzić w aplikacji */ }
      }
      odpowiedz(502, { blad: 'Nie udało się potwierdzić wysyłki. Sprawdź aktywne zaproszenia przed nową próbą.' });
    }
  };
}
