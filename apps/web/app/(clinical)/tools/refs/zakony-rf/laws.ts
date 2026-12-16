/**
 * Справочник «Законы РФ»: одна папка.
 * portalDocId — номер документа на официальном портале. Текст закона здесь не хранится:
 * страница запрашивает его у портала в момент открытия.
 */

export const ZAKONY_RF_SOURCE = "pravo.gov.ru" as const;

export const ZAKONY_RF_CATEGORIES = [
  { id: "healthcare", label: "Здравоохранение и медицинская помощь" },
  { id: "rights", label: "Права и обязанности врача и пациента" },
  { id: "licensing", label: "Лицензирование и медицинская деятельность" },
  { id: "medicines", label: "Лекарственные средства и медицинские изделия" },
  { id: "sanitary", label: "Санитарное законодательство" },
  { id: "digital", label: "Персональные данные и цифровая медицина" },
  { id: "consumer", label: "Ответственность и защита прав потребителей" },
  { id: "other", label: "Прочие федеральные законы" },
] as const;

export type ZakonCategoryId = (typeof ZAKONY_RF_CATEGORIES)[number]["id"];
export type ZakonCategoryFilter = ZakonCategoryId | "all";

export type RfLaw = {
  id: string;
  number: string;
  adoptedOn: string;
  title: string;
  summary: string;
  category: ZakonCategoryId;
  alsoIn?: readonly ZakonCategoryId[];
  sourceUrl: string;
  /** Document id on the official legal portal. Not the statute text. */
  portalDocId: number;
};

function pravoCard(nd: string): string {
  return `https://pravo.gov.ru/proxy/ips/?docbody=&nd=${nd}`;
}

