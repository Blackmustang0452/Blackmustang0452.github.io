import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';

test('publishing tolerates previously removed outputs, stages real deletions and preserves shared source images', async () => {
  const temporary = await mkdtemp(join(tmpdir(), 'blog-generated-'));
  const repo = join(temporary, 'repo');
  const origin = join(temporary, 'origin.git');
  const run = (command, args, cwd = repo, env = {}) => {
    const result = spawnSync(command, args, { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return result.stdout.trim();
  };
  const put = async (path, content) => {
    await mkdir(dirname(join(repo, path)), { recursive: true });
    await writeFile(join(repo, path), content);
  };
  try {
    await mkdir(repo);
    run('git', ['init', '--bare', '--initial-branch=main', origin], temporary);
    run('git', ['init', '--initial-branch=main']);
    run('git', ['config', 'user.name', 'Test']);
    run('git', ['config', 'user.email', 'test@example.com']);
    await put('.site-build-files.json', JSON.stringify(['notes/already-removed/index.html', '_astro/obsolete.webp', 'notes/index.html']));
    await put('_astro/obsolete.webp', 'obsolete generated image');
    await put('notes/index.html', 'old index');
    const image = 'site-src/src/content/articles/interpretability/attachment/1.webp';
    await put(image, 'shared source image');
    await put('site-src/src/content/articles/interpretability/SAEREC.md', '# SAERec\n\n![](attachment/1.webp)');
    await put('site-src/scripts/commit-generated.mjs', await readFile(new URL('../scripts/commit-generated.mjs', import.meta.url)));
    run('git', ['add', '.']); run('git', ['commit', '-m', 'initial']);
    run('git', ['remote', 'add', 'origin', origin]); run('git', ['push', '-u', 'origin', 'main']);

    await rm(join(repo, '_astro/obsolete.webp'));
    await put('_astro/current.webp', 'current generated image');
    await put('notes/index.html', 'index without removed article');
    await put('.site-build-files.json', JSON.stringify(['_astro/current.webp', 'notes/index.html']));
    const output = join(temporary, 'output');
    run(process.execPath, ['site-src/scripts/commit-generated.mjs'], repo, { GITHUB_OUTPUT: output });
    const changed = run('git', ['diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD']).split('\n').sort();
    assert.deepEqual(changed, ['.site-build-files.json', '_astro/current.webp', '_astro/obsolete.webp', 'notes/index.html']);
    assert.equal(await readFile(join(repo, image), 'utf8'), 'shared source image');
    assert.equal(run('git', ['status', '--porcelain']), '');
    const head = run('git', ['rev-parse', 'HEAD']);
    assert.equal(run('git', ['rev-parse', 'origin/main']), head);
    run(process.execPath, ['site-src/scripts/commit-generated.mjs'], repo, { GITHUB_OUTPUT: output });
    assert.equal(run('git', ['rev-parse', 'HEAD']), head, 'a repeated build should not create an extra commit');
  } finally { await rm(temporary, { recursive: true, force: true }); }
});
