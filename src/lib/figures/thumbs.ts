/**
 * Small hero figures for the home marquee and the projects list (preview,
 * 2026-12-20). Each one is drawn at build time from the same CSV as the
 * project page, as SVG text; the page animates them with CSS once the reader
 * reaches them (`global.css`, "Motion"), and without script they simply show.
 *
 * Every mark is data: maps are the tracts or districts of the project page,
 * bars and dots are its rows. The two dashboard previews say what they show:
 * public ACS data (City Indices) and a generated book (the desk).
 */
import fs from 'node:fs';
import path from 'node:path';
import { classify } from './classes';
import { loadRows, num, type Row } from './data';

interface Geometry { width: number; height: number; places: Record<string, string> }

const geoCache = new Map<string, Geometry>();

/**
 * A lighter copy of a shape for small drawings: points snapped to a grid of
 * `step` drawing units and repeated points dropped. At thumbnail size the
 * difference is below a pixel; the page carries far less path text.
 */
function coarsen(d: string, step: number): string {
  // numbers joined as tightly as SVG allows: a minus sign is its own separator
  const join = (nums: number[]) => nums.reduce((acc, v, i) => acc + (i && v >= 0 ? ' ' : '') + v, '');
  let out = '';
  let x = 0, y = 0;
  for (const [, cmd, args] of d.matchAll(/([MlZz])([^MlZz]*)/g)) {
    if (cmd === 'z' || cmd === 'Z') { out += 'z'; continue; }
    const n = (args.match(/-?\d+/g) ?? []).map(Number);
    const pts: [number, number][] = [];
    for (let i = 0; i + 1 < n.length; i += 2) {
      if (cmd === 'M' && i === 0) { x = n[0]; y = n[1]; } else { x += n[i]; y += n[i + 1]; }
      const p: [number, number] = [Math.round(x / step), Math.round(y / step)];
      const q = pts[pts.length - 1];
      if (!q || q[0] !== p[0] || q[1] !== p[1]) pts.push(p);
    }
    // drop the middle of three points on one straight step
    const kept = pts.filter((p, i) => {
      if (i === 0 || i === pts.length - 1) return true;
      const a = pts[i - 1], b = pts[i + 1];
      return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]);
    });
    if (!kept.length) continue;
    if (cmd === 'M' || out === '') out += `M${join(kept[0])}`;
    const rel: number[] = [];
    for (let i = 1; i < kept.length; i++) rel.push(kept[i][0] - kept[i - 1][0], kept[i][1] - kept[i - 1][1]);
    if (rel.length) out += `l${join(rel)}`;
  }
  return out;
}

function geometry(name: string, step = 3): Geometry {
  const key = `${name}@${step}`;
  if (!geoCache.has(key)) {
    const file = path.join(process.cwd(), `src/data/figures/geometry/${name}.json`);
    const g = JSON.parse(fs.readFileSync(file, 'utf-8')) as Geometry;
    const places = Object.fromEntries(Object.entries(g.places).map(([k, d]) => [k, coarsen(d, step)]));
    geoCache.set(key, { width: Math.round(g.width / step), height: Math.round(g.height / step), places });
  }
  return geoCache.get(key)!;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** A choropleth: one path per color class, so the classes can fade in one after another. */
export function mapSvg(opts: {
  slug: string; file: string; geometry: string; place: string; color: string;
  filter?: (row: Row) => boolean; order?: string[]; label: string; outline?: boolean;
}): string {
  const geo = geometry(opts.geometry, opts.geometry === 'nyc_tracts' ? 4 : 2);
  const rows = loadRows(opts.slug, opts.file, [opts.place, opts.color]).filter(opts.filter ?? (() => true));
  const classes = classify(rows, opts.color, opts.order);
  const byClass = new Map<number, string[]>();
  const outside: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const d = geo.places[row[opts.place]];
    if (!d) continue;
    seen.add(row[opts.place]);
    const k = classes.of(row);
    if (k < 0) { outside.push(d); continue; }
    if (!byClass.has(k)) byClass.set(k, []);
    byClass.get(k)!.push(d);
  }
  for (const [id, d] of Object.entries(geo.places)) if (!seen.has(id)) outside.push(d);
  const paths = [...byClass.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([k, ds], i) => `<path class="m-fade" style="--i:${i + 1};fill:${classes.list[k].token}" d="${ds.join('')}"/>`)
    .join('');
  const stroke = opts.outline ? ' stroke="var(--bg)" stroke-width="0.6"' : '';
  return `<svg viewBox="0 0 ${geo.width} ${geo.height}" role="img" aria-label="${esc(opts.label)}"><g${stroke}>`
    + `<path style="fill:var(--data-out)" d="${outside.join('')}"/>${paths}</g></svg>`;
}

