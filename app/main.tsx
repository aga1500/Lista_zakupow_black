import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient, type Session } from '@supabase/supabase-js';
import { Lista } from './lista';
import { czySesjaOdzyskiwania } from './odzyskiwanie.mjs';
import { adresPowrotuOAuth, pobierzZaproszenieOAuth, usunZaproszenieOAuth, zachowajZaproszenieOAuth } from './zaproszenie-oauth.mjs';
import './style.css';

declare const __SUPABASE_URL__: string;
declare const __SUPABASE_PUBLIC_KEY__: string;
const parametryPowrotu = new URLSearchParams(window.location.hash.slice(1));
const tokenPotwierdzenia = parametryPowrotu.get('type') === 'signup' ? parametryPowrotu.get('access_token') : null;
const tokenOdzyskiwania = parametryPowrotu.get('type') === 'recovery' ? parametryPowrotu.get('access_token') : null;
const supabase = createClient(__SUPABASE_URL__, __SUPABASE_PUBLIC_KEY__);
function pamiecKarty(): Storage | null { try { return window.sessionStorage; } catch { return null; } }
const zaproszenieZAdresu = new URLSearchParams(window.location.hash.slice(1)).get('zaproszenie');
if (zaproszenieZAdresu !== null) usunZaproszenieOAuth(pamiecKarty());
const poczatkoweZaproszenie = zaproszenieZAdresu ?? pobierzZaproszenieOAuth(pamiecKarty());
if (zaproszenieZAdresu !== null) window.history.replaceState(null, '', window.location.pathname + window.location.search);

