/**
 * Sources cited by the guide, in the order they are numbered. Citations stay
 * in their original language. Checked on 2026-12-23 (see .claude/NOTES.md).
 */
export const GUIDE_SOURCES = [
  {
    key: "boundariesRules",
    label: "Simply Psychology — Boundaries vs Rules.",
    url: "https://www.simplypsychology.org/boundaries-vs-rules.html",
  },
  {
    key: "cleveland",
    label: "Cleveland Clinic — How to set boundaries.",
    url: "https://health.clevelandclinic.org/how-to-set-boundaries",
  },
  {
    key: "hoff2010",
    label:
      "Hoff, C. C., et al. (2010). Relationship characteristics and motivations behind agreements among gay male couples: Differences by agreement type and couple serostatus.",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2906147/",
  },
  {
    key: "div44",
    label: "Psychology Today — APA Division 44 addresses polyamory (2022).",
    url: "https://www.psychologytoday.com/gb/blog/the-polyamorists-next-door/202205/apa-division-44-addresses-polyamory",
  },
  {
    key: "haupert2017",
    label:
      "Haupert, M. L., Gesselman, A. N., Moors, A. C., Fisher, H. E., & Garcia, J. R. (2017). Prevalence of experiences with consensual nonmonogamous relationships: Findings from two national samples of single Americans. Journal of Sex & Marital Therapy.",
    url: "https://pubmed.ncbi.nlm.nih.gov/27096488/",
  },
  {
    key: "anderson2025",
    label:
      "Anderson, J., et al. (2025). Countering the monogamy-superiority myth: A meta-analysis of the differences in relationship satisfaction and sexual satisfaction as a function of relationship orientation. The Journal of Sex Research.",
    url: "https://doi.org/10.1080/00224499.2025.2462988",
  },
  {
    key: "nordgren",
    label: "Nordgren, A. (2006). The short instructional manifesto for relationship anarchy.",
    url: "https://theanarchistlibrary.org/library/andie-nordgren-the-short-instructional-manifesto-for-relationship-anarchy",
  },
  {
    key: "gahran",
    label: "Multiamory, episode 164 — The relationship escalator & solo polyamory (with Amy Gahran).",
    url: "https://www.multiamory.com/podcast/164-relationship-escalator",
  },
  {
    key: "hierarchy",
    label: "Psychology Today — What's the hierarchy in multiple-partner relationships? (2023).",
    url: "https://psychologytoday.com/ca/blog/the-polyamorists-next-door/202307/whats-the-hierarchy-in-multiple-partner-relationships",
  },
  {
    key: "ktp",
    label: "Multiamory, episode 322 — From the kitchen table to the parallel universe.",
    url: "https://www.multiamory.com/podcast/322-from-the-kitchen-table-to-the-parallel-universe",
  },
  {
    key: "balzarini2021",
    label:
      "Balzarini, R. N., McDonald, J. N., Kohut, T., Lehmiller, J. J., Holmes, B. M., & Harman, J. J. (2021). Compersion: When jealousy-inducing situations don't (just) induce jealousy. Archives of Sexual Behavior, 50(4), 1311–1324.",
    url: "https://pubmed.ncbi.nlm.nih.gov/34041641/",
  },
  {
    key: "nre",
    label: "Psychology Today — New relationship energy: what it is and how to deal with it (2019).",
    url: "https://www.psychologytoday.com/us/blog/the-polyamorists-next-door/201910/new-relationship-energy-what-it-is-how-to-deal-with-it",
  },
  {
    key: "goodtherapy",
    label: "GoodTherapy — Help! My partner wants to “open up” our relationship.",
    url: "https://www.goodtherapy.org/blog/so-your-partner-wants-open-relationship",
  },
  {
    key: "unicorn",
    label: "Wikipedia — Unicorn hunting.",
    url: "https://en.wikipedia.org/wiki/Unicorn_hunting",
  },
  {
    key: "atlassian",
    label: "Atlassian Team Playbook — Working agreements.",
    url: "https://www.atlassian.com/team-playbook/plays/working-agreements",
  },
  {
    key: "ponPrincipled",
    label: "Harvard Program on Negotiation — Principled negotiation: focus on interests to create value.",
    url: "https://www.pon.harvard.edu/daily/negotiation-skills-daily/principled-negotiation-focus-interests-create-value/",
  },
  {
    key: "ponBatna",
    label: "Harvard Program on Negotiation — BATNA (articles).",
    url: "https://www.pon.harvard.edu/tag/batna",
  },
  {
    key: "edmondson",
    label:
      "Edmondson, A. (1999). Psychological safety and learning behavior in work teams. Administrative Science Quarterly, 44(2), 350–383.",
    url: "https://doi.org/10.2307/2666999",
  },
  {
    key: "gottmanSotu",
    label: "The Gottman Institute — State of the Union meetings will strengthen your relationship.",
    url: "https://www.gottman.com/blog/state-of-the-union-meeting/",
  },
  {
    key: "radar",
    label: "Multiamory — Relationship RADAR.",
    url: "https://www.multiamory.com/radar",
  },
  {
    key: "nvc",
    label: "PuddleDancer Press — The 4 components of NVC (Marshall Rosenberg).",
    url: "https://www.nonviolentcommunication.com/pdf_files/4_components_of_NVC.pdf",
  },
  {
    key: "ppConsent",
    label: "Planned Parenthood of Greater Ohio — Would you like FRIES with that? The 5 pillars of consent.",
    url: "https://www.plannedparenthood.org/planned-parenthood-greater-ohio/media/blog-copy-2/would-you-like-fries-with-that-the-5-pillars-of-consent-everyone-should-know",
  },
  {
    key: "cdcTesting",
    label: "U.S. Centers for Disease Control and Prevention (CDC) — Getting tested for STIs.",
    url: "https://www.cdc.gov/sti/testing/index.html",
  },
  {
    key: "conley2012",
    label:
      "Conley, T. D., Moors, A. C., Ziegler, A., & Karathanasis, C. (2012). Unfaithful individuals are less likely to practice safer sex than openly nonmonogamous individuals. The Journal of Sexual Medicine.",
    url: "https://pubmed.ncbi.nlm.nih.gov/22463058/",
  },
] as const;

export type GuideSourceKey = (typeof GUIDE_SOURCES)[number]["key"];

/** 1-based number shown next to each citation. */
export const SOURCE_NUMBER = Object.fromEntries(GUIDE_SOURCES.map((s, i) => [s.key, i + 1])) as Record<
  GuideSourceKey,
  number
>;
