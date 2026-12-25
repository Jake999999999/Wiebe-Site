/**
 * Polytonic Koine Greek transliteration & Robinson Morphological Analysis Code decoder
 * for the 27-book Robinson-Pierpont Byzantine Majority Text interlinear.
 */

const BASE_GREEK_MAP: Record<string, string> = {
  α: 'a',
  β: 'b',
  γ: 'g',
  δ: 'd',
  ε: 'e',
  ζ: 'z',
  η: 'ē',
  θ: 'th',
  ι: 'i',
  κ: 'k',
  λ: 'l',
  μ: 'm',
  ν: 'n',
  ξ: 'x',
  ο: 'o',
  π: 'p',
  ρ: 'r',
  σ: 's',
  ς: 's',
  τ: 't',
  υ: 'y',
  φ: 'ph',
  χ: 'ch',
  ψ: 'ps',
  ω: 'ō',
};

const COMBINING_ROUGH = '\u0314'; // ̔ rough breathing

function transliterateWord(rawWord: string): string {
  if (!rawWord) return '';
  const nfd = rawWord.normalize('NFD');
  // Tokenize into base characters + whether rough breathing was attached
  const letters: { base: string; upper: boolean; rough: boolean }[] = [];

  for (let i = 0; i < nfd.length; i++) {
    const ch = nfd[i];
    if (ch === COMBINING_ROUGH) {
      if (letters.length > 0) letters[letters.length - 1].rough = true;
      continue;
    }
    // Skip other combining diacritics (accents, iota subscript, smooth breathing, diaeresis)
    if (ch >= '\u0300' && ch <= '\u036f') continue;

    const lower = ch.toLowerCase();
    const upper = ch !== lower && ch === ch.toUpperCase();
    letters.push({ base: lower, upper, rough: false });
  }

  let out = '';
  for (let i = 0; i < letters.length; i++) {
    const cur = letters[i];
    const next = letters[i + 1];

    if (!(cur.base in BASE_GREEK_MAP)) {
      out += cur.base;
      continue;
    }

    // Diphthongs: αι, ει, οι, υι, αυ, ευ, ηυ, ου
    let chunk = '';
    let consumedTwo = false;
    let rough = cur.rough;

    if (next && next.base in BASE_GREEK_MAP) {
      const pair = cur.base + next.base;
      if (pair === 'ου') {
        chunk = 'ou';
        consumedTwo = true;
        rough = cur.rough || next.rough;
      } else if (pair === 'αυ') {
        chunk = 'au';
        consumedTwo = true;
        rough = cur.rough || next.rough;
      } else if (pair === 'ευ') {
        chunk = 'eu';
        consumedTwo = true;
        rough = cur.rough || next.rough;
      } else if (pair === 'ηυ') {
        chunk = 'ēu';
        consumedTwo = true;
        rough = cur.rough || next.rough;
      } else if (pair === 'αι') {
        chunk = 'ai';
        consumedTwo = true;
        rough = cur.rough || next.rough;
      } else if (pair === 'ει') {
        chunk = 'ei';
        consumedTwo = true;
        rough = cur.rough || next.rough;
      } else if (pair === 'οι') {
        chunk = 'oi';
        consumedTwo = true;
        rough = cur.rough || next.rough;
      } else if (pair === 'υι') {
        chunk = 'ui';
        consumedTwo = true;
        rough = cur.rough || next.rough;
      } else if (
        cur.base === 'γ' &&
        (next.base === 'γ' || next.base === 'κ' || next.base === 'χ' || next.base === 'ξ')
      ) {
        chunk = 'n';
      }
    }

    if (!chunk) {
      if (cur.base === 'ρ' && rough) {
        chunk = 'rh';
        rough = false;
      } else {
        chunk = BASE_GREEK_MAP[cur.base];
      }
    }

    if (rough) {
      chunk = `h${chunk}`;
    }

    if (cur.upper && chunk.length > 0) {
      chunk = chunk[0].toUpperCase() + chunk.slice(1);
    }

    out += chunk;
    if (consumedTwo) i++;
  }

  return out;
}

/**
 * Convert polytonic Koine Greek text into readable scholarly Latin transliteration.
 */
export function transliterateGreek(greekText: string): string {
  if (!greekText) return '';
  return greekText
    .split(/(\s+)/)
    .map((part) => (/[\u0370-\u03FF\u1F00-\u1FFF]/.test(part) ? transliterateWord(part) : part))
    .join('')
    .replace(/·/g, ';');
}

