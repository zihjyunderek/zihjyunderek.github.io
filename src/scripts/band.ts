/**
 * The home band of projects (ProjectBand.astro): slow automatic scrolling,
 * paging by three tiles with the arrows, pause and play.
 *
 * The track holds the tiles in repeated copies, as many as the viewport
 * needs: one copy plus a screen's width always lies ahead, on any screen.
 * Scrolling past the first copy jumps back by exactly its width, which looks
 * the same, so the loop has no seam in either direction.
 *
 * Paging keeps its own count of where it is going (`target`, in tiles), so
 * fast clicks add up (two clicks = six tiles) instead of being lost while a
 * smooth scroll is still running. Every width is read from the live layout
 * at the moment it is needed, so a resize or a zoom cannot leave a stale one.
 */
const SPEED = 28; // pixels per second while the band moves on its own
const PAGE = 3; // tiles per arrow press
const SETTLE = 700; // ms after the last press before the band counts as still

export function initBand(band: HTMLElement): void {
  const viewport = band.querySelector<HTMLElement>('[data-band-viewport]');
  const track = band.querySelector<HTMLElement>('[data-band-track]');
  const prev = band.querySelector<HTMLButtonElement>('[data-band-prev]');
  const next = band.querySelector<HTMLButtonElement>('[data-band-next]');
  const toggle = band.querySelector<HTMLButtonElement>('[data-band-toggle]');
  if (!viewport || !track || !prev || !next || !toggle) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const original = [...track.querySelectorAll<HTMLElement>('.tile[data-copy="0"]')];
  const perCopy = original.length;
  if (!perCopy) return;
  band.classList.add('is-live');
  prev.hidden = next.hidden = false;
  toggle.hidden = reduce.matches;

  let paused = reduce.matches; // chosen by the reader (button, arrows)
  let hovering = false; // pointer over the band, or focus inside it
  let target: number | null = null; // tile index a press is heading for
  let settle = 0;
  let last = 0;
  let carry = 0; // sub-pixel remainder, since scrollLeft is whole pixels in some browsers

  const tileWidth = (): number => original[0].getBoundingClientRect().width;
  const copyWidth = (): number => tileWidth() * perCopy;

  // enough copies that one copy plus the viewport always lies ahead of any point in the first copy,
  // and that a destination `upto` pixels in can be scrolled to
  const fill = (upto = 0): void => {
    const copy = Math.max(copyWidth(), 1);
    const need = Math.max(2 + Math.ceil(viewport.clientWidth / copy), Math.ceil((upto + viewport.clientWidth) / copy) + 1);
    const have = track.querySelectorAll('.tile').length / perCopy;
    for (let c = have; c < need; c++) {
      original.forEach((tile) => {
        const clone = tile.cloneNode(true) as HTMLElement;
        clone.dataset.copy = String(c);
        clone.setAttribute('aria-hidden', 'true');
        clone.querySelector('a')?.setAttribute('tabindex', '-1');
        track.appendChild(clone);
      });
    }
  };
  fill();

  const wrap = (): void => {
    const w = copyWidth();
    if (w > 0 && viewport.scrollLeft >= w) viewport.scrollLeft -= w;
  };

  const setPaused = (value: boolean): void => {
    paused = value;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = paused ? 'Play' : 'Pause';
  };

  const step = (now: number): void => {
    const dt = last ? Math.min(now - last, 100) / 1000 : 0;
    last = now;
    if (!paused && !hovering && target === null && !reduce.matches && !document.hidden) {
      carry += SPEED * dt;
      const whole = Math.floor(carry);
      if (whole >= 1) {
        viewport.scrollLeft += whole;
        carry -= whole;
        wrap();
      }
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);

  const page = (dir: 1 | -1): void => {
    setPaused(true);
    const w = tileWidth();
    if (w <= 0) return;
    // from where the last press was heading, or from the nearest tile when still
    let from = target ?? Math.round(viewport.scrollLeft / w);
    let to = from + dir * PAGE;
    // shift by one copy, which looks the same, to stay inside the track
    if (to < 0) { from += perCopy; to += perCopy; viewport.scrollLeft += copyWidth(); }
    if (to >= perCopy && viewport.scrollLeft >= copyWidth()) { from -= perCopy; to -= perCopy; viewport.scrollLeft -= copyWidth(); }
    fill(to * w);
    target = to;
    viewport.scrollTo({ left: to * w, behavior: reduce.matches ? 'auto' : 'smooth' });
    window.clearTimeout(settle);
    settle = window.setTimeout(() => {
      // land exactly on a tile of the first copy, whatever the smooth scroll did
      viewport.scrollLeft = (((target ?? 0) % perCopy) + perCopy) % perCopy * tileWidth();
      target = null;
    }, reduce.matches ? 0 : SETTLE);
  };

  prev.addEventListener('click', () => page(-1));
  next.addEventListener('click', () => page(1));
  toggle.addEventListener('click', () => setPaused(!paused));
  viewport.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); page(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); page(1); }
  });
  viewport.addEventListener('pointerenter', () => { hovering = true; });
  viewport.addEventListener('pointerleave', () => { hovering = false; });
  viewport.addEventListener('focusin', () => { hovering = true; });
  viewport.addEventListener('focusout', () => { hovering = false; });
  viewport.addEventListener('scroll', () => { if (target === null) wrap(); }, { passive: true });
  window.addEventListener('resize', () => { fill(); wrap(); });
  reduce.addEventListener('change', () => { toggle.hidden = reduce.matches; if (reduce.matches) setPaused(true); });
}
