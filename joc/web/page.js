// What both pages do when they open. t, lang and otherAddress come from the site's i18n.js,
// which also translates the fixed text of the page.

const OTHER = {
  ca: { lang: 'en', name: 'English' },
  en: { lang: 'ca', name: 'Català' },
};

export function startPage({ t, lang, otherAddress }) {
  document.title = t(document.title);

  const link = document.querySelector('#idioma');
  const other = OTHER[lang];
  link.textContent = other.name;
  link.lang = other.lang;
  link.hreflang = other.lang;

  // The game's code goes after the # of the address, so changing language keeps it
  const update = () => {
    link.href = otherAddress();
  };
  update();
  addEventListener('hashchange', update);
}
