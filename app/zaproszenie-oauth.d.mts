export function usunZaproszenieOAuth(pamiec: Storage | null): void;
export function zachowajZaproszenieOAuth(pamiec: Storage | null, kod: string, teraz?: number): boolean;
export function pobierzZaproszenieOAuth(pamiec: Storage | null, teraz?: number): string | null;
export function adresPowrotuOAuth(baza: string, origin: string): string;
export function opcjeGoogle(baza: string, origin: string): { redirectTo: string; queryParams: { prompt: string } };
