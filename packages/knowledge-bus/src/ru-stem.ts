/**
 * Русский стеммер Snowball для поиска по шине.
 * https://snowballstem.org/algorithms/russian/stemmer.html
 * Только формы слов. Без словаря, без модели, без пациентских полей.
 * Латиницу и числа не трогает: их режет вызывающий код.
 */

const VOWELS = new Set(["а", "е", "и", "о", "у", "ы", "э", "ю", "я"]);

const PERFECTIVE: Array<{ suf: string; needsAya: boolean }> = [
  { suf: "вшись", needsAya: true },
  { suf: "ившись", needsAya: false },
  { suf: "ывшись", needsAya: false },
  { suf: "вши", needsAya: true },
  { suf: "ивши", needsAya: false },
  { suf: "ывши", needsAya: false },
  { suf: "ив", needsAya: false },
  { suf: "ыв", needsAya: false },
  { suf: "в", needsAya: true },
];

const ADJECTIVE = [
  "ими", "ыми", "его", "ого", "ему", "ому", "ее", "ие", "ые", "ое", "ей", "ий", "ый", "ой",
  "ем", "им", "ым", "ом", "их", "ых", "ую", "юю", "ая", "яя", "ою", "ею",
];

const PARTICIPLE: Array<{ suf: string; needsAya: boolean }> = [
  { suf: "ующ", needsAya: false },
  { suf: "ивш", needsAya: false },
  { suf: "ывш", needsAya: false },
  { suf: "ющ", needsAya: true },
  { suf: "вш", needsAya: true },
  { suf: "ем", needsAya: true },
  { suf: "нн", needsAya: true },
  { suf: "щ", needsAya: true },
];

const VERB: Array<{ suf: string; needsAya: boolean }> = [
  { suf: "ейте", needsAya: false },
  { suf: "уйте", needsAya: false },
  { suf: "ете", needsAya: true },
  { suf: "йте", needsAya: true },
  { suf: "ешь", needsAya: true },
  { suf: "нно", needsAya: true },
  { suf: "ила", needsAya: false },
  { suf: "ыла", needsAya: false },
  { suf: "ена", needsAya: false },
  { suf: "ите", needsAya: false },
  { suf: "или", needsAya: false },
  { suf: "ыли", needsAya: false },
  { suf: "ило", needsAya: false },
  { suf: "ыло", needsAya: false },
  { suf: "ено", needsAya: false },
  { suf: "ует", needsAya: false },
  { suf: "уют", needsAya: false },
  { suf: "ены", needsAya: false },
  { suf: "ить", needsAya: false },
  { suf: "ыть", needsAya: false },
  { suf: "ишь", needsAya: false },
  { suf: "ла", needsAya: true },
  { suf: "на", needsAya: true },
  { suf: "ли", needsAya: true },
  { suf: "ло", needsAya: true },
  { suf: "но", needsAya: true },
  { suf: "ет", needsAya: true },
  { suf: "ют", needsAya: true },
  { suf: "ны", needsAya: true },
  { suf: "ть", needsAya: true },
  { suf: "ей", needsAya: false },
  { suf: "уй", needsAya: false },
  { suf: "ил", needsAya: false },
  { suf: "ыл", needsAya: false },
  { suf: "им", needsAya: false },
  { suf: "ым", needsAya: false },
  { suf: "ен", needsAya: false },
  { suf: "ит", needsAya: false },
  { suf: "ыт", needsAya: false },
  { suf: "ят", needsAya: false },
  { suf: "ую", needsAya: false },
  { suf: "ем", needsAya: true },
  { suf: "й", needsAya: true },
  { suf: "л", needsAya: true },
  { suf: "н", needsAya: true },
  { suf: "ю", needsAya: false },
];

const NOUN = [
  "иями", "иями", "ями", "ами", "ией", "иям", "ием", "иях", "иями",
  "ие", "ье", "ев", "ов", "еи", "ии", "ей", "ой", "ий", "ям", "ем", "ам", "ом",
  "ах", "ях", "ию", "ью", "ия", "ья", "а", "е", "и", "й", "о", "у", "ы", "ь", "ю", "я",
];

function regions(word: string): { rv: number; r2: number } {
  let p = 0;
  const gopast = (vowel: boolean) => {
    while (p < word.length && VOWELS.has(word[p]!) !== vowel) p += 1;
    if (p < word.length) p += 1;
  };
  gopast(true);
  const rv = p;
  gopast(false);
  gopast(true);
  gopast(false);
  return { rv, r2: p };
}

function cut(
  word: string,
  rv: number,
  options: Array<{ suf: string; needsAya?: boolean }>,
): string | null {
  let bestLen = 0;
  let next: string | null = null;
  for (const opt of options) {
    const { suf } = opt;
    if (suf.length <= bestLen || word.length <= suf.length || !word.endsWith(suf)) continue;
    const start = word.length - suf.length;
    if (start < rv) continue;
    if (opt.needsAya) {
      const before = start - 1;
      if (before < rv) continue;
      const ch = word[before];
      if (ch !== "а" && ch !== "я") continue;
    }
    bestLen = suf.length;
    next = word.slice(0, start);
  }
  return next;
}

function plain(list: string[]): Array<{ suf: string }> {
  return list.map((suf) => ({ suf }));
}

/** Основа русского слова. Повторный вызов на основе её не портит сильнее Snowball. */
export function stemRu(word: string): string {
  if (!/^[а-я]+$/.test(word) || word.length < 3) return word;
  const { rv, r2 } = regions(word);
  let w = word;

  const perfect = cut(w, rv, PERFECTIVE);
  if (perfect !== null) {
    w = perfect;
  } else {
    w = cut(w, rv, plain(["ся", "сь"])) ?? w;
    const adjectival = cut(w, rv, plain(ADJECTIVE));
    if (adjectival !== null) {
      w = cut(adjectival, rv, PARTICIPLE) ?? adjectival;
    } else {
      w = cut(w, rv, VERB) ?? cut(w, rv, plain(NOUN)) ?? w;
    }
  }

  if (w.endsWith("и") && w.length - 1 >= rv) w = w.slice(0, -1);
  w = cut(w, r2, plain(["ость", "ост"])) ?? w;

  const superlative = cut(w, rv, plain(["ейше", "ейш"]));
  if (superlative !== null) w = superlative;
  if (w.endsWith("нн")) w = w.slice(0, -1);
  else if (superlative === null && w.endsWith("ь") && w.length - 1 >= rv) w = w.slice(0, -1);

  return w.length > 0 ? w : word;
}
