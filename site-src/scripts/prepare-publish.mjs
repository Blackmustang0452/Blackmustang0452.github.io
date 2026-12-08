import { spawnSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(source, '..');
const dist = resolve(source, 'dist');
const manifest = resolve(root, '.site-build-files.json');
// Run Astro through Node so the same task works from GitHub Desktop/VS Code on Windows.
const result = spawnSync(process.execPath, [resolve(source, 'node_modules/astro/bin/astro.mjs'), 'build'], {
  cwd: source, stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status || 1);

async function listFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = prefix + entry.name;
    if (entry.isDirectory()) files.push(...await listFiles(resolve(directory, entry.name), relative + '/'));
    else if (entry.isFile()) files.push(relative);
    else throw new Error('构建产物中不应包含符号链接：' + relative);
  }
  return files.sort();
}

function generatedPath(relative) {
  const target = resolve(root, relative);
  const allowed = /^(?:index\.html|rss\.xml|favicon\.ico|(?:_astro|assets|about|notes|research|essays)\/[^\\]+)$/;
  if (!allowed.test(relative) || relative.split('/').includes('..') || !target.startsWith(root + sep)) {
    throw new Error('拒绝同步非网站产物路径：' + relative);
  }
  return target;
}

const files = await listFiles(dist);
let previous = [];
try { previous = JSON.parse(await readFile(manifest, 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
if (!Array.isArray(previous)) throw new Error('构建文件清单格式不正确');
// Validate all paths before modifying any root files. Only remove previously generated files.
for (const relative of [...files, ...previous]) generatedPath(relative);
for (const relative of files) {
  const target = generatedPath(relative);
  await mkdir(dirname(target), { recursive: true });
  await cp(resolve(dist, relative), target);
}
const current = new Set(files);
for (const relative of previous) {
  if (!current.has(relative)) await rm(generatedPath(relative), { force: true });
}
await writeFile(manifest, JSON.stringify(files, null, 2) + '\n');
console.log('\n发布文件已准备好。打开 GitHub Desktop，检查更改后 Commit to main → Push origin。');
