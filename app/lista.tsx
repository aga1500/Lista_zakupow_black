import React, { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Zakupy } from './zakupy';
import { Udostepnianie } from './udostepnianie';
import { Historia } from './historia';
import { Kolejnosc } from './kolejnosc';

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
type Kategoria = { id: string; nazwa: string; kolejnosc: number; produkty: Produkt[] };

function Dodaj({ klient, tabela, rodzic, poZapisie }: { klient: SupabaseClient; tabela: 'kategorie' | 'produkty'; rodzic: string; poZapisie: () => void }) {
  const [nazwa, ustawNazwe] = useState('');
  const [blad, ustawBlad] = useState('');
  const [trwa, ustawTrwa] = useState(false);
  const etykieta = tabela === 'kategorie' ? 'kategorię' : 'produkt';
  async function dodaj(event: React.FormEvent) {
    event.preventDefault(); ustawBlad('');
    if (!nazwa.trim()) { ustawBlad('Wpisz nazwę.'); return; }
    ustawTrwa(true);
    try {
      const { error } = tabela === 'kategorie'
        ? await klient.from('kategorie').insert({ lista_id: rodzic, nazwa: nazwa.trim() })
        : await klient.from('produkty').insert({ kategoria_id: rodzic, nazwa: nazwa.trim() });
      if (error) throw error;
      ustawNazwe(''); poZapisie();
    } catch { ustawBlad('Nie udało się zapisać. Spróbuj ponownie.'); }
    finally { ustawTrwa(false); }
  }
  return <form className="dodawanie" onSubmit={dodaj} noValidate>
    <label>Nowa nazwa <input value={nazwa} maxLength={80} onChange={e => ustawNazwe(e.target.value)} /></label>{' '}
    <button type="submit" disabled={trwa}>Dodaj {etykieta}</button>
    {blad && <span role="alert"> {blad}</span>}
  </form>;
}

function Wiersz({ produkt, klient, poZapisie }: { produkt: Produkt; klient: SupabaseClient; poZapisie: () => void }) {
  const [nazwa, ustawNazwe] = useState(produkt.nazwa);
  const [wybrany, ustawWybrany] = useState(produkt.wybrany);
  const [ilosc, ustawIlosc] = useState(String(produkt.ilosc));
  const [jednostka, ustawJednostke] = useState(produkt.jednostka);
  const [wersja, ustawWersje] = useState(produkt.wersja);
  const [konflikt, ustawKonflikt] = useState<number | null>(null);
  const [blad, ustawBlad] = useState('');
  const [trwa, ustawTrwa] = useState(false);
  const [zapisano, ustawZapisano] = useState(false);
  async function zapisz(wersjaZapisu: number) {
    ustawTrwa(true); ustawBlad(''); ustawZapisano(false);
    try {
      const liczba = Number(ilosc.replace(',', '.'));
      if (!nazwa.trim() || !ilosc.trim() || !Number.isFinite(liczba) || (jednostka === 'szt.' ? !Number.isInteger(liczba) || liczba < 1 || liczba > 999 : liczba < 0.01 || liczba > 999.99 || !/^\d+(?:[.,]\d{1,2})?$/.test(ilosc.trim()))) {
        ustawBlad('Podaj nazwę i poprawną ilość: 1–999 szt. lub 0,01–999,99 kg.'); return;
      }
      const { data, error } = await klient.rpc('zapisz_produkt', { produkt_id: produkt.id, oczekiwana_wersja: wersjaZapisu, nowa_nazwa: nazwa.trim(), nowy_wybor: wybrany, nowa_jednostka: jednostka, nowa_ilosc: liczba });
      if (error) throw error;
      if (!data) {
        const aktualny = await klient.from('produkty').select('wersja').eq('id', produkt.id).maybeSingle();
        if (aktualny.error || !aktualny.data) throw new Error();
        ustawKonflikt(aktualny.data.wersja); return;
      }
      ustawWersje(wersjaZapisu + 1); ustawKonflikt(null); ustawZapisano(true);
    } catch { ustawBlad('Nie udało się potwierdzić zapisu produktu. Spróbuj ponownie; jeśli produkt się zmienił, wybierzesz, co zrobić.'); }
    finally { ustawTrwa(false); }
  }
  return <li className="produkt"><form onSubmit={e => { e.preventDefault(); void zapisz(wersja); }}>
    <label>Nazwa produktu <input required maxLength={80} value={nazwa} onChange={e => { ustawNazwe(e.target.value); ustawZapisano(false); }} /></label>{' '}
    <label><input type="checkbox" checked={wybrany} onChange={e => { ustawWybrany(e.target.checked); ustawZapisano(false); }} /> Wybrany</label>{' '}
    <label>Ilość <input inputMode="decimal" value={ilosc} onChange={e => { ustawIlosc(e.target.value); ustawZapisano(false); }} /></label>{' '}
    <label>Jednostka <select value={jednostka} onChange={e => { ustawJednostke(e.target.value as 'szt.' | 'kg'); ustawZapisano(false); }}><option value="szt.">szt.</option><option value="kg">kg</option></select></label>{' '}
    <button disabled={trwa || konflikt !== null} type="submit">Zapisz produkt</button>
    {blad && <span role="alert"> {blad}</span>}
    {zapisano && <span role="status"> Zapisano.</span>}
    {konflikt !== null && <div role="alert">Produkt zmienił się od otwarcia. Czy chcesz nadpisać nowszą zmianę?{' '}
      <button type="button" disabled={trwa} onClick={() => void zapisz(konflikt)}>Nadpisz</button>{' '}
      <button type="button" disabled={trwa} onClick={poZapisie}>Odrzuć wpisy i wczytaj aktualną wersję</button>
    </div>}
  </form></li>;
}

