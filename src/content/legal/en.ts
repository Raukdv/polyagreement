import type { LegalContent } from "./types";

export const en: LegalContent = {
  updatedLabel: "Last updated",
  updated: "December 26, 2026",
  tocLabel: "On this page",
  linkLabels: { privacy: "Privacy policy", terms: "Terms of use", guide: "Guide" },
  privacy: {
    metaTitle: "Privacy policy",
    title: "Privacy policy",
    intro:
      "What data PolyAgreement keeps, what it uses it for, who else sees it and how you can view, correct or delete it. We wrote it in plain language; if anything is unclear, write to {email}.",
    sections: [
      {
        id: "controller",
        title: "Who is responsible",
        paragraphs: [
          "PolyAgreement is an independent project created and run by Raúl Díaz, an independent developer based in Venezuela. He is solely responsible for the app and for the data handled in it. Contact: {email}.",
          "The app is published on the subdomain poly.lngeneralservices.com, which LN General Services lends free of charge. LN General Services takes no part in PolyAgreement, does not run the app, has no access to its data and is not responsible for it.",
        ],
      },
      {
        id: "data",
        title: "What data we keep",
        items: [
          "Your account: first name, last name, email, language, the avatar you choose (one of the app's animal icons or, if you choose it, a photo you upload or your Google photo) and the date you accepted these texts. Your password is kept by our sign-in provider, encrypted so that nobody can read it.",
          "If you sign in with Google: Google sends us your name, your email and your profile photo. We use the name and email to create your account. The photo is only used if you choose “Use my Google photo” in Profile: we then keep a small copy in Supabase storage, under a hard-to-guess link that the app only shows to the people in your spaces. You can remove it whenever you want, and it is deleted.",
          "If you upload a photo in Profile: your browser crops it and shrinks it to a small square (256 × 256 pixels) before sending it, so we never receive the original file or its embedded data (such as location or camera). We keep that square in Supabase storage, under a hard-to-guess link that the app only shows to the people in your spaces. You can change or remove it whenever you want, and it is deleted.",
          "If you turn on notices on a device: the delivery address your browser creates for that device and its encryption keys. They are used only to deliver your notices. Each notice only says what it's about (for example, “Someone proposes a change to an agreement”), with no names of people, spaces or agreements, because it can be seen on a locked screen. You can turn them off in Profile; they are also turned off on that device when you sign out. If the notice service tells us a device no longer exists, we delete its data.",
          "What you write: spaces, agreements, notes (shared or private), values, bonds between people, links between agreements, safe words, change proposals and votes, agreement check-in answers and comments, reminders and invitations (including the invited person's email).",
          "External people: the name or alias, the note and the bond you record for people who do not use the app.",
          "Technical data: the necessary cookies (session and language), our providers' technical logs (for example, IP address and browser, for security and to keep the service running) and cookieless usage statistics (pages visited, approximate country and device type, without identifying you; we strip invitation codes and identifiers from the addresses).",
        ],
      },
      {
        id: "sensitive",
        title: "Intimate or health information",
        paragraphs: [
          "Your agreements may include very personal information: about your sex life, your health (for example, STI tests) or the shape of your relationships. Writing it is optional: keep only what you want.",
          "When you create your account you give explicit consent for us to keep that information for a single purpose: showing it to you and to the people you choose to share it with inside the app. You can withdraw that consent at any time by deleting that content or your account.",
        ],
      },
      {
        id: "uses",
        title: "What we use it for",
        items: [
          "To make the app work: your account, your spaces and agreements, notifications (in the app and, if you turn them on, on your device) and the emails the app needs to send (confirming your account, resetting your password, changing your email and the reminders you turn on). This is needed to provide the service.",
          "To keep any intimate or health information you write: with your explicit consent.",
          "For the AI features (reviewing agreements, comparing values and preparing a conversation): only when someone in the space uses them. See “AI features” below.",
          "To keep the app secure and learn which pages are used, with aggregate statistics: our legitimate interest in the service working well.",
        ],
        after: [
          "We do not sell your data, show ads, build profiles for third parties or use your content to train artificial intelligence models.",
        ],
      },
      {
        id: "who-sees",
        title: "Who else sees your data",
        items: [
          "The people in your spaces, according to each agreement's visibility. Only you see your private notes. External people see nothing: they do not use the app.",
          "Our providers, only as far as needed to provide the service: Supabase (database, sign-in and, if you use a profile photo, storage of its copy), Vercel (hosting and cookieless statistics), Resend (sending email), Groq (AI features, only when used), Google (if you choose to sign in with Google) and the notice service of your browser or phone (for example, Google's, Apple's, Microsoft's or Mozilla's), if you turn on notices: it receives each notice encrypted, without being able to read it, and delivers it to your device.",
          "The person responsible, when the database needs maintenance or to solve a problem you ask about. He does not read your content outside those cases.",
          "Authorities, only if the law requires it.",
        ],
      },
      {
        id: "ai",
        title: "AI features",
        paragraphs: [
          "If someone in the space uses an AI feature (reviewing agreements, comparing values or preparing a conversation), the title, category, details and “What I need and how” of the agreements that person can see (and, if a change is proposed, the proposed text) are sent to Groq to generate suggestions. “Compare values” also sends each person's stance on the principles and their comment, without names (each person goes as A, B, C…). We do not send account names or emails, but the texts carry whatever was written in them. Only the person who asked sees the result, and it is deleted after 90 days. If nobody in the space uses these features, nothing from that space is sent to Groq.",
        ],
      },
      {
        id: "transfers",
        title: "Where it is stored",
        paragraphs: [
          "Our providers store and process the data in the United States (the database is in Supabase's us-east-2 region) and, for Vercel, on its global network. By accepting this policy you consent to that transfer. We chose well-known providers that encrypt information in transit and have their own privacy and security policies.",
        ],
      },
      {
        id: "retention",
        title: "How long we keep it",
        items: [
          "As long as you have your account. If you delete it from Profile, it is removed from the database right away, together with what you wrote, the copy of your photo, if you used it, and the devices where you turned on notices.",
          "Notifications delete themselves: read ones after 30 days and the rest after 90. AI results are deleted after 90 days.",
          "Invitations expire after 7 days.",
          "Providers may keep backups or technical logs for a limited time, under their own policies.",
        ],
      },
      {
        id: "rights",
        title: "Your rights",
        items: [
          "View and correct your data: from Profile, or by writing to us.",
          "Delete it: with “Delete my account” in Profile, or by writing to us.",
          "Take it with you: “Download my data” in Profile gives you a copy of what you wrote, as a JSON file, and each space can be downloaded as a PDF; if you need anything else, write to us.",
          "Withdraw your consent or object to a use: by deleting that content or your account, or by writing to us.",
        ],
        after: [
          "Write to {email}. We answer within 20 business days at most. If you think we did not handle your request properly, you can turn to the data protection authority or the courts of your country.",
        ],
      },
      {
        id: "external",
        title: "If someone mentioned you in the app",
        paragraphs: [
          "People can record the name or alias of someone who does not use the app (an external person). We ask them to use aliases and not to write health data or intimate details about anyone who has not given permission. If you think you were mentioned and want it deleted, write to {email}.",
        ],
      },
      {
        id: "age",
        title: "Minimum age",
        paragraphs: [
          "PolyAgreement is only for people aged 18 or over. If we learn that an account belongs to a minor, we delete it.",
        ],
      },
      {
        id: "security",
        title: "Security",
        paragraphs: [
          "Connections are encrypted (HTTPS), passwords are stored encrypted and the database enforces row-level permissions: each person can only read what belongs to them. No system is infallible; if an incident affected your data, we would let you know.",
        ],
      },
      {
        id: "cookies",
        title: "Cookies",
        paragraphs: [
          "We only use the necessary cookies: your session cookie and the one that remembers your language. We do not use tracking or advertising cookies, and the statistics work without cookies.",
          "On your device we also store, without cookies, your theme choice (light, dark or system) and an “Offline” page shown when there's no internet. We don't store your agreements or other personal data there.",
        ],
      },
      {
        id: "google",
        title: "Data we receive from Google",
        paragraphs: [
          "If you sign in with Google, we only ask for the basic permissions (openid, email and profile): your name, your email and your profile photo. We use them only to create your account, sign you in and, if you choose it, show your photo; we do not share them, sell them, or use them for advertising or to train AI models. PolyAgreement's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. You can remove PolyAgreement's access from the security settings of your Google account.",
        ],
      },
      {
        id: "changes",
        title: "Changes to this policy",
        paragraphs: [
          "If we change anything important, we will announce it in the app and, if needed, ask you to accept it again. The date of the last update is at the top. See also the {terms}.",
        ],
      },
    ],
  },
  terms: {
    metaTitle: "Terms of use",
    title: "Terms of use",
    intro:
      "The rules for using PolyAgreement. By creating an account, or by accepting them when the app asks, you accept these terms and the {privacy}.",
    sections: [
      {
        id: "provider",
        title: "Who provides the service",
        paragraphs: [
          "PolyAgreement is an independent project by Raúl Díaz, an independent developer based in Venezuela, solely responsible for the app. Contact: {email}.",
          "LN General Services only lends the subdomain poly.lngeneralservices.com free of charge. It takes no part in PolyAgreement, does not run it and is not answerable for it.",
        ],
      },
      {
        id: "age",
        title: "Who can use it",
        paragraphs: [
          "People aged 18 or over. If we learn that an account belongs to a minor, we delete it.",
        ],
      },
      {
        id: "what-it-is",
        title: "What PolyAgreement is and is not",
        paragraphs: [
          "It is a tool to write, organize and review agreements between people: partners, friends, family, housemates or coworkers.",
          "It is not legal, psychological or medical advice, and it does not replace therapy. The agreements you write here are not legal contracts: for legal or financial obligations, use a contract and, if needed, professional advice (more in the {guide}).",
        ],
      },
      {
        id: "account",
        title: "Your account",
        paragraphs: [
          "Use true information and keep your password safe. You are responsible for what is done from your account. If you think someone got in without permission, change your password and write to us.",
        ],
      },
      {
        id: "content",
        title: "Your content",
        items: [
          "What you write is yours. You give us permission only to store it and show it to the people you share it with, and for what the {privacy} explains.",
          "You are responsible for what you write and for having permission to mention other people. For external people, use aliases and do not record health data or intimate details without their permission.",
          "If you delete your account, what you wrote is deleted, including in other people's spaces.",
        ],
      },
      {
        id: "use",
        title: "Acceptable use",
        paragraphs: [
          "Do not use PolyAgreement to harass, threaten, pressure or control anyone, to post illegal content, to upload as a profile photo images of other people without their permission or with sexual or violent content, to try to see other people's data or to damage or overload the service. An agreement never binds anyone: if someone changes their mind, you talk again.",
        ],
      },
      {
        id: "ai",
        title: "AI features",
        paragraphs: [
          "The AI features are automatic and can be wrong. Use them as suggestions, not as professional advice.",
        ],
      },
      {
        id: "service",
        title: "Free service, without warranties",
        paragraphs: [
          "PolyAgreement is free and provided “as is”. We do our best for it to work well and not to lose data, but we cannot guarantee that it will always be available or free of errors. We may change or stop offering features. If the service were going to close, we would announce it in time for you to download your spaces as PDF.",
        ],
      },
      {
        id: "liability",
        title: "Liability",
        paragraphs: [
          "To the extent the law allows, the person responsible for PolyAgreement is not liable for indirect damages, for loss of data or for the decisions people make based on their agreements. Nothing in these terms limits the rights that the law of your country does not allow to be excluded.",
        ],
      },
      {
        id: "termination",
        title: "Closing and suspending accounts",
        paragraphs: [
          "You can delete your account whenever you want from Profile. We may suspend or delete accounts that break these terms, and we will let you know when possible.",
        ],
      },
      {
        id: "changes",
        title: "Changes",
        paragraphs: [
          "If we change these terms in an important way, we will announce it in the app and, if needed, ask you to accept them again.",
        ],
      },
      {
        id: "law",
        title: "Governing law",
        paragraphs: [
          "These terms are governed by the laws of the Bolivarian Republic of Venezuela, without taking away the protections that the law of the country where you live gives you.",
        ],
      },
      {
        id: "contact",
        title: "Contact",
        paragraphs: ["For any question or request: {email}."],
      },
    ],
  },
};