const POS_MAP: Record<string, string> = {
  N: 'Noun',
  V: 'Verb',
  A: 'Adjective',
  T: 'Article',
  P: 'Personal Pronoun',
  R: 'Relative Pronoun',
  D: 'Demonstrative',
  C: 'Reciprocal Pronoun',
  K: 'Correlative Pronoun',
  I: 'Interrogative',
  X: 'Indefinite Pronoun',
  Q: 'Correlative/Interrogative',
  F: 'Reflexive Pronoun',
  S: 'Possessive Pronoun',
  ADV: 'Adverb',
  CONJ: 'Conjunction',
  COND: 'Conditional',
  PRT: 'Particle',
  PREP: 'Preposition',
  INJ: 'Interjection',
  ARAM: 'Aramaic',
  HEB: 'Hebrew',
  'N-PRI': 'Proper Noun (Indecl.)',
  'N-LI': 'Letter (Indecl.)',
  'N-OI': 'Noun (Indecl.)',
};

const CASE_SHORT: Record<string, string> = {
  N: 'Nom',
  G: 'Gen',
  D: 'Dat',
  A: 'Acc',
  V: 'Voc',
};

const CASE_FULL: Record<string, string> = {
  N: 'Nominative',
  G: 'Genitive',
  D: 'Dative',
  A: 'Accusative',
  V: 'Vocative',
};

const NUM_SHORT: Record<string, string> = { S: 'Sg', P: 'Pl' };
const NUM_FULL: Record<string, string> = { S: 'Singular', P: 'Plural' };

const GEN_SHORT: Record<string, string> = { M: 'M', F: 'F', N: 'N' };
const GEN_FULL: Record<string, string> = { M: 'Masculine', F: 'Feminine', N: 'Neuter' };

const TENSE_FULL: Record<string, string> = {
  P: 'Present',
  I: 'Imperfect',
  F: 'Future',
  A: 'Aorist',
  R: 'Perfect',
  L: 'Pluperfect',
  '2A': '2nd Aorist',
  '2F': '2nd Future',
  '2R': '2nd Perfect',
  '2L': '2nd Pluperfect',
};

const TENSE_SHORT: Record<string, string> = {
  P: 'Pres',
  I: 'Impf',
  F: 'Fut',
  A: 'Aor',
  R: 'Perf',
  L: 'Plupf',
  '2A': '2Aor',
  '2F': '2Fut',
  '2R': '2Perf',
  '2L': '2Plupf',
};

const VOICE_FULL: Record<string, string> = {
  A: 'Active',
  M: 'Middle',
  P: 'Passive',
  E: 'Middle/Passive',
  D: 'Middle Deponent',
  O: 'Passive Deponent',
  N: 'Mid/Pass Deponent',
  Q: 'Impersonal Active',
};

const VOICE_SHORT: Record<string, string> = {
  A: 'Act',
  M: 'Mid',
  P: 'Pass',
  E: 'Mid/Pass',
  D: 'Mid Dep',
  O: 'Pass Dep',
  N: 'Dep',
  Q: 'Impers',
};

const MOOD_FULL: Record<string, string> = {
  I: 'Indicative',
  S: 'Subjunctive',
  O: 'Optative',
  M: 'Imperative',
  N: 'Infinitive',
  P: 'Participle',
};

const MOOD_SHORT: Record<string, string> = {
  I: 'Ind',
  S: 'Subj',
  O: 'Opt',
  M: 'Impv',
  N: 'Inf',
  P: 'Ptcp',
};

const PERSON_FULL: Record<string, string> = { '1': '1st', '2': '2nd', '3': '3rd' };

function decodeCaseNumGen(seg: string): { short: string; full: string } | null {
  if (!seg) return null;
  let rest = seg;
  let personPrefix = '';
  let possessorNum = '';
  if (/^[123]/.test(rest)) {
    personPrefix = rest[0];
    rest = rest.slice(1);
    // Possessive pronouns encode possessor number before case-number-gender (e.g. S-1SASN = 1st Sg possessor, Acc Sg Neuter)
    if (rest.length === 4 && (rest[0] === 'S' || rest[0] === 'P') && CASE_SHORT[rest[1]]) {
      possessorNum = rest[0];
      rest = rest.slice(1);
    }
  }
  const c = rest[0];
  const n = rest[1];
  const g = rest[2];
  const shortParts: string[] = [];
  const fullParts: string[] = [];

  if (personPrefix && PERSON_FULL[personPrefix]) {
    if (possessorNum && NUM_SHORT[possessorNum]) {
      shortParts.push(`${PERSON_FULL[personPrefix]} ${NUM_SHORT[possessorNum]}`);
      fullParts.push(`${PERSON_FULL[personPrefix]} Person ${NUM_FULL[possessorNum]}`);
    } else {
      shortParts.push(PERSON_FULL[personPrefix]);
      fullParts.push(`${PERSON_FULL[personPrefix]} Person`);
    }
  }
  if (c && CASE_SHORT[c]) {
    shortParts.push(CASE_SHORT[c]);
    fullParts.push(CASE_FULL[c]);
  }
  if (n && NUM_SHORT[n]) {
    shortParts.push(NUM_SHORT[n]);
    fullParts.push(NUM_FULL[n]);
  }
  if (g && GEN_SHORT[g]) {
    shortParts.push(GEN_SHORT[g]);
    fullParts.push(GEN_FULL[g]);
  }

  if (shortParts.length === 0) return null;
  return { short: shortParts.join(' '), full: fullParts.join(' ') };
}

