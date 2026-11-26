import { obslugaZaproszen } from './api-zaproszen.mjs';

// Ten adapter jest używany wyłącznie przez serwer developerski i lokalny Mailpit.
export function pocztaTestowa(konfiguracja, transport = fetch) {
  const handler = obslugaZaproszen({
    konfiguracja, transport,
    origin: req => {
      try {
        const adres = new URL(`http://${req.headers.host}`);
        return ['127.0.0.1', 'localhost'].includes(adres.hostname) ? adres.origin : null;
      } catch { return null; }
    },
    walidujEmail: email => /^[a-z0-9][a-z0-9._+-]{0,63}@example\.test$/i.test(email),
    wyslij: async ({ email, link }) => {
      const odpowiedz = await transport('http://127.0.0.1:54324/api/v1/send', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(5000),
        body: JSON.stringify({ From: { Email: 'aplikacja@example.test' }, To: [{ Email: email }], Subject: 'Zaproszenie do listy zakupów', Text: `Otrzymujesz zaproszenie do listy zakupów. Otwórz link: ${link}` })
      });
      if (!odpowiedz.ok) throw new Error();
      const potwierdzenie = await odpowiedz.json();
      if (typeof potwierdzenie.ID !== 'string' || !/^[A-Za-z0-9-]{1,64}$/.test(potwierdzenie.ID)) throw new Error();
      return { idTestowe: potwierdzenie.ID };
    }
  });
  return { name: 'poczta-testowa', configureServer: server => { server.middlewares.use('/api/zaproszenie', handler); } };
}
