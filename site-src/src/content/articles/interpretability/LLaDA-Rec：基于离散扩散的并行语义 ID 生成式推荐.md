# **LLaDA-Rec：基于离散扩散的并行语义 ID 生成式推荐**

## **一、先建立对整篇论文的正确认识**

### **1.1 一句话理解**

LLaDA-Rec 将传统生成式推荐中从左到右逐个预测 Semantic ID 的过程，改造成从全 MASK 序列出发，利用双向 Transformer 并行预测多个 Token，再根据预测置信度动态决定生成顺序，并反复修正尚未确定的 Token。

### 1.2 它究竟解决什么问题？

先看一个具体例子。

假设用户最近看过：

* 《星际穿越》
* 《火星救援》
* 《流浪地球》

现在需要推荐下一部电影。

假设目标电影经过 Semantic ID 编码后得到：

​$s=[c_1,c_2,c_3,c_4]$​

其中四个 Token 共同表示目标电影的语义。

传统自回归模型：

​$[MASK,MASK,MASK,MASK]$​

按照固定顺序生成：

​$[c_1,MASK,MASK,MASK]$​

​$[c_1,c_2,MASK,MASK]$​

​$[c_1,c_2,c_3,MASK]$​

​$[c_1,c_2,c_3,c_4]$​

问题在于：假设第一个 Token 预测错了，后面三个 Token 都需要在这个错误条件下继续预测。

LLaDA-Rec 则采用另一种策略：

![](attachment/1.webp)

这里需要先纠正一个容易产生的误解：

**LLaDA-Rec 并不是简单地把四个 Token 一次性预测出来。**

它每一步确实能够并行预测所有尚未填充的位置，但随后会根据置信度选择部分位置进行确定，其余位置保留 MASK，继续进行下一轮预测。

而且，论文中的方法并不是单纯预测一次后就不再修改：低置信度位置会在后续迭代中继续接受重新预测。

这就是论文所强调的 Adaptive Generation Order。

### **1.3 论文的三个核心创新**

| **模块**                       | **解决的问题**                | **核心设计**              |
| ---------------------------- | ------------------------ | --------------------- |
| Parallel Tokenization        | 传统残差量化存在层级依赖             | Multi-Head VQ-VAE     |
| Discrete Diffusion Training  | 同时建模历史关系与物品内部语义          | 两种 Masking 机制         |
| Discrete Diffusion Inference | 扩散生成难以直接使用传统 Beam Search | 自适应生成顺序 + Beam Search |

### **1.4 一个必须先明确的区别：LLaDA-Rec 与 DreamRec**

这与你前期做过的 DreamRec 实验直接相关。

| **比较维度** | **DreamRec**         | **LLaDA-Rec**          |
| -------- | -------------------- | ---------------------- |
| 扩散类型     | 连续扩散                 | 离散扩散                   |
| 扩散对象     | 连续物品/兴趣表示            | 离散 Semantic ID Token   |
| 核心预测目标   | 连续表示                 | 被 MASK 的离散 Token       |
| 主要生成方式   | 反向去噪                 | 逐步解除 MASK              |
| Backbone | SASRec 表示 + MLP 去噪网络 | 双向 Transformer Encoder |
| 输出       | 连续表示，再进行物品匹配         | Semantic ID，再映射为物品     |
| 生成顺序     | 反向扩散时间步              | Token 置信度驱动的动态顺序       |

这里还有一个非常值得你注意的事实：

LLaDA-Rec 的 MASK Predictor 是一个真正的双向 Transformer Encoder。它不是简单地使用 MLP 预测下一时刻的连续兴趣向量。

这意味着它与你之前研究的扩散语言模型 SAE 具有更直接的架构联系。

不过，后面我们还需要进一步区分：Transformer 的输入 Token Embedding、各层残差流、最终输出表示，以及预测头输出的概率分布。这些位置的激活具有不同含义，不能混为一谈。

## 二、研究问题：为什么值得把生成式推荐从自回归转向离散扩散？

### 2.1 研究背景：生成式推荐到底在做什么？

传统序列推荐模型通常采用这样的流程：

​$\text{用户交互序列} \rightarrow \text{Embedding} \rightarrow \text{序列建模} \rightarrow \text{候选物品打分}$​

例如 SASRec：

​$[u_1,u_2,u_3] \rightarrow \text{Transformer} \rightarrow \text{用户兴趣表示} \rightarrow \text{物品打分}$​

生成式推荐改变了这个思路。

它首先将物品转换成一串离散的语义编码，然后训练生成模型直接生成目标物品对应的编码。

例如：

物品	Semantic ID

星际穿越	\[12, 35, 8, 91]

火星救援	\[12, 41, 7, 26]

流浪地球	\[12, 35, 9, 17]

