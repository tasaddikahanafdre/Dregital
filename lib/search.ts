/**
 * Shared client/server smart search utilities for Dregital.
 * Provides normalization, plural stemming, Bangladesh/Banglish synonym expansion,
 * and bounded Damerau-Levenshtein typo tolerance so misspellings like "earbds" or
 * "smrtwach" still surface relevant products.
 */

export function normalizeSearchStr(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/[-_.,/()&+:;'"!?|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Lightweight English plural/suffix stemmer suitable for ecommerce product titles.
 */
export function stemWord(word: string): string {
  if (!word || word.length < 4) return word;
  // Preserve non-ASCII (e.g. Bangla Unicode) intact
  if (/[^\x00-\x7F]/.test(word)) return word;

  if (word.endsWith('ies') && word.length > 4) {
    return word.slice(0, -3) + 'y';
  }
  if (
    word.length > 4 &&
    (word.endsWith('ches') ||
      word.endsWith('shes') ||
      word.endsWith('sses') ||
      word.endsWith('xes') ||
      word.endsWith('zes'))
  ) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && !word.endsWith('ss') && !word.endsWith('us') && word.length > 3) {
    return word.slice(0, -1);
  }
  return word;
}

const SYNONYM_GROUPS: string[][] = [
  ['earbud', 'earbuds', 'earphone', 'earphones', 'airpod', 'airpods', 'tws', 'headset'],
  ['headphone', 'headphones', 'headset', 'earcup', 'neckband'],
  ['watch', 'watches', 'smartwatch', 'wristwatch', 'ghori'],
  ['charger', 'adapter', 'powerbank', 'cable', 'fastcharger'],
  ['lamp', 'light', 'led', 'nightlight', 'bulb', 'bati', 'torch', 'flashlight'],
  ['flask', 'bottle', 'thermos', 'tumbler', 'mug', 'cup'],
  ['bag', 'backpack', 'duffle', 'handbag', 'purse', 'tote', 'luggage'],
  ['sunglass', 'sunglasses', 'glass', 'glasses', 'eyeglass', 'chasma'],
  ['fan', 'cooler', 'mini fan', 'desk fan', 'cooling'],
  ['vacuum', 'cleaner', 'dust'],
  ['speaker', 'soundbox', 'boombox', 'bluetooth speaker'],
  ['mic', 'microphone', 'wireless mic'],
  ['stand', 'holder', 'mount', 'tripod'],
  ['blender', 'grinder', 'juicer', 'mixer'],
  ['heater', 'warmer', 'room heater'],
  ['keyboard', 'mouse', 'mousepad', 'combo'],
  ['pen', 'pencil', 'clock', 'desk'],
  ['shoe', 'sneaker', 'sneakers', 'sandal', 'slipper'],
  ['shirt', 'tshirt', 'polo', 'panjabi', 'hoodie', 'jacket'],
  ['toy', 'kids', 'baby', 'car', 'puzzle'],
];

const SYNONYM_LOOKUP = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  const normalizedGroup = Array.from(
    new Set(
      group.flatMap((term) => {
        const clean = normalizeSearchStr(term);
        return clean.includes(' ') ? [clean] : [clean, stemWord(clean)];
      })
    )
  );
  for (const term of normalizedGroup) {
    const existing = SYNONYM_LOOKUP.get(term) || [];
    SYNONYM_LOOKUP.set(term, Array.from(new Set([...existing, ...normalizedGroup])));
  }
}

export function getTokenVariants(token: string): string[] {
  const clean = normalizeSearchStr(token);
  if (!clean) return [];
  const stemmed = stemWord(clean);
  const synA = SYNONYM_LOOKUP.get(clean) || [];
  const synB = SYNONYM_LOOKUP.get(stemmed) || [];
  return Array.from(new Set([clean, stemmed, ...synA, ...synB]));
}

/**
 * Optimal string alignment / Damerau-Levenshtein distance with early exit cutoff.
 */
export function damerauDistance(a: string, b: string, maxDist: number = 2): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  const dp: number[][] = Array.from({ length: la + 1 }, () => new Array(lb + 1).fill(0));
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;

  for (let i = 1; i <= la; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + cost);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }

  return dp[la][lb];
}

export interface SearchableFields {
  skuLower: string;
  modelLower: string;
  nameLower: string;
  nameNorm: string;
  nameCompact: string;
  nameWords: Set<string>;
  coreNorm: string;
  coreCompact: string;
  fullNorm: string;
}

