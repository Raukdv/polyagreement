import type { GuideContent } from "./types";

export const en: GuideContent = {
  metaTitle: "Guide",
  eyebrow: "Guide",
  title: "Clear agreements, calmer relationships",
  intro:
    "The basics for writing good agreements: what each category means, how professional agreements and ethical non-monogamy work, and how to look after each other while talking about it all. Each card sums up the idea; sources are at the end.",
  tocLabel: "In this guide",
  readMore: "Read more",
  exampleLabel: "Example",
  sourcesLabel: "Sources",
  sourcesTitle: "Sources",
  sourcesIntro:
    "Peer-reviewed research, health agencies and professional practice guides. Some concepts from the non-monogamous community come from books, manifestos and podcasts rather than studies: we cite them as such.",
  disclaimerTitle: "Before you read on",
  disclaimer:
    "This guide is for information only. It does not replace psychological or medical care, or legal advice. If something doesn't fit your situation, talk to a professional.",
  ctaTitle: "Put it into practice",
  ctaText: "Create a space, invite the people involved and write your agreements together.",
  ctaButton: "Go to my spaces",
  backToTop: "Back to top",
  sections: [
    {
      id: "agreements",
      title: "Agreements: the basics",
      intro:
        "PolyAgreement sorts agreements into four categories. There is no single right way to use them: what matters is that everyone understands the same thing.",
      cards: [
        {
          category: "base",
          title: "Principles",
          summary: "Values that guide the whole space: how you want to treat each other, not specific rules.",
          example: "Be honest even when it's uncomfortable.",
          more: [
            "They apply to everyone in the space and are not voted on: if they stop representing you, edit them.",
            "They are the foundation for the rest: many boundaries and non-negotiables grow out of a principle.",
            "You can tag them with values (honesty, freedom, care…) and see how each person relates to them.",
          ],
        },
        {
          category: "negotiable",
          title: "Negotiables",
          summary: "Agreements that can change when every party agrees.",
          example: "Give a day's notice if plans change.",
          more: [
            "Anyone involved can propose a change, which applies once everyone accepts it.",
            "Renegotiating is normal: circumstances and people change. An agreement that no longer works is a cue to talk, not a failure.",
            "In the app you can mark a Negotiable as a trial until a date: when it arrives, each person confirms whether to keep it.",
          ],
        },
        {
          category: "non_negotiable",
          title: "Non-negotiables",
          summary: "Firm conditions for the relationship, or the project, to work for you.",
          example: "Client data stays in the approved tools.",
          more: [
            "They work like a “hard limit”: if they are not met, the relationship or project, as it is, stops being viable for that person.",
            "Firm doesn't mean forever: they can change over time, but they are not renegotiated day to day.",
            "Keep them few and clear. If everything is non-negotiable, there is nothing left to agree on.",
          ],
        },
        {
          category: "boundary",
          title: "Boundaries",
          summary:
            "What each person needs or won't accept. They are about you and what you will do, not about controlling someone else.",
          example: "If someone speaks to me with contempt, I leave the conversation.",
          more: [
            "A boundary describes your own behavior: “if X happens, I will do Y”.",
            "There are physical boundaries (touch, space, rest), emotional, time, material and sexual ones.",
            "It helps to state them calmly and specifically: what you need, why, and what you will do if it isn't respected.",
          ],
          sources: ["boundariesRules", "cleveland"],
        },
        {
          title: "Boundary, rule and agreement",
          summary: "Three different things that often get mixed up.",
          more: [
            "Boundary: about you. “I don't stay over on weeknights.”",
            "Rule: tries to decide for someone else. “You can't stay over with anyone.” It tends to breed resentment, and when it affects someone who didn't choose it, it's control.",
            "Agreement: decided together by the people it affects, and reviewed. “We let each other know before staying over somewhere.”",
            "Many relationships and teams start with rules and, by talking, turn them into boundaries and agreements everyone owns.",
          ],
          sources: ["boundariesRules"],
        },
        {
          title: "How they connect",
          summary:
            "Principles shape boundaries and non-negotiables, and those set the ground for what can be negotiated.",
          example:
            "Principle “look after each other” → non-negotiable “protection with other partners” → negotiable “how often we get tested”.",
          more: [
            "In the app you can link agreements (“comes from”, “conditions”, “related to”) and see them in a diagram.",
            "You don't need all four: when you create the space you choose which ones (for example, boundaries only) and whether to use safe words. Whoever created the space can turn categories on or off later; nothing turned off is deleted.",
          ],
        },
        {
          title: "Who agrees",
          summary: "An agreement between several people holds once all of them confirm it, and is confirmed again if it changes.",
          more: [
            "In PolyAgreement, an agreement with several people stays “Proposed” until all of them press “I agree”; then it becomes “Accepted”.",
            "If someone changes the text, everyone confirms again: nobody stays bound to something they did not accept.",
            "The history keeps every change, who made it and when, and whoever wrote the agreement can go back to an earlier version.",
          ],
        },
        {
          title: "How to write a good agreement",
          summary: "Specific, understood the same way by everyone, and easy to review.",
          more: [
            "Specific: what, who and when. “Spend quality time” is vague; “one phone-free dinner a week” can be kept.",
            "Explicit: talked through, not assumed. In a study of 566 male couples, in about 1 in 12 the two partners described different agreements. In another, of 434 young heterosexual couples, only half agreed that they had an explicit monogamy agreement (more under “Monogamy is an agreement too”).",
            "With its reason: writing down why it exists makes it easier to review later.",
            "With what you need: on Negotiables, Non-negotiables and Boundaries you can write “What I need and how”, so what's behind it and how to keep it are clear.",
            "Positive where possible: what you will do, not only what is forbidden.",
            "Reviewable: set a review date on the agreement or a reminder to talk about it again.",
          ],
          sources: ["hoff2010", "warren2012"],
        },
        {
          title: "Monogamy is an agreement too",
          summary: "Exclusivity is often assumed, but each couple understands it in its own way.",
          example: "Being exclusive includes not using dating apps, and if someone catches our eye, we can talk about it.",
          more: [
            "In a study of 434 young heterosexual couples in the US at higher risk of STIs, only about half (52%) agreed that they had an explicit monogamy agreement; within each couple, answers barely matched.",
            "Talk about what exclusivity covers for you (sexual, emotional, online) and which part matters most.",
            "Feeling attracted to someone else doesn't mean the agreement is broken. Some researchers recommend being able to talk about it without stigma, so you can look after the agreement together.",
            "Of the couples who agreed they had one, 71% had kept it: it also helps to agree on what you'll do if it isn't kept (see “When an agreement is broken”).",
          ],
          sources: ["warren2012", "lee2019"],
        },
      ],
    },
    {
      id: "professional",
      title: "Professional agreements",
      intro:
        "Teams, partners, clients or collaborations: working agreements prevent misunderstandings about who does what, how you communicate and what happens when something goes wrong.",
      cards: [
        {
          title: "What to agree on",
          summary: "What tends to cause conflict if it isn't discussed early.",
          more: [
            "Roles and responsibilities: who does it, who decides, who is consulted and who is informed (a RACI matrix lays exactly this out).",
            "Scope: what the work includes and what it doesn't.",
            "Communication: channels, response times and working hours.",
            "Decisions: how they are made and who has the final say.",
            "Conflict: what to do when you disagree and who to turn to.",
          ],
          sources: ["atlassian"],
        },
        {
          title: "The four categories at work",
          summary: "Principles, negotiables, non-negotiables and boundaries fit a team too.",
          more: [
            "Principle: “We raise issues early, even bad news.”",
            "Negotiable: “We reply to messages within one working day.”",
            "Non-negotiable: “Client data is only stored in approved tools.”",
            "Boundary: “I don't take calls after 7 p.m.”",
          ],
        },
        {
          title: "Negotiate on interests",
          summary:
            "The Harvard method (Fisher, Ury and Patton, “Getting to Yes”): focus on what each side needs, not on their positions.",
          more: [
            "Separate the people from the problem.",
            "Focus on interests, not positions: behind “I want this” there is usually a “because I need…”.",
            "Invent options for mutual gain before deciding.",
            "Use objective criteria: data, standards, precedent.",
            "Know your BATNA (best alternative to a negotiated agreement): if an offer is worse than your alternative, turning it down is reasonable.",
          ],
          sources: ["ponPrincipled", "ponBatna"],
        },
        {
          title: "Psychological safety",
          summary: "Teams work better when people can speak up without fear of backlash.",
          more: [
            "Amy Edmondson (1999) defined it as a shared belief that the team is safe for interpersonal risk-taking: asking questions, admitting mistakes or disagreeing.",
            "Writing working agreements together, and revisiting them from time to time, helps build it.",
          ],
          sources: ["edmondson", "atlassian"],
        },
        {
          title: "Unspoken expectations",
          summary:
            "Beyond what's written, everyone brings expectations they never said out loud: what work psychology calls the “psychological contract”.",
          example: "I assumed you'd review my work within two days; you were thinking a week.",
          more: [
            "It's each side's beliefs about what the other owes them and what they owe in return. It runs both ways: at work, what the company promises and what each person promises.",
            "Feeling that the other side didn't deliver is a perception: sometimes nobody had promised it out loud. The anger or sense of betrayal that can follow is studied separately.",
            "A review of 8 reviews and meta-analyses found that this sense of a broken promise is linked above all to lower trust, satisfaction and commitment, and less so to performance. The authors consider their conclusions tentative.",
            "When you start, say what you expect even if it seems obvious, write it down as an agreement, and talk about it again when roles or the project change.",
          ],
          sources: ["topa2022", "garciaSelva2025"],
        },
        {
          title: "It's not a contract",
          summary: "These agreements organize how you work together, but they don't replace a contract.",
          more: [
            "For legal or financial obligations (payments, intellectual property, legally binding confidentiality), use a contract and, if needed, professional advice.",
          ],
        },
      ],
    },
    {
      id: "enm",
      title: "Ethical non-monogamy",
      intro:
        "Relationships where everyone involved knows and agrees that there may be more than one romantic, sexual or emotional bond at the same time. The key is informed consent: it is not cheating.",
      cards: [
        {
          title: "What it is (and isn't)",
          summary: "An umbrella for different ways of relating, all based on the agreement of the people involved.",
          more: [
            "A committee of Division 44 of the American Psychological Association (APA) describes it as relationships where each person gives informed consent to simultaneous intimate, romantic or sexual relationships: polyamory, open relationships, swinging, relationship anarchy and others.",
            "There is no single model: each relationship decides what it includes. That's why explicit agreements are so useful.",
            "In two national samples of single U.S. adults, about 1 in 5 had been in a consensually non-monogamous relationship at some point.",
          ],
          sources: ["div44", "haupert2017"],
        },
        {
          title: "Does it work as well?",
          summary: "Research does not find monogamy to be more satisfying on average.",
          more: [
            "A 2025 meta-analysis (35 studies, about 24,500 people, mostly in Western countries) found no significant differences in relationship or sexual satisfaction between monogamous and consensually non-monogamous people.",
            "A Canadian study of 3,463 people of different sexual orientations compared monogamous, open and polyamorous relationships: relationship quality and equity were high overall and did not differ by type of agreement.",
            "These are averages: what works depends on each person and on how the agreements are looked after.",
          ],
          sources: ["anderson2025", "seguin2017"],
        },
        {
          title: "Common styles",
          summary: "Useful names for understanding each other, not mandatory boxes.",
          more: [
            "Polyamory: several emotional or romantic relationships at once, with everyone's knowledge and consent.",
            "Open relationship: a couple that allows sexual (sometimes also emotional) relationships outside it.",
            "Swinging: sexual encounters with others, often as a couple and recreationally.",
            "Relationship anarchy: no relationship is ranked above another by default; each bond is defined by the people in it, without preset hierarchies or labels (Andie Nordgren's manifesto, 2006).",
            "Solo polyamory: relationships without merging life (home, finances) with any partner, off the “relationship escalator” (a term by Amy Gahran).",
          ],
          sources: ["div44", "nordgren", "gahran"],
        },
        {
          title: "Hierarchy and veto",
          summary: "Some relationships prioritize a “primary” partner; others avoid hierarchies.",
          more: [
            "In hierarchical polyamory one relationship comes first (time, decisions, living together). It can work when it's explicit and everyone involved knows.",
            "A veto (one partner being able to demand the other end a relationship) concentrates power in one person and leaves out whoever wasn't part of the agreement. Many people prefer individual boundaries and agreements talked through with everyone affected.",
            "Couple privilege: the advantages an established couple has over new people. Naming it helps avoid imposing agreements on people who had no say.",
          ],
          sources: ["hierarchy"],
        },
        {
          title: "Kitchen table or parallel",
          summary: "How much contact there is between metamours: your partner's other partners.",
          more: [
            "Kitchen table: everyone knows each other and is comfortable sharing space.",
            "Parallel: each relationship runs separately and metamours have little or no contact.",
            "It's a spectrum, not a choice between two options: many relationships sit somewhere in between and change over time.",
          ],
          sources: ["ktp"],
        },
        {
          title: "Jealousy and compersion",
          summary: "Feeling jealous is normal and doesn't mean something is broken.",
          more: [
            "It can help to ask what need lies behind it (time, security, recognition) and talk about that, rather than forbidding things.",
            "Compersion: feeling happy about your partner's happiness with someone else. Research suggests it isn't the opposite of jealousy: both can show up at once.",
            "In a study of more than 3,500 polyamorous people, anticipating compersion was linked to greater relationship satisfaction.",
          ],
          sources: ["balzarini2021"],
        },
        {
          title: "New relationship energy (NRE)",
          summary: "The rush at the start of a relationship. It's lovely, but worth managing.",
          more: [
            "The term is credited to Zhahai Stewart, in the 1980s.",
            "During that phase it's easy to neglect existing relationships or promise more than you can sustain. It helps to keep the time agreed with each partner and wait for the rush to settle before big decisions.",
          ],
          sources: ["nre"],
        },
        {
          title: "Common mistakes",
          summary: "What most often makes things harder at the start.",
          more: [
            "Opening the relationship to “fix” it: earlier problems with trust or communication tend to grow. Some professional guides advise against it.",
            "Piling up rules to avoid feeling anything uncomfortable: they avoid the conversation instead of having it.",
            "Deciding for third parties: looking for someone to “fit” a couple's rules without giving them a say (known as “unicorn hunting”).",
            "Assuming agreements: what isn't talked about, each person understands their own way.",
            "Never reviewing them: what worked at first may not work a few months later.",
          ],
          sources: ["goodtherapy", "unicorn"],
        },
      ],
    },
    {
      id: "communication",
      title: "Communication and care",
      intro: "Agreements work when they are talked through well and reviewed. Some tools with evidence behind them.",
      cards: [
        {
          title: "Regular check-ins",
          summary: "Set aside a fixed time to talk about how things are going, before problems show up.",
          more: [
            "The Gottman Institute suggests a weekly meeting of about an hour, taking turns to speak and to listen.",
            "In non-monogamous circles Multiamory's RADAR is popular: a monthly check-in that reviews what you agreed last time, sets the topics, discusses them, agrees on actions and ends by reconnecting.",
            "In PolyAgreement you can turn on a reminder, set a review date on an agreement and run an “agreement check-in”: each person marks whether each agreement still works, needs a talk or no longer applies.",
            "When an agreement needs talking about (a proposal is open or its date arrived), the AI can suggest questions to prepare the conversation.",
          ],
          sources: ["gottmanSotu", "radar"],
        },
        {
          title: "Raising a hard topic",
          summary: "Start gently: talk about yourself and what you need, without attacking the other person.",
          example: "It hurt when you changed the plan without telling me. I need you to let me know first.",
          more: [
            "Nonviolent Communication (Marshall Rosenberg) suggests four steps: observation (what happened, without judgment), feeling, need and a specific request.",
            "If someone gets overwhelmed, take a break and come back to it when things are calm.",
          ],
          sources: ["nvc", "gottmanSotu"],
        },
        {
          title: "When an agreement is broken",
          summary: "It happens more often than you might think, and it doesn't have to be the end: it's a signal to talk and review.",
          example: "I didn't keep what we agreed about telling you before a date. I'm telling you now and I'd like us to review it.",
          more: [
            "In a study of 395 male couples in the San Francisco Bay Area, monogamous and open, in 44% at least one partner had broken their sexual agreement.",
            "A 2024 review notes that in consensual non-monogamy, lying or withholding information is seen as closer to infidelity than what was done, and that, as in monogamy, a broken agreement hurts.",
            "In another study of polyamorous people in the US, breaking a rule wasn't experienced as “cheating”: fidelity meant knowing yourself and expressing your own needs and boundaries, what the author calls “agentic fidelity”.",
            "Some things that help: say it early and in the first person, separate what happened from how each person feels, check whether the agreement still works, and agree on how to rebuild trust.",
            "If there was a health risk (for example, sex without the agreed protection), tell the others soon so each person can decide whether to get tested.",
            "In PolyAgreement you can propose a change to the agreement, which applies once every party accepts it.",
          ],
          sources: ["gusakova2021", "rodrigues2024", "wosick2010"],
        },
        {
          title: "Consent",
          summary: "Any agreement about intimacy needs a real yes.",
          more: [
            "Planned Parenthood sums it up as FRIES: freely given (no pressure), reversible (you can change your mind at any time), informed, enthusiastic and specific (saying yes to one thing isn't saying yes to others).",
            "An agreement never obliges anyone: if you change your mind, say so and renegotiate.",
          ],
          sources: ["ppConsent"],
        },
        {
          title: "Safe words",
          summary: "A word or phrase you agree on to pause or stop something in the moment, without having to explain.",
          example: "“Yellow”: let's slow down. “Red”: we stop and talk about it later, calmly.",
          more: [
            "Pick one that is easy to remember and doesn't come up in normal conversation, so nobody doubts what it means.",
            "A widely used system is the traffic light: red to stop, yellow to slow down or check in, green to carry on.",
            "They are not only for intimacy: they also help pause an argument that is getting out of hand.",
            "When someone says it, you stop without arguing or asking for reasons, and talk about what happened afterwards. Using it is a way of exercising consent, which can be withdrawn at any time.",
            "In PolyAgreement you can keep the space's safe words and link them to the agreements they apply to.",
          ],
        },
        {
          title: "Sexual health",
          summary: "Talking about protection and testing is part of looking after each other, not an accusation.",
          more: [
            "The U.S. CDC recommends that sexually active people get tested for STIs at least once a year, and more often (for example, every 3 to 6 months) with multiple partners. The right schedule depends on your situation: ask a health professional.",
            "One study found that people in agreed-upon open relationships used more protection and got tested more than people cheating in monogamous relationships: talking openly helps people take care.",
            "In a study of 434 young heterosexual couples at higher risk of STIs, the couples who talked more about protecting their health were more likely to have an explicit monogamy agreement and to get tested for HIV.",
            "Agree on what to share: results, protection methods and when to let other partners know.",
          ],
          sources: ["cdcTesting", "conley2012", "warren2012"],
        },
        {
          title: "Third parties' privacy",
          summary: "People outside the space haven't agreed to appear in it.",
          more: [
            "Keep the minimum: a name or nickname is enough. Don't note health data, addresses or intimate details about someone who hasn't given permission.",
            "Before sharing something about a metamour or another partner, ask yourself whether they would be okay with it.",
          ],
        },
        {
          title: "When to ask for help",
          summary: "If conflicts keep coming back or someone feels afraid, look for support.",
          more: [
            "An agreement should never be imposed through pressure, threats or fear. If you feel you can't say no, that isn't consent.",
            "If there is violence or danger, contact emergency services or a domestic violence helpline in your country.",
            "For ongoing conflict, look for psychologists or couples therapists trained in relationship diversity, who won't judge the shape of your relationship.",
          ],
        },
      ],
    },
  ],
};