注意：以上数字只是为了说明机制而构造的示例，并非论文实际编码。

三个物品的 Semantic ID 都包含第一位 Token 12，可能意味着它们在编码空间中共享某种语义信息。但具体每一位 Token 是否具有稳定、可解释的语义，需要通过实验验证。

于是，推荐任务被改写为：

​$P(s_n\mid S_H)$​

其中：

* $S_H$：用户历史交互对应的 Semantic ID 序列。
* $s_n$：下一个物品的 Semantic ID。
* $P(s_n\mid S_H)$：给定历史交互，生成目标物品编码的条件概率。

最终通过生成的 Semantic ID 找到对应物品。

### 2.2 之前的方法存在什么问题？

论文主要指出两个问题。

问题一：单向注意力限制全局语义建模。

以 TIGER 为代表的自回归生成式推荐模型使用因果注意力机制。

对于一个四 Token 的目标物品：

​$[c_1,c_2,c_3,c_4]$​

每个位置只能访问它之前的位置。

对应注意力矩阵：

​$A_{\text{causal}}= \begin{bmatrix} 1&0&0&0\\ 1&1&0&0\\ 1&1&1&0\\ 1&1&1&1 \end{bmatrix}$​

这意味着：

* $c_1$ 无法看到后面的 Token。
* $c_2$ 无法看到 $c_3,c_4$。
* $c_4$ 可以看到所有前序 Token。

模型对一个物品的语义理解存在方向性。

作者认为，这种限制不利于建模共同定义物品语义的全部 Token 之间的关系。

问题二：Teacher Forcing 与推理阶段存在误差累积。

训练阶段：

​$P(c_1,c_2,c_3,c_4) = P(c_1)P(c_2|c_1)P(c_3|c_1,c_2) P(c_4|c_1,c_2,c_3)$​

训练时，模型可以利用真实的前序 Token。

但推理时，模型只能利用自己生成的前序 Token。

假设：

​$\hat c_1\neq c_1$​

那么后续预测条件就变成：

​$P(c_2|\hat c_1)$​

而不是：

​$P(c_2|c_1)$​

这种偏差可能继续向后传播。

这里作者的论证有合理性，但需要保持严谨：自回归模型并非每次发生首 Token 错误就必然导致整个 Semantic ID 错误。它描述的是一种风险机制，而不是每个样本都必然出现的现象。

### 2.3 为什么这个问题重要？

我认为有三个层面的价值。

第一，推荐模型需要理解用户历史中多个物品之间的全局关系。双向注意力可以让模型在构造当前表示时利用更多上下文。

第二，Semantic ID 本身包含多个相互关联的离散编码。若生成过程中允许反复修正不确定位置，理论上能够降低错误编码对最终结果的影响。

第三，生成式推荐正在从简单的序列预测向生成式检索发展。模型直接生成物品标识，可以把推荐和检索放入一个统一的生成过程。

不过，第三点需要特别注意：生成 Semantic ID 并不意味着整个推荐系统不再需要物品索引、编码映射或候选合法性约束。论文所说的统一，主要是相对于先生成连续表示、再通过相似度检索物品的两阶段方案而言。

<div id="四方法的核心-intuition为什么这个方法可能有效" class="legacy-anchor"></div>

## 三、方法的核心 Intuition：为什么这个方法可能有效？

我把论文的核心思想压缩成三个层次。

<div id="41-第一层从固定顺序变成自适应顺序" class="legacy-anchor"></div>

### 3.1 第一层：从固定顺序变成自适应顺序

假设模型要预测四个 Token。

模型第一次前向传播后，得到四个位置的最大预测概率：

​$\mathbf p=[0.35,0.91,0.62,0.83]$​

这里的数值是示意。

显然，第二个位置的预测置信度最高，其次是第四个位置。

那么模型可以优先确定：

​$c_2,\ c_4$​

再将它们放回序列，重新预测：

​$[MASK,c_2,MASK,c_4]$​

此时模型已经掌握了更多上下文，可能更容易预测剩下的两个 Token。

这相当于：

先解决容易确定的部分，再利用已经确定的信息解决困难的部分。

<div id="42-第二层利用双向注意力建立全局依赖" class="legacy-anchor"></div>

### 3.2 第二层：利用双向注意力建立全局依赖

传统自回归生成：

​$c_1\rightarrow c_2\rightarrow c_3\rightarrow c_4$​

LLaDA-Rec：

​$\begin{aligned} c_1&\leftrightarrow c_2\\ c_1&\leftrightarrow c_3\\ c_1&\leftrightarrow c_4\\ c_2&\leftrightarrow c_3\\ c_2&\leftrightarrow c_4\\ c_3&\leftrightarrow c_4 \end{aligned}$​

这里的双向箭头表示注意力机制允许位置之间相互传递信息，并不意味着模型直接学习了一个无约束的对称概率分布。

