/**
 * The pill row (src/components/FilterBar.astro): a pressed pill hides every
 * other section of the page, a second press shows them all again. The choice
 * is kept in the address (/projects/#finance), so a filtered page can be
 * linked. Without this script the pills are links to their sections.
 */
const pills = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-filter] .pill'));
const idOf = (pill: HTMLAnchorElement) => pill.hash.slice(1);
const known = (id: string) => (pills.some((p) => idOf(p) === id) ? id : '');

function show(id: string) {
  for (const pill of pills) {
    const on = idOf(pill) === id;
    pill.setAttribute('aria-pressed', String(on));
    document.getElementById(idOf(pill))?.toggleAttribute('hidden', id !== '' && !on);
  }
}

for (const pill of pills) {
  pill.setAttribute('role', 'button');
  pill.addEventListener('click', (event) => {
    event.preventDefault();
    const id = pill.getAttribute('aria-pressed') === 'true' ? '' : idOf(pill);
    show(id);
    history.replaceState(null, '', id ? `#${id}` : location.pathname + location.search);
  });
  pill.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      pill.click();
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
