import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import { remarkDocumentTitle } from './src/loaders/article-defaults.js';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
export default defineConfig({
  site: 'https://blackmustang0452.github.io', trailingSlash: 'always',
  markdown: { processor: unified({
    remarkPlugins: [remarkDocumentTitle, remarkMath],
    rehypePlugins: [rehypeKatex],
  }) },
});
