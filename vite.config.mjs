import { defineConfig } from 'vite';
import { createRequire } from 'node:module';
import { pocztaTestowa } from './src/poczta-testowa.mjs';

const require = createRequire(import.meta.url);
const { konfiguracjaTestowa, konfiguracjaPodgladu } = require('./src/konfiguracja.cjs');

export default defineConfig(({ command }) => {
  const podglad = process.env.APP_ENV === 'preview';
  if (podglad && command !== 'build') throw new Error('Środowisko podglądu służy wyłącznie do budowania.');
  const konfiguracja = podglad ? konfiguracjaPodgladu(process.env) : konfiguracjaTestowa(process.env);
  return {
    root: 'app',
    base: podglad ? konfiguracja.baza : '/',
    plugins: podglad ? [] : [pocztaTestowa(konfiguracja)],
    envFile: false,
    envPrefix: 'MOJE_ZAKUPY_PUBLIC_',
    define: { __SUPABASE_URL__: JSON.stringify(konfiguracja.url), __SUPABASE_PUBLIC_KEY__: JSON.stringify(konfiguracja.kluczPubliczny), __INVITE_API_URL__: JSON.stringify(podglad ? konfiguracja.adresZaproszen : '/api/zaproszenie') },
    build: { outDir: '../dist', emptyOutDir: true }
  };
});
