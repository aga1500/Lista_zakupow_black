import http from 'node:http';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { obslugaZaproszen } from './api-zaproszen.mjs';

export function poprawnyEmail(email) {
  return email.length <= 254 && !email.includes('..') &&
    /^[a-z0-9][a-z0-9.!#$%&'*+\/=?^_`{|}~-]{0,63}@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(email) &&
    !email.slice(0, email.indexOf('@')).endsWith('.');
}

export function konfiguracjaSMTP(env) {
  const wymagane = ['F05_APP_ORIGIN', 'F05_SUPABASE_URL', 'F05_SUPABASE_PUBLIC_KEY', 'F05_SMTP_HOST', 'F05_SMTP_PORT', 'F05_SMTP_SECURITY', 'F05_SMTP_USER', 'F05_SMTP_PASSWORD', 'F05_SMTP_FROM'];
  for (const nazwa of wymagane) {
    if (typeof env[nazwa] !== 'string' || !env[nazwa].trim()) throw new Error(`Brak wymaganego ustawienia: ${nazwa}`);
  }
  function https(nazwa) {
    let url;
    try { url = new URL(env[nazwa]); } catch { throw new Error(`Nieprawidłowe ustawienie: ${nazwa}`); }
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error(`Nieprawidłowe ustawienie: ${nazwa}`);
    return url.origin;
  }
  const origin = https('F05_APP_ORIGIN'), url = https('F05_SUPABASE_URL');
  const sciezkaAplikacji = env.F05_APP_PATH ?? '/';
  if (!/^\/(?:[A-Za-z0-9._-]+\/)?$/.test(sciezkaAplikacji) || sciezkaAplikacji.includes('..')) throw new Error('Nieprawidłowe ustawienie: F05_APP_PATH');
  const klucz = env.F05_SUPABASE_PUBLIC_KEY;
  let publiczny = klucz.startsWith('sb_publishable_');
  if (!publiczny && klucz.split('.').length === 3) {
    try { publiczny = JSON.parse(Buffer.from(klucz.split('.')[1], 'base64url').toString()).role === 'anon'; } catch { /* odrzuć niepoprawny klucz */ }
  }
  if (!publiczny) throw new Error('Nieprawidłowe ustawienie: F05_SUPABASE_PUBLIC_KEY');
  const portSMTP = Number(env.F05_SMTP_PORT), portSerwera = Number(env.F05_SERWER_PORT ?? '8787');
  if (!Number.isInteger(portSMTP) || portSMTP < 1 || portSMTP > 65535) throw new Error('Nieprawidłowe ustawienie: F05_SMTP_PORT');
  if (!Number.isInteger(portSerwera) || portSerwera < 1 || portSerwera > 65535) throw new Error('Nieprawidłowe ustawienie: F05_SERWER_PORT');
  if (!['tls', 'starttls'].includes(env.F05_SMTP_SECURITY)) throw new Error('Nieprawidłowe ustawienie: F05_SMTP_SECURITY');
  if (!/^(?=.{1,253}$)[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/i.test(env.F05_SMTP_HOST)) throw new Error('Nieprawidłowe ustawienie: F05_SMTP_HOST');
  if (!poprawnyEmail(env.F05_SMTP_FROM)) throw new Error('Nieprawidłowe ustawienie: F05_SMTP_FROM');
  return { origin, url, sciezkaAplikacji, kluczPubliczny: klucz, portSerwera, smtp: {
    host: env.F05_SMTP_HOST, port: portSMTP, secure: env.F05_SMTP_SECURITY === 'tls',
    requireTLS: env.F05_SMTP_SECURITY === 'starttls', tls: { rejectUnauthorized: true },
    auth: { user: env.F05_SMTP_USER, pass: env.F05_SMTP_PASSWORD },
    logger: false, debug: false, disableFileAccess: true, disableUrlAccess: true,
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000
  }, nadawca: env.F05_SMTP_FROM };
}

export function utworzSerwerSMTP(konfiguracja, { transport = fetch, smtp = nodemailer.createTransport(konfiguracja.smtp) } = {}) {
  const handler = obslugaZaproszen({
    konfiguracja, transport, origin: () => konfiguracja.origin, sciezkaAplikacji: konfiguracja.sciezkaAplikacji,
    walidujEmail: poprawnyEmail,
    wyslij: async ({ email, link }) => {
      const wynik = await smtp.sendMail({ from: konfiguracja.nadawca, to: email, subject: 'Zaproszenie do listy zakupów', text: `Otrzymujesz zaproszenie do listy zakupów. Otwórz link: ${link}` });
      if (!Array.isArray(wynik.accepted) || wynik.accepted.length !== 1) throw new Error();
      return {};
    }
  });
  return http.createServer((req, res) => {
    if (req.url !== '/api/zaproszenie') { res.statusCode = 404; res.end(); return; }
    res.setHeader('Vary', 'Origin');
    if (req.headers.origin === konfiguracja.origin) res.setHeader('Access-Control-Allow-Origin', konfiguracja.origin);
    if (req.method === 'OPTIONS') {
      const naglowki = String(req.headers['access-control-request-headers'] ?? '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
      if (req.headers.origin !== konfiguracja.origin || req.headers['access-control-request-method'] !== 'POST' || naglowki.some(x => !['content-type', 'authorization'].includes(x))) { res.statusCode = 403; res.end(); return; }
      res.setHeader('Access-Control-Allow-Methods', 'POST');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.statusCode = 204; res.end(); return;
    }
    void handler(req, res);
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const konfiguracja = konfiguracjaSMTP(process.env);
    const serwer = utworzSerwerSMTP(konfiguracja);
    serwer.on('error', () => { process.stderr.write('Nie udało się uruchomić serwera zaproszeń.\n'); process.exitCode = 1; });
    serwer.listen(konfiguracja.portSerwera, '127.0.0.1', () => process.stdout.write('Serwer zaproszeń nasłuchuje lokalnie.\n'));
  } catch (blad) {
    const wiadomosc = blad instanceof Error && /^(?:Brak wymaganego|Nieprawidłowe) ustawienie: F05_[A-Z_]+$/.test(blad.message)
      ? blad.message : 'Nie udało się uruchomić serwera zaproszeń.';
    process.stderr.write(`${wiadomosc}\n`);
    process.exitCode = 1;
  }
}
