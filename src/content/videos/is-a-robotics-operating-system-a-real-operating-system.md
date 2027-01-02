---
title: "Is a robotics operating system a real operating system?"
youtubeId: "f4-QwDIjCxI"
channelTitle: "Circuit Digest"
channelId: "UCy3CUAIYgZdAOG9k3IPdLmw"
publishedAt: "2026-09-21T13:57:20Z"
date: "2027-01-02"
skrevet: "2027-01-01T02:29:36.448Z"
tags:
  - "Robotics"
  - "Coding"
summary: "A robotics operating system is a set of free software tools that helps the parts of a robot share data. The best-known one, ROS, is not an operating system like Windows. It is middleware that runs on top of one. This article explains how its parts talk to each other, how the two generations differ, and what the end of ROS 1 support means for teams."
metaDescription: "A robotics operating system is middleware, not a true OS. See what ROS does, how nodes share data, and how ROS 1 and ROS 2 differ."
targetQuestion: "what is a robotics operating system"
duration: "16:11"
viewCount: 44029
viewsUpdated: "2027-01-01"
thumbMax: true
isShort: false
recipe: 3
faqs:
  - question: "What does a robot operating system do?"
    answer: "It gives a robot's separate programs a shared way to talk to each other and to be installed. The 2009 ICRA paper on ROS lists hardware abstraction, low-level device control, message passing between processes and package management."
  - question: "Why use a robot operating system?"
    answer: "It saves teams from building the basic plumbing between sensors, controllers and motors themselves. NVIDIA's Isaac ROS docs say robotics operating systems are used commercially in automated mobile robots (AMRs), warehouse fleets, robotic arms and inspection systems."
  - question: "What is Robot Operating System 2?"
    answer: "ROS 2 is the newer generation of ROS, built on the DDS standard through the RMW layer. Open Robotics says it adds peer-to-peer discovery, configurable QoS profiles and real-time messaging, and it runs on Linux, Windows 11 and macOS."
keyFacts:
  - text: "ROS is not an operating system in the traditional sense, but an open-source middleware suite and software ecosystem providing frameworks, libraries, and tools to build, deploy, and maintain robot applications."
    source: "Open Robotics' official ROS 2 documentation"
    url: "https://docs.ros.org/en/rolling/About-ROS.html"
  - text: "Nodes in a robot operating system interact via a distributed computation graph that connects four core functional elements: sensors, logic controllers, physical actuators, and learning models."
    source: "MathWorks' ROS documentation"
    url: "https://www.mathworks.com/help/ros/gs/robot-operating-system-ros-basic-concepts_mw_1b4db38c-9199-4217-82cc-3680b8dda407.html"
godkendt: "2027-01-02"
---

