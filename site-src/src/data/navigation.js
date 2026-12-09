// This is the reading hierarchy; /notes/ belongs under the interpretability section
// even though the public URLs don't share a common path prefix.
const home = { label: '首页', href: '/' };
const interpretability = { label: '机制可解释性', href: '/research/interpretability/' };
const notes = { label: '研究笔记', href: '/notes/' };
const safety = { label: 'AI 安全', href: '/research/ai-safety/' };
const essays = { label: '散文随笔', href: '/essays/' };
const about = { label: '关于我', href: '/about/' };

const sections = new Map([
  ['/', [home]],
  [interpretability.href, [home, interpretability]],
  [notes.href, [home, interpretability, notes]],
  [safety.href, [home, safety]],
  [essays.href, [home, essays]],
  [about.href, [home, about]],
]);
const articleParents = new Map([
  ['interpretability', notes.href], ['safety', safety.href], ['essays', essays.href],
]);

export function getPageTrail(pathname, title, articleCategory) {
  const path = pathname.replace(/\/+$/, '') + '/';
  if (articleCategory) {
    const parent = articleParents.get(articleCategory);
    if (!parent || !title) throw new Error('缺少文章所属栏目或标题：' + path);
    return [...sections.get(parent), { label: title, href: path }];
  }
  return sections.get(path) ?? [home, { label: title || '当前页面', href: path }];
}
