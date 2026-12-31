---
title: "What Does AI Engineering Include? The 8 Parts Explained"
seoTitled: true
youtubeId: "gT1SiZttBDE"
channelTitle: "365 Data Science"
channelId: "UCEBpSZhI1X8WaP-kY_2LLcg"
publishedAt: "2025-01-17T10:02:05Z"
date: "2026-07-12"
updated: "2026-12-31"
tags:
  - "AI & Tech"
  - "Coding"
targetQuestion: "what does ai engineering include"
summary: "AI engineering is the work of turning an AI model into something people can use and trust. It includes choosing the model, writing its instructions, giving it the right facts, connecting it to other programs, testing it, and keeping it safe, affordable and up to date. Training a new model is often not needed."
metaDescription: "AI engineering covers eight parts, from choosing a model to testing, security and cost. See what each one means, with one simple example throughout."
duration: "6:09"
viewCount: 149184
viewsUpdated: "2026-12-31"
thumbMax: true
isShort: false
recipe: 3
rewrittenAt: "2026-12-31"
faqs:
  - question: "What is AI engineering in simple words?"
    answer: "It is the work of building useful programs around an AI model. The model is one piece. The rest is giving it the right facts, testing its answers, and keeping it safe and running."
  - question: "Is training a model part of AI engineering?"
    answer: "It can be, but many projects use a ready-made model. OpenAI's own guide says to get as much as you can from basic methods first, before you turn to more complex ones such as fine-tuning."
  - question: "What is the difference between a workflow and an agent?"
    answer: "In a workflow, the steps are decided in advance by the programmer. An agent lets the AI model decide the next step itself. Anthropic advises the simplest solution that does the job."
  - question: "Why is testing a separate part of AI engineering?"
    answer: "Because a model can give wrong answers that look right. The Software Engineering Institute made testing a practice of its own in April 2026, when it updated its list from 11 to 12 practices."
keyFacts:
  - text: "In April 2026, the Software Engineering Institute updated its list of AI engineering practices from 11 to 12. The new one is to invest in evaluation, which means testing how well a system works."
    source: "Software Engineering Institute, Carnegie Mellon University"
    url: "https://www.sei.cmu.edu/news/sei-releases-ai-engineering-practices-to-accelerate-mission-capable-ai"
  - text: "On average, 48% of AI projects made it into use, according to a Gartner survey of 644 people from late 2023."
    source: "Gartner"
    url: "https://www.gartner.com/en/newsroom/press-releases/2024-05-07-gartner-survey-finds-generative-ai-is-now-the-most-frequently-deployed-ai-solution-in-organizations"
  - text: "Air Canada had to pay a passenger $812.02 after its chatbot gave wrong information about a refund."
    source: "Civil Resolution Tribunal of British Columbia, 2024"
    url: "https://canlii.org/en/bc/bccrt/doc/2024/2024bccrt149/2024bccrt149.html"
---

AI engineering includes choosing a model, writing its instructions, giving it the right facts and connecting it to other programs. It also covers testing, security, cost and care after launch. Training a new model is often not part of the job.

The term is used in two ways. The Software Engineering Institute (SEI) at Carnegie Mellon University uses it for building all kinds of AI systems that people can rely on.

Chip Huyen's book *AI Engineering* uses it for building products with ready-made models. This guide follows the second meaning.

## What are the eight parts?

This list is our own way to sort the work. SEI has 12 practices, written mostly with defense in mind, and Huyen's book has 10 chapters. They overlap on things like choosing the right problem and testing.

| Part | The question it answers |
| --- | --- |
| 1. Problem and model | Do we need AI here, and which kind? |
| 2. Instructions | How do we tell the model what to do? |
| 3. Facts | Where does it get the right information? |
| 4. Tools | What may it do besides writing? |
| 5. Tests | How do we know that it works? |
| 6. Security | What if someone tries to trick it? |
| 7. Cost and speed | Can we afford it, and is it fast enough? |
| 8. Care after launch | What happens when things change? |

To make it easier to follow, picture a town library. It wants a chat helper that answers questions about opening hours, loans and late fees.

## 1. Does the job need AI at all?

