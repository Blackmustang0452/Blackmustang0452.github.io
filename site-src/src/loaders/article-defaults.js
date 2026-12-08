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

function documentBody(contents) {
  return contents.replace(/^\uFEFF/, '').replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '').trimStart();
}

export function documentTitle(contents, fallback) {
  const body = documentBody(contents);
  const heading = /^#\s+(.+?)(?:\s+#+)?\s*(?:\r?\n|$)/.exec(body);
  return heading ? heading[1].replace(/!?(?:\[([^\]]+)\])\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim() : fallback;
}

function proseBody(contents) {
  let fence;
  let displayMath = false;
  return documentBody(contents).replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/).map(line => {
    const marker = /^\s{0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      return '';
    }
    if (marker) { fence = marker[1]; return ''; }
    if (/^\s*\$\$\s*$/.test(line)) { displayMath = !displayMath; return ''; }
    return displayMath ? '' : line;
  }).join('\n');
}

function plainText(text) {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(?<!\\)\$[^\n$]+\$/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/^\s{0,3}(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+[.)]\s+)/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ').trim();
}

export function documentPreview(contents) {
  const prose = proseBody(contents);
  const text = plainText(prose);
  const han = (text.match(/\p{Script=Han}/gu) || []).length;
  const words = (text.replace(/\p{Script=Han}/gu, ' ').match(/[\p{L}\p{N}]+/gu) || []).length;
  const minutes = Math.max(1, Math.ceil(han / 400 + words / 200));
  let subtitle = '';
  for (const paragraph of prose.split(/\n\s*\n/)) {
    // Excerpts come from prose, never a heading, list, table, image or link definition.
    if (/^\s*(?:#{1,6}\s|>|[-*+]\s|\d+[.)]\s|\||!\[|\[[^\]]+\]:|<)/.test(paragraph)) continue;
    if (/(?<!\\)\$[^\n$]+\$/.test(paragraph) || /^\s*(?:-{3,}|_{3,}|\*{3,})\s*$/.test(paragraph)) continue;
    const candidate = plainText(paragraph);
    if (!candidate) continue;
    const characters = [...candidate];
    subtitle = characters.length > 120 ? characters.slice(0, 120).join('') + '…' : candidate;
    break;
  }
  return { subtitle, time: `约 ${minutes} 分钟` };
}

export function filenameSlug(filename) {
  return filename.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')
    || 'article-' + createHash('sha256').update(filename).digest('hex').slice(0, 10);
}

export async function articleDefaults(data, filePath, base) {
  const contents = await readFile(filePath, 'utf8');
  const preview = documentPreview(contents);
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
    title: data.title ?? documentTitle(contents, file),
    subtitle: data.subtitle ?? preview.subtitle,
    time: data.time ?? preview.time,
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