它的价值是：每个 Token 的预测都可以利用目标物品其他位置以及用户历史提供的信息。

<div id="43-第三层把推荐中的两种关系放进同一个模型" class="legacy-anchor"></div>

### **3.3 第三层：把推荐中的两种关系放进同一个模型**

推荐任务同时存在两种依赖：

![](attachment/2.webp)

LLaDA-Rec 使用两种不同的 Masking 训练目标，使同一个 Transformer 学习这两种关系。

我认为这是论文最核心的设计逻辑。

<div id="五具体方法从输入到推荐结果的完整-pipeline" class="legacy-anchor"></div>

## 四、具体方法：从输入到推荐结果的完整 Pipeline

现在我们正式进入论文方法。

<div id="51-模块一multi-head-vq-vae生成并行-semantic-id" class="legacy-anchor"></div>

### 4.1 模块一：Multi-Head VQ-VAE，生成并行 Semantic ID

这是整个方法的第一步。

为什么需要先做这件事？

因为扩散模型的预测对象是离散 Token。原始物品只有连续向量，必须先把它转换成离散编码。

Step 1：获取物品文本信息

假设用户历史中有三个商品：

* 电吉他
* 电吉他弦
* 吉他变调夹

模型首先获取这些商品的标题、描述等文本信息。

使用 Sentence-T5 编码：

​$v_i=\operatorname{SentenceT5}(item_i)$​

得到：

​$v_i\in\mathbb R^D$​

这里的 $D$ 是文本编码器输出的维度。

Step 2：使用 Encoder 投影到潜在空间

​$z_i=\operatorname{Encoder}(v_i)$​

Encoder 是一个 MLP。

假设：

​$z_i\in\mathbb R^{32}$​

为了方便理解，我们暂时假设潜在向量被分成四个子向量，每个子向量包含 8 个维度：

​$z_i=[z_{i,1};z_{i,2};z_{i,3};z_{i,4}]$​

Step 3：使用四个独立 Codebook 进行量化

论文设置：

* Codebook 数量：$M=4$
* 每个 Codebook 的码字数量：$K=256$对每个子向量独立寻找最近的码字：

​$c_{i,m}= \arg\min_k \left\|z_{i,m}-e_{m,k}\right\|_2^2$​

例如：

​$\begin{aligned} z_{i,1}&\rightarrow c_{i,1}=12\\ z_{i,2}&\rightarrow c_{i,2}=35\\ z_{i,3}&\rightarrow c_{i,3}=8\\ z_{i,4}&\rightarrow c_{i,4}=91 \end{aligned}$​

于是：

​$SID(i)=[12,35,8,91]$​

这就是该物品的 Semantic ID。

注意，这里的 32 维潜在向量及其 8 维分块是用于说明公式的示例。论文的公式将子向量维度定义为 $d/M$，而实现细节又将每个 Codebook 的码向量维度写为 $d=32$，两处存在维度记号不够一致的问题。复现时应以代码中的实际张量形状为准。

Step 4：通过 Decoder 重建原始向量

将四个量化码字对应的 Embedding 拼接：

​$\hat z_i= [e_{c_{i,1}};e_{c_{i,2}};e_{c_{i,3}};e_{c_{i,4}}]$​

然后通过 Decoder：

​$\hat v_i=\operatorname{Decoder}(\hat z_i)$​

让重建后的表示尽可能接近原始文本向量：

​$L_{\text{Recon}}=\|v_i-\hat v_i\|_2^2$​

同时使用 VQ Loss：

​$L_{\text{VQ}}= \sum_{m=1}^{M} \left( \left\|\operatorname{sg}[z_{i,m}]-e_{c_{i,m}}\right\|_2^2 + \alpha \left\|z_{i,m}-\operatorname{sg}[e_{c_{i,m}}]\right\|_2^2 \right)$​

其中：

* 第一项让 Codebook 的码字向 Encoder 输出靠近。
* 第二项约束 Encoder 输出不要偏离选中的码字。
* $\operatorname{sg}$ 表示 Stop Gradient，不让梯度通过该操作反向传播。
* $\alpha$ 是超参数。

最终：

​$L_{\text{VQ-VAE}}=L_{\text{Recon}}+L_{\text{VQ}}$​

这里有一个非常值得记住的区别：

RQ-VAE 是残差逐层量化，后面的量化依赖前面量化后的残差。

Multi-Head VQ-VAE 则将向量拆成不同子空间，各自独立进行量化。

这使得 Semantic ID 不再具有 RQ 那种严格的残差层级依赖。

但独立量化不等于统计独立。四个子向量仍然来自同一个 Encoder，因此它们可能具有很强的相关性。

<div id="52-模块二discrete-diffusion-training" class="legacy-anchor"></div>

