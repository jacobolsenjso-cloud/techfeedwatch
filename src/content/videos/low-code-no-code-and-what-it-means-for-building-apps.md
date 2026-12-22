---
title: "Low-code/no-code, and what it means for building apps"
youtubeId: "6ikHTL0j6tc"
channelTitle: "m365 Show | M365, Azure Cloud, Power Platform & AI"
channelId: "UCIdo4tN3khKldHP3733E9JA"
publishedAt: "2026-10-29T02:20:41Z"
date: "2026-12-22"
skrevet: "2026-12-21T00:30:18.242Z"
tags:
  - "Automation"
  - "Coding"
summary: "Low-code and no-code are ways to build apps by arranging ready-made visual blocks instead of typing every line of code. Low-code lets developers add code when needed, and no-code asks for none. Businesses use them to build tools faster, but OWASP warns about data risks. This article explains the difference, who uses these tools, and whether they will replace programmers."
metaDescription: "Low-code/no-code lets people build apps with visual tools instead of hand-written code. See how they differ, who uses them and what risks to weigh."
targetQuestion: "what is low-code/no-code"
duration: "14:03"
viewCount: 20
viewsUpdated: "2026-12-21"
thumbMax: true
isShort: false
recipe: 3
faqs:
  - question: "What is the difference between low-code and no-code?"
    answer: "Low-code gives developers visual tools, pre-built parts and APIs to cut hand-coding, while no-code uses only drag-and-drop tools and needs no programming knowledge, IBM says. SAP adds that low-code suits technical users, and no-code suits business users building simpler departmental apps."
  - question: "How much faster is low-code than traditional coding?"
    answer: "Low-code application development is 10 to 20 times faster than traditional coding methods according to Forrester Research, EY reports. That is what the approach can do, not a promise for every project."
  - question: "Are low-code and no-code apps secure?"
    answer: "They can be, but the Open Web Application Security Project (OWASP) warns that widespread citizen development brings serious risks, including account impersonation, authorization misuse and sensitive data leakage. Security depends on rules and checks, not on the tool alone."
  - question: "Will low-code replace professional developers?"
    answer: "Probably not, since the research points the other way. Forrester's January 2024 report found that 87% of enterprise developers use low-code platforms for at least some of their work."
keyFacts:
  - text: "The research firm notes that low-code platforms employ visual, declarative techniques instead of traditional lines of programming."
    source: "Forrester"
    url: "https://www.forrester.com/blogs/why-you-need-to-know-about-low-code-even-if-youre-not-responsible-for-software-delivery/"
  - text: "The worldwide market for low-code development technologies is projected to reach $58.2 billion by 2029, expanding at a compound annual growth rate of 14.1%."
    source: "Gartner's November 2025 forecast analysis"
    url: "https://www.gartner.com/en/documents/7146430"
godkendt: "2026-12-22"
---

Low-code platforms rely on visual tools rather than hand-written code to accelerate application delivery.

## How do low-code and no-code platforms differ?

