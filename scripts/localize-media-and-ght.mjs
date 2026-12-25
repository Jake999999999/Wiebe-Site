import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import * as he from 'he';

const ROOT = process.cwd();
const PUBLIC_MEDIA_DIR = path.join(ROOT, 'public', 'media');
const PUBLIC_DOWNLOADS_DIR = path.join(ROOT, 'public', 'downloads');
const PUBLIC_GHT_DIR = path.join(ROOT, 'public', 'ght');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');

fs.mkdirSync(PUBLIC_MEDIA_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DOWNLOADS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_GHT_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// 1. All 31 Essay Images -> Local Compressed WebP + Descriptive Alt Text
// ---------------------------------------------------------------------------
const MEDIA_ASSETS = [
  { file: 'Acts_2-38.png', slug: 'acts-2-38', alt: 'Grammatical diagram of Acts 2:38 showing Greek verb and pronoun alignment for repentance and baptism' },
  { file: '1_Peter_3_20-21_annotated.png', slug: '1-peter-3-20-21-annotated', alt: 'Annotated Greek and English diagram of 1 Peter 3:20-21 comparing Noah’s ark and antitype baptism' },
  { file: 'Type_vs_Anti-type.jpg', slug: 'type-vs-anti-type', alt: 'Diagram contrasting biblical type and anti-type correspondence in 1 Peter 3:21' },
  { file: 'body_parts_per_1_Cor_12_titled_annotated.png', slug: 'body-parts-1-cor-12', alt: 'Annotated anatomical chart mapping spiritual gifts and roles to body parts in 1 Corinthians 12' },
  { file: 'Erasmus_Matt_5-32.jpg', slug: 'erasmus-matt-5-32', alt: 'Historical manuscript scan of Erasmus’s Greek-Latin New Testament at Matthew 5:32' },
  { file: '1_Cor_11_27-34_annotated.png', slug: '1-cor-11-27-34-annotated', alt: 'Annotated structural breakdown of 1 Corinthians 11:27-34 on discerning the Lord’s body' },
  { file: '52798304886_2160141280_o.jpg', slug: 'grace-through-faith-ephesians-2-8', alt: 'Grammatical gender agreement diagram illustrating Ephesians 2:8 grace, faith, and neuter pronoun touto' },
  { file: 'electromagnetic_wave.png', slug: 'electromagnetic-wave', alt: 'Diagram of perpendicular electric and magnetic fields propagating as an electromagnetic wave' },
  { file: 'electromagnetic_spectrum.png', slug: 'electromagnetic-spectrum', alt: 'Chart of the electromagnetic spectrum comparing non-ionizing radio and microwave frequencies to ionizing radiation' },
  { file: '2x_H2O_with_angle.png', slug: 'h2o-molecules-angle', alt: 'Molecular diagram showing two polar H2O water molecules and their bond angle' },
  { file: 'microwave_oven.png', slug: 'microwave-oven-diagram', alt: 'Cross-section diagram illustrating how a domestic microwave oven heats food using 2.45 GHz waves' },
  { file: 'MicroWaveNuke_550x362.jpg', slug: 'microwave-nuke-comparison', alt: 'Illustration contrasting non-ionizing microwave heating with ionizing nuclear radiation' },
  { file: 'radio_transmitter_receiver.png', slug: 'radio-transmitter-receiver', alt: 'Schematic diagram of a radio transmitter antenna and receiver circuit' },
  { file: 'light_bulb_with_hand.jpg', slug: 'light-bulb-with-hand', alt: 'Photograph demonstrating thermal radiant energy felt by a hand held near an incandescent light bulb' },
  { file: 'black_sphere_150_100-hand.png', slug: 'inverse-square-sphere-150', alt: 'Inverse-square law illustration of energy density across a sphere of radius 150 units' },
  { file: 'black_sphere_400_100-hand.png', slug: 'inverse-square-sphere-400', alt: 'Inverse-square law illustration showing sharply reduced power density across a larger sphere of radius 400 units' },
  { file: 'light_bulb_far_radius.jpg', slug: 'light-bulb-far-radius', alt: 'Illustration of radiant intensity falling off with distance according to the inverse-square law' },
  { file: 'hands_over_WiFi_antenna.jpg', slug: 'hands-over-wifi-antenna', alt: 'Photograph of hands positioned near a Wi-Fi router antenna to illustrate low transmit power' },
  { file: 'me_near_WiFi.jpg', slug: 'garth-near-wifi-router', alt: 'Photograph of Garth Wiebe measuring radio-frequency field strength next to a Wi-Fi access point' },
  { file: 'me_near_a_cell_tower.jpg', slug: 'garth-near-cell-tower', alt: 'Photograph of Garth Wiebe standing beneath a cellular tower while taking RF meter readings' },
  { file: 'Ndupawa_pool_patio_view.jpg', slug: 'ndupawa-pool-patio-view', alt: 'Outdoor patio view showing distance to a nearby cellular tower during RF field measurements' },
  { file: 'Ndupawa_pool-tower_annotated.jpg', slug: 'ndupawa-pool-tower-annotated', alt: 'Annotated photograph highlighting the cellular tower antennas and measurement line of sight' },
  { file: 'Ndupawa_cell-WiFi_readings.jpg', slug: 'ndupawa-cell-wifi-readings', alt: 'RF meter display comparing measured cellular and Wi-Fi power density readings' },
  { file: 'Kenner_Easy_Bake_Oven.jpg', slug: 'easy-bake-oven-comparison', alt: 'Photograph of a Kenner Easy-Bake Oven illustrating wattage and heat output from an incandescent bulb' },
  { file: 'man_sunbathing.jpg', slug: 'man-sunbathing-solar-energy', alt: 'Illustration comparing ambient solar irradiance on a sunbathing person to wireless RF power' },
  { file: 'man_sunbathing_per_square_inch.jpg', slug: 'man-sunbathing-per-sq-inch', alt: 'Annotated illustration showing solar power density per square inch compared against cellular signals' },
  { file: 'ems.jpg', slug: 'electromagnetic-spectrum-overview', alt: 'Reference chart of electromagnetic spectrum wavelengths, frequencies, and photon energies' },
  { file: 'cart_sucked_into_MRI.jpg', slug: 'cart-pulled-into-mri', alt: 'Photograph illustrating strong static magnetic fields pulling a ferromagnetic cart into an MRI scanner' },
  { file: 'bible.png', slug: 'open-bible-icon', alt: 'Illustration of an open Bible accompanying Garth Wiebe’s closing scripture note' },
  { file: 'cell_tower_triangulation.jpg', slug: 'cell-tower-triangulation', alt: 'Diagram showing how intersecting signal radii from multiple towers triangulate a position' },
  { file: 'Mankato_MN_satellite_view.jpg', slug: 'mankato-mn-satellite-view', alt: 'Satellite view of Mankato, Minnesota demonstrating observational GPS positioning accuracy' },
];

async function localizeMedia() {
  console.log(`\n[1/4] Localizing & compressing ${MEDIA_ASSETS.length} essay images to WebP...`);
  const mediaMap = {};
  let totalOrigBytes = 0;
  let totalWebpBytes = 0;

  for (const item of MEDIA_ASSETS) {
    const srcUrl = `https://www.wiebefamily.org/${item.file}`;
    const outFile = `${item.slug}.webp`;
    const outPath = path.join(PUBLIC_MEDIA_DIR, outFile);
    const localUrl = `/media/${outFile}`;

    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 100) {
      mediaMap[srcUrl.toLowerCase()] = { localPath: localUrl, alt: item.alt };
      totalWebpBytes += fs.statSync(outPath).size;
      continue;
    }

    const res = await fetch(srcUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WiebeArchiveModernizer/1.0)' },
    });
    if (!res.ok) {
      console.warn(`  WARN: Failed to fetch ${srcUrl} (${res.status})`);
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    totalOrigBytes += buf.length;
    const tmpPath = path.join(PUBLIC_MEDIA_DIR, `_tmp_${item.file}`);
    fs.writeFileSync(tmpPath, buf);

    try {
      execFileSync('convert', [
        tmpPath,
        '-auto-orient',
        '-resize',
        '1400x1400>',
        '-strip',
        '-quality',
        '82',
        outPath,
      ]);
      const webpSize = fs.statSync(outPath).size;
      totalWebpBytes += webpSize;
      mediaMap[srcUrl.toLowerCase()] = { localPath: localUrl, alt: item.alt };
    } catch (err) {
      console.warn(`  WARN: convert failed for ${item.file}, keeping original:`, err.message);
      const fallbackPath = path.join(PUBLIC_MEDIA_DIR, item.file);
      fs.renameSync(tmpPath, fallbackPath);
      mediaMap[srcUrl.toLowerCase()] = { localPath: `/media/${item.file}`, alt: item.alt };
      continue;
    } finally {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    }
  }

  fs.writeFileSync(path.join(DATA_DIR, 'local-media-map.json'), JSON.stringify(mediaMap, null, 2));
  console.log(
    `  Done! Localized ${Object.keys(mediaMap).length}/${MEDIA_ASSETS.length} images. WebP total: ${(totalWebpBytes / 1024).toFixed(0)} KB` +
      (totalOrigBytes > 0 ? ` (down from ${(totalOrigBytes / 1024).toFixed(0)} KB raw)` : ''),
  );
}

