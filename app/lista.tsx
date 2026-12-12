import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Zakupy } from './zakupy';
import { Udostepnianie } from './udostepnianie';
import { Historia } from './historia';
import { Kolejnosc } from './kolejnosc';
import { iloscPoZmianieJednostki } from './ilosc-jednostka.mjs';

const przyklad = [
  { nazwa: 'Warzywa i owoce', produkty: ['ziemniaki', 'jabłka', 'pomidory', 'marchew'] },
  { nazwa: 'Pieczywo', produkty: ['chleb', 'bułki małe', 'bułki duże', 'rożek wiśniowy', 'rożek jabłkowy', 'bułka z czekoladą'] },
  { nazwa: 'Słodycze i przekąski', produkty: ['czekolada biała', 'delicje', 'paluszki', 'batony', 'chipsy', 'nachosy', 'cola'] },
  { nazwa: 'Mrożonki', produkty: ['łosoś mrożony', 'frytki'] },
  { nazwa: 'Mięso i ryby', produkty: ['kurczak ćwiartki', 'kurczak udka', 'kiełbaski', 'szynka w folii', 'śledzik na raz'] },
  { nazwa: 'Nabiał', produkty: ['masło', 'śmietana 18%', 'jogurt grecki', 'jogurt smakowy', 'ser żółty'] },
  { nazwa: 'Detergenty', produkty: ['środek do łazienki', 'mleczko do czyszczenia', 'płyn do prania', 'płyn do płukania', 'płyn do naczyń', 'ręcznik papierowy', 'papier toaletowy'] }
];
type Produkt = { id: string; nazwa: string; kolejnosc: number; wybrany: boolean; jednostka: 'szt.' | 'kg'; ilosc: number; wersja: number };
type Kategoria = { id: string; nazwa: string; kolejnosc: number; wersja_kolejnosci: number; produkty: Produkt[] };

function Dodaj({ klient, tabela, rodzic, poZapisie }: { klient: SupabaseClient; tabela: 'kategorie' | 'produkty'; rodzic: string; poZapisie: (tabela: 'kategorie' | 'produkty', rodzic: string, dodany: Kategoria | Produkt) => void }) {
  const [nazwa, ustawNazwe] = useState('');
  const [blad, ustawBlad] = useState('');
  const [trwa, ustawTrwa] = useState(false);
  const formularz = useRef<HTMLFormElement>(null);
  const bladDodawania = useRef<HTMLDivElement>(null);
  const dodawanieTrwa = useRef(false);
  useEffect(() => { if (blad && (document.activeElement === document.body || formularz.current?.contains(document.activeElement))) bladDodawania.current?.focus(); }, [blad]);
  const etykieta = tabela === 'kategorie' ? 'kategorię' : 'produkt';
  async function dodaj(event: React.FormEvent) {
    event.preventDefault();
    if (dodawanieTrwa.current) return;
    ustawBlad('');
    if (!nazwa.trim()) { ustawBlad('Wpisz nazwę.'); return; }
    dodawanieTrwa.current = true;
    ustawTrwa(true);
    try {
      const wynik = tabela === 'kategorie'
        ? await klient.from('kategorie').insert({ lista_id: rodzic, nazwa: nazwa.trim() }).select('id,nazwa,kolejnosc,wersja_kolejnosci').single()
        : await klient.from('produkty').insert({ kategoria_id: rodzic, nazwa: nazwa.trim() }).select('id,nazwa,kolejnosc,wybrany,jednostka,ilosc,wersja').single();
      if (wynik.error || !wynik.data) throw wynik.error ?? new Error();
      const zachowajFokus = document.activeElement === document.body || !!formularz.current?.contains(document.activeElement);
      ustawNazwe(''); poZapisie(tabela, rodzic, wynik.data as Kategoria | Produkt);
      if (zachowajFokus) formularz.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
    } catch { ustawBlad('Nie udało się zapisać. Spróbuj ponownie.'); }
    finally { dodawanieTrwa.current = false; ustawTrwa(false); }
  }
  return <form ref={formularz} className="dodawanie" data-zapis-trwa={trwa || undefined} onSubmit={dodaj} noValidate>
    <label>{tabela === 'kategorie' ? 'Nowa kategoria' : 'Nowy produkt'} <input data-dodaj={`${tabela}-${rodzic}`} value={nazwa} maxLength={80} onChange={e => ustawNazwe(e.target.value)} /></label>{' '}
    <button type="submit" disabled={trwa}>Dodaj {etykieta}</button>
    {blad && <div ref={bladDodawania} tabIndex={-1} role="alert">{blad}</div>}
  </form>;
}