export function Lista({ klient, konto, zaproszonaLista }: { klient: SupabaseClient; konto: string; zaproszonaLista?: string }) {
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
  const [blad, ustawBlad] = useState('');
  const [trwa, ustawTrwa] = useState(false);
  const [wersja, ustawWersje] = useState(0);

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
        if (!aktualna || !listy.data.some(l => l.id === aktualna)) { if (aktywne) { ustawWybranaListe(''); ustawStan('wybor'); } return; }
        const wynik = await klient.from('kategorie').select('id,nazwa,kolejnosc,produkty(id,nazwa,kolejnosc,wybrany,jednostka,ilosc,wersja)').eq('lista_id', aktualna).order('kolejnosc');
        if (wynik.error) throw wynik.error;
        const dane = (wynik.data as Kategoria[]).map(k => ({ ...k, produkty: k.produkty.sort((a, b) => a.kolejnosc - b.kolejnosc) }));
        if (aktywne) { ustawListeId(aktualna); ustawKategorie(dane); ustawStan('lista'); }
      } catch { if (aktywne) ustawStan('blad'); }
    }
    void wczytaj();
    return () => { aktywne = false; };
  }, [klient, konto, wersja, wybranaLista]);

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
  if (zakupy) return <Zakupy klient={klient} listaId={listaId} wroc={() => { ustawZakupy(false); ustawWersje(v => v + 1); }} />;
  if (kolejnosc) return <Kolejnosc klient={klient} listaId={listaId} wroc={() => { ustawKolejnosc(false); ustawWersje(v => v + 1); }} />;
  return <section><h2>Lista zakupów</h2>{kategorie.length === 0 && <p>Lista jest pusta.</p>}
    {dostepneListy.length > 1 && <p><label>Otwarta lista <select value={listaId} onChange={e => ustawWybranaListe(e.target.value)}>{dostepneListy.map((l, i) => <option key={l.id} value={l.id}>{l.wlasciciel === konto ? `Moja lista ${i + 1}` : `Lista współdzielona ${i + 1}`}</option>)}</select></label><br />Numery oznaczają bieżącą kolejność i mogą się zmienić.</p>}
    <button type="button" onClick={async () => {
      ustawBlad('');
      try {
        const { error } = await klient.from('listy_domyslne').upsert({ uzytkownik: konto, lista_id: listaId });
        if (error) throw error;
        ustawBlad('Lista domyślna została zapisana.');
      } catch { ustawBlad('Nie udało się ustawić listy domyślnej. Spróbuj ponownie.'); }
    }}>Ustaw jako domyślną</button>
    {blad && <p role="status">{blad}</p>}
    <button className="primary" type="button" onClick={() => ustawZakupy(true)}>Przejdź do zakupów</button>
    <button type="button" onClick={() => ustawKolejnosc(true)}>Zmień kolejność</button>
    <Dodaj klient={klient} tabela="kategorie" rodzic={listaId} poZapisie={() => ustawWersje(v => v + 1)} />
    {kategorie.map(k => <section className="kategoria" key={k.id}><h3>{k.nazwa}</h3><ul>{k.produkty.map(p => <Wiersz key={p.id} produkt={p} klient={klient} poZapisie={() => ustawWersje(v => v + 1)} />)}</ul><Dodaj klient={klient} tabela="produkty" rodzic={k.id} poZapisie={() => ustawWersje(v => v + 1)} /></section>)}
    <Historia key={`historia-${listaId}`} klient={klient} listaId={listaId} otworzKopie={id => ustawWybranaListe(id)} />
    <Udostepnianie key={`dostep-${listaId}`} klient={klient} listaId={listaId} konto={konto} />
  </section>;
}
