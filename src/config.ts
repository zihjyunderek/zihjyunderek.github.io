/**
 * Site-wide configuration, the only file to touch when identity,
 * links, or wording change. Every SEO input (title, description,
 * keywords, names) lives here; layouts and JSON-LD read from it.
 */
export const SITE = {
  url: 'https://zihjyunderek.github.io',
  name: 'Zih-Jyun Huang (Derek)',
  /**
   * Legal Chinese name. Never rendered: the site is English-only in visible
   * text. It lives in <title>, the meta description, keywords, and JSON-LD
   * `alternateName`, which is where the 黃子竣 query is answered.
   */
  alternateName: '黃子竣',
  shortName: 'Derek Huang',
  jobTitle: 'Project Consultant',
  /** Current employer. Leave '' between roles; JSON-LD then omits worksFor. */
  org: '',
  title: 'Zih-Jyun (Derek) Huang 黃子竣',
  description:
    'Portfolio of Zih-Jyun (Derek) Huang (黃子竣): spatial statistics, urban analytics, quantitative risk. Formerly Gensler Research Institute, incoming risk management MA at CTBC Bank.',
  email: 'derek4953098@gmail.com',
  github: 'https://github.com/zihjyunderek',
  linkedin: 'https://www.linkedin.com/in/derekhuang0426/',
  /**
   * SEO keywords, ordered name → method → affiliation.
   * Bilingual on purpose: the Chinese legal name is the highest-value
   * query. Add new terms here only; nothing else needs to change.
   */
  keywords: [
    'Zih-Jyun Huang',
    'Derek Huang',
    '黃子竣',
    'Huang Zih-Jyun',
    'spatial statistics',
    'MGWR',
    'geographically weighted regression',
    'GWPCA',
    'city research',
    'urban analytics',
    'Value at Risk',
    'implied volatility',
    'quantitative finance',
    'risk management',
    'Python',
    'data science portfolio',
    'Gensler Research Institute',
    'CTBC Bank',
    'National Chengchi University',
    'National Taiwan University',
    '空間統計',
    '風險管理',
    '資料科學',
  ],
} as const;

/**
 * Stable JSON-LD node identifiers. Every structured-data block on the
 * site points at these, so a crawler merges the Person and WebSite nodes
 * it meets on different pages into one entity instead of many look-alikes.
 */
export const PERSON_ID = `${SITE.url}/#person`;
export const WEBSITE_ID = `${SITE.url}/#website`;

/**
 * Display labels for the project areas, in the order the projects page lists
 * them (sentence case, per site rules). Project names follow the area:
 * Gensler-*, city research-*, GW-* and the spatial methods, then finance. An area with
 * no project (urban) is skipped.
 */
export const DOMAINS: Record<string, string> = {
  gensler: 'Gensler',
  city: 'city research',
  urban: 'Urban analytics',
  spatial: 'Geospatial statistics',
  finance: 'Quantitative finance',
};
