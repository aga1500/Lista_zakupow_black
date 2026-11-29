import React, { useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

type Produkt = { id: string; nazwa: string; kolejnosc: number };
type Kategoria = { id: string; nazwa: string; kolejnosc: number; wersja_kolejnosci: number; produkty: Produkt[] };
type Ruch = { rodzaj: 'kategorie' | 'produkty'; kategoriaId?: string; ids: string[]; wersja: number };

function przestaw<T extends { id: string }>(elementy: T[], z: number, na: number): T[] {
  const wynik = [...elementy];
  const [element] = wynik.splice(z, 1);
  wynik.splice(na, 0, element);
  return wynik;
}

export function Kolejnosc({ klient, listaId, wroc }: { klient: SupabaseClient; listaId: string; wroc: () => void }) {
  const [kategorie, ustawKategorie] = useState<Kategoria[]>([]);
  const [wersjaListy, ustawWersjeListy] = useState(0);
  const [ladowanie, ustawLadowanie] = useState(true);
  const [trwa, ustawTrwa] = useState(false);
  const [blad, ustawBlad] = useState('');
  const [komunikat, ustawKomunikat] = useState('');
  const [ruch, ustawRuch] = useState<Ruch | null>(null);
  const [konflikt, ustawKonflikt] = useState<number | null>(null);
  const [zmienionyZakres, ustawZmienionyZakres] = useState(false);
  const [odswiezenie, ustawOdswiezenie] = useState(0);
  const przeciagany = useRef<{ rodzaj: 'kategorie' | 'produkty'; id: string; kategoriaId?: string } | null>(null);
  const naglowek = useRef<HTMLHeadingElement | null>(null);
  const przywrocFokus = useRef(false);

  useEffect(() => {
    let aktywne = true;
    async function pobierz() {
      ustawLadowanie(true); ustawBlad('');
      try {
        const [lista, wynik] = await Promise.all([
          klient.from('listy').select('wersja_kolejnosci').eq('id', listaId).single(),
          klient.from('kategorie').select('id,nazwa,kolejnosc,wersja_kolejnosci,produkty(id,nazwa,kolejnosc)').eq('lista_id', listaId).order('kolejnosc').order('id')
        ]);
        if (lista.error || wynik.error) throw lista.error ?? wynik.error;
        if (aktywne) {
          ustawWersjeListy(lista.data.wersja_kolejnosci);
          ustawKategorie((wynik.data as Kategoria[]).map(k => ({ ...k, produkty: k.produkty.sort((a, b) => a.kolejnosc - b.kolejnosc || a.id.localeCompare(b.id)) })));
        }
      } catch { if (aktywne) ustawBlad('Nie udało się wczytać kolejności. Spróbuj ponownie.'); }
      finally { if (aktywne) ustawLadowanie(false); }
    }
    void pobierz(); return () => { aktywne = false; };
  }, [klient, listaId, odswiezenie]);

  async function zapisz(zamiar: Ruch, wersja: number) {
    ustawRuch(zamiar); ustawTrwa(true); ustawBlad(''); ustawKomunikat(''); ustawZmienionyZakres(false);
    try {
      const wynik = zamiar.rodzaj === 'kategorie'
        ? await klient.rpc('ustaw_kolejnosc_kategorii', { wybrana_lista: listaId, oczekiwana_wersja: wersja, kolejnosc_id: zamiar.ids })
        : await klient.rpc('ustaw_kolejnosc_produktow', { wybrana_kategoria: zamiar.kategoriaId, oczekiwana_wersja: wersja, kolejnosc_id: zamiar.ids });
      if (wynik.error || !wynik.data) throw wynik.error ?? new Error();
      if (wynik.data.status === 'konflikt') { ustawKonflikt(wynik.data.wersja); return; }
      if (wynik.data.status === 'zmieniony_zakres') { ustawZmienionyZakres(true); return; }
      if (wynik.data.status !== 'zapisano') throw new Error();
      const pozycje = new Map(zamiar.ids.map((id, i) => [id, i]));
      if (zamiar.rodzaj === 'kategorie') {
        ustawKategorie(stare => [...stare].sort((a, b) => pozycje.get(a.id)! - pozycje.get(b.id)!));
        ustawWersjeListy(wynik.data.wersja);
      } else {
        ustawKategorie(stare => stare.map(k => k.id === zamiar.kategoriaId ? { ...k, wersja_kolejnosci: wynik.data.wersja, produkty: [...k.produkty].sort((a, b) => pozycje.get(a.id)! - pozycje.get(b.id)!) } : k));
      }
      ustawRuch(null); ustawKonflikt(null); ustawKomunikat('Kolejność została zapisana.');
    } catch { ustawBlad('Nie udało się potwierdzić zapisu kolejności. Odśwież stan lub ponów zapis.'); }
    finally {
      ustawTrwa(false);
      if (przywrocFokus.current && document.activeElement === document.body) naglowek.current?.focus();
      przywrocFokus.current = false;
    }
  }
  function wykonaj(rodzaj: Ruch['rodzaj'], id: string, cel: string, kategoriaId?: string, klawiatura = false) {
    if (trwa || ruch) return;
    const kategoria = kategorie.find(k => k.id === kategoriaId);
    const elementy = rodzaj === 'kategorie' ? kategorie : kategoria?.produkty ?? [];
    const z = elementy.findIndex(x => x.id === id), na = elementy.findIndex(x => x.id === cel);
    if (z < 0 || na < 0 || z === na) return;
    const ids = przestaw(elementy, z, na).map(x => x.id);
    const zamiar: Ruch = { rodzaj, kategoriaId, ids, wersja: rodzaj === 'kategorie' ? wersjaListy : kategoria!.wersja_kolejnosci };
    przywrocFokus.current = klawiatura;
    void zapisz(zamiar, zamiar.wersja);
  }
  function uchwyt(rodzaj: Ruch['rodzaj'], id: string, nazwa: string, kategoriaId?: string) {
    return <button type="button" disabled={trwa || ruch !== null} aria-label={`Przeciągnij ${nazwa}`} style={{ touchAction: 'none' }}
      onPointerDown={e => { przeciagany.current = { rodzaj, id, kategoriaId }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerUp={e => {
        const start = przeciagany.current; przeciagany.current = null;
        if (!start) return;
        const cel = document.elementFromPoint(e.clientX, e.clientY);
        const atrybut = rodzaj === 'kategorie' ? 'data-kategoria' : 'data-produkt';
        const element = cel?.closest(`[${atrybut}]`);
        const celId = element?.getAttribute(atrybut);
        if (celId) wykonaj(rodzaj, id, celId, kategoriaId);
      }} onPointerCancel={() => { przeciagany.current = null; }}>Przeciągnij</button>;
  }
  const zablokowane = trwa || ruch !== null;
  return <section className="kolejnosc"><h2 ref={naglowek} tabIndex={-1}>Kolejność kategorii i produktów</h2>
    <p>Przeciągnij uchwyt albo użyj przycisków „W górę” i „W dół”.</p>
    {ladowanie ? <p>Wczytywanie kolejności…</p> : <ol>{kategorie.map((k, i) => <li key={k.id} data-kategoria={k.id}>
      <h3>{k.nazwa}</h3>{uchwyt('kategorie', k.id, `kategorię ${k.nazwa}`)}{' '}
      <button type="button" aria-label={`Przesuń kategorię ${k.nazwa} w górę`} disabled={zablokowane || i === 0} onClick={e => wykonaj('kategorie', k.id, kategorie[i - 1].id, undefined, e.detail === 0)}>W górę</button>{' '}
      <button type="button" aria-label={`Przesuń kategorię ${k.nazwa} w dół`} disabled={zablokowane || i === kategorie.length - 1} onClick={e => wykonaj('kategorie', k.id, kategorie[i + 1].id, undefined, e.detail === 0)}>W dół</button>
      <ol>{k.produkty.map((p, j) => <li key={p.id} data-produkt={p.id}>
        {p.nazwa} {uchwyt('produkty', p.id, `produkt ${p.nazwa}`, k.id)}{' '}
        <button type="button" aria-label={`Przesuń produkt ${p.nazwa} w górę`} disabled={zablokowane || j === 0} onClick={e => wykonaj('produkty', p.id, k.produkty[j - 1].id, k.id, e.detail === 0)}>W górę</button>{' '}
        <button type="button" aria-label={`Przesuń produkt ${p.nazwa} w dół`} disabled={zablokowane || j === k.produkty.length - 1} onClick={e => wykonaj('produkty', p.id, k.produkty[j + 1].id, k.id, e.detail === 0)}>W dół</button>
      </li>)}</ol>
    </li>)}</ol>}
    {blad && <p role="alert">{blad}</p>}{komunikat && <p role="status">{komunikat}</p>}
    {konflikt !== null && ruch && <div role="alert"><p>Kolejność zmieniła się od ostatniego odczytu. Czy chcesz nadpisać nowszą kolejność?</p>
      <button type="button" disabled={trwa} onClick={e => { przywrocFokus.current = e.detail === 0; void zapisz(ruch, konflikt); }}>Nadpisz kolejność</button>{' '}
      <button type="button" disabled={trwa} onClick={() => { ustawRuch(null); ustawKonflikt(null); ustawOdswiezenie(v => v + 1); }}>Odrzuć i odśwież</button>
    </div>}
    {zmienionyZakres && <p role="alert">Lista elementów się zmieniła. Odśwież kolejność i wykonaj ruch ponownie.</p>}
    {ruch && konflikt === null && <p>
      {!zmienionyZakres && <button type="button" disabled={trwa} onClick={e => { przywrocFokus.current = e.detail === 0; void zapisz(ruch, ruch.wersja); }}>Ponów zapis</button>}{' '}
      <button type="button" disabled={trwa} onClick={() => { ustawRuch(null); ustawZmienionyZakres(false); ustawOdswiezenie(v => v + 1); }}>Odrzuć i odśwież</button>
    </p>}
    {!ruch && blad && <button type="button" onClick={() => ustawOdswiezenie(v => v + 1)}>Spróbuj ponownie</button>}
    <button type="button" disabled={trwa || ruch !== null} onClick={wroc}>Wróć do listy</button>
  </section>;
}
