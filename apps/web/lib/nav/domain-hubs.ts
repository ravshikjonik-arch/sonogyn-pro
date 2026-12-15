/** Domain hub cards — single source for /tools, sidebar, and domain landing pages. */

import {
  ACR_RADS_ROOM,
  FMF_ROOM,
  FIGO_UTERUS_ROOM,
  GYN_US_MORPHOLOGY_ROOM,
  ISUOG_OB_ROOM,
  ORADS_US_ROOM,
  type ClinicalRoom,
  type ClinicalRoomChildKind,
} from "@repo/clinical-tools";

import { isCopyrightLockedHref } from "@/lib/copyright/book-content-gate";

export type DomainHubCard = {
  href: string;
  title: string;
  description: string;
  badge?: string;
  primary?: boolean;
};

export type DomainHubGroup = {
  title: string;
  cards: DomainHubCard[];
};

export const ULTRASOUND_GROUPS: DomainHubGroup[] = [
  {
    title: "Шкалы",
    cards: [
      {
        href: "/tools/calc/rads/o-rads",
        title: "O-RADS US",
        description: "Придатки: калькулятор, IOTA, эхограммы, протокол",
        primary: true,
        badge: "O-RADS",
      },
      {
        href: "/tools/calc/rads/bi-rads",
        title: "BI-RADS",
        description: "Молочная железа, стратификация ACR",
        primary: true,
        badge: "BI-RADS",
      },
      {
        href: "/tools/calc/rads/ti-rads",
        title: "TI-RADS",
        description: "Щитовидная железа, ACR Score",
        primary: true,
        badge: "TI-RADS",
      },
      {
        href: "/tools/calc/rads/iota",
        title: "IOTA",
        description: "ADNEX, LR2, Simple Rules",
        badge: "IOTA",
      },
      {
        href: "/tools/calc/rads/ln-rads",
        title: "LN-RADS",
        description: "Лимфоузлы",
        badge: "LN-RADS",
      },
      {
        href: "/tools/rads",
        title: "Комната ACR RADS",
        description: "Все шкалы ACR в одном входе",
      },
    ],
  },
  {
    title: "Атласы и срезы",
    cards: [
      {
        href: "/tools/refs/us-scan-planes-atlas",
        title: "Плоскости сканирования",
        description: "Атлас срезов УЗИ",
      },
      {
        href: "/tools/refs/orads-guide",
        title: "Гайд O-RADS",
        description: "Как читать категорию, справочно",
      },
      {
        href: "/tools/refs/orads-echograms",
        title: "Эхограммы O-RADS",
        description: "Учебные примеры без диагноза",
      },
      {
        href: "/tools/mapping",
        title: "Анатомические макеты",
        description: "Матка, яичник, молочная железа",
      },
    ],
  },
  {
    title: "Протоколы и гайды",
    cards: [
      {
        href: "/reports/adnex",
        title: "Протокол придатков",
        description: "Черновик описания. Решение за врачом",
        primary: true,
      },
      {
        href: "/tools/refs/guidelines",
        title: "Клинические рекомендации",
        description: "КР и приказы в кабинете",
      },
      {
        href: "/tools/refs/sources",
        title: "Официальные гайдлайны",
        description: "ACR, FIGO, ISUOG, RCOG",
      },
      {
        href: "/tools/consensus",
        title: "Международные стандарты",
        description: "Комнаты O-RADS, ACR, IOTA, ISUOG",
      },
      {
        href: "/ai/consultants/us-prep",
        title: "Помощник на приёме",
        description: "Жалобы → чеклист УЗИ. Не диагноз",
        badge: "AI",
      },
    ],
  },
];

