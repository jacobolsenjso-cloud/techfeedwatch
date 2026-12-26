---
title: "Why Are GPUs Used for AI? They Handle the Heavy Math"
youtubeId: "RBmOgQi4Fr0"
channelTitle: "CNBC"
channelId: "UCvJJ_dzjViJCoLf5uKUTwoA"
publishedAt: "2025-11-21T17:00:52Z"
date: "2026-08-01"
updated: "2026-12-26"
tags:
  - "Hardware & Chips"
  - "AI & Tech"
summary: "GPUs power most AI because neural networks need huge amounts of simple math done at the same time. A GPU has many small cores that share that work, while a CPU has a few strong cores that handle one task after another. This article explains the difference, the software and memory that affect speed, and the cases where CPUs or custom chips are the better pick. It ends with a short guide to matching a chip to your AI job."
metaDescription: "Why are GPUs used for AI? They run huge amounts of math at once. See how GPUs compare with CPUs, TPUs and other chips, and when each one fits."
targetQuestion: "why are gpus used for ai"
duration: "15:59"
viewCount: 2366653
viewsUpdated: "2026-12-23"
thumbMax: true
isShort: false
recipe: 3
rewrittenAt: "2026-12-26"
faqs:
  - question: "What are AI GPUs?"
    answer: "They are graphics processing units used to run the math behind AI. IBM says a GPU has hundreds to thousands of cores designed to run floating-point calculations at the same time."
  - question: "What are AI GPUs used for?"
    answer: "AI GPUs handle large-scale model training and complex execution. Google Cloud says GPUs have the ability to perform massive numbers of calculations simultaneously, making them well-suited for computationally demanding AI tasks."
  - question: "How does AI use GPUs?"
    answer: "AI uses GPUs' thousands of parallel cores to run the matrix multiplications in deep neural network layers faster than CPUs, NVIDIA says. Those layers are linear algebra equations."
keyFacts:
  - text: "Leading data center GPUs have maintained dominant market adoption for training foundation models due to continuous improvements in floating-point operations per second (FLOP/s) per dollar."
    source: "Stanford Institute for Human-Centered Artificial Intelligence (HAI) 2025 AI Index Report"
    url: "https://hai.stanford.edu/assets/files/hai_ai-index-report-2025_chapter1_final.pdf"
  - text: "GPUs carry trade-offs including substantially higher hardware acquisition costs, elevated power consumption, and more complex programming requirements relative to standard CPUs."
    source: "IBM"
    url: "https://www.ibm.com/think/topics/cpu-vs-gpu-machine-learning"
godkendt: "2026-12-26"
---

