---
slug: "from-dlm-scope-to-recommendation"
title: "从 DLM-Scope 到扩散推荐"
subtitle: "找到特征、改变预测、解释去噪过程，是三种不同的检验。"
date: "2026-12-08"
type: "论文笔记"
time: "约 5 分钟"
tags: ["SAE", "Diffusion recommendation", "Feature steering"]
takeaway: "一个特征可以改变最终排序，却未必告诉我们去噪模型如何使用它。需要检查中间预测，并追踪搜索过程对结果的贡献。"
category: "interpretability"
order: 2
coverIndex: 2
draft: false
refs: [{"label": "DLM-Scope · ICML 2026", "url": "https://proceedings.mlr.press/v306/wang26cr.html"}, {"label": "LLaDA-Rec · EMNLP 2026", "url": "https://aclanthology.org/2026.emnlp-main.616/"}]
---

<div id="part-1" class="legacy-anchor"></div>

## 两篇论文各自在研究什么

DLM-Scope 研究离散扩散语言模型中的稀疏特征。LLaDA-Rec 则通过离散扩散，为下一个物品生成包含多个槽位的语义 ID。LLaDA-Rec 原论文没有训练 SAE。将两篇论文放在一起阅读，可以提出方法迁移的思路，但尚不能证明这种迁移已经成立。

<div id="part-2" class="legacy-anchor"></div>

## 为什么只看解码轮次还不够

早期轮次通常包含更多被掩码的位置。后期轮次则可以利用已经揭示的物品编码。如果某个潜在特征在解码后期更加活跃，它可能只是对逐渐可见的信息作出了响应。仅凭按轮次绘制的曲线，无法确定时机本身的影响。

<div id="part-3" class="legacy-anchor"></div>

## 观察干预究竟改变了什么

一项研究可能验证特征标签、改变词元预测，或改变最终的物品排序。这些是不同的结果。语言模型中的编辑结果，不能直接作为推荐排序的证据。在推荐系统中，即使单个词元得分变化很小，候选物品目录和搜索过程仍可能影响最终排序。

<div id="part-4" class="legacy-anchor"></div>

## 目前可以得出什么结论

这篇笔记比较了两篇论文，并整理了研究推荐模型时值得提出的问题，没有报告复现实验。证明干预能够改变结果，也不足以说明模型在正常运行时依赖被编辑的特征。
