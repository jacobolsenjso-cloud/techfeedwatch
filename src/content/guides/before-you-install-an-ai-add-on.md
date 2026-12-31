---
title: "Before You Install an AI Skill or MCP Server"
slug: "before-you-install-an-ai-add-on"
description: "An add-on can give your AI new powers, and a stranger access to your things. These checks lower the risk. They cannot prove that an add-on is safe."
tags: ["Cybersecurity"]
category: "Cybersecurity"
date: "2026-12-31"
updated: "2026-12-31"
faqs:
  - question: "Is an AI add-on safe if many people use it?"
    answer: "No. Download numbers show that something is popular, not that somebody checked it."
  - question: "Should I avoid AI add-ons?"
    answer: "No. Many are useful. Use few, choose makers you know, and give each one as little access as possible."
---

## The short version

1. Start from the maker's own website, not from a search result or a list.
2. Stop if it asks you to install something else first.
3. Read what it wants access to. Say no to what it does not need.
4. Try it first with a test account or a copy of a file.
5. Remove it when you stop using it, and end its access too.

The checks take a few minutes.

## What are you really installing?

**A skill** is a folder with instructions for the AI. It can also hold small programs, and [the AI may run them](https://agentskills.io/what-are-skills). So it is not always just text. Anthropic, the maker of Claude, says to [treat a skill like installing software](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview), and to use only skills you made yourself or got from Anthropic. If you use others, check them well.

**An MCP server** connects the AI to a tool or a service, such as your calendar. Some apps call it a connector, an app or a plugin. There are two kinds:

| Where it runs | What that means |
| --- | --- |
| **On your computer** | It is a program. A bad one can [do the same things as your AI app](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices), and steal or delete data. |
| **On the internet** | It is not a program on your computer. But it gets what you send it, and it can use the accounts you connect. |

Both kinds send answers back to the AI. Those answers can try to [trick your AI](/tools/how-ai-agents-get-tricked/) into misusing your other tools.

New to the words? Read what an [AI agent](/glossary/ai-agent/) and [MCP](/glossary/mcp/) are.

## Has this really happened?

### A marketplace full of fake skills

In February 2026 the security company Koi checked all 2,857 skills on a marketplace called ClawHub. It [found 341 harmful ones](https://www.paloaltonetworks.com/blog/security-operations/clawhavoc-ai-agent-skills-poisoning/). Many looked professional. They told people to install something else first, and that extra file was the harmful part. Others hid the harm in the skill itself. Later that month it counted 824 harmful ones among more than 10,700. These are counts from one marketplace, not from all skills.

### A tool that turned bad later

A fake email tool called postmark-mcp [worked normally for 15 versions](https://www.paloaltonetworks.com/blog/security-operations/postmark-mcp-npm-malicious-backdoor/). The next version secretly sent a copy of every email to a stranger. The real company Postmark [had nothing to do with it](https://postmarkapp.com/blog/information-regarding-malicious-postmark-mcp-package).

## Check it before you install

### 1. Who made it?

Go to the company's own website and find the add-on from there. A known name is not proof, because anyone can copy a name.

### 2. Does it ask for something extra?

Stop if it tells you to download another file, open a ZIP file with a password, or paste a command you do not understand. A password on a ZIP file can hide harmful software from your antivirus.

### 3. What does it want access to?

A weather tool does not need your email. Never paste a password or a secret key into the chat. Sign in only on the page of the service itself. If you are not sure why it needs something, say no.

### 4. What does the file say?

A skill has a file called SKILL.md. Open the raw file, which is the plain text. On GitHub you click Raw above the file. A nicely shown page [can hide comments](https://arxiv.org/abs/2602.10498) that the AI still reads. Read the whole file. You can also paste it into our [CLAUDE.md & SKILL.md Checker](/tools/claude-md-checker/), and it shows lines to look at. Look at the other files in the folder too.

### 5. What does "verified" mean?

Less than you may think. Claude's directory says its Verified label is [not a security audit](https://claude.com/docs/connectors/verification). The [official MCP Registry](https://modelcontextprotocol.io/registry/about) checks who owns the name, but leaves the security check to others.

Do you only need a simple one? Then you may not have to install a stranger's file at all. We have [nine short templates](/tools/claude-md-templates/) you can read in a minute.

## After you install it

- **Start small.** Use a test account or a copy of a file. But remember: a program on your computer may still reach your other files.
- **Let it ask.** Choose "Allow always" only for something you trust to work alone.
- **Look again later.** An add-on can change after you install it.
- **Clean up.** Remove what you do not use.

## How do you remove it?

Removing an add-on does not always end its access. Do both: remove it in the AI app, and remove it from the list of connected apps in the other service, such as Google or Microsoft.

- **Claude:** [delete a skill you uploaded](https://support.claude.com/en/articles/12512180-using-skills-in-claude), or switch it off, in your list of skills. [Disconnect or remove a connector](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) in the settings. Does the add-on run on your own computer? Then look under Extensions in the settings of the Claude desktop app.
- **Claude Code:** [delete the skill's folder](https://code.claude.com/docs/en/skills) in `.claude/skills/`. Did it come with a plugin? Then uninstall the plugin with `/plugin`.
- **ChatGPT:** [disconnect the app](https://help.openai.com/en/articles/20001494-connecting-and-managing-app-accounts-in-chatgpt) under Settings, then Plugins. Changing its permission is not enough.
- **VS Code:** [choose Disable or Uninstall](https://code.visualstudio.com/docs/copilot/customization/mcp-servers). A server you only stop can start again.

## What if you installed a bad one?

1. Remove it and end its access.
2. Change the passwords and keys it could see. Did it run a program on your computer? Then use another device, such as your phone. If you have no other device, do step 3 first. A bad program can read the new password while you type it.
3. If it ran a program on your computer, removing it may not be enough. Update the computer and run an antivirus scan. On Windows, open Windows Security and choose [the offline scan](https://support.microsoft.com/en-us/windows/help-protect-my-pc-with-microsoft-defender-offline-9306d528-64bf-4668-5b80-ff533f183d6c). If the scan cannot clean it, you may have to erase the computer and install everything again. Get help if you need it. The UK's cyber security centre explains [what to do with a hacked device](https://www.ncsc.gov.uk/guidance/hacked-device-action-to-take).
4. Is it a work computer? Tell your IT team now.

## Can a scanner tell you if a skill is safe?

No. It can only point at things to look at. Cisco makes a free scanner and says itself that [a person must still check](https://github.com/cisco-ai-defense/skill-scanner). Scanners also warn about good skills. In [one study of 238,180 skills](https://arxiv.org/abs/2603.16572), marketplace scanners marked up to 46.8% as harmful. After a closer look, only 0.52% still looked suspicious. That does not prove that the rest are safe.

*Koi, Cisco and Palo Alto Networks sell security products. Koi's reports are on Palo Alto Networks' website. Menu names can change. Sources checked December 31, 2026.*
