import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { podzielZakupy } from './podzial-zakupow.mjs';

type Produkt = { id: string; nazwa: string; ilosc: number; jednostka: string; wybrany: boolean; w_koszyku: boolean; wersja: number; kolejnosc: number };
type Kategoria = { id: string; nazwa: string; produkty: Produkt[] };

function Pozycja({ produkt, klient, poZapisie, onNiezapisane, onTrwajace, blokada }: { produkt: Produkt; klient: SupabaseClient; poZapisie: (id: string, stan: boolean, wersja: number) => void; onNiezapisane: (id: string, stan: boolean) => void; onTrwajace: (id: string, stan: boolean) => void; blokada: boolean }) {
  const [wybor, ustawWybor] = useState(produkt.w_koszyku);
  const [trwa, ustawTrwa] = useState(false);
  const [blad, ustawBlad] = useState('');
  const [konflikt, ustawKonflikt] = useState<number | null>(null);

  async function zapisz(nowyStan: boolean, wersja: number) {
    ustawWybor(nowyStan); ustawTrwa(true); ustawBlad(''); onNiezapisane(produkt.id, true); onTrwajace(produkt.id, true);
    try {
      const { data, error } = await klient.rpc('ustaw_koszyk', { produkt_id: produkt.id, oczekiwana_wersja: wersja, nowy_stan: nowyStan });
      if (error) throw error;
      if (!data) {
        const aktualny = await klient.from('produkty').select('wersja,wybrany').eq('id', produkt.id).maybeSingle();
        if (aktualny.error || !aktualny.data || !aktualny.data.wybrany) throw new Error();
        ustawKonflikt(aktualny.data.wersja);
        return;
      }
      ustawKonflikt(null);
      poZapisie(produkt.id, nowyStan, wersja + 1);
      onNiezapisane(produkt.id, false);
    } catch { ustawBlad('Nie udało się potwierdzić zapisu stanu koszyka. Spróbuj ponownie lub odśwież listę.'); }
    finally { ustawTrwa(false); onTrwajace(produkt.id, false); }
  }
  return <li>
    <label><input data-produkt-koszyka={produkt.id} type="checkbox" checked={wybor} aria-disabled={trwa || blokada || konflikt !== null} onChange={e => { if (trwa || blokada || konflikt !== null) return; void zapisz(e.target.checked, produkt.wersja); }} />
      <span>{produkt.nazwa}</span><strong>{String(produkt.ilosc).replace('.', ',')} {produkt.jednostka}</strong></label>
    {blad && <div role="alert">{blad} <button type="button" disabled={trwa} onClick={() => void zapisz(wybor, produkt.wersja)}>Ponów zapis</button></div>}
    {konflikt !== null && <div role="alert">Produkt zmienił się od ostatniego odczytu. Czy zapisać wybrane oznaczenie koszyka?{' '}
      <button type="button" disabled={trwa} onClick={() => void zapisz(wybor, konflikt)}>Zapisz oznaczenie</button>{' '}
      <button type="button" disabled={trwa} onClick={() => { ustawKonflikt(null); ustawBlad('Odśwież listę, aby wczytać aktualny stan.'); }}>Anuluj</button>
    </div>}
  </li>;
}

