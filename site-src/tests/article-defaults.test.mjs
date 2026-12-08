import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { articleDefaults, dateInShanghai, documentTitle, filenameSlug, remarkDocumentTitle } from '../src/loaders/article-defaults.js';

test('ordinary Markdown uses its title and supports Chinese filenames', () => {
  assert.equal(documentTitle('# 一次观察\n\n正文', 'fallback'), '一次观察');
  assert.equal(documentTitle('---\ndraft: true\n---\n\n# **一段** [文字](https://example.com)\n', 'fallback'), '一段 文字');
  assert.equal(documentTitle('正文没有一级标题', '无标题文件'), '无标题文件');
  assert.equal(filenameSlug('神经元的一次观察'), '神经元的一次观察');
  assert.equal(filenameSlug('My new article!'), 'my-new-article');
  assert.match(filenameSlug('!!!'), /^article-[a-f0-9]{10}$/);
});

test('publication date uses Shanghai calendar day', () => {
  assert.equal(dateInShanghai('2026-12-08T17:00:00Z'), '2026-12-09');
});

test('Markdown document title is rendered once by the article template', () => {
  const tree = { children: [{ type: 'heading', depth: 1 }, { type: 'heading', depth: 2 }] };
  remarkDocumentTitle()(tree);
  assert.deepEqual(tree.children, [{ type: 'heading', depth: 2 }]);
});

test('folder selects the section, explicit drafts win, and original Git date survives edits', async () => {
  const base = await mkdtemp(join(tmpdir(), 'blog-import-'));
  const git = (args, env = {}) => {
    const result = spawnSync('git', args, { cwd: base, encoding: 'utf8', env: { ...process.env, ...env } });
    assert.equal(result.status, 0, result.stderr);
  };
  try {
    await mkdir(join(base, 'safety'));
    const file = join(base, 'safety', '测试文章.md');
    await writeFile(file, '# 安全观察\n\n正文');
    git(['init', '-q']);
    git(['config', 'user.name', 'Test']); git(['config', 'user.email', 'test@example.com']);
    git(['add', '.']);
    git(['commit', '-qm', 'upload'], { GIT_AUTHOR_DATE: '2026-12-08T17:00:00Z', GIT_COMMITTER_DATE: '2026-12-08T17:00:00Z' });
    let data = await articleDefaults({}, file, base);
    assert.equal(data.category, 'safety'); assert.equal(data.type, '安全研究');
    assert.equal(data.slug, '测试文章'); assert.equal(data.title, '安全观察');
    assert.equal(data.date, '2026-12-09'); assert.equal(data.draft, false);
    await writeFile(file, '# 更新标题\n\n正文');
    git(['add', '.']);
    git(['commit', '-qm', 'edit'], { GIT_AUTHOR_DATE: '2026-12-12T00:00:00Z', GIT_COMMITTER_DATE: '2026-12-12T00:00:00Z' });
    data = await articleDefaults({ draft: true }, file, base);
    assert.equal(data.date, '2026-12-09'); assert.equal(data.title, '更新标题'); assert.equal(data.draft, true);
    data = await articleDefaults({ category: 'essays', title: '自定义标题', slug: 'custom', date: '2025-01-01' }, file, base);
    assert.equal(data.category, 'essays'); assert.equal(data.title, '自定义标题');
    assert.equal(data.slug, 'custom'); assert.equal(data.date, '2025-01-01');
  } finally { await rm(base, { recursive: true, force: true }); }
});
