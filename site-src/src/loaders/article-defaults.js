import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { basename, dirname, relative } from 'node:path';

export function dateInShanghai(value) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(value));
  const get = type => parts.find(part => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function documentTitle(contents, fallback) {
  const body = contents.replace(/^\uFEFF/, '').replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '').trimStart();
  const heading = /^#\s+(.+?)(?:\s+#+)?\s*(?:\r?\n|$)/.exec(body);
  return heading ? heading[1].replace(/!?(?:\[([^\]]+)\])\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim() : fallback;
}

export function filenameSlug(filename) {
  return filename.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')
    || 'article-' + createHash('sha256').update(filename).digest('hex').slice(0, 10);
}

export async function articleDefaults(data, filePath, base) {
  const file = basename(filePath, '.md');
  const folder = relative(base, filePath).split(/[\\/]/)[0];
  const category = data.category ?? (['interpretability', 'safety', 'essays'].includes(folder) ? folder : 'essays');
  let date = data.date;
  if (date === undefined) {
    const history = spawnSync('git', ['log', '--follow', '--diff-filter=A', '--format=%aI', '--', filePath], {
      cwd: dirname(filePath), encoding: 'utf8',
    });
    const created = history.status === 0 ? history.stdout.trim().split('\n').filter(Boolean).at(-1) : undefined;
    date = dateInShanghai(created || (await stat(filePath)).mtime);
  } else if (date instanceof Date) {
    date = date.toISOString().slice(0, 10);
  }
  return {
    ...data,
    slug: data.slug ?? filenameSlug(file),
    category,
    title: data.title ?? documentTitle(await readFile(filePath, 'utf8'), file),
    date,
    type: data.type ?? ({ interpretability: '研究笔记', safety: '安全研究', essays: '随笔' }[category]),
    // Uploading and committing an ordinary document is the user's publication action.
    // Explicit template drafts retain their original meaning.
    draft: data.draft ?? false,
  };
}

export function remarkDocumentTitle() {
  return tree => {
    if (tree.children[0]?.type === 'heading' && tree.children[0]?.depth === 1) tree.children.shift();
  };
}
