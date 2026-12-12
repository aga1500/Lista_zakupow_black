/// <reference types="vite/client" />
import React, { useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
declare const __INVITE_API_URL__: string;
declare const __SUPABASE_PUBLIC_KEY__: string;

type Uczestnik = { uzytkownik: string; nazwa: string; wlasciciel: boolean };
type Zaproszenie = { id: string; autor: string; utworzone: string };

export function Udostepnianie({ klient, listaId, konto, onNazwaZmieniona }: { klient: SupabaseClient; listaId: string; konto: string; onNazwaZmieniona: (nazwa: string) => void }) {
  const [nazwa, ustawNazwe] = useState('');
  const [uczestnicy, ustawUczestnikow] = useState<Uczestnik[]>([]);
  const [zaproszenia, ustawZaproszenia] = useState<Zaproszenie[]>([]);
  const [link, ustawLink] = useState('');
  const [stanKopii, ustawStanKopii] = useState<'brak' | 'skopiowano' | 'blad'>('brak');
  const kodZaproszenia = useRef<string | null>(null);
  const wysylkaTrwa = useRef(false);
  const naglowekDostepu = useRef<HTMLHeadingElement>(null);
  const przyciskLinku = useRef<HTMLButtonElement>(null);
  const [email, ustawEmail] = useState('');
  const kluczProby = `proba-zaproszenia:${konto}:${listaId}`;
  const kluczProbyLinku = `proba-linku:${konto}:${listaId}`;
  const [niepotwierdzonyLink, ustawNiepotwierdzonyLink] = useState(() => {
    try { return Boolean(sessionStorage.getItem(kluczProbyLinku)); } catch { return false; }
  });
  const [bladWysylki, ustawBladWysylki] = useState(() => {
    try { return Boolean(sessionStorage.getItem(kluczProby)); } catch { return false; }
  });
  const [blad, ustawBlad] = useState('');
  const [komunikat, ustawKomunikat] = useState('');
  const [trwa, ustawTrwa] = useState(false);
  const operacjaTrwa = useRef(false);
  const [wersja, ustawWersje] = useState(0);
  useEffect(() => {
    let aktywne = true;
    async function pobierz() {
      const [osoby, zap, profil] = await Promise.all([
        klient.rpc('lista_uczestnikow', { wybrana_lista: listaId }),
        klient.rpc('lista_zaproszen', { wybrana_lista: listaId }),
        klient.from('profile_nazwy').select('nazwa').eq('uzytkownik', konto).maybeSingle()
      ]);
      if (!aktywne) return;
      if (osoby.error || zap.error || profil.error) { ustawBlad('Nie udało się wczytać dostępu. Spróbuj ponownie.'); return; }
      ustawUczestnikow(osoby.data); ustawZaproszenia(zap.data); ustawNazwe(profil.data?.nazwa ?? '');
    }
    void pobierz();
    return () => { aktywne = false; };
  }, [klient, listaId, konto, wersja]);

  async function wykonaj(akcja: 'profil' | 'utworz' | 'cofnij' | 'odbierz', id?: string) {
    if (trwa || operacjaTrwa.current || wysylkaTrwa.current) return;
    operacjaTrwa.current = true;
    ustawTrwa(true); ustawBlad(''); ustawKomunikat('');
    if (akcja === 'utworz') { ustawLink(''); ustawStanKopii('brak'); }
    try {
      if (akcja === 'profil') {
        if (!nazwa.trim()) { ustawBlad('Wpisz nazwę wyświetlaną.'); return; }
        const { error } = await klient.from('profile_nazwy').upsert({ uzytkownik: konto, nazwa: nazwa.trim() });
        if (error) throw error;
        onNazwaZmieniona(nazwa.trim());
        ustawKomunikat('Nazwa została zapisana.');
      } else if (akcja === 'utworz') {
        if (!kodZaproszenia.current) {
          kodZaproszenia.current = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
        }
        try { sessionStorage.setItem(kluczProbyLinku, '1'); } catch { /* ostrzeżenie pozostaje dostępne do zamknięcia widoku */ }
        const { data, error } = await klient.rpc('utworz_zaproszenie', { wybrana_lista: listaId, kod_wejscie: kodZaproszenia.current });
        if (error || !data) throw error ?? new Error();
        try { sessionStorage.removeItem(kluczProbyLinku); } catch { /* można ręcznie zamknąć ostrzeżenie */ }
        ustawNiepotwierdzonyLink(false);
        ustawLink(`${window.location.origin}${window.location.pathname}#zaproszenie=${encodeURIComponent(data)}`);
        kodZaproszenia.current = null;
        ustawKomunikat('Zaproszenie utworzono. Przekaż link wybranej osobie.');
      } else {
        const wynik = akcja === 'cofnij'
          ? await klient.rpc('cofnij_zaproszenie', { zaproszenie_id: id })
          : await klient.rpc('odbierz_dostep', { wybrana_lista: listaId, uczestnik: id });
        if (wynik.error || !wynik.data) throw wynik.error ?? new Error();
        ustawKomunikat(akcja === 'cofnij' ? 'Zaproszenie zostało cofnięte.' : 'Dostęp został odebrany.');
        if (akcja === 'cofnij') naglowekDostepu.current?.focus();
      }
      ustawWersje(v => v + 1);
    } catch {
      if (akcja === 'utworz') { ustawNiepotwierdzonyLink(true); ustawWersje(v => v + 1); }
      ustawBlad(akcja === 'utworz' ? 'Nie udało się potwierdzić utworzenia zaproszenia. Spróbuj ponownie.' : akcja === 'cofnij' ? 'Nie udało się potwierdzić cofnięcia zaproszenia. Odśwież stronę, aby sprawdzić jego stan.' : 'Nie udało się wykonać operacji. Spróbuj ponownie.');
      if (akcja === 'cofnij') naglowekDostepu.current?.focus();
    }
    finally { operacjaTrwa.current = false; ustawTrwa(false); }
  }
  async function wyslijEmail(event: React.FormEvent) {
    event.preventDefault();
    if (trwa || wysylkaTrwa.current || !__INVITE_API_URL__) return;
    wysylkaTrwa.current = true; ustawTrwa(true); ustawBlad(''); ustawKomunikat('');
    try {
      if (import.meta.env.DEV && !/^[a-z0-9][a-z0-9._+-]{0,63}@example\.test$/i.test(email.trim())) {
        ustawBlad('Podaj fikcyjny adres w domenie example.test.'); return;
      }
      const { data, error } = await klient.auth.getSession();
      if (error || !data.session) throw error ?? new Error();
      let operacja = sessionStorage.getItem(kluczProby);
      if (!operacja) { operacja = crypto.randomUUID(); sessionStorage.setItem(kluczProby, operacja); }
      const wynik = await fetch(__INVITE_API_URL__, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}`, ...(__INVITE_API_URL__.includes('/functions/v1/') ? { apikey: __SUPABASE_PUBLIC_KEY__ } : {}) },
        body: JSON.stringify({ listaId, email: email.trim(), operacja })
      });
      if (!wynik.ok) throw new Error();
      sessionStorage.removeItem(kluczProby); ustawBladWysylki(false);
      ustawEmail(''); ustawKomunikat(import.meta.env.DEV ? 'Zaproszenie przekazano do lokalnej poczty testowej.' : 'Zaproszenie przekazano do wysłania.'); ustawWersje(v => v + 1);
    } catch { ustawBlad('Nie udało się potwierdzić wysyłki. Sprawdź aktywne zaproszenia przed nową próbą.'); ustawBladWysylki(true); }
    finally { wysylkaTrwa.current = false; ustawTrwa(false); }
  }
  const wlasciciel = uczestnicy.some(u => u.uzytkownik === konto && u.wlasciciel);
  return <section className="panel"><h2 ref={naglowekDostepu} tabIndex={-1}>Dostęp do listy</h2>
    <form onSubmit={e => { e.preventDefault(); void wykonaj('profil'); }}>
      <label>Twoja nazwa wyświetlana <input maxLength={80} value={nazwa} onChange={e => ustawNazwe(e.target.value)} /></label>{' '}
      <button disabled={trwa}>Zapisz nazwę</button>
    </form>
    <h3>Uczestnicy</h3>{wlasciciel && <p>Aby usunąć uczestnika ze wspólnej listy, wybierz „Odbierz dostęp”.</p>}<ul>{uczestnicy.map(u => <li key={u.uzytkownik}>{u.nazwa}{u.wlasciciel ? ' (właściciel)' : ''}{' '}
      {wlasciciel && !u.wlasciciel && <button type="button" disabled={trwa} onClick={() => void wykonaj('odbierz', u.uzytkownik)}>Odbierz dostęp</button>}
    </li>)}</ul>
    <form className="zaproszenie-email" onSubmit={wyslijEmail}>
      <label>Adres e-mail <input type="email" autoComplete="off" value={email} onChange={e => ustawEmail(e.target.value)} required /></label>{' '}
      <button type="submit" aria-disabled={trwa || !__INVITE_API_URL__}>Wyślij zaproszenie</button>
      {!__INVITE_API_URL__ && <p>Zaproszenia e-mail są chwilowo niedostępne. Możesz utworzyć link zaproszenia.</p>}
      {import.meta.env.DEV && <p>Do testów użyj fikcyjnego adresu w domenie example.test.</p>}
    </form>
    <button ref={przyciskLinku} type="button" aria-disabled={trwa} onClick={() => void wykonaj('utworz')}>Utwórz link zaproszenia</button>
    {niepotwierdzonyLink && <div role="alert"><p>Poprzednie zaproszenie mogło zostać utworzone. Sprawdź aktywne zaproszenia. Po odświeżeniu nie można odzyskać jego linku; możesz cofnąć niepotrzebne zaproszenie i utworzyć nowe.</p><button type="button" disabled={trwa} onClick={() => { try { sessionStorage.removeItem(kluczProbyLinku); } catch { /* ostrzeżenie zniknie w bieżącym widoku */ } ustawNiepotwierdzonyLink(false); przyciskLinku.current?.focus({ preventScroll: true }); }}>Rozumiem</button></div>}
    {link && <div className="zaproszenie-kopiowanie">
      <p>Link zaproszenia</p>
      <button type="button" className="link-do-kopiowania" aria-label="Skopiuj link zaproszenia" onClick={async () => {
        try {
          if (!navigator.clipboard?.writeText) throw new Error();
          await navigator.clipboard.writeText(link);
          ustawStanKopii('skopiowano');
        } catch { ustawStanKopii('blad'); }
      }}><span aria-hidden="true">{link}</span><span className="link-kopiuj-etykieta" aria-hidden="true">Kopiuj link</span></button>
      {stanKopii === 'skopiowano' && <p role="status">Link skopiowany. Możesz go wkleić i wysłać wybranej osobie.</p>}
      {stanKopii === 'blad' && <div role="alert"><p>Nie udało się skopiować automatycznie. Zaznacz i skopiuj link poniżej.</p><label>Link do ręcznego skopiowania <input readOnly value={link} onFocus={e => e.currentTarget.select()} /></label></div>}
    </div>}
    {zaproszenia.length > 0 && <><h3>Aktywne zaproszenia</h3><p>Cofnięcie unieważnia niewykorzystany link. Nie usuwa osoby, która już dołączyła.</p><p>Numery oznaczają obecną kolejność i mogą się zmienić po odświeżeniu listy.</p><ul>{zaproszenia.map((z, i) => <li key={z.id}>Zaproszenie {i + 1} ({new Date(z.utworzone).toLocaleString('pl-PL')}){' '}
      <button type="button" disabled={trwa} aria-label={`Cofnij zaproszenie ${i + 1}`} onClick={() => void wykonaj('cofnij', z.id)}>Cofnij zaproszenie</button>
    </li>)}</ul></>}
    {bladWysylki && <><p>Poprzednia próba mogła się powieść. Sprawdź aktywne zaproszenia; nowa próba może ponownie wysłać wiadomość.</p>
      <button type="button" disabled={trwa} onClick={() => ustawWersje(v => v + 1)}>Odśwież aktywne zaproszenia</button>{' '}
      <button type="button" disabled={trwa} onClick={() => { try { sessionStorage.removeItem(kluczProby); ustawBladWysylki(false); ustawBlad(''); } catch { ustawBlad('Nie można rozpocząć nowej próby.'); } }}>Rozpocznij nową próbę</button></>}
    {blad && <p role="alert">{blad}</p>}{komunikat && <p role="status">{komunikat}</p>}
  </section>;
}
