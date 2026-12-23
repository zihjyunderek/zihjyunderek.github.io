/**
 * The filter row (src/components/FilterBar.astro): a chosen tab hides every
 * other section of the page; All, or the same tab again, shows them all. The
 * choice is kept in the address (/projects/#finance), so a filtered page can
 * be linked. Without this script the tabs are links to their sections.
 */
const tabs = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-filter] .tab'));
const idOf = (tab: HTMLAnchorElement) => tab.hash.slice(1);
const known = (id: string) => (tabs.some((p) => idOf(p) === id) ? id : '');

function show(id: string) {
  for (const tab of tabs) {
    const on = idOf(tab) === id;
    tab.setAttribute('aria-pressed', String(on));
    if (idOf(tab)) document.getElementById(idOf(tab))?.toggleAttribute('hidden', id !== '' && !on);
  }
}

for (const tab of tabs) {
  tab.setAttribute('role', 'button');
  tab.addEventListener('click', (event) => {
    event.preventDefault();
    const id = tab.getAttribute('aria-pressed') === 'true' ? '' : idOf(tab);
    show(id);
    history.replaceState(null, '', id ? `#${id}` : location.pathname + location.search);
  });
  tab.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      tab.click();
    }
  });
}

// An address that names a section opens the page on it, from the top.
const start = known(location.hash.slice(1));
show(start);
if (start) {
  history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => show(known(location.hash.slice(1))));