function Wiersz({ produkt, klient, poZapisie, poZmianie, poUsunieciu, onBlokada }: { produkt: Produkt; klient: SupabaseClient; poZapisie: () => void; poZmianie: (produkt: Produkt) => void; poUsunieciu: (id: string) => void; onBlokada: (id: string, blokada: 'zapis' | 'uwaga' | null) => void }) {
  const [nazwa, ustawNazwe] = useState(produkt.nazwa);
  const [wybrany, ustawWybrany] = useState(produkt.wybrany);
  const [ilosc, ustawIlosc] = useState(String(produkt.ilosc));
  const [jednostka, ustawJednostke] = useState(produkt.jednostka);
  const [wersja, ustawWersje] = useState(produkt.wersja);
  const [konflikt, ustawKonflikt] = useState<number | null>(null);
  const [blad, ustawBlad] = useState('');
  const [trwa, ustawTrwa] = useState(false);
  const [zapisano, ustawZapisano] = useState(false);
  const [edycja, ustawEdycje] = useState(false);
  const [bladUsuwania, ustawBladUsuwania] = useState('');
  const [potwierdzUsuniecie, ustawPotwierdzUsuniecie] = useState(false);
  const potwierdzenieUsuniecia = useRef<HTMLDivElement>(null);
  const [wprowadzanieIlosci, ustawWprowadzanieIlosci] = useState(false);
  const przyciskEdycji = useRef<HTMLButtonElement>(null);
  const przyciskIlosci = useRef<HTMLButtonElement>(null);
  const poleIlosci = useRef<HTMLInputElement>(null);
  const zapisIlosciTrwa = useRef(false);
  const fokusPoIlosci = useRef(false);
  const poleNazwy = useRef<HTMLInputElement>(null);
  const poleWyboru = useRef<HTMLInputElement>(null);
  const komunikatBledu = useRef<HTMLDivElement>(null);
  const komunikatKonfliktu = useRef<HTMLDivElement>(null);
  const poprzedniFokus = useRef<HTMLElement | null>(null);
  const zapisane = useRef({ nazwa, ilosc, jednostka });
  const przywrocFokus = useRef(false);
  useEffect(() => {
    if (produkt.wersja <= wersja || edycja || wprowadzanieIlosci || trwa || blad || konflikt !== null || bladUsuwania) return;
    const nowaIlosc = String(produkt.ilosc);
    zapisane.current = { nazwa: produkt.nazwa, ilosc: nowaIlosc, jednostka: produkt.jednostka };
    ustawNazwe(produkt.nazwa); ustawIlosc(nowaIlosc); ustawJednostke(produkt.jednostka);
    ustawWybrany(produkt.wybrany); ustawWersje(produkt.wersja);
  }, [produkt, wersja, edycja, wprowadzanieIlosci, trwa, blad, konflikt, bladUsuwania]);
  useEffect(() => { onBlokada(produkt.id, edycja || wprowadzanieIlosci || !!blad || konflikt !== null ? 'uwaga' : trwa ? 'zapis' : null); return () => onBlokada(produkt.id, null); }, [produkt.id, trwa, edycja, wprowadzanieIlosci, blad, konflikt, onBlokada]);
  useEffect(() => { if (edycja) poleNazwy.current?.focus(); }, [edycja]);
  useEffect(() => { if (!edycja) ustawPotwierdzUsuniecie(false); }, [edycja]);
  useEffect(() => { if (potwierdzUsuniecie) potwierdzenieUsuniecia.current?.focus(); }, [potwierdzUsuniecie]);
  useEffect(() => { if (wprowadzanieIlosci) { poleIlosci.current?.focus(); poleIlosci.current?.select(); } else if (fokusPoIlosci.current) { fokusPoIlosci.current = false; przyciskIlosci.current?.focus(); } }, [wprowadzanieIlosci]);
  useEffect(() => { if (!edycja && przywrocFokus.current) { przywrocFokus.current = false; przyciskEdycji.current?.focus(); } }, [edycja]);
  useEffect(() => {
    if (document.activeElement === document.body || document.activeElement === poprzedniFokus.current) {
      if (konflikt !== null) komunikatKonfliktu.current?.focus();
      else if (blad) komunikatBledu.current?.focus();
    }
  }, [blad, konflikt]);
  useEffect(() => {
    if (!trwa && !blad && konflikt === null && document.activeElement === document.body && poprzedniFokus.current?.isConnected && !edycja) poprzedniFokus.current.focus();
  }, [trwa, blad, konflikt, edycja]);
  async function zapisz(wersjaZapisu: number, nowyWybor = wybrany, nowaIlosc = ilosc, nowaJednostka = jednostka) {
    ustawTrwa(true); ustawBlad(''); ustawZapisano(false);
    try {
      const liczba = Number(nowaIlosc.replace(',', '.'));
      if (!nazwa.trim() || !nowaIlosc.trim() || !Number.isFinite(liczba) || (nowaJednostka === 'szt.' ? !Number.isInteger(liczba) || liczba < 1 || liczba > 999 : liczba < 0.01 || liczba > 999.99 || !/^\d+(?:[.,]\d{1,2})?$/.test(nowaIlosc.trim()))) {
        ustawBlad('Podaj nazwę i poprawną ilość: 1–999 szt. lub 0,01–999,99 kg.'); return;
      }
      const { data, error } = await klient.rpc('zapisz_produkt', { produkt_id: produkt.id, oczekiwana_wersja: wersjaZapisu, nowa_nazwa: nazwa.trim(), nowy_wybor: nowyWybor, nowa_jednostka: nowaJednostka, nowa_ilosc: liczba });
      if (error) throw error;
      if (!data) {
        const aktualny = await klient.from('produkty').select('wersja').eq('id', produkt.id).maybeSingle();
        if (aktualny.error || !aktualny.data) throw new Error();
        ustawKonflikt(aktualny.data.wersja); return;
      }
      ustawWersje(wersjaZapisu + 1); ustawKonflikt(null); ustawZapisano(true);
      zapisane.current = { nazwa: nazwa.trim(), ilosc: nowaIlosc, jednostka: nowaJednostka };
      poZmianie({ ...produkt, nazwa: nazwa.trim(), ilosc: liczba, jednostka: nowaJednostka, wybrany: nowyWybor, wersja: wersjaZapisu + 1 });
      if (edycja) { przywrocFokus.current = document.activeElement === document.body || poprzedniFokus.current === document.activeElement; ustawEdycje(false); }
      if (wprowadzanieIlosci) { fokusPoIlosci.current = document.activeElement === document.body || document.activeElement === poleIlosci.current; ustawWprowadzanieIlosci(false); }
    } catch { ustawBlad('Nie udało się potwierdzić zapisu produktu. Spróbuj ponownie; jeśli produkt się zmienił, wybierzesz, co zrobić.'); }
    finally { ustawTrwa(false); }
  }
  async function zatwierdzIlosc() {
    if (zapisIlosciTrwa.current || trwa || konflikt !== null) return;
    zapisIlosciTrwa.current = true;
    ustawWybrany(true);
    try { await zapisz(wersja, true); } finally { zapisIlosciTrwa.current = false; }
  }
  function anulujIlosc() {
    if (trwa || konflikt !== null) return;
    ustawIlosc(zapisane.current.ilosc); ustawWybrany(produkt.wybrany); ustawBlad('');
    fokusPoIlosci.current = true; ustawWprowadzanieIlosci(false);
  }
  function zmienIlosc(kierunek: number) {
    if (trwa || edycja || wprowadzanieIlosci || konflikt !== null || blad) return;
    const krok = jednostka === 'kg' ? 0.1 : 1;
    const wynik = Math.round((Number(ilosc.replace(',', '.')) + (kierunek > 0 && !wybrany ? 0 : kierunek * krok)) * 100) / 100;
    const minimum = jednostka === 'kg' ? 0.01 : 1;
    if (wynik > (jednostka === 'kg' ? 999.99 : 999)) return;
    const nowyWybor = kierunek > 0 ? true : wynik >= minimum;
    const nowaIlosc = String(Math.max(minimum, wynik));
    ustawWybrany(nowyWybor); ustawIlosc(nowaIlosc);
    void zapisz(wersja, nowyWybor, nowaIlosc, jednostka);
  }
  async function odswiezProdukt() {
    ustawTrwa(true);
    try {
      const wynik = await klient.from('produkty').select('id,nazwa,kolejnosc,wybrany,jednostka,ilosc,wersja').eq('id', produkt.id).single();
      if (wynik.error || !wynik.data) throw wynik.error ?? new Error();
      const aktualny = wynik.data as Produkt;
      ustawNazwe(aktualny.nazwa); ustawWybrany(aktualny.wybrany); ustawIlosc(String(aktualny.ilosc)); ustawJednostke(aktualny.jednostka); ustawWersje(aktualny.wersja);
      zapisane.current = { nazwa: aktualny.nazwa, ilosc: String(aktualny.ilosc), jednostka: aktualny.jednostka };
      ustawBlad(''); ustawKonflikt(null); ustawZapisano(false); poZmianie(aktualny);
      if (edycja) { przywrocFokus.current = true; ustawEdycje(false); }
      else if (wprowadzanieIlosci) { fokusPoIlosci.current = true; ustawWprowadzanieIlosci(false); }
      else if (document.activeElement === document.body) poleWyboru.current?.focus();
    } catch { ustawBlad('Nie udało się odświeżyć produktu. Sprawdź połączenie i spróbuj ponownie.'); }
    finally { ustawTrwa(false); }
  }
  async function usunProdukt() {
    if (trwa || konflikt !== null || !potwierdzUsuniecie) return;
    ustawTrwa(true); ustawBladUsuwania('');
    try {
      const wynik = await klient.from('produkty').delete().eq('id', produkt.id).eq('wersja', wersja).select('id');
      if (wynik.error) throw wynik.error;
      if (wynik.data.length !== 1) { ustawBladUsuwania('Produkt mógł się zmienić lub zostać usunięty. Odśwież listę i sprawdź jego stan.'); return; }
      const celFokusu = przyciskEdycji.current?.closest('section')?.querySelector<HTMLInputElement>('input[data-dodaj]');
      poUsunieciu(produkt.id);
      requestAnimationFrame(() => celFokusu?.focus({ preventScroll: true }));
    } catch { ustawBladUsuwania('Nie udało się potwierdzić usunięcia. Odśwież listę i sprawdź stan produktu.'); }
    finally { ustawTrwa(false); }
  }
  return <li className="produkt" data-wiersz-produktu={produkt.id} data-zapis-trwa={trwa && !edycja && !wprowadzanieIlosci && !blad && konflikt === null || undefined} tabIndex={-1}>
    <div className="produkt-skrot">
      <label><input ref={poleWyboru} type="checkbox" checked={wybrany} aria-disabled={trwa || edycja || wprowadzanieIlosci || konflikt !== null} onChange={e => { if (trwa || edycja || wprowadzanieIlosci || konflikt !== null) return; const wybor = e.target.checked; ustawWybrany(wybor); poprzedniFokus.current = poleWyboru.current; void zapisz(wersja, wybor); }} /> <span>{zapisane.current.nazwa}</span></label>
      <div className="produkt-parametry"><div className="ilosc-kontrolki"><button type="button" data-niewybrany={!wybrany || undefined} aria-label={`Zmniejsz ilość: ${zapisane.current.nazwa}`} aria-disabled={trwa || edycja || wprowadzanieIlosci || konflikt !== null || !!blad || !wybrany} onClick={e => { if (!wybrany) return; poprzedniFokus.current = e.currentTarget; zmienIlosc(-1); }}>−</button>
      {wprowadzanieIlosci ? <input ref={poleIlosci} className="ilosc-wpis" aria-label={`Wpisz ilość: ${zapisane.current.nazwa}`} inputMode={jednostka === 'kg' ? 'decimal' : 'numeric'} value={ilosc} disabled={trwa || konflikt !== null} onChange={e => { ustawIlosc(e.target.value); ustawBlad(''); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void zatwierdzIlosc(); } else if (e.key === 'Escape') { e.preventDefault(); anulujIlosc(); } }} /> : <button ref={przyciskIlosci} className="produkt-ilosc" type="button" aria-label={`Wpisz ilość: ${zapisane.current.nazwa}, obecnie ${wybrany ? zapisane.current.ilosc.replace('.', ',') : '0'} ${jednostka}`} aria-disabled={trwa || edycja || konflikt !== null || !!blad} onClick={() => { if (trwa || edycja || konflikt !== null || blad) return; ustawIlosc(wybrany ? zapisane.current.ilosc : ''); ustawWprowadzanieIlosci(true); ustawZapisano(false); }}>{wybrany ? zapisane.current.ilosc.replace('.', ',') : '0'}</button>}
      <button type="button" aria-label={`Zwiększ ilość: ${zapisane.current.nazwa}`} aria-disabled={trwa || edycja || wprowadzanieIlosci || konflikt !== null || !!blad} onClick={e => { poprzedniFokus.current = e.currentTarget; zmienIlosc(1); }}>+</button></div>
      <label className="jednostka-wybor"><span className="sr-only">Jednostka: {zapisane.current.nazwa}</span><select value={jednostka} disabled={edycja || wprowadzanieIlosci || konflikt !== null || !!blad} aria-disabled={trwa || undefined} onChange={e => { if (trwa) { e.currentTarget.value = jednostka; return; } const nowa = e.target.value as 'szt.' | 'kg'; const nowaIlosc = iloscPoZmianieJednostki(ilosc, nowa); poprzedniFokus.current = e.currentTarget; ustawIlosc(nowaIlosc); ustawJednostke(nowa); void zapisz(wersja, wybrany, nowaIlosc, nowa); }}><option value="szt.">szt.</option><option value="kg">kg</option></select></label></div>
      <button ref={przyciskEdycji} type="button" aria-label={`Edytuj ${zapisane.current.nazwa}`} title="Edytuj produkt" aria-expanded={edycja} disabled={trwa || wprowadzanieIlosci} onClick={() => { ustawEdycje(true); ustawZapisano(false); }}>✎</button>
    </div>
    {wprowadzanieIlosci && <div className="ilosc-akcje"><button type="button" disabled={trwa || konflikt !== null} onClick={() => void zatwierdzIlosc()}>Zapisz ilość</button><button type="button" disabled={trwa || konflikt !== null} onClick={anulujIlosc}>Anuluj</button></div>}
    {edycja && <form onSubmit={e => { e.preventDefault(); poprzedniFokus.current = document.activeElement as HTMLElement; void zapisz(wersja); }}>
    <label>Nazwa produktu <input ref={poleNazwy} required maxLength={80} value={nazwa} onChange={e => { ustawNazwe(e.target.value); ustawZapisano(false); }} /></label>{' '}
    <label>Ilość <input inputMode="decimal" value={ilosc} onChange={e => { ustawIlosc(e.target.value); ustawZapisano(false); }} /></label>{' '}
    <label>Jednostka <select value={jednostka} onChange={e => { const nowa = e.target.value as 'szt.' | 'kg'; ustawIlosc(iloscPoZmianieJednostki(ilosc, nowa)); ustawJednostke(nowa); ustawZapisano(false); }}><option value="szt.">szt.</option><option value="kg">kg</option></select></label>{' '}
    <div className="edycja-produktu-akcje">
      <button disabled={trwa || konflikt !== null} type="submit">Zapisz produkt</button>
      <button type="button" disabled={trwa || konflikt !== null} onClick={() => ustawPotwierdzUsuniecie(true)}>Usuń produkt</button>
      <button type="button" disabled={trwa || konflikt !== null} onClick={() => { ustawPotwierdzUsuniecie(false); ustawNazwe(zapisane.current.nazwa); ustawIlosc(zapisane.current.ilosc); ustawJednostke(zapisane.current.jednostka); ustawBlad(''); przywrocFokus.current = true; ustawEdycje(false); }}>Anuluj</button>
    </div>
    {potwierdzUsuniecie && <div ref={potwierdzenieUsuniecia} tabIndex={-1} role="alert"><p>Usunąć produkt „{zapisane.current.nazwa}” ze wspólnej listy?</p><button type="button" disabled={trwa} onClick={() => void usunProdukt()}>Potwierdź usunięcie</button>{' '}<button type="button" disabled={trwa} onClick={() => { ustawPotwierdzUsuniecie(false); poleNazwy.current?.focus({ preventScroll: true }); }}>Anuluj usuwanie</button></div>}
    </form>}
    {bladUsuwania && <div role="alert">{bladUsuwania} <button type="button" onClick={poZapisie}>Odśwież listę</button></div>}
    {blad && <div ref={komunikatBledu} tabIndex={-1} role="alert">{blad} {!edycja && <><button type="button" disabled={trwa} onClick={() => void zapisz(wersja)}>Ponów zapis</button><button type="button" disabled={trwa} onClick={() => void odswiezProdukt()}>Odśwież stan produktu</button></>}</div>}
    {zapisano && <span className="sr-only" role="status">Zapisano.</span>}
    {konflikt !== null && <div ref={komunikatKonfliktu} tabIndex={-1} role="alert">Produkt zmienił się od otwarcia. Czy chcesz nadpisać nowszą zmianę?{' '}
      <button type="button" disabled={trwa} onClick={() => void zapisz(konflikt)}>Nadpisz</button>{' '}
      <button type="button" disabled={trwa} onClick={poZapisie}>Odrzuć wpisy i wczytaj aktualną wersję</button>
    </div>}
  </li>;
}

