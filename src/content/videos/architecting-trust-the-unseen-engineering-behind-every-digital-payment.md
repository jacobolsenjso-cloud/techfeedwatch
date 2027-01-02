---
title: "How Do Digital Payments Work? What Happens After You Pay"
youtubeId: "olfaBgJrUBI"
channelTitle: "Code with Lucian"
channelId: "UCfRoKBBToKjXolFYSDe7Y7g"
publishedAt: "2023-01-11T09:55:32Z"
date: "2026-07-15"
updated: "2027-01-02"
tags:
  - "Fintech"
  - "Cybersecurity"
targetQuestion: "how do digital payment systems work"
summary: "When you pay by card, your bank says yes or no within seconds, but the money often reaches the shop one to three business days later. Instant bank payments move in seconds. Your rights if something goes wrong depend on how you paid."
metaDescription: "What happens after you tap your card? Follow a $50 payment step by step, see why you are not charged twice, and what to do if a card is stolen."
duration: "31:40"
viewCount: 758982
viewsUpdated: "2027-01-01"
thumbMax: false
isShort: false
recipe: 3
rewrittenAt: "2027-01-02"
faqs:
  - question: "How long does a digital payment take?"
    answer: "A card payment is approved in seconds, but the shop often gets the money one to three business days later. Most ACH bank transfers in the US take one banking day or less. Instant payments take seconds."
  - question: "Why does my payment say pending?"
    answer: "Your bank has approved the payment, but the money has not moved yet. The shop still has to send in the payment, and the banks have to settle it."
  - question: "What is idempotency in payments?"
    answer: "It means that sending the same payment twice has the same result as sending it once. Each payment gets its own number, so the system can see that it already knows the payment and does not charge you again."
  - question: "Is a credit card safer than a debit card if it is stolen?"
    answer: "Under US law, you can owe at most $50 if a stolen credit card is used. With a debit card, it can be $50, $500 or more, depending on how fast you report it. So report it at once."
keyFacts:
  - text: "The US ACH network handled 9.3 billion payments from July to September 2026."
    source: "Nacha"
    url: "https://www.nacha.org/news/same-day-ach-growth-propels-ach-network-forward-third-quarter-2026"
  - text: "The RTP network handled 150 million instant payments in the third quarter of 2026."
    source: "The Clearing House"
    url: "https://www.theclearinghouse.org/payment-systems/rtp"
  - text: "In the US, you can owe up to $500 if you report a stolen debit card after more than two business days. After 60 days, there is no fixed limit."
    source: "FTC"
    url: "https://consumer.ftc.gov/articles/lost-or-stolen-credit-atm-and-debit-cards"
---

When you pay by card, your bank says yes or no within seconds, but the money itself moves later. The shop often gets it one to three business days after you pay. Instant bank payments are different, because the money moves in seconds, at any time of day.

This article explains the main steps in plain words. The examples and most of the rules are from the United States.

## What happens when you tap your card?

Say you buy shoes for $50. Five parties take part: you, the shop, the shop's bank, the card network and your bank. Visa and Mastercard are card networks.

1. **You tap.** The shop's card reader sends a request to the shop's bank or payment company.
2. **The request travels.** The card network passes it on to your bank.
3. **Your bank checks.** Is the card real? Is there enough money or credit? Does it look like fraud?
4. **The answer comes back.** You see "approved", and you can leave with the shoes.
5. **The details are sorted.** The shop's bank sends in the day's payments in a batch. This step is called clearing.
6. **The money moves.** Your bank pays the shop's bank, which pays the shop, minus fees. This is called settlement.

Steps 1 to 4 take seconds. Steps 5 and 6 can take days. That is why a payment can first show up as "pending" in your bank app.

## How fast do different payments move?

| Way to pay | How fast the money moves | Often used for |
| --- | --- | --- |
| Card | Often one to three business days | Shops and online buying |
| ACH bank transfer | Most within one banking day | Wages and monthly bills |
| Instant payment | Seconds, day and night | Urgent transfers |

ACH is the US network for normal bank transfers. It handled 9.3 billion payments from July to September 2026. It sends payments in groups, not one by one.

The US has two big networks for instant payments, RTP and FedNow. RTP handled 150 million payments in the same three months. FedNow, run by the US central bank, handled about 6.4 million. Both can move up to $10 million at a time, but your own bank may set a much lower limit.

## Why are you not charged twice when the page freezes?

You press "Pay", and the page stops. Did it work? If you press again, you could pay twice.

