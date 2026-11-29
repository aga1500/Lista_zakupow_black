import React, { useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

type Wpis = { id: string; rodzaj: 'ostatnia' | 'zapisana'; dzien: string; numer: number; utworzono: string };
function nazwa(wpis: Wpis) {
  const [rok, miesiac, dzien] = wpis.dzien.split('-');
  return `${dzien}.${miesiac}.${rok.slice(-2)}-${String(wpis.numer).padStart(2, '0')}`;
}

export function Historia({ klient, listaId, otworzKopie }: { klient: SupabaseClient; listaId: string; otworzKopie: (id: string) => void }) {
  const [wpisy, ustawWpisy] = useState<Wpis[]>([]);
  const [blad, ustawBlad] = useState('');
  const [bladWczytania, ustawBladWczytania] = useState(false);
  const [komunikat, ustawKomunikat] = useState('');
  const [trwa, ustawTrwa] = useState(false);
  const [limit, ustawLimit] = useState<string | null>(null);
  const [doWczytania, ustawDoWczytania] = useState<string | null>(null);
  const przyciskWczytania = useRef<HTMLButtonElement | null>(null);
  const przyciskZapisu = useRef<HTMLButtonElement | null>(null);
  const [wersja, ustawWersje] = useState(0);
  useEffect(() => {
    let aktywne = true;
    async function pobierz() {
      const { data, error } = await klient.from('historia_list').select('id,rodzaj,dzien,numer,utworzono').eq('lista_id', listaId).order('utworzono', { ascending: false });
      if (!aktywne) return;
      if (error) { ustawBlad('Nie udało się wczytać historii. Spróbuj ponownie.'); return; }
      ustawWpisy(data as Wpis[]);
    }
    void pobierz();
    return () => { aktywne = false; };
  }, [klient, listaId, wersja]);
  async function zapisz(najstarsza?: string) {
    ustawTrwa(true); ustawBlad(''); ustawBladWczytania(false); ustawKomunikat('');
    try {
      const sesja = await klient.auth.getSession();
      if (sesja.error || !sesja.data.session) throw sesja.error ?? new Error();
      const klucz = `zapis-historii:${sesja.data.session.user.id}:${listaId}`;
      let operacja = sessionStorage.getItem(klucz);
      if (!operacja) { operacja = crypto.randomUUID(); sessionStorage.setItem(klucz, operacja); }
      const { data, error } = await klient.rpc('zapisz_kopie_historii', { wybrana_lista: listaId, operacja_wejscie: operacja, potwierdz_najstarsza: najstarsza ?? null });
      if (error || !data) throw error ?? new Error();
      if (data.status === 'limit') { ustawLimit(data.najstarsza); return; }
      if (data.status === 'usunieto') { sessionStorage.removeItem(klucz); ustawLimit(null); ustawBlad('Poprzednio zapisana kopia nie jest już dostępna. Odśwież historię przed nowym zapisem.'); return; }
      if (data.status !== 'zapisano') throw new Error();
      sessionStorage.removeItem(klucz);
      ustawLimit(null); ustawKomunikat('Lista została zapisana w historii.'); ustawWersje(v => v + 1);
    } catch { ustawBlad('Nie udało się potwierdzić zapisu listy w historii. Odśwież historię i sprawdź jej stan przed ponowieniem.'); }
    finally { ustawTrwa(false); if (najstarsza) przyciskZapisu.current?.focus(); }
  }
  async function wczytaj() {
    if (!doWczytania) return;
    ustawTrwa(true); ustawBlad(''); ustawBladWczytania(false); ustawKomunikat('');
    try {
      const sesja = await klient.auth.getSession();
      if (sesja.error || !sesja.data.session) throw sesja.error ?? new Error();
      const klucz = `wczytanie-historii:${sesja.data.session.user.id}:${doWczytania}`;
      let operacja = sessionStorage.getItem(klucz);
      if (!operacja) { operacja = crypto.randomUUID(); sessionStorage.setItem(klucz, operacja); }
      const { data, error } = await klient.rpc('wczytaj_historie', { historia_id: doWczytania, operacja_wejscie: operacja });
      if (error || !data) throw error ?? new Error();
      sessionStorage.removeItem(klucz);
      ustawDoWczytania(null); otworzKopie(data);
    } catch { ustawBladWczytania(true); ustawBlad('Nie udało się potwierdzić wczytania. Możesz ponowić tę samą próbę, aby otworzyć kopię.'); }
    finally { ustawTrwa(false); }
  }
  return <section className="panel"><h2>Historia</h2>
    <button ref={przyciskZapisu} type="button" aria-disabled={trwa || limit !== null} onClick={() => { if (!trwa && limit === null) void zapisz(); }}>Zapisz listę w historii</button>
    {limit && <div role="alert"><p>Twój limit zapisanych list się skończył. Zapisanie aktualnej listy spowoduje usunięcie najstarszej listy</p>
      <button type="button" disabled={trwa} onClick={() => void zapisz(limit)}>Potwierdź zastąpienie</button>{' '}
      <button type="button" disabled={trwa} onClick={() => { ustawLimit(null); przyciskZapisu.current?.focus(); }}>Anuluj</button>
    </div>}
    {wpisy.length === 0 ? <p>Historia jest pusta.</p> : <ul>{wpisy.map(wpis => <li key={wpis.id}>{wpis.rodzaj === 'ostatnia' ? 'Ostatnia lista' : 'Zapisana lista'} — {nazwa(wpis)}{' '}
      <button type="button" aria-label={`Wczytaj ${wpis.rodzaj === 'ostatnia' ? 'ostatnią listę' : 'zapisaną listę'} ${nazwa(wpis)}`} disabled={trwa} onClick={event => { przyciskWczytania.current = event.currentTarget; ustawDoWczytania(wpis.id); }}>Wczytaj</button>
    </li>)}</ul>}
    {doWczytania && <div role="alert"><p>Wczytanie utworzy prywatną kopię listy. Obecna lista pozostałych uczestników pozostanie bez zmian.</p>
      <button type="button" disabled={trwa} onClick={() => void wczytaj()}>Utwórz prywatną kopię</button>{' '}
      <button type="button" disabled={trwa} onClick={() => { ustawDoWczytania(null); przyciskWczytania.current?.focus(); }}>Anuluj</button>
    </div>}
    {blad && <p role="alert">{blad} <button type="button" disabled={trwa} onClick={() => { if (bladWczytania) window.location.reload(); else { ustawBlad(''); ustawWersje(v => v + 1); przyciskZapisu.current?.focus(); } }}>{bladWczytania ? 'Odśwież stronę' : 'Odśwież historię'}</button></p>}
    {komunikat && <p role="status">{komunikat}</p>}
  </section>;
}
