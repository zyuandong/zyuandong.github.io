import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { jekyllLoader } from './lib/jekyll-loader';

const postSchema = z.object({
  title: z.string(),
  category: z.string().default(''),
  tags: z.array(z.string()).default([]),
  date: z.date(),
  updateTime: z.date().optional(),
  excerpt: z.string(),
  draft: z.boolean(),
});

const posts = defineCollection({
  loader: jekyllLoader({ dirName: '_posts', draft: false }),
  schema: postSchema,
});

const drafts = defineCollection({
  loader: jekyllLoader({ dirName: '_drafts', draft: true }),
  schema: postSchema,
});

export const collections = { posts, drafts };
