// Auto-generated verbatim public-domain archive catalog from https://www.wiebefamily.org/interest.htm
// Full verbatim article documents are lazy-loaded from /articles/<id>.json for optimal Core Web Vitals.

export type WritingCategory =
  | 'Translations & Greek'
  | 'Theology & Scripture'
  | 'Critiques & Apologetics'
  | 'Science, Audio & Civic';

export type ArchiveEra =
  | 'GHT & Overview'
  | 'Pre-2010'
  | 'Post-2010'
  | 'Topical & Technical'
  | 'Events & Audio';

export interface GhtStudyLink {
  bookId: string;
  chapter?: number;
  query?: string;
  label: string;
}

export interface CatalogArticle {
  id: string;
  accession: string;
  legacyFile: string;
  title: string;
  era: ArchiveEra;
  category: WritingCategory;
  updatedNote: string;
  wordCount: number;
  readTime: string;
  license: string;
  summary: string;
  sourceUrl: string;
  featured?: boolean;
  ghtStudyLink?: GhtStudyLink;
}

export interface VideoTeachingItem {
  index: number;
  title: string;
  url: string;
  duration: string;
  note: string;
  spanishUrl?: string;
}

export interface ExtraStudyFile {
  filename: string;
  title: string;
  url: string;
  kind: 'PDF' | 'Chart';
}

export const OFFICIAL_GHT_LINKS = [
  {
    "title": "Video explaining the GHT",
    "url": "https://www.youtube.com/watch?v=2vpVyui5g-c"
  },
  {
    "title": "Nathan's GHT Study Tool",
    "url": "https://ghukek.com/ght-i.html"
  },
  {
    "title": "Nathan's GHT Study Tool video tutorials",
    "url": "https://www.youtube.com/playlist?list=PL7QiqIl3Qy8ivF2sALVY3Acs-esSwELxL"
  },
  {
    "title": "Hardcopy GHT (paperback and hardcover) on Amazon",
    "url": "https://www.amazon.com/dp/B0GFX7BBNT"
  },
  {
    "title": "PDF of hardcopy GHT",
    "url": "https://www.ghukek.com/GHT.pdf"
  },
  {
    "title": "Hardcopy (paperback) reverse interlinear (English/Greek/parsing/Strong's) on Amazon",
    "url": "https://www.amazon.com/dp/B0GJRVNW7L"
  },
  {
    "title": "PDF of hardcopy reverse interlinear",
    "url": "https://www.ghukek.com/GHT-RevInt.pdf"
  }
] as const;

export const EXTRA_STUDY_FILES: ExtraStudyFile[] = [
  {
    "filename": "Isa_53-5_stripe.pdf",
    "title": "Is it \"stripe\" or \"stripes\" in Isa 53:5?",
    "url": "/downloads/Isa_53-5_stripe.pdf",
    "kind": "PDF"
  },
  {
    "filename": "GreekAlphabet_edited.png",
    "title": "Greek alphabet",
    "url": "/media/GreekAlphabet_edited.png",
    "kind": "Chart"
  }
];

