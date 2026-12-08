import { spawnSync } from 'node:child_process';
import { readFile, appendFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
function git(args, allowFailure = false) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0 && !allowFailure) throw new Error(result.stderr || `git ${args[0]} failed`);
  return result;
}
async function output(values) {
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, Object.entries(values).map(([k,v]) => `${k}=${v}\n`).join(''));
}

git(['fetch', 'origin', 'main']);
const sourceSha = git(['rev-parse', 'HEAD']).stdout.trim();
if (sourceSha !== git(['rev-parse', 'origin/main']).stdout.trim()) {
  console.log('Newer uploads arrived during the build. The queued run will publish them.');
  await output({ superseded: 'true' });
} else {
  const files = JSON.parse(await readFile(new URL('../../.site-build-files.json', import.meta.url), 'utf8'));
  const previous = JSON.parse(git(['show', 'HEAD:.site-build-files.json']).stdout);
  const paths = [...new Set([...files, ...previous, '.site-build-files.json'])];
  for (const path of paths) {
    if (path !== '.site-build-files.json' && (!/^(?:index\.html|rss\.xml|favicon\.ico|(?:_astro|assets|about|notes|research|essays)\/[^\\]+)$/.test(path) || path.split('/').includes('..'))) {
      throw new Error('Refusing to commit a non-generated path: ' + path);
    }
  }
  // A user may have already deleted a generated file without updating the old
  // manifest. Skip paths absent from both the new build and Git's index; still
  // stage tracked deletions and newly generated files.
  const current = new Set([...files, '.site-build-files.json']);
  const tracked = new Set(git(['ls-files', '-z']).stdout.split('\0'));
  const stagePaths = paths.filter(path => current.has(path) || tracked.has(path));
  git(['add', '-A', '--', ...stagePaths.map(path => ':(literal)' + path)]);
  const changed = git(['diff', '--cached', '--quiet'], true);
  if (changed.status !== 0 && changed.status !== 1) throw new Error(changed.stderr);
  if (changed.status === 1) {
    git(['config', 'user.name', 'github-actions[bot]']);
    git(['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com']);
    git(['commit', '-m', 'Build blog from uploaded Markdown']);
    const pushed = git(['push', 'origin', 'HEAD:main'], true);
    if (pushed.status !== 0) {
      git(['fetch', 'origin', 'main']);
      if (git(['rev-parse', 'origin/main']).stdout.trim() !== sourceSha) {
        console.log('A newer upload won the push race. Its queued run will publish the latest content.');
        await output({ superseded: 'true' });
        process.exit(0);
      }
      throw new Error(pushed.stderr);
    }
  }
  const sha = git(['rev-parse', 'HEAD']).stdout.trim();
  console.log('Prepared website commit: ' + sha);
  await output({ superseded: 'false', sha });
}