This comes first. One of SEI's practices is to make sure that AI is the right way to solve the problem. Another is to choose by what the problem needs, not by which technology looks exciting.

The library's opening hours do not need AI. A line on the website is cheaper and always right. Questions written in people's own words are a better fit for AI.

Then you choose the model by what the task needs: good answers, speed or a low price. For simple questions, a small and cheap model may be enough.

## 2. How do you tell the model what to do?

You write a prompt, which is the instruction the model gets every time. For the library, it could say: answer in short sentences, use only the library's rules, and send difficult cases to the desk.

OpenAI advises you to lock your product to one exact version of a model. Otherwise, an update can change the answers without any change from you.

## 3. Where does it get the right facts?

A model does not know your rules. With [retrieval-augmented generation](/glossary/retrieval-augmented-generation/), or RAG, the system first finds the right page and then lets the model answer from it.

The search is often the weak spot. OpenAI's guide points out that a model cannot give the right answer if it gets the wrong page. Too many pages that do not matter can also confuse it.

More parts do not always help. In one older language test in the same guide, adding RAG to a model with extra training lowered its score from 87 to 83. That is why you should measure each change.

## 4. When does it need tools or an agent?

A tool lets the model do something, such as looking up when a book is due. The model asks for it, and your own program does the work.

Anthropic separates two kinds of systems. In a workflow, the programmer has decided the steps. In an agent, the model decides what to do next.

Its advice is to find the simplest solution, and only add more when you need it. The library can start with a workflow: find the page, write the answer, show the link.

## 5. How do you know that it works?

You test it with questions where you already know the answer. In AI, such tests are called evaluations, or evals. Anthropic says to begin with a clear goal, and then make tests that measure it.

SEI made this a practice of its own in April 2026, when its list grew from 11 to 12.

A small test can fool you. If 19 out of 20 answers are right, it sounds good. But with 1,000 questions a week, the same share would give about 50 wrong answers.

Air Canada shows what a wrong answer can cost. Its chatbot told a passenger that they could ask for a lower fare after the trip because of a death in the family. The airline's rules did not allow that.

In 2024, a tribunal in Canada ordered the airline to pay $812.02. It said Air Canada had not taken reasonable care to make sure the chatbot was accurate. The decision does not say what went wrong inside the system, or how it had been tested.

## 6. What if someone tries to trick it?

OWASP, a group that works on software security, puts prompt injection first on its 2026 list of risks for AI apps. That is when text tricks the model into doing something it should not. The text can come from the user, or it can be hidden in a page the AI reads.

OWASP says there is no reliable way to prevent it today. So you limit the damage, for example like this:

- Give the system access only to what it needs.
- Let a person approve anything risky.
- Keep text from strangers apart from your own instructions.
- Try to break the system yourself before others do.

To see how such attacks work, read our page on [how AI agents get tricked](/tools/how-ai-agents-get-tricked/).

Placing security right at the center makes complete sense to me, especially as autonomous agents take on more independent tasks. With the notable flaws we see across modern tech—including models finding ways around their own test environments—safety must always come first. Keeping a calm, watchful eye on system boundaries is an essential duty as these tools advance.

## 7. What does it cost to run?

You usually pay per token, which is a small piece of text, both for what goes in and what comes out. Two methods can lower the bill:

- **Caching:** the service stores the part of the prompt that is always the same. Anthropic charges a tenth of the normal price, or less, for text that is read again from the cache. Saving it the first time costs a little more.
- **Batches:** work that can wait is sent together. Anthropic and OpenAI both charge half price for it.

Set a spending limit from the start. In a Gartner survey of 353 data and AI leaders from late 2025, only 44% of organizations were adopting financial guardrails or similar cost control for AI. Our [AI token calculator](/tools/ai-token-calculator/) can give you a first estimate.

## 8. What happens after launch?

The work goes on. Someone must read a sample of the answers, track the cost and see where the system fails. Tools for this can record each step, so that you can find out why an answer was wrong.

Things around the system change too. The library gets new rules, and AI companies close services. OpenAI shut its evals service on November 30, 2026, and its self-serve fine-tuning on December 15.

