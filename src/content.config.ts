import { defineCollection } from "astro:content";
import { z } from "zod";
import { glob } from "astro/loaders";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
  schema: z.object({
    code: z.string().length(3),
    client: z.string(),
    name: z.string(),
    year: z.string(),
    tags: z.array(z.string()).min(3).max(5),
    accentColor: z.string().optional(),
    repo: z.url().optional(),
    live: z.url().optional(),
    summary: z.string(),
    /**
     * Which band the project sits in on the Work grid.
     * "production" is work that shipped and is running for someone else;
     * "personal" is built to learn. The distinction is the whole point of
     * the split, so it lives in the content rather than in the component.
     */
    category: z.enum(["production", "personal"]),
    /** Optional shorter title for the Work tile, when the full name is long. */
    shortName: z.string().optional(),
    /** Short one-or-two-line outcome, used on the Work bento tiles. */
    tagline: z.string(),
    stack: z.array(z.string()),
    metrics: z
      .array(z.object({ label: z.string(), value: z.string() }))
      .optional(),
    /** Optional measured latency breakdown for the case study chart. */
    latency: z
      .array(z.object({ label: z.string(), ms: z.number().nullable() }))
      .optional(),
    order: z.number(),
  }),
});

const services = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/services" }),
  schema: z.object({
    code: z.string(),
    abbr: z.string().length(3),
    name: z.string(),
    skills: z.array(z.string()).min(3).max(6),
    from: z.string().length(3),
    to: z.string().length(3),
    order: z.number(),
  }),
});

/**
 * Secondary projects — the "More builds" list on /lab.
 *
 * Deliberately lighter than `projects`: a line of context and a link out,
 * not a case study. `stack` is optional so a build can be shown without
 * claiming its technology as a skill — see eryx-hardware.
 */
const builds = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/builds" }),
  schema: z.object({
    name: z.string(),
    kind: z.enum(["Personal", "Freelance", "Challenge", "Assignment"]),
    year: z.string(),
    blurb: z.string(),
    stack: z.array(z.string()).optional(),
    repo: z.url(),
    live: z.url().optional(),
    order: z.number(),
  }),
});

export const collections = { projects, services, builds };
