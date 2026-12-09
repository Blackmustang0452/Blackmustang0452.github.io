import test from 'node:test';
import assert from 'node:assert/strict';
import { getPageTrail } from '../src/data/navigation.js';

test('home has no parent; all section pages and archives name their actual parents', () => {
  const pages = new Map([
    ['/', ['首页']], ['/about/', ['首页', '关于我']],
    ['/research/interpretability/', ['首页', '机制可解释性']],
    ['/notes/', ['首页', '机制可解释性', '研究笔记']],
    ['/research/ai-safety/', ['首页', 'AI 安全']], ['/essays/', ['首页', '散文随笔']],
  ]);
  for (const [path, labels] of pages) {
    const trail = getPageTrail(path);
    assert.deepEqual(trail.map(c => c.label), labels);
    assert.equal(trail.at(-1).href, path);
    assert.deepEqual(getPageTrail(path.slice(0, -1)), trail);
  }
  assert.equal(getPageTrail('/notes/').at(-2).href, '/research/interpretability/');
});

test('all article categories have deterministic parents and display the article title', () => {
  for (const [category, parent] of Object.entries({
    interpretability: '/notes/', safety: '/research/ai-safety/', essays: '/essays/'
  })) {
    const title = '一个很长的中文标题：研究 & 实验';
    const path = parent + 'reading/';
    const trail = getPageTrail(path, title, category);
    assert.deepEqual(trail.slice(0,-1), getPageTrail(parent));
    assert.deepEqual(trail.at(-1), { label: title, href: path });
  }
  assert.throws(() => getPageTrail('/notes/missing/', '', 'interpretability'));
  assert.throws(() => getPageTrail('/lost/', 'Lost', 'unmapped'));
});

test('future simple pages fall back to home without creating a dead parent URL', () => {
  const trail = getPageTrail('/new-page/', '新页面');
  assert.deepEqual(trail.map(c => c.label), ['首页', '新页面']);
  assert.equal(trail.at(-2).href, '/');
});
