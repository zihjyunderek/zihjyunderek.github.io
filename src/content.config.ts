import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Projects live in `src/content/projects/`, one file per project: `.md`,
 * or `.mdx` when the page shows figures (`<Figure />`, see Figure.astro).
 * Adding a project to the site = adding ONE file. No code changes.
 *
 * Frontmatter contract (validated at build time — typos fail the build):
 *  - title     : project name shown everywhere
 *  - tagline   : one-line summary (also used as the page meta description)
 *  - domain    : gensler | urban | spatial | finance (labels and order: DOMAINS in config.ts)
 *  - stack     : tech list, rendered as a comma-separated line
 *  - abstract  : question, data, method and main result in one paragraph, set under the title
 *  - keywords  : 3–6 subject terms, printed under the abstract
 *  - featured  : unused since 2026-12-20 (the home band follows src/lib/figures/thumbs.ts)
 *  - order     : sort key within the projects index (low = first)
 *  - repo      : GitHub URL (private links allowed); omit to hide the button
 *  - site      : the project's own website, if it has one; adds a second button
 *  - status    : public | private | research (controls the badge)
 *  - basis     : published | public-data | simulated. What the page's figures
 *                show; required once the page has a figure, and printed in
 *                front of every figure's source line.
 *
 * The body follows the outline of a research paper, the same on every page
 * (OUTLINE below): these `##` sections in this order, with `###` parts under
 * Methods and Results where a page needs them. A page that departs from it
 * fails the build (src/pages/projects/[slug].astro).
 */
export const OUTLINE = [
  'Introduction', 'Data', 'Methods', 'Results', 'Discussion', 'Data and code availability', 'References',
] as const;

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string().max(220),
    domain: z.enum(['gensler', 'urban', 'spatial', 'finance']),
    stack: z.array(z.string()),
    abstract: z.string().min(200).max(1100),
    keywords: z.array(z.string()).min(3).max(6),
    featured: z.boolean().default(false),
    order: z.number().default(99),
    repo: z.url().optional(),
    site: z.url().optional(),
    status: z.enum(['public', 'private', 'research']).default('public'),
    basis: z.enum(['published', 'public-data', 'simulated']).optional(),
  }),
});

export const collections = { projects };
