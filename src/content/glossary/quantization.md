---
term: "Quantization"
slug: "quantization"
aliases: ["quantized model", "quantized models"]
category: "AI"
definition: "Quantization stores the numbers inside an AI model with fewer bits, so the model takes less memory and can run on smaller hardware, at the cost of some precision."
metaDescription: "Quantization stores an AI model's numbers with fewer bits, so it needs less memory and runs on smaller hardware, at the cost of some precision."
---

An AI model is mostly a very long list of numbers, called parameters or weights. Open models are often published with 16 bits per number. Quantization rewrites those numbers with fewer bits, such as 8 or 4, a little like rounding prices to the nearest dollar: each one is slightly off, but the total still tells you what you need to know.

## What it saves

The arithmetic is simple. A billion parameters take about 2 GB at 16-bit, 1 GB at 8-bit and 0.5 GB at 4-bit. A model with 8 billion parameters therefore shrinks from about 16 GB to about 4 GB, which is the difference between needing a workstation card and fitting on an ordinary graphics card.

Smaller often means faster too. When a model runs on a home computer, much of the time goes to reading the weights from memory, and there is less to read.

## What it costs

Rounding loses information. At 8-bit the difference is usually hard to notice. At 4-bit it is generally small, which is why 4-bit is a common choice for running models at home. Below that, quality tends to drop faster, though how much depends on the model and the method used.

File names such as Q8, Q5 and Q4 give the approximate number of bits. Real files are often a little larger than the simple sum, because some parts of the model are kept at higher precision.

## What it does not shrink

Quantizing the weights does not shrink the memory used by the conversation itself, which grows with every token. A long chat can need several extra gigabytes. The [local AI calculator](/tools/local-ai-calculator/) shows both parts, so you can check whether a model fits your computer before you download it.
