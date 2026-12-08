---
slug: "superposition-and-sae"
title: "为什么使用稀疏自编码器？"
subtitle: "神经元与概念为何不必一一对应？叠加提供了一种解释。"
date: "2026-12-08"
type: "基础概念"
time: "约 4 分钟"
tags: ["SAE", "Superposition", "Mechanistic interpretability"]
takeaway: "稀疏自编码器（SAE）为我们提供值得研究的候选特征。一个特征即使有令人信服的名称，也未必对模型的决策负责。"
category: "interpretability"
order: 0
coverIndex: 0
draft: false
refs: [{"label": "Toy Models of Superposition", "url": "https://transformer-circuits.pub/2022/toy_model/index.html"}]
---

<div id="part-1" class="legacy-anchor"></div>

## 问题从哪里来

一个隐藏层可能只有几百个维度，却能对更多种模式作出响应。我们很容易想给每个神经元分配一个概念，但网络架构并没有要求模型按这种方式组织自身。

<div id="part-2" class="legacy-anchor"></div>

## 如何理解叠加

模型可以沿着彼此不正交的方向表示特征。因此，同一个坐标可能对多个特征作出响应。当特征足够稀疏、很少同时出现时，模型有时能够容忍它们之间的干扰。设想在一个平面中沿三个方向编码三种信号：两个坐标就能表达这三个方向，尽管它们的组合可能更难区分。这只是一个简化示意，并不能证明每个看似承担多种功能的神经元都使用了叠加。

<div id="part-3" class="legacy-anchor"></div>

## SAE 分离了什么

稀疏自编码器把隐藏向量映射到一组维度更高的潜在特征。对于给定输入，它只激活其中的一小部分，再利用这些特征的解码方向重建原向量。激活最强的样本可以提示某个潜在特征可能表示什么。留出样本可以用来检验这个标签，受控干预则可以检验该特征是否影响输出。这两种检验回答的是不同的问题。

<div id="part-4" class="legacy-anchor"></div>

## 这对推荐意味着什么

假设一个特征似乎追踪了用户对科幻内容的兴趣。它激活最强的样本，也可能只是包含了这一类别中的热门物品。更有信息量的检验需要控制候选物品的可用性和流行度，再将编辑该特征的效果，与不编辑以及沿相同幅度的随机方向编辑的效果进行比较。仅凭较低的重建误差，很难判断模型是否依赖这个特征。
