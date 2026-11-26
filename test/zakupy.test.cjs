const { test } = require('node:test');
const assert = require('node:assert/strict');

test('podział zachowuje kategorie, wyklucza niewybrane i rozdziela braki od koszyka', async () => {
  const { podzielZakupy } = await import('../app/podzial-zakupow.mjs');
  const kategorie = [
    { id: 'a', nazwa: 'Kategoria A', produkty: [{ id: '1', wybrany: true, w_koszyku: false }, { id: '2', wybrany: true, w_koszyku: true }] },
    { id: 'b', nazwa: 'Kategoria B', produkty: [{ id: '3', wybrany: false, w_koszyku: false }] }
  ];
  const wynik = podzielZakupy(kategorie);
  assert.equal(wynik.brakujace[0].nazwa, 'Kategoria A');
  assert.deepEqual(wynik.brakujace[0].produkty.map(p => p.id), ['1']);
  assert.deepEqual(wynik.wKoszyku[0].produkty.map(p => p.id), ['2']);
  assert.equal(wynik.wszystkie.length, 1);
  kategorie[0].produkty[0].w_koszyku = true;
  assert.deepEqual(podzielZakupy(kategorie).brakujace, []);
  assert.deepEqual(podzielZakupy([]).wszystkie, []);
});
