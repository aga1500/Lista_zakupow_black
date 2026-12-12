const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const { stripVTControlCharacters } = require('node:util');

const vite = path.join(__dirname, '..', 'node_modules', 'vite', 'bin', 'vite.js');
const root = path.join(__dirname, '..');
const testowe = { ...process.env, APP_ENV: 'test', SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fikcyjny' };

function buduj(env) {
  return spawnSync(process.execPath, [vite, 'build'], { cwd: root, env, encoding: 'utf8' });
}

test('budowanie zatrzymuje się bez konfiguracji i przy adresie zdalnym', () => {
  const brak = buduj({ ...testowe, APP_ENV: '' });
  assert.notEqual(brak.status, 0);
  assert.match(brak.stderr, /Brak wymaganego ustawienia: APP_ENV/);
  const adres = 'https://example.invalid';
  const zdalny = buduj({ ...testowe, SUPABASE_URL: adres });
  assert.notEqual(zdalny.status, 0);
  assert.match(zdalny.stderr, /SUPABASE_URL/);
  assert.ok(!zdalny.stderr.includes(adres));
});

test('budowanie działa z fikcyjną konfiguracją lokalną', () => {
  const wynik = buduj(testowe);
  assert.equal(wynik.status, 0, wynik.stderr);
});

test('fikcyjny podgląd GitHub Pages buduje zasoby pod ścieżką repozytorium', () => {
  const env = { ...testowe, APP_ENV: 'preview', SUPABASE_URL: 'https://przyklad.supabase.co', PUBLIC_BASE_PATH: '/Lista_zakupow_black/' };
  const wynik = buduj(env);
  assert.equal(wynik.status, 0, wynik.stderr);
  const html = fs.readFileSync(path.join(root, 'dist', 'index.html'), 'utf8');
  assert.match(html, /\/Lista_zakupow_black\/assets\//);
});

test('serwer testowy udostępnia tylko publiczną konfigurację', async () => {
  const proces = spawn(process.execPath, [vite, '--host', '127.0.0.1', '--port', '0', '--strictPort'], {
    cwd: root, env: { ...testowe, FORCE_COLOR: '1', VITE_PROBA_SEKRETU: 'fikcyjny-sekret' }, stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const adres = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Serwer nie uruchomił się na czas.')), 10000);
      let wynik = '';
      proces.stdout.on('data', (dane) => {
        wynik += dane;
        const dopasowanie = stripVTControlCharacters(wynik).match(/http:\/\/127\.0\.0\.1:\d+\//);
        if (dopasowanie) { clearTimeout(timer); resolve(dopasowanie[0]); }
      });
      proces.once('error', (blad) => { clearTimeout(timer); reject(blad); });
      proces.once('exit', (kod) => { clearTimeout(timer); reject(new Error(`Serwer zakończył pracę: ${kod}`)); });
    });
    const strona = await (await fetch(adres)).text();
    assert.match(strona, /Moje zakupy/);
    const env = await (await fetch(new URL('/@vite/env', adres))).text();
    assert.ok(!env.includes('fikcyjny-sekret'));
    assert.ok(env.includes(testowe.SUPABASE_PUBLISHABLE_KEY));
  } finally {
    proces.kill();
  }
});
