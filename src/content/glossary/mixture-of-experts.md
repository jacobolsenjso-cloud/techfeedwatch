---
term: "Mixture of Experts"
slug: "mixture-of-experts"
aliases: ["mixture-of-experts", "mixture-of-experts model"]
category: "AI"
definition: "A mixture of experts (MoE) is an AI model split into many smaller parts, called experts, where only a few are used for each token, so a large model does less work per word."
metaDescription: "A mixture of experts (MoE) is an AI model split into many parts, called experts. Only a few are used per token, so a large model does less work."
---

In a standard language model, every parameter takes part in producing every token. A mixture-of-experts model, usually shortened to MoE, divides some of its layers into many separate blocks, called experts. A small component called a router picks a few of them for each token, and the rest sit idle until they are needed.

The name is slightly misleading. The experts are not a lawyer, a doctor and a programmer. The split is learned during training, and what each expert ends up handling is often hard to describe in human terms.

## How to read the name

MoE models often carry two sizes. In "30B-A3B", the model has about 30 billion parameters in total, and about 3 billion are active for each token. The first number tells you how much memory the model needs. The second tells you roughly how much work each token takes.

Qwen3 30B-A3B, for example, has 128 experts in each of its expert layers and uses 8 of them per token, according to its [published configuration](https://huggingface.co/Qwen/Qwen3-30B-A3B/blob/main/config.json).

## Why it matters for your computer

The whole model still has to be stored somewhere, because any expert might be picked next. An MoE model does not need less memory than a standard model with the same total size.

The gain is in speed. Because only a small part is read for each token, an MoE model usually copes better when it is too big for the graphics card and some of it has to sit in slower system memory. The [local AI calculator](/tools/local-ai-calculator/) lets you choose MoE and see whether a model fits.
