import test from 'node:test';
import assert from 'node:assert/strict';
import { coverTheme, coverId, coverUrl, renderCover, usesAutomaticCover } from '../src/data/article-covers.js';

const post = { category: 'interpretability', slug: 'sae-reading', title: 'SAE 稀疏特征', tags: [] };

test('cover themes use specific title/tag topics before excerpts and category fallbacks', () => {
  for (const [title, theme] of [['SAERec', 'sae'], ['扩散模型与 SAE', 'diffusion'], ['注意力机制', 'attention'], ['密码学进展', 'cryptography'], ['安全边界', 'security']]) {
    assert.equal(coverTheme({ ...post, title }), theme);
  }
  assert.equal(coverTheme({ ...post, title: '一次观察', tags: ['TopK'] }), 'sae');
  assert.equal(coverTheme({ ...post, title: '一次观察', subtitle: '去噪过程' }), 'diffusion');
  assert.equal(coverTheme({ ...post, title: '日常', category: 'essays' }), 'essays');
  assert.equal(coverTheme({ ...post, coverTheme: 'attention' }), 'attention');
});

test('stable identities produce reproducible, distinct illustrations without title text', () => {
  assert.equal(renderCover(post), renderCover({ ...post }));
  assert.equal(renderCover(post), renderCover({ ...post, subtitle: '同主题的新简介' }));
  assert.equal(coverId(post), coverId({ ...post }));
  assert.notEqual(renderCover(post), renderCover({ ...post, slug: 'another-sae-reading' }));
  assert.notEqual(coverId(post), coverId({ ...post, coverVariant: 1 }));
  const ids = new Set(Array.from({ length: 40 }, (_, i) => coverId({ ...post, slug: 'sae-' + i })));
  const images = new Set(Array.from({ length: 40 }, (_, i) => renderCover({ ...post, slug: 'sae-' + i })));
  assert.equal(ids.size, 40); assert.equal(images.size, 40);
  assert.match(coverUrl(post), /^\/assets\/covers\/[a-f0-9]{20}\.svg$/);
  assert.doesNotMatch(renderCover(post), /<text\b|SAE 稀疏特征/);
});

test('explicit local images and legacy cover selections take precedence', () => {
  assert.equal(usesAutomaticCover(post), true);
  assert.equal(usesAutomaticCover({ ...post, coverIndex: 0 }), false);
  assert.equal(usesAutomaticCover({ ...post, cover: { src: '/local.webp' } }), false);
});

test('manuscript strings never enter SVG markup, URLs or executable content', () => {
  const hostile = { category: 'essays', slug: '"><script>alert(1)</script>', title: '</title><script>alert(1)</script>', tags: ['https://evil.example'], subtitle: '<image href="https://evil.example">', coverTheme: '" onload="alert(1)' };
  const svg = renderCover(hostile);
  assert.match(svg, /^<svg /);
  assert.doesNotMatch(svg, /<script|onload|alert|evil\.example|<image|foreignObject|href=|url\(|NaN|undefined/);
  assert.match(coverUrl(hostile), /^\/assets\/covers\/[a-f0-9]{20}\.svg$/);
});
