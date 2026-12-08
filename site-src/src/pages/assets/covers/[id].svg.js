import { getArticles } from '../../../data/articles.js';
import { coverId, renderCover, usesAutomaticCover } from '../../../data/article-covers.js';

export async function getStaticPaths() {
  return (await getArticles()).filter(usesAutomaticCover).map(post => ({ params: { id: coverId(post) }, props: { post } }));
}

export function GET({ props }) {
  return new Response(renderCover(props.post), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  });
}
