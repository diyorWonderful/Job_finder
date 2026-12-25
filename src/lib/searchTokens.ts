const CYR_TO_LAT: Record<string, string> = {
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
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  қ: 'q',
  ғ: 'g',
  ҳ: 'h',
  ў: 'o',
};

const MAX_DOC_TOKENS = 60;
const MAX_QUERY_TOKENS = 30; // Firestore array-contains-any hard limit

export function normalizeSearchWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[‘’`ʼ']/g, '')
    .replace(/[^a-z0-9а-яёқғҳў]+/gi, ' ')
    .trim();
}

export function transliterateToLatin(input: string): string {
  let out = '';
  for (const ch of input.toLowerCase()) {
    out += ch in CYR_TO_LAT ? CYR_TO_LAT[ch] : ch;
  }
  return out;
}

function splitWords(text: string): string[] {
  const norm = normalizeSearchWord(text);
  if (!norm) return [];
  return norm.split(/\s+/).filter((w) => w.length >= 2);
}

/**
 * Generates normalized search tokens (words + transliteration + short prefixes)
 * for Firestore `search_tokens` array-contains-any queries.
 */
export function buildVacancySearchTokens(fields: Array<string | null | undefined | string[]>): string[] {
  const set = new Set<string>();
  const addWord = (word: string) => {
    const clean = normalizeSearchWord(word).replace(/\s+/g, '');
    if (clean.length < 2) return;
    set.add(clean);
    const lat = transliterateToLatin(clean);
    if (lat.length >= 2) {
      set.add(lat);
    }
  };

  for (const field of fields) {
    if (!field) continue;
    if (Array.isArray(field)) {
      for (const item of field) {
        for (const w of splitWords(item)) addWord(w);
      }
    } else {
      for (const w of splitWords(field)) addWord(w);
    }
    if (set.size >= MAX_DOC_TOKENS) break;
  }

  return Array.from(set).slice(0, MAX_DOC_TOKENS);
}

/**
 * Builds up to 30 query tokens compatible with Firestore `array-contains-any`.
 */
export function buildQuerySearchTokens(query: string): string[] {
  const set = new Set<string>();
  for (const w of splitWords(query)) {
    set.add(w);
    const lat = transliterateToLatin(w);
    if (lat.length >= 2) set.add(lat);
    if (set.size >= MAX_QUERY_TOKENS) break;
  }
  return Array.from(set).slice(0, MAX_QUERY_TOKENS);
}