function Aplikacja() {
  const [sesja, ustawSesje] = useState<Session | null>(null);
  const [gotowe, ustawGotowe] = useState(false);
  const [email, ustawEmail] = useState('');
  const [haslo, ustawHaslo] = useState('');
  const [odzyskiwanie, ustawOdzyskiwanie] = useState(false);
  const [noweHaslo, ustawNoweHaslo] = useState('');
  const [powtorzHaslo, ustawPowtorzHaslo] = useState('');
  const [blad, ustawBlad] = useState('');
  const [komunikat, ustawKomunikat] = useState('');
  const [potwierdzonoKonto, ustawPotwierdzonoKonto] = useState(false);
  const [trwa, ustawTrwa] = useState(false);
  const [zaproszenie, ustawZaproszenie] = useState(poczatkoweZaproszenie);
  const [przyjetoZaproszenie, ustawPrzyjetoZaproszenie] = useState(false);
  const [sprawdzanieZaproszenia, ustawSprawdzanieZaproszenia] = useState(false);
  const [sprawdzonoZaproszenie, ustawSprawdzonoZaproszenie] = useState(false);
  const [bladSprawdzaniaZaproszenia, ustawBladSprawdzaniaZaproszenia] = useState(false);
  const [probaSprawdzeniaZaproszenia, ustawProbeSprawdzeniaZaproszenia] = useState(0);
  const [zaproszonaLista, ustawZaproszonaListe] = useState<string | undefined>();
  const [utraconyDostep, ustawUtraconyDostep] = useState(false);
  const [nazwaKonta, ustawNazweKonta] = useState('');
  const [nazwaKontaWpis, ustawNazweKontaWpis] = useState('');
  const [bladNazwyKonta, ustawBladNazwyKonta] = useState('');
  const [zapisNazwyTrwa, ustawZapisNazwyTrwa] = useState(false);
  const [zapisanoNazweKonta, ustawZapisanoNazweKonta] = useState(false);
  const aktywneKonto = useRef<string | null>(null);
  const przyjmowanieTrwa = useRef(false);
  const [potwierdzUsuniecie, ustawPotwierdzUsuniecie] = useState(false);
  const menuKonta = useRef<HTMLDetailsElement>(null);
  const nawigacjaListy = useRef<((cel: 'produkty' | 'podglad') => boolean) | null>(null);
  const [bladNawigacji, ustawBladNawigacji] = useState('');
  const zamknijKonto = useCallback(() => {
    if (menuKonta.current) menuKonta.current.open = false;
    ustawPotwierdzUsuniecie(false);
  }, []);
  const poUtracieDostepu = useCallback(() => { ustawPrzyjetoZaproszenie(false); ustawUtraconyDostep(true); }, []);
  const poZmianieNazwy = useCallback((nazwa: string, konto: string) => {
    if (aktywneKonto.current !== konto) return;
    ustawNazweKonta(nazwa); ustawNazweKontaWpis(nazwa);
  }, []);
  useEffect(() => {
    let aktywne = true;
    if (!sesja?.user.id) return;
    const konto = sesja.user.id;
    void supabase.from('profile_nazwy').select('nazwa').eq('uzytkownik', sesja.user.id).maybeSingle().then(({ data, error }) => {
      if (!aktywne || aktywneKonto.current !== konto) return;
      if (error) ustawBladNazwyKonta('Nie udało się wczytać nazwy konta.');
      else { poZmianieNazwy(data?.nazwa ?? '', konto); ustawBladNazwyKonta(''); }
    }, () => { if (aktywne && aktywneKonto.current === konto) ustawBladNazwyKonta('Nie udało się wczytać imienia.'); });
    return () => { aktywne = false; };
  }, [sesja?.user.id, poZmianieNazwy]);
  async function zapiszNazweKonta(event: React.FormEvent) {
    event.preventDefault();
    if (!sesja || zapisNazwyTrwa) return;
    const nazwa = nazwaKontaWpis.trim();
    if (!nazwa) { ustawBladNazwyKonta('Wpisz swoje imię.'); return; }
    const konto = sesja.user.id;
    ustawZapisNazwyTrwa(true); ustawBladNazwyKonta(''); ustawZapisanoNazweKonta(false);
    try {
      const { error } = await supabase.from('profile_nazwy').upsert({ uzytkownik: sesja.user.id, nazwa });
      if (error) throw error;
      if (aktywneKonto.current === konto) { poZmianieNazwy(nazwa, konto); ustawZapisanoNazweKonta(true); }
    } catch { if (aktywneKonto.current === konto) ustawBladNazwyKonta('Nie udało się potwierdzić zapisu imienia. Spróbuj ponownie.'); }
    finally { if (aktywneKonto.current === konto) ustawZapisNazwyTrwa(false); }
  }
  useEffect(() => {
    function odbierzLink() {
      const kod = new URLSearchParams(window.location.hash.slice(1)).get('zaproszenie');
      if (kod !== null) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        usunZaproszenieOAuth(pamiecKarty());
        ustawSprawdzonoZaproszenie(false); ustawZaproszenie(kod); ustawPrzyjetoZaproszenie(false);
      }
    }
    window.addEventListener('hashchange', odbierzLink);
    odbierzLink();
    return () => window.removeEventListener('hashchange', odbierzLink);
  }, []);
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_zdarzenie, nowaSesja) => {
      const konto = nowaSesja?.user.id ?? null;
      if (aktywneKonto.current !== konto) {
        aktywneKonto.current = konto;
        ustawNazweKonta(''); ustawNazweKontaWpis(''); ustawBladNazwyKonta('');
        ustawZapisanoNazweKonta(false); ustawZapisNazwyTrwa(false);
      }
      if (!nowaSesja) { ustawPrzyjetoZaproszenie(false); ustawZaproszonaListe(undefined); ustawUtraconyDostep(false); ustawPotwierdzonoKonto(false); ustawSprawdzonoZaproszenie(false); }
      if (!nowaSesja) ustawOdzyskiwanie(false);
      else if (czySesjaOdzyskiwania(_zdarzenie, nowaSesja, tokenOdzyskiwania)) ustawOdzyskiwanie(true);
      if (tokenPotwierdzenia && nowaSesja?.access_token === tokenPotwierdzenia && nowaSesja.user.email_confirmed_at) ustawPotwierdzonoKonto(true);
      ustawSesje(nowaSesja); ustawGotowe(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  async function wyslijOdzyskiwanie() {
    if (trwa) return;
    if (!email.trim()) { ustawBlad('Wpisz adres e-mail, aby odzyskać hasło.'); return; }
    ustawTrwa(true); ustawBlad(''); ustawKomunikat('');
    try {
      const adresPowrotu = new URL(import.meta.env.BASE_URL, window.location.origin).href;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: adresPowrotu });
      if (error) throw error;
      ustawKomunikat('Jeśli konto istnieje, wyślemy instrukcję zmiany hasła na podany adres.');
    } catch { ustawBlad('Nie udało się potwierdzić wysłania instrukcji. Sprawdź skrzynkę przed ponowieniem.'); }
    finally { ustawTrwa(false); }
  }
  async function zmienHaslo(event: React.FormEvent) {
    event.preventDefault();
    if (trwa || !sesja) return;
    if (!noweHaslo || noweHaslo !== powtorzHaslo) { ustawBlad('Wpisz takie samo nowe hasło w obu polach.'); return; }
    ustawTrwa(true); ustawBlad(''); ustawKomunikat('');
    try {
      const { error } = await supabase.auth.updateUser({ password: noweHaslo });
      if (error) throw error;
      ustawNoweHaslo(''); ustawPowtorzHaslo(''); ustawOdzyskiwanie(false);
      ustawKomunikat('Hasło zostało zmienione.');
    } catch { ustawBlad('Nie udało się potwierdzić zmiany hasła. Spróbuj zalogować się nowym hasłem lub poproś o nowy link.'); }
    finally { ustawTrwa(false); }
  }
  useEffect(() => {
    if (!sesja || !zaproszenie) { ustawSprawdzanieZaproszenia(false); return; }
    let aktywne = true;
    ustawSprawdzanieZaproszenia(true); ustawSprawdzonoZaproszenie(false); ustawBladSprawdzaniaZaproszenia(false);
    void supabase.rpc('czy_przyjeto_zaproszenie', { kod_zaproszenia: zaproszenie }).then(({ data, error }) => {
      if (!aktywne) return;
      if (error) ustawBladSprawdzaniaZaproszenia(true);
      else if (data === true) { usunZaproszenieOAuth(pamiecKarty()); ustawZaproszenie(null); ustawPrzyjetoZaproszenie(true); }
      else ustawSprawdzonoZaproszenie(true);
      ustawSprawdzanieZaproszenia(false);
    }, () => {
      if (aktywne) { ustawBladSprawdzaniaZaproszenia(true); ustawSprawdzanieZaproszenia(false); }
    });
    return () => { aktywne = false; };
  }, [sesja?.user.id, zaproszenie, probaSprawdzeniaZaproszenia]);
  async function wykonaj(akcja: 'logowanie' | 'rejestracja' | 'google' | 'wylogowanie') {
    ustawTrwa(true); ustawBlad(''); ustawKomunikat('');
    try {
      if (akcja === 'logowanie') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: haslo });
        if (error) throw error;
      } else if (akcja === 'rejestracja') {
        const adresPowrotu = new URL(import.meta.env.BASE_URL, window.location.origin).href;
        const { data, error } = await supabase.auth.signUp({ email, password: haslo, options: { emailRedirectTo: adresPowrotu } });
        if (error) throw error;
        if (!data.session) ustawKomunikat('Jeśli rejestracja się powiodła, sprawdź wiadomość potwierdzającą.');
      } else if (akcja === 'google') {
        if (zaproszenie && !zachowajZaproszenieOAuth(pamiecKarty(), zaproszenie)) {
          ustawBlad('Nie można zachować zaproszenia na czas logowania. Zaloguj się adresem e-mail albo otwórz link ponownie po zalogowaniu.'); return;
        }
        const adresPowrotu = adresPowrotuOAuth(import.meta.env.BASE_URL, window.location.origin);
        const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: adresPowrotu } });
        if (error) { usunZaproszenieOAuth(pamiecKarty()); throw error; }
      } else {
        const { error } = await supabase.auth.signOut({ scope: 'local' });
        if (error) throw error;
        usunZaproszenieOAuth(pamiecKarty());
      }
    } catch {
      ustawBlad(akcja === 'wylogowanie' ? 'Sesja lokalna została usunięta, ale nie udało się potwierdzić wylogowania w usłudze.' : 'Nie udało się wykonać operacji. Sprawdź dane lub spróbuj ponownie później.');
    } finally { ustawHaslo(''); ustawTrwa(false); }
  }
  async function przyjmij() {
    if (przyjmowanieTrwa.current || !zaproszenie) return;
    przyjmowanieTrwa.current = true;
    ustawTrwa(true); ustawBlad(''); ustawKomunikat('');
    try {
      const { data, error } = await supabase.rpc('przyjmij_zaproszenie', { kod_zaproszenia: zaproszenie });
      if (error || !data) throw error ?? new Error();
      usunZaproszenieOAuth(pamiecKarty()); ustawZaproszenie(null); ustawZaproszonaListe(data); ustawUtraconyDostep(false); ustawPrzyjetoZaproszenie(true);
    } catch { ustawBlad('Nie udało się przyjąć zaproszenia. Może być już wykorzystane lub cofnięte.'); }
    finally { przyjmowanieTrwa.current = false; ustawTrwa(false); }
  }
  async function usunKonto() {
    ustawTrwa(true); ustawBlad(''); ustawKomunikat('');
    try {
      const { data, error } = await supabase.rpc('usun_wlasne_konto');
      if (error || !data) throw error ?? new Error();
      ustawPotwierdzUsuniecie(false); ustawZaproszenie(null); ustawZaproszonaListe(undefined);
      ustawKomunikat('Konto zostało usunięte.');
      try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* konto zostało już usunięte */ }
      ustawSesje(null);
    } catch { ustawBlad('Nie udało się potwierdzić usunięcia konta. Sprawdź stan konta przed ponowieniem.'); }
    finally { ustawTrwa(false); }
  }
  function nawiguj(cel: 'produkty' | 'podglad') {
    if (!sesja) { window.scrollTo({ top: 0 }); return; }
    if (!nawigacjaListy.current?.(cel)) { ustawBladNawigacji('Zakończ edycję lub sprawdź zapis przed przejściem dalej.'); return; }
    ustawBladNawigacji(''); zamknijKonto();
  }
  return <main>
    <header className="app-header"><h1><button className="app-logo" type="button" onClick={() => nawiguj('produkty')}>Moje <span>zakupy</span></button></h1><button className="app-badge" type="button" onClick={() => nawiguj('podglad')}>Twoja lista</button></header>
    {potwierdzonoKonto && <p role="status">Adres e-mail został potwierdzony. Możesz korzystać z aplikacji.</p>}
    {bladNawigacji && <p role="status">{bladNawigacji}</p>}
    {!gotowe ? <p>Sprawdzanie sesji…</p> : sesja && odzyskiwanie ? <>
      <h2>Ustaw nowe hasło</h2>
      <form onSubmit={zmienHaslo}>
        <p><label htmlFor="nowe-haslo">Nowe hasło</label><br /><input id="nowe-haslo" type="password" autoComplete="new-password" required value={noweHaslo} onChange={e => ustawNoweHaslo(e.target.value)} /></p>
        <p><label htmlFor="powtorz-haslo">Powtórz nowe hasło</label><br /><input id="powtorz-haslo" type="password" autoComplete="new-password" required value={powtorzHaslo} onChange={e => ustawPowtorzHaslo(e.target.value)} /></p>
        <button type="submit" disabled={trwa}>Zapisz nowe hasło</button>
      </form>
      <button type="button" disabled={trwa} onClick={() => { ustawNoweHaslo(''); ustawPowtorzHaslo(''); void wykonaj('wylogowanie'); }}>Anuluj</button>
    </> : sesja ? <>
      {zaproszenie && <section><p>Otrzymano zaproszenie do listy.</p><button type="button" disabled={trwa || !sprawdzonoZaproszenie || sprawdzanieZaproszenia || bladSprawdzaniaZaproszenia} onClick={() => void przyjmij()}>Przyjmij zaproszenie</button>{bladSprawdzaniaZaproszenia && <div role="alert"><p>Nie udało się sprawdzić zaproszenia.</p><button type="button" onClick={() => ustawProbeSprawdzeniaZaproszenia(v => v + 1)}>Spróbuj ponownie</button></div>}</section>}
      {przyjetoZaproszenie && <p className="zaproszenie-przyjete" role="status"><span aria-hidden="true">✓ </span>Przyjęto zaproszenie</p>}
      {utraconyDostep && <p role="alert">Dostęp do listy został odebrany lub lista została usunięta.</p>}
      <details ref={menuKonta} className="konto-menu"><summary>Konto{nazwaKonta ? `: ${nazwaKonta}` : ''}</summary>
      <form className="konto-imie" onSubmit={zapiszNazweKonta}><label htmlFor="konto-imie">Twoje imię</label><input id="konto-imie" maxLength={80} value={nazwaKontaWpis} onChange={e => { ustawNazweKontaWpis(e.target.value); ustawZapisanoNazweKonta(false); }} /><button type="submit" disabled={zapisNazwyTrwa}>Zapisz</button></form>
      {bladNazwyKonta && <p role="alert">{bladNazwyKonta}</p>}{zapisanoNazweKonta && <p role="status">Imię zostało zapisane.</p>}
      <button type="button" disabled={trwa} onClick={() => void wykonaj('wylogowanie')}>Wyloguj się</button>
      <section>
        {!potwierdzUsuniecie ? <button className="usun-konto" type="button" disabled={trwa} onClick={() => ustawPotwierdzUsuniecie(true)}>Usuń konto</button> : <div role="alert">
          <p>Konto zostanie trwale usunięte. Własność wspólnych list przejdzie na uczestnika, który dołączył najwcześniej; listy bez uczestników i ich historia zostaną usunięte.</p>
          <button type="button" disabled={trwa} onClick={() => void usunKonto()}>Potwierdź usunięcie konta</button>{' '}
          <button type="button" disabled={trwa} onClick={() => ustawPotwierdzUsuniecie(false)}>Anuluj</button>
        </div>}
      </section>
      </details>
      <Lista key={`${sesja.user.id}-${zaproszonaLista ?? ''}`} klient={supabase} konto={sesja.user.id} zaproszonaLista={zaproszonaLista} onZmianaWidoku={zamknijKonto} onUtrataDostepu={poUtracieDostepu} onNazwaZmieniona={nazwa => poZmianieNazwy(nazwa, sesja.user.id)} nawigacjaRef={nawigacjaListy} />
    </> : <>
      <h2>Konto</h2>
      {zaproszenie && <p>Aby przyjąć zaproszenie, zaloguj się lub utwórz konto.</p>}
      <form onSubmit={(event) => { event.preventDefault(); void wykonaj('logowanie'); }}>
        <p><label htmlFor="email">Adres e-mail</label><br /><input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => ustawEmail(event.target.value)} /></p>
        <p><label htmlFor="haslo">Hasło</label><br /><input id="haslo" type="password" autoComplete="current-password" required value={haslo} onChange={(event) => ustawHaslo(event.target.value)} /></p>
        <button disabled={trwa} type="submit">Zaloguj się</button>{' '}
        <button disabled={trwa || !email || !haslo} type="button" onClick={() => void wykonaj('rejestracja')}>Utwórz konto</button>
      </form>
      <button type="button" disabled={trwa} onClick={() => void wyslijOdzyskiwanie()}>Nie pamiętam hasła</button>
      <p><button disabled={trwa} type="button" onClick={() => void wykonaj('google')}>Kontynuuj z Google</button></p>
    </>}
    {blad && <p role="alert">{blad}</p>}
    {komunikat && <p role="status">{komunikat}</p>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<Aplikacja />);
