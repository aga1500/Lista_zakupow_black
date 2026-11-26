export function podzielZakupy(kategorie) {
  const wybierz = (warunek) => kategorie.map(kategoria => ({
    ...kategoria,
    produkty: kategoria.produkty.filter(produkt => produkt.wybrany && warunek(produkt))
  })).filter(kategoria => kategoria.produkty.length > 0);
  return {
    wszystkie: wybierz(() => true),
    brakujace: wybierz(produkt => !produkt.w_koszyku),
    wKoszyku: wybierz(produkt => produkt.w_koszyku)
  };
}