### 4.2 模块二：Discrete Diffusion Training

这是整篇论文的核心。

作者设计了两个训练任务：

1. User-History Level Masking。
2. Next-Item Level Masking。

它们的输入数据不同，训练目标也不同。

A. User-History Level Masking

目的：学习历史物品之间的关系。

假设用户历史为：

​$S_H=[ 12,35,8,91,\ 12,41,7,26,\ 9,22,18,63 ]$​

这里包含三个物品，每个物品有四个 Token。

首先随机选择 Masking Ratio：

​$r\sim U(0,1)$​

假设：

​$r=0.5$​

每个 Token 都以 50% 的概率被 MASK。

例如：

​$S_H^r=[ 12,MASK,8,MASK,\ MASK,41,7,MASK,\ 9,MASK,18,63 ]$​

将这个序列输入双向 Transformer。

模型需要恢复所有被遮挡的 Token。

它学习的是：

给定其他历史 Token，如何预测当前被遮挡的 Token？

这有助于模型学习不同历史物品之间的关系。

B. Next-Item Level Masking

目的：学习目标物品内部 Token 之间的关系。

现在将用户历史完整保留：

​$S_H=[ 12,35,8,91,\ldots ]$​

目标物品：

​$s_n=[15,26,42,78]$​

随机遮挡目标物品中的部分 Token。

例如：

​$s_n^r=[MASK,26,MASK,MASK]$​

将历史和目标序列拼接：

​$X=[S_H;s_n^r]$​

然后输入同一个 MASK Predictor。

模型利用：

* 完整的用户历史。
* 目标物品中没有被遮挡的 Token。
* 双向上下文信息。

恢复目标物品中被遮挡的 Token。

这实际上是在学习：

​$P(c_{n,m}\mid s_n^r,S_H)$​

这一步才是直接服务于下一物品生成的主要训练任务。

![](attachment/3.webp)

<div id="53-模块三discrete-diffusion-inference" class="legacy-anchor"></div>

### 4.3 模块三：Discrete Diffusion Inference

训练结束后，就可以进行推荐了。

假设：

​$M=4,\qquad T=2$​

即目标物品包含四个 Token，推理过程分为两个时间步。

Step 1：初始化

​$s_n^1=[MASK,MASK,MASK,MASK]$​

将用户历史和目标序列拼接，输入 Transformer。

Step 2：并行预测四个位置

模型分别输出四个位置的概率分布。

![](attachment/4.webp)

由于：

​$\frac MT=2$​

每一步选择两个置信度最高的位置。

于是第一步确定：

​$c_2=26,\quad c_4=78$​

得到：

​$s_n^2=[MASK,26,MASK,78]$​

Step 3：执行 Beam Search

这里需要区分两个概念：

* 位置选择：决定先生成哪些 Token。
* Beam Search：决定每个被选中的位置保留哪些候选 Token 组合。

假设 Beam Size 为 2。

对于第二个位置，模型可能提供：

​$P(c_2=26)=0.91$​

​$P(c_2=30)=0.06$​

保留高分候选。

然后继续扩展第四个位置的候选，并根据联合概率剪枝。

这使模型能够保留多个可能的 Semantic ID，而不是只保留一个贪心结果。

Step 4：重新预测剩余位置

现在模型再次接收：

​$[MASK,26,MASK,78]$​

重新预测第一、第三个位置。

假设：

​$c_1=15,\quad c_3=42$​

最终：

​$s_n=[15,26,42,78]$​

Step 5：将 Semantic ID 映射回物品

模型生成的是离散编码，不是商品名称。

因此需要通过预先建立的：

​$SID\rightarrow Item$​

映射关系，将生成结果转换成具体商品。

最终输出 Top-K 推荐物品。

![](attachment/5.webp)

<div id="六核心数学原理从零理解-llada-rec-的离散扩散" class="legacy-anchor"></div>

## **五、核心数学原理：从零理解 LLaDA-Rec 的离散扩散**

这一部分我会结合你之前学习的 DDPM 来讲。首先建立一个非常重要的认识：

**LLaDA-Rec 使用的是离散状态空间中的 Masked Diffusion，不需要对物品表示添加高斯噪声。**

因此，不要把 DreamRec 的高斯加噪公式直接套用到这里。

<div id="61-先理解什么是离散扩散" class="legacy-anchor"></div>

### 5.1 先理解什么是离散扩散

假设一个目标物品的 Semantic ID 是：

​$x_0=[12,35,8,91]$​

这里的每个数字都是一个离散 Token。

现在我们定义一个特殊状态：

​$[MASK]$​

前向加噪过程就是：随机选择一些 Token，将它们替换成 MASK。

例如：

​$x_0=[12,35,8,91]$​

第一次：

​$x_r=[12,MASK,8,91]$​

第二次：

