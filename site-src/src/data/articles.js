import { getCollection } from 'astro:content';

const prefixes = { interpretability: '/notes/', safety: '/research/ai-safety/', essays: '/essays/' };

export async function getArticles(category) {
  const entries = await getCollection('articles');
  const seen = new Set();
  for (const entry of entries) {
    const key = entry.data.category + '/' + entry.data.slug;
    if (seen.has(key)) throw new Error('重复的文章地址：' + key);
    seen.add(key);
  }
  return entries
    .filter(entry => (!category || entry.data.category === category) && (!entry.data.draft || import.meta.env.DEV))
    .map(entry => ({ ...entry.data, entry, url: prefixes[entry.data.category] + entry.data.slug + '/' }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order || a.slug.localeCompare(b.slug));
}

export function formatDate(date) {
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(date + 'T00:00:00Z'));
}
