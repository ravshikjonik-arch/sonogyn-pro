/**
 * Реестр клинических модулей на 2026-12-15.
 * Страницы берут подписи и ссылки отсюда. Пороги и формулы здесь не хранятся
 * и этим файлом не меняются. «Проверено врачом» не ставим.
 */

export type ClinicalReviewStatus = "current" | "edition_lag" | "needs_check";

export type ClinicalSourceLink = {
  label: string;
  href?: string;
  note?: string;
};

export type ClinicalRegistryEntry = {
  id: string;
  name: string;
  system: string;
  versionInProduct: string;
  currentAsOf: "2026-12-15";
  whatIsCurrent: string;
  primarySource: ClinicalSourceLink;
  status: ClinicalReviewStatus;
  reviewedBy: "не назначалось";
  change: string;
};

export const CLINICAL_REGISTRY: readonly ClinicalRegistryEntry[] = [
  {
    id: "o-rads",
    name: "O-RADS US",
    system: "ACR O-RADS Ultrasound",
    versionInProduct: "v2022",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "Страница ACR по-прежнему показывает выпуском v2022 (ноябрь 2022). Обзор Cancer Imaging от 27.06.2026 описывает v2026 как план, не как вышедший документ. Отдельной страницы «v2026 опубликован» не найдено.",
    primarySource: {
      label: "ACR O-RADS US v2022",
      href: "https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/O-RADS",
    },
    status: "current",
    reviewedBy: "не назначалось",
    change:
      "Категории не менялись. Калькулятор не ставит категорию, пока нет трёх размеров, даже если правило смотрит на наибольший диаметр. Объём по-прежнему считается из трёх. Менять это только после подтверждения.",
  },
  {
    id: "bi-rads",
    name: "BI-RADS US",
    system: "ACR BI-RADS Atlas",
    versionInProduct: "5-е изд., 2013",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "В декабре 2025 вышло обновление атласа (v2025) поверх 5-го издания. Легальной копии v2025 в работе нет, поэтому страница остаётся на редакции 2013.",
    primarySource: {
      label: "ACR BI-RADS Atlas, 5-е изд. (2013), Ultrasound. Редакция 2025 на этой странице не включена.",
      href: "https://www.acr.org/Clinical-Resources/Reporting-and-Data-Systems/BI-RADS",
    },
    status: "edition_lag",
    reviewedBy: "не назначалось",
    change: "Добавлена подпись «2013». Категории и проценты не менялись. v2025 не включался.",
  },
  {
    id: "ti-rads",
    name: "TI-RADS",
    system: "ACR TI-RADS и EU-TIRADS",
    versionInProduct: "ACR 2017; EU-TIRADS 2017; ETA 2023; КР 620_3 (2024)",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "Отдельного пересмотра шкалы ACR TI-RADS после white paper 2017 не найдено. FAQ ACR от 12.01.2026 по-прежнему ссылается на white paper. EU-TIRADS в движке — Russ 2017, ведение узлов — ETA 2023, пороги КР — ID 620_3.",
    primarySource: {
      label: "ACR TI-RADS white paper, JACR 2017;14:587-595",
      href: "https://doi.org/10.1016/j.jacr.2017.01.046",
    },
    status: "current",
    reviewedBy: "не назначалось",
    change: "Баллы и пороги не менялись. На странице выбирается одна система.",
  },
  {
    id: "iota",
    name: "IOTA",
    system: "ADNEX и Simple Rules",
    versionInProduct: "ссылки панели: PMID 23896425 и PMID 26442448",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "Лексикон IOTA 2026 в эту ветку не входил. PMID на панели со статьёй не сверялся постранично.",
    primarySource: {
      label: "IOTA ADNEX, PMID 23896425",
      href: "https://pubmed.ncbi.nlm.nih.gov/23896425/",
    },
    status: "needs_check",
    reviewedBy: "не назначалось",
    change: "Ссылки и баллы не менялись. ТРЕБУЕТ ПРОВЕРКИ: какая редакция лексикона стоит в опубликованной ветке.",
  },
  {
    id: "figo-myoma",
    name: "FIGO, миома",
    system: "FIGO, типы 0–8",
    versionInProduct: "типы 0–8 и граница 50% — Munro et al., 2011. Уточнения 2018 в тип не входят.",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "Калькулятор относит ровно 50% к типу 2 или 5 по Munro et al., Int J Gynaecol Obstet. 2011;113(1):3–13. DOI 10.1016/j.ijgo.2010.11.011. PMID 21345435. Статья 2018 (PMID 30198563) номера сохраняет. Ножка типов 0 и 7 не шире 10% среднего диаметра, типы 2 и 3 различают гистероскопией, типы 4 и 5 — по деформации серозы. Эти уточнения калькулятор не применяет.",
    primarySource: {
      label: "Munro MG et al. Int J Gynaecol Obstet. 2011;113(1):3–13. PMID 21345435",
      href: "https://pubmed.ncbi.nlm.nih.gov/21345435/",
    },
    status: "current",
    reviewedBy: "не назначалось",
    change:
      "Подпись года сменена с 2018 на Munro 2011. Граница 50% и ветвление типов не менялись. Уточнения 2018 в тип не входят.",
  },
  {
    id: "fetal-weight",
    name: "Масса плода, Hadlock",
    system: "Hadlock, 4 параметра (БПР, ОГ, ОЖ, ДБ)",
    versionInProduct: "коэффициенты в estimatedFetalWeight.ts, вход в мм",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "15.12.2026 коэффициенты 1.3596, −0.00386, 0.0064, 0.00061, 0.174 и 0.0424 совпали с текстом формулы LOINC 11732-5. LOINC относит её к Hadlock et al., AJOG 1985;151(3):333-337. PMID 3881966. Аннотация PubMed таблицу не печатает. PDF статьи не открывался. Ввод на странице в мм, в уравнении см.",
    primarySource: {
      label: "Hadlock et al., AJOG 1985;151(3):333–337. PMID 3881966",
      href: "https://pubmed.ncbi.nlm.nih.gov/3881966/",
    },
    status: "needs_check",
    reviewedBy: "не назначалось",
    change:
      "Коэффициенты Hadlock не менялись. Формула из четырёх размеров совпала с LOINC 11732-5. Shepard и Warsof с экрана и из протокола убраны: при БПР 90 мм код даёт около 3,4 млн г и 255 тыс. г, статьи не открыты. ТРЕБУЕТ ПРОВЕРКИ: таблица в PDF статьи Hadlock по-прежнему не открыта.",
  },
  {
    id: "fetal-weight-rudakov",
    name: "Масса плода, Рудаков",
    system: "Наружный осмотр: (ВДМ − n) × ОЖ",
    versionInProduct: "n = 12 / 11 / 14 в clinicalEfw.ts, без библиографии",
    currentAsOf: "2026-12-15",
    whatIsCurrent: "Первоисточника в репозитории нет. Формулу не с чем сверить.",
    primarySource: {
      label: "Метод Рудакова",
      note: "Первоисточник не указан. ТРЕБУЕТ ПРОВЕРКИ. Пришлите документ, коэффициенты не выдуманы и не заменены.",
    },
    status: "needs_check",
    reviewedBy: "не назначалось",
    change: "Формула и потолок 6000 г не менялись.",
  },
  {
    id: "fetal-weight-anthropometry",
    name: "Масса плода, антропометрия матери",
    system: "Оценка по ВДМ, весу и росту",
    versionInProduct: "clinicalEfw.ts, комментарий «Johnson-style», без статьи",
    currentAsOf: "2026-12-15",
    whatIsCurrent: "Коэффициенты 0.45, 0.92 и 1.05 в коде не привязаны к статье.",
    primarySource: {
      label: "Антропометрия матери",
      note: "Первоисточник не указан. ТРЕБУЕТ ПРОВЕРКИ. Это не формула Hadlock.",
    },
    status: "needs_check",
    reviewedBy: "не назначалось",
    change: "Коэффициенты не менялись. Для решений на странице по-прежнему указан ориентир, не диагноз.",
  },
  {
    id: "ga-crl",
    name: "Срок по КТР",
    system: "Robinson & Fleming, 1975, и таблица Медведева",
    versionInProduct: "КТР 2–84 мм. Формула в коде: 8.052×√(КТР)+23.73. Таблица Медведева 1.2 для середины диапазона.",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "Статья Robinson & Fleming — BJOG 1975;82(9):702-710, PMID 1182090. На панели стоял PMID 11869252 (статья про фторхинолоны). Открытый пересказ Perinatal Institute пишет 8.052×√(1.037×КТР)+23.73. PDF статьи в этом этапе не открывался.",
    primarySource: {
      label: "Robinson & Fleming, BJOG 1975;82(9):702–710. PMID 1182090",
      href: "https://pubmed.ncbi.nlm.nih.gov/1182090/",
      note: "Формула в коде без множителя 1.037 под корнем. Число не менялось. ТРЕБУЕТ ПРОВЕРКИ по PDF. Таблица Медведева — закрытое пособие, в реестр не копировалась.",
    },
    status: "needs_check",
    reviewedBy: "не назначалось",
    change: "Заменена только битая ссылка PMID 11869252. Формула и таблица не менялись.",
  },
  {
    id: "who-mec",
    name: "Контрацепция, ВОЗ MEC",
    system: "WHO Medical eligibility criteria",
    versionInProduct: "5-е издание в подписи экрана",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "6-е издание опубликовано 3 ноября 2025: https://www.who.int/publications/i/item/9789240115583",
    primarySource: {
      label: "WHO MEC, 6-е изд., ноябрь 2025",
      href: "https://www.who.int/publications/i/item/9789240115583",
      note: "В продукте остаётся 5-е издание. Категории 6-го не копировались.",
    },
    status: "edition_lag",
    reviewedBy: "не назначалось",
    change: "Добавлена подпись, что 6-е издание не перенесено. Категории MEC не менялись.",
  },
  {
    id: "kr-mz",
    name: "Клинические рекомендации МЗ РФ",
    system: "Рубрикатор cr.minzdrav.gov.ru",
    versionInProduct: "каталог synced-kr-mz-rf.json, у записей status active и revisedAt",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "Каждая карточка рубрикатора 15.12.2026 заново не открывалась. Статусы в файле не перепроверялись.",
    primarySource: {
      label: "Рубрикатор клинических рекомендаций",
      href: "https://cr.minzdrav.gov.ru/",
    },
    status: "needs_check",
    reviewedBy: "не назначалось",
    change: "Каталог не менялся. ТРЕБУЕТ ПРОВЕРКИ: действует ли документ с указанной датой редакции.",
  },
  {
    id: "grls",
    name: "Лекарства, ГРЛС",
    system: "ЕСНСИ 26361",
    versionInProduct: "локальный grls-index.json, ревизия 155, createdAt 2026-12-04, 35612 записей",
    currentAsOf: "2026-12-15",
    whatIsCurrent:
      "Живой реестр grls.minzdrav.gov.ru 15.12.2026 не открывался. Текстов инструкций в выгрузке нет.",
    primarySource: {
      label: "ГРЛС",
      href: "https://grls.minzdrav.gov.ru/GRLS.aspx",
      note: "Снимок от 4 декабря 2026. Автообновления нет.",
    },
    status: "needs_check",
    reviewedBy: "не назначалось",
    change: "Файл выгрузки не менялся. ТРЕБУЕТ ПРОВЕРКИ срок удостоверения по живому реестру.",
  },
];