export const FULL_WRITINGS_CATALOG: CatalogArticle[] = [
  {
    "id": "ght-new-testament",
    "accession": "WFA-01",
    "legacyFile": "GHT.htm",
    "title": "Garth's Hyper-literal Translation (GHT)",
    "era": "GHT & Overview",
    "category": "Translations & Greek",
    "updatedNote": "GHT & Overview",
    "wordCount": 166252,
    "readTime": "756 min read",
    "license": "Public Domain",
    "summary": "I grant this work to the public domain. Note: This is a new work (mid-August 2024 to late December 2025) and will be subject to occasional editing and improvement. Last updated: (your local time) Acknowledgments:…",
    "sourceUrl": "https://www.wiebefamily.org/GHT.htm",
    "featured": true,
    "ghtStudyLink": {
      "bookId": "EPH",
      "label": "Open 27-Book GHT Study Reader"
    }
  },
  {
    "id": "articles",
    "accession": "WFA-02",
    "legacyFile": "articles.htm",
    "title": "A message about my articles below",
    "era": "GHT & Overview",
    "category": "Theology & Scripture",
    "updatedNote": "GHT & Overview",
    "wordCount": 1300,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Dec. 2017; additional Smith reference May 2018, Stagg reference Nov. 2018, Conrad reference Dec. 2018, video added and last edit Jan 2019)",
    "sourceUrl": "https://www.wiebefamily.org/articles.htm",
    "featured": false
  },
  {
    "id": "bad-news-good-news",
    "accession": "WFA-03",
    "legacyFile": "no-nons.htm",
    "title": "No-nonsense Christianity: The bad news and the good news",
    "era": "Pre-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Pre-2010",
    "wordCount": 1015,
    "readTime": "5 min read",
    "license": "Public Domain",
    "summary": "God created the universe and everything in it. If you do not yet accept this, see https://www.wiebefamily.org/e.htm for reasons why you should.",
    "sourceUrl": "https://www.wiebefamily.org/no-nons.htm",
    "featured": true,
    "ghtStudyLink": {
      "bookId": "COL",
      "label": "Inspect Colossians 1:16 in GHT Reader"
    }
  },
  {
    "id": "behead",
    "accession": "WFA-04",
    "legacyFile": "behead.htm",
    "title": "No-nonsense Christianity: How to get your head chopped off",
    "era": "Pre-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Pre-2010",
    "wordCount": 588,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "(A parody on a Dallas Theological Seminary tract entitled \"How to have a happy and meaningful life\")",
    "sourceUrl": "https://www.wiebefamily.org/behead.htm",
    "featured": false
  },
  {
    "id": "creation-vs-evolution",
    "accession": "WFA-05",
    "legacyFile": "e.htm",
    "title": "Creation vs. Evolution",
    "era": "Pre-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "1997",
    "wordCount": 22473,
    "readTime": "102 min read",
    "license": "Public Domain",
    "summary": "The following is an organized presentation on the creation vs. evolution controversy. This is the fourth revision of a set of essays which I had originally submitted in note 840 of the now-archived Christian_V5…",
    "sourceUrl": "https://www.wiebefamily.org/e.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "COL",
      "label": "Inspect Colossians 1:16 in GHT Reader"
    }
  },
  {
    "id": "candle",
    "accession": "WFA-06",
    "legacyFile": "candle.txt",
    "title": "The Parable of the Candle",
    "era": "Pre-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "Pre-2010",
    "wordCount": 545,
    "readTime": "2 min read",
    "license": "Public Domain",
    "summary": "Then Lucy said, \"I know how we can find out how long it's been since he left! Look, the candle has been burning since he lit it and has a significant amount of wax that's melted and dripped down. If we figure out…",
    "sourceUrl": "https://www.wiebefamily.org/candle.txt",
    "featured": false
  },
  {
    "id": "sixdays",
    "accession": "WFA-07",
    "legacyFile": "sixdays.htm",
    "title": "How long is 6 days?",
    "era": "Pre-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "Pre-2010",
    "wordCount": 1420,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "I want to say at the onset of this essay that I believe that the creation of the heavens and the earth took 6 days. Do you also believe that's how long it took?",
    "sourceUrl": "https://www.wiebefamily.org/sixdays.htm",
    "featured": false
  },
  {
    "id": "id",
    "accession": "WFA-08",
    "legacyFile": "id.htm",
    "title": "A disclaimer regarding the \"Intelligent Design\" movement",
    "era": "Pre-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Pre-2010",
    "wordCount": 775,
    "readTime": "4 min read",
    "license": "Public Domain",
    "summary": "I feel compelled to make a statement about the \"Intelligent Design\" movement as it exists today, as of this writing (1/1/2006).",
    "sourceUrl": "https://www.wiebefamily.org/id.htm",
    "featured": false
  },
  {
    "id": "d",
    "accession": "WFA-09",
    "legacyFile": "d.htm",
    "title": "Scripture collection defending the deity of Jesus Christ",
    "era": "Pre-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Pre-2010",
    "wordCount": 5168,
    "readTime": "23 min read",
    "license": "Public Domain",
    "summary": "------ Notes on the Deity of Jesus Christ ------ ------ Garth D. Wiebe, 1985, uploaded 1997 ----- (HTML formatted Sep 2020)",
    "sourceUrl": "https://www.wiebefamily.org/d.htm",
    "featured": false
  },
  {
    "id": "hs",
    "accession": "WFA-10",
    "legacyFile": "hs.htm",
    "title": "Scripture collection defending the deity and personhood of the Holy Spirit",
    "era": "Pre-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Pre-2010",
    "wordCount": 925,
    "readTime": "4 min read",
    "license": "Public Domain",
    "summary": "-- The Deity and personality of the Holy Spirit -- ------ Garth D. Wiebe, 1985, uploaded 1997 ------- (HTML formatted Sep 2020)",
    "sourceUrl": "https://www.wiebefamily.org/hs.htm",
    "featured": false
  },
  {
    "id": "school",
    "accession": "WFA-11",
    "legacyFile": "school.htm",
    "title": "Home schooling is the right choice",
    "era": "Pre-2010",
    "category": "Translations & Greek",
    "updatedNote": "Pre-2010",
    "wordCount": 2703,
    "readTime": "12 min read",
    "license": "Public Domain",
    "summary": "Origin: This text is extracted from an original entry in an online, employee interest forum that I contributed to at the former Digital Equipment Corporation (August 16, 1993, Note 236.0-4, Christian_V7). It was…",
    "sourceUrl": "https://www.wiebefamily.org/school.htm",
    "featured": false
  },
  {
    "id": "things",
    "accession": "WFA-12",
    "legacyFile": "things.htm",
    "title": "Our guidelines for things (in)appropriate for our children",
    "era": "Pre-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "Pre-2010",
    "wordCount": 1610,
    "readTime": "7 min read",
    "license": "Public Domain",
    "summary": "We wish to thank you for all the support and encouragement that you have given us and our children. We see our children as a gift from God, and parenting as an awesome responsibility before God, a task we undertake…",
    "sourceUrl": "https://www.wiebefamily.org/things.htm",
    "featured": false
  },
  {
    "id": "revolt",
    "accession": "WFA-13",
    "legacyFile": "revolt.htm",
    "title": "A speech against \"Christian\" American Patriotism",
    "era": "Pre-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Pre-2010",
    "wordCount": 4829,
    "readTime": "22 min read",
    "license": "Public Domain",
    "summary": "(Originally posted July 4, 1999, \"men not created equal\" removed 8/29/2016, \"hell\" ref. future tense 9/3/2016)",
    "sourceUrl": "https://www.wiebefamily.org/revolt.htm",
    "featured": false
  },
  {
    "id": "baptizo",
    "accession": "WFA-14",
    "legacyFile": "baptizo.txt",
    "title": "Water baptism is not necessary for salvation (old 1995 article)",
    "era": "Pre-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Pre-2010",
    "wordCount": 5078,
    "readTime": "23 min read",
    "license": "Public Domain",
    "summary": "The following are a series of essays that I posted on Aug. 9, 1995 in Note 756.31-44 of \"Christian_V7,\" an online employee interest form hosted at the former Digital Equipment Corporation, then uploaded to the web in…",
    "sourceUrl": "https://www.wiebefamily.org/baptizo.txt",
    "featured": false
  },
  {
    "id": "religious-terms",
    "accession": "WFA-15",
    "legacyFile": "religious_terms.htm",
    "title": "List of religious terms that shouldn't be religious",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "updated 7/21/2025",
    "wordCount": 4422,
    "readTime": "20 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Aug 2014, last updated Dec 2015, \"Lord\" added Jan 2020, \"fasting\" added March 2022, \"disciple\" added July 2022, \"saint\" and \"priest\" added August 2024, \"blasphemy/blaspheme\" added Sept. 2024,…",
    "sourceUrl": "https://www.wiebefamily.org/religious_terms.htm",
    "featured": false
  },
  {
    "id": "forgiveness",
    "accession": "WFA-16",
    "legacyFile": "forgiveness.htm",
    "title": "What is \"forgiveness\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 794,
    "readTime": "4 min read",
    "license": "Public Domain",
    "summary": "Click here to download or watch video on Vimeo instead of YouTube",
    "sourceUrl": "https://www.wiebefamily.org/forgiveness.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "1JN",
      "query": "G863",
      "label": "Inspect 1 John 1:9 (aphiēmi G863) in GHT Reader"
    }
  },
  {
    "id": "repentance",
    "accession": "WFA-17",
    "legacyFile": "repentance.htm",
    "title": "What is \"repentance\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "Post-2010",
    "wordCount": 7700,
    "readTime": "35 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, December 2014, \"immersion-effect (βαπτισ-μα)\" edits May 2015, last paragraph Aug. 2015, video included Dec. 2016, fixed bad statement about only being guilty of unbelief - Thanks Olya and Eric,…",
    "sourceUrl": "https://www.wiebefamily.org/repentance.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "MRK",
      "query": "G3340",
      "label": "Inspect Mark 1:15 (metanoeō G3340) in GHT Reader"
    }
  },
  {
    "id": "acts-2-38-baptism",
    "accession": "WFA-18",
    "legacyFile": "Acts_2-38_baptism.htm",
    "title": "Acts 2:38 \"baptism\" analysis",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "updated 4/29/2025",
    "wordCount": 4953,
    "readTime": "23 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Jan 2014, second paragraph added April 2015, png updated, other minor edits, multiple times in May 2015, Mark 7:4 and Luke 11:38 explicitly quoted, and Acts 19 example added May 2017, video added Aug…",
    "sourceUrl": "https://www.wiebefamily.org/Acts_2-38_baptism.htm",
    "featured": false
  },
  {
    "id": "1-peter-3-21-baptism",
    "accession": "WFA-19",
    "legacyFile": "1_Peter_3-21_baptism.htm",
    "title": "1 Peter 3:21 \"baptism\" analysis",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "updated 3/11/2026",
    "wordCount": 1374,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, originally written Jan 2013, original web post Jan 2014, improved May 2015, Apr 2016, video added Aug 2017, some minor edits Mar 2026) (Also see Acts 2:38 \"baptism\" analysis)",
    "sourceUrl": "https://www.wiebefamily.org/1_Peter_3-21_baptism.htm",
    "featured": false
  },
  {
    "id": "baptism-responsibility",
    "accession": "WFA-20",
    "legacyFile": "baptism_responsibility.htm",
    "title": "\"Discipler's Baptism\"",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 1570,
    "readTime": "7 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, March 2015, substantial edits/additions/clarifications May 2015, example added May 2019 -Thanks, Olya)",
    "sourceUrl": "https://www.wiebefamily.org/baptism_responsibility.htm",
    "featured": false
  },
  {
    "id": "water-baptism-importance",
    "accession": "WFA-21",
    "legacyFile": "water_baptism_importance.htm",
    "title": "Is water baptism important?",
    "era": "Post-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "Post-2010",
    "wordCount": 1281,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "Click here to download or watch video on Vimeo instead of YouTube",
    "sourceUrl": "https://www.wiebefamily.org/water_baptism_importance.htm",
    "featured": false
  },
  {
    "id": "salvation",
    "accession": "WFA-22",
    "legacyFile": "salvation.htm",
    "title": "What is \"salvation\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 3830,
    "readTime": "17 min read",
    "license": "Public Domain",
    "summary": "Click here to download or watch video on Vimeo instead of YouTube",
    "sourceUrl": "https://www.wiebefamily.org/salvation.htm",
    "featured": false
  },
  {
    "id": "gospel",
    "accession": "WFA-23",
    "legacyFile": "gospel.htm",
    "title": "What is \"The Gospel\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 3844,
    "readTime": "17 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Feb. 2018, add. re. woman anointing Jesus and \"The Gospels\" Mar 2018)",
    "sourceUrl": "https://www.wiebefamily.org/gospel.htm",
    "featured": false
  },
  {
    "id": "half-gospel",
    "accession": "WFA-24",
    "legacyFile": "half-gospel.htm",
    "title": "The half-gospel of popular evangelicalism",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Post-2010",
    "wordCount": 1709,
    "readTime": "8 min read",
    "license": "Public Domain",
    "summary": "The English word \"gospel\" (from the Old English word \"gōd\"+\"spel\" = \"good+news\") is translated from the Greek word ευαγγελιον (\"eu-aggelion\"), literally meaning \"well-message,\" transliterated into English ev-angel,…",
    "sourceUrl": "https://www.wiebefamily.org/half-gospel.htm",
    "featured": false
  },
  {
    "id": "cv-vs-psa",
    "accession": "WFA-25",
    "legacyFile": "CV_vs_PSA.htm",
    "title": "\"Christus Victor\" vs. \"Penal Substitutionary Atonement\"",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Post-2010",
    "wordCount": 4923,
    "readTime": "22 min read",
    "license": "Public Domain",
    "summary": "Although perhaps a bit of an oversimplification, \"Christus Victor\" is a doctrine that focuses, often exclusively, on the victory that Christ achieved over the devil on our behalf. \"Penal Substitutionary Atonement\" is…",
    "sourceUrl": "https://www.wiebefamily.org/CV_vs_PSA.htm",
    "featured": false
  },
  {
    "id": "biblical-vocabulary-church-worship",
    "accession": "WFA-26",
    "legacyFile": "church.htm",
    "title": "What is \"church\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "updated 8/24/2026",
    "wordCount": 9029,
    "readTime": "41 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Sep 2012, major reformat June 2017; additional points about εκκλησια in the Septuagint, and a few other edits, Oct 2019; correction to 4th-century history explanation, Feb 2020; κυριακή = modern…",
    "sourceUrl": "https://www.wiebefamily.org/church.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "MAT",
      "query": "G1577",
      "label": "Inspect Matt 16:18 (ekklēsia G1577) in GHT Reader"
    }
  },
  {
    "id": "ecclesiastical-authority",
    "accession": "WFA-27",
    "legacyFile": "ecclesiastical_authority.htm",
    "title": "Heb 13:17 and \"ecclesiastical authority\"",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "updated 10/29/2025",
    "wordCount": 1369,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Sep 2012, last edited Nov. 2015, extracted/edited Aug. 2015, paragraph about middle/passive dilemma and video added Aug. 2018, additional update Oct. 2025)",
    "sourceUrl": "https://www.wiebefamily.org/ecclesiastical_authority.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "HEB",
      "query": "G3982",
      "label": "Inspect Heb 13:17 (peithō G3982) in GHT Reader"
    }
  },
  {
    "id": "apostle",
    "accession": "WFA-28",
    "legacyFile": "apostle.htm",
    "title": "What is an \"apostle\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 1595,
    "readTime": "7 min read",
    "license": "Public Domain",
    "summary": "Click here to download or watch video on Vimeo instead of YouTube",
    "sourceUrl": "https://www.wiebefamily.org/apostle.htm",
    "featured": false
  },
  {
    "id": "pastor",
    "accession": "WFA-29",
    "legacyFile": "pastor.htm",
    "title": "What is a \"pastor\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 1182,
    "readTime": "5 min read",
    "license": "Public Domain",
    "summary": "Click here to download or watch video on Vimeo instead of YouTube",
    "sourceUrl": "https://www.wiebefamily.org/pastor.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "EPH",
      "query": "G4166",
      "label": "Inspect Eph 4:11 (poimēn G4166) in GHT Reader"
    }
  },
  {
    "id": "lists",
    "accession": "WFA-30",
    "legacyFile": "lists.htm",
    "title": "Gift/office/n-fold-ministry lists",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "updated 3/21/2022",
    "wordCount": 1316,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Oct 2015, updated Aug 2016, added table Jan 2018, added video Aug 2018, Eph 4:11 edit Mar 2022)",
    "sourceUrl": "https://www.wiebefamily.org/lists.htm",
    "featured": false
  },
  {
    "id": "ephesians-4-11-ministry",
    "accession": "WFA-31",
    "legacyFile": "n-fold.htm",
    "title": "Eph 4:11 \"five-fold\" or \"four-fold\"",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "new 3/21/2022",
    "wordCount": 600,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "You may have heard the challenge that Eph 4:11 actually calls out a \"four-fold\" ministry, combining the \"pastors and teachers\" into one category, instead of \"five-fold.\"",
    "sourceUrl": "https://www.wiebefamily.org/n-fold.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "EPH",
      "query": "G4166",
      "label": "Inspect Eph 4:11 in GHT Reader"
    }
  },
  {
    "id": "spiritual-gifts",
    "accession": "WFA-32",
    "legacyFile": "spiritual_gifts.htm",
    "title": "\"Gifts of the Spirit\": Literally not even in the Bible",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "updated 1/24/2023",
    "wordCount": 8326,
    "readTime": "38 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, originally posted Feb. 2012, major reformat Jul. 2017)",
    "sourceUrl": "https://www.wiebefamily.org/spiritual_gifts.htm",
    "featured": false
  },
  {
    "id": "iama-1cor-12",
    "accession": "WFA-33",
    "legacyFile": "iama.htm",
    "title": "1 Cor 12:9,28,30 \"Grace-effects of cure-effects\"",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 1969,
    "readTime": "9 min read",
    "license": "Public Domain",
    "summary": "The Koine Greek word ιαμα (Strong's G2386, \"iama\") only occurs three times in the New Testament, all three in 1 Cor 12, inflected as genitive (possessive) case, plural number, ιαματων (\"iamaton\").",
    "sourceUrl": "https://www.wiebefamily.org/iama.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "1CO",
      "query": "G2386",
      "label": "Inspect 1 Cor 12:9 (iama G2386) in GHT Reader"
    }
  },
  {
    "id": "bouletai-1cor-12",
    "accession": "WFA-34",
    "legacyFile": "bouletai.htm",
    "title": "1 Cor 12:11 - \"gifts\" \"divided\" according to His will, or as intended?",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "updated 12/30/2025",
    "wordCount": 454,
    "readTime": "2 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, extracted and posted separately July 2016, originally written 9/15/2014, added paragraph about paired genders December 2025)",
    "sourceUrl": "https://www.wiebefamily.org/bouletai.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "1CO",
      "query": "G1014",
      "label": "Inspect 1 Cor 12:11 (bouletai G1014) in GHT Reader"
    }
  },
  {
    "id": "katargeo-1cor-13",
    "accession": "WFA-35",
    "legacyFile": "katargeo.htm",
    "title": "1 Cor 13:8-12 - \"gifts\" pass away when you grow up!",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 805,
    "readTime": "4 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, extracted and posted separately July 2016, originally written 12/9/2014, 4/14/2015, 1/6/2015, 2/12/2015)",
    "sourceUrl": "https://www.wiebefamily.org/katargeo.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "1CO",
      "query": "G2673",
      "label": "Inspect 1 Cor 13:8 (katargeō G2673) in GHT Reader"
    }
  },
  {
    "id": "worship",
    "accession": "WFA-36",
    "legacyFile": "worship.htm",
    "title": "What is \"worship,\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "updated 2/6/2025",
    "wordCount": 2914,
    "readTime": "13 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, December 2014, λειτουργια and δουλεια references added April 2015, σεβομαι added Dec. 2016, slight refinement to literal translation of John 4:23-24 made April 2018, video added and a few changes…",
    "sourceUrl": "https://www.wiebefamily.org/worship.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "JHN",
      "query": "G4352",
      "label": "Inspect John 4:24 (proskyneō G4352) in GHT Reader"
    }
  },
  {
    "id": "fellowship",
    "accession": "WFA-37",
    "legacyFile": "fellowship.htm",
    "title": "What is \"fellowship,\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 637,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "Click here to download or watch video on Vimeo instead of YouTube",
    "sourceUrl": "https://www.wiebefamily.org/fellowship.htm",
    "featured": false
  },
  {
    "id": "ministry",
    "accession": "WFA-38",
    "legacyFile": "ministry.htm",
    "title": "What is \"ministry,\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 570,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "Click here to download or watch video on Vimeo instead of YouTube",
    "sourceUrl": "https://www.wiebefamily.org/ministry.htm",
    "featured": false
  },
  {
    "id": "love",
    "accession": "WFA-39",
    "legacyFile": "love.htm",
    "title": "What is \"love\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 1196,
    "readTime": "5 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Mar 2018 -- thanks to Marie Gonzper for the idea and helpful input)",
    "sourceUrl": "https://www.wiebefamily.org/love.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "2JN",
      "query": "G26",
      "label": "Inspect 2 John 1:6 (agapē G26) in GHT Reader"
    }
  },
  {
    "id": "marriage-and-divorce",
    "accession": "WFA-40",
    "legacyFile": "marriage.htm",
    "title": "What is \"marriage\" and \"divorce,\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "updated 11/18/2024",
    "wordCount": 13805,
    "readTime": "63 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, December 2014, edited April 2015, May 2015, videos, more edits, two new sections, \"What about the children?\" and \"Unforgiveness,\" added September 2017, few additions to \"Unforgiveness\" section added…",
    "sourceUrl": "https://www.wiebefamily.org/marriage.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "MAT",
      "query": "G630",
      "label": "Inspect Matt 19:9 (apolyō G630) in GHT Reader"
    }
  },
  {
    "id": "tithe-fulfilled",
    "accession": "WFA-41",
    "legacyFile": "tithe_fulfilled.htm",
    "title": "Tithe fulfilled: Heb 7:9-10",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 1913,
    "readTime": "9 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, January 2017, last edited and video added August 2017)",
    "sourceUrl": "https://www.wiebefamily.org/tithe_fulfilled.htm",
    "featured": false
  },
  {
    "id": "prayer",
    "accession": "WFA-42",
    "legacyFile": "prayer.htm",
    "title": "What is \"prayer\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "updated 6/1/2025",
    "wordCount": 4921,
    "readTime": "22 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, May 2012, updated and reformatted July 2017, additional \"deponency\" comments/references May 2018, some Elijah \"like us\" edits Nov 2019, edits/corrections in Lord's Prayer Mar 2020, edited/modified…",
    "sourceUrl": "https://www.wiebefamily.org/prayer.htm",
    "featured": false
  },
  {
    "id": "pray-without-ceasing",
    "accession": "WFA-43",
    "legacyFile": "pray_without_ceasing.htm",
    "title": "1 Thess 5:17 - How is \"pray without ceasing\" possible?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 553,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, originally written March 2015, updated July 2017, some very minor edits January 2020)",
    "sourceUrl": "https://www.wiebefamily.org/pray_without_ceasing.htm",
    "featured": false
  },
  {
    "id": "prayer-requests",
    "accession": "WFA-44",
    "legacyFile": "prayer_requests.htm",
    "title": "Regarding \"prayer requests\" to heal the sick (also the \"prayer of agreement\")",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 2905,
    "readTime": "13 min read",
    "license": "Public Domain",
    "summary": "[Note: If you are reading my articles, you are not likely to be a newbie. If you are clueless about the goodness of God, about his provision for healing and health, perhaps even about the forgiveness of sins, then my…",
    "sourceUrl": "https://www.wiebefamily.org/prayer_requests.htm",
    "featured": false
  },
  {
    "id": "distance-prayers",
    "accession": "WFA-45",
    "legacyFile": "distance_prayers.htm",
    "title": "Regarding distance prayers",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 693,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "Well, of course it does. Based on the centurion's faith, his servant was healed at a distance in Matt 8:5-13 and Luke 7:1-10. Based on the faith of the Syrophoenician woman, her daughter was delivered at a distance…",
    "sourceUrl": "https://www.wiebefamily.org/distance_prayers.htm",
    "featured": false
  },
  {
    "id": "rhema-vs-logos",
    "accession": "WFA-46",
    "legacyFile": "rhema_vs_logos.htm",
    "title": "\"Rhema\" vs. \"Logos\"",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "new 10/2/2025",
    "wordCount": 821,
    "readTime": "4 min read",
    "license": "Public Domain",
    "summary": "There are some doctrines in some circles spiritualizing the difference between what they call a \"rhema\" word and a \"logos\" word. For example, some would say that \"rhema\" is a special divine impartation or directive…",
    "sourceUrl": "https://www.wiebefamily.org/rhema_vs_logos.htm",
    "featured": false
  },
  {
    "id": "fasting",
    "accession": "WFA-47",
    "legacyFile": "fasting.htm",
    "title": "What is \"fasting\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "updated 4/25/2026",
    "wordCount": 2306,
    "readTime": "10 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, March 2022; expanded Matt 6:16-17, April 2026)",
    "sourceUrl": "https://www.wiebefamily.org/fasting.htm",
    "featured": false
  },
  {
    "id": "faith",
    "accession": "WFA-48",
    "legacyFile": "faith.htm",
    "title": "What is \"faith\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 3450,
    "readTime": "16 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Feb. 2018, \"practice-effects\" with -μα morpheme and a few surrounding minor edits Nov 2024) - This supersedes my previous article, Faith formulas (March 2015)",
    "sourceUrl": "https://www.wiebefamily.org/faith.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "HEB",
      "query": "G4102",
      "label": "Inspect Heb 11:1 (pistis G4102) in GHT Reader"
    }
  },
  {
    "id": "faith-vs-works",
    "accession": "WFA-49",
    "legacyFile": "faith_vs_works.htm",
    "title": "Faith vs. Works",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 1245,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "Note: This is a 2015 re-write of a previous website post, No-nonsense Christianity: Faith vs. Works, which originated from Note 574.303 of the Christian_V6 forum at the former Digital Equipment Corporation, posted on…",
    "sourceUrl": "https://www.wiebefamily.org/faith_vs_works.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "JAS",
      "query": "G4102",
      "label": "Inspect James 2:17 in GHT Reader"
    }
  },
  {
    "id": "doubt",
    "accession": "WFA-50",
    "legacyFile": "doubt.htm",
    "title": "What is \"doubt\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 2059,
    "readTime": "9 min read",
    "license": "Public Domain",
    "summary": "In English, the word \"doubt\" means to be uncertain or unsure about something, skeptical about, consider questionable or unlikely, distrust, not be sure, to lack confidence in.",
    "sourceUrl": "https://www.wiebefamily.org/doubt.htm",
    "featured": false
  },
  {
    "id": "faith-cometh-by-hearing",
    "accession": "WFA-51",
    "legacyFile": "faith_cometh_by_hearing.htm",
    "title": "\"Faith cometh by hearing\"? Romans 10:16-17 as one sentence",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 814,
    "readTime": "4 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, March 2015, αρα translation edit in keeping the consequent in apodosis, February 2020)",
    "sourceUrl": "https://www.wiebefamily.org/faith_cometh_by_hearing.htm",
    "featured": false
  },
  {
    "id": "unprofitable",
    "accession": "WFA-52",
    "legacyFile": "unprofitable.htm",
    "title": "Luke 17 \"unprofitable servants\"",
    "era": "Post-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "Post-2010",
    "wordCount": 1299,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "I carefully re-translated this very literally (making it a bit awkward in English), to make sure there is no ambiguity:",
    "sourceUrl": "https://www.wiebefamily.org/unprofitable.htm",
    "featured": false
  },
  {
    "id": "cast-out-laborers",
    "accession": "WFA-53",
    "legacyFile": "cast_out_laborers.htm",
    "title": "Beg God to \"send out laborers\"?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "updated 10/24/2024",
    "wordCount": 469,
    "readTime": "2 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, 8/23/2023, note about St. Jerome, Erasmus, et al. 10/24/2024)",
    "sourceUrl": "https://www.wiebefamily.org/cast_out_laborers.htm",
    "featured": false
  },
  {
    "id": "furnace",
    "accession": "WFA-54",
    "legacyFile": "furnace.htm",
    "title": "The fiery furnace: \"and if he doesn't rescue us...\"?",
    "era": "Post-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "updated 11/21/2025",
    "wordCount": 755,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, May 2024, added verse 16, June 2024, added Isa 43:2 reference November 2025 - thanks, Nathan)",
    "sourceUrl": "https://www.wiebefamily.org/furnace.htm",
    "featured": false
  },
  {
    "id": "1-peter-2-sins-vs-healing",
    "accession": "WFA-55",
    "legacyFile": "1_Peter_2_sins_vs_healing.htm",
    "title": "1 Peter 2:24 \"sins\" vs. \"healing\"",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "updated 11/11/2025",
    "wordCount": 665,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Jan 2015, edited Nov 2025 to change \"slave\" references)",
    "sourceUrl": "https://www.wiebefamily.org/1_Peter_2_sins_vs_healing.htm",
    "featured": false
  },
  {
    "id": "we-are-aorist-healed",
    "accession": "WFA-56",
    "legacyFile": "we_are_aorist_healed.htm",
    "title": "1 Peter 2:24 = \"fact,\" not past tense!",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 1253,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Jan 2015, added additional \"'Aorist'...\" paragraph May 2015)",
    "sourceUrl": "https://www.wiebefamily.org/we_are_aorist_healed.htm",
    "featured": false
  },
  {
    "id": "thorn",
    "accession": "WFA-57",
    "legacyFile": "thorn.htm",
    "title": "Paul's \"thorn\": What does \"in the flesh\" mean?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 4579,
    "readTime": "21 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, May 2012, reformatted and updated Feb. 2016; additional αρκει and αγγελος σαταν comments May 2017; video and other edits 7/18/2017; acknowledge textual variant αγγελος σατανα 7/26/2017; Acts 16:16-18…",
    "sourceUrl": "https://www.wiebefamily.org/thorn.htm",
    "featured": false
  },
  {
    "id": "large-letters",
    "accession": "WFA-58",
    "legacyFile": "large_letters.htm",
    "title": "Paul's \"large letters\"",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "updated 8/14/2025",
    "wordCount": 4970,
    "readTime": "23 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, excerpt from Encouragement to dig: Koine Greek, originally written March 2015, video included Dec. 2016, πηλικοις definition explanation paragraph improved Aug. 2025)",
    "sourceUrl": "https://www.wiebefamily.org/large_letters.htm",
    "featured": false
  },
  {
    "id": "1-john-1-9-analysis",
    "accession": "WFA-59",
    "legacyFile": "1-John_1-9_analysis.htm",
    "title": "1 John 1:9 analysis (If you confess sins, then you will be forgiven?)",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Post-2010",
    "wordCount": 1447,
    "readTime": "7 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, posted Jan. 2015, edited/updated Dec. 2015)",
    "sourceUrl": "https://www.wiebefamily.org/1-John_1-9_analysis.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "1JN",
      "query": "G3670",
      "label": "Inspect 1 John 1:9 (homologeō G3670) in GHT Reader"
    }
  },
  {
    "id": "sin-that-leads-to-death",
    "accession": "WFA-60",
    "legacyFile": "sin_that_leads_to_death.htm",
    "title": "1 John 5:16-17 - \"sin that leads to death\"",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 1490,
    "readTime": "7 min read",
    "license": "Public Domain",
    "summary": "First, some background. This is the classic proof-text for the concept of \"venial\" vs. \"mortal\" sins in the Roman Catholic Church. A \"venial\" sin is said to be minor, such that it will not cause you to go to hell if…",
    "sourceUrl": "https://www.wiebefamily.org/sin_that_leads_to_death.htm",
    "featured": false
  },
  {
    "id": "sin-missing-the-mark",
    "accession": "WFA-61",
    "legacyFile": "sin_missing_the_mark.htm",
    "title": "Is sin \"missing the mark\"?",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "updated 11/22/2024",
    "wordCount": 734,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, July 2018, comment about the Greek word for \"miss the mark\" added Nov. 2024)",
    "sourceUrl": "https://www.wiebefamily.org/sin_missing_the_mark.htm",
    "featured": false
  },
  {
    "id": "sinners-or-saints",
    "accession": "WFA-62",
    "legacyFile": "sinners_or_saints.htm",
    "title": "Are we \"sinners\" or \"saints\"?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 887,
    "readTime": "4 min read",
    "license": "Public Domain",
    "summary": "Click here to download or watch video on Vimeo instead of YouTube",
    "sourceUrl": "https://www.wiebefamily.org/sinners_or_saints.htm",
    "featured": false
  },
  {
    "id": "original-sin",
    "accession": "WFA-63",
    "legacyFile": "original_sin.htm",
    "title": "What is \"original sin\" and the \"sin nature\" according to the scriptures?",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Post-2010",
    "wordCount": 1913,
    "readTime": "9 min read",
    "license": "Public Domain",
    "summary": "Click here to download or watch video on Vimeo instead of YouTube",
    "sourceUrl": "https://www.wiebefamily.org/original_sin.htm",
    "featured": false
  },
  {
    "id": "heb-6-apostasy",
    "accession": "WFA-64",
    "legacyFile": "Heb_6_apostasy.htm",
    "title": "Hebrews 6:4-6 - point of no return?",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Post-2010",
    "wordCount": 1141,
    "readTime": "5 min read",
    "license": "Public Domain",
    "summary": "It seems that Hebrews 6:4-6 is every so often flung about as a curse by those who want to worry about committing some \"unforgivable sin\" of falling away to the point that they can never be brought back.",
    "sourceUrl": "https://www.wiebefamily.org/Heb_6_apostasy.htm",
    "featured": false
  },
  {
    "id": "communion-curse",
    "accession": "WFA-65",
    "legacyFile": "communion_curse.htm",
    "title": "1 Cor 11:27-34 \"communion curse\"?",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Post-2010",
    "wordCount": 1817,
    "readTime": "8 min read",
    "license": "Public Domain",
    "summary": "1 Cor 11:27-34 is a bit awkward to translate into the English. Unfortunately, this passage, especially as rendered in English, has been misunderstood in a number of ways.",
    "sourceUrl": "https://www.wiebefamily.org/communion_curse.htm",
    "featured": false
  },
  {
    "id": "death-of-herod",
    "accession": "WFA-66",
    "legacyFile": "death_of_herod.htm",
    "title": "Herod's death by worms, also Ananias and Sapphira",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "updated 6/19/2024",
    "wordCount": 866,
    "readTime": "4 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, March 2015, Ananias and Sapphira update June 2024)",
    "sourceUrl": "https://www.wiebefamily.org/death_of_herod.htm",
    "featured": false
  },
  {
    "id": "man-born-blind",
    "accession": "WFA-67",
    "legacyFile": "man_born_blind.htm",
    "title": "Man born blind in John 9:3",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "new 5/7/2020",
    "wordCount": 1281,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "In John 9:3 we have the account of the man blind from birth who was healed by Jesus. Most English translations are quite sloppy, if not biased, such that you would think that the blindness was meant for God's glory,…",
    "sourceUrl": "https://www.wiebefamily.org/man_born_blind.htm",
    "featured": false
  },
  {
    "id": "epaphroditus",
    "accession": "WFA-68",
    "legacyFile": "Epaphroditus.htm",
    "title": "Epaphroditus sick (Phil 2:26)?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "new 9/21/2020",
    "wordCount": 544,
    "readTime": "2 min read",
    "license": "Public Domain",
    "summary": "Was Epaphroditus sent off sick by the apostle Paul in Phil 2:26, implying no one could heal him?",
    "sourceUrl": "https://www.wiebefamily.org/Epaphroditus.htm",
    "featured": false
  },
  {
    "id": "baptism-for-the-dead",
    "accession": "WFA-69",
    "legacyFile": "baptism_for_the_dead.htm",
    "title": "1 Cor 15:29 \"baptism for the dead\"?",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 548,
    "readTime": "2 min read",
    "license": "Public Domain",
    "summary": "Oh my! Should we all go to the Mormon church to figure that one out? We'll start baptizing people on behalf of people who have died, you know, \"proxy baptisms\" for the benefit of dead people!",
    "sourceUrl": "https://www.wiebefamily.org/baptism_for_the_dead.htm",
    "featured": false
  },
  {
    "id": "the-tongues",
    "accession": "WFA-70",
    "legacyFile": "the_tongues.htm",
    "title": "1 Cor 14:22 \"the tongues\" and 1 Cor 14:23",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 1916,
    "readTime": "9 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, December 2016, expanded just a little bit more near the end of the article, March 2021)",
    "sourceUrl": "https://www.wiebefamily.org/the_tongues.htm",
    "featured": false
  },
  {
    "id": "jesus-and-nicodemus",
    "accession": "WFA-71",
    "legacyFile": "Jesus_and_Nicodemus.htm",
    "title": "John 3:1-15, color coded",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Post-2010",
    "wordCount": 677,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "Here is John 3:1-15, re-translating much more literally, highlighting the actual words in the original text that are repeated between Nicodemus and Jesus in the dialog, showing how closely the actual terminology in…",
    "sourceUrl": "https://www.wiebefamily.org/Jesus_and_Nicodemus.htm",
    "featured": false
  },
  {
    "id": "john-1-1",
    "accession": "WFA-72",
    "legacyFile": "John_1_1.htm",
    "title": "John 1:1 is never translated properly",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "new 2/8/2024",
    "wordCount": 652,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "Here's how to translate the last clause of John 1:1 properly:",
    "sourceUrl": "https://www.wiebefamily.org/John_1_1.htm",
    "featured": false
  },
  {
    "id": "john-1-1-17",
    "accession": "WFA-73",
    "legacyFile": "John_1_1-17.htm",
    "title": "John 1:1-17, literally",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "updated 2/1/2025",
    "wordCount": 1526,
    "readTime": "7 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, March 2015, added John 1:1 comments February 2020, GHT update February 2025)",
    "sourceUrl": "https://www.wiebefamily.org/John_1_1-17.htm",
    "featured": false
  },
  {
    "id": "where-people-go-when-they-die",
    "accession": "WFA-74",
    "legacyFile": "where_people_go_when_they_die.htm",
    "title": "Where people go when they die",
    "era": "Post-2010",
    "category": "Science, Audio & Civic",
    "updatedNote": "update 1/29/2025",
    "wordCount": 13206,
    "readTime": "60 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, March 2015; Rev 20:11-15 added Aug 2016; John 5:28-29,6:39,40,44,54 added Apr 2017 - Thanks, Eric; Catholic Catechism quote added Nov. 2017; some very minor edits Mar 2018; Eph 4:9-10 added Apr 2018…",
    "sourceUrl": "https://www.wiebefamily.org/where_people_go_when_they_die.htm",
    "featured": false
  },
  {
    "id": "tripartite",
    "accession": "WFA-75",
    "legacyFile": "tripartite.htm",
    "title": "Tripartite dogma: spirit, soul, and body",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Post-2010",
    "wordCount": 1723,
    "readTime": "8 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Aug 2014, expanded and made separate entry April 2017, last edited Oct 2021)",
    "sourceUrl": "https://www.wiebefamily.org/tripartite.htm",
    "featured": false
  },
  {
    "id": "calvinism-and-free-will",
    "accession": "WFA-76",
    "legacyFile": "predestination.htm",
    "title": "\"Predestination vs. Free Will\": scripture analysis",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "update 4/4/2023",
    "wordCount": 12182,
    "readTime": "55 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, March 2015; additional edits Feb. 2017; Eph 2:8-9 addition Jul. 2020; added two more paragraphs at the end of the second section Nov. 2020; second paragraph after embedded video and expanded Rom 9:21…",
    "sourceUrl": "https://www.wiebefamily.org/predestination.htm",
    "featured": true,
    "ghtStudyLink": {
      "bookId": "ROM",
      "query": "G4309",
      "label": "Inspect Rom 8:29 (proorizō G4309) in GHT Reader"
    }
  },
  {
    "id": "grace-through-faith",
    "accession": "WFA-77",
    "legacyFile": "grace_through_faith.htm",
    "title": "Eph 2:8-9 - Is it grace or faith not of ourselves?",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "updated 4/6/2023",
    "wordCount": 671,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, July 2020, εστε σεσωσμενοι explanation added April 2022, diagram added April 2023)",
    "sourceUrl": "https://www.wiebefamily.org/grace_through_faith.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "EPH",
      "query": "G3778",
      "label": "Inspect Eph 2:8 (touto G3778) in GHT Reader"
    }
  },
  {
    "id": "calvinism",
    "accession": "WFA-78",
    "legacyFile": "Calvinism.htm",
    "title": "Is Calvinism heresy?",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "new 8/23/2023",
    "wordCount": 1216,
    "readTime": "6 min read",
    "license": "Public Domain",
    "summary": "Is Calvinism heresy? Depending on how staunch a person is about it, it may be. Consequently, a person's \"salvation,\" that is, whether he will be justified in the sight of God and can expect to be saved from the…",
    "sourceUrl": "https://www.wiebefamily.org/Calvinism.htm",
    "featured": false
  },
  {
    "id": "kjv-only",
    "accession": "WFA-79",
    "legacyFile": "KJV-only.htm",
    "title": "Regarding \"KJV-only\" activism",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "updated 8/18/2026",
    "wordCount": 5958,
    "readTime": "27 min read",
    "license": "Public Domain",
    "summary": "Updated Jan. 2015 (Luke 10:19 discussion and minor edits), Nov. 2024 (manuscript basis discussion), Feb. 2026 (2 Pet 1:1 \"God and Savior\" discussion -- thanks, Nathan), video added Aug. 2026",
    "sourceUrl": "https://www.wiebefamily.org/KJV-only.htm",
    "featured": false
  },
  {
    "id": "pronouns",
    "accession": "WFA-80",
    "legacyFile": "pronouns.htm",
    "title": "Pronoun ideology",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "updated 4/6/2026",
    "wordCount": 2487,
    "readTime": "11 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, video June 2023, article created July 2024, Webster's 1828 photo and pointer to early English Bible translations added April 2026)",
    "sourceUrl": "https://www.wiebefamily.org/pronouns.htm",
    "featured": false
  },
  {
    "id": "greek",
    "accession": "WFA-81",
    "legacyFile": "Greek.htm",
    "title": "Encouragement to dig: Koine Greek",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 10667,
    "readTime": "48 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, March 2015, added Android app links to resource list Nov. 2016, Greek Week webinar Dec. 2016, A.T. Robertson reference Dec. 2017, minor edits Mar. 2018, added philolog.us to resource list, additional…",
    "sourceUrl": "https://www.wiebefamily.org/Greek.htm",
    "featured": false
  },
  {
    "id": "greek-week",
    "accession": "WFA-82",
    "legacyFile": "Greek_Week.htm",
    "title": "\"Greek Week\" webinar",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 694,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Dec. 12-16, 2016, A.T. Robertson reference added Dec. 2017, Smith reference May 2018, Stagg reference Nov. 2018)",
    "sourceUrl": "https://www.wiebefamily.org/Greek_Week.htm",
    "featured": false
  },
  {
    "id": "english-greek-verbcharts",
    "accession": "WFA-83",
    "legacyFile": "English-Greek_verbcharts.htm",
    "title": "My English and Greek comparison verb charts (__ loos_ vs. _λυ_)",
    "era": "Post-2010",
    "category": "Translations & Greek",
    "updatedNote": "Post-2010",
    "wordCount": 1028,
    "readTime": "5 min read",
    "license": "Public Domain",
    "summary": "using Greek \"_λυ_\" = (English \"___ loos_\") (This chart was based on https://web.archive.org/web/20161205001514/https://www.biblicalgreek.org/links/verbchart.php, then expanded, adding optative, pluperfect, and future…",
    "sourceUrl": "https://www.wiebefamily.org/English-Greek_verbcharts.htm",
    "featured": false
  },
  {
    "id": "littlestown-pa-dht-2021",
    "accession": "WFA-84",
    "legacyFile": "Littlestown_PA_DHT_2021.htm",
    "title": "Littlestown PA DHT, 2021",
    "era": "Events & Audio",
    "category": "Science, Audio & Civic",
    "updatedNote": "Events & Audio",
    "wordCount": 7191,
    "readTime": "33 min read",
    "license": "Public Domain",
    "summary": "\"This is the DHT seminar endorsed by Curry Blake, taught by DHT Trainer Garth D. Wiebe.\"",
    "sourceUrl": "https://www.wiebefamily.org/Littlestown_PA_DHT_2021.htm",
    "featured": false
  },
  {
    "id": "theophostic-counseling-critique",
    "accession": "WFA-85",
    "legacyFile": "theoph3.htm",
    "title": "Materials Exposing Dr. Ed Smith's \"TheoPhostic Counseling\"",
    "era": "Topical & Technical",
    "category": "Critiques & Apologetics",
    "updatedNote": "Topical & Technical",
    "wordCount": 7111,
    "readTime": "32 min read",
    "license": "Public Domain",
    "summary": "New as of 5/12/2001: Ed Smith is writing a new book: \"Reframing the devil...\"",
    "sourceUrl": "https://www.wiebefamily.org/theoph3.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "2TI",
      "query": "G1882",
      "label": "Inspect 2 Tim 3:16 in GHT Reader"
    }
  },
  {
    "id": "neil-armstrong-audio",
    "accession": "WFA-86",
    "legacyFile": "One_small_step_for_man_reaffirmed.htm",
    "title": "Audio Analysis regarding Neil Armstrong's first words on the moon",
    "era": "Topical & Technical",
    "category": "Science, Audio & Civic",
    "updatedNote": "2006",
    "wordCount": 649,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "Around the beginning of the month of October 2006, news stories began circulating widely that a man by the name of Peter Shann Ford had found the \"missing 'a'\" in Neil Armstrong's intended first words on the moon:…",
    "sourceUrl": "https://www.wiebefamily.com/One_small_step_for_man_reaffirmed.htm",
    "featured": false
  },
  {
    "id": "dwight-avis-voluntary-tax",
    "accession": "WFA-87",
    "legacyFile": "Dwight_E_Avis_Sr.htm",
    "title": "Concerning BonnieJean's mother's father, Dwight E. Avis, Sr., widely misquoted by income tax protesters",
    "era": "Topical & Technical",
    "category": "Translations & Greek",
    "updatedNote": "2009",
    "wordCount": 2960,
    "readTime": "13 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, originally written in 2009, converted to HTML and posted April 2015)",
    "sourceUrl": "https://www.wiebefamily.org/Dwight_E_Avis_Sr.htm",
    "featured": false
  },
  {
    "id": "wireless-5g-electromagnetic",
    "accession": "WFA-88",
    "legacyFile": "EMC.htm",
    "title": "Are you concerned about electromagnetic radiation from microwave ovens and wireless devices?",
    "era": "Topical & Technical",
    "category": "Science, Audio & Civic",
    "updatedNote": "2015",
    "wordCount": 12520,
    "readTime": "57 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, July 2015, additional cell tower photos 4/1/2017, 5G discussion 4/22/2021, paragraph about cell phone transmitting when idle, 5/11/2022, a few more edits 5/30/2022, 6/20/2022, 7/7/2022, 4/10/2026,…",
    "sourceUrl": "https://www.wiebefamily.org/EMC.htm",
    "featured": false
  },
  {
    "id": "gps-observational-science",
    "accession": "WFA-89",
    "legacyFile": "GPS.htm",
    "title": "GPS vs. Flat Earth",
    "era": "Topical & Technical",
    "category": "Science, Audio & Civic",
    "updatedNote": "5/19/2022",
    "wordCount": 2383,
    "readTime": "11 min read",
    "license": "Public Domain",
    "summary": "Your mobile phone proves that the earth is round. Every mobile phone now has a GPS receiver in it. As a career electrical engineer, let me explain, in layman's terms, how your GPS can determine your location,…",
    "sourceUrl": "https://www.wiebefamily.org/GPS.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "1TH",
      "query": "G1381",
      "label": "Inspect 1 Thess 5:21 in GHT Reader"
    }
  },
  {
    "id": "samsung-galaxy-note-7",
    "accession": "WFA-90",
    "legacyFile": "Samsung_Galaxy_Note_7.htm",
    "title": "Samsung Galaxy Note 7 fear, hype, and hypocrisy",
    "era": "Topical & Technical",
    "category": "Science, Audio & Civic",
    "updatedNote": "2016",
    "wordCount": 1606,
    "readTime": "7 min read",
    "license": "Public Domain",
    "summary": "The modern world is in a senseless frenzy over the Samsung Galaxy Note 7 smartphones burning up. This is fueled by the news media printing sensational stories, as well as readers hungry for sensational stories.",
    "sourceUrl": "https://www.wiebefamily.org/Samsung_Galaxy_Note_7.htm",
    "featured": false
  },
  {
    "id": "obstetric-ultrasound",
    "accession": "WFA-91",
    "legacyFile": "obstetric_ultrasound.htm",
    "title": "An engineer's thoughts on obstetric ultrasound",
    "era": "Topical & Technical",
    "category": "Translations & Greek",
    "updatedNote": "2017",
    "wordCount": 1617,
    "readTime": "7 min read",
    "license": "Public Domain",
    "summary": "My name is Garth D. Wiebe. I am a college educated, degreed, career electrical/computer engineer (early-retired) with over 30 years of active, professional experience in that industry. I have no connection with the…",
    "sourceUrl": "https://www.wiebefamily.org/obstetric_ultrasound.htm",
    "featured": false
  },
  {
    "id": "church-and-state-separation",
    "accession": "WFA-92",
    "legacyFile": "establishment_clause.htm",
    "title": "What about the \"constitutional separation of church and state\"?",
    "era": "Topical & Technical",
    "category": "Translations & Greek",
    "updatedNote": "Topical & Technical",
    "wordCount": 2639,
    "readTime": "12 min read",
    "license": "Public Domain",
    "summary": "Is there a \"constitutional separation of church and state\"? I put together two heavily illustrated videos, a short version and a long version, to show what the U.S. Constitution actually says about this, which is not…",
    "sourceUrl": "https://www.wiebefamily.org/establishment_clause.htm",
    "featured": false,
    "ghtStudyLink": {
      "bookId": "MAT",
      "query": "G1577",
      "label": "Inspect Matt 16:18 in GHT Reader"
    }
  },
  {
    "id": "sinaiticus",
    "accession": "WFA-93",
    "legacyFile": "Sinaiticus.htm",
    "title": "Codex Sinaiticus & Manuscript Analysis",
    "era": "GHT & Overview",
    "category": "Translations & Greek",
    "updatedNote": "Companion Page",
    "wordCount": 1119,
    "readTime": "5 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, Sept. 2024, additional comments on variants and motives Mar. 2025, Dec. 2025)",
    "sourceUrl": "https://www.wiebefamily.org/Sinaiticus.htm",
    "featured": false
  },
  {
    "id": "fvsw",
    "accession": "WFA-94",
    "legacyFile": "fvsw.htm",
    "title": "Faith vs. Works — Extended Companion Analysis",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Companion Page",
    "wordCount": 1170,
    "readTime": "5 min read",
    "license": "Public Domain",
    "summary": "What sets Christianity apart from all other religious belief systems is the tenet that only by faith, and not by our actions, can we be reconciled with God and be saved from God's judgment, wrath, and eternal…",
    "sourceUrl": "https://www.wiebefamily.org/fvsw.htm",
    "featured": false
  },
  {
    "id": "faith-formulas",
    "accession": "WFA-95",
    "legacyFile": "faith_formulas.htm",
    "title": "Faith Formulas & Word-of-Faith Critique",
    "era": "Post-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Companion Page",
    "wordCount": 2062,
    "readTime": "9 min read",
    "license": "Public Domain",
    "summary": "There are lots of \"faith formulas\" out there. It seems like people debate this way of looking at faith vs. that, and others are digging for some hidden secret or understanding that will \"unlock\" faith for them from…",
    "sourceUrl": "https://www.wiebefamily.org/faith_formulas.htm",
    "featured": false
  },
  {
    "id": "hell-definition-disclaimer",
    "accession": "WFA-96",
    "legacyFile": "hell_definition_disclaimer.htm",
    "title": "Hell Definition Disclaimer & Terminology Note",
    "era": "Post-2010",
    "category": "Theology & Scripture",
    "updatedNote": "Companion Page",
    "wordCount": 254,
    "readTime": "1 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, originally from previous disclaimer Aug 2014, \"hell\" as separate entry April 2017)",
    "sourceUrl": "https://www.wiebefamily.org/hell_definition_disclaimer.htm",
    "featured": false
  },
  {
    "id": "smith-vs",
    "accession": "WFA-97",
    "legacyFile": "smith_vs.htm",
    "title": "Note on Ed Smith's Grievance Against the Bobgans' Expose",
    "era": "Pre-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Companion Page",
    "wordCount": 405,
    "readTime": "2 min read",
    "license": "Public Domain",
    "summary": "I want to also address the grievance that Ed Smith has against the Bobgan expose book, which Smith wrote about in a recent newsletter, and included in the 4th edition of his book.",
    "sourceUrl": "https://www.wiebefamily.org/smith_vs.htm",
    "featured": false
  },
  {
    "id": "theoph6",
    "accession": "WFA-98",
    "legacyFile": "theoph6.htm",
    "title": "Theophostic Counseling — Follow-Up Analysis",
    "era": "Pre-2010",
    "category": "Critiques & Apologetics",
    "updatedNote": "Companion Page",
    "wordCount": 1148,
    "readTime": "5 min read",
    "license": "Public Domain",
    "summary": "I had not planned on writing again on this ugly subject, but there is some important new information that I have read in a recent Theophostic Ministries Update newsletter that I feel prudent to share:",
    "sourceUrl": "https://www.wiebefamily.org/theoph6.htm",
    "featured": false
  },
  {
    "id": "emc-5g",
    "accession": "WFA-99",
    "legacyFile": "EMC_5G.htm",
    "title": "5G & Millimeter-Wave Electromagnetic Exposure Notes",
    "era": "Topical & Technical",
    "category": "Science, Audio & Civic",
    "updatedNote": "Companion Page",
    "wordCount": 473,
    "readTime": "2 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, 5G discussion 4/22/2021, edited/expanded 5/12/2022)",
    "sourceUrl": "https://www.wiebefamily.org/EMC_5G.htm",
    "featured": false
  },
  {
    "id": "emc-ionizing",
    "accession": "WFA-100",
    "legacyFile": "EMC_ionizing.htm",
    "title": "Ionizing vs. Non-Ionizing Radiation Companion Note",
    "era": "Topical & Technical",
    "category": "Science, Audio & Civic",
    "updatedNote": "Companion Page",
    "wordCount": 698,
    "readTime": "3 min read",
    "license": "Public Domain",
    "summary": "This article is an addendum to The Fear of Electromagnetic Radiation",
    "sourceUrl": "https://www.wiebefamily.org/EMC_ionizing.htm",
    "featured": false
  },
  {
    "id": "emc-heroux",
    "accession": "WFA-101",
    "legacyFile": "EMC_Heroux.htm",
    "title": "Dr. Paul Heroux Electromagnetic Fields Reference Archive",
    "era": "Topical & Technical",
    "category": "Science, Audio & Civic",
    "updatedNote": "Companion Page",
    "wordCount": 6330,
    "readTime": "29 min read",
    "license": "Public Domain",
    "summary": "(Garth D. Wiebe, 4/15/2026, more regulatory discussion added 5/8/2026, E=hf explanation added 6/30/2026)",
    "sourceUrl": "https://www.wiebefamily.org/EMC_Heroux.htm",
    "featured": false
  }
];

