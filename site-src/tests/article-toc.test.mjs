import test from 'node:test';
import assert from 'node:assert/strict';
import { hasAuthoredNumber, usesAuthoredToc } from '../src/data/article-toc.js';

test('authored Chinese and Arabic section numbers are detected without treating dates as numbering', () => {
  for (const title of ['一、引言', '二. 方法', '1. 引言', '1、引言', '1.2 方法', '2.3.1 结果', '（一）背景', '(2) 讨论', '第一章 引言', 'IV. Results']) assert.equal(hasAuthoredNumber(title), true, title);
  for (const title of ['先看成果回答了什么问题', '12 月联合声明，公开证据的边界', '2026 年研究进展', '2026.12.9 日记', '3.5B 参数模型', 'AI 安全', '1/3.5 的计算成本']) assert.equal(hasAuthoredNumber(title), false, title);
});

test('numbered and mixed outlines suppress extra counters; unnumbered outlines retain them', () => {
  assert.equal(usesAuthoredToc([{ depth: 2, text: '一、引言' }, { depth: 2, text: '二、方法' }]), true);
  assert.equal(usesAuthoredToc([{ depth: 2, text: '引言' }, { depth: 2, text: '二、方法' }]), true);
  assert.equal(usesAuthoredToc([{ depth: 2, text: '研究' }, { depth: 3, text: '2.1 方法' }]), true);
  assert.equal(usesAuthoredToc([{ depth: 2, text: '研究' }, { depth: 2, text: '12 月联合声明' }]), false);
});
