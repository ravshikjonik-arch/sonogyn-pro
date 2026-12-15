export const FETAL_ANATOMY_SURVEY_ALGORITHM = {
  id: "22-view-survey",
  title: "Систематический протокол 22 срезов",
  steps: [
    { order: 1, phase: "Обзор", views: ["overview-1"], action: "Продольная ориентация, жизнеспособность" },
    { order: 2, phase: "Позвоночник", views: ["view-01-spine-sagittal", "view-02-spine-coronal", "view-03-trunk-coronal"], action: "Кожная линия, коронарный позвоночник, положение органов" },
    { order: 3, phase: "Головной мозг", views: ["view-04-transventricular", "view-05-transthalamic", "view-06-transcerebellar"], action: "Желудочки, полость прозрачной перегородки и таламусы, мозжечок" },
    { order: 4, phase: "Сердце", views: ["view-07a-apical-four-chamber", "view-07b-lateral-four-chamber", "view-08-lvot", "view-09-rvot", "view-09b-crossing-outflow", "view-10-three-vessel-trachea"], action: "Полная цепочка срезов сердца до 3VT" },
    { order: 5, phase: "Живот", views: ["view-11-umbilical-vein", "view-12-cord-insertion", "view-13-kidneys"], action: "Пупочная вена, вхождение пуповины, обе почки" },
    { order: 6, phase: "Таз", views: ["view-14-bladder-arteries"], action: "Мочевой пузырь и две артерии" },
    { order: 7, phase: "Конечности", views: ["view-15-femur", "view-16-lower-limbs", "view-17-upper-limbs"], action: "Длина бедра, ноги, руки" },
    { order: 8, phase: "Лицо", views: ["view-18-upper-lip", "view-19-orbits", "view-20-profile"], action: "Губа, глазницы, профиль" },
    { order: 9, phase: "Всё тело", views: ["overview-2"], action: "Проход от шеи до крестца, не пропускать" },
  ],
} as const;

export const FETAL_ANATOMY_INTRODUCTION = {
  whySystematicScan: [
    "65 пороков развития требуют структурированного прохода: один пропущенный срез можно не увидеть.",
    "Протокол Емельяненко привязан ко II триместру (18–22 нед) и к записи, которую можно проверить.",
  ],
  screeningVsDiagnostic: [
    "Скрининг — исключить крупные пороки в стандартном наборе срезов.",
    "Уточняющее исследование — прицельные срезы при находке, экспертная эхокардиография, МРТ и генетика.",
  ],
  secondTrimesterRole: [
    "Лучшее окно для фетометрии, морфологии органов, выводных трактов сердца, конечностей и лица.",
    "Связка со скринингом II триместра FMF и базовым обучением ISUOG.",
  ],
  commonPitfalls: [
    "Остановка на четырёхкамерном срезе (4CV) без выводных трактов (LVOT, RVOT) и среза трёх сосудов и трахеи (3VT).",
    "Пустой мочевой пузырь даёт ложное впечатление, что нет единственной артерии пуповины (SUA).",
    "Пропуск обзорного прохода.",
    "Косой срез головы создаёт ложную вентрикуломегалию.",
  ],
} as const;

export const FETAL_ANATOMY_LEMON_SIGN_ALGORITHM = {
  id: "lemon-banana-workup",
  title: "Признаки лимона и банана → протокол позвоночника",
  steps: [
    { step: 1, action: "Не завершать осмотр: зафиксировать признак лимона на срезах 4–5" },
    { step: 2, action: "Сагиттальный позвоночник: кожная линия непрерывна?" },
    { step: 3, action: "Коронарный позвоночник: задние элементы" },
    { step: 4, action: "Признак банана — маркёр мальформации Киари II" },
    { step: 5, action: "Поперечный проход от шеи до крестца" },
    { step: 6, action: "Обсуждение генетики и МРТ позвоночника по протоколу" },
  ],
} as const;