​$x_r=[MASK,MASK,8,MASK]$​

最终：

​$x_1=[MASK,MASK,MASK,MASK]$​

这里的 $r$ 表示 Masking Ratio，即遮挡比例。

对于每一个 Token：

​$P(\tilde{x}_i=[MASK]\mid x_i)=r$​

​$P(\tilde{x}_i=x_i\mid x_i)=1-r$​

其中：

* $x_i$：原始 Token。
* $\tilde{x}_i$：加噪后的 Token。
* $r$：被 MASK 的概率。

用概率分布表示：

​$q_r(\tilde{x}_i\mid x_i) = r\delta_{[MASK]}(\tilde{x}_i) + (1-r)\delta_{x_i}(\tilde{x}_i)$​

这里的 $\delta$ 是狄拉克函数在离散状态下的对应写法，也可以简单理解为：概率质量集中在指定状态上。

对整个序列，各位置独立执行上述遮挡：

​$q_r(\tilde{x}\mid x) = \prod_{i=1}^{M}q_r(\tilde{x}_i\mid x_i)$​

于是：

* $r=0$：没有任何 Token 被遮挡。
* $r=0.5$：平均约一半 Token 被遮挡。
* $r=1$：全部 Token 被遮挡。

论文训练时采用：

​$r\sim U(0,1)$​

也就是从 0 到 1 的均匀分布中随机采样 Masking Ratio。

<div id="62-为什么这可以称为扩散" class="legacy-anchor"></div>

### 5.2 为什么这可以称为扩散？

回忆 DDPM：

​$x_t=\sqrt{\bar{\alpha}_t}x_0+ \sqrt{1-\bar{\alpha}_t}\epsilon$​

DDPM 通过逐渐加入高斯噪声，使原始连续数据逐渐变得不可辨认。

LLaDA-Rec 则通过逐渐增加 MASK 数量，使原始离散序列逐渐变得不可辨认。

两者共同具有：

1. 前向过程：逐渐破坏原始数据。
2. 反向过程：学习恢复原始数据。
3. 使用神经网络参数化反向预测过程。

但它们的状态空间不同：

![](attachment/6.webp)

所以，LLaDA-Rec 的反向过程不是预测一个高斯分布的均值，而是预测每个 MASK 位置属于不同 Token 类别的概率。

<div id="63-如何训练模型恢复-mask" class="legacy-anchor"></div>

### 5.3 如何训练模型恢复 MASK？

现在假设：

​$x_0=[12,35,8,91]$​

加噪后：

​$\tilde{x}=[12,MASK,8,MASK]$​

Transformer 对第二、第四个位置输出概率分布。

例如：

​$P_\theta(c_2=35\mid\tilde{x})=0.85$​

​$P_\theta(c_4=91\mid\tilde{x})=0.92$​

我们希望正确 Token 的概率尽可能大。

因此可以使用交叉熵损失：

​$L=-\log P_\theta(c_2=35\mid\tilde{x}) -\log P_\theta(c_4=91\mid\tilde{x})$​

为什么使用负对数？

因为概率越接近 1，负对数越接近 0：

​$-\log 1=0$​

而概率越接近 0，惩罚越大。

这就实现了让模型学习恢复被 MASK Token 的目标。

<div id="64-为什么损失函数中还要除以-rrr" class="legacy-anchor"></div>

### 5.4 为什么损失函数中还要除以 $r$？

这是论文公式中非常值得理解的细节。

Next-Item Masking 的损失：

​$\boxed{ L_{\text{Item-Mask}} = -\mathbb E_{r,s_n,s_n^r} \left[ \frac{1}{r} \sum_{i=1}^{M} \mathbf 1[c_{n,i}^r=[MASK]] \log P_\theta(c_{n,i}\mid s_n^r,S_H) \right] }$​

我们一步一步理解。

首先，模型只对被 MASK 的位置计算损失。

因此需要一个指示函数：

​$\mathbf 1[c_{n,i}^r=[MASK]]$​

如果第 $i$ 个位置被遮挡：

​$\mathbf 1=1$​

否则：

​$\mathbf 1=0$​

所以没有被遮挡的位置不会参与这项损失。

接下来为什么除以 $r$？

因为每个 Token 被遮挡的概率就是 $r$。

假设一个序列有 100 个 Token：

* 当 $r=0.2$，平均只有 20 个 Token 参与损失。
* 当 $r=0.8$，平均有 80 个 Token 参与损失。

如果不做归一化，损失规模就会随着遮挡比例变化。

除以 $r$，可以对随机遮挡造成的监督数量变化进行归一化。

更具体地，对于一个 Token：

​$\mathbb E[\mathbf 1[c_i^r=[MASK]]]=r$​

因此：

​$\mathbb E\left[ \frac{\mathbf 1[c_i^r=[MASK]]}{r} \right]=1$​

