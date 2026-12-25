export type TestamentDivision =
  | 'Gospels'
  | 'History'
  | 'Pauline Epistles'
  | 'General Epistles'
  | 'Prophecy';

export interface GhtInterlinearToken {
  greek: string;
  transliteration: string;
  english: string;
  standardEnglish?: string;
  strongs: string;
  parsing: string;
  note: string;
  variant?: boolean;
}

export interface GhtVerse {
  id: string;
  bookId: string;
  chapter: number;
  verse: number;
  reference: string;
  topic: string;
  greek: string;
  transliteration: string;
  ghtRendering: string;
  standardEnglish?: string;
  conventionalNote: string;
  variantNote?: string;
  tokens: GhtInterlinearToken[];
  isImported?: boolean;
}

export interface GhtBook {
  id: string;
  order: number;
  name: string;
  shortName: string;
  division: TestamentDivision;
  chapters: number;
  summary: string;
}

export const GHT_NT_BOOKS: GhtBook[] = [
  { id: 'MAT', order: 1, name: 'Matthew', shortName: 'Matt', division: 'Gospels', chapters: 28, summary: 'Gospel of the Messiah-King; key passages on marriage, divorce, repentance, and the ekklesia.' },
  { id: 'MRK', order: 2, name: 'Mark', shortName: 'Mark', division: 'Gospels', chapters: 16, summary: 'Fast-paced narrative rich in historic present Greek verbs and direct action participles.' },
  { id: 'LUK', order: 3, name: 'Luke', shortName: 'Luke', division: 'Gospels', chapters: 24, summary: 'Orderly historical account featuring precise classical Greek syntax and repentance terminology.' },
  { id: 'JHN', order: 4, name: 'John', shortName: 'John', division: 'Gospels', chapters: 21, summary: 'Theological Gospel emphasizing logos, ongoing present-tense believing (pisteuō), and true worship.' },
  { id: 'ACT', order: 5, name: 'Acts', shortName: 'Acts', division: 'History', chapters: 28, summary: 'Luke’s second volume recording the early assemblies (ekklēsiai), immersion, and proclamation.' },
  { id: 'ROM', order: 6, name: 'Romans', shortName: 'Rom', division: 'Pauline Epistles', chapters: 16, summary: 'Paul’s systematic exposition of righteousness by faith, foreknowledge, and proorizō.' },
  { id: '1CO', order: 7, name: '1 Corinthians', shortName: '1 Cor', division: 'Pauline Epistles', chapters: 16, summary: 'Practical assembly instruction covering marriage (7:10), cure-effects (iama 12:9), bouletai (12:11), katargeō (13:8), and resurrection.' },
  { id: '2CO', order: 8, name: '2 Corinthians', shortName: '2 Cor', division: 'Pauline Epistles', chapters: 13, summary: 'Paul’s defense of apostolic ministry, reconciliation, and new-creation grace.' },
  { id: 'GAL', order: 9, name: 'Galatians', shortName: 'Gal', division: 'Pauline Epistles', chapters: 6, summary: 'Sharp contrast between works of law and justification out of faithfulness and trust.' },
  { id: 'EPH', order: 10, name: 'Ephesians', shortName: 'Eph', division: 'Pauline Epistles', chapters: 6, summary: 'Core study book on grace through faith (2:8–9), assembly equipping (4:11), and household order.' },
  { id: 'PHP', order: 11, name: 'Philippians', shortName: 'Phil', division: 'Pauline Epistles', chapters: 4, summary: 'Joyful prison epistle highlighting Christ’s self-emptying humility and steadfast mindset.' },
  { id: 'COL', order: 12, name: 'Colossians', shortName: 'Col', division: 'Pauline Epistles', chapters: 4, summary: 'Supremacy of Christ as Creator and Sustainer over every philosophy and human tradition.' },
  { id: '1TH', order: 13, name: '1 Thessalonians', shortName: '1 Thess', division: 'Pauline Epistles', chapters: 5, summary: 'Early epistle addressing faithfulness, sanctification, and the Lord’s return.' },
  { id: '2TH', order: 14, name: '2 Thessalonians', shortName: '2 Thess', division: 'Pauline Epistles', chapters: 3, summary: 'Clarification regarding the Day of the Lord and disciplined daily work.' },
  { id: '1TI', order: 15, name: '1 Timothy', shortName: '1 Tim', division: 'Pauline Epistles', chapters: 6, summary: 'Guidance on sound teaching, overseers (episkopoi), and servants (diakonoi) in assemblies.' },
  { id: '2TI', order: 16, name: '2 Timothy', shortName: '2 Tim', division: 'Pauline Epistles', chapters: 4, summary: 'Paul’s final charge on God-breathed Scripture (theopneustos) and faithful endurance.' },
  { id: 'TIT', order: 17, name: 'Titus', shortName: 'Titus', division: 'Pauline Epistles', chapters: 3, summary: 'Appointing elders in Crete and demonstrating saving grace through upright works.' },
  { id: 'PHM', order: 18, name: 'Philemon', shortName: 'Phlm', division: 'Pauline Epistles', chapters: 1, summary: 'Personal appeal for brotherly reconciliation and voluntary mercy in Christ.' },
  { id: 'HEB', order: 19, name: 'Hebrews', shortName: 'Heb', division: 'General Epistles', chapters: 13, summary: 'Supremacy of Christ’s priesthood, biblical faith (11:1), and persuasion vs. institutional authority (13:17).' },
  { id: 'JAS', order: 20, name: 'James', shortName: 'Jas', division: 'General Epistles', chapters: 5, summary: 'Direct practical wisdom contrasting living obedient faith with empty verbal assent.' },
  { id: '1PE', order: 21, name: '1 Peter', shortName: '1 Pet', division: 'General Epistles', chapters: 5, summary: 'Encouragement to scattered sojourners, living stones, and shepherding without lording.' },
  { id: '2PE', order: 22, name: '2 Peter', shortName: '2 Pet', division: 'General Epistles', chapters: 3, summary: 'Warning against false teachers, God’s patience toward repentance, and prophetic certainty.' },
  { id: '1JN', order: 23, name: '1 John', shortName: '1 John', division: 'General Epistles', chapters: 5, summary: 'Tests of genuine fellowship, present-tense walking in light, and confession of sin.' },
  { id: '2JN', order: 24, name: '2 John', shortName: '2 John', division: 'General Epistles', chapters: 1, summary: 'Brief epistle uniting truth and love while guarding against deceptive teaching.' },
  { id: '3JN', order: 25, name: '3 John', shortName: '3 John', division: 'General Epistles', chapters: 1, summary: 'Hospitality toward truth-workers contrasted with Diotrephes’ love of preeminence.' },
  { id: 'JUD', order: 26, name: 'Jude', shortName: 'Jude', division: 'General Epistles', chapters: 1, summary: 'Urgent call to contend earnestly for the faith once-for-all delivered to the saints.' },
  { id: 'REV', order: 27, name: 'Revelation', shortName: 'Rev', division: 'Prophecy', chapters: 22, summary: 'Unveiling (apokalypsis) of Jesus Christ, messages to the seven assemblies, and new creation.' },
];

