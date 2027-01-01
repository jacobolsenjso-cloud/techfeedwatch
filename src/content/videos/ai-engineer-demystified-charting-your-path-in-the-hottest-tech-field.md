---
title: "What Skills Does an AI Engineer Need? What Job Ads Ask For"
seoTitled: true
youtubeId: "TQwwK7P_J4I"
channelTitle: "CodeHead"
channelId: "UCFVteOob_YXJHPaGTqlDV2Q"
publishedAt: "2025-07-07T15:00:56Z"
date: "2026-07-12"
updated: "2026-12-31"
tags:
  - "AI & Tech"
  - "Coding"
targetQuestion: "what skills does ai engineer need"
summary: "An AI engineer builds products on top of ready-made AI models. Job ads from late 2026 mention Python, large language models, AI agents and document search most often. You also need to test AI answers and keep the system safe. You do not need to train your own models for most of this work, but few ads for beginners mention AI skills."
metaDescription: "Python, language models, agents and testing: see which skills 2,629 AI engineer job ads mention, what they mean, and what the closest jobs pay."
duration: "5:44"
viewCount: 196640
viewsUpdated: "2027-01-01"
thumbMax: true
isShort: false
recipe: 3
rewrittenAt: "2026-12-31"
faqs:
  - question: "Do AI engineers need Python?"
    answer: "In most cases, yes. Incumbently found Python in 76% of 2,629 AI engineer job ads from October and November 2026. Only language models were mentioned more often, in 79%."
  - question: "Do you need a degree to become an AI engineer?"
    answer: "There is no single rule. The US Bureau of Labor Statistics lists a bachelor's degree as the usual start for software developers and data scientists, and a master's for research scientists. It has no separate page for AI engineers."
  - question: "How much does an AI engineer earn?"
    answer: "There is no official US figure for the title. The closest jobs had median pay of $134,040 for software developers and testers and $120,230 for data scientists in May 2025, says the Bureau of Labor Statistics."
  - question: "Is an AI engineer the same as a machine learning engineer?"
    answer: "No, but they overlap. AI engineers mostly build products with ready-made models. Machine learning engineers more often train models and keep them running."
keyFacts:
  - text: "Language models appear in 79% of AI engineer job ads, Python in 76% and AI agents in 72%, in a count of 2,629 ads from October 1 to November 22, 2026."
    source: "Incumbently"
    url: "https://www.incumbently.com/research/ai-engineer-jobs"
  - text: "Only 1.4% of job ads for people with 0 to 2 years of experience mention AI skills, against 9.3% of ads that ask for 5 years or more."
    source: "Lightcast"
    url: "https://lightcast.io/resources/blog/tracking-ai-workforce-trends-october-2026-update"
  - text: "US data scientist jobs are expected to grow 35% from 2025 to 2035."
    source: "U.S. Bureau of Labor Statistics"
    url: "https://www.bls.gov/ooh/math/data-scientists.htm"
---

An AI engineer needs Python and a good grip on AI language models. You must also be able to connect a model to data and other programs, and test its answers. Job ads from late 2026 point to building with ready-made models more than training new ones.

A language model is the kind of AI behind ChatGPT, Claude and Gemini. It reads text and writes text back.

## Which skills do job ads mention most?

Incumbently, a job data site, counted words in 2,629 AI engineer ads posted from October 1 to November 22, 2026. The table shows how many of them mention each skill:

| Skill | Share of ads | In plain words |
| --- | --- | --- |
| Language models | 79% | Using AI that reads and writes text |
| Python | 76% | The main programming language for AI |
| AI agents | 72% | AI that carries out tasks in steps |
| RAG | 51% | Letting AI look things up in your documents |
| Azure / AWS | 39% / 38% | Running the product on rented computers |
| Vector databases | 29% | Storage that finds text by meaning |
| Prompt engineering | 28% | Writing clear instructions for the AI |
| MCP | 24% | A shared way to connect AI to other programs |
| Evals | 21% | Tests that measure how good the answers are |