这就是 $1/r$ 的直观来源。

注意，这个等式说明的是遮挡指示变量的归一化期望。由于模型预测还依赖其他位置的随机遮挡模式，不能据此认为每个 Masking Ratio 下的条件预测损失完全相同。

<div id="65-为什么作者设计两个损失函数" class="legacy-anchor"></div>

### 5.5 为什么作者设计两个损失函数？

现在我们已经理解 Next-Item Masking。

它学习的是：

​$P_\theta(c_{n,i}\mid s_n^r,S_H)$​

即给定用户历史和目标物品部分 Token，恢复目标物品剩余 Token。

但作者还希望模型学习用户历史本身的全局关系。

因此再定义：

​$L_{\text{His-Mask}} = -\mathbb E \left[ \frac{1}{r} \sum_{i=1}^{M(n-1)} \mathbf 1[S_{H,i}^r=[MASK]] \log P_\theta(S_{H,i}\mid S_H^r) \right]$​

两者联合：

​$\boxed{ L_{\text{Total}} = L_{\text{Item-Mask}} + \lambda_{\text{His-Mask}}L_{\text{His-Mask}} + \lambda_{\text{Reg}}\|\theta\|_2^2 }$​

其中：

* 第一项：训练下一物品生成能力。
* 第二项：训练用户历史的上下文理解能力。
* 第三项：L2 正则化。
* $\lambda_{\text{His-Mask}}$：控制历史 Masking 任务的权重。
* $\lambda_{\text{Reg}}$：控制正则化强度。

这里有一个容易忽略的数学细节。

论文引用已有离散扩散研究，说明：

​$-\mathbb E[\log P_\theta(s_n\mid S_H)] \leq L_{\text{Item-Mask}}$​

这意味着 Next-Item Masking 的训练目标是条件负对数似然的一个上界。

所以，最小化这个 Masked Diffusion 目标可以作为提升目标条件似然的训练代理。

严格地说，最小化一个上界并不保证在任意两个参数点之间都与真实负对数似然的排序完全一致。它提供的是一个有理论依据的优化目标。

### 5.6 推理阶段的数学原理

现在进入反向生成。

初始状态：

​$s_n^1=[MASK,MASK,MASK,MASK]$​

模型为每个 MASK 位置计算类别概率：

​$P_{\theta}^{t,m}(w\mid s_n^t,S_H)$​

其中：

* $t$：当前生成步。
* $m$：Token 位置。
* $w$：候选 Token。

定义位置置信度：

​$\boxed{ \gamma_m^t= \max_{w\in\mathcal W} P_\theta^{t,m}(w\mid s_n^t,S_H) }$​

注意，这里的置信度是该位置所有候选 Token 中最大的预测概率。

例如：

​$\boldsymbol{\gamma}^t=[0.35,0.91,0.62,0.83]$​

假设 $M=4,T=2$，每一步选择两个位置：

​$\mathcal M_t= \operatorname{Top}_{M/T} \left(\gamma_m^t\right)$​

第一步：

​$\mathcal M_1=\{2,4\}$​

第二步：

​$\mathcal M_2=\{1,3\}$​

这就是自适应生成顺序的数学表达。

<div id="67-beam-search-为什么需要引入" class="legacy-anchor"></div>

### 5.7 Beam Search 为什么需要引入？

假设某个位置的预测分布为：

​$P(c_1)=0.6,\quad P(c_2)=0.3,\quad P(c_3)=0.1$​

贪心搜索只保留：

​$c_1$​

但推荐任务通常需要 Top-K 结果。

因此 Beam Search 会保留多个候选组合。

假设 Beam Size 为 $B$，每次扩展后只保留联合得分最高的 $B$ 个候选。

如果将多个位置的条件概率组合起来，其联合得分可以用概率乘积表示：

​$P(b)\propto\prod_{m\in\mathcal M_t} P_\theta(c_m^{(b)}\mid s_n^t,S_H)$​

实际计算时通常可以采用对数概率求和，避免多个小概率相乘造成数值下溢。

最终对完整生成的 Semantic ID 序列进行排序，得到 Top-K 推荐。

<div id="68-一个非常重要的算法细节它究竟能不能修正已经生成的错误" class="legacy-anchor"></div>

### 5.8 一个非常重要的算法细节：它究竟能不能修正已经生成的错误？

我仔细核对了论文第 6 页的生成位置选择公式，以及正式发表版第 4–5 页的对应算法。

发现一个值得重点讨论的细节。

论文通过：

​$PG_{t+1}=PG_t\cup M_t$​

不断扩大已经生成的位置集合。

下一轮只在：

​$\{1,\ldots,M\}\setminus PG_t$​

中选择位置。

也就是说，已经被选中并写入序列的位置会被排除在后续选择范围之外。