export const STANDARD_ENGLISH_BY_VERSE_ID: Record<string, string> = {
  'mat-16-18': 'I also tell you that you are Peter, and on this rock I will build my church.',
  'mat-19-9': 'I tell you that whoever puts away his wife, except for sexual immorality, and marries another, commits adultery.',
  'mrk-1-15': 'The time is fulfilled, and God’s Kingdom is at hand! Repent, and believe in the Good News.',
  'luk-13-3': 'I tell you, no, but unless you repent, you will all perish in the same way.',
  'jhn-3-16': 'For God so loved the world, that he gave his only begotten Son, that whoever believes in him should not perish, but have eternal life.',
  'jhn-4-24': 'God is spirit, and those who worship him must worship in spirit and truth.',
  'act-17-30': 'The times of ignorance therefore God overlooked. But now he commands that all people everywhere should repent.',
  'rom-8-29': 'For whom he foreknew, he also predestined to be conformed to the image of his Son.',
  '1co-7-10': 'But to the married I command—not I, but the Lord—that the wife not leave her husband.',
  '1co-12-9': 'to another faith, by the same Spirit; and to another gifts of healings, by the same Spirit.',
  '1co-12-11': 'But the one and the same Spirit produces all of these, distributing to each one separately as he desires.',
  '1co-13-8': 'Love never fails. But where there are prophecies, they will be done away with. Where there are various languages, they will cease. Where there is knowledge, it will be done away with.',
  '2co-5-17': 'Therefore if anyone is in Christ, he is a new creation. The old things have passed away. Behold, all things have become new.',
  'gal-2-16': 'yet knowing that a man is not justified by the works of the law but through faith in Jesus Christ.',
  'eph-2-8-9': 'For by grace you have been saved through faith, and that not of yourselves; it is the gift of God, not of works, that no one would boast.',
  'eph-4-11': 'He gave some to be apostles; and some, prophets; and some, evangelists; and some, shepherds and teachers.',
  'php-2-5': 'Have this in your mind, which was also in Christ Jesus.',
  'col-1-16': 'For by him all things were created in the heavens and on the earth... All things have been created through him and for him.',
  '1th-5-21': 'Test all things, and hold firmly that which is good.',
  '2th-2-15': 'So then, brothers, stand firm and hold the traditions which you were taught by us, whether by word or by letter.',
  '1ti-2-4': 'who desires all people to be saved and come to full knowledge of the truth.',
  '2ti-3-16': 'Every Scripture is God-breathed and profitable for teaching, for reproof, for correction, and for instruction in righteousness.',
  'tit-2-11': 'For the grace of God has appeared, bringing salvation to all men.',
  'phm-1-14': 'But I was willing to do nothing without your consent, that your goodness would not be as of necessity, but of free will.',
  'heb-11-1': 'Now faith is assurance of things hoped for, proof of things not seen.',
  'heb-13-17': 'Obey your leaders and submit to them, for they watch on behalf of your souls, as those who will give account.',
  'jas-2-17': 'Even so faith, if it has no works, is dead in itself.',
  '1pe-5-2': 'Shepherd the flock of God which is among you, exercising the oversight, not under compulsion, but voluntarily, not for dishonest gain, but willingly.',
  '2pe-3-9': 'The Lord is not slow concerning his promise... but is patient with us, not wishing that anyone should perish, but that all should come to repentance.',
  '1jn-1-9': 'If we confess our sins, he is faithful and righteous to forgive us the sins and to cleanse us from all unrighteousness.',
  '2jn-1-6': 'This is love, that we should walk according to his commandments.',
  '3jn-1-4': 'I have no greater joy than this: to hear about my children walking in truth.',
  'jud-1-3': 'I was constrained to write to you exhorting you to contend earnestly for the faith which was once for all delivered to the saints.',
  'rev-1-1': 'This is the Revelation of Jesus Christ, which God gave him to show to his servants the things which must happen soon.',
};