Why are GPUs used for AI? They run the huge amount of simple math that neural networks need much faster than CPUs. As [NVIDIA](https://blogs.nvidia.com/blog/why-gpus-are-great-for-ai/) points out, deep neural networks are essentially layers of linear algebra, or math on grids of numbers. With thousands of parallel cores, graphics processing units run those matrix multiplications much faster and with better energy efficiency than CPUs. Even so, they are not the only choice, and certain workloads call for different hardware.

## How do CPU and GPU designs differ for machine learning?

A CPU has a few strong cores that work through tasks one after another, while a GPU has many smaller cores that do the same kind of math together. [IBM](https://www.ibm.com/think/topics/cpu-vs-gpu-machine-learning) says CPUs have a small number of advanced cores built for sequential processing and logic. GPUs have hundreds to thousands of cores designed to run floating-point calculations at the same time, which means math on numbers with decimal points.

Machine learning is mostly matrix multiplication, which means multiplying big grids of numbers again and again. Each small step is separate from the others, so many cores can share the work. Picture a few master chefs next to a huge crew of line cooks who each chop one onion.

The chip is built up in dozens of layers, and that is how this much counting power fits into something you can hold in your hand.

Training means teaching a model from large amounts of data. Google Cloud says GPUs are engineered for massive batches of calculations run at once during large-scale model training and complex execution.

In its 2025 AI Index Report, the Stanford Institute for Human-Centered Artificial Intelligence (HAI) says leading data center GPUs remain the most widely used chips for training foundation models (large, general-purpose AI models that can be adapted to many tasks). It credits steady gains in FLOP/s per dollar, meaning math operations per second for each dollar spent.

## Tensor Cores and CUDA make GPUs faster for AI

Tensor Cores are circuits inside Nvidia GPUs built for matrix math, and CUDA is Nvidia's software layer that lets programmers put the GPU to work on it.

Four things add up to the speed:

1. Many parallel cores, which NVIDIA says suit the matrix multiplications inside neural networks.
2. Circuits tuned for matrix math, such as Tensor Cores.
3. Software such as CUDA (Nvidia's programming layer for its GPUs) that lets developers avoid writing low-level code (detailed instructions tied to one chip) for every chip.
4. Falling cost per unit of math, which the HAI 2025 AI Index Report tracks as FLOP/s per dollar.

IBM says GPUs need more complex programming than standard CPUs.

## Is memory bandwidth what limits deep learning speed?

It can be. Memory bandwidth is how fast data moves between memory and the chip, and a chip with many cores gains nothing while it waits for numbers to arrive.

The FLOP/s per dollar measure in the HAI 2025 AI Index Report counts math speed, not data delivery. A chip that scores well there can still run slowly on a job that moves a lot of data. So anyone comparing chips should read the memory specs next to the math speed.

## GPUs are not always better than CPUs or ASICs

No. IBM says GPUs carry substantially higher hardware costs and higher power use than standard CPUs, on top of the more complex programming mentioned earlier.

The idea of a chip that does one job well and cheaply makes sense to me. It is a reminder that the biggest chip is not automatically the best fit.

An ASIC (application-specific integrated circuit) is a chip built for one job. [Google](https://blog.google/innovation-and-ai/products/difference-cpu-gpu-tpu-trillium/) says the TPU, or Tensor Processing Unit, is its own ASIC designed from the ground up to run AI-based compute tasks. It says they offer lower energy use and competitive price-performance on deep learning. Specialized AI chips go further than GPUs in fixing the hardware for one kind of math, which suits narrow jobs.

The table draws on IBM, Google Cloud and Google.

| Chip | Suits best | Main drawback |
|---|---|---|
| CPU | Sequential tasks, light workloads, basic inference (running a finished AI model to answer requests) (Google Cloud) | Few cores for parallel math (IBM) |
| GPU | Large-scale training, massive batches (Google Cloud) | Higher cost, power use and programming effort (IBM) |
| TPU (an ASIC) | Deep learning tensor operations (Google) | Designed strictly for tensor operations (Google) |

## When should you choose a CPU or TPU instead?

Pick a CPU for sequential work and light jobs such as basic inference. Consider a TPU for deep learning when energy use and price matter. Google Cloud says CPUs remain well-suited and cost-effective for sequential tasks and lighter workloads like basic inference.

Intel adds that its 4th and 5th Generation Xeon server processors with Advanced Matrix Extensions (AMX, built-in circuitry for matrix math) run 16-by-16-by-32 matrix multiplications in 16 clock cycles (the chip's basic timing steps). In Intel's view, that makes modern CPUs viable for low-latency deep learning inference without dedicated GPUs. Latency is the delay before an answer arrives.

AI is moving from static chatbot queries to agentic workflows (AI that calls tools and runs code). Red Hat says the enterprise CPU-to-GPU ratio is shifting from 1:8 in training toward 1:1 or 4:1. That is Red Hat's view of enterprise demand, not a rule for every setup.

## CNBC video: how Nvidia's GPUs, from AlexNet to Blackwell racks, came to dominate AI

[CNBC](https://www.cnbc.com/subscribe/cnbcplus?__source=plus|organic|social|bauoffer&tpcc=plus|organic|social|bauoffer) says Nvidia's GPUs rose to the center of AI because the parallel math behind graphics also suits neural networks. Its story starts in 2012 with AlexNet, a neural network that CNBC says beat the field in a prominent image recognition contest. The researchers behind it hacked a GPU to expose its parallel computing, CNBC reports.

According to CNBC, Nvidia, the leading maker of AI GPUs, shipped 6 million Blackwell GPUs (its latest generation of AI chips) over the last year. According to CNBC, one server rack connects 72 GPUs so they act as a single GPU, and such a rack sells for around $3 million.

According to CNBC, a single Nvidia GPU can cost upwards of $40,000, but startups still rely on them because designing a custom ASIC of their own costs minimum tens and often hundreds of millions of dollars. CNBC's Swiss Army knife comparison sums it up: a GPU does many kinds of parallel math, while an ASIC does one job very efficiently.

## How to choose the right chip for your AI workload

Match the chip to the job: GPUs for training large models, CPUs for light or sequential work, and TPUs or other ASICs for one fixed kind of deep learning at scale. Four questions help:

- Are you training a model or running a finished one?
- What will the chip cost to buy and to power? IBM flags higher costs and power use for GPUs.
- Does your team have the programming skills a GPU needs?
- Does data reach the chip fast enough? Check the memory specs.

For most people this choice shows up as the price, speed and energy use of the AI services they rent in the cloud.

The HAI 2025 AI Index Report shows that GPUs are the default for training large models. The evidence does not support them as the answer to every AI job.

## Sources

- [Why GPUs Are Great for AI | NVIDIA Blog](https://blogs.nvidia.com/blog/why-gpus-are-great-for-ai/) — nvidia.com
- [CPU vs. GPU for Machine Learning | IBM](https://www.ibm.com/think/topics/cpu-vs-gpu-machine-learning) — ibm.com
- [What is a GPU & Its Importance for AI | Google Cloud](https://cloud.google.com/discover/gpu-for-ai) — google.com
- [Hai ai index report 2025 chapter1 final (PDF)](https://hai.stanford.edu/assets/files/hai_ai-index-report-2025_chapter1_final.pdf) — stanford.edu
- [What’s the difference between CPUs, GPUs and TPUs?](https://blog.google/innovation-and-ai/products/difference-cpu-gpu-tpu-trillium/) — blog.google
- [Usher in a New Era of Accelerated AI on Intel® CPUs](https://www.intel.com/content/www/us/en/developer/articles/technical/usher-in-a-new-era-of-accelerated-ai-on-cpus.html) — intel.com
- [The CPU is back: Rethinking the CPU-GPU split for LLM inference](https://www.redhat.com/en/blog/cpu-back-rethinking-cpu-gpu-split-llm-inference) — redhat.com
