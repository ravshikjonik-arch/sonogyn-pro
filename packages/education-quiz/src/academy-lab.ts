import type { ReviewStatus } from "./review-gate";

export type AcademyPathStep = {
  id: string;
  title: string;
  detail: string;
  href: string;
};

/** Три шага из уже существующих экранов кабинета плюс повтор ошибки на этой странице. */
export const ACADEMY_PATH: AcademyPathStep[] = [
  {
    id: "step-orads",
    title: "Калькулятор",
    detail: "Категорию считает O-RADS US. Этот маршрут формулу не меняет.",
    href: "/orads-calculator",
  },
  {
    id: "step-mcq",
    title: "Вопрос с источником",
    detail: "Банк Green-top: у каждого вопроса есть sourceId и дата проверки.",
    href: "/tools/refs/rcog-green-top/quiz",
  },
  {
    id: "step-mistakes",
    title: "Повтор ошибки",
    detail: "Ниже остаётся только вопрос, на который ответили неверно.",
    href: "/tools/refs/academy#mistakes",
  },
];

export const ACADEMY_MCQ = {
  id: "academy-orads-step",
  reviewStatus: "draft" as ReviewStatus,
  sourceId: "sonogyn-academy-draft",
  sourceStatus: "draft" as ReviewStatus,
  competency: "orads",
  question: "Учебная карточка описывает анэхогенную структуру яичника. Что делает врач в SonoGyn дальше?",
  options: [
    "Присваивает категорию O-RADS текстом этой карточки",
    "Открывает калькулятор O-RADS и вводит признаки там",
  ],
  correctIndex: 1,
  explanation: "Категорию считает калькулятор. Карточка только ведёт к нему.",
};

export type AcademyChoice = {
  id: string;
  label: string;
  nextId: string;
  note: string;
  miss: boolean;
};

export type AcademyNode = {
  id: string;
  prompt: string;
  choices: AcademyChoice[];
};

export const ACADEMY_SCENARIO = {
  id: "synthetic-adnex-4",
  reviewStatus: "draft" as ReviewStatus,
  sourceId: "sonogyn-academy-draft",
  sourceStatus: "draft" as ReviewStatus,
  startId: "n1",
  nodes: [
    {
      id: "n1",
      prompt:
        "Синтетический учебный срез, без имени и без снимка: в области яичника анэхогенная структура с ровным контуром. Какой следующий учебный шаг?",
      choices: [
        {
          id: "open-calc",
          label: "Открыть калькулятор O-RADS и описать стенку и размер",
          nextId: "n2",
          note: "Калькулятор получает признаки. Эта карточка категорию не ставит.",
          miss: false,
        },
        {
          id: "invent-category",
          label: "Сразу записать категорию в текст карточки",
          nextId: "n3",
          note: "Учебная карточка не присваивает категорию O-RADS.",
          miss: true,
        },
      ],
    },
    {
      id: "n2",
      prompt: "Что фиксируют до того, как открыть калькулятор?",
      choices: [
        {
          id: "describe",
          label: "Контур, стенку и размер на этом учебном срезе",
          nextId: "n4",
          note: "Описание признаков — вход калькулятора, не диагноз.",
          miss: false,
        },
        {
          id: "skip",
          label: "Пропустить описание и перейти к заключению",
          nextId: "n3",
          note: "Без признаков калькулятор нечего считать.",
          miss: true,
        },
      ],
    },
    {
      id: "n3",
      prompt: "Ход ушёл мимо описания. Как вернуться к учебному маршруту?",
      choices: [
        {
          id: "back-to-signs",
          label: "Вернуться к признакам и открыть калькулятор",
          nextId: "n4",
          note: "Ошибка зафиксирована. Дальше снова признаки, не диагноз.",
          miss: false,
        },
      ],
    },
    {
      id: "n4",
      prompt:
        "Разбор закончен. Карточка остаётся черновиком, пока эксперт не проверит источник. Категорию по-прежнему считает калькулятор O-RADS.",
      choices: [],
    },
  ] satisfies AcademyNode[],
};

export function stepScenario(
  nodeId: string,
  choiceId: string,
): { nextId: string; note: string; miss: boolean; finished: boolean } | null {
  const node = ACADEMY_SCENARIO.nodes.find((item) => item.id === nodeId);
  const choice = node?.choices.find((item) => item.id === choiceId);
  if (!choice) return null;
  const next = ACADEMY_SCENARIO.nodes.find((item) => item.id === choice.nextId);
  return {
    nextId: choice.nextId,
    note: choice.note,
    miss: choice.miss,
    finished: (next?.choices.length ?? 0) === 0,
  };
}

export function missedScenarioChoices(choiceIds: string[]): string[] {
  const all = ACADEMY_SCENARIO.nodes.flatMap((node) => node.choices);
  return choiceIds.filter((id) => all.find((choice) => choice.id === id)?.miss);
}

export const ACADEMY_MATCH = {
  reviewStatus: "draft" as ReviewStatus,
  note: "Текст SonoGyn для ориентира на схеме. Это не термин атласа и не рекомендация.",
  pairs: [
    { id: "uterus", left: "Матка", right: "Между шейкой и дном, кзади от мочевого пузыря" },
    { id: "ovary", left: "Яичник", right: "Парная структура у боковой стенки таза" },
    { id: "bladder", left: "Мочевой пузырь", right: "Кпереди от матки" },
  ],
};

export function scoreMatch(assignment: Record<string, string>): { correct: number; total: number } {
  let correct = 0;
  for (const pair of ACADEMY_MATCH.pairs) {
    if (assignment[pair.id] === pair.id) correct += 1;
  }
  return { correct, total: ACADEMY_MATCH.pairs.length };
}

export const ACADEMY_ANATOMY = [
  { id: "uterus", titleRu: "Матка", atlasEn: "Uterus" },
  { id: "ovary", titleRu: "Яичник", atlasEn: "Ovary" },
  { id: "bladder", titleRu: "Мочевой пузырь", atlasEn: "Urinary bladder" },
  { id: "cervix", titleRu: "Шейка матки", atlasEn: "Cervix" },
  { id: "rectum", titleRu: "Прямая кишка", atlasEn: "Rectum" },
] as const;

export const ACADEMY_ATTRIBUTION = {
  meshesLoaded: false,
  text:
    "Меши Human Atlas и HuBMAP в этот экран не загружены. Когда их подключат, рядом остаётся лицензия CC BY 4.0: BodyParts3D, Database Center for Life Science; Human Reference Atlas, HuBMAP. Русские подписи — текст SonoGyn, не термин атласа.",
};
