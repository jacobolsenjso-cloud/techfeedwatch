---
title: "How Much Memory Does a Local LLM Need for AI?"
youtubeId: "AcTmeGpzhBk"
channelTitle: "Alex Ziskind"
channelId: "UCajiMK_CY9icRhLepS8_3ug"
publishedAt: "2025-05-27T15:39:09Z"
date: "2026-07-21"
updated: "2027-01-02"
tags:
  - "Hardware & Chips"
  - "AI & Tech"
targetQuestion: "how much memory does a local llm need"
summary: "A local LLM needs enough memory for the whole model file, plus room for your conversation. A small model fits in 8 GB, a 20 to 30 billion parameter model needs 16 to 32 GB, and a 120 billion parameter model needs about 80 GB. Fast graphics memory matters as much as size."
metaDescription: "A local LLM needs memory for the model file plus your conversation. See what fits in 8, 16, 24 and 128 GB, and why the speed of the memory matters too."
duration: "20:12"
viewCount: 608642
viewsUpdated: "2027-01-01"
thumbMax: true
isShort: false
recipe: 3
rewrittenAt: "2027-01-02"
faqs:
  - question: "How much graphics card memory (VRAM) do I need for a local LLM?"
    answer: "8 GB is enough for small models with about 4 to 8 billion parameters in 4-bit form. 16 GB fits models like gpt-oss-20b if you keep conversations short. 32 GB fits models with about 30 billion parameters. Long conversations need more."
  - question: "Can I run a local LLM without a graphics card?"
    answer: "Yes. Programs like Ollama can use the normal memory in your PC instead. It is slower, because normal memory sends data more slowly than the memory on a graphics card. Start with a small model."
  - question: "Is 16 GB of RAM enough for a local LLM?"
    answer: "It is enough to start. LM Studio, a free program for local AI, recommends at least 16 GB of RAM. Your system and other programs use some of it too, so pick a model file well below 16 GB."
  - question: "What does 4-bit mean for an AI model?"
    answer: "It means that each number in the model is stored in about 4 bits instead of 16. The file gets around 70% smaller, and the answers usually get only a little worse. This is called quantization."
keyFacts:
  - text: "OpenAI says that gpt-oss-20b needs 16 GB of memory and that gpt-oss-120b runs within 80 GB."
    source: "OpenAI"
    url: "https://openai.com/index/introducing-gpt-oss/"
  - text: "An 8 billion parameter model shrinks from about 16 GB to 5 GB when it is stored in 4-bit form."
    source: "llama.cpp"
    url: "https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md"
  - text: "NVIDIA lists 32 GB of memory and a speed of 1,792 GB per second for the GeForce RTX 5090."
    source: "NVIDIA"
    url: "https://www.nvidia.com/en-us/geforce/graphics-cards/compare/"
---

A local LLM needs enough memory to hold the whole model file, plus some room for your conversation. Small models fit in 8 GB, and models with 20 to 30 billion parameters need 16 to 32 GB. The very large ones, with about 120 billion, need around 80 GB.

An LLM is the kind of AI that writes text, like the one behind ChatGPT. **Local** means that it runs on your own computer and not on a company's servers. **Parameters** are the numbers the model has learned. More parameters often give better answers, but they always take more space.

## How much memory do popular models need?

These are downloads from Ollama, a free program that runs AI models at home. They are all stored in a small 4-bit form, which is explained below.

| Model | Parameters | Download | Memory to plan for |
| --- | --- | --- | --- |
| Qwen3.5 4B | 4 billion | 3.3 GB | 6 GB |
| Qwen3.5 9B | 9 billion | 6.6 GB | 10 to 12 GB |
| Gemma 4 12B | 12 billion | 8 GB | 12 GB |
| gpt-oss-20b | 21 billion | 14 GB | 16 GB |
| Gemma 4 31B | 31 billion | 20 GB | 24 to 32 GB |
| Llama 3.3 70B | 71 billion | 43 GB | About 50 GB |
| gpt-oss-120b | 117 billion | 65 GB | 80 GB |

OpenAI gives the numbers for its two gpt-oss models. Its 16 GB is a tight fit, so keep conversations short there. The rest of the last column is our own estimate, for a conversation of about 6,000 words.

New models come out often, but the rule stays the same. Take the size of the download, add about 10%, and then add a few GB for the conversation.

Want to check another model? Our free [local AI calculator](/tools/local-ai-calculator/) does the math for you.

## How do you work it out yourself?

You only need two numbers: the parameters, and how many bits each one takes.

**Parameters in billions × bits ÷ 8 = size in GB**

A model with 8 billion parameters in 16-bit form takes 8 × 16 ÷ 8 = 16 GB. In 4-bit form it takes about 4 GB. Real 4-bit files are a little bigger, because some parts of the model are kept in better quality.

Then add about 10% for running the model, and a few GB for the conversation.

## What does 4-bit mean?

AI models can be stored with fewer bits for each number. This is called [quantization](/glossary/quantization/). It works a bit like saving a photo in lower quality: the file gets smaller, and some detail is lost.

The makers of llama.cpp, a free program that many AI apps build on, have measured the size of one model with 8 billion parameters:

| Form | File size |
| --- | --- |
| 16-bit | 16.1 GB |
| 8-bit | 8.5 GB |
| 4-bit (Q4_K_M) | 4.9 GB |
| 2-bit (Q2_K) | 3.2 GB |

They also tested how well a similar model could guess the next word in a text. The 4-bit version scored about 3% worse than the 16-bit one. The 2-bit version scored about 56% worse, or 39% worse when it was made with extra care. So 4-bit is a good place to start, and 2-bit costs a lot of quality. Other models can give other results.

