const { test } = require('node:test');
const assert = require('node:assert/strict');

test('formularz zmiany hasła wymaga sesji odzyskiwania lub pasującego tokenu powrotu', async () => {
  const { czySesjaOdzyskiwania } = await import('../app/odzyskiwanie.mjs');
  const sesja = { access_token: 'fikcyjny-token' };
  assert.equal(czySesjaOdzyskiwania('PASSWORD_RECOVERY', null, null), false);
  assert.equal(czySesjaOdzyskiwania('SIGNED_IN', sesja, null), false);
  assert.equal(czySesjaOdzyskiwania('SIGNED_IN', sesja, 'inny-token'), false);
  assert.equal(czySesjaOdzyskiwania('PASSWORD_RECOVERY', sesja, null), true);
  assert.equal(czySesjaOdzyskiwania('INITIAL_SESSION', sesja, 'fikcyjny-token'), true);
});
