import { defineConfig } from 'vite';
import { createRequire } from 'node:module';
import { pocztaTestowa } from './src/poczta-testowa.mjs';

const require = createRequire(import.meta.url);
const { konfiguracjaTestowa } = require('./src/konfiguracja.cjs');

export default defineConfig(() => {
  const konfiguracja = konfiguracjaTestowa(process.env);
  return {
    root: 'app',
    plugins: [pocztaTestowa(konfiguracja)],
    envFile: false,
    envPrefix: 'MOJE_ZAKUPY_PUBLIC_',
    define: { __SUPABASE_URL__: JSON.stringify(konfiguracja.url), __SUPABASE_PUBLIC_KEY__: JSON.stringify(konfiguracja.kluczPubliczny) },
    build: { outDir: '../dist', emptyOutDir: true }
  };
});
