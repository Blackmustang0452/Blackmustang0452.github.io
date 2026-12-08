---
slug: "topk-and-batchtopk"
title: "TopK 与 BatchTopK"
subtitle: "稀疏预算应该分配给每个样本，还是由整个批次共同使用？"
date: "2026-12-08"
type: "基础概念"
time: "约 4 分钟"
tags: ["SAE", "Sparsity", "BatchTopK"]
takeaway: "BatchTopK 允许不同样本使用不同数量的特征。比较方法时，需要测量推理阶段实际激活了多少特征。"
category: "interpretability"
order: 1
coverIndex: 1
draft: false
refs: [{"label": "BatchTopK Sparse Autoencoders", "url": "https://arxiv.org/abs/2412.06410"}]
---

<div id="part-1" class="legacy-anchor"></div>

## 固定预算是一种设计选择

让每个样本拥有相同数量的激活特征，便于控制稀疏性。但这也排除了另一种可能：简单的表示需要较少特征，而变化更丰富的表示需要更多特征。TopK 与 BatchTopK 对约束应施加在哪里作出了不同选择。

<div id="part-2" class="legacy-anchor"></div>

## 两种方法如何分配特征

TopK 为每个样本保留最大的 K 个候选激活值。BatchTopK 则汇集 B 个样本的候选激活，在整个批次中保留最大的 B × K 个值。若有四个样本，平均预算为 32，一种可能的分配是 16、24、40 和 48，总数仍为 128。这只是分配示例，并非实测结果。

<div id="part-3" class="legacy-anchor"></div>

## 推理阶段有什么变化

训练时，一个样本能获得多少激活名额，取决于同批次中还有哪些样本。BatchTopK 论文在推理阶段采用估计得到的固定阈值，使每个样本可以独立编码。因此，最终平均激活多少特征，需要实际测量。

<div id="part-4" class="legacy-anchor"></div>

## 如何公平比较

使用相同的主干模型、数据和字典宽度。先匹配推理阶段观测到的平均稀疏度，再比较重建、排序保真度和干预效果。如果某类输入分到了更多特征，首先应检查它们的激活值是否只是整体更大。
