/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/charter.ts
   THE XYQELTH NATIONAL CHARTER & PLATFORM RULEBOOK — VERSION 1.0
   The complete founding document, rendered on the /charter page as real
   on-page text (never a PDF embed). Structured data: 18 parts, 63
   articles, the national offices table, the pre-launch operator checklist
   and the official project statement.
   ========================================================================== */

export interface CharterArticle {
  n: number;
  title: string;
  paragraphs: string[];
}

export interface CharterPart {
  part: string;
  title: string;
  articles: CharterArticle[];
}

export interface CharterOffice {
  office: string;
  duty: string;
}

export const CHARTER_VERSION = '1.0';
export const CHARTER_DATE = '26 December 2026';

export const charterDisclaimer: string[] = [
  'Republic of Xyqelth is a fictional, virtual community and simulation project. It is not a real country, sovereign state, government, public authority, legal jurisdiction, diplomatic mission, or recognised political entity.',
  'The words “republic”, “citizen”, “national”, “government”, “election”, “charter”, “office”, “ministry”, “treasury”, “security” and similar terms are used only as part of the project\'s fictional setting, game mechanics and community organisation. They do not create real-world legal status or powers.',
  'A Xyqelth Citizen ID is an in-platform profile identifier only. It is not a passport, visa, national identity document, proof of nationality, government-issued ID, travel document, residence permit, work authorisation, or evidence of legal rights in any country.',
  'No appointment, election, title, badge, rank, decree, certificate, law, treasury entry or Hall of Fame listing gives any user real-world authority over another person. No user may represent themselves as a real government official, diplomat, law-enforcement officer or public authority on the basis of their Xyqelth role.',
  'This document is a proposed product and community rulebook. It is not a substitute for legal advice. Before public launch, the operator should obtain appropriate legal review and ensure that the actual product, privacy notice, consent flows and data practices match this document.',
];

export const charterDocStatus: string[] = [
  'Version 1.0 • Draft for adoption by the project operator • Effective only when published and accepted through the platform\'s stated process. The operator should replace any placeholder contact details and confirm the rules against the final technical implementation before launch.',
];

export const charterIntroNote: string = 'This document is organised as an internal charter plus platform terms. If a platform term conflicts with a mandatory law that applies to the';

