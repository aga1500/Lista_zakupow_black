const KLUCZ = 'moje-zakupy:zaproszenie-oauth';
const CZAS = 30 * 60 * 1000;
const poprawny = kod => typeof kod === 'string' && /^[a-f0-9]{64}$/.test(kod);

export function adresPowrotuOAuth(baza, origin) {
  return new URL(baza, origin).href;
}
export function opcjeGoogle(baza, origin) {
  return { redirectTo: adresPowrotuOAuth(baza, origin), queryParams: { prompt: 'select_account' } };
}

export function usunZaproszenieOAuth(pamiec) {
  try { pamiec?.removeItem(KLUCZ); } catch { /* pamięć może być niedostępna */ }
}
export function zachowajZaproszenieOAuth(pamiec, kod, teraz = Date.now()) {
  if (!pamiec || !poprawny(kod)) return false;
  try { pamiec.setItem(KLUCZ, JSON.stringify({ kod, czas: teraz })); return true; } catch { return false; }
}
export function pobierzZaproszenieOAuth(pamiec, teraz = Date.now()) {
  try {
    const wpis = JSON.parse(pamiec?.getItem(KLUCZ) ?? 'null');
    if (wpis && poprawny(wpis.kod) && Number.isFinite(wpis.czas) && teraz >= wpis.czas && teraz - wpis.czas <= CZAS) return wpis.kod;
    usunZaproszenieOAuth(pamiec); return null;
  } catch { usunZaproszenieOAuth(pamiec); return null; }
}
