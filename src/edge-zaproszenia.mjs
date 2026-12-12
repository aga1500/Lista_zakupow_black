import { obslugaZaproszen } from './api-zaproszen.mjs';

// Adapter HTTP dla funkcji Edge; autoryzacja i cofanie są wspólne z serwerem SMTP.
export function utworzObslugeEdge({ konfiguracja, walidujEmail, wyslij, transport = fetch }) {
  const handler = obslugaZaproszen({ konfiguracja, transport, walidujEmail, wyslij,
    origin: () => konfiguracja.origin, sciezkaAplikacji: konfiguracja.sciezkaAplikacji });
  return async request => {
    const origin = request.headers.get('origin');
    const headers = { 'Vary': 'Origin', 'Cache-Control': 'no-store' };
    if (origin === konfiguracja.origin) headers['Access-Control-Allow-Origin'] = origin;
    if (request.method === 'OPTIONS') {
      const requested = (request.headers.get('access-control-request-headers') ?? '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
      if (origin !== konfiguracja.origin || request.headers.get('access-control-request-method') !== 'POST' || requested.some(x => !['authorization', 'content-type', 'apikey'].includes(x))) return new Response(null, { status: 403, headers });
      headers['Access-Control-Allow-Methods'] = 'POST';
      headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type, apikey';
      return new Response(null, { status: 204, headers });
    }
    const req = { method: request.method, headers: Object.fromEntries(request.headers),
      async *[Symbol.asyncIterator]() {
        if (!request.body) return;
        const reader = request.body.getReader(), dekoder = new TextDecoder();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            yield dekoder.decode(value, { stream: true });
          }
          yield dekoder.decode();
        } finally { reader.releaseLock(); }
      } };
    let status = 200, tresc = '';
    const res = { get statusCode() { return status; }, set statusCode(kod) { status = kod; },
      setHeader(nazwa, wartosc) { headers[nazwa] = wartosc; }, end(wartosc = '') { tresc = wartosc; } };
    await handler(req, res);
    return new Response(tresc, { status, headers });
  };
}