// ---------------------------------------------------------------------------
// 2. Download theoph1.pdf locally
// ---------------------------------------------------------------------------
async function localizePdf() {
  console.log('\n[2/4] Downloading theoph1.pdf locally...');
  const outPath = path.join(PUBLIC_DOWNLOADS_DIR, 'theoph1.pdf');
  const res = await fetch('https://www.wiebefamily.org/theoph1.pdf', {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WiebeArchiveModernizer/1.0)' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch theoph1.pdf: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
  console.log(`  Saved /public/downloads/theoph1.pdf (${(buf.length / 1024).toFixed(0)} KB)`);
}

// ---------------------------------------------------------------------------
// 3. Generate Compliant PWA Icons (SVG + 180/192/512/Maskable PNGs)
// ---------------------------------------------------------------------------
function generatePwaIcons() {
  console.log('\n[3/4] Generating crisp PWA icons (SVG + PNG 180, 192, 512, maskable 512)...');

  // Standard icon (rounded scholarly emblem)
  const standardSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" rx="96" fill="#1e3a8a"/>
  <rect x="28" y="28" width="456" height="456" rx="72" fill="none" stroke="#93c5fd" stroke-opacity="0.35" stroke-width="6"/>
  <text x="256" y="330" text-anchor="middle" font-family="DejaVu Serif, Georgia, serif" font-size="270" font-weight="700" fill="#fafaf8">W</text>
  <line x1="146" y1="382" x2="366" y2="382" stroke="#bfdbfe" stroke-opacity="0.7" stroke-width="8" stroke-linecap="round"/>
</svg>`;

  // Maskable icon: full-bleed solid background with >=15% safe-zone margin (central ~70% icon)
  const maskableSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#1e3a8a"/>
  <rect x="76" y="76" width="360" height="360" rx="56" fill="none" stroke="#93c5fd" stroke-opacity="0.35" stroke-width="5"/>
  <text x="256" y="314" text-anchor="middle" font-family="DejaVu Serif, Georgia, serif" font-size="200" font-weight="700" fill="#fafaf8">W</text>
  <line x1="176" y1="356" x2="336" y2="356" stroke="#bfdbfe" stroke-opacity="0.7" stroke-width="7" stroke-linecap="round"/>
</svg>`;

  const iconSvgPath = path.join(PUBLIC_DIR, 'icon.svg');
  fs.writeFileSync(iconSvgPath, standardSvg, 'utf8');

  const fontPath = path.join(PUBLIC_DIR, 'fonts', 'DejaVuSerif-Bold.ttf');

  // Render crisp 512x512 standard icon using ImageMagick native vector & font rendering
  const pwa512 = path.join(PUBLIC_DIR, 'pwa-512x512.png');
  execFileSync('convert', [
    '-size', '512x512',
    'xc:none',
    '-fill', '#1e3a8a',
    '-draw', 'roundrectangle 0,0 511,511 96,96',
    '-fill', 'none',
    '-stroke', 'rgba(147,197,253,0.4)',
    '-strokewidth', '6',
    '-draw', 'roundrectangle 28,28 483,483 72,72',
    '-stroke', 'none',
    '-fill', '#fafaf8',
    '-font', fontPath,
    '-pointsize', '255',
    '-gravity', 'center',
    '-annotate', '+0-14', 'W',
    '-fill', 'rgba(191,219,254,0.8)',
    '-draw', 'roundrectangle 146,384 366,392 4,4',
    pwa512,
  ]);

  // 192x192 standard icon
  execFileSync('convert', [pwa512, '-resize', '192x192', path.join(PUBLIC_DIR, 'pwa-192x192.png')]);

  // 180x180 iOS apple-touch-icon (opaque full-bleed background as required by iOS Safari)
  execFileSync('convert', [
    '-size', '512x512',
    'xc:#1e3a8a',
    '-fill', 'none',
    '-stroke', 'rgba(147,197,253,0.35)',
    '-strokewidth', '6',
    '-draw', 'roundrectangle 28,28 483,483 56,56',
    '-stroke', 'none',
    '-fill', '#fafaf8',
    '-font', fontPath,
    '-pointsize', '250',
    '-gravity', 'center',
    '-annotate', '+0-14', 'W',
    '-fill', 'rgba(191,219,254,0.8)',
    '-draw', 'roundrectangle 146,384 366,392 4,4',
    '-resize', '180x180',
    path.join(PUBLIC_DIR, 'apple-touch-icon.png'),
  ]);

  // 512x512 maskable icon (full-bleed #1e3a8a with >=15% safe-zone padding around inner mark)
  execFileSync('convert', [
    '-size', '512x512',
    'xc:#1e3a8a',
    '-fill', 'none',
    '-stroke', 'rgba(147,197,253,0.38)',
    '-strokewidth', '5',
    '-draw', 'roundrectangle 82,82 430,430 56,56',
    '-stroke', 'none',
    '-fill', '#fafaf8',
    '-font', fontPath,
    '-pointsize', '186',
    '-gravity', 'center',
    '-annotate', '+0-10', 'W',
    '-fill', 'rgba(191,219,254,0.8)',
    '-draw', 'roundrectangle 178,354 334,361 3,3',
    path.join(PUBLIC_DIR, 'pwa-maskable-512x512.png'),
  ]);

  console.log('  Created icon.svg, pwa-192x192.png, pwa-512x512.png, pwa-maskable-512x512.png, apple-touch-icon.png');
}

// ---------------------------------------------------------------------------
// 4. Parse Full 27-Book, 260-Chapter GHT New Testament + Public-Domain WEB
// ---------------------------------------------------------------------------
const NT_BOOKS = [
  { id: 'MAT', name: 'Matthew', ghtPrefix: 'Matt', webFile: 'matthew', chapters: 28 },
  { id: 'MRK', name: 'Mark', ghtPrefix: 'Mark', webFile: 'mark', chapters: 16 },
  { id: 'LUK', name: 'Luke', ghtPrefix: 'Luke', webFile: 'luke', chapters: 24 },
  { id: 'JHN', name: 'John', ghtPrefix: 'John', webFile: 'john', chapters: 21 },
  { id: 'ACT', name: 'Acts', ghtPrefix: 'Acts', webFile: 'acts', chapters: 28 },
  { id: 'ROM', name: 'Romans', ghtPrefix: 'Rom', webFile: 'romans', chapters: 16 },
  { id: '1CO', name: '1 Corinthians', ghtPrefix: '1Cor', webFile: '1corinthians', chapters: 16 },
  { id: '2CO', name: '2 Corinthians', ghtPrefix: '2Cor', webFile: '2corinthians', chapters: 13 },
  { id: 'GAL', name: 'Galatians', ghtPrefix: 'Gal', webFile: 'galatians', chapters: 6 },
  { id: 'EPH', name: 'Ephesians', ghtPrefix: 'Eph', webFile: 'ephesians', chapters: 6 },
  { id: 'PHP', name: 'Philippians', ghtPrefix: 'Phil', webFile: 'philippians', chapters: 4 },
  { id: 'COL', name: 'Colossians', ghtPrefix: 'Col', webFile: 'colossians', chapters: 4 },
  { id: '1TH', name: '1 Thessalonians', ghtPrefix: '1Thess', webFile: '1thessalonians', chapters: 5 },
  { id: '2TH', name: '2 Thessalonians', ghtPrefix: '2Thess', webFile: '2thessalonians', chapters: 3 },
  { id: '1TI', name: '1 Timothy', ghtPrefix: '1Tim', webFile: '1timothy', chapters: 6 },
  { id: '2TI', name: '2 Timothy', ghtPrefix: '2Tim', webFile: '2timothy', chapters: 4 },
  { id: 'TIT', name: 'Titus', ghtPrefix: 'Titus', webFile: 'titus', chapters: 3 },
  { id: 'PHM', name: 'Philemon', ghtPrefix: 'Phlm', webFile: 'philemon', chapters: 1 },
  { id: 'HEB', name: 'Hebrews', ghtPrefix: 'Heb', webFile: 'hebrews', chapters: 13 },
  { id: 'JAS', name: 'James', ghtPrefix: 'Jas', webFile: 'james', chapters: 5 },
  { id: '1PE', name: '1 Peter', ghtPrefix: '1Pet', webFile: '1peter', chapters: 5 },
  { id: '2PE', name: '2 Peter', ghtPrefix: '2Pet', webFile: '2peter', chapters: 3 },
  { id: '1JN', name: '1 John', ghtPrefix: '1John', webFile: '1john', chapters: 5 },
  { id: '2JN', name: '2 John', ghtPrefix: '2John', webFile: '2john', chapters: 1 },
  { id: '3JN', name: '3 John', ghtPrefix: '3John', webFile: '3john', chapters: 1 },
  { id: 'JUD', name: 'Jude', ghtPrefix: 'Jude', webFile: 'jude', chapters: 1 },
  { id: 'REV', name: 'Revelation', ghtPrefix: 'Rev', webFile: 'revelation', chapters: 22 },
];

// Map any GHT chapter tag abbreviation variant (e.g. "1 Cor", "1Cor", "Philemon", "1 Peter", "1Pet", "James", "Jas")
const GHT_LABEL_TO_BOOK = new Map();
for (const b of NT_BOOKS) {
  const variants = [
    b.name,
    b.ghtPrefix,
    b.name.replace(/\s+/g, ''),
    b.ghtPrefix.replace(/^(\d)/, '$1 '),
  ];
  // Extra known variants in GHT.htm
  if (b.id === '1PE') variants.push('1Peter', '1 Peter', '1Pet', '1 Pet');
  if (b.id === '2PE') variants.push('2Peter', '2 Peter', '2Pet', '2 Pet');
  if (b.id === 'PHM') variants.push('Philemon', 'Philem', 'Phm');
  if (b.id === 'JAS') variants.push('James', 'Jas');
  if (b.id === '1JN') variants.push('1John', '1 John', '1Jn');
  if (b.id === '2JN') variants.push('2John', '2 John', '2Jn');
  if (b.id === '3JN') variants.push('3John', '3 John', '3Jn');
  if (b.id === '1TH') variants.push('1Thess', '1 Thess', '1Th');
  if (b.id === '2TH') variants.push('2Thess', '2 Thess', '2Th');
  if (b.id === '1TI') variants.push('1Tim', '1 Tim');
  if (b.id === '2TI') variants.push('2Tim', '2 Tim');
  if (b.id === '1CO') variants.push('1Cor', '1 Cor');
  if (b.id === '2CO') variants.push('2Cor', '2 Cor');
  if (b.id === 'TIT') variants.push('Tit', 'Titus');
  for (const v of variants) {
    GHT_LABEL_TO_BOOK.set(v.toLowerCase().replace(/\s+/g, ''), b);
  }
}

function stripTagsToCleanText(html) {
  return he
    .decode(
      html
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<[^>]+>/g, ''),
    )
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchWebBookVerses(webFile) {
  const url = `https://raw.githubusercontent.com/TehShrike/world-english-bible/master/json/${webFile}.json`;
  const res = await fetch(url);
  if (!res.ok) return {};
  const arr = await res.json();
  // Group by `${chapter}:${verse}`
  const map = {};
  for (const chunk of arr) {
    if ((chunk.type === 'paragraph text' || chunk.type === 'line text') && chunk.chapterNumber && chunk.verseNumber && chunk.value) {
      const key = `${chunk.chapterNumber}:${chunk.verseNumber}`;
      map[key] = (map[key] ? map[key] + ' ' : '') + chunk.value.replace(/\s+/g, ' ').trim();
    }
  }
  return map;
}

async function buildFullGhtBooks() {
  console.log('\n[4/4] Extracting full 27-book, 260-chapter GHT New Testament + Public-Domain WEB comparison...');
  const res = await fetch('https://www.wiebefamily.org/GHT.htm', {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WiebeArchiveModernizer/1.0)' },
  });
  if (!res.ok) throw new Error(`Failed to fetch GHT.htm: ${res.status}`);
  const html = await res.text();

  // Find every `<p class="NT">...<b>[Book Chapter]</b>...</p>` paragraph in GHT.htm
  const ntParaRegex = /<p\s+class=["']?NT["']?[^>]*>([\s\S]*?)<\/p>/gi;
  const chaptersByBook = {};
  for (const b of NT_BOOKS) chaptersByBook[b.id] = {};

  let matchedChapters = 0;
  let totalVerses = 0;
  let m;
  while ((m = ntParaRegex.exec(html)) !== null) {
    const inner = m[1];
    // Look for chapter header marker like <b>[Matt 1]</b> or <b>[1 John 3]</b> or <b>[Jude]</b> or <b>[Phlm 1]</b>
    const chapMatch = inner.match(/<b>\s*\[([1-3]?\s*[A-Za-z]+)(?:\s+(\d+))?\]\s*<\/b>/i);
    if (!chapMatch) continue;
    const rawBook = chapMatch[1].replace(/\s+/g, '').toLowerCase();
    const book = GHT_LABEL_TO_BOOK.get(rawBook);
    if (!book) {
      console.warn('  Unrecognized GHT chapter marker:', chapMatch[0]);
      continue;
    }
    const chapterNum = chapMatch[2] ? parseInt(chapMatch[2], 10) : 1;
    const afterHeader = inner.slice(chapMatch.index + chapMatch[0].length);

    // Split verses by [:1], [:2], [:3]...
    const verseRegex = /\[:(\d+)\]/g;
    const positions = [];
    let vm;
    while ((vm = verseRegex.exec(afterHeader)) !== null) {
      positions.push({ verseNum: parseInt(vm[1], 10), start: vm.index, end: vm.index + vm[0].length });
    }
    if (positions.length === 0) continue;

    const verses = [];
    for (let i = 0; i < positions.length; i++) {
      const cur = positions[i];
      const nextStart = i + 1 < positions.length ? positions[i + 1].start : afterHeader.length;
      const rawVerseHtml = afterHeader.slice(cur.end, nextStart);
      const cleanVerse = stripTagsToCleanText(rawVerseHtml);
      if (!cleanVerse) continue;
      verses.push({
        verse: cur.verseNum,
        ght: cleanVerse,
      });
    }

    if (verses.length > 0) {
      // Some chapters may be split across multiple <p class="NT"> paragraphs (rare); merge cleanly
      if (!chaptersByBook[book.id][chapterNum]) {
        chaptersByBook[book.id][chapterNum] = [];
        matchedChapters++;
      }
      chaptersByBook[book.id][chapterNum].push(...verses);
      totalVerses += verses.length;
    }
  }

  // Fetch WEB public-domain Regular English for all 27 books in parallel batches of 6
  const webMaps = {};
  for (let i = 0; i < NT_BOOKS.length; i += 6) {
    const batch = NT_BOOKS.slice(i, i + 6);
    const results = await Promise.all(batch.map((b) => fetchWebBookVerses(b.webFile)));
    batch.forEach((b, idx) => {
      webMaps[b.id] = results[idx];
    });
  }

  const indexSummary = [];
  let webMatchedCount = 0;

  for (const book of NT_BOOKS) {
    const webMap = webMaps[book.id] || {};
    const chapNums = Object.keys(chaptersByBook[book.id])
      .map((n) => parseInt(n, 10))
      .sort((a, b) => a - b);

    const chaptersOut = {};
    let bookVerseCount = 0;

    for (const cNum of chapNums) {
      // Deduplicate verse numbers while preserving order
      const seenV = new Map();
      for (const v of chaptersByBook[book.id][cNum]) {
        if (seenV.has(v.verse)) {
          seenV.set(v.verse, `${seenV.get(v.verse)} ${v.ght}`);
        } else {
          seenV.set(v.verse, v.ght);
        }
      }

      const list = [...seenV.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([vNum, ghtText]) => {
          const webText = webMap[`${cNum}:${vNum}`] || '';
          if (webText) webMatchedCount++;
          return {
            v: vNum,
            ght: ghtText,
            web: webText,
          };
        });

      chaptersOut[String(cNum)] = list;
      bookVerseCount += list.length;
    }

    const bookPayload = {
      bookId: book.id,
      name: book.name,
      chapterCount: chapNums.length,
      verseCount: bookVerseCount,
      chapters: chaptersOut,
    };

    fs.writeFileSync(path.join(PUBLIC_GHT_DIR, `${book.id}.json`), JSON.stringify(bookPayload));
    indexSummary.push({
      bookId: book.id,
      name: book.name,
      chapters: chapNums.length,
      verses: bookVerseCount,
    });
  }

  fs.writeFileSync(
    path.join(PUBLIC_GHT_DIR, 'index.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), totalChapters: matchedChapters, totalVerses, books: indexSummary }, null, 2),
  );

  console.log(`  Extracted ${matchedChapters}/260 chapters, ${totalVerses} GHT verses (${webMatchedCount} matched with public-domain WEB Regular English)!`);
  const missingBooks = indexSummary.filter((b) => b.chapters === 0);
  if (missingBooks.length > 0) {
    console.warn('  WARN: Books with 0 chapters parsed:', missingBooks);
  }
}

async function main() {
  await localizeMedia();
  await localizePdf();
  generatePwaIcons();
  await buildFullGhtBooks();
  console.log('\nAll assets, icons, PDF mirror, and full 27-book GHT JSONs generated cleanly!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