/** Outline-only drawing of a geometry, for a faint background. */
export function outlineSvg(name: string, cls = 'bg-lines'): string {
  const geo = geometry(name, name === 'nyc_tracts' ? 3 : 2);
  return `<svg class="${cls}" viewBox="0 0 ${geo.width} ${geo.height}" aria-hidden="true" preserveAspectRatio="xMidYMid slice">`
    + `<path d="${Object.values(geo.places).join('')}"/></svg>`;
}

const W = 320;
const H = 200;
const frame = (body: string, label: string) =>
  `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${body}</svg>`;

/** MGWR: neighbours per predictor, GWR (one shared bandwidth) against MGWR (one each). */
export function bandwidthBars(): string {
  const rows = loadRows('multiscale-gwr', 'bandwidths.csv', ['term', 'model', 'neighbours']);
  const terms = [...new Set(rows.map((r) => r.term))];
  const max = Math.max(...rows.map(num('neighbours')));
  const left = 132, right = W - 12, top = 14, rowH = (H - top - 18) / terms.length;
  const x = (v: number) => left + ((right - left) * Math.log(v)) / Math.log(max * 1.05);
  let body = '';
  terms.forEach((t, i) => {
    const y = top + i * rowH + rowH / 2;
    const g = num('neighbours')(rows.find((r) => r.term === t && r.model === 'GWR')!);
    const m = num('neighbours')(rows.find((r) => r.term === t && r.model === 'MGWR')!);
    body += `<text x="${left - 8}" y="${y + 4}" text-anchor="end" class="t-label">${esc(t.replace(' (intercept)', ''))}</text>`;
    body += `<line class="m-grow" style="--i:${i}" x1="${left}" x2="${x(m)}" y1="${y}" y2="${y}" stroke="var(--rule-2)" stroke-width="1"/>`;
    body += `<circle class="m-pop" style="--i:${i}" cx="${x(g)}" cy="${y}" r="3.5" fill="var(--data-2)"/>`;
    body += `<circle class="m-pop" style="--i:${i + 1}" cx="${x(m)}" cy="${y}" r="5" fill="var(--data-1)"/>`;
  });
  body += `<text x="${right}" y="${H - 4}" text-anchor="end" class="t-note">neighbours, log scale; grey GWR, navy MGWR</text>`;
  return frame(body, 'Bandwidth per predictor, GWR against MGWR');
}

/** Thesis: 1% VaR breach ratio of every model and pair, against the 1% target. */
export function breachDots(): string {
  const rows = loadRows('implied-vol-var', 'breach_ratio_1pct.csv', ['family', 'model', 'breach_pct']);
  const models = [...new Set(rows.map((r) => r.model))];
  const families = [...new Set(rows.map((r) => r.family))];
  const vals = rows.map(num('breach_pct'));
  const lo = 0, hi = Math.max(3, Math.ceil(Math.max(...vals)));
  const left = 18, right = W - 12, top = 16, bottom = H - 28;
  const x = (i: number) => left + ((right - left) * (i + 0.5)) / models.length;
  const y = (v: number) => bottom - ((bottom - top) * (v - lo)) / (hi - lo);
  let body = `<line x1="${left}" x2="${right}" y1="${y(1)}" y2="${y(1)}" stroke="var(--accent)" stroke-dasharray="3 3" stroke-width="1"/>`;
  body += `<text x="${left}" y="${top + 4}" class="t-note">dashed line: 1% target</text>`;
  rows.forEach((r, k) => {
    const i = models.indexOf(r.model);
    const fam = families.indexOf(r.family);
    const fill = fam === 0 ? 'var(--data-2)' : 'var(--data-1)';
    body += `<circle class="m-pop" style="--i:${i}" cx="${x(i) + ((k % 7) - 3) * 1.6}" cy="${y(num('breach_pct')(r))}" r="2.6" fill="${fill}" fill-opacity="0.85"/>`;
  });
  body += `<line x1="${left}" x2="${right}" y1="${bottom}" y2="${bottom}" stroke="var(--rule-2)"/>`;
  body += `<text x="${left}" y="${H - 8}" class="t-note">${models.length} models × 7 pairs; grey benchmarks</text>`;
  return frame(body, 'One-percent VaR breach ratio by model and currency pair');
}

