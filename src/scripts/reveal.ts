/**
 * Draws a figure once it enters the viewport (preview, 2026-12-20). Without
 * this script, or with reduced motion, every figure simply shows: the hidden
 * start state applies only under `html.can-reveal`, which this file sets.
 */
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduce && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('can-reveal');
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          seen.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  document.querySelectorAll('[data-reveal]').forEach((el) => seen.observe(el));
}