In practice, [ROS](https://docs.ros.org/en/rolling/About-ROS.html) (short for Robot Operating System) allows components like a camera, a motor and a planning program to coordinate by following common rules. Rather than managing hardware directly, this software layer operates above the host platform.

## Is a robotics operating system an actual operating system?

No. A robotics operating system is an open-source middleware suite, which means software that sits between programs and helps them talk. Windows, macOS and Ubuntu run a computer, and they manage memory, files and the processor. ROS does none of that. Open Robotics says it supplies frameworks, libraries and tools to build, deploy and maintain robot applications.

The 2009 paper "ROS: an open-source Robot Operating System" from ICRA (a major robotics research conference) says Stanford University and Willow Garage built ROS to offer services people expect from an operating system:

- Hardware abstraction (one common way to talk to many different devices)
- Low-level device control (direct commands that make hardware such as motors and sensors work)
- Message passing between processes (programs that run at the same time)
- Package management (installing and updating pieces of software)

According to ros.org, the project began in 2007 to support the Stanford Artificial Intelligence Robot (STAIR) project. Development then spread to Willow Garage, a robotics research incubator. So a product page that says "built on ROS" describes a toolkit, not a replacement for Linux or Windows.

This is a good reminder that a short label on a product page deserves a follow-up question. "Built on ROS" tells you which toolkit is used, not how well the robot itself is made. When a claim is that brief, I look for the named source behind it and then ask what has been built on top.

## Nodes talk through topics, services, and actions

ROS splits robot software into small programs called nodes. They talk through three standard channels: topics, services and actions. Open Robotics calls this modular design the core of the ROS framework.

- **Topics** carry a continuous stream of data. A camera node can publish images, and any node that wants them can listen.
- **Services** work as a request and a reply. One node asks "what is the battery level?" and gets one answer.
- **Actions** handle goal-oriented tasks. A node asks for something slow, such as driving to a room, and can follow the progress.

Think of a newsroom. A topic is a live radio feed, a service is a quick phone call, and an action is an assignment an editor checks on until it is done.

Because every node uses the same interfaces, a team can swap one part, such as a camera driver, and leave the rest alone. The cost is planning: the team must decide which node owns which job and what each message holds.

## How do robot components share data in a computation graph?

The nodes of a robot join a distributed computation graph, which is a map of nodes and the data links between them. MathWorks' ROS docs say the graph connects four core elements: sensors, logic controllers, physical actuators and learning models.

A simple example shows how the four can connect:

1. Sensors, such as cameras or lidar (a laser distance scanner), publish raw readings.
2. Learning models (trained AI programs) turn those readings into useful facts, such as "a person is ahead."
3. Logic controllers, the programs that decide what to do, pick the next move.
4. Physical actuators, such as motors and grippers, receive the command and move.

"Distributed" means the nodes do not have to share one computer. The 2009 ICRA paper describes message passing across clusters of different machines, so one board could read sensors while a stronger one does the planning.

No node needs to know how another is built. It only needs to know what message to send or expect, and that rule lets a team mix parts from different makers.

## What is the difference between ROS 1 and ROS 2?

ROS 2 is the newer generation. It rests on an industry data standard and runs on more than Ubuntu Linux. ROS 1 is the original version.

Open Robotics says ROS 2 builds on the Data Distribution Service (DDS) standard through the ROS Middleware Interface (RMW). DDS is an established standard for moving data between programs, and RMW is the layer that connects ROS to it. Open Robotics lists three gains:

- Decentralized peer-to-peer discovery, so nodes find each other without a central hub
- Configurable Quality of Service (QoS) profiles, which tune how reliably and how fast messages travel
- Real-time messaging, meaning delivery within tight, known time limits

Platform support also differs. Open Robotics says ROS 1 mainly targeted Ubuntu Linux, while ROS 2 runs on Linux, such as Ubuntu 24.04, and on Microsoft Windows 11 and macOS.

Apex.AI, a company that builds safety-focused software on top of ROS 2, adds that ROS 2 brings deterministic messaging (timing you can count on) and security improvements.

## ROS 1 reached end of life in May 2025

Official support for ROS 1 ended on May 31, 2025, according to Open Robotics. That is when its final release, ROS Noetic Ninjemys, reached end of life. Noetic had come out on May 23, 2020.

End of life means the core team no longer ships fixes. Canonical says the change affected more than 800 software repositories in rosdistro, the index of packages for each ROS release. A repository is a place where code is stored.

Canonical also says this pushed companies toward Extended Security Maintenance (ESM) programs. These paid plans backport patches for Common Vulnerabilities and Exposures (CVE), the public list of known security flaws. Backporting means applying a new fix to older software.

It is tempting to keep running an old robot because it still works, and I understand that. But software that no longer gets fixes is like a lock nobody will ever repair. For a machine that moves, I think planning the switch to ROS 2 is part of safety, not just housekeeping.

Unpatched software is a risk on any machine, and a robot that moves is worse. Canonical's ESM is one route, and moving to ROS 2 is the other.

## Circuit Digest video: RigBetel's Shubham explains ROS as a communication layer

In a [Circuit Digest](https://circuitdigest.com/forum) interview, Shubham of RigBetel Labs in Pune calls ROS "just a communication layer." He is the lab's Chief Research Officer. He adds that by the textbook definition it is a "meta operating system," which fits the research above.

A builder who mixes a sensor from Intel, one from ZED and a lidar from another maker must first build a bridge so all three share one language. ROS, he says, removes that first layer of work.

Companies may start with ROS for development, he says, but production robots often run their own tuned software. The research here does not confirm that point, so it stays his view.

Skip ROS 1 and go straight to ROS 2. Know some C++ or Python. Start in Gazebo, which he calls the default simulator for ROS, so no hardware is needed.

Shubham describes ROS messaging as the publish-subscribe pattern (a design in which some programs publish messages and others subscribe to receive them), which he says has existed in software for decades. That matches the topic channel described earlier.

## Is ROS 2 ready for safety-critical robots?

Not out of the box. Apex.AI says open-source ROS 2 is not certified for safety standards such as ISO 26262 for cars or DO-178C for aerospace. Better timing and security do not replace certification.

ROS-style software is still used in real products. But widespread use and formal safety approval are different things.

Industrial robots on car lines often work away from workers and stop when something goes wrong. A robot close to a person can hurt them, because its force cannot feel what it touches.

That gap between a fenced-off welding arm and a robot standing next to a person is the part I keep coming back to. Robots can learn new things, but they can still fail, and close to people a small failure turns dangerous. So I want the pressure sensors, the stop functions and the ethical lines fully settled before these machines go near a workplace or an elderly person's home.

Before building on ROS, a team should check four things:

- Which release it uses, and when that release loses support
- Which operating system the robot will run
- Whether the product needs a safety certification
- How security patches will arrive

A fair verdict: ROS 2 suits research and many commercial jobs. For robots that can injure people, it is a starting point, and the certification work stays with the builder.

## Sources

- [Robot Operating System - Wikipedia](https://en.wikipedia.org/wiki/Robot_Operating_System) — wikipedia.org
- [Making sure you're not a bot!](https://docs.ros.org/en/rolling/About-ROS.html) — ros.org
- [Robot operating system ros basic concepts mw 1b4db38c 9199 4217 82cc 3680b8dda407](https://www.mathworks.com/help/ros/gs/robot-operating-system-ros-basic-concepts_mw_1b4db38c-9199-4217-82cc-3680b8dda407.html) — mathworks.com
- [Making sure you're not a bot!](https://docs.ros.org/en/foxy/_downloads/2a9c64e08982f3709e23d20e5dc9f294/ros2-brochure-ltr-web.pdf) — ros.org
- [Robot operating system ros2 basic concepts](https://www.mathworks.com/help/ros/gs/robot-operating-system-ros2-basic-concepts.html) — mathworks.com
- [15886765065487 Regarding the End of Life of ROS1](https://robotics.doosan.com/hc/en-us/articles/15886765065487-Regarding-the-End-of-Life-of-ROS1) — doosan.com
- [ROS Noetic is EOL – take action to maintain fleet security | Ubuntu](https://ubuntu.com/blog/ros-noetic-is-eol-take-action-to-maintain-fleet-security) — ubuntu.com
- [ROS Noetic is reaching End of Life in May 2025 – Which additional packages do you need in ROS Noetic ESM? - ROS General - Open Robotics Discourse](https://discourse.openrobotics.org/t/ros-noetic-is-reaching-end-of-life-in-may-2025-which-additional-packages-do-you-need-in-ros-noetic-esm/42594) — openrobotics.org
- [Robot Operating System (ROS) &#8212; Getting Started With Isaac ROS](https://docs.nvidia.com/learning/physical-ai/getting-started-with-isaac-ros/latest/an-introduction-to-ai-based-robot-development-with-isaac-ros/03-what-is-ros.html) — nvidia.com
- [ROS 1 End-of-Life: Transition Services to ROS 2 and Apex.OS](https://www.apex.ai/post/ros-1-end-of-life-transition-services-to-ros-2-and-apex-os) — apex.ai
