export function czySesjaOdzyskiwania(zdarzenie, sesja, tokenPowrotu) {
  return Boolean(sesja && (zdarzenie === 'PASSWORD_RECOVERY' || (tokenPowrotu && sesja.access_token === tokenPowrotu)));
}
