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
 *  - stats     : 1–4 key figures, listed in the project page's facts column
 *  - featured  : unused since 2026-12-20 (the home band follows src/lib/figures/thumbs.ts)
 *  - order     : sort key within the projects index (low = first)
 *  - repo      : GitHub URL (private links allowed); omit to hide the button
 *  - status    : public | private | research (controls the badge)
 *  - basis     : published | public-data | simulated. What the page's figures
 *                show; required once the page has a figure, and printed in
 *                front of every figure's source line.
 */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string().max(220),
    domain: z.enum(['gensler', 'urban', 'spatial', 'finance']),
    stack: z.array(z.string()),
    stats: z
      .array(z.object({ value: z.string(), label: z.string() }))
      .min(1)
      .max(4),
    featured: z.boolean().default(false),
    order: z.number().default(99),
    repo: z.url().optional(),
    status: z.enum(['public', 'private', 'research']).default('public'),
    basis: z.enum(['published', 'public-data', 'simulated']).optional(),
  }),
});

export const collections = { projects };
