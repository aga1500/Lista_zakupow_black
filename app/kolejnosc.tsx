import React, { useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

type Produkt = { id: string; nazwa: string; kolejnosc: number };
type Kategoria = { id: string; nazwa: string; kolejnosc: number; wersja_kolejnosci: number; produkty: Produkt[] };
type Ruch = { rodzaj: 'kategorie' | 'produkty'; kategoriaId?: string; ids: string[]; wersja: number; przenoszonyId: string };

function przestaw<T extends { id: string }>(elementy: T[], z: number, na: number): T[] {
  const wynik = [...elementy];
  const [element] = wynik.splice(z, 1);
  wynik.splice(na, 0, element);
  return wynik;
}

export function Kolejnosc({ klient, listaId, wybrane, przejdz, onBlokada, wroc }: { klient: SupabaseClient; listaId: string; wybrane: number; przejdz: (cel: 'produkty' | 'podglad' | 'zakupy') => void; onBlokada: (blokada: boolean) => void; wroc: () => void }) {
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
  const przeciagany = useRef<{ id: string; x: number; y: number; przesunieto: boolean; dx: number; dy: number; szerokosc: number; dotyk: boolean; gotowy: boolean; touchId?: number } | null>(null);
  const licznikPrzytrzymania = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [przeciaganie, ustawPrzeciaganie] = useState<{ id: string; cel: string | null; po: boolean; nazwa: string; lewo: number; gora: number; szerokosc: number } | null>(null);
  const [dotkniety, ustawDotkniety] = useState<string | null>(null);
  const [poPrzeniesieniu, ustawPoPrzeniesieniu] = useState<string | null>(null);
  const licznikPodswietlenia = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [menu, ustawMenu] = useState<string | null>(null);
  const przewijanie = useRef<ReturnType<typeof setInterval> | null>(null);
  const pozycjaPalca = useRef({ x: 0, y: 0 });
  const widokPrzenoszony = useRef<HTMLDivElement>(null);
  const naglowek = useRef<HTMLHeadingElement | null>(null);
  const przywrocFokus = useRef(false);
  useEffect(() => { naglowek.current?.focus({ preventScroll: true }); }, []);
  function zatrzymajPrzewijanie() { if (przewijanie.current !== null) clearInterval(przewijanie.current); przewijanie.current = null; }
  function zatrzymajPrzytrzymanie() { if (licznikPrzytrzymania.current !== null) clearTimeout(licznikPrzytrzymania.current); licznikPrzytrzymania.current = null; }
  useEffect(() => {
    function zablokujScroll(event: TouchEvent) { if (przeciagany.current?.dotyk && przeciagany.current.gotowy && event.cancelable) event.preventDefault(); }
    window.addEventListener('touchmove', zablokujScroll, { passive: false });
    return () => { window.removeEventListener('touchmove', zablokujScroll); zatrzymajPrzewijanie(); zatrzymajPrzytrzymanie(); if (licznikPodswietlenia.current !== null) clearTimeout(licznikPodswietlenia.current); };
  }, []);
  const trwaPrzeciaganie = przeciaganie !== null;
  useEffect(() => { onBlokada(trwa || ruch !== null || trwaPrzeciaganie); return () => onBlokada(false); }, [trwa, ruch, trwaPrzeciaganie, onBlokada]);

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
      if (licznikPodswietlenia.current !== null) clearTimeout(licznikPodswietlenia.current);
      ustawPoPrzeniesieniu(zamiar.przenoszonyId);
      licznikPodswietlenia.current = setTimeout(() => { ustawPoPrzeniesieniu(null); licznikPodswietlenia.current = null; }, 1000);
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
    const zamiar: Ruch = { rodzaj, kategoriaId, ids, wersja: rodzaj === 'kategorie' ? wersjaListy : kategoria!.wersja_kolejnosci, przenoszonyId: id };
    przywrocFokus.current = klawiatura;
    void zapisz(zamiar, zamiar.wersja);
  }
  function wiersz(rodzaj: Ruch['rodzaj'], id: string, nazwa: string, kategoriaId?: string) {
    function znajdzCel(x: number, y: number) {
      const granicaMenu = document.querySelector('.bottom-nav')?.getBoundingClientRect().top ?? window.innerHeight;
      const cel = document.elementFromPoint(x, Math.min(y, granicaMenu - 2));
      const element = cel?.closest(rodzaj === 'kategorie' ? '[data-kategoria]' : '[data-produkt]');
      if (rodzaj === 'produkty' && element?.closest('[data-kategoria]')?.getAttribute('data-kategoria') !== kategoriaId) return null;
      return element?.getAttribute(rodzaj === 'kategorie' ? 'data-kategoria' : 'data-produkt') ?? null;
    }
    function przesun(x: number, y: number) {
        const start = przeciagany.current;
        if (!start || start.id !== id) return;
        if (!start.gotowy) {
          if (Math.hypot(x - start.x, y - start.y) >= 8) { zatrzymajPrzytrzymanie(); przeciagany.current = null; }
          return;
        }
        if (!start.przesunieto && Math.hypot(x - start.x, y - start.y) < 8) return;
        start.przesunieto = true; ustawMenu(null);
        pozycjaPalca.current = { x, y };
        if (przewijanie.current === null) przewijanie.current = setInterval(() => {
          const granicaMenu = document.querySelector('.bottom-nav')?.getBoundingClientRect().top ?? window.innerHeight;
          const { x, y } = pozycjaPalca.current;
          if (y < 80) window.scrollBy(0, -12);
          else if (y > granicaMenu - 50) window.scrollBy(0, 12);
          else return;
          const elementy = rodzaj === 'kategorie' ? kategorie : kategorie.find(k => k.id === kategoriaId)?.produkty ?? [];
          const cel = znajdzCel(x, y), z = elementy.findIndex(item => item.id === id), na = elementy.findIndex(item => item.id === cel);
          const nowyCel = na >= 0 && na !== z ? cel : null, po = na > z;
          ustawPrzeciaganie(stare => stare && (stare.cel !== nowyCel || stare.po !== po) ? { ...stare, cel: nowyCel, po } : stare);
        }, 35);
        const cel = znajdzCel(x, y);
        const elementy = rodzaj === 'kategorie' ? kategorie : kategorie.find(k => k.id === kategoriaId)?.produkty ?? [];
        const z = elementy.findIndex(x => x.id === id), na = elementy.findIndex(x => x.id === cel);
        const lewo = x - start.dx, gora = y - start.dy;
        if (widokPrzenoszony.current) widokPrzenoszony.current.style.transform = `translate3d(${lewo}px, ${gora}px, 0)`;
        const nowyCel = na >= 0 && na !== z ? cel : null, po = na > z;
        ustawPrzeciaganie(stare => !stare ? { id, cel: nowyCel, po, nazwa, lewo, gora, szerokosc: start.szerokosc } : stare.cel !== nowyCel || stare.po !== po ? { ...stare, cel: nowyCel, po } : stare);
    }
    function zakoncz(x: number, y: number) {
        const start = przeciagany.current; przeciagany.current = null;
        ustawPrzeciaganie(null); ustawDotkniety(null); zatrzymajPrzewijanie(); zatrzymajPrzytrzymanie();
        if (!start) return;
        if (!start.przesunieto) { if (!start.dotyk || !start.gotowy) ustawMenu(stare => stare === id ? null : id); return; }
        const celId = znajdzCel(x, y);
        if (celId) wykonaj(rodzaj, id, celId, kategoriaId);
    }
    function anuluj() { przeciagany.current = null; ustawPrzeciaganie(null); ustawDotkniety(null); zatrzymajPrzewijanie(); zatrzymajPrzytrzymanie(); }
    return <div className={`kolejnosc-wiersz${rodzaj === 'kategorie' ? ' kolejnosc-kategoria' : ''}`} data-podswietlony={dotkniety === id || poPrzeniesieniu === id || undefined} data-przeciagany={przeciaganie?.id === id || undefined} data-cel={przeciaganie?.cel === id ? (przeciaganie.po ? 'po' : 'przed') : undefined}
      onPointerDown={e => { if (e.pointerType === 'touch' || e.button !== 0 || trwa || ruch) return; ustawDotkniety(id); const rect = e.currentTarget.getBoundingClientRect(); przeciagany.current = { id, x: e.clientX, y: e.clientY, przesunieto: false, dx: e.clientX - rect.left, dy: e.clientY - rect.top, szerokosc: rect.width, dotyk: false, gotowy: true }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={e => { if (e.pointerType !== 'touch') przesun(e.clientX, e.clientY); }}
      onPointerUp={e => { if (e.pointerType !== 'touch') zakoncz(e.clientX, e.clientY); }}
      onPointerCancel={e => { if (e.pointerType !== 'touch') anuluj(); }}
      onTouchStart={e => {
        if (trwa || ruch || e.touches.length !== 1) return;
        const palec = e.touches[0], rect = e.currentTarget.getBoundingClientRect();
        przeciagany.current = { id, x: palec.clientX, y: palec.clientY, przesunieto: false, dx: palec.clientX - rect.left, dy: palec.clientY - rect.top, szerokosc: rect.width, dotyk: true, gotowy: false, touchId: palec.identifier };
        zatrzymajPrzytrzymanie();
        licznikPrzytrzymania.current = setTimeout(() => { if (przeciagany.current?.id === id && przeciagany.current.dotyk) { przeciagany.current.gotowy = true; ustawDotkniety(id); ustawMenu(null); } licznikPrzytrzymania.current = null; }, 500);
      }}
      onTouchMove={e => { const start = przeciagany.current; if (!start?.dotyk || start.id !== id) return; const palec = Array.from(e.touches).find(t => t.identifier === start.touchId); if (palec) przesun(palec.clientX, palec.clientY); }}
      onTouchEnd={e => { const start = przeciagany.current; if (!start?.dotyk || start.id !== id) return; const palec = Array.from(e.changedTouches).find(t => t.identifier === start.touchId); if (palec) zakoncz(palec.clientX, palec.clientY); }}
      onTouchCancel={anuluj}>
      {rodzaj === 'kategorie' ? <h3>{nazwa}</h3> : <span>{nazwa}</span>}
      <button className="uchwyt-kolejnosci" type="button" disabled={trwa || ruch !== null} aria-label={`Przenieś ${rodzaj === 'kategorie' ? 'kategorię' : 'produkt'} ${nazwa}: przeciągnij lub wybierz pozycję`} aria-expanded={menu === id} onClick={e => { if (e.detail === 0) ustawMenu(stare => stare === id ? null : id); }}><span aria-hidden="true">☰</span></button>
    </div>;
  }
  const zablokowane = trwa || ruch !== null;
  return <><section className="kolejnosc"><h2 ref={naglowek} tabIndex={-1}>Kolejność kategorii i produktów</h2>
    <p>Przytrzymaj pozycję, a gdy się podświetli, przeciągnij ją w wybrane miejsce. Możesz też nacisnąć ☰ i wybrać jej pozycję.</p>
    {ladowanie ? <p>Wczytywanie kolejności…</p> : <ol>{kategorie.map((k, i) => <li key={k.id} data-kategoria={k.id}>
      {wiersz('kategorie', k.id, k.nazwa)}
      {menu === k.id && <label className="kolejnosc-opcje">Pozycja kategorii {k.nazwa}<select value={i} disabled={zablokowane} onChange={e => { const cel = kategorie[Number(e.target.value)]; if (cel) { ustawMenu(null); wykonaj('kategorie', k.id, cel.id, undefined, true); } }}>{kategorie.map((kat, index) => <option key={kat.id} value={index}>{index + 1}</option>)}</select></label>}
      <ol>{k.produkty.map((p, j) => <li key={p.id} data-produkt={p.id}>
        {wiersz('produkty', p.id, p.nazwa, k.id)}
        {menu === p.id && <label className="kolejnosc-opcje">Pozycja produktu {p.nazwa}<select value={j} disabled={zablokowane} onChange={e => { const cel = k.produkty[Number(e.target.value)]; if (cel) { ustawMenu(null); wykonaj('produkty', p.id, cel.id, k.id, true); } }}>{k.produkty.map((produkt, index) => <option key={produkt.id} value={index}>{index + 1}</option>)}</select></label>}
      </li>)}</ol>
    </li>)}</ol>}
    {blad && <p role="alert">{blad}</p>}{komunikat && <p role="status">{komunikat}</p>}
    {konflikt !== null && ruch && <div role="alert"><p>Kolejność zmieniła się od ostatniego odczytu. Czy chcesz nadpisać nowszą kolejność?</p>
      <button type="button" disabled={trwa} onClick={e => { przywrocFokus.current = e.detail === 0; void zapisz(ruch, konflikt); }}>Nadpisz kolejność</button>{' '}
      <button type="button" disabled={trwa} onClick={() => { naglowek.current?.focus({ preventScroll: true }); ustawRuch(null); ustawKonflikt(null); ustawOdswiezenie(v => v + 1); }}>Odrzuć i odśwież</button>
    </div>}
    {zmienionyZakres && <p role="alert">Lista elementów się zmieniła. Odśwież kolejność i wykonaj ruch ponownie.</p>}
    {ruch && konflikt === null && <p>
      {!zmienionyZakres && <button type="button" disabled={trwa} onClick={e => { przywrocFokus.current = e.detail === 0; void zapisz(ruch, ruch.wersja); }}>Ponów zapis</button>}{' '}
      <button type="button" disabled={trwa} onClick={() => { naglowek.current?.focus({ preventScroll: true }); ustawRuch(null); ustawZmienionyZakres(false); ustawOdswiezenie(v => v + 1); }}>Odrzuć i odśwież</button>
    </p>}
    {!ruch && blad && <button type="button" onClick={() => ustawOdswiezenie(v => v + 1)}>Spróbuj ponownie</button>}
    <button type="button" disabled={trwa || ruch !== null} onClick={wroc}>Wróć do listy</button>
  </section>{przeciaganie && <div ref={widokPrzenoszony} className="kolejnosc-przenoszony" aria-hidden="true" style={{ left: 0, top: 0, transform: `translate3d(${przeciaganie.lewo}px, ${przeciaganie.gora}px, 0)`, width: przeciaganie.szerokosc }}>{przeciaganie.nazwa}<span>☰</span></div>}<nav className="bottom-nav" aria-label="Nawigacja główna">
    <button type="button" disabled={zablokowane} onClick={() => przejdz('produkty')}><span aria-hidden="true">▦</span>Produkty</button>
    <button type="button" disabled={zablokowane} onClick={() => przejdz('podglad')}><span aria-hidden="true">☷</span>Moja lista</button>
    <button type="button" disabled={zablokowane || !wybrane} onClick={() => przejdz('zakupy')}><span aria-hidden="true">✓</span>Zakupy</button>
  </nav></>;
}