export function scoreSearchCandidate(
  entry: SearchableFields,
  rawQ: string,
  normQ: string,
  compactQ: string,
  tokens: string[],
  stockQuantity: number,
  fuzzyReplacements?: Map<string, string>
): { score: number; usedFuzzy: boolean } {
  let score = 0;
  let usedFuzzy = false;

  // 1. SKU / Model exact & substring priority
  if (entry.skuLower === rawQ || (entry.modelLower && entry.modelLower === rawQ)) {
    score += 1200;
  } else if (
    (entry.skuLower && entry.skuLower.includes(rawQ)) ||
    (entry.modelLower && entry.modelLower.includes(rawQ))
  ) {
    score += 600;
  }

  // 2. Direct title phrase / starts-with / compact match
  if (entry.nameLower.includes(rawQ) || entry.nameNorm.includes(normQ)) {
    score += 420;
    if (entry.nameLower.startsWith(rawQ) || entry.nameNorm.startsWith(normQ)) {
      score += 220;
    }
  } else if (compactQ.length >= 3 && entry.nameCompact.includes(compactQ)) {
    score += 260;
  }

  // 3. Token-level scoring (exact + stemmed + synonym + fuzzy rescue)
  if (tokens.length > 0) {
    const tokenPlans = tokens.map((tok) => {
      const variants = getTokenVariants(tok);
      const fuzzyWord = fuzzyReplacements?.get(tok);
      return { tok, variants, fuzzyWord };
    });

    const exactNameHits = tokenPlans.filter((tp) =>
      entry.nameNorm.includes(tp.tok) || entry.nameNorm.includes(stemWord(tp.tok))
    ).length;

    const exactCoreHits = tokenPlans.filter((tp) =>
      entry.coreNorm.includes(tp.tok) || entry.coreNorm.includes(stemWord(tp.tok))
    ).length;

    const synonymCoreHits = tokenPlans.filter((tp) =>
      tp.variants.some((v) => entry.coreNorm.includes(v))
    ).length;

    const fuzzyCoreHits = tokenPlans.filter(
      (tp) =>
        tp.variants.some((v) => entry.coreNorm.includes(v)) ||
        (tp.fuzzyWord ? entry.coreNorm.includes(tp.fuzzyWord) : false)
    ).length;

    if (exactNameHits === tokens.length) {
      score += 200;
      for (const tp of tokenPlans) {
        if (entry.nameWords.has(tp.tok) || entry.nameWords.has(stemWord(tp.tok))) {
          score += 30;
        }
      }
    } else if (
      exactCoreHits === tokens.length ||
      (compactQ.length >= 3 && entry.coreCompact.includes(compactQ))
    ) {
      score += 120;
    } else if (synonymCoreHits === tokens.length) {
      score += 95;
    } else if (tokens.every((t) => entry.fullNorm.includes(t) || entry.fullNorm.includes(stemWord(t)))) {
      score += 55;
    } else if (fuzzyCoreHits === tokens.length) {
      score += 75;
      usedFuzzy = true;
    }
  }

  if (score > 0) {
    if (stockQuantity > 0) score += 20;
  }

  return { score, usedFuzzy };
}

/**
 * Given a set of known catalog vocabulary words and query tokens,
 * finds the closest valid catalog word for any misspelled token (`len >= 3`).
 */
export function buildFuzzyTokenMap(
  tokens: string[],
  vocabulary: Set<string>
): { map: Map<string, string>; correctedQuery: string | null } {
  const map = new Map<string, string>();
  const correctedTokens: string[] = [];
  let changed = false;

  for (const tok of tokens) {
    const stemmed = stemWord(tok);
    if (vocabulary.has(tok) || vocabulary.has(stemmed) || tok.length < 3 || /^\d+$/.test(tok)) {
      correctedTokens.push(tok);
      continue;
    }

    const maxDist = tok.length >= 6 ? 2 : 1;
    let bestWord = '';
    let bestDist = maxDist + 1;

    for (const candidate of vocabulary) {
      if (Math.abs(candidate.length - tok.length) > maxDist) continue;
      // Fast first-char heuristic unless distance 1 allows first-char swap
      if (maxDist > 1 && candidate[0] !== tok[0] && candidate[1] !== tok[0] && candidate[0] !== tok[1]) {
        continue;
      }
      const dist = damerauDistance(tok, candidate, maxDist);
      if (dist < bestDist) {
        bestDist = dist;
        bestWord = candidate;
        if (dist === 1) break;
      }
    }

    if (bestWord && bestDist <= maxDist) {
      map.set(tok, bestWord);
      correctedTokens.push(bestWord);
      changed = true;
    } else {
      correctedTokens.push(tok);
    }
  }

  return {
    map,
    correctedQuery: changed ? correctedTokens.join(' ') : null,
  };
}
