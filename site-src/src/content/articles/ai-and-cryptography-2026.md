---
slug: "ai-and-cryptography-2026"
title: "AI 与密码学，近期研究推进到了哪里？"
subtitle: "从候选签名方案、旧 RSA 系统，到 Signal 的形式化验证，阅读公开成果及其适用范围。"
date: "2026-12-08"
time: "约 7 分钟"
takeaway: "AI 已参与密码分析、理论证明与代码验证。判断一项进展的意义，需要同时看研究对象、攻击前提、计算成本和公开证据。本文根据截至 2026 年 12 月 8 日的公开资料整理。"
refs: [{"label": "Anthropic · Discovering cryptographic weaknesses with Claude", "url": "https://www.anthropic.com/research/discovering-cryptographic-weaknesses"}, {"label": "Google DeepMind · Modular Roots from a Restricted Oracle", "url": "https://storage.googleapis.com/deepmind-media/papers/Faster_Affine_Root_and_a_1024bit%20Computation.pdf"}, {"label": "Google DeepMind · Fan Factories", "url": "https://storage.googleapis.com/deepmind-media/papers/Fan_Factories_Multiple_Number_Fields_in_Factorization_Factories_and_Batch_NFS.pdf"}, {"label": "Google DeepMind · Introducing AlphaProof Code", "url": "https://deepmind.google/blog/introducing-alphaproof-code/"}, {"label": "AlphaProof Code · 论文与验证范围", "url": "https://google-deepmind.github.io/code-verification/"}, {"label": "Anthropic · 格密码论文与 Lean 形式化", "url": "https://github.com/anthropics/formal-math/tree/main/lattices"}, {"label": "CIRG · 格密码成果初步评估", "url": "https://cirg.org/statements/1/"}, {"label": "OpenAI 与 Anthropic · 2026 年 12 月 5 日联合声明", "url": "https://openai.com/index/joint-statement-recent-advances-cryptography/"}, {"label": "NIST · 后量子密码标准 FIPS 203、204、205", "url": "https://www.nist.gov/news-events/news/2024/08/announcing-approval-three-federal-information-processing-standards-fips"}]
category: "safety"
type: "公开资料综述 / AI 辅助整理"
draft: false
---

<div id="reading" class="legacy-anchor"></div>

## 先看成果回答了什么问题

读这类消息时，我更想先问几个具体的问题。它研究的是算法的数学结构，还是代码实现？结果适用于哪种参数和接口？给出的是复杂度分析、实测计算，还是可以交给证明检查器验证的定理？把这些问题问清楚，才能理解“突破”究竟落在了哪里。

本文选读 Anthropic、Google DeepMind 和 OpenAI 相关的公开进展，重点放在 2026 年下半年。它们既包含寻找弱点的工作，也包含为安全性质建立更强证据的工作。各节给出原文入口，方便继续核查。

<div id="anthropic" class="legacy-anchor"></div>

## Anthropic，候选方案与减轮密码

2026 年 7 月 28 日，Anthropic 报告了 Claude Mythos Preview 参与发现的两项密码分析进展。一项针对后量子数字签名候选方案 HAWK，改善了已知密钥恢复攻击；另一项针对减轮 AES，报告相对既有攻击约 200–800 倍的提速，具体幅度取决于计时方法。<span class="paragraph-sources"><a href="https://www.anthropic.com/research/discovering-cryptographic-weaknesses">Anthropic · Discovering cryptographic weaknesses with Claude</a></span>

适用范围决定了结果的含义。HAWK 当时仍处于候选方案审查阶段，AES 结果针对削减轮数的研究版本。原文报告，这两项结果当时对生产系统没有实际影响。对我而言，这组工作展示了模型提出数学思路、进行实验，并由研究者验证结果的研究过程。<span class="paragraph-sources"><a href="https://www.anthropic.com/research/discovering-cryptographic-weaknesses">Anthropic · Discovering cryptographic weaknesses with Claude</a></span>

<div id="rsa" class="legacy-anchor"></div>

## Google DeepMind，旧 RSA 系统中的研究进展

Google DeepMind 的一份工作论文研究了可访问特定签名接口时的模开根问题，并复现、优化了一个 1024 位测试实例。论文报告，首次开根计算消耗 391 CPU 核年，约为此前同一实例所需 CPU 时间的 1/3.5。这里的“核年”计量总计算量，实际完成时间还受到并行资源影响。<span class="paragraph-sources"><a href="https://storage.googleapis.com/deepmind-media/papers/Faster_Affine_Root_and_a_1024bit%20Computation.pdf">Google DeepMind · Modular Roots from a Restricted Oracle</a></span>