export const RF_LAWS: readonly RfLaw[] = [
  {
    id: "323-fz",
    number: "323-ФЗ",
    adoptedOn: "2011-11-21",
    title: "Об основах охраны здоровья граждан в Российской Федерации",
    summary: "Основы охраны здоровья, медицинская помощь, права пациента и медицинская деятельность.",
    category: "healthcare",
    alsoIn: ["rights"],
    sourceUrl: pravoCard("102152259"),
    portalDocId: 141553,
  },
  {
    id: "326-fz",
    number: "326-ФЗ",
    adoptedOn: "2010-11-29",
    title: "Об обязательном медицинском страховании в Российской Федерации",
    summary: "Обязательное медицинское страхование и программа медицинской помощи.",
    category: "healthcare",
    sourceUrl: pravoCard("102143352"),
    portalDocId: 132746,
  },
  {
    id: "157-fz",
    number: "157-ФЗ",
    adoptedOn: "1998-09-17",
    title: "Об иммунопрофилактике инфекционных болезней",
    summary: "Иммунопрофилактика инфекционных болезней.",
    category: "healthcare",
    sourceUrl: pravoCard("102055517"),
    portalDocId: 45504,
  },
  {
    id: "125-fz",
    number: "125-ФЗ",
    adoptedOn: "2012-07-20",
    title: "О донорстве крови и ее компонентов",
    summary: "Донорство крови и её компонентов.",
    category: "healthcare",
    sourceUrl: pravoCard("102158304"),
    portalDocId: 147507,
  },
  {
    id: "99-fz",
    number: "99-ФЗ",
    adoptedOn: "2011-05-04",
    title: "О лицензировании отдельных видов деятельности",
    summary: "Лицензирование отдельных видов деятельности, включая медицинскую.",
    category: "licensing",
    sourceUrl: pravoCard("102147413"),
    portalDocId: 136815,
  },
  {
    id: "61-fz",
    number: "61-ФЗ",
    adoptedOn: "2010-04-12",
    title: "Об обращении лекарственных средств",
    summary: "Обращение лекарственных средств.",
    category: "medicines",
    sourceUrl: pravoCard("102137440"),
    portalDocId: 126866,
  },
  {
    id: "3-fz",
    number: "3-ФЗ",
    adoptedOn: "1998-01-08",
    title: "О наркотических средствах и психотропных веществах",
    summary: "Оборот наркотических средств и психотропных веществ.",
    category: "medicines",
    sourceUrl: pravoCard("102050997"),
    portalDocId: 40978,
  },
  {
    id: "52-fz",
    number: "52-ФЗ",
    adoptedOn: "1999-03-30",
    title: "О санитарно-эпидемиологическом благополучии населения",
    summary: "Санитарно-эпидемиологическое благополучие населения.",
    category: "sanitary",
    sourceUrl: pravoCard("102058898"),
    portalDocId: 48888,
  },
  {
    id: "15-fz",
    number: "15-ФЗ",
    adoptedOn: "2013-02-23",
    title:
      "Об охране здоровья граждан от воздействия окружающего табачного дыма и последствий потребления табака",
    summary: "Охрана здоровья от табачного дыма и последствий потребления табака.",
    category: "sanitary",
    sourceUrl: pravoCard("102163430"),
    portalDocId: 152650,
  },
  {
    id: "152-fz",
    number: "152-ФЗ",
    adoptedOn: "2006-07-27",
    title: "О персональных данных",
    summary: "Обработка и защита персональных данных.",
    category: "digital",
    sourceUrl: pravoCard("102108261"),
    portalDocId: 97650,
  },
  {
    id: "149-fz",
    number: "149-ФЗ",
    adoptedOn: "2006-07-27",
    title: "Об информации, информационных технологиях и о защите информации",
    summary: "Информация, информационные технологии и защита информации.",
    category: "digital",
    sourceUrl: pravoCard("102108264"),
    portalDocId: 97653,
  },
  {
    id: "63-fz",
    number: "63-ФЗ",
    adoptedOn: "2011-04-06",
    title: "Об электронной подписи",
    summary: "Электронная подпись документов.",
    category: "digital",
    sourceUrl: pravoCard("102146610"),
    portalDocId: 136049,
  },
  {
    id: "2300-1",
    number: "2300-1",
    adoptedOn: "1992-02-07",
    title: "О защите прав потребителей",
    summary: "Защита прав потребителей.",
    category: "consumer",
    sourceUrl: pravoCard("102014512"),
    portalDocId: 4450,
  },
  {
    id: "38-fz",
    number: "38-ФЗ",
    adoptedOn: "2006-03-13",
    title: "О рекламе",
    summary: "Реклама, в том числе медицинских услуг и лекарственных средств.",
    category: "other",
    sourceUrl: pravoCard("102105292"),
    portalDocId: 94704,
  },
  {
    id: "273-fz",
    number: "273-ФЗ",
    adoptedOn: "2012-12-29",
    title: "Об образовании в Российской Федерации",
    summary: "Образование, в том числе профессиональное медицинское.",
    category: "other",
    sourceUrl: pravoCard("102162745"),
    portalDocId: 151477,
  },
];

export function zakonCategoryLabel(id: ZakonCategoryId): string {
  const found = ZAKONY_RF_CATEGORIES.find((item) => item.id === id);
  if (!found) return id;
  return found.label;
}

export function formatLawDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${day}.${month}.${year}`;
}

function fold(value: string): string {
  return value.toLowerCase().replaceAll("ё", "е").replace(/\s+/g, " ").trim();
}

function numberToken(number: string): string {
  const match = fold(number).match(/^(\d+)/);
  return match?.[1] ?? "";
}

function queryNumberToken(query: string): string | null {
  const match = fold(query).match(/^(\d+)(?:\s*[-–]?\s*(?:фз|fz|1))?$/);
  return match?.[1] ?? null;
}

export function lawMatchesCategory(law: RfLaw, category: ZakonCategoryFilter): boolean {
  if (category === "all") return true;
  if (law.category === category) return true;
  return law.alsoIn?.includes(category) ?? false;
}

export function searchLaws(
  laws: readonly RfLaw[],
  query: string,
  category: ZakonCategoryFilter = "all",
): RfLaw[] {
  const folded = fold(query);
  const exactNumber = queryNumberToken(query);

  return laws.filter((law) => {
    if (!lawMatchesCategory(law, category)) return false;
    if (!folded) return true;
    if (exactNumber) return numberToken(law.number) === exactNumber;
    const haystack = fold([law.number, law.title, law.summary].join(" "));
    return haystack.includes(folded);
  });
}
