import type { TemplateTexts } from "./catalog";

// Example agreements, written to be edited: "we" for shared agreements, "I" for
// boundaries (a boundary describes your own conduct, see the guide).
export const en: TemplateTexts = {
  groups: {
    relationships: "Relationships",
    professional: "Professional",
    living: "Living together and family",
    community: "Community",
  },
  templates: {
    couple: {
      name: "Couple",
      summary: "For a couple, monogamous or not: time together, communication and how to handle disagreements.",
      items: {
        honesty: {
          title: "We tell each other the truth, even when it's hard",
          details: "Honesty is what makes every other agreement work.",
        },
        respect: {
          title: "We look after how we talk to each other",
          details: "We can disagree without being disrespectful.",
        },
        exclusivity: {
          title: "We talk about what's exclusive between us",
          details: "Sex, feelings, what happens online. And if one of us is attracted to someone, we can talk about it without guilt.",
        },
        qualityTime: {
          title: "Quality time every week",
          details: "At least one plan together each week, phones away. Adjust how often to your pace.",
        },
        planChanges: {
          title: "We give notice if a plan changes",
          details: "With a message, and as early as possible.",
        },
        review: {
          title: "We review our agreements every three months",
          details: "A calm conversation about what works and what to change.",
        },
        expenses: {
          title: "How we split shared expenses",
          details: "Equally, in proportion to income or another way we agree on.",
        },
        noViolence: {
          title: "No violence, physical or verbal",
          details: "Insults, threats or aggression have no place in this relationship.",
        },
        pause: {
          title: "If an argument gets heated, I take a break",
          details: "At least 20 minutes to calm down; I come back to the conversation within 24 hours.",
        },
        aloneTime: {
          title: "I need time on my own",
          details: "I ask for a few hours to myself when I need them; it isn't rejection.",
        },
      },
    },
    open: {
      name: "Open relationship",
      summary: "For a couple opening up to other connections: what to share, how to give notice and how to look after each other.",
      items: {
        honesty: {
          title: "We're honest about other connections",
          details: "Nobody hears from someone else what they should have heard from us.",
        },
        noControl: {
          title: "We look after what we have without controlling each other",
          details: "Our agreements are there to feel safe, not to keep watch.",
        },
        details: {
          title: "How much we share about other dates",
          details: "We agree how much detail we want: everything, the basics or nothing.",
        },
        notice: {
          title: "We give notice before a date",
          details: "How far in advance, and how.",
        },
        sharedCircles: {
          title: "Shared places and friends",
          details: "Whether there are places or groups of friends we'd rather keep out of it.",
        },
        checkIn: {
          title: "We talk every month about how we feel",
          details: "A short chat to adjust whatever's needed before things build up.",
        },
        repair: {
          title: "If we break an agreement, we say so early and review it",
          details: "In our own words, without waiting for it to come out. Then we check whether the agreement still works for us.",
        },
        protection: {
          title: "Protection with new partners, always",
          details: "Until we've talked it through and been tested. More under \"Sexual health\" in the guide.",
        },
        informed: {
          title: "Other people know the relationship is open",
          details: "Nobody takes part without knowing the situation.",
        },
        insecurity: {
          title: "If I feel insecure, I say so and ask to talk",
          details: "It isn't a reproach: it's a sign to review our agreements.",
        },
      },
    },
    polycule: {
      name: "Polyamory / polycule",
      summary: "For several people connected to each other: time, metamours and decisions that affect everyone.",
      items: {
        voice: {
          title: "Everyone has a say in what affects them",
          details: "Agreements that touch someone are discussed with that person.",
        },
        metamors: {
          title: "We look after our metamours",
          details: "Respectful treatment of our partners' partners, even without a friendship.",
        },
        calendar: {
          title: "Shared calendar",
          details: "Dates and nights go in a shared calendar so we can plan.",
        },
        time: {
          title: "How we share our time",
          details: "Nights, weekends and special dates: we review it together when something changes.",
        },
        metamorContact: {
          title: "How much contact metamours have",
          details: "Kitchen table, parallel or somewhere in between; it can change over time.",
        },
        monthly: {
          title: "Monthly meeting",
          details: "To go over agreements, schedules and how everyone is doing.",
        },
        repair: {
          title: "If we break an agreement, we say so early and review it",
          details: "We tell the people it affects, in our own words. Then we check whether the agreement still works for us.",
        },
        sexualHealth: {
          title: "Sexual health: agreed protection and testing",
          details: "Which protection we use, how often we get tested and how we share results.",
        },
        noVeto: {
          title: "Nobody decides for someone who isn't in the conversation",
          details: "No vetoes or rules that affect someone unless that person knows about them and has a say.",
        },
        jealousy: {
          title: "If I feel jealous, I ask to talk instead of forbidding things",
          details: "Jealousy is a sign to talk, not a rule for others.",
        },
      },
    },
    friendship: {
      name: "Friendship",
      summary: "For friends who want to look after each other: trust, time together and space of their own.",
      items: {
        support: {
          title: "We support each other without judging",
          details: "We can share what's going on with confidence.",
        },
        confidence: {
          title: "What's shared in confidence stays between us",
          details: "We don't share each other's private matters without asking.",
        },
        meetUp: {
          title: "We meet at least once a month",
          details: "Adjust how often; what matters is staying in touch.",
        },
        expenses: {
          title: "How we split costs when we go out",
          details: "Equally, taking turns or each paying our own.",
        },
        cancelling: {
          title: "We let each other know if we can't make it",
          details: "As early as possible; no last-minute cancelling unless it's urgent.",
        },
        decisions: {
          title: "We respect each person's decisions",
          details: "We can give our opinion, but the person living it decides.",
        },
        space: {
          title: "If I need space, I say so without long explanations",
          details: "\"I can't today\" is enough; it isn't a rejection of the friendship.",
        },
      },
    },
    team: {
      name: "Work team",
      summary: "For a team: communication, meetings, availability and who decides what.",
      items: {
        earlyNews: {
          title: "We speak up early, even with bad news",
          details: "A problem flagged early has more solutions.",
        },
        ideas: {
          title: "Ideas get debated; people get respected",
          details: "You can disagree with a proposal without dismissing the person who made it.",
        },
        expectations: {
          title: "We say what we expect, even if it seems obvious",
          details: "At the start and whenever something changes: what goes unsaid, everyone pictures differently.",
        },
        replies: {
          title: "We reply to messages within 24 working hours",
          details: "For anything urgent we call or use the agreed channel.",
        },
        weekly: {
          title: "Weekly 30-minute meeting",
          details: "Priorities, blockers and announcements. If there's nothing to cover, it's cancelled.",
        },
        availability: {
          title: "Availability hours",
          details: "Everyone shares their working hours; outside them, no replies are expected.",
        },
        decisions: {
          title: "Who decides what",
          details: "For each type of decision: who makes it, who is consulted and who is informed.",
        },
        clientData: {
          title: "Client data is only stored in approved tools",
          details: "No copies in personal accounts or on unprotected devices.",
        },
        afterHours: {
          title: "I don't answer messages outside my hours, except agreed emergencies",
          details: "I reply the next working day; anything urgent goes through the agreed channel.",
        },
      },
    },
    partners: {
      name: "Business partners and cofounders",
      summary: "For people who share a project or a company: roles, money and big decisions.",
      items: {
        numbers: {
          title: "Transparency about the numbers",
          details: "Everyone can see the project's income, expenses and debts.",
        },
        project: {
          title: "We decide for the project, not to be right",
          details: "When we disagree, we come back to what the project needs.",
        },
        expectations: {
          title: "We say what we expect, even if it seems obvious",
          details: "At the start and whenever something changes: what each partner expects from the others and from the project.",
        },
        roles: {
          title: "Roles and responsibilities",
          details: "Who owns each area and when we review it.",
        },
        dedication: {
          title: "Each partner's commitment",
          details: "Hours or share of time each person puts in, and what happens if it changes.",
        },
        decisions: {
          title: "How we make big decisions",
          details: "By consensus, by majority or with someone who has the final say on each topic, and how we break ties.",
        },
        monthly: {
          title: "Monthly partners' meeting",
          details: "Numbers, direction and how everyone is doing.",
        },
        legal: {
          title: "Legal matters go in writing, with advice",
          details: "Equity, exits and intellectual property belong in a signed contract. This space doesn't replace it.",
        },
        spending: {
          title: "No large expense without consulting",
          details: "Above the agreed amount, every partner approves it.",
        },
        money: {
          title: "I don't mix my personal money with the project's",
          details: "If I pay something upfront, it's recorded and paid back.",
        },
      },
    },
    clientProvider: {
      name: "Client and provider",
      summary: "For a commission or service: clear scope, changes, deliveries and payments from the start.",
      items: {
        clarity: {
          title: "Clarity over surprises",
          details: "Scope, deadlines and price are discussed at the start, not the end.",
        },
        time: {
          title: "We respect each other's time",
          details: "Meetings with an agenda and replies within the agreed time.",
        },
        expectations: {
          title: "We say what we expect, even if it seems obvious",
          details: "Beyond the scope: how we communicate, how involved each side is and what a good result looks like.",
        },
        scope: {
          title: "Scope of work",
          details: "What's included and what isn't. Scope changes are agreed in writing and quoted separately.",
        },
        revisions: {
          title: "Included rounds of changes",
          details: "How many revisions are in the price; further ones are quoted.",
        },
        channel: {
          title: "Channel and response times",
          details: "Where we write to each other and how quickly we reply.",
        },
        deliveries: {
          title: "Delivery schedule",
          details: "The date of each delivery. If feedback arrives late, the delivery moves by the same number of days.",
        },
        payments: {
          title: "Payments as agreed",
          details: "Amounts, dates, payment method and what happens if a payment is late, in writing; ideally in a contract.",
        },
        confidentiality: {
          title: "Confidentiality of shared information",
          details: "What's shared for the project isn't used for anything else.",
        },
        weekends: {
          title: "I don't work weekends unless agreed in advance",
          details: "If a deadline requires it, we discuss it ahead of time.",
        },
      },
    },
    mentorship: {
      name: "Mentorship",
      summary: "For a mentoring relationship: goals, sessions and a clear way to give feedback.",
      items: {
        safe: {
          title: "Sessions are a safe space to ask",
          details: "There are no silly questions; mistakes are for learning.",
        },
        goalsOwner: {
          title: "The mentee sets their own goals",
          details: "The mentor guides and supports; they don't decide for the other person.",
        },
        sessions: {
          title: "Sessions every two weeks",
          details: "Length, format (in person or online) and how to reschedule.",
        },
        goals: {
          title: "Goals for the next three months",
          details: "Two or three concrete goals we review at the end of the period.",
        },
        feedback: {
          title: "How we give each other feedback",
          details: "Specific, timely and in private, both ways.",
        },
        confidential: {
          title: "What we discuss in sessions is confidential",
          details: "It isn't shared with others without both people's permission.",
        },
        notice: {
          title: "If I can't attend, I give 24 hours' notice",
          details: "And suggest another date.",
        },
      },
    },
    roommates: {
      name: "Roommates",
      summary: "For people sharing a home: cleaning, expenses, guests and rest.",
      items: {
        home: {
          title: "The home belongs to everyone who lives here",
          details: "Anything about shared spaces is decided together.",
        },
        rest: {
          title: "We respect each other's rest",
          details: "Noise, lights and hours, keeping in mind whoever is sleeping or working.",
        },
        cleaning: {
          title: "Cleaning rota",
          details: "Who cleans the kitchen, bathroom and shared spaces, and how often we rotate.",
        },
        expenses: {
          title: "Shared bills and shopping",
          details: "How we split utilities, internet and shared supplies, and when we pay.",
        },
        guests: {
          title: "Visitors and guests",
          details: "We give notice before having visitors and agree how many nights someone can stay.",
        },
        quiet: {
          title: "Quiet hours",
          details: "For example, 11 pm to 7 am on weeknights.",
        },
        rent: {
          title: "We pay our share of the rent on time",
          details: "On the agreed date; if there's a problem, we say so in advance.",
        },
        room: {
          title: "My room is mine alone",
          details: "Come in only if I invite you.",
        },
      },
    },
    coparenting: {
      name: "Co-parenting",
      summary: "For raising children across two or more homes: schedule, expenses, communication and big decisions.",
      items: {
        children: {
          title: "The children's wellbeing comes first",
          details: "Decisions are made with their needs in mind.",
        },
        respect: {
          title: "In front of the children, we speak respectfully about each other",
          details: "Disagreements are handled between the adults.",
        },
        schedule: {
          title: "Parenting schedule",
          details: "Which days they spend with each person, holidays and special dates.",
        },
        communication: {
          title: "How we communicate about parenting",
          details: "One written channel for practical matters (schedule, health, school) and a regular meeting for everything else.",
        },
        expenses: {
          title: "Child-related expenses",
          details: "How school, health and activities are split, and where they're recorded.",
        },
        rules: {
          title: "Similar rules in every home",
          details: "Bedtimes, screens and homework: as similar as possible.",
        },
        bigDecisions: {
          title: "Big health and school decisions are made together",
          details: "Neither of us makes them alone, except in an emergency. If there is a court order or legal agreement, it comes first.",
        },
        messengers: {
          title: "I don't use the children as messengers",
          details: "If something needs saying to the other parent, I say it myself.",
        },
      },
    },
    familyCare: {
      name: "Family caring for someone",
      summary: "For sharing the care of an older, ill or disabled family member.",
      items: {
        shared: {
          title: "Care is shared, not left to one person",
          details: "We recognize the effort of whoever is caring and share it.",
        },
        wishes: {
          title: "We respect the wishes of the person we care for",
          details: "As far as possible, they decide about their daily life and their health.",
        },
        shifts: {
          title: "Care shifts",
          details: "Based on how close and how free each of us is; whoever lives far away can handle paperwork or bills. And how we cover gaps.",
        },
        expenses: {
          title: "Care expenses",
          details: "How medicine, help and other costs are split, and who keeps the accounts.",
        },
        monthly: {
          title: "Monthly family meeting",
          details: "To check on the person we care for and on how the carers are doing.",
        },
        medicalInfo: {
          title: "Carers have access to the medical information",
          details: "Appointments, medicine and instructions in an agreed place, with the consent of the person cared for.",
        },
        rest: {
          title: "I need one day off a week",
          details: "If I'm caring, I need time for myself too; I ask for it without guilt.",
        },
      },
    },
    collective: {
      name: "Collective or volunteering",
      summary: "For groups that organize together: decisions, tasks, accounts and good treatment.",
      items: {
        voices: {
          title: "Every voice counts",
          details: "Decisions are made by listening to everyone who takes part.",
        },
        care: {
          title: "We look after people, not just the work",
          details: "Nobody is left without support when going through a hard time.",
        },
        decisions: {
          title: "How we make decisions",
          details: "Consensus, voting or a small group that decides urgent matters.",
        },
        assembly: {
          title: "Monthly assembly",
          details: "A shared agenda beforehand and short minutes afterwards. We revisit our agreements when new people join.",
        },
        rotation: {
          title: "Task rotation",
          details: "Heavy or less visible tasks rotate between people.",
        },
        harassment: {
          title: "Zero tolerance for discrimination and harassment",
          details: "Anyone can report it, and it's dealt with as a priority.",
        },
        accounts: {
          title: "Clear accounts",
          details: "Income and expenses are visible to everyone who takes part.",
        },
        notice: {
          title: "If I can't do a task, I say so in time",
          details: "And help hand it over to someone else.",
        },
      },
    },
    studyGroup: {
      name: "Study group",
      summary: "For studying or learning together: sessions, topics and shared materials.",
      items: {
        together: {
          title: "We learn together; we don't compete",
          details: "Sharing what we know helps all of us.",
        },
        pace: {
          title: "We respect everyone's pace",
          details: "Nobody is left behind for asking.",
        },
        sessions: {
          title: "Weekly sessions",
          details: "Day, time, length and whether they're in person or online.",
        },
        topics: {
          title: "Splitting the topics",
          details: "Each person prepares a part and explains it to the group.",
        },
        materials: {
          title: "Shared materials",
          details: "Where we keep notes and resources.",
        },
        integrity: {
          title: "Nobody presents someone else's work as their own",
          details: "We follow each course's collaboration rules; individual assignments are each person's own.",
        },
        unprepared: {
          title: "If I haven't prepared my part, I say so before the session",
          details: "So the group can rearrange.",
        },
      },
    },
    neighbors: {
      name: "Neighbors",
      summary: "For a building, a street or a neighborhood: noise, shared spaces and announcements.",
      items: {
        talk: {
          title: "We settle differences by talking",
          details: "In person first; if that doesn't work, we try mediation before escalating.",
        },
        commonAreas: {
          title: "Shared spaces belong to everyone",
          details: "We look after them and leave them as we found them.",
        },
        noise: {
          title: "Noise hours",
          details: "Building work, music and parties within the agreed hours and local rules.",
        },
        bookings: {
          title: "Using shared spaces",
          details: "How to book the common room, terrace or yard, and who cleans up.",
        },
        chat: {
          title: "Neighbors' group chat",
          details: "For useful announcements; no chain messages or off-topic threads.",
        },
        meetings: {
          title: "Neighbors' meeting every quarter",
          details: "To review expenses, repairs and proposals.",
        },
        security: {
          title: "Entrances kept closed and keys accounted for",
          details: "Nobody leaves entrance doors open or lends keys without saying so.",
        },
        direct: {
          title: "If there's a problem with me, I'd rather be told in person",
          details: "Rather than in the group chat.",
        },
      },
    },
  },
};