export const ALL_VIDEO_TEACHINGS: VideoTeachingItem[] = [
  {
    "index": 1,
    "title": "A message about my articles",
    "url": "https://www.youtube.com/watch?v=ulKHbcihpHM",
    "duration": "3:51",
    "note": ""
  },
  {
    "index": 2,
    "title": "Comments now enabled on my public videos",
    "url": "https://www.youtube.com/watch?v=dESFiSIu7Ng",
    "duration": "1:47",
    "note": "new 2/27/2020"
  },
  {
    "index": 3,
    "title": "What is \"faith\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=vcGPET5CoUU",
    "duration": "35:08",
    "note": ""
  },
  {
    "index": 4,
    "title": "What is \"repentance\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=lcclECPS7sg",
    "duration": "5:50",
    "note": ""
  },
  {
    "index": 5,
    "title": "What is \"forgiveness\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=KQTCR4rOC1g",
    "duration": "5:53",
    "note": ""
  },
  {
    "index": 6,
    "title": "What is \"salvation\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=7cfZEqT90RY",
    "duration": "12:17",
    "note": ""
  },
  {
    "index": 7,
    "title": "What is \"The Gospel\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=pSsgXYo-Y-E",
    "duration": "15:09",
    "note": ""
  },
  {
    "index": 8,
    "title": "What is \"baptism\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=R_cq-SQqRd4",
    "duration": "15:03",
    "note": "updated 7/21/2017"
  },
  {
    "index": 9,
    "title": "Is water baptism important?",
    "url": "https://www.youtube.com/watch?v=mftpHTPKvg8",
    "duration": "12:40",
    "note": ""
  },
  {
    "index": 10,
    "title": "What is \"church\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=az5ZzjqB8I8",
    "duration": "36:27",
    "note": "updated 2/22/2023"
  },
  {
    "index": 11,
    "title": "Heb 13:17 and \"ecclesiastical authority\"",
    "url": "https://www.youtube.com/watch?v=NwRLcdZYa08",
    "duration": "14:48",
    "note": ""
  },
  {
    "index": 12,
    "title": "What are \"spiritual gifts\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=uii0IilOLGk",
    "duration": "17:02",
    "note": ""
  },
  {
    "index": 13,
    "title": "What is \"prayer\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=rvY7zlcMSJk",
    "duration": "12:26",
    "note": ""
  },
  {
    "index": 14,
    "title": "What is \"worship\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=Vam0Ot70riE",
    "duration": "14:54",
    "note": ""
  },
  {
    "index": 15,
    "title": "What is \"fellowship\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=7FxF9VG6mVY",
    "duration": "6:13",
    "note": ""
  },
  {
    "index": 16,
    "title": "What is \"ministry\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=eo7bZx1faDg",
    "duration": "6:28",
    "note": ""
  },
  {
    "index": 17,
    "title": "What about \"tithing\"?",
    "url": "https://www.youtube.com/watch?v=0S9jS4NiH1k",
    "duration": "17:41",
    "note": ""
  },
  {
    "index": 18,
    "title": "Predestination vs. free will easily and simply resolved",
    "url": "https://www.youtube.com/watch?v=__x0c0gSulc",
    "duration": "9:16",
    "note": ""
  },
  {
    "index": 19,
    "title": "Is sin \"missing the mark\"?",
    "url": "https://www.youtube.com/watch?v=JhD8AQNOyic",
    "duration": "5:53",
    "note": ""
  },
  {
    "index": 20,
    "title": "Are we \"sinners\" or \"saints\"?",
    "url": "https://www.youtube.com/watch?v=ERK6xDkVR-s",
    "duration": "7:52",
    "note": ""
  },
  {
    "index": 21,
    "title": "What is \"original sin\" and the \"sin nature\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=TAzbnz6NbuQ",
    "duration": "18:00",
    "note": ""
  },
  {
    "index": 22,
    "title": "What is \"love\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=5Uq94CE9-mw",
    "duration": "10:03",
    "note": ""
  },
  {
    "index": 23,
    "title": "What is \"marriage\" and \"divorce\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=fCSmdJzdrhA",
    "duration": "",
    "note": ""
  },
  {
    "index": 24,
    "title": "Introduction and the problem",
    "url": "https://www.youtube.com/watch?v=COgYT3_BY4k",
    "duration": "10:48",
    "note": ""
  },
  {
    "index": 25,
    "title": "\"Husband\" and \"wife\"",
    "url": "https://www.youtube.com/watch?v=7BQrhglpBOU",
    "duration": "2:50",
    "note": ""
  },
  {
    "index": 26,
    "title": "What does \"marry\" and \"marriage\" mean?",
    "url": "https://www.youtube.com/watch?v=Y-vLgNzw-84",
    "duration": "5:58",
    "note": ""
  },
  {
    "index": 27,
    "title": "What is \"divorce\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=DB55St-g49A",
    "duration": "15:01",
    "note": ""
  },
  {
    "index": 28,
    "title": "What about \"grounds for divorce\"?",
    "url": "https://www.youtube.com/watch?v=AVeti_xK004",
    "duration": "6:36",
    "note": ""
  },
  {
    "index": 29,
    "title": "What is \"separation\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=Y0h53hGalic",
    "duration": "7:19",
    "note": ""
  },
  {
    "index": 30,
    "title": "Serial polygamy",
    "url": "https://www.youtube.com/watch?v=e8H7-gXrZJk",
    "duration": "2:20",
    "note": ""
  },
  {
    "index": 31,
    "title": "\"Wives\" and \"concubines\"",
    "url": "https://www.youtube.com/watch?v=7KLbqaqo0Bk",
    "duration": "5:09",
    "note": ""
  },
  {
    "index": 32,
    "title": "Fidelity",
    "url": "https://www.youtube.com/watch?v=UPnkU8gBjDQ",
    "duration": "3:50",
    "note": ""
  },
  {
    "index": 33,
    "title": "The Samaritan woman at the well, and her men",
    "url": "https://www.youtube.com/watch?v=TRK3aKusMog",
    "duration": "4:02",
    "note": ""
  },
  {
    "index": 34,
    "title": "What about elders/overseers?",
    "url": "https://www.youtube.com/watch?v=8A-J6rIdwag",
    "duration": "2:53",
    "note": ""
  },
  {
    "index": 35,
    "title": "Jesus and his bride",
    "url": "https://www.youtube.com/watch?v=VYwu2yoAyak",
    "duration": "2:23",
    "note": ""
  },
  {
    "index": 36,
    "title": "The advantage of abstaining from marriage",
    "url": "https://www.youtube.com/watch?v=ivJPH45Sibk",
    "duration": "3:15",
    "note": ""
  },
  {
    "index": 37,
    "title": "What to do about all your women (or men)",
    "url": "https://www.youtube.com/watch?v=kpwkYAxoyGs",
    "duration": "7:18",
    "note": ""
  },
  {
    "index": 38,
    "title": "What about the children?",
    "url": "https://www.youtube.com/watch?v=GrwlpME70UM",
    "duration": "13:10",
    "note": ""
  },
  {
    "index": 39,
    "title": "Unforgiveness",
    "url": "https://www.youtube.com/watch?v=5ogmDimbiEM",
    "duration": "8:30",
    "note": ""
  },
  {
    "index": 40,
    "title": "\"Saving marriages\"",
    "url": "https://www.youtube.com/watch?v=MlLprN31GRg",
    "duration": "21:26",
    "note": ""
  },
  {
    "index": 41,
    "title": "Marriage to Christ",
    "url": "https://www.youtube.com/watch?v=T1zpGZcF1tY",
    "duration": "2:38",
    "note": ""
  },
  {
    "index": 42,
    "title": "\"Gifts,\" \"offices,\" and \"n-fold ministry lists",
    "url": "https://www.youtube.com/watch?v=WRay7UhFMsM",
    "duration": "13:32",
    "note": ""
  },
  {
    "index": 43,
    "title": "What is an \"apostle\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=8bIXnyAVRKE",
    "duration": "16:45",
    "note": ""
  },
  {
    "index": 44,
    "title": "What is a \"pastor\" according to the scriptures?",
    "url": "https://www.youtube.com/watch?v=GDPpKoR6b28",
    "duration": "11:57",
    "note": ""
  },
  {
    "index": 45,
    "title": "Can we heal the sick? Isn't that presumptuous?",
    "url": "https://www.youtube.com/watch?v=eR5Q_tlpD8E",
    "duration": "3:17",
    "note": ""
  },
  {
    "index": 46,
    "title": "\"Healing ministry\": Only for some? (WWJD?)",
    "url": "https://www.youtube.com/watch?v=5UCS0xxGSKk",
    "duration": "5:55",
    "note": ""
  },
  {
    "index": 47,
    "title": "Does a person need faith to receive healing?",
    "url": "https://www.youtube.com/watch?v=sVk_Xq-Uf-4",
    "duration": "3:05",
    "note": ""
  },
  {
    "index": 48,
    "title": "Will unforgiveness block their healing?",
    "url": "https://www.youtube.com/watch?v=0XzpSGJmSko",
    "duration": "1:42",
    "note": ""
  },
  {
    "index": 49,
    "title": "Will sin in people's lives block their healing?",
    "url": "https://www.youtube.com/watch?v=LUCUSvzLCeM",
    "duration": "2:33",
    "note": ""
  },
  {
    "index": 50,
    "title": "What about generational curses?",
    "url": "https://www.youtube.com/watch?v=Mgj0hGoIlnc",
    "duration": "2:12",
    "note": ""
  },
  {
    "index": 51,
    "title": "What if they \"lose their healing\"?",
    "url": "https://www.youtube.com/watch?v=-hBYW7YmoBw",
    "duration": "6:50",
    "note": ""
  },
  {
    "index": 52,
    "title": "What about \"inner healing\"?",
    "url": "https://www.youtube.com/watch?v=UYOB1ptmfoc",
    "duration": "1:02",
    "note": "",
    "spanishUrl": "https://www.youtube.com/watch?v=84nIsMEjcUA"
  },
  {
    "index": 53,
    "title": "Jesus at the pool of Bethesda: Did he heal everyone?",
    "url": "https://www.youtube.com/watch?v=ytsw-tuX-hY",
    "duration": "2:36",
    "note": ""
  },
  {
    "index": 54,
    "title": "Could Jesus heal everyone in his hometown?",
    "url": "https://www.youtube.com/watch?v=XMR4EgyQM4g",
    "duration": "4:12",
    "note": ""
  },
  {
    "index": 55,
    "title": "Paul sick in Galatia??",
    "url": "https://www.youtube.com/watch?v=rde_bxYFXSY",
    "duration": "4:44",
    "note": ""
  },
  {
    "index": 56,
    "title": "Paul's \"large letters\": Did he have an eye problem?",
    "url": "https://www.youtube.com/watch?v=ttXfm0hPZxs",
    "duration": "5:10",
    "note": ""
  },
  {
    "index": 57,
    "title": "Paul's \"thorn\": What does \"in the flesh\" mean?",
    "url": "https://www.youtube.com/watch?v=Dkzi9T9dxi4",
    "duration": "19:47",
    "note": "updated 7/26/2017"
  },
  {
    "index": 58,
    "title": "The truth about \"The Anointing\"",
    "url": "https://www.youtube.com/watch?v=9nxbIXE5FT8",
    "duration": "3:00",
    "note": ""
  },
  {
    "index": 59,
    "title": "Are you praying to God to send revival?",
    "url": "https://www.youtube.com/watch?v=8ZhxJQVoYbg",
    "duration": "2:35",
    "note": "",
    "spanishUrl": "https://www.youtube.com/watch?v=ZIvfoHQFl5E"
  },
  {
    "index": 60,
    "title": "Pronoun ideology",
    "url": "https://www.youtube.com/watch?v=Q94Ut11qQfc",
    "duration": "14:21",
    "note": "new 6/15/2023"
  },
  {
    "index": 61,
    "title": "\"Stop it!\" A Christian remake",
    "url": "https://www.youtube.com/watch?v=Sl4GeJJLV9E",
    "duration": "12:02",
    "note": ""
  },
  {
    "index": 62,
    "title": "Be like Jesus",
    "url": "https://www.youtube.com/watch?v=Dbr0cSv85Yk",
    "duration": "29:08",
    "note": "v2 (with music), uploaded 12/31/2017 (unlisted), now public 8/7/2019"
  },
  {
    "index": 63,
    "title": "\"Do Something\"",
    "url": "https://www.youtube.com/watch?v=EK17gZ8Kd0c",
    "duration": "12:49",
    "note": "Matthew West"
  },
  {
    "index": 64,
    "title": "English translation history",
    "url": "https://www.youtube.com/watch?v=P9zV7Bch33E",
    "duration": "17:20",
    "note": "new 8/18/2026"
  },
  {
    "index": 65,
    "title": "Garth's Hyper-literal Translation (GHT)",
    "url": "https://www.youtube.com/watch?v=2vpVyui5g-c",
    "duration": "18:47",
    "note": "new 8/18/2026"
  }
];
