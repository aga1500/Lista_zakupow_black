// Nie przeliczamy jednostek: zmieniamy tylko ilość niedopuszczalną dla sztuk.
export function iloscPoZmianieJednostki(ilosc, jednostka) {
  const liczba = Number(ilosc.replace(',', '.'));
  if (jednostka === 'szt.' && (!Number.isInteger(liczba) || liczba < 1 || liczba > 999)) return '1';
  return ilosc;
}
