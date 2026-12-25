import heroManuscriptImg from '../assets/images/hero_manuscript_study_1795468328951.jpg';
import videoEngineeringImg from '../assets/images/video_engineering_creation_1795468329265.jpg';
import videoWordStudiesImg from '../assets/images/video_word_studies_1795468328552.jpg';

export interface VideoSeriesItem {
  id: string;
  seriesCode: string;
  title: string;
  topic: string;
  episodeCount: string;
  summary: string;
  highlights: string[];
  imageUrl?: string;
  imageAlt: string;
  fallbackType: 'manuscript' | 'circuit' | 'waveform';
  url: string;
}

export interface ResourceGroup {
  id: string;
  index: string;
  title: string;
  description: string;
  links: {
    title: string;
    url: string;
    note: string;
  }[];
}

export const ARCHIVE_IMAGES = {
  heroManuscript: heroManuscriptImg,
  videoWordStudies: videoWordStudiesImg,
  videoEngineering: videoEngineeringImg,
} as const;

export const VIDEO_SERIES: VideoSeriesItem[] = [
  {
    id: 'word-definitions',
    seriesCode: 'SERIES 01',
    title: 'Biblical Word Definitions',
    topic: 'Koine Greek Lexicon',
    episodeCount: 'YouTube @GarthDWiebe',
    summary:
      'Concise, focused teaching videos unpacking core New Testament vocabulary—including faith, repentance, grace, forgiveness, church, and worship—directly from Greek usage rather than modern clichés.',
    highlights: [
      'Distinguishing trust (pistis) from passive mental assent',
      'Repentance (metanoia) and forgiveness in scriptural context',
      'Separating biblical worship from modern music routines',
    ],
    imageUrl: ARCHIVE_IMAGES.videoWordStudies,
    imageAlt: 'Linen-bound linguistic concordances and handwritten Greek syntax diagrams on a limestone study surface',
    fallbackType: 'manuscript',
    url: 'https://www.youtube.com/@GarthDWiebe',
  },
  {
    id: 'marriage-church-state',
    seriesCode: 'SERIES 02',
    title: 'Marriage, Predestination & Engineering Analogies',
    topic: 'Scripture & Worldview',
    episodeCount: 'Multi-Part Video Series',
    summary:
      'Video walkthroughs paired with Garth’s written monographs on biblical marriage and divorce, predestination vs. free will, church-and-state boundaries, and hardware engineering analogies for creation.',
    highlights: [
      'Scriptural vs. civil definitions of marriage & divorce',
      'Predestination vs. free will (Ephesians 2 & Romans 8)',
      'Hardware design analogies for Creator sovereignty',
    ],
    imageUrl: ARCHIVE_IMAGES.videoEngineering,
    imageAlt: 'Precision vintage computer hardware circuit board beside steel drafting calipers on a slate desk',
    fallbackType: 'circuit',
    url: 'https://www.youtube.com/@GarthDWiebe',
  },
  {
    id: 'ght-audio-commentary',
    seriesCode: 'SERIES 03',
    title: 'GHT Study Tool Tutorials & Primary Analysis',
    topic: 'GHT & Audio Notes',
    episodeCount: 'Topical Briefings',
    summary:
      'Practical demonstrations of using Garth’s Hyper-literal Translation alongside Nathan Wiebe’s online study tool, reverse-interlinear PDFs, and methodical commentary on primary historical recordings.',
    highlights: [
      'Navigating Greek verb tenses in the GHT New Testament',
      'Using Nathan Wiebe’s interactive interlinear search tool',
      'Methodical evidence review from engineering first principles',
    ],
    imageAlt: 'Archival acoustic waveform and linguistic notation graphic representing primary audio and textual analysis',
    fallbackType: 'waveform',
    url: 'https://www.youtube.com/@GarthDWiebe',
  },
];