function EdycjaKategorii({ kategoria, klient, zablokowane, poZmianie, poUsunieciu, odswiez }: { kategoria: Kategoria; klient: SupabaseClient; zablokowane: boolean; poZmianie: (id: string, nazwa: string) => void; poUsunieciu: (id: string) => void; odswiez: () => void }) {
  const [edycja, ustawEdycje] = useState(false);
  const [nazwa, ustawNazwe] = useState(kategoria.nazwa);
  const [trwa, ustawTrwa] = useState(false);
  const [blad, ustawBlad] = useState('');
  const przyciskEdycji = useRef<HTMLButtonElement>(null);
  async function zapisz(e: React.FormEvent) {
    e.preventDefault();
    if (trwa || !nazwa.trim()) return;
    ustawTrwa(true); ustawBlad('');
    try {
      const wynik = await klient.rpc('zmien_nazwe_kategorii', { kategoria_wejscie: kategoria.id, poprzednia_nazwa: kategoria.nazwa, nowa_nazwa: nazwa.trim() });
      if (wynik.error) throw wynik.error;
      if (!wynik.data) { ustawBlad('Kategoria zmieniła się lub została usunięta. Odśwież listę i sprawdź jej stan.'); return; }
      poZmianie(kategoria.id, nazwa.trim()); ustawEdycje(false); przyciskEdycji.current?.focus({ preventScroll: true });
    } catch { ustawBlad('Nie udało się potwierdzić zmiany nazwy. Sprawdź stan listy przed ponowieniem.'); }
    finally { ustawTrwa(false); }
  }
  async function usun() {
    if (trwa || zablokowane || !window.confirm(`Usunąć kategorię „${kategoria.nazwa}” wraz ze wszystkimi jej produktami ze wspólnej listy?`)) return;
    ustawTrwa(true); ustawBlad('');
    try {
      const wynik = await klient.from('kategorie').delete().eq('id', kategoria.id).eq('nazwa', kategoria.nazwa).eq('wersja_kolejnosci', kategoria.wersja_kolejnosci).select('id');
      if (wynik.error) throw wynik.error;
      if (wynik.data.length !== 1) { ustawBlad('Kategoria zmieniła się lub została usunięta. Odśwież listę i sprawdź jej stan.'); return; }
      przyciskEdycji.current?.closest('.ekran-listy')?.querySelector<HTMLInputElement>('input[data-dodaj^="kategorie-"]')?.focus({ preventScroll: true });
      poUsunieciu(kategoria.id);
    } catch { ustawBlad('Nie udało się potwierdzić usunięcia. Odśwież listę i sprawdź stan kategorii.'); }
    finally { ustawTrwa(false); }
  }
  return <><div className="kategoria-naglowek"><h3>{kategoria.nazwa}</h3><button ref={przyciskEdycji} type="button" className="secondary" disabled={zablokowane} aria-label={`Edytuj kategorię ${kategoria.nazwa}`} onClick={() => { if (!trwa) { ustawNazwe(kategoria.nazwa); ustawEdycje(true); } }}>✎</button></div>
    {edycja && <form className="edycja-kategorii" onSubmit={zapisz}><label>Nazwa kategorii <input autoFocus required maxLength={80} value={nazwa} onChange={e => ustawNazwe(e.target.value)} /></label><div className="edycja-kategorii-akcje"><button type="submit" disabled={trwa || zablokowane}>Zapisz nazwę</button><button type="button" disabled={trwa || zablokowane} onClick={() => void usun()}>Usuń kategorię</button><button type="button" disabled={trwa} onClick={() => { ustawEdycje(false); ustawBlad(''); przyciskEdycji.current?.focus({ preventScroll: true }); }}>Anuluj</button></div></form>}
    {blad && <div role="alert"><p>{blad}</p><button type="button" disabled={trwa} onClick={odswiez}>Odśwież listę</button></div>}</>;
}

