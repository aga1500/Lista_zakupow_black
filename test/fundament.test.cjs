const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const dane = JSON.parse(readFileSync(path.join(__dirname, 'fixtures', 'fundament.json'), 'utf8'));

test('fikcyjne konta A i B mają wspólną listę, a C osobną', () => {
  assert.deepEqual(dane.konta, ['A', 'B', 'C']);
  assert.equal(new Set(dane.listy.map((lista) => lista.id)).size, 2);
  const ab = dane.listy.find((lista) => lista.id === 'lista-ab');
  const c = dane.listy.find((lista) => lista.id === 'lista-c');
  assert.deepEqual(ab.uczestnicy, ['A', 'B']);
  assert.deepEqual(c.uczestnicy, ['C']);
  assert.equal(ab.wlasciciel, 'A');
  assert.equal(c.wlasciciel, 'C');
  for (const lista of [ab, c]) {
    assert.ok(lista.kategorie.length > 0);
    assert.ok(lista.kategorie.every((kategoria) => kategoria.produkty.length > 0));
  }
});

test('warianty .env są ignorowane, a .env.example nie', () => {
  const names = ['.env', '.env.local', '.env.test', 'podkatalog/.env.production'];
  const wynik = execFileSync('git', ['check-ignore', '--no-index', '--stdin'], {
    cwd: root, input: names.join('\n') + '\n', encoding: 'utf8'
  }).trim().split(/\r?\n/);
  assert.deepEqual(wynik, names);
  const { status } = require('node:child_process').spawnSync('git', ['check-ignore', '--no-index', '-q', '.env.example'], { cwd: root });
  assert.equal(status, 1);
  assert.match(readFileSync(path.join(root, '.env.example'), 'utf8'), /^(?:\s*(?:#.*)?\r?\n)*$/);
});
