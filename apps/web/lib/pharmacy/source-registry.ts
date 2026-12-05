/**
 * Source registry for «Аптека врача».
 * Records only: no HTTP client, no scraper, no proxy.
 * Documents are data. Nothing here is an instruction to download a monograph.
 */

export type DrugSourceStatus = "connected" | "adapter-ready" | "blocked";

export type DrugSourceAccess = "api" | "bulk-file" | "api-or-bulk" | "none-licensed";

export type DrugSourceRecord = {
  code: string;
  title: string;
  status: DrugSourceStatus;
  /** Documented shape of a future adapter. Not a live client. */
  adapterReady: boolean;
  /** True only when rows from this source are in the local dataset. */
  imported: boolean;
  access: DrugSourceAccess;
  /** Public citation URL. Not a fetch target for this module. */
  endpoint: string;
  license: string;
  commercialUse: string;
  language: string;
  updateCadence: string;
  holds: readonly string[];
  notHeld: readonly string[];
  blockedReason: string | null;
};

export const DRUG_SOURCES = [
  {
    code: "grls",
    title: "ЕСНСИ, классификатор 26361 «Сведения ГРЛС для Единого сервиса ОПЦП»",
    status: "connected",
    adapterReady: true,
    imported: true,
    access: "bulk-file",
    endpoint: "https://esnsi.gosuslugi.ru/classifiers/26361",
    license:
      "Открытые идентификационные сведения классификатора. В репозитории локальный файл grls-index.json: номер удостоверения, торговое название, дата регистрации, дата окончания.",
    commercialUse:
      "Идентификация удостоверения в продукте. Текст инструкций, МНН и монографии этой выгрузкой не передаются и не копируются.",
    language: "ru",
    updateCadence:
      "Файл в репозитории фиксированной ревизии. Автоматического обновления нет. Архив инструкций grls.rosminzdrav.ru не скачивается.",
    holds: ["tradeName", "registrationNumber", "registeredOn", "endsOn"],
    notHeld: [
      "inn",
      "dosageForm",
      "manufacturer",
      "indications",
      "contraindications",
      "sideEffects",
      "interactions",
      "pregnancy",
      "lactation",
      "dose",
      "mechanism",
      "administration",
      "pharmacotherapeuticGroup",
    ],
    blockedReason: null,
  },
  {
    code: "rls",
    title: "РЛС (rlsnet.ru)",
    status: "blocked",
    adapterReady: true,
    imported: false,
    access: "none-licensed",
    endpoint: "https://www.rlsnet.ru",
    license: "Коммерческая база. Лицензия на импорт монографий в SonoGyn не получена.",
    commercialUse: "Запрещено без договора с правообладателем. Обход капчи и выгрузка страниц не делаются.",
    language: "ru",
    updateCadence: "По публикации правообладателя. В продукт не подключено.",
    holds: [],
    notHeld: ["monograph", "inn", "dose", "indications", "interactions", "pregnancy"],
    blockedReason: "license",
  },
  {
    code: "zhnvlp",
    title: "Реестр предельных отпускных цен ЖНВЛП",
    status: "adapter-ready",
    adapterReady: true,
    imported: false,
    access: "bulk-file",
    endpoint: "https://grls.minzdrav.gov.ru/PriceLims.aspx",
    license: "Государственный реестр цен. В этот релиз строки цен не загружались.",
    commercialUse: "Цены можно подключить отдельной открытой выгрузкой. Сейчас таблицы цен пустые.",
    language: "ru",
    updateCadence: "По публикации Минздрава. Автозагрузки нет.",
    holds: [],
    notHeld: ["price", "inn", "dose"],
    blockedReason: null,
  },
  {
    code: "eaeu",
    title: "Реестр лекарственных средств ЕАЭС",
    status: "adapter-ready",
    adapterReady: true,
    imported: false,
    access: "bulk-file",
    endpoint: "https://eec.eaeunion.org/",
    license: "Межгосударственный реестр. Локальная копия в репозиторий не клалась.",
    commercialUse: "Идентификационные записи можно подключить отдельным файлом. Сопоставление с торговыми названиями РФ не выдумано.",
    language: "ru",
    updateCadence: "По публикации ЕЭК. Автозагрузки нет.",
    holds: [],
    notHeld: ["registration", "inn", "instruction"],
    blockedReason: null,
  },
  {
    code: "openfda",
    title: "openFDA drug labels",
    status: "adapter-ready",
    adapterReady: true,
    imported: false,
    access: "api-or-bulk",
    endpoint: "https://open.fda.gov/apis/drug/label/",
    license: "Public domain: работы правительства США (openFDA).",
    commercialUse: "Коммерческое использование публичного домена США допустимо. Файл в этот релиз не импортирован.",
    language: "en",
    updateCadence: "Публичные выгрузки openFDA. Расписание правообладателя, у нас не подключено.",
    holds: [],
    notHeld: ["usLabel"],
    blockedReason: null,
  },
  {
    code: "dailymed",
    title: "DailyMed SPL",
    status: "adapter-ready",
    adapterReady: true,
    imported: false,
    access: "bulk-file",
    endpoint: "https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-drug-labels.cfm",
    license: "Public domain: NLM/NIH, Structured Product Labels.",
    commercialUse: "Коммерческое использование публичного домена США допустимо. SPL в репозиторий не загружался.",
    language: "en",
    updateCadence: "Периодические bulk SPL. Автозагрузки нет.",
    holds: [],
    notHeld: ["spl"],
    blockedReason: null,
  },
  {
    code: "ema",
    title: "EMA medicines",
    status: "adapter-ready",
    adapterReady: true,
    imported: false,
    access: "bulk-file",
    endpoint: "https://www.ema.europa.eu/en/medicines",
    license: "Материалы European Medicines Agency, условия повторного использования EMA. Не public domain целиком.",
    commercialUse: "В продукт не загружено. Полные EPAR не копируются.",
    language: "en",
    updateCadence: "По публикации EMA. Автозагрузки нет.",
    holds: [],
    notHeld: ["epar", "smpc"],
    blockedReason: null,
  },
  {
    code: "who_atc",
    title: "WHO ATC/DDD Index",
    status: "adapter-ready",
    adapterReady: true,
    imported: false,
    access: "bulk-file",
    endpoint: "https://www.whocc.no/atc_ddd_index/",
    license: "Индекс WHO Collaborating Centre for Drug Statistics Methodology. Распространение ограничено условиями центра.",
    commercialUse: "Справочник ATC/DDD в базу не загружался. Коды препаратам не проставлены.",
    language: "en",
    updateCadence: "Ежегодные версии центра. Автозагрузки нет.",
    holds: [],
    notHeld: ["atc", "ddd"],
    blockedReason: null,
  },
  {
    code: "pubmed",
    title: "PubMed / NCBI E-utilities",
    status: "adapter-ready",
    adapterReady: true,
    imported: false,
    access: "api",
    endpoint: "https://eutils.ncbi.nlm.nih.gov",
    license: "Рефераты и метаданные NCBI по условиям NLM. Полные тексты статей зависят от журнала и сюда не копируются.",
    commercialUse: "В таблицы аптеки не загружено. Отдельный помощник доказательств не склеивается с дозами.",
    language: "en",
    updateCadence: "Живой индекс NCBI. В аптеку не залит.",
    holds: [],
    notHeld: ["abstract", "fullText"],
    blockedReason: null,
  },
  {
    code: "cochrane",
    title: "Cochrane Library",
    status: "blocked",
    adapterReady: true,
    imported: false,
    access: "none-licensed",
    endpoint: "https://www.cochranelibrary.com",
    license: "Подписка и лицензия Cochrane. Импорт обзоров не разрешён этой задачей.",
    commercialUse: "Запрещено без лицензии. Страницы не скачиваются.",
    language: "en",
    updateCadence: "По публикации Cochrane. В продукт не подключено.",
    holds: [],
    notHeld: ["review"],
    blockedReason: "license",
  },
] as const satisfies readonly DrugSourceRecord[];

export type DrugSourceCode = (typeof DRUG_SOURCES)[number]["code"];

export function drugSourceByCode(code: string): DrugSourceRecord | undefined {
  return DRUG_SOURCES.find((source) => source.code === code);
}

export function connectedDrugSources(): readonly DrugSourceRecord[] {
  return DRUG_SOURCES.filter((source) => source.status === "connected" && source.imported);
}
