// Restores night mode before first paint, so a saved choice never flashes yellow (toggle: src/lib/paperMode.js).
// An external file rather than inline so the server's CSP (script-src 'self') allows it.
try {
  if (localStorage.getItem('sa-theme') === 'paper') {
    document.documentElement.classList.add('paper');
    document.querySelector('meta[name="theme-color"]').setAttribute('content', '#1E1712');
  }
} catch (e) {
  /* storage blocked: stay day */
}

// A first visit to the home page opens on the intro, which starts on his portrait: fetch it early.
try {
  if (location.pathname === '/' && !sessionStorage.getItem('sa-intro-seen')) {
    var portrait = document.createElement('link');
    portrait.rel = 'preload';
    portrait.as = 'image';
    portrait.href = '/avatar/hero-hello.webp';
    document.head.appendChild(portrait);
  }
} catch (e) {
  /* storage blocked: the intro fetches it itself */
}
