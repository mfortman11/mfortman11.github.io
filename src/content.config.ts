// Content collections — Astro 5/6 content layer API.
//
// All three collections use the file() loader pointed at a single YAML file —
// keeps every case study / blurb in one place instead of a folder of stubs.
//
// Schemas validate at build time; mismatch fails the build with a precise
// pointer to the offending entry.

import { defineCollection } from 'astro:content';
import { z } from 'astro:schema';
import { file } from 'astro/loaders';
import yaml from 'yaml';

const yamlParser = (text: string) => yaml.parse(text);

const work = defineCollection({
  loader: file('src/data/work.yml', { parser: yamlParser }),
  schema: z.object({
    title: z.string(),
    // 1–2 sentences shown on the project card.
    summary: z.string(),
    // "Lead frontend", "Solo", etc.
    role: z.string(),
    year: z.number().int(),
    tags: z.array(z.string()).default([]),
    links: z
      .array(
        z.object({
          label: z.string(),
          url: z.string().url(),
        }),
      )
      .default([]),
    // Surface on home page.
    featured: z.boolean().default(false),
    // Manual sort override; lower comes first.
    order: z.number().int().default(0),
    // Case-study body. Free-form paragraphs + a bullet list. Inline markdown
    // (bold, code) inside strings is rendered as-is by the detail page.
    whatItIs: z.string(),
    built: z.array(z.string()).default([]),
    whatNext: z.string(),
  }),
});

const pokemonType = z.enum([
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
]);

const pokemon = defineCollection({
  loader: file('src/data/pokemon.yml', { parser: yamlParser }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      dex: z.number().int().positive(),
      types: z.array(pokemonType).min(1).max(2),
      // Local file under src/assets, path relative to this config. Routed
      // through astro:assets so the 475px source ships as a resized WebP.
      sprite: image(),
      role: z.string(),
      // Squad position 1–6.
      order: z.number().int().min(1).max(6),
      // 1–2 sentences shown in the hex hover/focus reveal.
      blurb: z.string(),
    }),
});

const nba = defineCollection({
  loader: file('src/data/nba.yml', { parser: yamlParser }),
  schema: z.object({
    name: z.string(),
    // Primary position — feeds the position depth chart on the guide page.
    position: z.enum(['PG', 'SG', 'SF', 'PF', 'C']),
    // My personal rank, 1–25.
    rank: z.number().int().min(1).max(25),
    // Where the broader basketball internet tends to put them. Optional so
    // a newer player without consensus yet can be ranked without forcing one.
    consensusRank: z.number().int().min(1).max(50).optional(),
    // "1980s", "2000s–2010s", etc.
    era: z.string(),
    teams: z.array(z.string()),
    accolades: z.array(z.string()).default([]),
    photo: z.string().optional(),
    // Free-form take rendered in the card body. Supports paragraph breaks
    // (YAML blank lines fold to paragraph breaks with the `>` scalar).
    blurb: z.string(),
  }),
});

const experienceTech = z.object({
  name: z.string(),
  icon: z.string().optional(),
});

const experienceHighlight = z.object({
  title: z.string(),
  description: z.string().optional(),
  url: z.string().url(),
  kind: z.enum(['talk', 'press', 'launch', 'recognition']),
  icon: z.string().optional(),
});

const experienceRole = z.object({
  title: z.string(),
  // One-line summary shown on the home page.
  summary: z.string(),
  icon: z.string().optional(),
  repo: z.string().url().optional(),
  tech: z.array(experienceTech).default([]),
  accomplishments: z.array(z.string()).default([]),
  highlights: z.array(experienceHighlight).default([]),
});

const experience = defineCollection({
  loader: file('src/data/experience.yml', { parser: yamlParser }),
  schema: ({ image }) =>
    z.object({
      company: z.string(),
      location: z.string(),
      period: z.string(),
      // Short muted aside after the period, e.g. "Acquired by IBM".
      note: z.string().optional(),
      // Iconify glyph name, or `logo` for a raster brand tile under src/assets/logos.
      icon: z.string().optional(),
      logo: image().optional(),
      // Sort key; lower comes first.
      order: z.number().int(),
      roles: z.array(experienceRole),
    }),
});

export const collections = { work, pokemon, nba, experience };
