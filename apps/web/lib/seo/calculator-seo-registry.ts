import type { Metadata } from "next";

import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export type CalculatorSeoEntry = {
  path: string;
  title: string;
  description: string;
  keywords: string[];
};

/** Канонические URL калькуляторов и ключевых модулей (для sitemap + metadata). */
export const CALCULATOR_SEO_REGISTRY: CalculatorSeoEntry[] = [
  {
    path: "/tools/calc/rads/o-rads",
    title: "Калькулятор O-RADS US онлайн",
    description:
      "Пошаговый калькулятор O-RADS US v2022 и IOTA для оценки аднексальных образований на УЗИ. Для врачей УЗД и акушеров-гинекологов.",
    keywords: ["O-RADS", "IOTA", "калькулятор", "яичник", "аднекс", "УЗИ"],
  },
  {
    path: "/tools/calc/rads/iota",
    title: "Калькулятор IOTA ADNEX / LR2 онлайн",
    description:
      "Вероятностные модели IOTA (ADNEX, LR2, Simple Rules) с сопоставлением категории O-RADS US. Поддержка решений, не диагноз.",
    keywords: ["IOTA", "ADNEX", "LR2", "Simple Rules", "O-RADS", "калькулятор"],
  },
  {
    path: "/tools/calc/rads/bi-rads",
    title: "Калькулятор BI-RADS US онлайн",
    description:
      "Структурированная оценка образований молочной железы по BI-RADS для ультразвукового исследования. ACR-ориентиры.",
    keywords: ["BI-RADS", "молочная железа", "УЗИ", "калькулятор"],
  },
  {
    path: "/tools/calc/rads/ti-rads",
    title: "Калькулятор TI-RADS: ACR и EU-TIRADS",
    description:
      "Узел щитовидной железы: отдельно ACR TI-RADS или EU-TIRADS. Признаки и пороги систем не смешиваются. Пока данных мало, заключение не пишется.",
    keywords: ["TI-RADS", "EU-TIRADS", "щитовидная железа", "ACR", "калькулятор", "УЗИ"],
  },
  {
    path: "/tools/calc/rads/ln-rads",
    title: "Калькулятор LN-RADS онлайн",
    description: "Классификация лимфатических узлов по LN-RADS на ультразвуковом исследовании.",
    keywords: ["LN-RADS", "лимфоузел", "УЗИ", "калькулятор"],
  },
  {
    path: "/tools/calc/ob/ctg",
    title: "Разбор КТГ онлайн",
    description:
      "Справочный разбор введённых параметров КТГ по одному стандарту: NICE NG229, FIGO 2015 или ACOG № 10. Не диагноз и не решение о родоразрешении.",
    keywords: ["КТГ", "кардиотокография", "NICE", "FIGO", "ACOG", "акушерство"],
  },
  {
    path: "/tools/calc/ob/bishop",
    title: "Шкала Bishop онлайн",
    description: "Расчёт баллов по шкале Bishop для оценки зрелости шейки матки перед родами.",
    keywords: ["Bishop", "шейка матки", "акушерство", "калькулятор"],
  },
  {
    path: "/tools/calc/ob/vbac",
    title: "Калькулятор VBAC / TOLAC онлайн",
    description: "Оценка вероятности успешного vaginal birth after cesarean (VBAC) и рисков TOLAC.",
    keywords: ["VBAC", "TOLAC", "кесарево", "акушерство", "калькулятор"],
  },
  {
    path: "/tools/calc/ob/fetal-weight",
    title: "Калькулятор массы плода (EFW) онлайн",
    description:
      "Оценка массы плода по формулам Hadlock по БПР (BPD), ОГ (HC), ОЖ (AC) и ДБ (FL), в миллиметрах. Акушерская фетометрия.",
    keywords: ["EFW", "масса плода", "Hadlock", "фетометрия", "калькулятор"],
  },
  {
    path: "/tools/calc/ob/cervical-length",
    title: "Длина шейки матки (CL) · калькулятор",
    description: "Скрининг укорочения шейки матки 16–24 нед, интерпретация CL на трансвагинальном УЗИ.",
    keywords: ["шейка матки", "CL", "укорочение", "акушерство", "УЗИ"],
  },
  {
    path: "/tools/calc/ob",
    title: "Акушерский калькулятор",
    description: "Срок беременности по ПМП, КТР, УЗИ, ЭКО; связанные акушерские расчёты в одном хабе.",
    keywords: ["срок беременности", "ПДР", "КТР", "акушерство", "калькулятор"],
  },
  {
    path: "/tools/calc/ob/fetometry-norms",
    title: "Нормы фетометрии онлайн",
    description:
      "Мастер номограмм (дерево решений) и каталог табличных норм фетометрии I–III триместра, допплер и эхокардиография плода.",
    keywords: ["фетометрия", "перцентили", "нормы", "акушерство"],
  },
  {
    path: "/tools/calc/ob/fetometry",
    title: "Расчёт плода",
    description:
      "Калькулятор расчёта плода: биометрия I–III триместра, как измерить (срез и калиперы), сравнение с нормой, допплер и сердце.",
    keywords: ["расчёт плода", "фетометрия", "КТР", "БПР", "ТВП", "калиперы", "калькулятор"],
  },
  {
    path: "/tools/calc/ob/pregnancy-medications",
    title: "Аптека врача",
    description: "Регистрационные удостоверения открытой выгрузки ГРЛС: торговое название, номер и даты.",
    keywords: ["аптека", "ГРЛС", "удостоверение", "торговое название"],
  },
  {
    path: "/tools/repos",
    title: "Исслед. AI · помощник врача",
    description: "Вход в клинического AI-помощника (гин / акуш / FMF / УЗИ). Не витрина кода.",
    keywords: ["помощник врача", "AI", "УЗИ", "клинический ассистент"],
  },

  {
    path: "/tools/pharmacy",
    title: "Аптека врача",
    description: "Поиск регистрационных удостоверений в открытой выгрузке ГРЛС: торговое название, номер и даты.",
    keywords: ["аптека", "ГРЛС", "удостоверение", "торговое название"],
  },
  {
    path: "/tools/contraception",
    title: "Контрацепция · MEC и SPR",
    description:
      "Категории приемлемости методов контрацепции (MEC), чеклист исключения беременности и алгоритм пропущенных КОК. Справочно для врача.",
    keywords: ["контрацепция", "MEC", "КОК", "ВМС", "SPR", "экстренная контрацепция", "гинекология"],
  },
  {
    path: "/tools/calc/ob/pul",
    title: "PUL · триаж беременности по β-ХГЧ",
    description:
      "Качественный триаж по динамике β-ХГЧ (0 и 48 ч) по мотивам NICE NG126. Справочно, не диагноз — решение за врачом.",
    keywords: ["PUL", "β-ХГЧ", "β-hCG", "эктопическая", "беременность", "триаж"],
  },
  {
    path: "/tools/calc/ob/vte",
    title: "Риск ВТЭО в беременности и послеродовом периоде",
    description: "Чеклист факторов риска ВТЭО, антенатальные и послеродовые баллы. Справочно для врача.",
    keywords: ["ВТЭО", "тромбоз", "беременность", "профилактика"],
  },
  {
    path: "/tools/calc/ob/gdm",
    title: "ГСД · ОГТТ 75 г",
    description: "Интерпретация глюкозных порогов при ОГТТ 75 г по IADPSG/КР. Справочная поддержка.",
    keywords: ["ГСД", "ОГТТ", "глюкоза", "беременность"],
  },
  {
    path: "/tools/calc/ob/pph",
    title: "ПРК · кровопотеря и протокол",
    description: "Оценка кровопотери, риск-маршрут и бандероль массивного кровотечения. По мотивам RCOG GTG.",
    keywords: ["ПРК", "кровопотеря", "роды", "протокол"],
  },
  {
    path: "/tools/calc/gyn/figo",
    title: "FIGO-стадирование",
    description: "Стадии рака шейки матки (2018), эндометрия (2023), яичников (2014). Справочно.",
    keywords: ["FIGO", "стадирование", "онкогинекология"],
  },
  {
    path: "/tools/calc/gyn/roma",
    title: "ROMA · HE4 и CA125",
    description: "Индекс ROMA с учётом менопаузы. Не заменяет ADNEX/O-RADS — решение за врачом.",
    keywords: ["ROMA", "HE4", "CA125", "яичники"],
  },
  {
    path: "/tools/calc/gyn/lab-indices",
    title: "HOMA-IR · FAI · ClCr · СКФ",
    description: "Лабораторные индексы: инсулинорезистентность, гиперандрогения, креатинин и CKD-EPI 2021.",
    keywords: ["HOMA-IR", "FAI", "СКФ", "креатинин", "лаборатория"],
  },
  {
    path: "/tools/calc/gyn",
    title: "Калькуляторы гинекологии",
    description: "Эндометрий, POP-Q, кольпоскопия, CIN, эластография и риски. Срок беременности — в акушерском калькуляторе.",
    keywords: ["гинекология", "калькулятор", "эндометрий", "POP-Q", "кольпоскопия"],
  },
  {
    path: "/tools/calc/gyn/endometrium",
    title: "Калькулятор эндометрия онлайн",
    description: "M-эхо, пороги для пре- и постменопаузы, очаговые изменения; ISUOG и КР РФ.",
    keywords: ["эндометрий", "M-эхо", "менопауза", "гинекология", "УЗИ"],
  },
  {
    path: "/tools/calc/gyn/elastography",
    title: "Калькулятор эластографии онлайн",
    description: "Strain и SWE для шейки матки, миометрия, яичников и молочной железы.",
    keywords: ["эластография", "SWE", "strain", "УЗИ", "калькулятор"],
  },
  {
    path: "/tools/calc/gyn/colposcopy",
    title: "Протокол кольпоскопии онлайн",
    description: "Структурированный протокол кольпоскопии, Swede Score и риск CIN 2+.",
    keywords: ["кольпоскопия", "Swede Score", "шейка матки", "CIN"],
  },
  {
    path: "/tools/calc/gyn/cin-risk",
    title: "Калькулятор риска CIN онлайн",
    description: "Оценка риска CIN1/CIN2+/CIN3+ по HPV, цитологии Bethesda и кольпоскопии.",
    keywords: ["CIN", "HPV", "Bethesda", "кольпоскопия", "калькулятор"],
  },
  {
    path: "/tools/calc/gyn/cervical-intelligence",
    title: "Оценка патологии шейки матки",
    description: "IFCPC, HPV, Bethesda, Swede Score и справочные рекомендации по патологии шейки.",
    keywords: ["шейка матки", "CPI", "кольпоскопия", "CDS"],
  },
  {
    path: "/tools/calc/gyn/pop-q",
    title: "POP-Q · калькулятор тазового дна",
    description: "Русскоязычный калькулятор POP-Q для описания опущения органов малого таза.",
    keywords: ["POP-Q", "пролапс", "тазовое дно", "гинекология"],
  },
  {
    path: "/tools/calc/gyn/breast-risk",
    title: "Риск рака молочной железы · калькулятор",
    description: "Оценка индивидуального риска рака МЖ для маршрутизации скрининга.",
    keywords: ["молочная железа", "риск", "скрининг", "онкология"],
  },
  {
    path: "/tools/calc/gyn/cervical-cancer-risk",
    title: "Риск рака шейки матки · калькулятор",
    description: "Стратификация риска рака шейки матки для тактики наблюдения и направления.",
    keywords: ["шейка матки", "риск", "скрининг", "HPV"],
  },
  {
    path: "/tools/calc/gyn/ovarian-cancer-risk",
    title: "Риск рака яичников · калькулятор",
    description: "Оценка риска злокачественности аднексальных образований в связке с O-RADS/IOTA.",
    keywords: ["яичник", "O-RADS", "риск", "онкология"],
  },
  {
    path: "/tools/calc/gyn/cin-follow-up",
    title: "Наблюдение после CIN · калькулятор",
    description: "Интервалы и тактика наблюдения после лечения CIN по клиническим алгоритмам.",
    keywords: ["CIN", "наблюдение", "шейка матки"],
  },
  {
    path: "/tools/calc/appointment",
    title: "Стол приёма · калькуляторы и Evidence",
    description:
      "Рабочий стол приёма: пациенты, чек-лист амбулатории, калькуляторы и быстрый поиск по КР.",
    keywords: ["стол приёма", "калькулятор", "Evidence", "акушерство", "гинекология"],
  },
  {
    path: "/ai/consultants/fmf",
    title: "FMF · пренатальный скрининг онлайн",
    description:
      "Модуль FMF: I триместр, скрининги, допплер, шейка матки, рубец на матке. Калькуляторы и протоколы.",
    keywords: ["FMF", "скрининг", "KTР", "ТВП", "акушерство", "УЗИ"],
  },
  {
    path: "/ai/consultants/brain",
    title: "Локальный ИИ-ассистент · клинический мозг",
    description:
      "Детерминированные движки, пороги FMF и FIGO с цитатами, чеклисты. Данные не покидают устройство. Для врачей УЗД.",
    keywords: ["локальный ИИ", "FMF", "КТР", "FIGO", "клинический ассистент", "УЗИ"],
  },
  {
    path: "/tools/mapping/uterus",
    title: "Матка · FIGO и MUSA · 3D-карта",
    description: "Визуализация миом по FIGO, аденомиоз MUSA, рабочие маркеры для протокола УЗИ.",
    keywords: ["FIGO", "миома", "MUSA", "аденомиоз", "матка", "УЗИ"],
  },
  {
    path: "/tools/obstetrics",
    title: "Хаб акушерства",
    description: "FMF, фетометрия, Bishop, VBAC, атласы и помощник акушера в одном разделе.",
    keywords: ["акушерство", "FMF", "фетометрия", "УЗИ"],
  },
  {
    path: "/tools/gynecology",
    title: "Хаб гинекологии",
    description: "O-RADS, FIGO, эндометрий, шейка матки, эластография и нозологии.",
    keywords: ["гинекология", "O-RADS", "эндометрий", "УЗИ"],
  },
  {
    path: "/tools/o-rads",
    title: "Калькулятор O-RADS US (ACR v2022)",
    description:
      "Одна комната ACR O-RADS US v2022: калькулятор, IOTA, эхограммы, реферат и структурированный протокол.",
    keywords: ["O-RADS US", "IOTA", "придатки", "калькулятор", "УЗИ"],
  },
  {
    path: "/tools",
    title: "Клинические инструменты",
    description: "Кабинет врача УЗД и АГ: калькуляторы, справочники, 3D и кейсы в одном меню.",
    keywords: ["кабинет", "калькуляторы", "УЗИ", "гинекология", "акушерство"],
  },
  {
    path: "/tools/calc",
    title: "Клинические калькуляторы · каталог",
    description: "O-RADS, BI-RADS, TI-RADS, IOTA, акушерские и гинекологические расчёты по гайдлайнам.",
    keywords: ["калькулятор", "O-RADS", "BI-RADS", "TI-RADS", "IOTA", "акушерство"],
  },
];

const byPath = new Map(CALCULATOR_SEO_REGISTRY.map((entry) => [entry.path, entry]));

export function getCalculatorSeoEntry(path: string): CalculatorSeoEntry | undefined {
  return byPath.get(path);
}

export function calculatorPageMetadata(path: string): Metadata {
  const entry = getCalculatorSeoEntry(path);
  if (!entry) {
    return buildPublicMetadata({
      title: "Клинический калькулятор",
      description: "Инструмент поддержки решений SonoGyn Pro для врачей УЗД и АГ.",
      path,
    });
  }
  return buildPublicMetadata(entry);
}