/** Plimsoll: worst Basel zone per year and method, as a strip of cells. */
export function zoneStrip(): string {
  const rows = loadRows('plimsoll', 'zones.csv', ['method', 'year', 'zone']);
  const methods = [...new Set(rows.map((r) => r.method))];
  const years = [...new Set(rows.map((r) => r.year))];
  const classes = classify(rows, 'zone', ['Green', 'Yellow', 'Red']);
  const left = 112, right = W - 8, top = 22, bottom = H - 26;
  const cw = (right - left) / years.length, ch = (bottom - top) / methods.length;
  let body = '';
  methods.forEach((m, j) => {
    body += `<text x="${left - 6}" y="${top + j * ch + ch / 2 + 4}" text-anchor="end" class="t-label">${esc(m)}</text>`;
  });
  rows.forEach((r) => {
    const i = years.indexOf(r.year), j = methods.indexOf(r.method);
    const k = classes.of(r);
    body += `<rect class="m-fade" style="--i:${Math.floor(i / 3)};fill:${classes.list[k].token}" x="${left + i * cw + 0.5}" y="${top + j * ch + 0.5}" width="${cw - 1}" height="${ch - 1}"/>`;
  });
  body += `<text x="${left}" y="${H - 8}" class="t-note">${years[0]}</text><text x="${right}" y="${H - 8}" text-anchor="end" class="t-note">${years[years.length - 1]}</text>`;
  body += `<text x="${left}" y="11" class="t-note t-cap">Green zone light, Red zone dark</text>`;
  return frame(body, 'Worst Basel zone per year and VaR method, TAIEX');
}

/** A seeded generator, so the simulated book is the same on every build. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
function gauss(r: () => number) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); }

export interface SimBook { hold: number[]; strat: number[]; pct: number[]; days: number }

/** A generated book: a hold line, a strategy that steps aside when a risk percentile runs high. */
export function simulatedBook(days = 504): SimBook {
  const r = rng(7);
  const hold = [100], strat = [100], pct: number[] = [];
  // two drawdowns inside the window: one in the first year, one in the last six months
  const stress = (t: number) => (t > 150 && t < 175 ? -0.005 : t > 420 && t < 450 ? -0.007 : 0);
  let p = 0.4;
  for (let t = 1; t < days; t++) {
    const s = stress(t);
    const lead = stress(t + 6) < 0 || s < 0; // the risk model sees stress building a few days early
    const ret = 0.0007 + s + 0.009 * gauss(r);
    p = Math.min(0.99, Math.max(0.02, 0.8 * p + 0.2 * (lead ? 0.98 : 0.35 + 0.3 * r())));
    pct.push(p);
    hold.push(hold[t - 1] * (1 + ret));
    strat.push(strat[t - 1] * (1 + (p >= 0.9 ? 0.3 * ret : ret)));
  }
  return { hold, strat, pct, days };
}

function line(values: number[], x0: number, x1: number, y0: number, y1: number, lo: number, hi: number): string {
  const n = values.length;
  return values.map((v, i) => `${i ? 'L' : 'M'}${(x0 + ((x1 - x0) * i) / (n - 1)).toFixed(1)} ${(y1 - ((y1 - y0) * (v - lo)) / (hi - lo)).toFixed(1)}`).join('');
}

/** The desk dashboard in miniature: two equity lines over the generated book. */
export function deskThumb(): string {
  const b = simulatedBook();
  const all = [...b.hold, ...b.strat];
  const lo = Math.min(...all), hi = Math.max(...all);
  const L = 10, R = W - 10, T = 20, B = H - 26;
  let body = `<line x1="${L}" x2="${R}" y1="${B}" y2="${B}" stroke="var(--rule-2)"/>`;
  body += `<path class="m-draw" pathLength="1" d="${line(b.hold, L, R, T, B, lo, hi)}" fill="none" stroke="var(--data-2)" stroke-width="1.4"/>`;
  body += `<path class="m-draw" style="--i:1" pathLength="1" d="${line(b.strat, L, R, T, B, lo, hi)}" fill="none" stroke="var(--data-1)" stroke-width="1.8"/>`;
  body += `<text x="${L}" y="${H - 8}" class="t-note t-cap">Generated book: hold (grey) and strategy (navy)</text>`;
  return frame(body, 'Simulated desk book: hold against a strategy that steps aside');
}

/** Borough scores of the exclusion index, for the City Indices dashboard. */
export function boroughScores(measure = 'Exclusion index'): { borough: string; score: number }[] {
  return loadRows('city-indices', 'borough_profile.csv', ['measure', 'borough', 'score'])
    .filter((r) => r.measure === measure)
    .map((r) => ({ borough: r.borough, score: num('score')(r) }))
    .sort((a, b) => b.score - a.score);
}

/** The five New York counties, by the first five digits of a tract GEOID. */
export const BOROUGH: Record<string, string> = {
  '36005': 'Bronx', '36047': 'Brooklyn', '36061': 'Manhattan', '36081': 'Queens', '36085': 'Staten Island',
};