export const TOOLS_HOME_DOMAINS = [
  {
    href: "/tools/ultrasound",
    title: "Я врач УЗИ",
    description: "Шкалы, атласы, протоколы и гайды ультразвука",
    accent: "from-stone-600 to-stone-500",
  },
  {
    href: "/tools/obstetrics",
    title: "Я акушер",
    description: "Беременность, FMF, фетометрия, допплер, калькуляторы",
    accent: "from-teal-600 to-cyan-500",
  },
  {
    href: "/tools/gynecology",
    title: "Я гинеколог",
    description: "O-RADS, FIGO, контрацепция MEC, эндометрий, шейка, нозологии",
    accent: "from-rose-500 to-pink-400",
  },
  {
    href: "/tools/calc/rads/o-rads",
    title: "O-RADS US",
    description: "Комната: калькулятор · IOTA · эхограммы · реферат · протокол",
    accent: "from-violet-600 to-indigo-500",
  },
  {
    href: "/tools/calc",
    title: "Калькуляторы",
    description: "Отдельно: акушерские · гинекологические · RADS · приём",
    accent: "from-slate-600 to-slate-500",
  },
  {
    href: "/ai/consultants/us-prep",
    title: "Live приём · УЗИ",
    description: "Голосовой брифинг: жалобы → чеклист под роль врача",
    accent: "from-emerald-600 to-teal-500",
  },
  {
    href: "/ai/consultants",
    title: "Исслед. AI · помощник врача",
    description: "МКБ → УЗИ → протокол · гинеколог · акушер · FMF",
    accent: "from-teal-600 to-cyan-500",
  },
  {
    href: "/tools/refs/evidence-sources",
    title: "Доказательства и источники",
    description: "КР · PubMed · ГРЛС · Новое · ссылки вовне",
    accent: "from-amber-500 to-orange-400",
  },
  {
    href: "/tools/consensus",
    title: "Международные стандарты",
    description: "O-RADS · ACR RADS · FMF · FIGO · IOTA · ISUOG — комнаты и каталог",
    accent: "from-indigo-600 to-violet-500",
  },
] as const;

export const OBSTETRICS_GROUPS: DomainHubGroup[] = [
  {
    title: "Приём",
    cards: [
      {
        href: "/tools/refs/ambulatory-intake",
        title: "ЧЕК-ЛИСТ АМБУЛАТОРИИ",
        description: "Быстрый чек-лист приёма АГ · нормы · итог",
        primary: true,
      },
      {
        href: "/ai/consultants/brain",
        title: "Локальный клинический мозг",
        description: "Движки + база знаний · офлайн · без облака",
        primary: true,
        badge: "Local",
      },
      {
        href: "/ai/consultants/us-prep",
        title: "Live приём · голосовой брифинг",
        description: "Жалобы → чеклист УЗИ под роль врача",
        primary: true,
        badge: "Live",
      },
      {
        href: "/ai/consultants/obstetrics",
        title: "Помощник акушера",
        description: "Ранняя беременность, потери, ГСД",
        badge: "AI",
      },
      {
        href: "/tools/fmf",
        title: "FMF · скрининг 11–13",
        description: "Комната: техника NT, калькуляторы, консультант, этапы 1–3",
        badge: "FMF",
      },
      {
        href: "/ai/consultants/fmf",
        title: "FMF · консультант I–III",
        description: "Малый срок, КТР, ТВП, допплер",
        badge: "AI",
      },
      {
        href: "/ai/consultants/fmf/guided",
        title: "Протокол по сроку",
        description: "Guided: смотреть → измерить → не пропустить",
        badge: "Guided",
      },
    ],
  },
  {
    title: "Расчёты",
    cards: [
      {
        href: "/tools/isuog-ob",
        title: "ISUOG · акушерское УЗИ",
        description: "Комната: гайдлайны, фетометрия, Bishop, FMF",
        badge: "ISUOG",
      },
      {
        href: "/tools/calc/ob",
        title: "Акушерский калькулятор",
        description: "Срок, КТР, Bishop, VBAC, длина шейки, гинекологические риски",
        primary: true,
      },
      {
        href: "/tools/calc/ob/ctg",
        title: "Разбор КТГ",
        description: "Ручные параметры по NICE, FIGO или ACOG. Снимок не читается",
        badge: "Справочно",
      },
      {
        href: "/tools/calc/ob/fetometry",
        title: "Расчёт плода",
        description: "Биометрия, калиперы, нормы I–III триместра",
        badge: "Таблицы",
      },
      {
        href: "/tools/calc/fmf",
        title: "Калькуляторы FMF",
        description: "Dating, NT, EFW, Doppler PI, UtA PI · fmf-core",
        badge: "FMF",
      },
    ],
  },
  {
    title: "Срезы",
    cards: [
      {
        href: "/tools/refs/fetal-anatomy-22-views",
        title: "22 проекции фетальной анатомии",
        description: "Чеклист срезов I триместра",
      },
      {
        href: "/tools/refs/fetal-doppler-first-trimester",
        title: "Допплер I триместра",
        description: "Венозный проток, маточные артерии",
      },
      {
        href: "/tools/refs/fetal-spine",
        title: "Фетальный позвоночник",
        description: "Срезы и нормы",
      },
    ],
  },
  {
    title: "Источники",
    cards: [
      {
        href: "/tools/refs/sources",
        title: "Официальные гайдлайны",
        description: "ACR · FIGO · ISUOG · RCOG · КР (без книжных атласов)",
      },
      {
        href: "/tools/refs/rcog-green-top",
        title: "RCOG · Green-top",
        description: "UK Green-top для УЗИ/АГ + переход в FMF",
      },
      {
        href: "/tools/refs/guidelines",
        title: "КР и приказы",
        description: "Клинические рекомендации в кабинете",
      },
      {
        href: "/tools/refs/evidence-sources",
        title: "Доказательства и источники",
        description: "КР · Evidence · ГРЛС · Новое — одна крыша",
        primary: true,
      },
    ],
  },
  {
    title: "Протокол",
    cards: [
      {
        href: "/reports/obstetric",
        title: "Акушерский протокол",
        description: "Структурированный отчёт",
      },
    ],
  },
];