因此，严格按照论文的算法描述：

* 已确定的位置被保留。
* 尚未确定的位置继续保持 MASK。
* 模型重新评估尚未确定的位置。

这更接近一种逐步提交高置信度预测的策略。

论文中关于重新遮挡低置信度 Token 的表述，需要结合这个位置集合更新机制理解。它不能直接证明已经提交的高置信度错误 Token 一定能够在之后被撤销和修正。

**LLaDA-Rec 的主要保护机制是降低错误 Token 过早进入后续条件上下文的风险。它没有在公式层面明确实现对所有已提交 Token 的自由回滚。**

这会成为我们后面设计反例时非常重要的切入点。

以上数学推导对应上传论文第 4–6 页的公式（5）–（17）

<div id="七实验设计作者究竟验证了什么" class="legacy-anchor"></div>

## **六、实验设计：作者究竟验证了什么？**

我建议你阅读实验时，不要只看 Recall 和 NDCG 的数值。真正重要的是：每一个实验究竟在验证哪一个设计假设？

<div id="71-实验总体设置" class="legacy-anchor"></div>

### **6.1 实验总体设置**

【论文原文】

使用 Amazon Reviews 2023 的三个类别：

![](attachment/7.webp)

采用 Leave-One-Out：

* 最后一次交互作为测试集。
* 倒数第二次交互作为验证集。
* 其他交互作为训练集。

评价指标：

* Recall\@1/5/10
* NDCG\@5/10

对比方法分为两类：

**Item ID-based：**

GRU4Rec、SASRec、BERT4Rec、FMLP-Rec、LRURec、DreamRec、DiffuRec。

**Semantic ID-based：**

VQ-Rec、TIGER、TIGER-SAS、LETTER、LC-Rec、RPG，以及正式发表版本中加入的 DiffGRM。

正式发表版本比你上传的 v1 多了 DiffGRM 这一重要对比方法。

<div id="72-实验一llada-rec-是否真正提高了推荐准确率" class="legacy-anchor"></div>

### **6.2 实验一：LLaDA-Rec 是否真正提高了推荐准确率？**

提出的问题：

离散扩散生成式推荐是否优于传统 ID 推荐和已有 Semantic ID 生成式推荐？

设计的实验：

在三个数据集上，与上述基线模型比较 Recall 和 NDCG。

核心结果：

![](attachment/8.webp)

论文报告，相比第二名的改进具有统计显著性，paired t-test 的 \\(p\<0.05\\)。

尤其值得关注的是，正式版本加入 DiffGRM 后，LLaDA-Rec 仍然在三个数据集上取得更好的结果

例如：

（DiffGRM这个要额外注意）

![](attachment/9.webp)

【结论】在论文采用的实验设置下，LLaDA-Rec 的完整方案取得了更好的推荐结果。

但这里还不能得出一个更强的结论：离散扩散必然优于连续扩散。因为两种模型在 Tokenizer、模型结构和优化目标等方面均存在差异。

<div id="73-实验二multi-head-vq-vae-是否比-rq-vae-更适合离散扩散" class="legacy-anchor"></div>

### **6.3 实验二：Multi-Head VQ-VAE 是否比 RQ-VAE 更适合离散扩散？**

提出的问题：

并行 Semantic ID 是否比传统残差量化得到的 Semantic ID 更适合双向 Transformer？

设计的实验：

将 Multi-Head VQ-VAE 替换为：

* RQ-VAE
* RQ-KMeans
* OPQ

其余生成框架保持一致。

结果：

![](attachment/10.webp)

【结论】Multi-Head VQ-VAE 在三个数据集上均取得最佳表现。

这里我有一个自己的判断：

这个实验支持的是 Multi-Head VQ-VAE 与当前双向扩散架构具有更好的整体适配性。

它还没有完全证明：

所有 Semantic ID Token 都应该具有相同的语义重要性。

因为去掉残差量化的层级依赖，与证明不同 Token 的语义贡献相等，是两个不同的命题。

<div id="74-实验三两种-masking-机制是否都有必要" class="legacy-anchor"></div>

### **6.4 实验三：两种 Masking 机制是否都有必要？**

提出的问题：

History Masking 和 Next-Item Masking 是否分别发挥了作用？

设计的实验：

分别删除两项损失函数，比较推荐结果。

![](attachment/11.webp)

【结论】

两个任务都具有实际贡献：

* History Masking 帮助模型理解用户历史中的上下文关系。
* Next-Item Masking 帮助模型学习目标物品内部 Token 的关系。

这项实验是比较有说服力的消融实验。

<div id="75-实验四双向注意力是否真的优于因果注意力" class="legacy-anchor"></div>

### **6.5 实验四：双向注意力是否真的优于因果注意力？**

提出的问题：

