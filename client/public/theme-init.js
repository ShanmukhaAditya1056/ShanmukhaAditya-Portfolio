// Restores paper mode before first paint, so a saved choice never flashes blue (toggle: src/lib/paperMode.js).
// An external file rather than inline so the server's CSP (script-src 'self') allows it.
try {
  if (localStorage.getItem('sa-theme') === 'paper') {
    document.documentElement.classList.add('paper');
    document.querySelector('meta[name="theme-color"]').setAttribute('content', '#F2F2F2');
  }
} catch (e) {
  /* storage blocked: stay blueprint */
}
