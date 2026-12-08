import { readFile, appendFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const repository = process.env.GITHUB_REPOSITORY;
const sha = process.env.BLOG_BUILD_SHA;
if (!/^[\w.-]+\/[\w.-]+$/.test(repository || '') || !/^[a-f0-9]{40}$/.test(sha || '') || !process.env.GH_TOKEN) {
  throw new Error('Expected GitHub Actions repository, build SHA and job token.');
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function api(path, method = 'GET') {
  const response = await fetch('https://api.github.com/repos/' + repository + path, {
    method,
    headers: { Authorization: 'Bearer ' + process.env.GH_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (!response.ok) throw new Error(`GitHub Pages ${method} ${path}: HTTP ${response.status} ${await response.text()}`);
  return response.json();
}
const site = await api('/pages');
if (site.build_type !== 'legacy' || site.source?.branch !== 'main' || site.source?.path !== '/') {
  throw new Error('Expected the existing main/root Pages source. No settings were changed.');
}
// GITHUB_TOKEN pushes do not trigger Pages automatically; explicitly request the build.
await api('/pages/builds', 'POST');
console.log('Requested Pages publication of ' + sha);
let built = false;
for (let attempt = 0; attempt < 48; attempt++) {
  const builds = await api('/pages/builds?per_page=20');
  const matching = builds.find(build => build.commit === sha);
  if (matching?.status === 'built') { built = true; break; }
  if (matching?.status === 'errored') throw new Error(matching.error?.message || 'Pages build failed');
  const head = await api('/git/ref/heads/main');
  if (head.object.sha !== sha) {
    console.log('Newer content is queued; the next run will publish and verify it.');
    process.exit(0);
  }
  console.log('Waiting for Pages: ' + (matching?.status || 'queued'));
  await wait(10000);
}
if (!built) throw new Error('Timed out waiting for the expected Pages commit to publish.');

const files = JSON.parse(await readFile(new URL('../../.site-build-files.json', import.meta.url), 'utf8'));
const hash = data => createHash('sha256').update(data).digest('hex');
let pending = [...files];
for (let attempt = 0; attempt < 18 && pending.length; attempt++) {
  const remaining = [];
  for (const path of pending) {
    const local = await readFile(new URL('../../' + path, import.meta.url));
    const url = new URL(path.split('/').map(encodeURIComponent).join('/'), site.html_url);
    url.searchParams.set('release', `${sha}-${attempt}`);
    try {
      const response = await fetch(url, { headers: { 'Cache-Control': 'no-cache' } });
      if (!response.ok || hash(Buffer.from(await response.arrayBuffer())) !== hash(local)) remaining.push(path);
    } catch { remaining.push(path); }
  }
  pending = remaining;
  if (pending.length) { console.log(`Waiting for ${pending.length} live files to update.`); await wait(10000); }
}
if (pending.length) throw new Error('Live files did not match the build: ' + pending.join(', '));
console.log(`Verified all ${files.length} published files at ${site.html_url}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `### 博客已发布\n\n[查看网站](${site.html_url})\n\n已核对 ${files.length} 个线上文件。发布提交：\`${sha}\`。\n`);
}