A word in an ad is not always a demand. It can also describe the team or the product, and Incumbently says so itself.

Another count, of 3,449 ads on the job site InterviewStack in May 2026, gives the same picture with lower numbers. It found Python in 71% of the ads and RAG in 40%.

## What do these skills look like at work?

Think of a shop that wants an AI helper to answer questions about returns. The AI engineer has to do four things:

1. **Give it the right facts.** The model does not know the shop's rules. With RAG, short for [retrieval-augmented generation](/glossary/retrieval-augmented-generation/), the system first finds the right page and then writes the answer from it.
2. **Let it do things.** The helper may need to look up an order. Anthropic's guide calls this tool use: the model asks for a function, and your own code runs it.
3. **Test it.** Collect real questions with known answers, and run them again after every change. Anthropic advises clear goals that you can measure, and many automatic tests.
4. **Watch it in use.** Follow the cost, the speed and the wrong answers once real customers use it.

Step 3 is easy to skip. A demo that works five times can still fail one time in twenty, and only a larger test will show it.

## How is it different from a machine learning engineer?

The newsletter Latent Space described the AI engineer in 2023 as a developer who builds products with existing models. You do not need a PhD for that, the essay says. The machine learning engineer works closer to the model itself, with training and data.

The job ads show a similar split. Incumbently found agents in 72% of AI engineer ads, but in 32% of ads for machine learning engineers. PyTorch, a tool for training models, was in 15% against 44%.

Incumbently warns that some jobs have only changed name, so read the tasks in the ad and not just the title. The article on [the two career paths](/video/ml-engineer-vs-ai-engineer-don-t-get-trapped-in-the-wrong-career-path/) goes deeper.

## Do you need a degree and advanced math?

It depends on which kind of job you want. The US Bureau of Labor Statistics has no page for AI engineers, but it covers three jobs close by.

Pay is the median for May 2025, and growth is the forecast for 2025 to 2035. The degree is the usual one for a first job:

| Job | Median pay | Degree | Growth |
| --- | --- | --- | --- |
| Software developer or tester | $134,040 | Bachelor's | 10% |
| Data scientist | $120,230 | Bachelor's | 35% |
| Computer research scientist | $140,300 | Master's | 22% |

Math is harder to pin down. As a rule of thumb, building with ready-made models takes solid programming and enough statistics to read a test result. Training models yourself takes more: linear algebra, calculus and probability.

## Which security skills matter?

An AI system can be fooled by text. OWASP, a group that works on software security, puts prompt injection first on its 2025 list of risks for language models. For example, someone hides instructions in a text the AI reads.

Three questions should be asked for every AI product:

- What can the AI read, and could any of it come from a stranger?
- What can it do without a person saying yes?
- Could it show private information to the wrong person?

Try the page on [how AI agents get tricked](/tools/how-ai-agents-get-tricked/) to see the first problem for yourself.

## Is most of the job really cleaning data?

You often hear that 80% of the time goes to cleaning data. Leigh Dodds, who works with open data, tried to find the source. He traced it mainly to a 2016 survey of data scientists.

In that survey, cleaning and sorting took 60% of the time and collecting data took 19%. You only reach about 80% by adding the two. A later survey he looked at, from 2018, put cleaning at about 15%.

So the 80% figure is not well supported. Those surveys asked data scientists, not AI engineers. Messy data is still part of the job: an AI helper that reads old or wrong documents will give old or wrong answers.

## Is it hard to get the first job?

It can be. We found no figure that measures it directly, and the numbers point in different directions:

