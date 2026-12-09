// Keep the language of the abstract when returning from an English studio.
(() => {
  const language = location.pathname.match(/^\/(de|fr|it|nl|pt)\/lab\//);
  try {
    if (document.body.classList.contains('lab-page')) {
      sessionStorage.setItem('lab-language', language ? language[1] : 'en');
      return;
    }
    const selected = sessionStorage.getItem('lab-language');
    if (!['de','fr','it','nl','pt'].includes(selected)) return;
    for (const link of document.querySelectorAll('a.lab-return')) {
      link.pathname = '/' + selected + link.pathname;
    }
  } catch { /* The English link also works without session storage. */ }
})();