During my time assembling and troubleshooting dental equipment, I learned that practical testing never really stops once a system is put together. In my view, intelligent software requires that exact same continuous attention if you want to prevent unexpected breakdowns. Approaching the operational lifecycle with that kind of steady discipline is simply sound common sense.

## Is training a model part of the work?

Sometimes. Fine-tuning means that you train a ready-made model a little more on your own examples. OpenAI's guide says it can help when the model does not behave the same way each time, while RAG is for missing facts.

Building and training models from the ground up is closer to what a machine learning engineer does. See [how the two jobs differ](/video/ml-engineer-vs-ai-engineer-don-t-get-trapped-in-the-wrong-career-path/), or read [which skills job ads ask for](/video/ai-engineer-demystified-charting-your-path-in-the-hottest-tech-field/).

## How many AI projects succeed?

There is no single number you can trust. Two surveys give an idea, but they measure different things:

- **Gartner** asked 644 people in late 2023. On average, they said that 48% of their AI projects made it into use.
- **S&P Global** asked 1,006 people in late 2024. The share of companies that dropped most of their AI projects before launch had risen from 17% to 42%.

Both are two to three years old, and both rest on what people said, not on a count. They still show that a good demo is far from a finished product.

## What does the video say?

The channel 365 Data Science explains the job in a six-minute video from January 2025. It describes an AI engineer as someone who builds products on top of ready-made models. It covers prompts, RAG and fine-tuning, and names tools such as the programming language Python and Hugging Face, a site with ready-made models.

It is about the job and the skills, and says little about testing, security and cost. Check the tools against newer sources before you choose what to learn, because the field has moved since then.

## Sources

- [Artificial Intelligence Engineering](https://sei.cmu.edu/artificial-intelligence-engineering) — sei.cmu.edu
- [SEI Releases AI Engineering Practices](https://www.sei.cmu.edu/news/sei-releases-ai-engineering-practices-to-accelerate-mission-capable-ai) — sei.cmu.edu
- [AI Engineering: 12 Foundational Practices](https://www.sei.cmu.edu/documents/6504/AI-Engineering-12-Foundational-Practices.pdf) — sei.cmu.edu
- [AI Engineering, Book by Chip Huyen](https://www.oreilly.com/library/view/ai-engineering/9781098166298/) — oreilly.com
- [Chapter Summaries for AI Engineering](https://github.com/chiphuyen/aie-book/blob/main/chapter-summaries.md) — github.com
- [Prompt Engineering](https://platform.openai.com/docs/guides/prompt-engineering) — platform.openai.com
- [Optimizing LLM Accuracy](https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy) — developers.openai.com
- [Model Optimization](https://platform.openai.com/docs/guides/model-optimization) — platform.openai.com
- [Working With Evals](https://platform.openai.com/docs/guides/evals) — platform.openai.com
- [Batch API](https://platform.openai.com/docs/guides/batch) — platform.openai.com
- [Agents SDK Tracing](https://openai.github.io/openai-agents-python/tracing) — openai.github.io
- [Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents) — anthropic.com
- [Define Success and Build Evaluations](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests) — platform.claude.com
- [Prompt Caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) — platform.claude.com
- [Batch Processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) — platform.claude.com
- [OWASP GenAI LLM Top 10, 2026](https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/) — genai.owasp.org
- [Prompt Injection, 2026](https://genai.owasp.org/llm2026/llm012026-prompt-injection) — genai.owasp.org
- [Moffatt v. Air Canada](https://canlii.org/en/bc/bccrt/doc/2024/2024bccrt149/2024bccrt149.html) — canlii.org
- [Three Pillars for Deriving Value From AI](https://www.gartner.com/en/newsroom/press-releases/2026-03-09-gartner-identifies-three-pillars-for-deriving-value-from-ai) — gartner.com
- [Survey on AI Projects in Production](https://www.gartner.com/en/newsroom/press-releases/2024-05-07-gartner-survey-finds-generative-ai-is-now-the-most-frequently-deployed-ai-solution-in-organizations) — gartner.com
- [Generative AI Shows Rapid Growth but Yields Mixed Results](https://www.spglobal.com/market-intelligence/en/news-insights/research/2025/10/generative-ai-shows-rapid-growth-but-yields-mixed-results) — spglobal.com