export function Lista({ klient, konto, zaproszonaLista, onZmianaWidoku, onUtrataDostepu, onNazwaZmieniona, nawigacjaRef }: { klient: SupabaseClient; konto: string; zaproszonaLista?: string; onZmianaWidoku: () => void; onUtrataDostepu: () => void; onNazwaZmieniona: (nazwa: string) => void; nawigacjaRef: React.MutableRefObject<((cel: 'produkty' | 'podglad') => boolean) | null> }) {
  const [stan, ustawStan] = useState<'laduje' | 'wybor' | 'lista' | 'blad'>('laduje');
  const [wariant, ustawWariant] = useState<'wlasna' | 'przyklad'>('wlasna');
  const [wpis, ustawWpis] = useState('');
  const [kategorie, ustawKategorie] = useState<Kategoria[]>([]);
  const [listaId, ustawListeId] = useState('');
  const [wybranaLista, ustawWybranaListe] = useState(zaproszonaLista ?? '');
  const [dostepneListy, ustawDostepneListy] = useState<{ id: string; wlasciciel: string }[]>([]);
  const [sprawdzStan, ustawSprawdzStan] = useState(false);
  const [zakupy, ustawZakupy] = useState(false);
  const [kolejnosc, ustawKolejnosc] = useState(false);
  const [widok, ustawWidok] = useState<'produkty' | 'podglad' | 'udostepnianie' | 'historia'>(zaproszonaLista ? 'podglad' : 'produkty');
  const poprzedniWidok = useRef({ widok, zakupy, kolejnosc, wybranaLista });
  useEffect(() => {
    const poprzedni = poprzedniWidok.current;
    if (poprzedni.widok !== widok || poprzedni.zakupy !== zakupy || poprzedni.kolejnosc !== kolejnosc || poprzedni.wybranaLista !== wybranaLista) onZmianaWidoku();
    poprzedniWidok.current = { widok, zakupy, kolejnosc, wybranaLista };
  }, [widok, zakupy, kolejnosc, wybranaLista, onZmianaWidoku]);
  const [blokady, ustawBlokady] = useState<{ id: string; rodzaj: 'zapis' | 'uwaga' }[]>([]);
  const [blokadaZakupow, ustawBlokadeZakupow] = useState(false);
  const [blokadaKolejnosci, ustawBlokadeKolejnosci] = useState(false);
  const [czyszczenieTrwa, ustawCzyszczenieTrwa] = useState(false);
  const [komunikatCzyszczenia, ustawKomunikatCzyszczenia] = useState('');
  const [bladCzyszczenia, ustawBladCzyszczenia] = useState('');
  const [miejsceCzyszczenia, ustawMiejsceCzyszczenia] = useState<'gora' | 'dol'>('gora');
  const [generacjaCzyszczenia, ustawGeneracjeCzyszczenia] = useState(0);
  const czyszczenieWyslane = useRef(false);
  const bladCzyszczeniaRef = useRef<HTMLParagraphElement>(null);
  const obszarWidoku = useRef<HTMLElement>(null);
  const zmianyLokalne = useRef(0);
  const synchronizacjaZajeta = useRef(false);
  synchronizacjaZajeta.current = blokady.length > 0 || czyszczenieTrwa || blokadaZakupow || blokadaKolejnosci;
  const [bladSynchronizacji, ustawBladSynchronizacji] = useState(false);
  const fokusPoNawigacji = useRef(false);
  const [blad, ustawBlad] = useState('');
  const [trwa, ustawTrwa] = useState(false);
  const [wersja, ustawWersje] = useState(0);
  const onBlokada = useCallback((id: string, blokada: 'zapis' | 'uwaga' | null) => ustawBlokady(stare => {
    const pozostale = stare.filter(x => x.id !== id);
    return blokada ? [...pozostale, { id, rodzaj: blokada }] : pozostale;
  }), []);
  const poZmianie = useCallback((produkt: Produkt) => { ustawKomunikatCzyszczenia(''); ustawBladCzyszczenia(''); ustawKategorie(stare => stare.map(k => ({ ...k, produkty: k.produkty.map(p => p.id === produkt.id ? produkt : p) }))); }, []);
  useEffect(() => {
    if (stan === 'lista' && !kolejnosc && fokusPoNawigacji.current && obszarWidoku.current) {
      fokusPoNawigacji.current = false;
      obszarWidoku.current.focus();
    }
  }, [stan, widok, zakupy, kolejnosc]);
  useEffect(() => { if (stan === 'lista' && bladCzyszczenia) bladCzyszczeniaRef.current?.focus({ preventScroll: true }); }, [stan, bladCzyszczenia]);
  function poDodaniu(tabela: 'kategorie' | 'produkty', rodzic: string, dodany: Kategoria | Produkt) {
    if (tabela === 'kategorie') ustawKategorie(stare => [...stare, { ...dodany as Kategoria, produkty: [] }].sort((a, b) => a.kolejnosc - b.kolejnosc));
    else ustawKategorie(stare => stare.map(k => k.id === rodzic ? { ...k, wersja_kolejnosci: k.wersja_kolejnosci + 1, produkty: [...k.produkty, dodany as Produkt].sort((a, b) => a.kolejnosc - b.kolejnosc) } : k));
  }

  useEffect(() => {
    let aktywne = true;
    async function wczytaj() {
      ustawStan('laduje');
      try {
        const [domyslna, listy] = await Promise.all([
          klient.from('listy_domyslne').select('lista_id').eq('uzytkownik', konto).maybeSingle(),
          klient.from('listy').select('id,wlasciciel').order('id')
        ]);
        if (domyslna.error || listy.error) throw domyslna.error ?? listy.error;
        const aktualna = wybranaLista || domyslna.data?.lista_id;
        if (aktywne) ustawDostepneListy(listy.data);
        if (!aktualna || !listy.data.some(l => l.id === aktualna)) { if (aktywne) { if (wybranaLista) onUtrataDostepu(); ustawWybranaListe(''); ustawStan('wybor'); } return; }
        const wynik = await klient.from('kategorie').select('id,nazwa,kolejnosc,wersja_kolejnosci,produkty(id,nazwa,kolejnosc,wybrany,jednostka,ilosc,wersja)').eq('lista_id', aktualna).order('kolejnosc');
        if (wynik.error) throw wynik.error;
        const dane = (wynik.data as Kategoria[]).map(k => ({ ...k, produkty: k.produkty.sort((a, b) => a.kolejnosc - b.kolejnosc) }));
        if (aktywne) { ustawListeId(aktualna); ustawKategorie(dane); ustawStan('lista'); }
      } catch { if (aktywne) ustawStan('blad'); }
    }
    void wczytaj();
    return () => { aktywne = false; };
  }, [klient, konto, wersja, wybranaLista, onUtrataDostepu]);

  useEffect(() => {
    if (stan !== 'lista' || !listaId || zakupy || kolejnosc || (widok !== 'produkty' && widok !== 'podglad')) return;
    let aktywne = true, pobieranie = false;
    function edycjaTrwa() {
      const obszar = obszarWidoku.current;
      return synchronizacjaZajeta.current || czyszczenieWyslane.current || !obszar ||
        !!obszar.querySelector('.edycja-kategorii, .dodawanie[data-zapis-trwa="true"]') ||
        Array.from(obszar.querySelectorAll<HTMLInputElement>('input[data-dodaj]')).some(pole => pole.value.length > 0);
    }
    async function odswiezZmiany() {
      if (pobieranie || document.visibilityState === 'hidden') return;
      pobieranie = true;
      const generacja = zmianyLokalne.current;
      try {
        const dostep = await klient.from('listy').select('id').eq('id', listaId).maybeSingle();
        if (dostep.error) throw dostep.error;
        if (!aktywne) return;
        if (!dostep.data) {
          onUtrataDostepu();
          ustawKategorie([]); ustawWybranaListe(''); ustawZakupy(false);
          ustawBlad('Dostęp do listy został odebrany lub lista została usunięta.');
          ustawWersje(v => v + 1); return;
        }
        if (edycjaTrwa()) return;
        const wynik = await klient.from('kategorie').select('id,nazwa,kolejnosc,wersja_kolejnosci,produkty(id,nazwa,kolejnosc,wybrany,jednostka,ilosc,wersja)').eq('lista_id', listaId).order('kolejnosc');
        if (wynik.error) throw wynik.error;
        if (!aktywne || edycjaTrwa() || generacja !== zmianyLokalne.current) return;
        const dane = (wynik.data as Kategoria[]).map(k => ({ ...k, produkty: k.produkty.sort((a, b) => a.kolejnosc - b.kolejnosc) }));
        ustawKategorie(stare => JSON.stringify(stare) === JSON.stringify(dane) ? stare : dane);
        ustawBladSynchronizacji(false);
      } catch { if (aktywne) ustawBladSynchronizacji(true); }
      finally { pobieranie = false; }
    }
    const timer = window.setInterval(() => void odswiezZmiany(), 5000);
    const poPowrocie = () => { if (document.visibilityState === 'visible') void odswiezZmiany(); };
    document.addEventListener('visibilitychange', poPowrocie);
    return () => { aktywne = false; window.clearInterval(timer); document.removeEventListener('visibilitychange', poPowrocie); };
  }, [klient, stan, listaId, zakupy, kolejnosc, widok, onUtrataDostepu]);

  async function utworz(event: React.FormEvent) {
    event.preventDefault(); ustawBlad(''); ustawSprawdzStan(false);
    const wlasne = wpis.split('\n').filter(linia => linia.trim()).map(linia => {
      const czesci = linia.split(':');
      return { nazwa: czesci[0]?.trim(), produkty: (czesci[1] ?? '').split(',').map(p => p.trim()).filter(Boolean), poprawny: czesci.length === 2 };
    });
    if (wariant === 'wlasna' && (!wlasne.length || wlasne.some(k => !k.poprawny || !k.nazwa || k.nazwa.length > 80 || !k.produkty.length || k.produkty.some(p => p.length > 80)))) {
      ustawBlad('Wpisz co najmniej jedną kategorię i produkt w podanym formacie. Nazwy mogą mieć do 80 znaków.'); return;
    }
    ustawTrwa(true);
    try {
      const dane = wariant === 'przyklad' ? przyklad : wlasne.map(({ nazwa, produkty }) => ({ nazwa, produkty }));
      const { error } = await klient.rpc('utworz_liste_domyslna', { kategorie_wejscie: dane });
      if (error) throw error;
      ustawWersje(v => v + 1);
    } catch { ustawBlad('Nie udało się potwierdzić utworzenia listy. Twoje wpisy pozostały w formularzu. Sprawdź stan listy przed ponowieniem.'); ustawSprawdzStan(true); }
    finally { ustawTrwa(false); }
  }
  function przejdz(cel: 'produkty' | 'podglad' | 'zakupy') {
    if (czyszczenieTrwa || blokady.length || (zakupy && blokadaZakupow) || (kolejnosc && blokadaKolejnosci)) return false;
    if (stan !== 'lista') { if (stan === 'wybor') window.scrollTo({ top: 0 }); return stan === 'wybor'; }
    const powrotZZakupow = zakupy;
    fokusPoNawigacji.current = true;
    ustawZakupy(cel === 'zakupy'); ustawKolejnosc(false);
    if (cel !== 'zakupy') ustawWidok(cel);
    if (kolejnosc || (powrotZZakupow && cel !== 'zakupy')) ustawWersje(v => v + 1);
    window.scrollTo({ top: 0 });
    return true;
  }
  nawigacjaRef.current = przejdz;
  if (stan === 'laduje') return <p>Wczytywanie listy…</p>;
  if (stan === 'blad') return <><p role="alert">Nie udało się wczytać listy.</p><button onClick={() => ustawWersje(v => v + 1)}>Spróbuj ponownie</button></>;
  if (stan === 'wybor') return <section><h2>Rozpocznij listę</h2>
    {dostepneListy.length > 0 && <p><label>Otwórz dostępną listę <select value="" onChange={e => ustawWybranaListe(e.target.value)}><option value="">Wybierz listę</option>{dostepneListy.map((l, i) => <option key={l.id} value={l.id}>{l.wlasciciel === konto ? `Moja lista ${i + 1}` : `Lista współdzielona ${i + 1}`}</option>)}</select></label><br />Numery oznaczają bieżącą kolejność i mogą się zmienić.</p>}
    <form onSubmit={utworz}>
    <fieldset><legend>Wybierz sposób rozpoczęcia</legend>
      <label><input type="radio" name="wariant" checked={wariant === 'wlasna'} onChange={() => ustawWariant('wlasna')} /> Własna lista</label>{' '}
      <label><input type="radio" name="wariant" checked={wariant === 'przyklad'} onChange={() => ustawWariant('przyklad')} /> Lista przykładowa</label>
    </fieldset>
    {wariant === 'wlasna' && <p><label htmlFor="wlasna-lista">Kategorie i produkty: jeden wiersz na kategorię, np. „Pieczywo: chleb, bułki”</label><br /><textarea id="wlasna-lista" rows={5} value={wpis} onChange={e => ustawWpis(e.target.value)} /></p>}
    {blad && <p role="alert">{blad}</p>}
    {sprawdzStan && <button type="button" disabled={trwa} onClick={() => { ustawSprawdzStan(false); ustawBlad(''); ustawWersje(v => v + 1); }}>Sprawdź stan listy</button>}{' '}
    <button type="submit" disabled={trwa}>Utwórz listę</button>
  </form></section>;
  const wybrane = kategorie.flatMap(k => k.produkty).filter(p => p.wybrany).length;
  async function wyczyscListe(miejsce: 'gora' | 'dol') {
    if (czyszczenieWyslane.current) return;
    ustawMiejsceCzyszczenia(miejsce);
    if (!wybrane) { ustawBladCzyszczenia(''); ustawKomunikatCzyszczenia('Nie ma zaznaczonych produktów.'); return; }
    if (blokady.length) { ustawBladCzyszczenia('Zakończ edycję lub sprawdź zapis produktu przed wyczyszczeniem listy.'); return; }
    if (!window.confirm('Odznaczyć wszystkie produkty na wspólnej liście? Ich oznaczenia w koszykach uczestników również zostaną usunięte.')) return;
    const oczekiwane = kategorie.flatMap(k => k.produkty).filter(p => p.wybrany).map(p => ({ id: p.id, wersja: p.wersja }));
    czyszczenieWyslane.current = true; ustawCzyszczenieTrwa(true); ustawKomunikatCzyszczenia(''); ustawBladCzyszczenia('');
    try {
      const wynik = await klient.rpc('wyczysc_wybor_listy', { wybrana_lista: listaId, oczekiwane });
      if (wynik.error) throw wynik.error;
      if (wynik.data !== true) { ustawBladCzyszczenia('Lista zmieniła się od ostatniego odczytu. Sprawdź aktualny wybór przed ponowieniem.'); ustawWersje(v => v + 1); return; }
      ustawKategorie(stare => stare.map(k => ({ ...k, produkty: k.produkty.map(p => p.wybrany ? { ...p, wybrany: false, wersja: p.wersja + 1 } : p) })));
      ustawGeneracjeCzyszczenia(v => v + 1); ustawKomunikatCzyszczenia('Lista została wyczyszczona.');
    } catch { ustawBladCzyszczenia('Nie udało się potwierdzić czyszczenia. Sprawdź aktualny stan listy.'); ustawWersje(v => v + 1); }
    finally { czyszczenieWyslane.current = false; ustawCzyszczenieTrwa(false); }
  }
  const trwaZapisProduktu = blokady.some(b => b.rodzaj === 'zapis');
  const wymagaUwagi = blokady.some(b => b.rodzaj === 'uwaga');
  if (kolejnosc) return <Kolejnosc klient={klient} listaId={listaId} wybrane={wybrane} przejdz={przejdz} onBlokada={ustawBlokadeKolejnosci} wroc={() => { ustawKolejnosc(false); ustawWersje(v => v + 1); }} />;
  return <><section className="ekran-listy" ref={obszarWidoku} onClickCapture={() => { zmianyLokalne.current++; }} onInputCapture={() => { zmianyLokalne.current++; }} tabIndex={-1} aria-label={zakupy ? 'Zakupy' : widok === 'produkty' ? 'Wybór produktów' : widok === 'podglad' ? 'Lista zakupów' : widok === 'historia' ? 'Historia' : 'Udostępnianie'}>
    {bladSynchronizacji && !zakupy && (widok === 'produkty' || widok === 'podglad') && <p role="status">Nie udało się odświeżyć listy. Zmiany innych osób mogą być chwilowo niewidoczne.</p>}
    {zakupy ? <Zakupy klient={klient} listaId={listaId} onBlokada={ustawBlokadeZakupow} wroc={() => przejdz('podglad')} /> : widok === 'udostepnianie' ? <><Udostepnianie key={`dostep-${listaId}`} klient={klient} listaId={listaId} konto={konto} onNazwaZmieniona={onNazwaZmieniona} /><button className="secondary pelny" type="button" onClick={() => przejdz('podglad')}>Wróć do listy</button></> : widok === 'historia' ? <><Historia key={`historia-${listaId}`} klient={klient} listaId={listaId} otworzKopie={id => { fokusPoNawigacji.current = true; ustawWybranaListe(id); ustawWidok('produkty'); }} /><button className="secondary pelny" type="button" onClick={() => przejdz('produkty')}>Wróć do produktów</button></> : widok === 'podglad' ? <><p className="eyebrow">Wszystko w jednym miejscu</p><h2>Lista zakupów</h2><p className="intro">Sprawdź, co chcesz kupić.</p>{wybrane === 0 && <p>Nie wybrano żadnych produktów.</p>}{kategorie.filter(k => k.produkty.some(p => p.wybrany)).map(k => <section className="kategoria podglad" key={k.id}><h3>{k.nazwa}</h3><ul>{k.produkty.filter(p => p.wybrany).map(p => <li key={p.id}><span>{p.nazwa}</span><strong>{String(p.ilosc).replace('.', ',')} {p.jednostka}</strong></li>)}</ul></section>)}
      <button className="primary pelny" disabled={!wybrane} type="button" onClick={() => przejdz('zakupy')}>Przechodzę do zakupów</button>
      <button className="secondary pelny" type="button" onClick={() => przejdz('produkty')}>Chcesz coś dodać?</button>
      <button className="secondary pelny" type="button" onClick={() => { fokusPoNawigacji.current = true; ustawWidok('udostepnianie'); window.scrollTo({ top: 0 }); }}>Udostępnij listę zakupów</button>
      <button className="tekstowy" type="button" onClick={() => { fokusPoNawigacji.current = true; ustawWidok('historia'); }}>Zapisz listę</button>
    </> : <><p className="eyebrow">Przygotuj się na zakupy</p><h2>Co chcesz kupić?</h2><p className="intro">Wybierz produkty, ustaw ilości i miej wszystko pod kontrolą.</p>
    <div className="overview"><div className="ring" aria-hidden="true">{wybrane}</div><div><small>Twoja lista</small><h3>Wybrane produkty</h3><p>{wybrane ? `Wybrane produkty: ${wybrane}` : 'Dodaj produkty, aby zacząć.'}</p></div></div>
    {dostepneListy.length > 1 && <p><label>Otwarta lista <select value={listaId} disabled={czyszczenieTrwa} onChange={e => ustawWybranaListe(e.target.value)}>{dostepneListy.map((l, i) => <option key={l.id} value={l.id}>{l.wlasciciel === konto ? `Moja lista ${i + 1}` : `Lista współdzielona ${i + 1}`}</option>)}</select></label><br />Numery oznaczają bieżącą kolejność i mogą się zmienić.</p>}
    <div className="listowe-ustawienia"><details className="ustawienia-listy"><summary>Ustawienia listy</summary><button type="button" disabled={blokady.length > 0 || czyszczenieTrwa} onClick={async () => {
      ustawBlad('');
      try {
        const { error } = await klient.from('listy_domyslne').upsert({ uzytkownik: konto, lista_id: listaId });
        if (error) throw error;
        ustawBlad('Lista domyślna została zapisana.');
      } catch { ustawBlad('Nie udało się ustawić listy domyślnej. Spróbuj ponownie.'); }
    }}>Ustaw jako domyślną</button>
    {blad && <p role="status">{blad}</p>}
    <button type="button" disabled={blokady.length > 0 || czyszczenieTrwa} onClick={() => ustawKolejnosc(true)}>Zmień kolejność</button><button type="button" disabled={blokady.length > 0 || czyszczenieTrwa} onClick={() => ustawWidok('historia')}>Historia list</button></details>
    <button className="wyczysc-skrot" type="button" aria-disabled={czyszczenieTrwa} onClick={() => void wyczyscListe('gora')}><span aria-hidden="true">▸</span> Wyczyść listę</button></div>
    {miejsceCzyszczenia === 'gora' && <>{bladCzyszczenia && <p ref={bladCzyszczeniaRef} tabIndex={-1} role="alert">{bladCzyszczenia}</p>}{komunikatCzyszczenia && <p role="status">{komunikatCzyszczenia}</p>}</>}{czyszczenieTrwa && <p role="status">Czyszczenie listy…</p>}
    <h3 className="tytul-produktow">Wybierz produkty</h3>{kategorie.length === 0 && <p>Lista jest pusta.</p>}
    <div inert={czyszczenieTrwa}>{kategorie.map(k => <section className="kategoria" key={k.id}><EdycjaKategorii kategoria={k} klient={klient} zablokowane={blokady.length > 0} poZmianie={(id, nazwa) => ustawKategorie(stare => stare.map(kat => kat.id === id ? { ...kat, nazwa } : kat))} poUsunieciu={id => ustawKategorie(stare => stare.filter(kat => kat.id !== id))} odswiez={() => ustawWersje(v => v + 1)} /><ul>{k.produkty.map(p => <Wiersz key={`${p.id}-${generacjaCzyszczenia}`} produkt={p} klient={klient} poZapisie={() => ustawWersje(v => v + 1)} poZmianie={poZmianie} poUsunieciu={id => ustawKategorie(stare => stare.map(kat => kat.id === k.id ? { ...kat, wersja_kolejnosci: kat.wersja_kolejnosci + 1, produkty: kat.produkty.filter(produkt => produkt.id !== id) } : kat))} onBlokada={onBlokada} />)}</ul><Dodaj klient={klient} tabela="produkty" rodzic={k.id} poZapisie={poDodaniu} /></section>)}
    <Dodaj klient={klient} tabela="kategorie" rodzic={listaId} poZapisie={poDodaniu} /></div>
    <button className="primary pelny" type="button" disabled={!wybrane || blokady.length > 0 || czyszczenieTrwa} onClick={() => przejdz('podglad')}>Pokaż listę zakupów</button>
    <button className="secondary pelny" type="button" aria-disabled={!wybrane || czyszczenieTrwa} onClick={() => void wyczyscListe('dol')}>Wyczyść listę</button>
    {miejsceCzyszczenia === 'dol' && <>{bladCzyszczenia && <p ref={bladCzyszczeniaRef} tabIndex={-1} role="alert">{bladCzyszczenia}</p>}{komunikatCzyszczenia && <p role="status">{komunikatCzyszczenia}</p>}</>}</>}
  </section><nav className="bottom-nav" data-zapis-trwa={trwaZapisProduktu && !wymagaUwagi || undefined} aria-label="Nawigacja główna">
    <button type="button" aria-current={!zakupy && widok === 'produkty' ? 'page' : undefined} disabled={czyszczenieTrwa || wymagaUwagi || (zakupy && blokadaZakupow)} aria-disabled={trwaZapisProduktu || undefined} onClick={() => przejdz('produkty')}><span aria-hidden="true">▦</span>Produkty</button>
    <button type="button" aria-current={!zakupy && widok === 'podglad' ? 'page' : undefined} disabled={czyszczenieTrwa || wymagaUwagi || (zakupy && blokadaZakupow)} aria-disabled={trwaZapisProduktu || undefined} onClick={() => przejdz('podglad')}><span aria-hidden="true">☷</span>Moja lista</button>
    <button type="button" aria-current={zakupy ? 'page' : undefined} disabled={czyszczenieTrwa || !wybrane || wymagaUwagi || (zakupy && blokadaZakupow)} aria-disabled={trwaZapisProduktu || undefined} onClick={() => przejdz('zakupy')}><span aria-hidden="true">✓</span>Zakupy</button>
  </nav></>;
}
