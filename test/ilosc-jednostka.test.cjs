const { test } = require('node:test');
const assert = require('node:assert/strict');

test('zmiana jednostki zachowuje dopuszczalną ilość, a niedopuszczalne sztuki ustawia na 1', async () => {
  const { iloscPoZmianieJednostki } = await import('../app/ilosc-jednostka.mjs');
  assert.equal(iloscPoZmianieJednostki('1,1', 'szt.'), '1');
  assert.equal(iloscPoZmianieJednostki('0.5', 'szt.'), '1');
  assert.equal(iloscPoZmianieJednostki('999.99', 'szt.'), '1');
  assert.equal(iloscPoZmianieJednostki('2', 'szt.'), '2');
  assert.equal(iloscPoZmianieJednostki('999', 'szt.'), '999');
  assert.equal(iloscPoZmianieJednostki('0,5', 'kg'), '0,5');
});
