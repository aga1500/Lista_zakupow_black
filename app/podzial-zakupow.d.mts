type WybranyProdukt = { wybrany: boolean; w_koszyku: boolean };
type Kategoria<P extends WybranyProdukt> = { produkty: P[] };
export function podzielZakupy<P extends WybranyProdukt, K extends Kategoria<P>>(kategorie: K[]): {
  wszystkie: K[];
  brakujace: K[];
  wKoszyku: K[];
};