- **A bigger share of the ads:** Indeed says 7.8% of US job ads in November 2026 were linked to AI. The old record was 3.3% in 2022.
- **Few for beginners:** Lightcast says 1.4% of ads for people with 0 to 2 years of experience mention AI skills. For ads that ask for 5 years or more, it is 9.3%.
- **Fewer young workers in some jobs:** Stanford researchers looked at people aged 22 to 25. In the jobs most open to AI, their employment fell about 11% from November 2022 to June 2026. In the least open jobs, it grew about 10%. The researchers say this does not prove that AI is the cause.
- **A brighter sign:** NACE, a US group for colleges and employers, asked 185 employers in early 2026. The typical one planned to hire 5.6% more new graduates than the year before. That covers all kinds of jobs.

One possible way in is to start as a software developer or data analyst, and take on AI tasks there.

## What does the video say?

The channel CodeHead gives a funny and blunt picture of the job in a video from July 2025. It talks about Python, math, messy data and long waits while a model trains. It also says good pay brings tough competition.

Much of it fits a machine learning engineer better than the AI engineer in the job ads from 2026. Agents, RAG and tests of AI answers are hardly part of it. The video repeats the 80% claim about data without a source, and it has a paid sponsor section at the end.

## In what order should you learn the skills?

1. **Python and the basics of programming.** Learn to read files, call other services and find errors.
2. **SQL.** It is the language used to get data out of databases.
3. **One AI model through its API.** An API is a way for programs to talk to each other. Send a question from your own code, and handle the answer.
4. **RAG on your own documents.** Start with a few pages that you know well, so that you can spot mistakes. The AI service receives the text, so leave out private and work files.
5. **Tests.** Write a list of questions with correct answers, and measure how many the system gets right.
6. **One tool and one limit.** Let the AI do one small task, and make it ask before it changes anything.
7. **Put it online.** Learn one cloud service well enough to keep a small product running. You pay for what you use, so set a spending limit and an alert first.

One finished project with test results shows more than a long list of courses. Write down what failed and how you fixed it, because that is what the job is like.

## Sources

- [AI Engineer Jobs](https://www.incumbently.com/research/ai-engineer-jobs) — incumbently.com
- [AI Engineer Skills Companies Want in 2026](https://dev.to/gnana_6392e836fd500a957dc/ai-engineer-skills-companies-want-in-2026-3449-posting-analysis-5f9l) — dev.to
- [Tool Use Overview](https://platform.claude.com/docs/en/build-with-claude/tool-use/overview) — platform.claude.com
- [Define Success and Build Evaluations](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests) — platform.claude.com
- [File Search](https://developers.openai.com/api/docs/guides/tools-file-search) — developers.openai.com
- [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer) — latent.space
- [Software Developers, Quality Assurance Analysts, and Testers](https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm) — bls.gov
- [Data Scientists](https://www.bls.gov/ooh/math/data-scientists.htm) — bls.gov
- [Computer and Information Research Scientists](https://www.bls.gov/ooh/computer-and-information-technology/computer-and-information-research-scientists.htm) — bls.gov
- [OWASP Top 10 for LLM Applications](https://genai.owasp.org/llm-top-10/) — genai.owasp.org
- [Do Data Scientists Spend 80% of Their Time Cleaning Data?](https://blog.ldodds.com/2020/01/31/do-data-scientists-spend-80-of-their-time-cleaning-data-turns-out-no/) — blog.ldodds.com
- [US Labor Market Snapshot, November 2026](https://hiringlab.indeed.com/2026/11/24/us-labor-market-snapshot-november-2026/) — hiringlab.indeed.com
- [Tracking AI Workforce Trends, October 2026](https://lightcast.io/resources/blog/tracking-ai-workforce-trends-october-2026-update) — lightcast.io
- [Canaries in the Coal Mine, August 2026 Update](https://digitaleconomy.stanford.edu/news/canariesaug26) — digitaleconomy.stanford.edu
- [Outlook Brightens for College Class of 2026](https://naceweb.org/about-us/press/2026/outlook-brightens-for-college-class-of-2026-entry-level-hiring) — naceweb.org
