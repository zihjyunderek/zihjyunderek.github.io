// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// Single source of truth for the production URL.
// GitHub Pages user site => repo must be named `zihjyunderek.github.io`.
export default defineConfig({
  site: 'https://zihjyunderek.github.io',
  // Astro 7 defaults to 'jsx' whitespace rules, which drop the space between
  // inline elements (nav links, breadcrumb, footer, stat value and label).
  // `true` keeps the HTML-aware compression these templates are written for.
  compressHTML: true,
  // Project pages merged or renamed in the November 2026 reorganization keep
  // their old addresses alive for links and search engines already indexed.
  redirects: {
    '/projects/decoding-the-city-mgwr': '/projects/multiscale-gwr/',
    '/projects/mgwr-toolkit': '/projects/multiscale-gwr/',
    '/projects/archetype-clustering': '/projects/city-clusters/',
    '/projects/kmedoids-archetype': '/projects/city-clusters/',
    '/projects/urban-exclusion-index': '/projects/city-indices/',
    '/projects/composite-index-suite': '/projects/city-indices/',
    '/projects/survey-composite-score': '/projects/',
    '/projects/pygrf-spatial-ml': '/projects/',
    '/projects/gwpca-r-wrapper': '/projects/',
    '/projects/pygwpcc': '/projects/',
    '/projects/spatial-factor-analysis': '/projects/',
    '/projects/python-notebook-toolkit': '/projects/',
    // 2026-11-27: repositories renamed (City-Milestone -> Gensler-Milestone, City-* -> city research-*);
    // City-Size-Demo became a work task and Gensler-data is no longer listed.
    '/projects/city-milestone': '/projects/',
    '/projects/city-clusters': '/projects/city-clusters/',
    '/projects/city-indices': '/projects/city-indices/',
    '/projects/city-survey': '/projects/',
    '/projects/city-typology': '/projects/',
    '/projects/city-size-demo': '/projects/',
    '/projects/gensler-data': '/projects/',
    // 2026-12-14: the projects page keeps the projects shown with figures;
    // the rest send readers to the list.
    '/projects/city-demo': '/projects/',
    '/projects/city-papers': '/projects/',
    '/projects/city-survey': '/projects/',
    '/projects/city-typology': '/projects/',
    '/projects/gensler-milestone': '/projects/',
    '/projects/gensler-tasks': '/projects/',
    '/projects/gw-corr': '/projects/',
    '/projects/gw-pca': '/projects/',
    '/projects/gw-rf': '/projects/',
    '/projects/spatial-fa': '/projects/',
  },
  integrations: [
    // Project pages that show figures are `.mdx`, so prose can place a
    // `<Figure />` between paragraphs. Pages without figures stay `.md`.
    mdx(),
    // `/sitemap.xml` is a hand-written mirror of the generated index, kept
    // for crawlers that only probe the conventional path. Exclude it so the
    // sitemap does not list a sitemap as a page.
    sitemap({ filter: (page) => !page.endsWith('/sitemap.xml') }),
  ],
});
