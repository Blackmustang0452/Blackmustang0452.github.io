import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import { remarkDocumentTitle } from './src/loaders/article-defaults.js';
export default defineConfig({
  site: 'https://blackmustang0452.github.io', trailingSlash: 'always',
  markdown: { processor: unified({ remarkPlugins: [remarkDocumentTitle] }) },
});
