// Keep the reader’s language when leaving the English-language editors.
(() => {
  const match = location.pathname.match(/^\/(de|fr|it|nl|pt)\/lab\//);
  try {
    if (document.body.classList.contains('lab-page')) {
      sessionStorage.setItem('lab-language', match ? match[1] : 'en');
      return;
    }
    const selected = sessionStorage.getItem('lab-language');
    if (!['de','fr','it','nl','pt'].includes(selected)) return;
    for (const link of document.querySelectorAll('a.lab-return, a.lab-reference-link')) {
      if (link.origin === location.origin && link.pathname.startsWith('/lab/')) {
        link.pathname = '/' + selected + link.pathname;
      }
    }
  } catch { /* Without session storage, the English links remain usable. */ }
})();
