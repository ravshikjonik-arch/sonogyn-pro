/**
 * A guideline or paper is on-topic only when it matches the clinical subject,
 * not a single shared word such as «кровотечение» or «узел».
 */

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9+-]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function dropped(query: string, text: string): boolean {
  const q = normalize(query);
  const t = normalize(text);
  if (/менопауз|климакс|postmenopaus|menopaus/.test(q) && /носов|epistaxis|nosebleed|послеродов|postpartum hemorrhage|преэкламп|preeclamp|тромбоэмбол/.test(t)) {
    return true;
  }
  if (/мал[а-я]* срок|ранн[а-я]* срок|триместр|first trimester|early pregnancy/.test(q) && /носов|epistaxis|послеродов|postpartum|преэкламп|preeclamp|тромбоэмбол|thromboembol|рубец на матк|uterine scar|холестаз|cholest|перименопауз/.test(t)) {
    return true;
  }
  if (/\bcin\b|nilm|нилм|hsil|шейк|цервик|cervical intra/.test(q) && /эндометр|endometri|аорт|aortic|базальноклет|basal cell|венозн проток|ductus venosus|коротк|short cervix|желудоч|ventricle/.test(t)) {
    return true;
  }
  if (/миом|лейомиом|fibroid|leiomyom/.test(q) && /яичник|ovarian|плодн|амниот|amniotic|тирео|thyroid|грейн|graves|кольпоскоп/.test(t) && !/миом|лейомиом|fibroid|leiomyom/.test(t)) {
    return true;
  }
  if (/o-?rads|orads|орадс/.test(q) && /bi-?rads|birads/.test(t)) return true;
  if (/figo/.test(q) && /миом|лейомиом|fibroid|leiomyom/.test(q) && /ovarian|яичник/.test(t) && !/миом|лейомиом|fibroid|leiomyom/.test(t)) {
    return true;
  }
  return false;
}

/** Alternative phrases that count as the subject of this question. */
function subjectNeedles(query: string): string[] {
  const q = normalize(query);
  const needles: string[] = [];
  if (/менопауз|климакс/.test(q)) needles.push("менопауз", "климакс", "постменопауз", "postmenopaus", "menopaus", "climacter");
  if (/миом|лейомиом|фибромиом/.test(q)) needles.push("миом", "лейомиом", "фибромиом", "leiomyom", "fibroid", "myoma");
  if (/\bfigo\b/.test(q)) needles.push("figo");
  if (/o-?rads|orads|орадс/.test(q)) needles.push("o-rads", "orads", "орадс");
  if (/\bcin\b|nilm|нилм|hsil|lsil|ascus/.test(q)) {
    needles.push("cin", "nilm", "нилм", "hsil", "lsil", "ascus", "дисплаз", "интраэпител", "кольпоскоп", "cervical intra", "colposcop");
  } else if (/шейк|цервик/.test(q)) {
    needles.push("шейк", "цервик", "cervix", "cervical");
  }
  if (/кров/.test(q) && /мал[а-я]* срок|ранн[а-я]* срок|триместр/.test(q)) {
    needles.push("выкидыш", "внематоч", "хорион", "miscarriage", "ectopic", "first trimester", "early pregnancy", "pregnancy of unknown");
  }
  return needles;
}

/**
 * 0 means the text is a different subject. Higher is a closer match.
 * Exported for the guideline ranker and the evidence answer layers.
 */
export function relevanceScore(query: string, text: string): number {
  const q = normalize(query);
  const hay = normalize(text);
  if (!q || !hay) return 0;
  if (dropped(q, hay)) return 0;
  if (hay.includes(q) && q.length >= 12) return 80;

  const needles = subjectNeedles(q);
  if (needles.length === 0) {
    const tokens = q.split(" ").filter((token) => token.length >= 5);
    if (tokens.length === 0) return 0;
    const hits = tokens.filter((token) => hay.includes(token));
    if (hits.length < Math.min(tokens.length, 2)) return 0;
    return 20 + hits.length * 10;
  }

  const matched = needles.filter((needle) => hay.includes(needle));
  if (matched.length === 0) return 0;

  const wantsMyoma = /миом|лейомиом|fibroid|leiomyom/.test(q);
  const wantsFigo = /\bfigo\b/.test(q);
  if (wantsMyoma && wantsFigo) {
    const hasDisease = matched.some((needle) => /миом|лейомиом|фибромиом|leiomyom|fibroid|myoma/.test(needle));
    if (!hasDisease) return 0;
  }
  if (/o-?rads|orads|орадс/.test(q) && !matched.some((needle) => /rads|орадс/.test(needle))) return 0;
  if (/менопауз|климакс/.test(q) && !matched.some((needle) => /менопауз|климакс|постменопауз|postmenopaus|menopaus|climacter/.test(needle))) {
    return 0;
  }
  if (/\bcin\b|nilm|нилм|hsil/.test(q) && !matched.some((needle) => /cin|nilm|нилм|hsil|lsil|ascus|дисплаз|интраэпител|кольпоскоп|cervical intra|colposcop/.test(needle))) {
    return 0;
  }

  return Math.min(70, 24 + matched.length * 12);
}

export function isOnTopic(query: string, text: string): boolean {
  return relevanceScore(query, text) > 0;
}