另一份 Fan Factories 论文研究通过共享预计算，降低批量分解中后续目标的成本。这类理论分析与具体实例的实测需要分别阅读。前述模开根论文明确给出的适用范围，是特定接口模型和旧参数设置；作者说明其结果尚不威胁采用 2048 位及以上 RSA 的已部署系统。<span class="paragraph-sources"><a href="https://storage.googleapis.com/deepmind-media/papers/Faster_Affine_Root_and_a_1024bit%20Computation.pdf">Google DeepMind · Modular Roots from a Restricted Oracle</a><a href="https://storage.googleapis.com/deepmind-media/papers/Fan_Factories_Multiple_Number_Fields_in_Factorization_Factories_and_Batch_NFS.pdf">Google DeepMind · Fan Factories</a></span>

<div id="verification" class="legacy-anchor"></div>

## AlphaProof Code，把安全性质连接到实际代码

11 月 10 日，Google DeepMind 公布 AlphaProof Code。研究者与 AI 协作制定形式化规格，再由智能体生成经 Lean 检查的证明。工作涉及 libsignal 的 PQXDH 握手和 Triple Ratchet，尝试将协议层面的关键安全性质连接到实际机器码。<span class="paragraph-sources"><a href="https://deepmind.google/blog/introducing-alphaproof-code/">Google DeepMind · Introducing AlphaProof Code</a><a href="https://google-deepmind.github.io/code-verification/">AlphaProof Code · 论文与验证范围</a></span>

证明的保障取决于所采用的规格、模型与假设。论文说明了固定编译配置等范围限制，也列出尚待扩展的性质与场景，例如群组通信。阅读这项工作时，值得关注的是它把“我们希望代码满足什么”写成了可检查的命题，以及这些命题覆盖了实际系统的哪些部分。<span class="paragraph-sources"><a href="https://google-deepmind.github.io/code-verification/">AlphaProof Code · 论文与验证范围</a></span>

<div id="lattices" class="legacy-anchor"></div>

## 格密码，渐近结果与实际参数

11 月 30 日公开的一组 Anthropic 格密码论文及其研究仓库，给出了量子算法、问题归约和 Lean 4 形式化成果。仓库说明结果由内部研究模型发现，形式化由 AI 模型编写。其中引人关注的是特定结构化格问题上的渐近复杂度改进。<span class="paragraph-sources"><a href="https://github.com/anthropics/formal-math/tree/main/lattices">Anthropic · 格密码论文与 Lean 形式化</a><a href="https://cirg.org/statements/1/">CIRG · 格密码成果初步评估</a></span>

研究仓库指出，这些算法对 ML-KEM 和 ML-DSA 的现用参数并不实用。CIRG 的初步评估进一步强调了计算成本和大规模量子计算的前提，并建议继续后量子密码迁移。这一结果提示我们关注长期安全假设与算法改进，同时认真检查实际参数下的资源需求。<span class="paragraph-sources"><a href="https://github.com/anthropics/formal-math/tree/main/lattices">Anthropic · 格密码论文与 Lean 形式化</a><a href="https://cirg.org/statements/1/">CIRG · 格密码成果初步评估</a></span>

<div id="disclosure" class="legacy-anchor"></div>

## 12 月联合声明，公开证据的边界

12 月 5 日，OpenAI 与 Anthropic 联合表示，在测试未发布模型时分别发现了部分保护互联网的密码技术中的数学弱点，并已向美国政府报告。声明保留了具体方法与发现时间线，同时表示这些发现对公众没有即时威胁，不影响 NIST 后量子标准，并与近期格密码论文属于不同的发现。<span class="paragraph-sources"><a href="https://openai.com/index/joint-statement-recent-advances-cryptography/">OpenAI 与 Anthropic · 2026 年 12 月 5 日联合声明</a></span>

截至本文整理日期，公开声明足以确认两家机构披露了这项进展；要独立判断具体算法、参数和攻击成本，仍需要更多公开技术材料。本文因此沿用声明的披露范围。<span class="paragraph-sources"><a href="https://openai.com/index/joint-statement-recent-advances-cryptography/">OpenAI 与 Anthropic · 2026 年 12 月 5 日联合声明</a></span>

<div id="connections" class="legacy-anchor"></div>

## 我想继续追问的事

NIST 于 2024 年发布的 FIPS 203、204、205，分别规定了密钥封装和数字签名等后量子标准。读近期论文时，具体指出研究触及哪个方案、哪项性质和哪组参数，比笼统讨论“加密是否安全”更有信息量。<span class="paragraph-sources"><a href="https://www.nist.gov/news-events/news/2024/08/announcing-approval-three-federal-information-processing-standards-fips">NIST · 后量子密码标准 FIPS 203、204、205</a></span>

这些工作也让我更想研究模型是如何得到结论的。它在哪里提出了有效猜想，又在哪里依赖外部工具、已有文献与验证器？机制可解释性如果能帮助追踪这些计算，或许能为评估模型的研究能力与安全边界提供新的证据。这是我想继续追问的方向。