export function Zakupy({ klient, listaId, wroc, onBlokada }: { klient: SupabaseClient; listaId: string; wroc: () => void; onBlokada: (blokada: boolean) => void }) {
  const [kategorie, ustawKategorie] = useState<Kategoria[]>([]);
  const [stan, ustawStan] = useState<'laduje' | 'gotowe' | 'blad'>('laduje');
  const [sprawdzone, ustawSprawdzone] = useState(false);
  const [liczbaSprawdzen, ustawLiczbeSprawdzen] = useState(0);
  const naglowekBrakow = useRef<HTMLHeadingElement>(null);
  const [wersja, ustawWersje] = useState(0);
  const [niezapisane, ustawNiezapisane] = useState<string[]>([]);
  const [trwajace, ustawTrwajace] = useState<string[]>([]);
  const [potwierdzenie, ustawPotwierdzenie] = useState(false);
  const [konczenie, ustawKonczenie] = useState(false);
  const [zakonczone, ustawZakonczone] = useState(false);
  const [bladKonczenia, ustawBladKonczenia] = useState('');
  const [stanProby, ustawStanProby] = useState<'sprawdzanie' | 'brak' | 'oczekuje' | 'blad'>('sprawdzanie');
  const obszarZakupow = useRef<HTMLElement>(null);
  const pozycjaPoZmianie = useRef<{ nastepny: HTMLInputElement; gora: number; przewiniecie: number; fokus: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!liczbaSprawdzen || !sprawdzone || !naglowekBrakow.current) return;
    naglowekBrakow.current.focus({ preventScroll: true });
    naglowekBrakow.current.scrollIntoView({ block: 'start' });
  }, [liczbaSprawdzen, sprawdzone]);
  useLayoutEffect(() => {
    const pozycja = pozycjaPoZmianie.current;
    pozycjaPoZmianie.current = null;
    if (!pozycja || !pozycja.nastepny.isConnected) return;
    if (Math.abs(window.scrollY - pozycja.przewiniecie) < 3) window.scrollBy(0, pozycja.nastepny.getBoundingClientRect().top - pozycja.gora);
    if (pozycja.fokus && document.activeElement === document.body) pozycja.nastepny.focus({ preventScroll: true });
  }, [kategorie]);
  useEffect(() => { onBlokada(trwajace.length > 0 || niezapisane.length > 0 || konczenie); return () => onBlokada(false); }, [trwajace.length, niezapisane.length, konczenie, onBlokada]);
  useEffect(() => {
    let aktywne = true;
    async function sprawdzProbe() {
      try {
        const sesja = await klient.auth.getSession();
        if (sesja.error || !sesja.data.session) throw sesja.error ?? new Error();
        const klucz = `zakonczenie-zakupow:${sesja.data.session.user.id}:${listaId}`;
        const oczekuje = Boolean(sessionStorage.getItem(klucz));
        if (aktywne) ustawStanProby(oczekuje ? 'oczekuje' : 'brak');
      } catch { if (aktywne) ustawStanProby('blad'); }
    }
    void sprawdzProbe();
    return () => { aktywne = false; };
  }, [klient, listaId]);
  useEffect(() => {
    let aktywne = true;
    async function wczytaj() {
      ustawStan('laduje');
      try {
        const wynik = await klient.from('kategorie').select('id,nazwa,produkty(id,nazwa,ilosc,jednostka,wybrany,wersja,kolejnosc)').eq('lista_id', listaId).order('kolejnosc');
        if (wynik.error) throw wynik.error;
        const dane = wynik.data as Kategoria[];
        const ids = dane.flatMap(k => k.produkty.filter(p => p.wybrany).map(p => p.id));
        const koszyk = ids.length ? await klient.from('osobiste_koszyki').select('produkt_id').in('produkt_id', ids) : { data: [], error: null };
        if (koszyk.error) throw koszyk.error;
        const oznaczone = new Set((koszyk.data ?? []).map(o => o.produkt_id));
        if (aktywne) { ustawKategorie(dane.map(k => ({ ...k, produkty: k.produkty.filter(p => p.wybrany).map(p => ({ ...p, w_koszyku: oznaczone.has(p.id) })).sort((a, b) => a.kolejnosc - b.kolejnosc) }))); ustawStan('gotowe'); }
      } catch { if (aktywne) ustawStan('blad'); }
    }
    void wczytaj();
    return () => { aktywne = false; };
  }, [klient, listaId, wersja]);

  function poZapisie(id: string, stanKoszyka: boolean, nowaWersja: number) {
    if (sprawdzone && obszarZakupow.current) {
      const elementy = Array.from(obszarZakupow.current.querySelectorAll<HTMLInputElement>('input[data-produkt-koszyka]'));
      const indeks = elementy.findIndex(element => element.dataset.produktKoszyka === id);
      const obecny = elementy[indeks];
      const nastepny = elementy[indeks + 1] ?? elementy[indeks - 1];
      if (obecny && nastepny) pozycjaPoZmianie.current = { nastepny, gora: nastepny.getBoundingClientRect().top, przewiniecie: window.scrollY, fokus: document.activeElement === obecny };
    }
    ustawKategorie(wszystkie => wszystkie.map(k => ({ ...k, produkty: k.produkty.map(p => p.id === id ? { ...p, w_koszyku: stanKoszyka, wersja: nowaWersja } : p) })));
  }
  function onNiezapisane(id: string, aktywny: boolean) {
    ustawNiezapisane(stare => aktywny ? (stare.includes(id) ? stare : [...stare, id]) : stare.filter(element => element !== id));
  }
  function onTrwajace(id: string, aktywny: boolean) {
    ustawTrwajace(stare => aktywny ? (stare.includes(id) ? stare : [...stare, id]) : stare.filter(element => element !== id));
  }
  async function zakoncz(potwierdzBraki: boolean) {
    ustawKonczenie(true); ustawBladKonczenia('');
    try {
      const sesja = await klient.auth.getSession();
      if (sesja.error || !sesja.data.session) throw sesja.error ?? new Error();
      const klucz = `zakonczenie-zakupow:${sesja.data.session.user.id}:${listaId}`;
      let operacja = sessionStorage.getItem(klucz);
      if (!operacja) { operacja = crypto.randomUUID(); sessionStorage.setItem(klucz, operacja); }
      const { data, error } = await klient.rpc('zakoncz_zakupy', { wybrana_lista: listaId, operacja_wejscie: operacja, potwierdz_braki: potwierdzBraki });
      if (error || !data) throw error ?? new Error();
      if (data.status === 'braki') { sessionStorage.removeItem(klucz); ustawStanProby('brak'); ustawPotwierdzenie(true); return; }
      if (data.status === 'zastapiono') { sessionStorage.removeItem(klucz); ustawStanProby('brak'); ustawPotwierdzenie(false); ustawBladKonczenia('Poprzednie zakończenie zapisano, ale od tego czasu zapisano nowsze zakupy. Sprawdź historię.'); return; }
      if (data.status !== 'zakonczono') throw new Error();
      sessionStorage.removeItem(klucz);
      ustawStanProby('brak');
      ustawPotwierdzenie(false); ustawZakonczone(true);
    } catch { ustawStanProby('oczekuje'); ustawPotwierdzenie(false); ustawBladKonczenia('Nie udało się potwierdzić zakończenia zakupów. Sprawdź stan listy i historii przed ponowieniem.'); }
    finally { ustawKonczenie(false); }
  }
  const grupy = podzielZakupy(kategorie) as { wszystkie: Kategoria[]; brakujace: Kategoria[]; wKoszyku: Kategoria[] };
  function pokaz(dane: Kategoria[]) {
    return dane.map(k => <section className="kategoria koszyk-kategoria" key={k.id}><h3>{k.nazwa}</h3><ul>{k.produkty.map(p => <Pozycja key={p.id} produkt={p} klient={klient} poZapisie={poZapisie} onNiezapisane={onNiezapisane} onTrwajace={onTrwajace} blokada={konczenie || zakonczone || stanProby !== 'brak'} />)}</ul></section>);
  }
  return <section ref={obszarZakupow}><h2>Zakupy</h2>
    {stanProby === 'sprawdzanie' && <p>Sprawdzanie poprzedniego zakończenia…</p>}
    {stanProby === 'blad' && <p role="alert">Nie można sprawdzić poprzedniego zakończenia. Odśwież stronę i spróbuj ponownie.</p>}
    {stanProby === 'oczekuje' && !zakonczone && <div role="alert"><p>Poprzednie zakończenie nie zostało potwierdzone. Sprawdź historię przed dalszymi zakupami. Ponowienie może zakończyć poprzednią próbę.</p>
      <button type="button" disabled={konczenie} onClick={() => void zakoncz(false)}>Ponów poprzednie zakończenie</button>{' '}
      <button type="button" disabled={konczenie} onClick={async () => {
        try {
          const sesja = await klient.auth.getSession();
          if (sesja.error || !sesja.data.session) throw sesja.error ?? new Error();
          sessionStorage.removeItem(`zakonczenie-zakupow:${sesja.data.session.user.id}:${listaId}`);
          ustawStanProby('brak'); ustawBladKonczenia(''); ustawWersje(v => v + 1);
        } catch { ustawBladKonczenia('Nie można rozpocząć nowych zakupów. Spróbuj ponownie.'); }
      }}>Sprawdziłem stan — rozpocznij nowe zakupy</button>
      <p>Nowe zakończenie może powtórzyć wcześniejszą operację, jeśli nadal jest wykonywana.</p>
    </div>}
    {stan === 'laduje' && <p>Wczytywanie zakupów…</p>}
    {stan === 'blad' && <><p role="alert">Nie udało się wczytać zakupów.</p><button onClick={() => ustawWersje(v => v + 1)}>Spróbuj ponownie</button></>}
    {stan === 'gotowe' && !zakonczone && <>
      {grupy.wszystkie.length === 0 ? <p>Nie wybrano żadnych produktów.</p> : sprawdzone ? <>
        <section className="brakujace" aria-label="Brakujące produkty"><h3 ref={naglowekBrakow} tabIndex={-1}>Brakujące produkty</h3>
          {grupy.brakujace.length ? pokaz(grupy.brakujace) : <p>Nie ma brakujących produktów.</p>}
        </section>
        <section aria-label="Produkty w koszyku"><h3>Produkty w koszyku</h3>{pokaz(grupy.wKoszyku)}</section>
      </> : pokaz(grupy.wszystkie)}
      <button className="primary pelny" type="button" disabled={grupy.wszystkie.length === 0} onClick={() => { ustawSprawdzone(true); ustawLiczbeSprawdzen(liczba => liczba + 1); }}>Sprawdź, czego brakuje</button>
      <button className="secondary pelny" type="button" disabled={trwajace.length > 0 || konczenie} onClick={() => { ustawNiezapisane([]); ustawWersje(v => v + 1); }}>Odśwież listę</button>
      {niezapisane.length > 0 && <p role="alert">Najpierw zapisz lub odśwież niepotwierdzone oznaczenia koszyka.</p>}
      <button className="secondary pelny" type="button" disabled={konczenie || stanProby !== 'brak' || niezapisane.length > 0 || grupy.wszystkie.length === 0} onClick={() => {
        if (grupy.brakujace.length) ustawPotwierdzenie(true); else void zakoncz(false);
      }}>Zakończ zakupy</button>
      {potwierdzenie && <div role="alert"><p>Nie wszystkie wybrane produkty są w koszyku. Czy zakończyć zakupy z brakami?</p>
        <button type="button" disabled={konczenie || niezapisane.length > 0} onClick={() => void zakoncz(true)}>Zakończ z brakami</button>{' '}
        <button type="button" disabled={konczenie} onClick={() => ustawPotwierdzenie(false)}>Anuluj</button>
      </div>}
      {bladKonczenia && <p role="alert">{bladKonczenia}</p>}
    </>}
    {zakonczone && <p role="status">Zakupy zakończone. Ostatnia lista została zapisana.</p>}
    <button className="powrot-do-listy pelny" type="button" disabled={trwajace.length > 0 || niezapisane.length > 0 || konczenie} onClick={wroc}>Wróć do listy</button>
  </section>;
}