export const OBSTETRICS_HUB: DomainHubCard[] = OBSTETRICS_GROUPS.flatMap((group) => group.cards).filter(
  (card) => !isCopyrightLockedHref(card.href),
);

export const GYNECOLOGY_GROUPS: DomainHubGroup[] = [
  {
    title: "Приём",
    cards: [
      {
        href: "/tools/refs/ambulatory-intake",
        title: "ЧЕК-ЛИСТ АМБУЛАТОРИИ",
        description: "Быстрый чек-лист приёма АГ · нормы · итог",
        primary: true,
      },
      {
        href: "/ai/consultants/us-prep",
        title: "Live приём · голосовой брифинг",
        description: "Жалобы → чеклист УЗИ под роль врача",
        primary: true,
        badge: "Live",
      },
      {
        href: "/ai/consultants/gynecology",
        title: "Помощник гинеколога",
        description: "Нозология, анализы, УЗИ",
        badge: "AI",
      },
      {
        href: "/tools/contraception",
        title: "Контрацепция · MEC / SPR",
        description: "Категории приемлемости «метод × состояние», беременность исключена, пропуск КОК",
        primary: true,
        badge: "MEC",
      },
    ],
  },
  {
    title: "Придатки и матка",
    cards: [
      {
        href: "/tools/gyn-us-morphology",
        title: "Гин УЗИ · морфология",
        description: "IETA, IDEA, IOTA 2026, эластография",
        badge: "IOTA",
      },
      {
        href: "/tools/calc/rads/o-rads",
        title: "O-RADS US",
        description: "Комната придатков: calc · IOTA · учёба · протокол",
        primary: true,
        badge: "O-RADS",
      },
      {
        href: "/tools/calc/gyn",
        title: "Калькуляторы",
        description: "Эндометрий, POP-Q, шейка, эластография",
        primary: true,
      },
      {
        href: "/tools/figo-uterus",
        title: "FIGO · матка",
        description: "Комната: миома 0–8, макет, курс, IETA",
      },
      {
        href: "/tools/mapping/endometriosis",
        title: "Глубокий эндометриоз",
        description: "Карта IDEA",
      },
    ],
  },
  {
    title: "Шейка матки",
    cards: [
      {
        href: "/tools/refs/cervix-pathology?tab=cytology",
        title: "Патология шейки",
        description: "Цитология, Bethesda, скрининг",
      },
    ],
  },
  {
    title: "Источники",
    cards: [
      {
        href: "/tools/refs/sources",
        title: "Официальные гайдлайны",
        description: "ACR · FIGO · ISUOG · КР",
      },
    ],
  },
  {
    title: "Нозологии",
    cards: [
      {
        href: "/tools/refs/nosologies",
        title: "Нозологии",
        description: "Обследование, УЗИ, лечение",
      },
      {
        href: "/reports/adnex",
        title: "Протокол придатков",
        description: "Описание и заключение",
      },
    ],
  },
];

export const GYNECOLOGY_HUB: DomainHubCard[] = GYNECOLOGY_GROUPS.flatMap((group) => group.cards).filter(
  (card) => !isCopyrightLockedHref(card.href),
);

function roomChildToCard(child: ClinicalRoom["children"][number]): DomainHubCard {
  return {
    href: child.href,
    title: child.title,
    description: child.description,
    primary: child.primary,
    badge: child.badge,
  };
}

function roomHubGroups(
  room: ClinicalRoom,
  sections: { title: string; kinds: ClinicalRoomChildKind[] }[],
): DomainHubGroup[] {
  return sections
    .map((section) => ({
      title: section.title,
      cards: room.children.filter((child) => section.kinds.includes(child.kind)).map(roomChildToCard),
    }))
    .filter((group) => group.cards.length > 0);
}