const BY_ID = new Map(CLINICAL_REGISTRY.map((entry) => [entry.id, entry]));

export function getClinicalRegistryEntry(id: string): ClinicalRegistryEntry | undefined {
  return BY_ID.get(id);
}

/** Ссылки панели калькулятора. Пустой href не делаем ссылкой. */
export function clinicalSourceLinks(id: string): ClinicalSourceLink[] {
  const entry = BY_ID.get(id);
  if (!entry) return [];
  if (id === "ga-crl") {
    return [
      entry.primarySource,
      {
        label: "ISUOG — pregnancy dating / CRL",
        href: "https://www.isuog.org/clinical-resources/isuog-guidelines.html",
      },
    ];
  }
  if (id === "fetal-weight") {
    return [
      entry.primarySource,
      {
        label: "Hadlock et al., Radiology 1984;150(2):535–540. PMID 6691115",
        href: "https://pubmed.ncbi.nlm.nih.gov/6691115/",
        note: "Регрессия, в которой к голове и животу добавлена длина бедра. Коэффициенты в коде не менялись.",
      },
      {
        label: "Рудаков и антропометрия матери",
        note: "Первоисточника в репозитории нет. ТРЕБУЕТ ПРОВЕРКИ. Страница больше не ссылается сама на себя.",
      },
    ];
  }
  return [entry.primarySource];
}
