import nodemailer from 'npm:nodemailer@10.6.1';
import { konfiguracjaSMTP, poprawnyEmail } from '../../../src/serwer-smtp.mjs';
import { utworzObslugeEdge } from '../../../src/edge-zaproszenia.mjs';

const nazwy = ['F05_APP_ORIGIN', 'F05_APP_PATH', 'F05_SUPABASE_URL', 'F05_SUPABASE_PUBLIC_KEY', 'F05_SMTP_HOST', 'F05_SMTP_PORT', 'F05_SMTP_SECURITY', 'F05_SMTP_USER', 'F05_SMTP_PASSWORD', 'F05_SMTP_FROM'];
const env = Object.fromEntries(nazwy.map(nazwa => [nazwa, Deno.env.get(nazwa)]));
const konfiguracja = konfiguracjaSMTP(env);
if (konfiguracja.smtp.port === 25 || konfiguracja.smtp.port === 587) throw new Error('Niedostępny port SMTP funkcji Edge.');
const smtp = nodemailer.createTransport(konfiguracja.smtp);
const obsluga = utworzObslugeEdge({ konfiguracja, walidujEmail: poprawnyEmail,
  wyslij: async ({ email, link }: { email: string; link: string }) => {
    const wynik = await smtp.sendMail({ from: konfiguracja.nadawca, to: email, subject: 'Zaproszenie do listy zakupów', text: `Otrzymujesz zaproszenie do listy zakupów. Otwórz link: ${link}` });
    if (!Array.isArray(wynik.accepted) || wynik.accepted.length !== 1) throw new Error();
    return {};
  } });
Deno.serve(obsluga);
