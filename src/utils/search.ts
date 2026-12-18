const CYRILLIC_TO_LATIN: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: 'o',
  қ: 'q',
  ғ: 'g',
  ҳ: 'h',
};

const BILINGUAL_SYNONYMS: readonly [string, string][] = [
  ['dizayn', 'design'],
  ['verstka', 'layout'],
  ['perevod', 'tarjima'],
  ['perevod', 'translate'],
  ['portfel', 'portfolio'],
  ['piton', 'python'],
  ['kofeynya', 'qahvaxona'],
  ['banner', 'oblozhka'],
  ['muqova', 'oblozhka'],
  ['menyu', 'menu'],
  ['shkola', 'maktab'],
  ['klub', 'club'],
];

/**
 * Normalizes Cyrillic, Uzbek Latin, and English/Latin text into a comparable Latin form
 * so queries like "dizayn" match "дизайн", and "verstka" matches "вёрстка".
 */
export function normalizeForSearch(input: string): string {
  const lowered = input
    .toLowerCase()
    .replace(/o['‘’`ʻ]/g, 'o')
    .replace(/g['‘’`ʻ]/g, 'g')
    .replace(/['‘’`ʻ]/g, '')
    .trim();

  let out = '';
  for (const ch of lowered) {
    if (ch in CYRILLIC_TO_LATIN) {
      out += CYRILLIC_TO_LATIN[ch];
    } else {
      out += ch;
    }
  }

  // Collapse double vowels/phonetic equivalents and normalize "ё" ("yo") -> "e" for Latin typing like "verstka"
  return out
    .replace(/shch/g, 'sh')
    .replace(/yo/g, 'e')
    .replace(/iy/g, 'y')
    .replace(/y(?=[aeiou]|$)/g, 'y')
    .replace(/\s+/g, ' ');
}

function expandTokens(normalized: string): string[] {
  const tokens = normalized.split(' ').filter(Boolean);
  const expanded = new Set<string>(tokens);

  for (const token of tokens) {
    for (const [a, b] of BILINGUAL_SYNONYMS) {
      if (token.includes(a)) expanded.add(token.replace(a, b));
      if (token.includes(b)) expanded.add(token.replace(b, a));
    }
    // Strip common trailing vowel inflection so "verstka" matches "вёрстке" / "вёрстку"
    if (token.length >= 5 && /[aeiuy]$/.test(token)) {
      expanded.add(token.slice(0, -1));
    }
  }

  return Array.from(expanded);
}

export function matchesSearchQuery(query: string, fields: readonly string[]): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;

  const normalizedHaystack = normalizeForSearch(fields.join(' '));
  const normalizedQuery = normalizeForSearch(trimmed);

  if (normalizedHaystack.includes(normalizedQuery)) {
    return true;
  }

  const queryTerms = normalizedQuery.split(' ').filter(Boolean);
  return queryTerms.every((term) => {
    const variants = expandTokens(term);
    return variants.some((v) => normalizedHaystack.includes(v));
  });
}