export const charterParts: CharterPart[] = [
  {
    part: 'I',
    title: 'IDENTITY, PURPOSE AND INTERPRETATION',
    articles: [
      {
        n: 1,
        title: 'Project identity',
        paragraphs: [
          'The project name is Republic of Xyqelth. The short name is Xyqelth.',
          'The project is an online fictional nation simulator and community experience. It may include profiles, citizen numbers, offices, notices, maps, elections, achievements, archives and other interactive features.',
          'The project\'s capital, cities, regions, national symbols and institutions are fictional world-building elements unless expressly described otherwise.',
        ],
      },
      {
        n: 2,
        title: 'Purpose',
        paragraphs: [
          'The project exists to provide a structured environment for creative participation, community governance simulation, role-play, historical recordkeeping and collaborative world-building.',
          'The platform may change, add, suspend or retire features as the project develops, subject to applicable law and reasonable notice where practical.',
        ],
      },
      {
        n: 3,
        title: 'Interpretation',
        paragraphs: [
          '“Platform” means the website, application, associated services and official communication channels operated for the project.',
          '“Operator” means the individual or legal entity that owns or operates the platform. The operator is not automatically the in-world Founder title-holder unless expressly stated.',
          '“User” means any person who visits or uses the platform. “Citizen” means a user account granted the in-platform citizenship status.',
          '“Founder” means the highest in-world founding office defined by this Charter. This title does not create real-world authority.',
          '“Content” includes text, images, usernames, profile details, proposals, notices, comments and other material submitted by users.',
          'Headings are for convenience and do not override the meaning of an Article.',
        ],
      },
    ],
  },
  {
    part: 'II',
    title: 'FOUNDING PRINCIPLES AND NATIONAL SYMBOLS',
    articles: [
      {
        n: 4,
        title: 'Founding principles',
        paragraphs: [
          'Xyqelth shall be guided by unity, identity, participation, accountability, fairness, transparency, creativity, safety and continuity.',
          'National institutions should have clear purposes, limited responsibilities and records of important decisions.',
          'No title or rank shall make a user superior in personal dignity or exempt from platform rules.',
        ],
      },
      {
        n: 5,
        title: 'Symbols and identity',
        paragraphs: [
          'The project may maintain a flag, emblem, motto, colour system, map, fictional capital and other creative symbols.',
          'The motto currently proposed is “ONE REPUBLIC. ONE IDENTITY.” The operator may publish an updated official motto through a recorded change.',
          'National symbols may not be used to deceive people into believing that the project is a real state or public authority.',
          'The operator may publish artwork and usage guidance for official symbols.',
        ],
      },
    ],
  },
  {
    part: 'III',
    title: 'FOUNDING AUTHORITY AND SUCCESSION',
    articles: [
      {
        n: 6,
        title: 'Founder',
        paragraphs: [
          'The Founder is the permanent in-world founding authority and guardian of the project\'s founding identity.',
          'The Founder may appoint initial senior officeholders, approve major structural changes, establish institutions, authorise Charter amendments and protect continuity of the fictional republic.',
          'The Founder may delegate daily administration. Delegation does not transfer the permanent founding title unless a formal amendment expressly provides otherwise.',
          'The Founder must comply with platform safety rules, applicable law and the operator\'s technical authority.',
        ],
      },
      {
        n: 7,
        title: 'Limits and accountability',
        paragraphs: [
          'The Founder title does not authorise threats, harassment, discrimination, doxxing, unlawful conduct, access to private accounts, or interference with a user\'s real-world rights.',
          'The platform operator retains control over hosting, technical infrastructure, account security, legal compliance and platform availability.',
          'Where the Founder and operator are different people, the operator\'s real-world legal and technical responsibilities are not displaced by in-world rules.',
        ],
      },
      {
        n: 8,
        title: 'Succession and absence',
        paragraphs: [
          'No automatic successor to the Founder is created by this Charter.',
          'If the Founder becomes inactive, the operator may appoint a temporary caretaker for ordinary administration without transferring the permanent founding title.',
          'Any permanent succession system must be added by a clearly published amendment, including eligibility, selection, acceptance and dispute procedures.',
          'No user may claim succession merely because of inactivity, account access, seniority or an unverified announcement.',
        ],
      },
    ],
  },
  {
    part: 'IV',
    title: 'NATIONAL ADMINISTRATION AND OFFICES',
    articles: [
      {
        n: 9,
        title: 'National Authority System',
        paragraphs: [
          'The initial in-world structure may include the following offices. The Founder may create, rename, combine or retire offices where the change is recorded and responsibilities remain clear.',
        ],
      },
      {
        n: 10,
        title: 'Appointments and terms',
        paragraphs: [
          'Initial appointments may be made by the Founder. Later appointments may be made under the published rules for the relevant office.',
          'Each appointment should record the office, holder, start date, term or review date, appointing authority and status.',
          'An officeholder may resign, be reappointed, be suspended pending review or be removed under the applicable in-world procedure.',
          'Vacancies may be filled by appointment or election, as specified for that office.',
        ],
      },
      {
        n: 11,
        title: 'Office standards',
        paragraphs: [
          'Each office must have a written description of its powers and limits.',
          'Officeholders must not claim powers that are not granted to their office.',
          'Conflicts of interest should be disclosed. Significant decisions should be recorded.',
          'The same person may hold more than one office only where the Founder or authorised appointment process permits it.',
        ],
      },
    ],
  },
  {
    part: 'V',
    title: 'CIVIC ASSEMBLY AND LAWMAKING',
    articles: [
      {
        n: 12,
        title: 'Civic Assembly',
        paragraphs: [
          'A Civic Assembly may be created to provide citizen representation and structured debate.',
          'Its membership may be elected, appointed for a limited purpose, or selected under published participation rules.',
          'The Assembly may discuss proposals, review public issues, question officeholders within platform limits and recommend policy changes.',
          'The Assembly cannot override this Charter or the permanent founding authority.',
        ],
      },
      {
        n: 13,
        title: 'Proposals and rules',
        paragraphs: [
          'Eligible citizens may submit proposals through the designated platform feature.',
          'A proposal should state its purpose, proposed wording, expected impact, responsible office and whether it requires a vote.',
          'Proposals may be reviewed for relevance, safety, clarity and compliance before publication.',
          'Approved in-world rules must be published in a National Registry with an effective date and version.',
          'No in-world rule can authorise conduct prohibited by applicable law or platform terms.',
        ],
      },
    ],
  },
  {
    part: 'VI',
    title: 'CITIZENSHIP, RIGHTS AND RESPONSIBILITIES',
    articles: [
      {
        n: 14,
        title: 'Virtual citizenship',
        paragraphs: [
          'Citizenship is an in-platform status only. It does not create nationality, citizenship, residency or any legal relationship with a real-world state.',
          'The platform may require an account, username and other information reasonably needed to operate the service.',
          'Each approved account may receive a unique citizen number. Numbers should be non-reusable where technically practical.',
          'The operator may correct duplicate, fraudulent or technically invalid records.',
        ],
      },
      {
        n: 15,
        title: 'Citizen rights within the platform',
        paragraphs: [
          'Subject to eligibility and feature availability, citizens may access their profile, view their in-platform identity card, participate in polls or elections, submit proposals, read notices and apply for offices.',
          'Citizens may raise a complaint, request correction of inaccurate profile information and appeal moderation decisions through the published process.',
          'Citizens may leave the project and request account deletion, subject to lawful retention, security, dispute and recordkeeping requirements.',
          'Rights described here apply only within the platform and do not replace rights provided by applicable law.',
        ],
      },
      {
        n: 16,
        title: 'Citizen responsibilities',
        paragraphs: [
          'Users must provide information that is not intentionally misleading and must not impersonate another person.',
          'Users must respect other participants and must not harass, threaten, stalk, bully, discriminate against or target them.',
          'Users must not attempt to access another person\'s account, bypass security, manipulate elections or interfere with platform operations.',
          'Users must not publish private information about another person without a lawful basis and appropriate permission.',
          'Users must follow the Terms, Community Rules and applicable law.',
        ],
      },
      {
        n: 17,
        title: 'Suspension and removal',
        paragraphs: [
          'The operator or authorised moderators may restrict, suspend or terminate accounts for security risks, serious rule violations, unlawful content, fraud, abuse or platform integrity concerns.',
          'Where reasonably possible, the user will be given a reason and an opportunity to appeal. Immediate action may be taken where necessary to prevent harm or protect systems.',
          'In-world removal from an office and platform account suspension are separate actions and must not be confused.',
          'The platform may retain limited records where necessary for security, legal compliance, dispute resolution or prevention of repeat abuse.',
        ],
      },
    ],
  },
  {
    part: 'VII',
    title: 'ELECTIONS AND VOTING',
    articles: [
      {
        n: 18,
        title: 'Election framework',
        paragraphs: [
          'Elections are simulated in-platform processes. They do not elect real-world public officials or confer legal authority.',
          'Each election must state the office or question, eligibility rules, nomination period, campaign rules, voting window, result method and tie procedure before voting opens.',
          'The platform may postpone, cancel or rerun an election where a technical failure, security incident or material irregularity undermines confidence in the result.',
        ],
      },
      {
        n: 19,
        title: 'Candidates',
        paragraphs: [
          'Candidates must satisfy published eligibility conditions and maintain an active account.',
          'Nominations may require a statement, manifesto or acceptance of office responsibilities.',
          'The platform may reject fraudulent, abusive or incomplete nominations with a recorded reason.',
          'Campaigning must not involve threats, bribery, impersonation, spam or misuse of private information.',
        ],
      },
      {
        n: 20,
        title: 'Voting and results',
        paragraphs: [
          'The intended rule is one valid vote per eligible citizen per election, subject to the actual technical design.',
          'The platform should protect ballot secrecy where the feature is described as confidential.',
          'Votes should be stored and counted through server-side controls that prevent duplicate submissions and unauthorised alteration.',
          'Results should include the election identifier, close time, counting method and final outcome.',
          'A tie must be resolved using a rule published before voting, such as a runoff or another transparent method.',
          'If reliable secrecy or integrity cannot be maintained, the platform must not claim that the election is fully secure or independently verified.',
        ],
      },
    ],
  },
  {
    part: 'VIII',
    title: 'NATIONAL INSTITUTIONS AND RECORDS',
    articles: [
      {
        n: 21,
        title: 'National Registry',
        paragraphs: [
          'The Registry may maintain citizen profiles, citizen numbers, account status, office appointments, election outcomes and other necessary in-world records.',
          'Public profile fields must be distinguished from private account or security information.',
          'Administrative access must be limited to authorised users and logged where practical.',
        ],
      },
      {
        n: 22,
        title: 'National Treasury',
        paragraphs: [
          'The Treasury is a fictional or simulated recordkeeping feature unless the operator separately and lawfully establishes a real payment service.',
          'No balance, coin, budget, revenue, tax, fee or treasury entry has real monetary value unless clearly and lawfully stated in a separate service agreement.',
          'Users must not treat simulated balances as deposits, investments, wages, prizes or guaranteed payouts.',
          'Any real payment feature requires separate terms, clear pricing, refund rules, payment-provider compliance and legal review.',
        ],
      },
      {
        n: 23,
        title: 'Notices and archives',
        paragraphs: [
          'Official notices should identify the issuing office, publication date and whether the notice is active, amended or withdrawn.',
          'The National Archives may preserve Charter versions, important decisions, election results, leadership history and milestone records.',
          'Personal information should not be included in public archives unless necessary, lawful and appropriately disclosed.',
        ],
      },
      {
        n: 24,
        title: 'National Map and fictional geography',
        paragraphs: [
          'The map, capital, regions, cities, landmarks, coordinates and lore are fictional world-building content.',
          'Map locations must not be represented as real property boundaries, official geographic records or directions to real-world facilities.',
          'The operator may update fictional geography while preserving a version history for major changes.',
        ],
      },
    ],
  },
  {
    part: 'IX',
    title: 'JUSTICE, COMPLAINTS AND APPEALS',
    articles: [
      {
        n: 25,
        title: 'Review process',
        paragraphs: [
          'The project may establish a National Review Tribunal as an in-world body for reviewing disputes about simulated offices, elections and community rules.',
          'The Tribunal is not a real court, law-enforcement body, arbitration institution or public authority.',
          'Reviewers should consider the available evidence, allow relevant parties to respond where practical and provide a reasoned outcome.',
          'A person reviewing a complaint should disclose a personal conflict and step aside where reasonably necessary.',
        ],
      },
      {
        n: 26,
        title: 'Complaints and appeals',
        paragraphs: [
          'Users may report abuse, impersonation, privacy concerns, security incidents or disputed moderation actions through the platform\'s designated contact route.',
          'Reports should include relevant context without encouraging users to share passwords, payment credentials or unnecessary sensitive information.',
          'Appeals should identify the decision being challenged and explain the requested correction.',
          'The operator may set reasonable response times and may prioritise urgent safety or security matters.',
        ],
      },
    ],
  },
  {
    part: 'X',
    title: 'HALL OF FAME AND NATIONAL HONOURS',
    articles: [
      {
        n: 27,
        title: 'Hall of Fame',
        paragraphs: [
          'The Hall of Fame is a historical recognition feature, not a government office or legal honour.',
          'Categories may include Founding Legacy, National Leadership, Distinguished Citizens, National Honours and Historic Achievements.',
          'A record should state the recipient\'s display name, recognition, reason, date and approving authority.',
          'Former officeholders may retain their historical title and term record after leaving office.',
          'Recognition should be based on a meaningful contribution, not merely the possession of a title.',
          'The operator may correct inaccurate records and may remove content that violates privacy, safety or law.',
        ],
      },
    ],
  },
  {
    part: 'XI',
    title: 'EMERGENCY, CONTINUITY AND AMENDMENTS',
    articles: [
      {
        n: 28,
        title: 'Virtual emergency',
        paragraphs: [
          'A virtual emergency may be declared for a serious platform threat, major data-integrity incident, security compromise or interruption to the fictional republic\'s core systems.',
          'Emergency measures must be proportionate, documented and limited to the relevant risk.',
          'An emergency declaration does not authorise unlawful surveillance, threats, coercion or interference with real-world rights.',
          'The operator may independently take technical action to protect the platform, including temporarily disabling affected features.',
        ],
      },
      {
        n: 29,
        title: 'Amendments',
        paragraphs: [
          'The Founder or an authorised process may propose an amendment to this Charter.',
          'A proposal should identify the Article affected, the reason for change and the proposed effective date.',
          'Major changes may be opened for citizen discussion or an advisory vote.',
          'Amendments take effect only after the required approval and publication.',
          'Every version should be archived. The latest published version governs in-world matters, subject to mandatory law and the platform Terms.',
        ],
      },
      {
        n: 30,
        title: 'Continuity',
        paragraphs: [
          'The operator should maintain reasonable backups and procedures for restoring essential records, subject to security and privacy obligations.',
          'A change in leadership does not automatically erase historical records or citizen identity numbers.',
          'If the platform closes, the operator may provide notice where practical and may delete or archive data in accordance with applicable law and the Privacy Notice.',
        ],
      },
    ],
  },
  {
    part: 'XII',
    title: 'PLATFORM TERMS AND CONDITIONS',
    articles: [
      {
        n: 31,
        title: 'Acceptance',
        paragraphs: [
          'By accessing or using the platform, you agree to these Terms and the Community Rules. If you do not agree, do not use the platform.',
          'If the platform uses an acceptance checkbox, it should be unticked by default and linked to the current Terms and Privacy Notice.',
          'The operator may require renewed acceptance after material changes.',
        ],
      },
      {
        n: 32,
        title: 'Eligibility and minors',
        paragraphs: [
          'You may use the platform only if you meet the minimum age required by applicable law and the platform\'s published age rules.',
          'If you are under the age of majority where you live, you must obtain parent or guardian permission where required by law.',
          'The operator may restrict features, suspend accounts or request appropriate verification where reasonably necessary for safety or legal compliance.',
          'Users must not submit another person\'s personal information or images without an appropriate lawful basis and permission.',
        ],
      },
      {
        n: 33,
        title: 'Account registration and security',
        paragraphs: [
          'You are responsible for keeping your login credentials confidential and for activity carried out through your account, except where applicable law provides otherwise.',
          'Use a unique, strong password and do not share one-time codes or recovery links.',
          'Notify the operator promptly if you suspect unauthorised account access.',
          'The operator may apply rate limits, verification, session controls and other safeguards.',
          'The operator will never need your password through a public notice, in-world office or direct message.',
        ],
      },
      {
        n: 34,
        title: 'Accurate information and usernames',
        paragraphs: [
          'You must not use a username, avatar, profile or biography that impersonates another person, falsely claims real-world official status, promotes unlawful conduct or violates another person\'s rights.',
          'The operator may reserve, rename or disable usernames that are misleading, abusive, unlawful or required for security.',
          'A citizen number is assigned by the platform and must not be sold, transferred or represented as a real-world identity number.',
        ],
      },
      {
        n: 35,
        title: 'Acceptable use',
        paragraphs: [
          'You must not use the platform to break the law, harm others, exploit minors, threaten violence, distribute malware, conduct fraud, or facilitate abuse.',
          'You must not scrape, overload, probe or disrupt the platform without written authorisation.',
          'You must not bypass access controls, exploit vulnerabilities, manipulate votes, forge notices or tamper with records.',
          'You must not use automated bots or scripts in a way that disrupts the service or gives an unfair advantage, unless expressly authorised.',
          'You must not use the platform to organise harassment, doxxing, targeted abuse or real-world intimidation.',
        ],
      },
      {
        n: 36,
        title: 'Virtual currency and transactions',
        paragraphs: [
          'Unless expressly stated in a separate written agreement, all coins, points, treasury figures, budgets, ranks and rewards are fictional, non-transferable and have no cash value.',
          'The platform does not promise that virtual items can be redeemed, exchanged, sold or converted into money.',
          'Users must not offer or solicit real-world money for in-world office, votes, titles, citizen numbers or administrative favour.',
          'If paid features are introduced, separate payment, cancellation and refund terms must be published before purchase.',
        ],
      },
      {
        n: 37,
        title: 'Changes and availability',
        paragraphs: [
          'The operator may add, change, suspend or remove features to maintain, improve or protect the platform.',
          'The operator does not guarantee uninterrupted, error-free or permanent availability.',
          'Maintenance, outages, security events, third-party service failures or events beyond reasonable control may affect access.',
          'Where practical, material changes or planned shutdowns will be communicated through an official notice.',
        ],
      },
      {
        n: 38,
        title: 'Third-party services and links',
        paragraphs: [
          'The platform may rely on hosting, authentication, analytics, storage, email, payment or other third-party providers.',
          'Those providers may have their own terms and privacy policies. Users should review them where relevant.',
          'The operator is not responsible for third-party websites or services it does not control, subject to applicable law.',
        ],
      },
      {
        n: 39,
        title: 'Termination',
        paragraphs: [
          'You may stop using the platform at any time and may request account deletion through the published contact or account controls.',
          'The operator may suspend or terminate access for violations, security risks, legal obligations or discontinuation of the service.',
          'Termination does not remove obligations that by their nature continue, including intellectual property, disclaimers, lawful record retention and dispute provisions.',
        ],
      },
    ],
  },
  {
    part: 'XIII',
    title: 'ACCOUNTS, CONDUCT AND MODERATION',
    articles: [
      {
        n: 40,
        title: 'Community standards',
        paragraphs: [
          'Treat participants with respect. Disagreement about simulated politics, elections or officeholders is allowed; personal abuse is not.',
          'No hate-based attacks, threats, targeted harassment, sexual exploitation, non-consensual intimate content, doxxing or encouragement of real-world violence is permitted.',
          'Do not post private contact details, addresses, identity documents, passwords, financial information or private conversations without a lawful basis and permission.',
          'Do not falsely claim that Xyqelth has real-world police, military, courts, diplomatic status or enforcement powers.',
          'Do not pressure users to reveal their real identity or to obey an in-world officeholder outside the platform.',
        ],
      },
      {
        n: 41,
        title: 'Moderation actions',
        paragraphs: [
          'Depending on severity, moderation may include content removal, warning, feature restriction, temporary suspension or permanent account termination.',
          'Moderators should apply rules consistently and keep an appropriate record of serious actions.',
          'The operator may act without advance notice when reasonably necessary to protect users, comply with law or prevent security harm.',
          'Users may appeal through the designated channel. Appeals may be declined if abusive, repetitive or unsupported.',
        ],
      },
      {
        n: 42,
        title: 'Reporting and safety',
        paragraphs: [
          'Use the platform\'s report or contact process for abuse, impersonation, threats, privacy violations or security concerns.',
          'For immediate real-world danger, contact local emergency services or a trusted person; the fictional Republic cannot provide emergency response.',
          'Do not use the platform as a substitute for emergency, legal, medical, financial or professional services.',
        ],
      },
    ],
  },
  {
    part: 'XIV',
    title: 'PRIVACY AND DATA HANDLING NOTICE',
    articles: [
      {
        n: 43,
        title: 'Information that may be processed',
        paragraphs: [
          'Account information: email address, username, authentication identifier and account status, if collected.',
          'Profile information: display name, avatar, biography and optional social handles that a user chooses to provide.',
          'Platform activity: citizenship status, citizen number, office history, election participation records, notices and user-submitted content.',
          'Technical information: IP address, device/browser details, logs, timestamps, security events and diagnostic information, depending on the hosting and security configuration.',
          'Support information: messages and details users provide when contacting the operator.',
          'Payment information: only if paid features are introduced; payment credentials should generally be handled by a qualified payment provider rather than stored directly by the platform.',
        ],
      },
      {
        n: 44,
        title: 'Purposes of processing',
        paragraphs: [
          'Create and maintain accounts and profiles.',
          'Operate citizen numbers, elections, notices, offices and other requested features.',
          'Protect accounts, detect fraud, prevent abuse and secure the platform.',
          'Respond to support requests, complaints and appeals.',
          'Maintain backups, troubleshoot errors and comply with applicable legal obligations.',
          'Send service-related communications where necessary. Marketing messages, if any, should use an appropriate consent and unsubscribe process.',
        ],
      },
      {
        n: 45,
        title: 'Public and private information',
        paragraphs: [
          'The platform should clearly identify which profile fields are public before a user publishes them.',
          'Email addresses, passwords, authentication secrets, private security logs and support communications must not be displayed on public citizen profiles.',
          'Passwords must never be stored in readable plaintext. Use a reputable authentication provider and its supported password-handling mechanisms.',
          'Administrative access to personal information should be limited to people who need it for a legitimate operational purpose.',
        ],
      },
      {
        n: 46,
        title: 'Sharing and service providers',
        paragraphs: [
          'The operator may share limited information with hosting, database, authentication, storage, email, security and other service providers that support the platform.',
          'Information may be disclosed where required by law, valid legal process, or to protect users, the platform and the operator\'s rights, subject to applicable law.',
          'The operator should not sell personal information as a business practice unless clearly disclosed and legally permitted. Any actual sharing must be accurately described in the published notice.',
          'The operator should identify relevant providers and processing locations in an expanded privacy notice where required.',
        ],
      },
      {
        n: 47,
        title: 'Retention and deletion',
        paragraphs: [
          'Information should be retained only for as long as reasonably necessary for the purposes described, unless a longer period is required or permitted by law.',
          'Users may request access, correction or deletion where available under applicable law.',
          'Some records may be retained for security, fraud prevention, legal compliance, dispute resolution, backup cycles or integrity of historical election records.',
          'Where deletion is delayed or limited, the operator should explain the reason and the expected handling where legally appropriate.',
        ],
      },
      {
        n: 48,
        title: 'Cookies and analytics',
        paragraphs: [
          'The platform may use essential cookies or similar technologies for login sessions, security and core functionality.',
          'Analytics or advertising technologies, if introduced, must be disclosed and configured in accordance with applicable consent requirements.',
          'Users can manage browser cookie settings, but disabling essential cookies may prevent some features from working.',
        ],
      },
      {
        n: 49,
        title: 'User choices and privacy requests',
        paragraphs: [
          'Users should be provided with a contact route for privacy requests and a way to update ordinary profile information.',
          'A request may require reasonable verification to prevent disclosure or deletion of the wrong person\'s data.',
          'The operator should respond within the period required by applicable law.',
          'Users should avoid including passwords, full payment details or unnecessary sensitive information in support requests.',
        ],
      },
      {
        n: 50,
        title: 'Children\'s privacy',
        paragraphs: [
          'The operator should set and enforce an age policy appropriate to the intended audience and applicable law.',
          'The platform should not knowingly collect children\'s personal information contrary to applicable legal requirements.',
          'If the operator becomes aware that information was collected unlawfully from a child, it should take appropriate steps to restrict processing and delete the information where required.',
        ],
      },
    ],
  },
  {
    part: 'XV',
    title: 'SECURITY, AVAILABILITY AND TECHNICAL RULES',
    articles: [
      {
        n: 51,
        title: 'Security safeguards',
        paragraphs: [
          'The operator should use reasonable technical and organisational safeguards appropriate to the data and risks, such as access controls, secure authentication, encryption in transit, backups, patching and monitoring.',
          'Privileged access should be limited and protected with strong authentication where available.',
          'Secrets, service-role keys and private credentials must never be exposed in client-side code or public repositories.',
          'Sensitive administrative actions should be checked on the server, not merely hidden in the user interface.',
          'Security safeguards reduce risk but cannot guarantee that every attack, outage or data incident will be prevented.',
        ],
      },
      {
        n: 52,
        title: 'Vulnerability reporting',
        paragraphs: [
          'Users must not exploit a vulnerability, access another user\'s data, disrupt the service or publish exploit details that create immediate risk.',
          'Suspected vulnerabilities should be reported privately through the designated security contact.',
          'The operator may temporarily disable affected features while investigating.',
        ],
      },
      {
        n: 53,
        title: 'Backups and incidents',
        paragraphs: [
          'The operator should maintain a proportionate backup and recovery plan for important records.',
          'Access to backups should be restricted and protected.',
          'If a personal data breach occurs, the operator should assess it and provide notices to users or authorities where required by applicable law.',
          'Users should be informed not to share passwords or authentication codes with anyone claiming to be a Xyqelth official.',
        ],
      },
    ],
  },
  {
    part: 'XVI',
    title: 'INTELLECTUAL PROPERTY AND USER CONTENT',
    articles: [
      {
        n: 54,
        title: 'Project materials',
        paragraphs: [
          'The project name, original emblem, visual design, original text, software and other original materials may be protected by intellectual property laws.',
          'Users may not copy, redistribute, commercially exploit or falsely present project materials as their own except as permitted by the operator or applicable law.',
          'Third-party trademarks, libraries, fonts, images and services remain the property of their respective owners and are subject to their licences.',
        ],
      },
      {
        n: 55,
        title: 'User-submitted content',
        paragraphs: [
          'You retain ownership of content you create, subject to rights you grant to the operator to run the platform.',
          'By submitting content, you grant the operator a non-exclusive, worldwide, royalty-free licence to host, store, reproduce, display, format and distribute that content only as reasonably necessary to operate, secure, promote or improve the platform, subject to your privacy choices and applicable law.',
          'You confirm that you have the rights and permissions needed to submit the content.',
          'The operator may remove or restrict content that violates these Terms, third-party rights or applicable law.',
        ],
      },
      {
        n: 56,
        title: 'Feedback',
        paragraphs: [
          'If you submit suggestions or feedback, the operator may use them to improve the project without an obligation to compensate you, unless a separate written agreement says otherwise.',
        ],
      },
    ],
  },
  {
    part: 'XVII',
    title: 'DISCLAIMERS, LIABILITY AND DISPUTES',
    articles: [
      {
        n: 57,
        title: 'No real-world status or services',
        paragraphs: [
          'The platform is a virtual simulation and community project only. It is not a real government, country, public authority, political party, court, police service, military organisation, diplomatic mission or financial institution.',
          'No in-platform role, election, ID card, certificate, law, notice or badge is valid as a real-world credential or official document.',
          'The platform does not provide legal, immigration, medical, emergency, investment, tax or financial advice.',
        ],
      },
      {
        n: 58,
        title: 'No guarantee',
        paragraphs: [
          'The platform and its features are provided on an “as available” basis to the extent permitted by law.',
          'The operator does not guarantee uninterrupted access, error-free operation, permanent storage, a particular election outcome, the accuracy of user-generated content or compatibility with every device.',
          'Fictional information, user-submitted statements and simulated statistics may be incomplete, inaccurate or changed.',
        ],
      },
      {
        n: 59,
        title: 'Limitation of liability',
        paragraphs: [
          'To the maximum extent permitted by applicable law, the operator will not be liable for indirect, incidental, special, consequential or punitive loss arising from use of the platform.',
          'Nothing in these Terms excludes or limits liability that cannot lawfully be excluded or limited, including liability for fraud, intentional misconduct or mandatory consumer rights where applicable.',
          'Where permitted by law, the operator\'s total liability for a claim relating to the platform will be limited to the amount, if any, the user paid to the operator for the platform during the three months before the event giving rise to the claim. If the user paid nothing, the limit will be the minimum amount permitted by applicable law. This clause must be reviewed by a qualified lawyer before publication.',
        ],
      },
      {
        n: 60,
        title: 'Indemnity',
        paragraphs: [
          'To the extent permitted by law, users are responsible for claims arising from their unlawful conduct, misuse of the platform or infringement of third-party rights. This clause does not apply where prohibited by consumer-protection law.',
        ],
      },
      {
        n: 61,
        title: 'Governing law and disputes',
        paragraphs: [
          'The operator must insert the correct legal name, place of establishment and governing-law clause after obtaining legal advice.',
          'Nothing in this document removes a user\'s mandatory rights under the laws that apply to them.',
          'Users should first contact the operator to attempt an informal resolution. Any formal dispute process must comply with applicable law.',
        ],
      },
      {
        n: 62,
        title: 'Changes to these Terms',
        paragraphs: [
          'The operator may update these Terms to reflect changes in law, features, security or operations.',
          'The latest version should show its version number and effective date.',
          'Material changes should be notified through the platform or another reasonable channel. Continued use after the effective date may constitute acceptance only where permitted by applicable law.',
        ],
      },
    ],
  },
  {
    part: 'XVIII',
    title: 'FINAL ADOPTION AND OPERATOR CHECKLIST',
    articles: [
      {
        n: 63,
        title: 'Adoption',
        paragraphs: [
          'This Charter and platform rulebook becomes the official in-world governing document only after it is approved and published through the platform\'s designated process.',
          'The platform Terms and Privacy Notice become binding only to the extent permitted by applicable law and after users receive appropriate notice and, where required, give valid consent.',
          'If any clause is invalid or unenforceable, the remaining clauses continue to apply to the extent permitted by law.',
        ],
      },
    ],
  },
];