Good payment systems have a fix for this with a hard name: **idempotency**. It means that doing the same thing twice has the same result as doing it once.

It works like a ticket number:

1. The shop's system gives your payment its own number.
2. It sends the payment with that number.
3. The line drops, and no answer comes back.
4. The system sends the same payment again, with the same number.
5. The payment company sees that it knows this number. It sends back the first answer and does not charge you again.

Stripe, a large payment company, describes this in its guide for developers. Not every shop is set up this well, so a double payment can still happen. Look at your bank app before you press the button again.

## What happens when a payment fails?

There are two kinds of failure, and a good system treats them in different ways.

- **Short problems.** A network is slow, or a server is busy. The system waits a little and tries again.
- **Lasting problems.** The card has expired, or there is not enough money. Trying again will not help, so the system stops and tells you.

If a payment fails, you can first check the card number, the date and your balance. Then ask your bank. Your bank can often see more than the shop can.

## What if someone steals your card or tricks you?

Your rights depend on how you paid. These are the US rules for a lost or stolen card:

| What you do | Credit card | Debit card |
| --- | --- | --- |
| Report it before it is used | You owe $0 | You owe $0 |
| Report it within 2 business days | At most $50 | At most $50 |
| Report it later, but within 60 days of your statement | At most $50 | At most $500 |
| Wait longer than that | At most $50 | No fixed limit for money taken after the 60 days |

The two days count from when you find out that the card is gone. So call your bank at once.

It is harder if a scammer tricks you into sending the money yourself. The US limits cover payments that someone else made without your permission. Your bank may say that a payment you sent yourself does not count. Ask your bank what it can do.

The UK has other rules. Since October 2024, banks there must normally pay back victims of bank transfer scams, up to £85,000. This covers payments between UK accounts, and there are some exceptions.

Instant payments make this more important. When money moves in seconds, there is very little time to stop it. Check who you are paying before you press send.

## What does the video add?

The video is from Code with Lucian and was published in January 2023. It lasts about 32 minutes and is made for people who build software and want to practice for job interviews. The first three minutes follow a card payment from the shop to your bank and back, much like steps 1 to 4 above. The rest is about how to build a payment system that can handle errors, so it is more technical than this article.

The ideas about retries and double payments still hold. The video is older than FedNow, which opened in July 2023, so look at newer sources for instant payments.

## What should you remember?

"Approved" does not mean that the money has moved. It means that your bank has said yes. The rest happens in the background.

Three habits help you most:

- Look at your bank app before you pay again.
- Report a lost card the same day.
- Be extra careful with payments that arrive at once.

Want to know where payments are going next? Read about [new ideas in banking and payments](/video/10-game-changing-fintech-trends-set-to-redefine-your-money-in-2026/) or [what stablecoins are for](/video/the-digital-money-war-why-banks-stablecoins-and-x-money-are-battling/).

## Sources

- [How clearing and settlement in payments work](https://stripe.com/resources/more/clearing-vs-settlement-in-payments) — stripe.com
- [Report on card payments and swipe fees](https://www.congress.gov/crs_external_products/R/HTML/R48216.html) — congress.gov
- [How ACH payments work](https://www.nacha.org/content/how-ach-payments-work) — nacha.org
- [Same Day ACH growth in the third quarter of 2026](https://www.nacha.org/news/same-day-ach-growth-propels-ach-network-forward-third-quarter-2026) — nacha.org
- [The RTP network](https://www.theclearinghouse.org/payment-systems/rtp) — theclearinghouse.org
- [FedNow volume and value statistics](https://www.frbservices.org/resources/financial-services/fednow-service-resources/fednow-service-volume-value-statistics) — frbservices.org
- [FedNow transaction limit raised to $10 million](https://www.frbservices.org/news/press-releases/090525-fednow-transaction-limit-increase) — frbservices.org
- [Idempotent requests](https://docs.stripe.com/api/idempotent_requests) — stripe.com
- [Lost or stolen credit, ATM and debit cards](https://consumer.ftc.gov/articles/lost-or-stolen-credit-atm-and-debit-cards) — ftc.gov
- [Liability for unauthorized transfers](https://www.consumerfinance.gov/rules-policy/regulations/1005/6) — consumerfinance.gov
- [What counts as an unauthorized transfer](https://www.law.cornell.edu/cfr/text/12/1005.2) — cornell.edu
- [APP fraud reimbursement protections](https://www.psr.org.uk/information-for-consumers/app-fraud-reimbursement-protections) — psr.org.uk