推荐性能的提升究竟来自离散扩散，还是来自双向注意力？

设计的实验：

作者比较了四种注意力机制：

1. Causal Attention：物品之间、物品内部都采用因果注意力。
2. Inter-Item Causal：物品之间采用因果注意力，物品内部采用双向注意力。
3. Intra-Item Causal：物品之间采用双向注意力，物品内部采用因果注意力。
4. Bidirectional：全部采用双向注意力。

![](attachment/12.webp)

【结论】

双向注意力表现最好。

另外两种混合注意力也优于完全因果注意力的趋势，说明物品之间和物品内部的双向信息建模都有价值。

这项实验很好地拆解了论文的一个重要假设。

<div id="76-实验五自适应生成顺序是否优于固定生成顺序" class="legacy-anchor"></div>

### **6.6 实验五：自适应生成顺序是否优于固定生成顺序？**

提出的问题：

模型根据预测置信度决定 Token 生成顺序，是否比固定的左到右、右到左顺序更有效？

设计的实验：

比较：

* Left-to-Right
* Right-to-Left
* Adaptive

![](attachment/13.webp)

【结论】

Adaptive 在两个展示的数据集上都取得最佳表现。

这项实验直接支持论文最核心的设计主张之一。

不过作者还没有充分回答一个更深的问题：

模型预测概率最高的位置，是否真的意味着这个位置最容易正确预测？

这是后续可以独立研究的问题。

<div id="77-实验六生成步数与推荐性能有什么关系" class="legacy-anchor"></div>

### 6.7 实验六：生成步数与推荐性能有什么关系？

提出的问题：

减少扩散生成步数能否在保持推荐准确率的同时提升效率？

设计的实验：

控制生成步数：

​$T\in\{1,2,3,4\}$​

因为默认 Semantic ID 长度为 4，所以：

* $T=1$：一次生成四个 Token。
* $T=2$：每步生成两个 Token。
* $T=4$：每步生成一个 Token。

【结论】

生成步数增加，推荐性能整体提升。

这说明迭代生成和逐步利用上下文具有价值。

但也暴露了论文的一个局限：少步数生成的性能下降比较明显。

而且论文没有给出充分的端到端推理延迟、吞吐量和显存占用对比，因此还不能根据并行预测就断言其在实际部署中一定更快。

<div id="78-实验七history-masking-权重如何影响性能" class="legacy-anchor"></div>

### 6.8 实验七：History Masking 权重如何影响性能？

提出的问题：

两个训练任务之间应该如何分配权重？

设计的实验：

改变：

​$\lambda_{\text{His-Mask}}\in\{1,2,3,4,5\}$​

观察不同权重下的 Recall 和 NDCG。

【结论】

适度提高 History Masking 的权重能够改善推荐性能，但过高会削弱模型根据历史预测下一物品的能力。

这说明模型需要平衡：

* 理解历史上下文。
* 利用历史生成目标物品。

<div id="79-正式发表版本新增的实验sid-碰撞率和有效率" class="legacy-anchor"></div>

### 6.9 正式发表版本新增的实验：SID 碰撞率和有效率

这一点在你上传的 v1 中没有出现，但正式发表版增加了相关实验。

![](attachment/14.webp)

这里：

* Collision Rate：不同物品获得相同 SID 的比例。
* Validity Rate：生成的 SID 中能够映射到真实物品的比例。

结果说明，当前设置下生成的编码具有较好的区分能力和目录有效性，但并没有达到完全无碰撞、完全有效。

<div id="八论文-takeaways真正应该带走的五件事" class="legacy-anchor"></div>

## **七、论文 Takeaways：真正应该带走的五件事**

我认为这篇论文有五个值得长期记住的结论。

**第一，离散扩散是生成式推荐的一条独立技术路线。**

传统生成式推荐主要将 Semantic ID 当作自回归 Token 序列。

LLaDA-Rec 证明，可以直接在离散 Token 空间建立 Masking 和 Denoising 机制。

**第二，生成顺序本身可以成为模型需要解决的问题。**

传统自回归架构预先规定生成顺序。

LLaDA-Rec 则通过置信度决定生成顺序。

这为生成式推荐提供了新的优化维度。

**第三，Tokenizer 与生成架构必须联合考虑。**

残差量化适合层级生成，并行量化更适合不要求严格残差顺序的生成方式。

不能将 Semantic ID 的设计与生成模型割裂开来。

**第四，推荐模型需要同时理解物品之间和物品内部的关系。**

History Masking 与 Next-Item Masking 分别处理两种依赖。

这是一个可以迁移到其他推荐架构的设计思路。

**第五，推荐准确率与生成效率之间存在明显权衡。**

增加生成步数通常能够改善结果，但也会增加模型前向计算次数。

如何减少扩散步数，同时维持生成质量，是值得进一步研究的问题。