/* Article 9 — the national offices table (structured). */
export const charterOffices: CharterOffice[] = [
  { office: 'Founder — Supreme Founding Authority', duty: 'Founding identity, Charter guardianship, senior appointments and major structural decisions.' },
  { office: 'Chancellor — Head of National Administration', duty: 'Daily administration, coordination of departments and implementation of approved decisions.' },
  { office: 'Director of National Strategy', duty: 'Long-term planning, development priorities and national projects.' },
  { office: 'Chief of Civic Affairs', duty: 'Citizen services, complaints, welfare features and civic participation.' },
  { office: 'Director of National Security', duty: 'Platform-facing security coordination, digital integrity and incident reporting; no real-world policing powers.' },
  { office: 'Director of Global Relations', duty: 'Relationships with other fictional communities and virtual projects.' },
  { office: 'Director of National Treasury', duty: 'In-platform budget records and simulated financial reporting; no real deposits or investment authority.' },
  { office: 'National Archivist', duty: 'Historical records, official documents, former officeholders and Hall of Fame records.' },
];

export const charterChecklist: string[] = [
  'Insert the real operator\'s legal name and a working contact email.',
  'Obtain legal review for the Terms, privacy notice, age policy and liability clauses.',
  'Confirm the minimum age and parental-consent process for the intended audience.',
  'Make the privacy notice match the actual database, authentication, hosting, analytics and retention configuration.',
  'Use secure authentication; never store plaintext passwords.',
  'Keep privileged keys and service-role credentials server-side only.',
  'Enforce role permissions, election rules and administrative actions on the server/database.',
  'Publish account deletion, correction, complaint, appeal and security-reporting routes.',
  'Decide whether any real payments or redeemable rewards will exist. If not, clearly keep all virtual currency non-monetary.',
  'Add a visible disclaimer near the Citizen ID: “Virtual platform ID — not a government-issued identity or travel document.”',
  'Add a visible disclaimer near elections and offices: “In-platform simulation only; no real-world public authority.”',
  'Maintain a version history and a process for notifying users of material changes.',
];

export const charterStatement: string = 'Republic of Xyqelth is a fictional digital republic created for community participation, creative world-building and governance simulation. It has no sovereign status and does not exercise authority over any real-world person, territory or government.';