Low-code gives developers visual tools plus room to add code. No-code relies on drag-and-drop tools alone. [IBM](https://www.ibm.com/think/topics/low-code-vs-no-code) says low-code platforms offer visual tools, pre-built components and APIs (links that let programs talk to each other) to reduce hand-coding. It says no-code platforms need zero programming knowledge.

[SAP](https://www.sap.com/uk/resources/what-is-low-code-no-code) draws the same line by user.

| | Low-code | No-code |
|---|---|---|
| Main users | Technical users and developers | Non-technical business users |
| Coding | Visual tools, with basic scripting when needed | None, drag-and-drop only |
| Typical use | Apps that need customization and flexibility | Simpler departmental apps |

Gartner takes a blunter view. Gartner says no-code is largely a marketing term for tools aimed at non-professional "citizen developers" (employees who build apps without being programmers by trade). Nearly all tools sold as low-code/no-code run on a low-code architecture underneath, Gartner says. That design lets users add code and supports scripting (writing short bits of code to control what the tool does).

Many products sit in the middle. The label on the box says less than what the tool lets you do.

## Citizen developers and IT teams use them to ship apps faster

Business staff and professional developers both use these platforms, mainly to deliver applications faster. A marketing or finance employee can build a simple internal tool, while a developer can use the same platform to skip repetitive work.

EY notes that low-code application development is 10 to 20 times faster than traditional coding methods, according to Forrester Research. That figure shows what the approach can achieve, not what every project will get.

Adoption is wide. Forrester's January 2024 report found that 87% of enterprise developers use low-code platforms for at least some of their work. Forrester adds that this wide use helped push the low-code and digital process automation market (software that builds apps and automates routine business workflows) to $13.2 billion by the end of 2023.

Gartner expects more growth. Gartner's November 2025 forecast projects the worldwide low-code market will reach $58.2 billion by 2029, growing 14.1% a year.

## What are the security and governance risks of low-code apps?

Apps built by many non-specialists can expose company data.

- Account impersonation: someone acts as another user.
- Authorization misuse: a person does things their role should not allow.
- Sensitive data leakage: private information reaches people who should not see it.

OWASP publishes a Citizen Development Top 10 list of such risks. The risks grow with the number of builders, because each new app is one more thing to protect.

Governance means the rules for who may build, which data they may touch and who reviews the result. Without those rules, a quick app made by one employee can handle customer or staff records unnoticed.

Security is the part I would never skip. Attackers are very skilled today, and a small forgotten app holding customer records is just the kind of door they look for. Strong passwords and two-step verification on the builder accounts are a simple place to start.

Before building a tool that touches personal or financial data, ask the IT or security team. A drag-and-drop screen hides the code, but it does not hide the risk.

## Low-code is unlikely to replace professional software engineers

Developers are among the heaviest users of low-code, not its victims. As Forrester's January 2024 report showed, 87% of enterprise developers use these platforms for some of their work.

IBM says low-code reduces manual hand-coding for developers, which is less than removing it. And since Gartner says nearly all these tools rest on an architecture that supports scripting, code stays in the picture.

The sources do not say jobs are safe, because they measure tool use, not job numbers. The likely shift is that simple apps move to business teams and developers spend more time on harder problems.

I think the honest takeaway is that tools like this, and AI, raise the bar for learning. Some work will shift or disappear, and that is real. I would rather meet it with knowledge than with fear, and keep picking up new skills along the way.

Verdict: the evidence shows developers' work changing rather than disappearing.

## m365 Show: Low-Code Versus Pro-Code, With Approval Forms and Trackers

m365 Show compares low-code with pro-code using a furniture-building analogy. Pro-code means writing the instructions yourself. The creator calls low-code "building by dragging pieces together." No-code is a flat-pack kit. Low-code is the same kit with a saw nearby, and pro-code is raw timber.

In the creator's telling, a builder drops in a form and connects it to a list of requests. Then they add a step that emails the approver, without writing code. The creator lists other tools that business staff might build:

- A new-hire checklist in recruiting.
- A spend tracker in finance.
- A safety inspection form on a frontline team.

The creator focuses on Microsoft's Power Platform. In it, Power Apps is the tool for designing the screen people fill in. Power Automate defines what happens after someone submits it. The show also says Microsoft offers over 1,500 connectors, prebuilt ways to link with other systems.

The creator also warns about limits: "The tool hides the wiring, and it can't hide the thinking." That matches OWASP's concern that easy building still needs careful design.

## Sources

- [Why You Need To Know About Low-Code, Even If You&#039;re Not Responsible For Software Delivery](https://www.forrester.com/blogs/why-you-need-to-know-about-low-code-even-if-youre-not-responsible-for-software-delivery/) — forrester.com
- [Low-Code vs. No-Code: What’s the Difference? | IBM](https://www.ibm.com/think/topics/low-code-vs-no-code) — ibm.com
- [What Is Low-code? | IBM](https://www.ibm.com/think/topics/low-code) — ibm.com
- [What is Low-Code/No-Code? | SAP](https://www.sap.com/resources/what-is-low-code-no-code) — sap.com
- [What is Low-Code/No-Code? | SAP](https://www.sap.com/uk/resources/what-is-low-code-no-code) — sap.com
- [Low-Code vs No-Code: A Platform Comparison](https://appian.com/learn/resources/resource-center/google/gartner-quick-answer-low-code-vs-no-code-dev-tools) — appian.com
- [Low-code no-code platforms and a culture of innovation | EY - US](https://www.ey.com/en_us/alliances/low-code-no-code-platforms-and-a-culture-of-innovation) — ey.com
- [The Low-Code Market Could Approach $50 Billion By 2028](https://www.forrester.com/blogs/the-low-code-market-could-approach-50-billion-by-2028/) — forrester.com
- [gartner.com/en/documents/7146430](https://www.gartner.com/en/documents/7146430) — gartner.com
- [OWASP Citizen Development Top 10 | OWASP Foundation](https://owasp.org/projects/citizen-development-top-10) — owasp.org
- [OWASP's Top 10 Risks for Citizen Development (2) (PDF)](https://owasp.github.io/www-project-citizen-development-top10-security-risks/assets/images/OWASP's%20Top%2010%20Risks%20for%20Citizen%20Development%20(2).pdf) — github.io
