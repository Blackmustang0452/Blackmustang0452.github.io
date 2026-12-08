import { defineCollection, z } from 'astro:content';
import { articleLoader } from './loaders/articles.js';

const articles = defineCollection({
  loader: articleLoader(),
  schema: ({ image }) => z.object({
    slug: z.string().regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u, '文章地址只能使用文字、数字和连字符'),
    category: z.enum(['interpretability', 'safety', 'essays']),
    title: z.string().min(1),
    subtitle: z.string().default(''),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
      const parsed = new Date(value + 'T00:00:00Z');
      return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
    }, '请使用有效的 YYYY-MM-DD 日期'),
    type: z.string().default('研究笔记'),
    time: z.string().default(''),
    tags: z.array(z.string()).default([]),
    takeaway: z.string().default(''),
    order: z.number().default(100),
    cover: image().optional(),
    coverIndex: z.number().int().min(0).max(2).optional(),
    coverTheme: z.enum(['sae', 'diffusion', 'attention', 'cryptography', 'security', 'essays', 'networks']).optional(),
    coverVariant: z.number().int().min(0).max(999).default(0),
    draft: z.boolean().default(true),
    refs: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
  }),
});

export const collections = { articles };