/** Derived from SSOT room — keep in sync via @repo/clinical-tools ORADS_US_ROOM. */
export const ORADS_HUB: DomainHubCard[] = ORADS_US_ROOM.children.map(roomChildToCard);

export const ORADS_HUB_GROUPS: DomainHubGroup[] = roomHubGroups(ORADS_US_ROOM, [
  { title: "На приёме", kinds: ["calculator", "protocol"] },
  { title: "Справка и обучение", kinds: ["reference", "education", "mapping"] },
]);

export const FMF_HUB_GROUPS: DomainHubGroup[] = roomHubGroups(FMF_ROOM, [
  { title: "Скрининг и расчёт", kinds: ["calculator", "reference"] },
  { title: "Консультант и обучение", kinds: ["education"] },
]);

export const ACR_RADS_HUB_GROUPS: DomainHubGroup[] = roomHubGroups(ACR_RADS_ROOM, [
  { title: "Калькуляторы ACR", kinds: ["calculator"] },
  { title: "Справочно", kinds: ["reference"] },
]);

export const FIGO_UTERUS_HUB_GROUPS: DomainHubGroup[] = roomHubGroups(FIGO_UTERUS_ROOM, [
  { title: "FIGO и приём", kinds: ["mapping", "calculator"] },
  { title: "Учёба", kinds: ["education", "reference"] },
]);

export const ISUOG_OB_HUB_GROUPS: DomainHubGroup[] = roomHubGroups(ISUOG_OB_ROOM, [
  { title: "Гайдлайны и фетометрия", kinds: ["reference", "calculator", "education"] },
  { title: "Связанные комнаты", kinds: ["reference"] },
]);

export const GYN_US_MORPHOLOGY_HUB_GROUPS: DomainHubGroup[] = roomHubGroups(GYN_US_MORPHOLOGY_ROOM, [
  { title: "На приёме", kinds: ["calculator", "mapping"] },
  { title: "Термины и стандарты", kinds: ["education", "reference"] },
]);

export const CALCULATORS_HUB: DomainHubCard[] = [
  {
    href: "/tools/calc/ob",
    title: "Акушерство",
    description: "Срок Б, Bishop, VBAC, CL, фетометрия",
    primary: true,
  },
  {
    href: "/tools/calc/gyn",
    title: "Гинекология",
    description: "Эндометрий, POP-Q, кольпоскопия, CIN, эластография",
    primary: true,
  },
  {
    href: "/tools/rads",
    title: "ACR RADS",
    description: "Комната: O-RADS US, BI-RADS, TI-RADS, LN-RADS",
    primary: true,
  },
  {
    href: "/tools/calc/rads/bi-rads",
    title: "BI-RADS · молочная железа",
    description: "Стратификация ACR (калькулятор)",
    primary: true,
  },
  {
    href: "/tools/calc/rads/ti-rads",
    title: "TI-RADS · щитовидная",
    description: "ACR Score · Анализ → Доклад → Store",
    primary: true,
  },
  {
    href: "/tools/calc/appointment",
    title: "Приём · быстрые расчёты",
    description: "Калькуляторы на одном экране приёма",
  },
  {
    href: "/tools/refs/ambulatory-intake",
    title: "ЧЕК-ЛИСТ АМБУЛАТОРИИ",
    description: "Быстрый чек-лист приёма АГ · нормы · итог",
    primary: true,
  },
];

export const ASSISTANT_HUB: DomainHubCard[] = [
  {
    href: "/ai/consultants/brain",
    title: "Локальный клинический мозг",
    description: "FMF, миома, пороги · движки в браузере · Ollama опционально",
    badge: "Local",
    primary: true,
  },
  {
    href: "/ai/consultants/us-prep",
    title: "Live приём · голосовой брифинг",
    description: "Микрофон → жалобы → чеклист под роль врача",
    badge: "Live",
    primary: true,
  },
  {
    href: "/ai/consultants/gynecology",
    title: "Помощник гинеколога",
    description: "МКБ → приём → УЗИ → протокол",
    primary: true,
  },
  {
    href: "/ai/consultants/obstetrics",
    title: "Помощник акушера",
    description: "Беременность, потери, ГСД",
    primary: true,
  },
  {
    href: "/ai/consultants/fmf",
    title: "FMF · скрининг",
    description: "I/II/III триместр, допплер",
  },
  {
    href: "/tools/refs/evidence-sources",
    title: "Доказательства и источники",
    description: "КР · PubMed · ГРЛС · Новое",
    primary: true,
    badge: "EBM",
  },
  {
    href: "/ai/workspace",
    title: "AI-зона · снимки",
    description: "Copilot + CDS-preview по DICOM",
  },
];
