import { glob } from 'astro/loaders';
import { fileURLToPath } from 'node:url';
import { articleDefaults } from './article-defaults.js';

export function articleLoader() {
  const base = new URL('../content/articles/', import.meta.url);
  const loader = glob({
    pattern: '**/*.md', base,
    // Use file paths as collection IDs, then validate public URLs separately.
    // This prevents duplicate frontmatter slugs from silently replacing an entry.
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  });
  return {
    name: 'blog-article-loader',
    load(context) {
      return loader.load({
        ...context,
        // Refresh cached metadata when the automatic defaults change, even if
        // an author's Markdown file itself has not been edited.
        generateDigest: contents => context.generateDigest({ contents, defaultsVersion: 3 }),
        async parseData(options) {
          const data = await articleDefaults(options.data, options.filePath, fileURLToPath(base));
          return context.parseData({ ...options, data });
        },
      });
    },
  };
}