export const CURATED_LINKS: ResourceGroup[] = [
  {
    id: 'creation-science',
    index: '01',
    title: 'Creation Ministries & Science',
    description:
      'All five creation science research organizations featured in the original wiebefamily.org/interest.htm pointers list.',
    links: [
      {
        title: 'Answers in Genesis',
        url: 'https://www.answersingenesis.org',
        note: 'Biblical apologetics, creation research articles, and educational publications.',
      },
      {
        title: 'Center for Scientific Creation',
        url: 'https://www.creationscience.com/',
        note: 'Dr. Walt Brown’s scientific creation writings and hydroplate research archive.',
      },
      {
        title: 'Creation Research Society',
        url: 'https://www.creationresearch.org',
        note: 'Peer-reviewed creation science quarterly and professional research membership.',
      },
      {
        title: 'Creation Ministries International (CMI)',
        url: 'https://creation.com',
        note: 'Extensive searchable library of creation and biblical worldview articles.',
      },
      {
        title: 'Institute for Creation Research (ICR)',
        url: 'https://www.icr.org',
        note: 'Scientific publications and archival essays examining origins from a creationist framework.',
      },
    ],
  },
  {
    id: 'ministries-apologetics',
    index: '02',
    title: 'Ministries, Faith & Apologetics',
    description:
      'Discernment, counter-cult, and biblical counseling critique ministries preserved verbatim from interest.htm.',
    links: [
      {
        title: 'John G. Lake Ministries (JGLM)',
        url: 'https://www.jglm.org',
        note: 'Teaching and ministry resources listed among the family’s faith pointers.',
      },
      {
        title: 'JGLM Posted YouTube Channel Videos',
        url: 'https://www.youtube.com/user/JohnGLakeMinistries',
        note: 'Official JGLM video archive linked beneath JGLM on interest.htm.',
      },
      {
        title: 'Comments from the Friends (answerjw.com)',
        url: 'https://www.answerjw.com',
        note: 'Counter-cult apologetics ministry targeting Jehovah’s Witnesses.',
      },
      {
        title: 'PsychoHeresy Awareness Ministries',
        url: 'https://www.psychoheresy-aware.org',
        note: 'Exposing "Christian Psychology" and secular psychotherapy integration.',
      },
    ],
  },
  {
    id: 'homeschool-family',
    index: '03',
    title: 'Homeschooling & Family Organizations',
    description:
      'Home education associations and parenting resources reflecting the Wiebe family’s homeschooling heritage in Massachusetts.',
    links: [
      {
        title: 'Home School Legal Defense Association (HSLDA)',
        url: 'https://www.hslda.org',
        note: 'Home education legal advocacy, state compliance guides, and family study resources.',
      },
      {
        title: 'Massachusetts Homeschool Organization of Parent Educators (MHOPE)',
        url: 'https://www.masshope.org',
        note: 'Statewide Massachusetts homeschooling network, conventions, and parent support.',
      },
      {
        title: 'Growing Families International',
        url: 'https://www.growingfamiliesusa.com/',
        note: 'Parenting and family life curriculum referenced on interest.htm.',
      },
    ],
  },
  {
    id: 'arts-profession-family',
    index: '04',
    title: 'GHT Official Editions, Arts & Family Pages',
    description:
      'Nathan’s interactive GHT Study Tool, print/PDF editions, BonnieJean’s custom clothier guild, and family links.',
    links: [
      {
        title: "Nathan's GHT Study Tool (ghukek.com/ght-i.html)",
        url: 'https://ghukek.com/ght-i.html',
        note: 'Full interactive interlinear, reverse interlinear, Strong’s, parsing, search, dual-pane, and color-coded manuscript variations.',
      },
      {
        title: 'Official Hardcopy GHT PDF (ghukek.com/GHT.pdf)',
        url: 'https://www.ghukek.com/GHT.pdf',
        note: 'Complete public-domain print-formatted PDF of Garth’s Hyper-literal Translation (also on Amazon).',
      },
      {
        title: 'Official Reverse-Interlinear GHT PDF (ghukek.com/GHT-RevInt.pdf)',
        url: 'https://www.ghukek.com/GHT-RevInt.pdf',
        note: 'Complete English/Greek/parsing/Strong’s reverse-interlinear PDF edition.',
      },
      {
        title: 'New Life Fine Arts Musical Theater',
        url: 'https://www.newlifefinearts.org',
        note: 'Musical theater ministry and community performing arts in Massachusetts.',
      },
      {
        title: 'Professional Association of Custom Clothiers (BonnieJean)',
        url: 'https://sewingprofessionals.com/',
        note: 'Custom sewing and tailoring professional association linked for BonnieJean Wiebe.',
      },
      {
        title: 'Garth D. Wiebe on YouTube & Vimeo',
        url: 'https://www.youtube.com/@GarthDWiebe',
        note: 'All 65+ short teaching videos, GHT tutorials, and biblical word studies (also on vimeo.com/garthdwiebe).',
      },
      {
        title: 'Devan & Emily Wiebe Family Hub',
        url: 'https://www.dewiebefamily.com',
        note: 'Extended Wiebe family updates, homeschooling notes, and family pages.',
      },
    ],
  },
];

export const CONTACT_TOPICS = [
  'GHT New Testament Translation',
  'Biblical & Theological Writings',
  'Short Teaching Videos',
  'Science, Audio & Civic Commentary',
  'General Wiebe Family Inquiry',
] as const;

export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