const RAW_BUILTIN_GHT_VERSES: GhtVerse[] = [
  // MATTHEW
  {
    id: 'mat-16-18',
    bookId: 'MAT',
    chapter: 16,
    verse: 18,
    reference: 'Matthew 16:18',
    topic: 'Ekklesia (Called-Out Assembly)',
    greek: 'κἀγὼ δέ σοι λέγω ὅτι σὺ εἶ Πέτρος, καὶ ἐπὶ ταύτῃ τῇ πέτρᾳ οἰκοδομήσω μου τὴν ἐκκλησίαν.',
    transliteration: 'kagō de soi legō hoti sy ei Petros, kai epi tautē tē petra oikodomēsō mou tēn ekklēsian.',
    ghtRendering: 'And I also say to you that you are Petros [a stone], and upon this bedrock [petra] I will build of Me the called-out-assembly.',
    conventionalNote: 'Rendering ekklēsia as "church" imports medieval building imagery into a Greek noun that simply meant a gathered assembly of citizens.',
    tokens: [
      { greek: 'Πέτρος', transliteration: 'Petros', english: 'Petros [stone]', strongs: 'G4074', parsing: 'Noun · Nom Masc Sg', note: 'Masculine proper noun denoting a detached stone or fragment.' },
      { greek: 'πέτρᾳ', transliteration: 'petra', english: 'bedrock', strongs: 'G4073', parsing: 'Noun · Dat Fem Sg', note: 'Feminine noun denoting a massive bedrock ledge—distinct from Petros.' },
      { greek: 'οἰκοδομήσω', transliteration: 'oikodomēsō', english: 'I will build', strongs: 'G3618', parsing: 'Verb · Fut Act Ind 1Sg', note: 'Future active verb: Christ Himself constructs His assembly.' },
      { greek: 'ἐκκλησίαν', transliteration: 'ekklēsian', english: 'called-out-assembly', strongs: 'G1577', parsing: 'Noun · Acc Fem Sg', note: 'From ek (out of) + kaleō (to call); people assembled, never a physical chapel.' },
    ],
  },
  {
    id: 'mat-19-9',
    bookId: 'MAT',
    chapter: 19,
    verse: 9,
    reference: 'Matthew 19:9',
    topic: 'Scriptural Definitions of Marriage & Divorce',
    greek: 'λέγω δὲ ὑμῖν ὅτι ὃς ἂν ἀπολύσῃ τὴν γυναῖκα αὐτοῦ μὴ ἐπὶ πορνείᾳ καὶ γαμήσῃ ἄλλην μοιχᾶται.',
    transliteration: 'legō de hymin hoti hos an apolysē tēn gynaika autou mē epi porneia kai gamēsē allēn moichatai.',
    ghtRendering: 'And I say to you that whoever may send-away the woman of him not upon sexual-immorality, and may marry another, commits-adultery.',
    conventionalNote: 'Modern English introduces civil-court assumptions into terms like "wife" (gynē, woman) and "divorce" (apolyō, to loose or send away).',
    variantNote: 'Byzantine/Majority manuscripts include the closing clause "and the one marrying a sent-away-woman commits adultery" (echoing Matt 5:32); early Alexandrian witnesses omit or shorten it.',
    tokens: [
      { greek: 'ἀπολύσῃ', transliteration: 'apolysē', english: 'may send-away', strongs: 'G630', parsing: 'Verb · Aor Act Subj 3Sg', note: 'Literally "loose away" or dismiss; independent of state-issued divorce decrees.' },
      { greek: 'γυναῖκα', transliteration: 'gynaika', english: 'woman', strongs: 'G1135', parsing: 'Noun · Acc Fem Sg', note: 'Single Koine Greek term for both "woman" and "wife," clarified by possessive context.' },
      { greek: 'πορνείᾳ', transliteration: 'porneia', english: 'sexual-immorality', strongs: 'G4202', parsing: 'Noun · Dat Fem Sg', note: 'Broad term covering unlawful sexual relations outside covenant union.' },
      { greek: 'γαμήσῃ', transliteration: 'gamēsē', english: 'may marry', strongs: 'G1060', parsing: 'Verb · Aor Act Subj 3Sg', note: 'Entering a marital union; active subjunctive in a general conditional clause.' },
      { greek: 'μοιχᾶται', transliteration: 'moichatai', english: 'commits-adultery', strongs: 'G3429', parsing: 'Verb · Pres Mid/Pass Ind 3Sg', note: 'Present tense indicative denoting the moral state of adultery.', variant: true },
    ],
  },
  // MARK
  {
    id: 'mrk-1-15',
    bookId: 'MRK',
    chapter: 1,
    verse: 15,
    reference: 'Mark 1:15',
    topic: 'Repentance (Metanoeō) & Believing the Good News',
    greek: 'πεπλήρωται ὁ καιρὸς καὶ ἤγγικεν ἡ βασιλεία τοῦ θεοῦ· μετανοεῖτε καὶ πιστεύετε ἐν τῷ εὐαγγελίῳ.',
    transliteration: 'peplērōtai ho kairos kai ēngiken hē basileia tou theou; metanoeite kai pisteuete en tō euangeliō.',
    ghtRendering: 'Has-been-fulfilled the appointed-time and has-drawn-near the kingdom of God; be-changing-your-mind and be-trusting in the good-news.',
    conventionalNote: 'Both commands are Greek present imperatives—calling for an ongoing change of mind and active trust rather than a one-second ritual.',
    tokens: [
      { greek: 'πεπλήρωται', transliteration: 'peplērōtai', english: 'has-been-fulfilled', strongs: 'G4137', parsing: 'Verb · Perf Pass Ind 3Sg', note: 'Perfect tense highlights completed arrival with continuing effect.' },
      { greek: 'μετανοεῖτε', transliteration: 'metanoeite', english: 'be-changing-your-mind', strongs: 'G3340', parsing: 'Verb · Pres Act Impv 2Pl', note: 'Meta (after/change) + noeō (mind/thinking)—turning one’s mind toward God.' },
      { greek: 'πιστεύετε', transliteration: 'pisteuete', english: 'be-trusting', strongs: 'G4100', parsing: 'Verb · Pres Act Impv 2Pl', note: 'Present active imperative: active, continuing trust in the good news.' },
      { greek: 'εὐαγγελίῳ', transliteration: 'euangeliō', english: 'good-news', strongs: 'G2098', parsing: 'Noun · Dat Neut Sg', note: 'Literally "good message" or "glad announcement."' },
    ],
  },
  // LUKE
  {
    id: 'luk-13-3',
    bookId: 'LUK',
    chapter: 13,
    verse: 3,
    reference: 'Luke 13:3',
    topic: 'Repentance & Human Responsibility',
    greek: 'οὐχί, λέγω ὑμῖν, ἀλλ’ ἐὰν μὴ μετανοῆτε πάντες ὡσαύτως ἀπολεῖσθε.',
    transliteration: 'ouchi, legō hymin, all’ ean mē metanoēte pantes hōsautōs apoleisthe.',
    ghtRendering: 'No, I say to you, but if you should not be-repenting, all in-the-same-manner will-perish.',
    conventionalNote: 'Conditional subjunctive (ean mē + metanoēte) directly addresses human moral choice.',
    tokens: [
      { greek: 'ἐὰν μή', transliteration: 'ean mē', english: 'if ... not', strongs: 'G1437', parsing: 'Conditional Particle + Neg', note: 'Third-class condition signaling real contingency.' },
      { greek: 'μετανοῆτε', transliteration: 'metanoēte', english: 'you should be-repenting', strongs: 'G3340', parsing: 'Verb · Pres Act Subj 2Pl', note: 'Ongoing posture of turning in mind and heart.' },
      { greek: 'ἀπολεῖσθε', transliteration: 'apoleisthe', english: 'will-perish', strongs: 'G622', parsing: 'Verb · Fut Mid Ind 2Pl', note: 'Middle voice emphasizes personal ruin resulting from unrepentance.' },
    ],
  },
  // JOHN
  {
    id: 'jhn-3-16',
    bookId: 'JHN',
    chapter: 3,
    verse: 16,
    reference: 'John 3:16',
    topic: 'Present-Tense Believing & Eternal Life',
    greek: 'οὕτως γὰρ ἠγάπησεν ὁ θεὸς τὸν κόσμον, ὥστε τὸν υἱὸν τὸν μονογενῆ ἔδωκεν, ἵνα πᾶς ὁ πιστεύων εἰς αὐτὸν μὴ ἀπόληται ἀλλ’ ἔχῃ ζωὴν αἰώνιον.',
    transliteration: 'houtōs gar ēgapēsen ho theos ton kosmon, hōste ton huion ton monogenē edōken, hina pas ho pisteuōn eis auton mē apolētai all’ echē zōēn aiōnion.',
    ghtRendering: 'For in-this-way loved God the world, so-that the Son the uniquely-begotten He gave, in-order-that every the-one-trusting into Him should not perish, but should-be-having life age-long.',
    conventionalNote: 'Houtōs means "in this manner" (not merely "so much"), and ho pisteuōn is a present participle ("the one trusting").',
    tokens: [
      { greek: 'οὕτως', transliteration: 'houtōs', english: 'in-this-way', strongs: 'G3779', parsing: 'Adverb of Manner', note: 'Demonstrates the manner of God’s love: giving His unique Son.' },
      { greek: 'μονογενῆ', transliteration: 'monogenē', english: 'uniquely-begotten', strongs: 'G3439', parsing: 'Adj · Acc Masc Sg', note: 'Monos (only/unique) + genos (kind/offspring)—one-of-a-kind Son.' },
      { greek: 'ὁ πιστεύων', transliteration: 'ho pisteuōn', english: 'the-one-trusting', strongs: 'G4100', parsing: 'Participle · Pres Act Nom Masc Sg', note: 'Present substantive participle characterizing active, ongoing faith.' },
      { greek: 'αἰώνιον', transliteration: 'aiōnion', english: 'age-long / eternal', strongs: 'G166', parsing: 'Adj · Acc Fem Sg', note: 'Quality and unending duration belonging to the coming age of God.' },
    ],
  },
  {
    id: 'jhn-4-24',
    bookId: 'JHN',
    chapter: 4,
    verse: 24,
    reference: 'John 4:24',
    topic: 'True Worship (Proskyneō) Distinct from Music',
    greek: 'πνεῦμα ὁ θεός, καὶ τοὺς προσκυνοῦντας αὐτὸν ἐν πνεύματι καὶ ἀληθείᾳ δεῖ προσκυνεῖν.',
    transliteration: 'pneuma ho theos, kai tous proskynountas auton en pneumati kai alētheia dei proskynein.',
    ghtRendering: 'Spirit [is] God, and the-ones bowing-in-reverence to Him in spirit and truth it-is-necessary to-be-bowing-in-reverence.',
    conventionalNote: 'Proskyneō literally means bowing down in humble reverence and submission—nothing in the word restricts worship to singing songs.',
    tokens: [
      { greek: 'πνεῦμα', transliteration: 'pneuma', english: 'Spirit', strongs: 'G4151', parsing: 'Noun · Nom Neut Sg', note: 'Predicate nominative placed first for emphasis: God’s nature is Spirit.' },
      { greek: 'προσκυνοῦντας', transliteration: 'proskynountas', english: 'ones bowing-in-reverence', strongs: 'G4352', parsing: 'Participle · Pres Act Acc Masc Pl', note: 'Reverent submission before a sovereign Lord, not musical performance.' },
      { greek: 'ἀληθείᾳ', transliteration: 'alētheia', english: 'truth', strongs: 'G225', parsing: 'Noun · Dat Fem Sg', note: 'Anchored in objective revealed reality rather than emotional atmosphere.' },
    ],
  },
  // ACTS
  {
    id: 'act-17-30',
    bookId: 'ACT',
    chapter: 17,
    verse: 30,
    reference: 'Acts 17:30',
    topic: 'Universal Call to Repentance',
    greek: 'τοὺς μὲν οὖν χρόνους τῆς ἀγνοίας ὑπεριδὼν ὁ θεὸς τὰ νῦν παραγγέλλει τοῖς ἀνθρώποις πάντας πανταχοῦ μετανοεῖν.',
    transliteration: 'tous men oun chronous tēs agnoias hyperidōn ho theos ta nyn parangellei tois anthrōpois pantas pantachou metanoein.',
    ghtRendering: 'The times indeed therefore of the ignorance having-overlooked, God the things now commands to-the men all everywhere to-be-changing-their-mind.',
    conventionalNote: 'Commands "all people everywhere" (pantas pantachou)—directly underscoring universal accountability and genuine capacity to repent.',
    tokens: [
      { greek: 'παραγγέλλει', transliteration: 'parangellei', english: 'commands', strongs: 'G3853', parsing: 'Verb · Pres Act Ind 3Sg', note: 'Authoritative charge issued by the Creator to every person.' },
      { greek: 'πάντας', transliteration: 'pantas', english: 'all', strongs: 'G3956', parsing: 'Adj · Acc Masc Pl', note: 'Universal scope without hidden restriction.' },
      { greek: 'μετανοεῖν', transliteration: 'metanoein', english: 'to-be-changing-their-mind', strongs: 'G3340', parsing: 'Verb · Pres Act Inf', note: 'Present infinitive calling for real moral turning.' },
    ],
  },
  // ROMANS
  {
    id: 'rom-8-29',
    bookId: 'ROM',
    chapter: 8,
    verse: 29,
    reference: 'Romans 8:29',
    topic: 'Foreknowledge & Marking Out Beforehand (Proorizō)',
    greek: 'ὅτι οὓς προέγνω, καὶ προώρισεν συμμόρφους τῆς εἰκόνος τοῦ υἱοῦ αὐτοῦ.',
    transliteration: 'hoti hous proegnō, kai proōrisen symmorphous tēs eikonos tou huiou autou.',
    ghtRendering: 'Because whom He foreknew, He also marked-out-beforehand [to be] conformed-together-with the image of the Son of Him.',
    conventionalNote: 'Foreknowing (proginōskō) stands grammatically prior to proorizō; what is marked out beforehand is conformity to Christ’s image.',
    tokens: [
      { greek: 'προέγνω', transliteration: 'proegnō', english: 'He foreknew', strongs: 'G4267', parsing: 'Verb · Aor Act Ind 3Sg', note: 'Pro (before) + ginōskō (to know)—knowing beforehand.' },
      { greek: 'προώρισεν', transliteration: 'proōrisen', english: 'marked-out-beforehand', strongs: 'G4309', parsing: 'Verb · Aor Act Ind 3Sg', note: 'Pro (before) + horizō (horizon/boundary)—setting the destination in advance.' },
      { greek: 'συμμόρφους', transliteration: 'symmorphous', english: 'conformed-together-with', strongs: 'G4832', parsing: 'Adj · Acc Masc Pl', note: 'The actual goal predestined for believers: Christlikeness.' },
    ],
  },
  // 1 CORINTHIANS
  {
    id: '1co-7-10',
    bookId: '1CO',
    chapter: 7,
    verse: 10,
    reference: '1 Corinthians 7:10',
    topic: 'Covenant Permanence in Marriage',
    greek: 'τοῖς δὲ γεγαμηκόσιν παραγγέλλω, οὐκ ἐγὼ ἀλλὰ ὁ κύριος, γυναῖκα ἀπὸ ἀνδρὸς μὴ χωρισθῆναι.',
    transliteration: 'tois de gegamēkosin parangellō, ouk egō alla ho kyrios, gynaika apo andros mē chōristhēnai.',
    ghtRendering: 'And to the ones-having-married I command—not I, but the Lord—a woman from a man not to-be-separated.',
    conventionalNote: 'Uses the ordinary terms gynē (woman) and anēr (man) with the perfect participle of gameō ("having married").',
    tokens: [
      { greek: 'γεγαμηκόσιν', transliteration: 'gegamēkosin', english: 'ones-having-married', strongs: 'G1060', parsing: 'Participle · Perf Act Dat Masc Pl', note: 'Perfect participle denoting a completed union with ongoing covenant state.' },
      { greek: 'γυναῖκα', transliteration: 'gynaika', english: 'woman', strongs: 'G1135', parsing: 'Noun · Acc Fem Sg', note: 'Woman joined in covenant union.' },
      { greek: 'χωρισθῆναι', transliteration: 'chōristhēnai', english: 'to-be-separated', strongs: 'G5563', parsing: 'Verb · Aor Pass Inf', note: 'Literally "to be put apart" or depart from the union.' },
    ],
  },
  {
    id: '1co-12-9',
    bookId: '1CO',
    chapter: 12,
    verse: 9,
    reference: '1 Corinthians 12:9',
    topic: 'Iama / Iamatōn (Cure-Effects & Remedies — iama.htm)',
    greek: 'ἑτέρῳ πίστις ἐν τῷ αὐτῷ πνεύματι, ἄλλῳ δὲ χαρίσματα ἰαμάτων ἐν τῷ ἑνὶ πνεύματι.',
    transliteration: 'heterō pistis en tō autō pneumati, allō de charismata iamatōn en tō heni pneumati.',
    ghtRendering: 'To a different-one faith in the same Spirit, and to another gracious-gifts of cure-effects in the one Spirit.',
    conventionalNote: 'Iama (G2386, plural iamatōn) carries the Greek -ma suffix denoting the concrete result or "cure-effect," distinct from iasis (the process of healing).',
    tokens: [
      { greek: 'χαρίσματα', transliteration: 'charismata', english: 'gracious-gifts', strongs: 'G5486', parsing: 'Noun · Nom Neut Pl', note: 'Plural of charisma: tangible results/expressions of grace (charis).' },
      { greek: 'ἰαμάτων', transliteration: 'iamatōn', english: 'of cure-effects', strongs: 'G2386', parsing: 'Noun · Gen Neut Pl', note: 'Appears only in 1 Cor 12:9, 28, 30; denotes actual cures/remedies produced rather than an institutional office.' },
      { greek: 'πνεύματι', transliteration: 'pneumati', english: 'Spirit', strongs: 'G4151', parsing: 'Noun · Dat Neut Sg', note: 'The single Spirit animating diverse ministries in the assembly.' },
    ],
  },
  {
    id: '1co-12-11',
    bookId: '1CO',
    chapter: 12,
    verse: 11,
    reference: '1 Corinthians 12:11',
    topic: 'Bouletai (Grammatical Voice & Intent — bouletai.htm)',
    greek: 'πάντα δὲ ταῦτα ἐνεργεῖ τὸ ἓν καὶ τὸ αὐτὸ πνεῦμα, διαιροῦν ἰδίᾳ ἑκάστῳ καθὼς βούλεται.',
    transliteration: 'panta de tauta energei to hen kai to auto pneuma, diairoun idia hekastō kathōs bouletai.',
    ghtRendering: 'And all these-things works-in the one and the same Spirit, dividing-apart privately to-each-one just-as it-is-intended / wills.',
    conventionalNote: 'Bouletai (G1014) is present middle/passive; paired with 1 Cor 12:31 and 14:1 ("be eagerly desiring"), it addresses purposeful distribution rather than discouraging believers from seeking usefulness.',
    tokens: [
      { greek: 'ἐνεργεῖ', transliteration: 'energei', english: 'works-in / energizes', strongs: 'G1754', parsing: 'Verb · Pres Act Ind 3Sg', note: 'Active ongoing operation of God’s Spirit across the body.' },
      { greek: 'διαιροῦν', transliteration: 'diairoun', english: 'dividing-apart', strongs: 'G1244', parsing: 'Participle · Pres Act Nom Neut Sg', note: 'Neuter participle agreeing with neuter pneuma (Spirit).' },
      { greek: 'βούλεται', transliteration: 'bouletai', english: 'wills / is-intended', strongs: 'G1014', parsing: 'Verb · Pres Mid/Pass Ind 3Sg', note: 'Deliberate intention/purpose; studied in detail in bouletai.htm.' },
    ],
  },
  {
    id: '1co-13-8',
    bookId: '1CO',
    chapter: 13,
    verse: 8,
    reference: '1 Corinthians 13:8',
    topic: 'Katargeō ("Rendered Idle / Unemployed" — katargeo.htm)',
    greek: 'ἡ ἀγάπη οὐδέποτε πίπτει· εἴτε δὲ προφητεῖαι, καταργηθήσονται· εἴτε γλῶσσαι, παύσονται· εἴτε γνῶσις, καταργηθήσεται.',
    transliteration: 'hē agapē oudepote piptei; eite de prophēteiai, katargēthēsontai; eite glōssai, pausontai; eite gnōsis, katargēthēsetai.',
    ghtRendering: 'The love never falls; but whether prophecies, they-will-be-rendered-idle; whether tongues, they-will-cease-of-themselves; whether knowledge, it-will-be-rendered-idle.',
    conventionalNote: 'Katargeō (kata + argos) literally means "to render idle, inactive, or unemployed"—pointing forward to verse 12 ("face to face"), when partial knowledge gives way to full sight.',
    tokens: [
      { greek: 'προφητεῖαι', transliteration: 'prophēteiai', english: 'prophecies', strongs: 'G4394', parsing: 'Noun · Nom Fem Pl', note: 'Spoken forth-telling of God’s message in the present age.' },
      { greek: 'καταργηθήσονται', transliteration: 'katargēthēsontai', english: 'will-be-rendered-idle', strongs: 'G2673', parsing: 'Verb · Fut Pass Ind 3Pl', note: 'Passive voice of katargeō: put out of employment once the complete arrives (v. 10).' },
      { greek: 'παύσονται', transliteration: 'pausontai', english: 'will-cease', strongs: 'G3973', parsing: 'Verb · Fut Mid Ind 3Pl', note: 'Middle voice of pauō ("stop/pause"); distinct verb from katargeō.' },
      { greek: 'γνῶσις', transliteration: 'gnōsis', english: 'knowledge', strongs: 'G1108', parsing: 'Noun · Nom Fem Sg', note: 'Partial knowledge rendered obsolete when believers see Christ face to face.' },
    ],
  },
  // 2 CORINTHIANS
  {
    id: '2co-5-17',
    bookId: '2CO',
    chapter: 5,
    verse: 17,
    reference: '2 Corinthians 5:17',
    topic: 'New Creation in Christ',
    greek: 'ὥστε εἴ τις ἐν Χριστῷ, καινὴ κτίσις· τὰ ἀρχαῖα παρῆλθεν, ἰδοὺ γέγονεν καινά.',
    transliteration: 'hōste ei tis en Christō, kainē ktisis; ta archaia parēlthen, idou gegonen kaina.',
    ghtRendering: 'So-that if anyone [is] in Christ, [there is] a new creation; the ancient-things passed-away, behold have-become new-things.',
    conventionalNote: 'Gegonen is a Greek perfect tense—the new state has come into existence and abides.',
    variantNote: 'Byzantine manuscripts add "all things" (ta panta) after "have become new"; Alexandrian manuscripts read simply "behold, new things have come."',
    tokens: [
      { greek: 'καινή', transliteration: 'kainē', english: 'new [in quality]', strongs: 'G2537', parsing: 'Adj · Nom Fem Sg', note: 'Kainos signifies qualitatively new, distinct from neos (recent in time).' },
      { greek: 'κτίσις', transliteration: 'ktisis', english: 'creation', strongs: 'G2937', parsing: 'Noun · Nom Fem Sg', note: 'Act or product of divine creation.' },
      { greek: 'γέγονεν', transliteration: 'gegonen', english: 'have-become', strongs: 'G1096', parsing: 'Verb · Perf Act Ind 3Sg', note: 'Perfect tense expressing an accomplished transformation with lasting effect.', variant: true },
    ],
  },
  // GALATIANS
  {
    id: 'gal-2-16',
    bookId: 'GAL',
    chapter: 2,
    verse: 16,
    reference: 'Galatians 2:16',
    topic: 'Declared Righteous Through Faith',
    greek: 'εἰδότες δὲ ὅτι οὐ δικαιοῦται ἄνθρωπος ἐξ ἔργων νόμου ἐὰν μὴ διὰ πίστεως Ἰησοῦ Χριστοῦ.',
    transliteration: 'eidotes de hoti ou dikaioutai anthrōpos ex ergōn nomou ean mē dia pisteōs Iēsou Christou.',
    ghtRendering: 'And knowing that is-not-declared-righteous a man out-of works of law, except through faithfulness/faith of Jesus Christ.',
    conventionalNote: 'Notice the sharp prepositional contrast between ἐκ ("out of" works) and διά ("through" faith).',
    tokens: [
      { greek: 'δικαιοῦται', transliteration: 'dikaioutai', english: 'is-declared-righteous', strongs: 'G1344', parsing: 'Verb · Pres Pass Ind 3Sg', note: 'Forensic declaration of right standing before God.' },
      { greek: 'ἐξ ἔργων', transliteration: 'ex ergōn', english: 'out-of works', strongs: 'G2041', parsing: 'Prep + Gen Neut Pl', note: 'Works of law cannot serve as the source of justification.' },
      { greek: 'διὰ πίστεως', transliteration: 'dia pisteōs', english: 'through faith', strongs: 'G4102', parsing: 'Prep + Gen Fem Sg', note: 'Instrumental means by which righteousness is received.' },
    ],
  },
  // EPHESIANS (Flagship GHT study passages)
  {
    id: 'eph-2-8-9',
    bookId: 'EPH',
    chapter: 2,
    verse: 8,
    reference: 'Ephesians 2:8–9',
    topic: 'Grace, Faith & Grammatical Gender (Touto)',
    greek: 'τῇ γὰρ χάριτί ἐστε σεσωσμένοι διὰ πίστεως· καὶ τοῦτο οὐκ ἐξ ὑμῶν, θεοῦ τὸ δῶρον· οὐκ ἐξ ἔργων, ἵνα μή τις καυχήσηται.',
    transliteration: 'tē gar chariti este sesōsmenoi dia pisteōs; kai touto ouk ex hymōn, theou to dōron; ouk ex ergōn, hina mē tis kauchēsētai.',
    ghtRendering: 'For by the grace you are ones-having-been-saved through faith; and this [neuter: salvation-by-grace-through-faith] is not out of you, of God the gift; not out of works, in order that no one should boast.',
    conventionalNote: 'Standard English leaves "that" ambiguous, allowing readers to misread feminine "faith" (pistis) as the antecedent of neuter "this" (touto).',
    tokens: [
      { greek: 'χάριτι', transliteration: 'chariti', english: 'grace', strongs: 'G5485', parsing: 'Noun · Dat Fem Sg', note: 'Feminine noun: unmerited favor and kindness of God.' },
      { greek: 'σεσωσμένοι', transliteration: 'sesōsmenoi', english: 'ones-having-been-saved', strongs: 'G4982', parsing: 'Participle · Perf Pass Nom Masc Pl', note: 'Periphrastic perfect passive: completed rescue with continuing saved state.' },
      { greek: 'πίστεως', transliteration: 'pisteōs', english: 'faith', strongs: 'G4102', parsing: 'Noun · Gen Fem Sg', note: 'Feminine noun; instrumental channel ("through"), distinct from source.' },
      { greek: 'τοῦτο', transliteration: 'touto', english: 'this [neuter]', strongs: 'G3778', parsing: 'Pronoun · Dem Nom Neut Sg', note: 'Neuter singular cannot grammatically point solely to feminine faith; refers to the entire clause of salvation.' },
      { greek: 'δῶρον', transliteration: 'dōron', english: 'gift', strongs: 'G1435', parsing: 'Noun · Nom Neut Sg', note: 'Salvation by grace is God’s unearned gift, excluding boasting.' },
    ],
  },
  {
    id: 'eph-4-11',
    bookId: 'EPH',
    chapter: 4,
    verse: 11,
    reference: 'Ephesians 4:11',
    topic: 'Assembly Functions & Gifted Servants',
    greek: 'καὶ αὐτὸς ἔδωκεν τοὺς μὲν ἀποστόλους, τοὺς δὲ προφήτας, τοὺς δὲ εὐαγγελιστάς, τοὺς δὲ ποιμένας καὶ διδασκάλους.',
    transliteration: 'kai autos edōken tous men apostolous, tous de prophētas, tous de euangelistas, tous de poimenas kai didaskalous.',
    ghtRendering: 'And He Himself gave the ones indeed [as] sent-out-ones, and the ones [as] forth-speakers, and the ones [as] good-news-proclaimers, and the ones [as] shepherds and teachers.',
    conventionalNote: 'One shared definite article (tous) joins shepherds (poimenas) and teachers (didaskalous) as functional servants equipping the whole assembly.',
    tokens: [
      { greek: 'ἀποστόλους', transliteration: 'apostolous', english: 'sent-out-ones', strongs: 'G652', parsing: 'Noun · Acc Masc Pl', note: 'Literally commissioned messengers sent on mission.' },
      { greek: 'προφήτας', transliteration: 'prophētas', english: 'forth-speakers', strongs: 'G4396', parsing: 'Noun · Acc Masc Pl', note: 'Speakers of God’s revealed message to build up the assembly.' },
      { greek: 'εὐαγγελιστάς', transliteration: 'euangelistas', english: 'good-news-proclaimers', strongs: 'G2099', parsing: 'Noun · Acc Masc Pl', note: 'Heralds of the gospel message.' },
      { greek: 'ποιμένας', transliteration: 'poimenas', english: 'shepherds', strongs: 'G4166', parsing: 'Noun · Acc Masc Pl', note: 'Literally flock-tenders ("pastor" is merely Latin for shepherd), paired with teachers under one article.' },
      { greek: 'διδασκάλους', transliteration: 'didaskalous', english: 'teachers', strongs: 'G1320', parsing: 'Noun · Acc Masc Pl', note: 'Instructors grounding believers in Scripture.' },
    ],
  },
  // PHILIPPIANS
  {
    id: 'php-2-5',
    bookId: 'PHP',
    chapter: 2,
    verse: 5,
    reference: 'Philippians 2:5',
    topic: 'The Mindset of Christ Jesus',
    greek: 'τοῦτο φρονεῖτε ἐν ὑμῖν ὃ καὶ ἐν Χριστῷ Ἰησοῦ.',
    transliteration: 'touto phroneite en hymin ho kai en Christō Iēsou.',
    ghtRendering: 'This be-thinking-as-a-mindset among you which [was] also in Christ Jesus.',
    conventionalNote: 'Phroneō goes deeper than isolated thoughts—it denotes an intentional disposition and orientation of the will.',
    tokens: [
      { greek: 'φρονεῖτε', transliteration: 'phroneite', english: 'be-thinking-as-a-mindset', strongs: 'G5426', parsing: 'Verb · Pres Act Impv 2Pl', note: 'Present active imperative calling for ongoing Christlike humility.' },
      { greek: 'ἐν ὑμῖν', transliteration: 'en hymin', english: 'among you', strongs: 'G1722', parsing: 'Prep + Dat 2Pl', note: 'Applies relationally within the gathered assembly.' },
    ],
  },
  // COLOSSIANS
  {
    id: 'col-1-16',
    bookId: 'COL',
    chapter: 1,
    verse: 16,
    reference: 'Colossians 1:16',
    topic: 'Christ as Designer & Sustainer of Creation',
    greek: 'ὅτι ἐν αὐτῷ ἐκτίσθη τὰ πάντα ἐν τοῖς οὐρανοῖς καὶ ἐπὶ τῆς γῆς... τὰ πάντα δι’ αὐτοῦ καὶ εἰς αὐτὸν ἔκτισται.',
    transliteration: 'hoti en autō ektisthē ta panta en tois ouranois kai epi tēs gēs... ta panta di’ autou kai eis auton ektistai.',
    ghtRendering: 'Because in Him were-created the all-things in the heavens and upon the earth... the all-things through Him and toward Him stand-created.',
    conventionalNote: 'Shifts from aorist (ektisthē, historic act of creation) to perfect passive (ektistai, continuing state of created dependence on Christ).',
    tokens: [
      { greek: 'ἐκτίσθη', transliteration: 'ektisthē', english: 'were-created', strongs: 'G2936', parsing: 'Verb · Aor Pass Ind 3Sg', note: 'Aorist points to the definite creation event.' },
      { greek: 'εἰς αὐτόν', transliteration: 'eis auton', english: 'toward Him', strongs: 'G1519', parsing: 'Prep + Acc Masc Sg', note: 'Creation exists for the Designer’s own purpose and intent.' },
      { greek: 'ἔκτισται', transliteration: 'ektistai', english: 'stand-created', strongs: 'G2936', parsing: 'Verb · Perf Pass Ind 3Sg', note: 'Perfect passive highlights enduring status as His handiwork.' },
    ],
  },
  // 1 THESSALONIANS
  {
    id: '1th-5-21',
    bookId: '1TH',
    chapter: 5,
    verse: 21,
    reference: '1 Thessalonians 5:21',
    topic: 'Testing Everything Against Truth',
    greek: 'πάντα δὲ δοκιμάζετε, τὸ καλὸν κατέχετε.',
    transliteration: 'panta de dokimazete, to kalon katechete.',
    ghtRendering: 'And all-things be-testing-to-prove, the good hold-fast.',
    conventionalNote: 'Dokimazō is the metallurgist’s verb for assaying metal to verify genuineness—a core theme across Garth’s critiques.',
    tokens: [
      { greek: 'δοκιμάζετε', transliteration: 'dokimazete', english: 'be-testing-to-prove', strongs: 'G1381', parsing: 'Verb · Pres Act Impv 2Pl', note: 'Examine critically before accepting any teaching or claim.' },
      { greek: 'κατέχετε', transliteration: 'katechete', english: 'hold-fast', strongs: 'G2722', parsing: 'Verb · Pres Act Impv 2Pl', note: 'Retain firmly whatever survives rigorous testing.' },
    ],
  },
  // 2 THESSALONIANS
  {
    id: '2th-2-15',
    bookId: '2TH',
    chapter: 2,
    verse: 15,
    reference: '2 Thessalonians 2:15',
    topic: 'Standing Firm in Apostolic Teaching',
    greek: 'ἄρα οὖν, ἀδελφοί, στήκετε, καὶ κρατεῖτε τὰς παραδόσεις ἃς ἐδιδάχθητε εἴτε διὰ λόγου εἴτε δι’ ἐπιστολῆς ἡμῶν.',
    transliteration: 'ara oun, adelphoi, stēkete, kai krateite tas paradoseis has edidachthēte eite dia logou eite di’ epistolēs hēmōn.',
    ghtRendering: 'So then, brothers, be-standing-firm, and be-holding-fast the handed-down-teachings which you were-taught whether through word or through letter of us.',
    conventionalNote: 'Paradosis ("that which is handed over") here specifically specifies apostolic word and written epistle—not later human church customs.',
    tokens: [
      { greek: 'στήκετε', transliteration: 'stēkete', english: 'be-standing-firm', strongs: 'G4739', parsing: 'Verb · Pres Act Impv 2Pl', note: 'Steadfast refusal to be shaken by rumor or speculation.' },
      { greek: 'παραδόσεις', transliteration: 'paradoseis', english: 'handed-down-teachings', strongs: 'G3862', parsing: 'Noun · Acc Fem Pl', note: 'Explicitly bounded here by Paul’s spoken and written instruction.' },
    ],
  },
  // 1 TIMOTHY
  {
    id: '1ti-2-4',
    bookId: '1TI',
    chapter: 2,
    verse: 4,
    reference: '1 Timothy 2:4',
    topic: 'God’s Desire That All Be Saved',
    greek: 'ὃς πάντας ἀνθρώπους θέλει σωθῆναι καὶ εἰς ἐπίγνωσιν ἀληθείας ἐλθεῖν.',
    transliteration: 'hos pantas anthrōpous thelei sōthēnai kai eis epignōsin alētheias elthein.',
    ghtRendering: 'Who all men desires to-be-saved and into full-knowledge of truth to-come.',
    conventionalNote: 'Directly challenges deterministic double-predestination claims by stating God’s plain desire (thelō) for all humanity.',
    tokens: [
      { greek: 'πάντας ἀνθρώπους', transliteration: 'pantas anthrōpous', english: 'all men', strongs: 'G3956', parsing: 'Acc Masc Pl Phrase', note: 'Plain universal scope matching the prayer command of verses 1–2.' },
      { greek: 'θέλει', transliteration: 'thelei', english: 'desires / wills', strongs: 'G2309', parsing: 'Verb · Pres Act Ind 3Sg', note: 'Genuine divine desire that does not override human free agency.' },
      { greek: 'ἐπίγνωσιν', transliteration: 'epignōsin', english: 'full-knowledge', strongs: 'G1922', parsing: 'Noun · Acc Fem Sg', note: 'Intensified compound noun indicating clear, experiential recognition of truth.' },
    ],
  },
  // 2 TIMOTHY
  {
    id: '2ti-3-16',
    bookId: '2TI',
    chapter: 3,
    verse: 16,
    reference: '2 Timothy 3:16',
    topic: 'God-Breathed Scripture & Sufficiency',
    greek: 'πᾶσα γραφὴ θεόπνευστος καὶ ὠφέλιμος πρὸς διδασκαλίαν, πρὸς ἐλεγμόν, πρὸς ἐπανόρθωσιν, πρὸς παιδείαν τὴν ἐν δικαιοσύνῃ.',
    transliteration: 'pasa graphē theopneustos kai ōphelimos pros didaskalian, pros elegmon, pros epanorthōsin, pros paideian tēn en dikaiosynē.',
    ghtRendering: 'All Scripture [is] God-breathed and profitable toward teaching, toward reproof, toward setting-upright-again, toward training the-one in righteousness.',
    conventionalNote: 'Epanorthōsis ("straightening up again") directly undergirds Garth’s critique of secular psychotherapy and inner-healing substitutes.',
    tokens: [
      { greek: 'θεόπνευστος', transliteration: 'theopneustos', english: 'God-breathed', strongs: 'G2315', parsing: 'Adj · Nom Fem Sg', note: 'Compound of theos (God) + pneō (to breathe)—breathed out by God.' },
      { greek: 'ἐπανόρθωσιν', transliteration: 'epanorthōsin', english: 'setting-upright-again', strongs: 'G1882', parsing: 'Noun · Acc Fem Sg', note: 'Restoration to right alignment via Scripture itself.' },
    ],
  },
  // TITUS
  {
    id: 'tit-2-11',
    bookId: 'TIT',
    chapter: 2,
    verse: 11,
    reference: 'Titus 2:11',
    topic: 'Saving Grace Appeared to All People',
    greek: 'ἐπεφάνη γὰρ ἡ χάρις τοῦ θεοῦ σωτήριος πᾶσιν ἀνθρώποις.',
    transliteration: 'epephanē gar hē charis tou theou sōtērios pasin anthrōpois.',
    ghtRendering: 'For appeared the grace of God bringing-salvation to-all men.',
    conventionalNote: 'Grace is not merely passive pardon; verse 12 immediately notes that this grace trains (paideuousa) believers to live uprightly.',
    tokens: [
      { greek: 'ἐπεφάνη', transliteration: 'epephanē', english: 'appeared', strongs: 'G2014', parsing: 'Verb · Aor Pass Ind 3Sg', note: 'Publicly shone forth in Christ’s incarnation and work.' },
      { greek: 'σωτήριος', transliteration: 'sōtērios', english: 'bringing-salvation', strongs: 'G4992', parsing: 'Adj · Nom Fem Sg', note: 'Salvation-bringing grace extended universally ("to all men").' },
    ],
  },
  // PHILEMON
  {
    id: 'phm-1-14',
    bookId: 'PHM',
    chapter: 1,
    verse: 14,
    reference: 'Philemon 1:14',
    topic: 'Voluntary Goodness Over Compulsion',
    greek: 'χωρὶς δὲ τῆς σῆς γνώμης οὐδὲν ἠθέλησα ποιῆσαι, ἵνα μὴ ὡς κατὰ ἀνάγκην τὸ ἀγαθόν σου ᾖ ἀλλὰ κατὰ ἑκούσιον.',
    transliteration: 'chōris de tēs sēs gnōmēs ouden ēthelēsa poiēsai, hina mē hōs kata anankēn to agathon sou ē alla kata hekousion.',
    ghtRendering: 'And apart-from your judgment nothing I desired to-do, in-order-that not as according-to compulsion your good should-be, but according-to voluntary-choice.',
    conventionalNote: 'Illustrates the biblical value of uncoerced, voluntary moral response (kata hekousion) rather than forced compliance.',
    tokens: [
      { greek: 'ἀνάγκην', transliteration: 'anankēn', english: 'compulsion', strongs: 'G318', parsing: 'Noun · Acc Fem Sg', note: 'Coerced necessity devoid of willing consent.' },
      { greek: 'ἑκούσιον', transliteration: 'hekousion', english: 'voluntary-choice', strongs: 'G1595', parsing: 'Adj · Acc Neut Sg', note: 'Freely willed goodness from the heart.' },
    ],
  },
  // HEBREWS
  {
    id: 'heb-11-1',
    bookId: 'HEB',
    chapter: 11,
    verse: 1,
    reference: 'Hebrews 11:1',
    topic: 'Biblical Definition of Faith (Pistis)',
    greek: 'ἔστιν δὲ πίστις ἐλπιζομένων ὑπόστασις, πραγμάτων ἔλεγχος οὐ βλεπομένων.',
    transliteration: 'estin de pistis elpizomenōn hypostasis, pragmatōn elenchos ou blepomenōn.',
    ghtRendering: 'Now faith is of-things-being-hoped-for a standing-under-foundation, of-realities a proving-evidence not being-seen.',
    conventionalNote: 'Hypostasis ("foundation/substance") and elenchos ("proof/conviction") show biblical faith is grounded reality, never blind wishful thinking.',
    tokens: [
      { greek: 'πίστις', transliteration: 'pistis', english: 'faith / trust', strongs: 'G4102', parsing: 'Noun · Nom Fem Sg', note: 'Confident trust resting upon God’s demonstrated character and word.' },
      { greek: 'ὑπόστασις', transliteration: 'hypostasis', english: 'standing-under-foundation', strongs: 'G5287', parsing: 'Noun · Nom Fem Sg', note: 'Literally "standing under"—solid assurance or title-deed foundation.' },
      { greek: 'ἔλεγχος', transliteration: 'elenchos', english: 'proving-evidence', strongs: 'G1650', parsing: 'Noun · Nom Masc Sg', note: 'Convincing proof or demonstration of unseen realities.' },
    ],
  },
  {
    id: 'heb-13-17',
    bookId: 'HEB',
    chapter: 13,
    verse: 17,
    reference: 'Hebrews 13:17',
    topic: 'Persuasion vs. "Ecclesiastical Authority" (ecclesiastical_authority.htm)',
    greek: 'Πείθεσθε τοῖς ἡγουμένοις ὑμῶν καὶ ὑπείκετε· αὐτοὶ γὰρ ἀγρυπνοῦσιν ὑπὲρ τῶν ψυχῶν ὑμῶν ὡς λόγον ἀποδώσοντες.',
    transliteration: 'Peithesthe tois hēgoumenois hymōn kai hypeikete; autoi gar agrypnousin hyper tōn psychōn hymōn hōs logon apodōsontes.',
    ghtRendering: 'Be-persuaded by the-ones leading you and be-yielding-way; for they themselves keep-watch-sleeplessly on-behalf-of your souls as ones-about-to-render an account.',
    conventionalNote: 'Standard translations ("obey your leaders and submit") obscure peithō ("be persuaded," not hypakouō "obey") and hēgeomai ("ones going before as guides," never institutional rulers).',
    tokens: [
      { greek: 'Πείθεσθε', transliteration: 'Peithesthe', english: 'be-persuaded', strongs: 'G3982', parsing: 'Verb · Pres Mid/Pass Impv 2Pl', note: 'Passive/middle of peithō ("win over by persuasion")—distinct from hypakouō (command-obedience).' },
      { greek: 'ἡγουμένοις', transliteration: 'hēgoumenois', english: 'ones-leading / guiding', strongs: 'G2233', parsing: 'Participle · Pres Mid/Pass Dat Masc Pl', note: 'Functional participle for mature believers leading by example and teaching, not a clerical title.' },
      { greek: 'ὑπείκετε', transliteration: 'hypeikete', english: 'be-yielding-way', strongs: 'G5226', parsing: 'Verb · Pres Act Impv 2Pl', note: 'Only NT occurrence: yielding/giving way gracefully rather than resisting godly counsel.' },
      { greek: 'ἀγρυπνοῦσιν', transliteration: 'agrypnousin', english: 'keep-watch-sleeplessly', strongs: 'G69', parsing: 'Verb · Pres Act Ind 3Pl', note: 'Watchful shepherdly care, contrasted with lording over the flock (1 Pet 5:3).' },
    ],
  },
  // JAMES
  {
    id: 'jas-2-17',
    bookId: 'JAS',
    chapter: 2,
    verse: 17,
    reference: 'James 2:17',
    topic: 'Living Faith Versus Dead Assent',
    greek: 'οὕτως καὶ ἡ πίστις, ἐὰν μὴ ἔχῃ ἔργα, νεκρά ἐστιν καθ’ ἑαυτήν.',
    transliteration: 'houtōs kai hē pistis, ean mē echē erga, nekra estin kath’ heautēn.',
    ghtRendering: 'In-this-way also the faith, if it should not be-having works, dead it-is by itself.',
    conventionalNote: 'Aligns cleanly with Ephesians 2:8–10: works do not earn salvation, yet genuine trust naturally bears visible obedience.',
    tokens: [
      { greek: 'πίστις', transliteration: 'pistis', english: 'faith', strongs: 'G4102', parsing: 'Noun · Nom Fem Sg', note: 'Merely verbal claim of belief without active obedience.' },
      { greek: 'νεκρά', transliteration: 'nekra', english: 'dead', strongs: 'G3498', parsing: 'Adj · Nom Fem Sg', note: 'Lifeless and inoperative when divorced from faithful action.' },
    ],
  },
  // 1 PETER
  {
    id: '1pe-5-2',
    bookId: '1PE',
    chapter: 5,
    verse: 2,
    reference: '1 Peter 5:2',
    topic: 'Shepherding Voluntarily, Not Lording Over',
    greek: 'ποιμάνατε τὸ ἐν ὑμῖν ποίμνιον τοῦ θεοῦ, μὴ ἀναγκαστῶς ἀλλὰ ἑκουσίως κατὰ θεόν.',
    transliteration: 'poimanate to en hymin poimnion tou theou, mē anankastōs alla hekousiōs kata theon.',
    ghtRendering: 'Shepherd the among you flock of God, not under-compulsion but voluntarily according-to God.',
    conventionalNote: 'Peter addresses fellow elders (presbyteroi), urging humble shepherding rather than hierarchical domination (verse 3).',
    variantNote: 'Many manuscripts include the participle episkopountes ("exercising oversight") after "flock of God"; a few early witnesses omit it.',
    tokens: [
      { greek: 'ποιμάνατε', transliteration: 'poimanate', english: 'shepherd', strongs: 'G4165', parsing: 'Verb · Aor Act Impv 2Pl', note: 'Active care and feeding of the flock belonging to God, not to a cleric.', variant: true },
      { greek: 'ἑκουσίως', transliteration: 'hekousiōs', english: 'voluntarily', strongs: 'G1596', parsing: 'Adverb', note: 'Willingly and eagerly, not for dishonest gain.' },
    ],
  },
  // 2 PETER
  {
    id: '2pe-3-9',
    bookId: '2PE',
    chapter: 3,
    verse: 9,
    reference: '2 Peter 3:9',
    topic: 'God’s Patience Toward Repentance',
    greek: 'ἀλλὰ μακροθυμεῖ εἰς ὑμᾶς, μὴ βουλόμενός τινας ἀπολέσθαι ἀλλὰ πάντας εἰς μετάνοιαν χωρῆσαι.',
    transliteration: 'alla makrothymei eis hymas, mē boulomenos tinas apolesthai alla pantas eis metanoian chōrēsai.',
    ghtRendering: 'But He is-long-tempered toward you, not wishing any to-perish, but all into change-of-mind to-make-room-and-come.',
    conventionalNote: 'Uses boulomai ("deliberate wish/intent") to affirm God does not decree anyone to perish, desiring all to reach repentance.',
    tokens: [
      { greek: 'μακροθυμεῖ', transliteration: 'makrothymei', english: 'is-long-tempered', strongs: 'G3114', parsing: 'Verb · Pres Act Ind 3Sg', note: 'Makros (long) + thymos (temper/passion)—patient restraint.' },
      { greek: 'βουλόμενος', transliteration: 'boulomenos', english: 'wishing / intending', strongs: 'G1014', parsing: 'Participle · Pres Mid/Pass Nom Masc Sg', note: 'Deliberate, settled preference of God.' },
      { greek: 'μετάνοιαν', transliteration: 'metanoian', english: 'change-of-mind', strongs: 'G3341', parsing: 'Noun · Acc Fem Sg', note: 'Repentance toward God.' },
    ],
  },
  // 1 JOHN
  {
    id: '1jn-1-9',
    bookId: '1JN',
    chapter: 1,
    verse: 9,
    reference: '1 John 1:9',
    topic: 'Confession (Homologeō) & Forgiveness',
    greek: 'ἐὰν ὁμολογῶμεν τὰς ἁμαρτίας ἡμῶν, πιστός ἐστιν καὶ δίκαιος ἵνα ἀφῇ ἡμῖν τὰς ἁμαρτίας καὶ καθαρίσῃ ἡμᾶς ἀπὸ πάσης ἀδικίας.',
    transliteration: 'ean homologōmen tas hamartias hēmōn, pistos estin kai dikaios hina aphē hēmin tas hamartias kai katharisē hēmas apo pasēs adikias.',
    ghtRendering: 'If we should-be-saying-the-same-thing-about our sins, faithful He is and righteous in-order-that He may-send-away for us the sins and may-cleanse us from all unrighteousness.',
    conventionalNote: 'Homologeō literally means "to say the same word" (agreeing with God’s verdict on sin), and aphiēmi means "to release/send away."',
    tokens: [
      { greek: 'ὁμολογῶμεν', transliteration: 'homologōmen', english: 'we should-be-saying-the-same-thing', strongs: 'G3670', parsing: 'Verb · Pres Act Subj 1Pl', note: 'Homos (same) + legō (speak)—honest agreement with God.' },
      { greek: 'ἀφῇ', transliteration: 'aphē', english: 'may-send-away / forgive', strongs: 'G863', parsing: 'Verb · Aor Act Subj 3Sg', note: 'Complete release and dismissal of guilt.' },
      { greek: 'καθαρίσῃ', transliteration: 'katharisē', english: 'may-cleanse', strongs: 'G2511', parsing: 'Verb · Aor Act Subj 3Sg', note: 'Thorough moral cleansing from all unrighteousness.' },
    ],
  },
  // 2 JOHN
  {
    id: '2jn-1-6',
    bookId: '2JN',
    chapter: 1,
    verse: 6,
    reference: '2 John 1:6',
    topic: 'Biblical Definition of Love',
    greek: 'καὶ αὕτη ἐστὶν ἡ ἀγάπη, ἵνα περιπατῶμεν κατὰ τὰς ἐντολὰς αὐτοῦ.',
    transliteration: 'kai hautē estin hē agapē, hina peripatōmen kata tas entolas autou.',
    ghtRendering: 'And this is the love, in-order-that we should-be-walking according-to the commandments of Him.',
    conventionalNote: 'Defines agapē concretely as walking in obedience to God’s commands rather than mere sentiment.',
    tokens: [
      { greek: 'ἀγάπη', transliteration: 'agapē', english: 'love', strongs: 'G26', parsing: 'Noun · Nom Fem Sg', note: 'Covenantal, obedient devotion demonstrated in action.' },
      { greek: 'περιπατῶμεν', transliteration: 'peripatōmen', english: 'we should-be-walking', strongs: 'G4043', parsing: 'Verb · Pres Act Subj 1Pl', note: 'Hebrews-idiom metaphor for daily conduct and pattern of life.' },
    ],
  },
  // 3 JOHN
  {
    id: '3jn-1-4',
    bookId: '3JN',
    chapter: 1,
    verse: 4,
    reference: '3 John 1:4',
    topic: 'Walking in the Truth',
    greek: 'μειζοτέραν τούτων οὐκ ἔχω χαράν, ἵνα ἀκούω τὰ ἐμὰ τέκνα ἐν τῇ ἀληθείᾳ περιπατοῦντα.',
    transliteration: 'meizoteran toutōn ouk echō charan, hina akouō ta ema tekna en tē alētheia peripatounta.',
    ghtRendering: 'Greater than-these I have no joy, than that I should-be-hearing my children in the truth walking.',
    conventionalNote: 'Uses a rare double comparative (meizoteran, "greater-er") to express John’s deep pastoral joy.',
    tokens: [
      { greek: 'μειζοτέραν', transliteration: 'meizoteran', english: 'greater [emphatic]', strongs: 'G3186', parsing: 'Adj · Comp Acc Fem Sg', note: 'Emphatic double comparative highlighting supreme joy.' },
      { greek: 'περιπατοῦντα', transliteration: 'peripatounta', english: 'walking', strongs: 'G4043', parsing: 'Participle · Pres Act Acc Neut Pl', note: 'Present participle indicating steady daily faithfulness.' },
    ],
  },
  // JUDE
  {
    id: 'jud-1-3',
    bookId: 'JUD',
    chapter: 1,
    verse: 3,
    reference: 'Jude 1:3',
    topic: 'The Faith Once-For-All Delivered',
    greek: 'παρακαλῶν ἐπαγωνίζεσθαι τῇ ἅπαξ παραδοθείσῃ τοῖς ἁγίοις πίστει.',
    transliteration: 'parakalōn epagōnizesthai tē hapax paradotheisē tois hagiois pistei.',
    ghtRendering: 'Exhorting to-be-contending-earnestly for the once-for-all having-been-handed-over to the saints faith.',
    conventionalNote: 'Hapax ("once for all") rules out new extra-biblical revelations or modern therapeutic "truths" claiming apostolic authority.',
    tokens: [
      { greek: 'ἐπαγωνίζεσθαι', transliteration: 'epagōnizesthai', english: 'to-be-contending-earnestly', strongs: 'G1864', parsing: 'Verb · Pres Mid/Pass Inf', note: 'Intensive athletic metaphor: striving vigilantly to guard truth.' },
      { greek: 'ἅπαξ', transliteration: 'hapax', english: 'once-for-all', strongs: 'G530', parsing: 'Adverb', note: 'Delivered completely once, requiring no modern additions.' },
    ],
  },
  // REVELATION
  {
    id: 'rev-1-1',
    bookId: 'REV',
    chapter: 1,
    verse: 1,
    reference: 'Revelation 1:1',
    topic: 'The Unveiling (Apokalypsis) of Jesus Christ',
    greek: 'Ἀποκάλυψις Ἰησοῦ Χριστοῦ ἣν ἔδωκεν αὐτῷ ὁ θεὸς δεῖξαι τοῖς δούλοις αὐτοῦ ἃ δεῖ γενέσθαι ἐν τάχει.',
    transliteration: 'Apokalypsis Iēsou Christou hēn edōken autō ho theos deixai tois doulois autou ha dei genesthai en tachei.',
    ghtRendering: 'An unveiling of Jesus Christ, which gave to Him God to-show to the bond-servants of Him things-which it-is-necessary to-come-to-pass in swiftness.',
    conventionalNote: 'Apokalypsis literally means "uncovering / unveiling"—not mysterious concealment—and doulois means bond-servants.',
    tokens: [
      { greek: 'Ἀποκάλυψις', transliteration: 'Apokalypsis', english: 'unveiling', strongs: 'G602', parsing: 'Noun · Nom Fem Sg', note: 'Apo (away) + kalyptō (cover)—removing the veil to make clear.' },
      { greek: 'δούλοις', transliteration: 'doulois', english: 'bond-servants', strongs: 'G1401', parsing: 'Noun · Dat Masc Pl', note: 'Devoted servants belonging wholly to their Lord.' },
      { greek: 'ἐν τάχει', transliteration: 'en tachei', english: 'in swiftness / soon', strongs: 'G5034', parsing: 'Prep + Dat Neut Sg', note: 'Indicates rapid unfolding once events commence.' },
    ],
  },
];

export const BUILTIN_GHT_VERSES: GhtVerse[] = RAW_BUILTIN_GHT_VERSES.map((verse) => ({
  ...verse,
  standardEnglish: verse.standardEnglish ?? STANDARD_ENGLISH_BY_VERSE_ID[verse.id],
}));