/**
 * Decode a Robinson Morphological Analysis Code (e.g. "V-RPP-NPM", "N-DSF", "T-GSF", "PREP")
 * into concise tile display + full scholarly explanation.
 */
export function decodeRobinsonParsing(rawCode: string): { short: string; full: string } {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) return { short: '', full: '' };

  // Handle exact indeclinable / simple tags first
  if (POS_MAP[code]) {
    return { short: POS_MAP[code], full: POS_MAP[code] };
  }
  if (code === 'PRT-N') return { short: 'Neg Particle', full: 'Negative Particle' };
  if (code === 'PRT-I') return { short: 'Interrog Particle', full: 'Interrogative Particle' };
  if (code === 'ADV-N') return { short: 'Neg Adverb', full: 'Negative Adverb' };
  if (code === 'ADV-C') return { short: 'Adv · Comp', full: 'Adverb — Comparative' };
  if (code === 'ADV-S') return { short: 'Adv · Superl', full: 'Adverb — Superlative' };
  if (code === 'ADV-I') return { short: 'Interrog Adv', full: 'Interrogative Adverb' };
  if (code === 'ADV-K') return { short: 'Correl Adv', full: 'Correlative Adverb' };
  if (code === 'CONJ-N') return { short: 'Neg Conj', full: 'Negative Conjunction' };
  if (code === 'COND-K') return { short: 'Cond · Crasis', full: 'Conditional (Crasis)' };

  const parts = code.split('-');
  const posKey = parts[0];
  const posLabel = POS_MAP[posKey];

  if (posKey === 'V' && parts.length >= 2) {
    let tvm = parts[1];
    let tenseKey = '';
    if (tvm.startsWith('2')) {
      tenseKey = tvm.slice(0, 2);
      tvm = tvm.slice(2);
    } else {
      tenseKey = tvm[0] || '';
      tvm = tvm.slice(1);
    }
    const voiceKey = tvm[0] || '';
    const moodKey = tvm[1] || '';

    const tShort = TENSE_SHORT[tenseKey] || tenseKey;
    const tFull = TENSE_FULL[tenseKey] || tenseKey;
    const vShort = VOICE_SHORT[voiceKey] || voiceKey;
    const vFull = VOICE_FULL[voiceKey] || voiceKey;
    const mShort = MOOD_SHORT[moodKey] || moodKey;
    const mFull = MOOD_FULL[moodKey] || moodKey;

    const tail = parts[2] || '';
    const dialect = parts[3] === 'ATT' ? 'Attic' : '';
    let tailShort = '';
    let tailFull = '';

    if (tail) {
      if (/^[123][SP]$/.test(tail)) {
        tailShort = `${PERSON_FULL[tail[0]]} ${NUM_SHORT[tail[1]]}`;
        tailFull = `${PERSON_FULL[tail[0]]} Person ${NUM_FULL[tail[1]]}`;
      } else {
        const cng = decodeCaseNumGen(tail);
        if (cng) {
          tailShort = cng.short;
          tailFull = cng.full;
        }
      }
    }

    const short = [`${tShort} ${vShort} ${mShort}`, tailShort].filter(Boolean).join(' · ');
    const full = [`Verb — ${tFull} ${vFull} ${mFull}`, tailFull, dialect]
      .filter(Boolean)
      .join(', ');
    return { short, full };
  }

  if (posLabel && parts.length >= 2) {
    const cng = decodeCaseNumGen(parts[1]);
    const suffix = parts[2];
    const extraShort = suffix === 'C' ? 'Comp' : suffix === 'S' ? 'Superl' : '';
    const extraFull = suffix === 'C' ? 'Comparative' : suffix === 'S' ? 'Superlative' : '';

    if (cng) {
      const compactPos =
        posLabel === 'Personal Pronoun'
          ? 'Pron'
          : posLabel === 'Possessive Pronoun'
            ? 'Poss Pron'
            : posLabel;
      const short = [compactPos, cng.short, extraShort].filter(Boolean).join(' · ');
      const full = [`${posLabel} — ${cng.full}`, extraFull].filter(Boolean).join(', ');
      return { short, full };
    }
  }

  return { short: code, full: code };
}