## Why do long conversations need more memory?

The model has to keep track of everything you have written and everything it has answered. It stores this in memory while you chat, and it grows with every word. The longest conversation a model can follow is called its [context window](/glossary/context-window/).

Our calculator gives an idea of how much it means. A model with 8 billion parameters in 4-bit form needs about 5.6 GB for a conversation of about 6,000 words. For one that is four times as long, it needs about 9.2 GB.

Ollama sets the length from the memory on your graphics card. With less than 24 GB, it starts with a short one. If you run out of memory, a shorter conversation is the easiest thing to try first.

## Does it have to be graphics memory?

No, but it helps a lot. The normal memory in a PC is called **RAM**, and the memory on a graphics card is called **VRAM**.

To write one word, the computer has to read most of the model from memory. So the speed of the memory sets a limit for how fast the answer can come.

| Hardware | Memory | Top speed |
| --- | --- | --- |
| Normal PC memory (DDR5-5600, two sticks) | You choose | About 90 GB per second |
| AMD Ryzen AI Max+ 395 | Up to 128 GB | About 256 GB per second |
| NVIDIA DGX Spark | 128 GB | 273 GB per second |
| GeForce RTX 5060 Ti | 8 or 16 GB | 448 GB per second |
| Apple M5 Max | Up to 128 GB | 614 GB per second |
| GeForce RTX 5070 Ti | 16 GB | 896 GB per second |
| GeForce RTX 5090 | 32 GB | 1,792 GB per second |

We worked out the numbers for normal PC memory and the AMD chip from their official data. The others come from the makers.

Here is what it means. Divide the speed by the size of the model, and you get the most word pieces it can write per second. AI people call these pieces [tokens](/glossary/token/). For a 20 GB model, that is at most about 4 per second in normal PC memory, and about 90 on an RTX 5090. Real numbers are lower.

If a model is too big for your graphics card, Ollama can put the rest in normal memory. It still works, but it gets slower.

## What is unified memory?

In most PCs, the graphics card has its own memory. In newer Macs, and in PCs with chips like the AMD Ryzen AI Max+, the processor and the graphics part share one big pool. This is called **unified memory**.

The good part is size. A PC with 128 GB can hold a model that no GeForce card for home use can hold alone. On an AMD PC with 128 GB, you can set aside up to 96 GB for graphics in Windows. AMD wrote that in July 2025.

The weak part is speed. The memory is slower than the memory on a big graphics card. You also normally choose the size when you buy the computer, so think ahead.

## Why are some big models still fast?

Some models only use a small part of themselves for each word. They are called **mixture of experts**, or MoE. gpt-oss-120b has 117 billion parameters, but only 5.1 billion are active at a time.

That makes it faster, but it does not save memory. The whole model still has to fit.

## What does the video add?

The video is by Alex Ziskind, who tests computers for programmers. He compares two versions of the same small Asus computer, one with 32 GB and one with 128 GB of shared memory. You see which models load, which ones fail, and how fast they write.

It fits this topic well, but it is from May 2025. The models he uses have newer versions now. The idea is the same.

## So how much memory should you buy?

- **You want to try it:** use the PC you have. Start with a model with about 4 billion parameters.
- **You want help with everyday writing:** 16 GB of graphics memory fits models with up to about 12 billion parameters well, and some bigger ones with short conversations.
- **You want larger models at good speed:** look for 24 to 32 GB of graphics memory.
- **You want the very large ones:** look at a computer with 128 GB of unified memory, and accept that it writes more slowly.

Try the model in a free online version before you spend money. If the small one is good enough for you, you do not need the big computer.

## Sources

- [Introducing gpt-oss](https://openai.com/index/introducing-gpt-oss/) — openai.com
- [gpt-oss sizes](https://ollama.com/library/gpt-oss) — ollama.com
- [Qwen3.5 sizes](https://ollama.com/library/qwen3.5) — ollama.com
- [Gemma 4 sizes](https://ollama.com/library/gemma4) — ollama.com
- [Llama 3.3 70B size](https://ollama.com/library/llama3.3:70b) — ollama.com
- [Context length in Ollama](https://docs.ollama.com/context-length) — docs.ollama.com
- [Ollama quickstart](https://docs.ollama.com/quickstart) — docs.ollama.com
- [LM Studio system requirements](https://lmstudio.ai/docs/app/system-requirements) — lmstudio.ai
- [File sizes after quantization](https://github.com/ggml-org/llama.cpp/blob/master/tools/quantize/README.md) — github.com
- [Quality after quantization](https://github.com/ggml-org/llama.cpp/blob/master/tools/perplexity/README.md) — github.com
- [Compare GeForce graphics cards](https://www.nvidia.com/en-us/geforce/graphics-cards/compare/) — nvidia.com
- [NVIDIA DGX Spark](https://www.nvidia.com/en-us/products/workstations/dgx-spark/) — nvidia.com
- [AMD Ryzen AI Max+ 395](https://www.amd.com/en/products/processors/laptop/ryzen/ai-300-series/amd-ryzen-ai-max-plus-395.html) — amd.com
- [Graphics memory on AMD PCs](https://www.amd.com/en/blogs/2025/faqs-amd-variable-graphics-memory-vram-ai-model-sizes-quantization-mcp-more.html) — amd.com
- [Mac Studio specifications](https://www.apple.com/mac-studio/specs/) — apple.com
- [DDR5 memory speeds](https://www.crucial.com/support/memory-speeds-compatability) — crucial.com
- [How memory speed limits an LLM](https://learn.arm.com/learning-paths/cross-platform/llm-decode-roofline/how-decode-uses-memory) — learn.arm.com