/** Mean tract score per borough for one view of the index map, highest first. */
export function boroughMeans(view: string): { b: string; v: number }[] {
  const rows = loadRows('city-indices', 'index_map.csv', ['view', 'geoid', 'score']).filter((r) => r.view === view && r.score !== '');
  const acc = new Map<string, number[]>();
  for (const r of rows) {
    const b = BOROUGH[r.geoid.slice(0, 5)];
    if (!b) continue;
    if (!acc.has(b)) acc.set(b, []);
    acc.get(b)!.push(num('score')(r));
  }
  return [...acc].map(([b, v]) => ({ b, v: v.reduce((a, x) => a + x, 0) / v.length })).sort((a, b) => b.v - a.v);
}

/** City Indices dashboard in miniature: mean tract score per borough in four views. */
export function boroughMultiples(): string {
  const dims = ['Exclusion index', 'Economy', 'Housing', 'Access'];
  const boroughs = Object.values(BOROUGH);
  const pw = (W - 20) / dims.length, top = 30, bottom = H - 30;
  let body = '';
  dims.forEach((d, j) => {
    const x0 = 10 + j * pw;
    body += `<text x="${x0 + 4}" y="${top - 12}" class="t-label">${d === 'Exclusion index' ? 'Exclusion' : d}</text>`;
    body += `<line x1="${x0 + 4}" x2="${x0 + pw - 8}" y1="${bottom}" y2="${bottom}" stroke="var(--rule-2)"/>`;
    const means = new Map(boroughMeans(d).map((m) => [m.b, m.v]));
    const vals = boroughs.map((b) => means.get(b) ?? 0);
    const bw = (pw - 16) / boroughs.length;
    vals.forEach((v, i) => {
      const h = ((bottom - top) * v) / 100;
      body += `<rect class="m-grow-y" style="--i:${i}" x="${x0 + 4 + i * bw + 1}" y="${bottom - h}" width="${bw - 3}" height="${h}" fill="var(--seq-${i === 0 ? 5 : 3})"/>`;
    });
  });
  body += `<text x="10" y="${H - 10}" class="t-note t-cap">Mean tract score by borough, Bronx darkest</text>`;
  return frame(body, 'Index scores by borough in four dimensions');
}

/** Every thumb, keyed by what it shows; `href` is the page it opens. */
export function allThumbs() {
  return [
    { key: 'atlas', title: 'Atlas', note: 'Taipei and New Taipei, price per ping by district', href: '/projects/atlas/',
      basis: 'Public data',
      svg: mapSvg({ slug: 'atlas', file: 'district_map.csv', geometry: 'taipei_districts', place: 'towncode', color: 'value',
        filter: (r) => r.view.startsWith('Price'), label: 'Price per ping by district, Taipei and New Taipei', outline: true }) },
    { key: 'city-clusters', title: 'City Clusters', note: 'New York tracts in five K-Medoids archetypes', href: '/projects/city-clusters/',
      basis: 'Public data',
      svg: mapSvg({ slug: 'city-clusters', file: 'archetype_map.csv', geometry: 'nyc_tracts', place: 'geoid', color: 'archetype',
        filter: (r) => r.algorithm === 'K-Medoids', label: 'New York tracts by K-Medoids archetype' }) },
    { key: 'city-indices', title: 'City Indices', note: 'Urban Spatial Exclusion Index by tract', href: '/projects/city-indices/',
      basis: 'Public data',
      svg: mapSvg({ slug: 'city-indices', file: 'index_map.csv', geometry: 'nyc_tracts', place: 'geoid', color: 'score',
        filter: (r) => r.view === 'Exclusion index', label: 'Exclusion index by tract, New York' }) },
    { key: 'multiscale-gwr', title: 'MGWR', note: 'One bandwidth per predictor', href: '/projects/multiscale-gwr/',
      basis: 'Public data', svg: bandwidthBars() },
    { key: 'implied-vol-var', title: 'Option-Implied VaR', note: 'Breach ratio of 13 models on 7 pairs', href: '/projects/implied-vol-var/',
      basis: 'Published results', svg: breachDots() },
    { key: 'plimsoll', title: 'Plimsoll', note: 'Worst Basel zone per year, 1993 to 2026', href: '/projects/plimsoll/',
      basis: 'Public data', svg: zoneStrip() },
    { key: 'desk', demo: true, title: 'Desk dashboard', note: 'A portfolio desk on a generated book', href: '/demos/desk/',
      basis: 'Simulated', svg: deskThumb() },
    { key: 'city-dash', demo: true, title: 'City Indices dashboard', note: 'Four index views by borough, ACS data', href: '/demos/city-indices/',
      basis: 'Public data', svg: boroughMultiples() },
  ];
}
