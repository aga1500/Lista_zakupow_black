import React, { useEffect, useState } from 'react';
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
      const { data, error } = await klient.rpc('zapisz_kopie_historii', { wybrana_lista: listaId, potwierdz_najstarsza: najstarsza ?? null });
      if (error || !data) throw error ?? new Error();
      if (data.status === 'limit') { ustawLimit(data.najstarsza); return; }
      if (data.status !== 'zapisano') throw new Error();
      ustawLimit(null); ustawKomunikat('Lista została zapisana w historii.'); ustawWersje(v => v + 1);
    } catch { ustawBlad('Nie udało się potwierdzić zapisu listy w historii. Odśwież historię i sprawdź jej stan przed ponowieniem.'); }
    finally { ustawTrwa(false); }
  }
  async function wczytaj() {
    if (!doWczytania) return;
    ustawTrwa(true); ustawBlad(''); ustawBladWczytania(false); ustawKomunikat('');
    try {
      const { data, error } = await klient.rpc('wczytaj_historie', { historia_id: doWczytania });
      if (error || !data) throw error ?? new Error();
      ustawDoWczytania(null); otworzKopie(data);
    } catch { ustawBladWczytania(true); ustawBlad('Nie udało się potwierdzić wczytania. Prywatna kopia mogła powstać. Odśwież stronę i sprawdź dostępne listy przed ponowieniem.'); }
    finally { ustawTrwa(false); }
  }
  return <section><h2>Historia</h2>
    <button type="button" disabled={trwa || limit !== null} onClick={() => void zapisz()}>Zapisz listę w historii</button>
    {limit && <div role="alert"><p>Twój limit zapisanych list się skończył. Zapisanie aktualnej listy spowoduje usunięcie najstarszej listy</p>
      <button type="button" disabled={trwa} onClick={() => void zapisz(limit)}>Potwierdź zastąpienie</button>{' '}
      <button type="button" disabled={trwa} onClick={() => ustawLimit(null)}>Anuluj</button>
    </div>}
    {wpisy.length === 0 ? <p>Historia jest pusta.</p> : <ul>{wpisy.map(wpis => <li key={wpis.id}>{wpis.rodzaj === 'ostatnia' ? 'Ostatnia lista' : 'Zapisana lista'} — {nazwa(wpis)}{' '}
      <button type="button" disabled={trwa} onClick={() => ustawDoWczytania(wpis.id)}>Wczytaj</button>
    </li>)}</ul>}
    {doWczytania && <div role="alert"><p>Wczytanie utworzy prywatną kopię listy. Obecna lista pozostałych uczestników pozostanie bez zmian.</p>
      <button type="button" disabled={trwa} onClick={() => void wczytaj()}>Utwórz prywatną kopię</button>{' '}
      <button type="button" disabled={trwa} onClick={() => ustawDoWczytania(null)}>Anuluj</button>
    </div>}
    {blad && <p role="alert">{blad} <button type="button" disabled={trwa} onClick={() => { if (bladWczytania) window.location.reload(); else { ustawBlad(''); ustawWersje(v => v + 1); } }}>{bladWczytania ? 'Odśwież stronę' : 'Odśwież historię'}</button></p>}
    {komunikat && <p role="status">{komunikat}</p>}
  </section>;
}
