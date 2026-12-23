/**
 * The demos (2026-12-20): interactive pieces built beside the projects, each
 * on public or generated data. One entry per demo feeds the Demos page (a
 * figure, the title and one line) and the demo's own page, whose contents are
 * Dashboard, Summary, Data and, when the demo belongs to one, Project.
 * The dashboards themselves are in src/components/demos/.
 *
 * Wording rule: every fact here is checked against the demo's component and
 * its data file; no Gensler figure, value or internal name appears.
 */
import { boroughMultiples, deskThumb, mapSvg, zoneStrip } from '../lib/figures/thumbs';

export interface Source { label: string; href: string }

export interface Demo {
  id: 'desk' | 'city-indices' | 'basel' | 'atlas';
  title: string;
  /** the area it is listed under on the Demos page: a key of DOMAINS in config.ts */
  area: 'urban' | 'finance';
  basis: 'Simulated' | 'Public data';
  /** one line: the Demos page and the lead of the demo's page */
  line: string;
  stack: string[];
  /** what the dashboard shows and how to read it, one point each */
  summary: string[];
  /** where the numbers come from, in a sentence */
  data: string;
  /** the public sources behind it, linked (none for generated data) */
  sources: Source[];
  /** the project the demo belongs to, if it is on the site */
  related?: { href: string; label: string; text: string };
  /** extra link out (the Atlas study pages) */
  external?: { href: string; label: string };
  thumb: () => string;
}

export const DEMOS: Demo[] = [
  {
    id: 'desk',
    title: 'Desk dashboard',
    area: 'finance',
    basis: 'Simulated',
    line: 'A portfolio run like a trading desk, on a generated book: the book against holding, a risk percentile, strategies ranked by Sharpe.',
    stack: ['Astro', 'TypeScript', 'SVG', 'CSS'],
    summary: [
      'A redraw of the dashboard of a private portfolio project, with its rules: sections split by hairlines, numbers in charts and tables, green for up and red for down.',
      'Both lines start the chosen period at 100: navy is the strategy, gray dashed is holding the book unchanged. The page opens on 6M.',
      'The band below is the risk model\'s percentile; above 0.90 the strategy keeps 30% of its exposure.',
      'The table ranks three strategies over the two years by Sharpe ratio, with compound annual growth and the largest drawdown. Monitor marks a strategy tracked without sending orders.',
    ],
    data: 'Generated when the site is built: a seeded random walk of 504 trading days with two stress periods. No position, cost or result of a real account appears.',
    sources: [],
    thumb: () => deskThumb(),
  },
  {
    id: 'city-indices',
    title: 'City Indices dashboard',
    area: 'urban',
    basis: 'Public data',
    line: 'Four index views of New York census tracts, with the mean score of each borough beside the map.',
    stack: ['Astro', 'Python', 'GeoPandas', 'SVG'],
    summary: [
      'The buttons switch between the exclusion index and its three dimensions: economy, housing and access. All four views share one color scale, so a shade means the same score in each.',
      'The bars give the mean tract score of each borough, from 0 to 100, where 100 is the most excluded.',
      'It is the public-data example of the City Indices page: built the same way as the indices to show the method, and not one of them.',
    ],
    data: '2,192 New York City census tracts with at least 500 residents and 200 households: American Community Survey 2019–2023 5-year estimates on TIGER/Line 2023 tract boundaries.',
    sources: [
      { label: 'American Community Survey, U.S. Census Bureau', href: 'https://www.census.gov/programs-surveys/acs' },
      { label: 'TIGER/Line Shapefiles, U.S. Census Bureau', href: 'https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html' },
    ],
    related: { href: '/projects/city-indices/', label: 'City Indices', text: 'how the index is built, scaled and checked.' },
    thumb: () => boroughMultiples(),
  },
  {
    id: 'basel',
    title: 'Basel traffic light',
    area: 'finance',
    basis: 'Public data',
    line: 'Pick a VaR method and read the worst Basel zone it reached on the TAIEX in each year since 1993.',
    stack: ['Astro', 'Python', 'NumPy', 'SVG'],
    summary: [
      'The buttons pick one of five 99% VaR methods: historical simulation, normal, Student-t, EWMA and filtered historical simulation.',
      'Each cell is one year, colored by the worst 250-day window ending in it: up to 4 breaches is the green zone, 5 to 9 yellow, 10 or more red. Point at a cell to see its year.',
      'The line under the strip counts the green, yellow and red years of the chosen method.',
    ],
    data: 'The daily close of the TAIEX from January 1990 to November 2026, run through the TAIEX example of the public Plimsoll repository; each method forecasts from the 500 returns before the day.',
    sources: [
      { label: 'Taiwan Stock Exchange', href: 'https://www.twse.com.tw/en/' },
      { label: 'Plimsoll on GitHub', href: 'https://github.com/zihjyunderek/Plimsoll' },
    ],
    related: { href: '/projects/plimsoll/', label: 'Plimsoll', text: 'the engine, its estimators and the full backtests.' },
    thumb: () => zoneStrip(),
  },
  {
    id: 'atlas',
    title: 'Atlas map',
    area: 'urban',
    basis: 'Public data',
    line: 'Price, rent and gross yield by district in Taipei and New Taipei, a small version of the map on the Atlas website.',
    stack: ['Astro', 'Python', 'PostGIS', 'SVG'],
    summary: [
      'The buttons switch between price per ping, monthly rent per ping and gross yield, each district shaded by its value for July 2025 to June 2026.',
      'Gross yield is twelve months of median rent divided by the median price, before costs and vacancy. Districts with fewer than 30 records are shaded gray.',
      'The Data page of the Atlas website maps every item recorded by district across Taiwan, over any period, and exports it.',
    ],
    data: 'The Ministry of the Interior\'s actual price registration, 31 quarterly releases from the first quarter of 2019 to the third quarter of 2026, with district boundaries from the Ministry of the Interior.',
    sources: [
      { label: 'Actual price registration, Ministry of the Interior', href: 'https://lvr.land.moi.gov.tw/' },
    ],
    related: { href: '/projects/atlas/', label: 'Atlas', text: 'the database, the cleaning rules and the first five studies.' },
    external: { href: '/Atlas/en/data/', label: 'Open the full Atlas map ↗' },
    thumb: () =>
      mapSvg({ slug: 'atlas', file: 'district_map.csv', geometry: 'taipei_districts', place: 'towncode', color: 'value',
        filter: (r) => r.view.startsWith('Price'), label: 'Price per ping by district', outline: true }),
  },
];
