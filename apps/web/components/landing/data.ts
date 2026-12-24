import {
  Activity,
  Brain,
  Calculator,
  CreditCard,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";

import {
  formatProPriceLabelRub,
  GUEST_SITE_ACCESS_RU,
  MOBILE_STORE_LINE_RU,
  PAYMENT_PROVIDER_PUBLIC_NAME_RU,
  proSubscriptionPeriodLabelRu,
} from "@/lib/config/platform";

export type LandingFeature = {
  icon: LucideIcon;
  title: string;
  body: string;
};

export type LandingStep = {
  step: string;
  title: string;
  body: string;
};

export type LandingFaqItem = {
  question: string;
  answer: string;
};

export type GuestAccessTier = {
  title: string;
  badge: string;
  description: string;
  items: { label: string; href: string; note?: string; locked?: boolean }[];
};

export const LANDING_FEATURES: LandingFeature[] = [
  {
    icon: Calculator,
    title: "Калькуляторы по гайдлайнам",
    body: "O-RADS · IOTA · BI-RADS · TI-RADS · FIGO · FMF — сценарии без «каши», только клиническая логика.",
  },
  {
    icon: ScanLine,
    title: "3D и визуализация",
    body: "FIGO-матка, BI-RADS молочной железы, IDEA — для разбора сложных случаев в кабинете.",
  },
  {
    icon: Activity,
    title: "Кейсы и обсуждения",
    body: "Лента снимков между коллегами: комментарии, закладки — как рабочая группа в отделении.",
  },
  {
    icon: Brain,
    title: "AI как ассистент",
    body: "Структурированные черновики и подсказки по справочнику. Не диагноз — решение остаётся за врачом.",
  },
];

export const LANDING_HOW_IT_WORKS: LandingStep[] = [
  {
    step: "1",
    title: "Калькуляторы",
    body: "Сайтом и калькуляторами можно пользоваться без регистрации. Читать чат можно без входа. Писать коллегам — только после входа. Новая регистрация приостановлена. Уже созданный аккаунт входит через «Войти».",
  },
  {
    step: "2",
    title: "Кабинет",
    body: "Рабочий стол: калькуляторы, 3D, КР, кейсы — единое меню без лишних кликов.",
  },
  {
    step: "3",
    title: "PRO при необходимости",
    body: "Расширенные лимиты и PRO — когда готовы масштабировать практику. Оплата включается, когда появится способ оплаты.",
  },
];

export const LANDING_STATS = [
  { value: "15+", label: "калькуляторов и модулей" },
  { value: "91", label: "КР МЗ РФ в каталоге" },
  { value: "3D", label: "процедурные модели" },
  { value: "RU", label: "базовый язык интерфейса" },
];

export const LANDING_FAQ: LandingFaqItem[] = [
  {
    question: "Это медицинское изделие?",
    answer:
      "SonoGyn Pro — образовательная и ассистивная платформа для врачей. Заключение и клиническое решение всегда остаются за специалистом. Продукт не заменяет очный осмотр и не является зарегистрированным медизделием без отдельной процедуры.",
  },
  {
    question: "Что доступно без регистрации?",
    answer: `${GUEST_SITE_ACCESS_RU} Не вводите персональные и медицинские данные пациентов.`,
  },
  {
    question: "Как оформить PRO?",
    answer:
      "Сейчас идёт бесплатный пилот для врачей. Оплата не подключена, ничего не списывается. Новая регистрация приостановлена. Кабинет открывается без нового аккаунта. Когда оплата вернётся, условия будут в оферте.",
  },
  {
    question: "Можно ли пользоваться с телефона?",
    answer:
      "Да. Сайт открывается в браузере телефона. Приложение на телефоне использует тот же вход и те же калькуляторы.",
  },
  {
    question: "Как защищены данные?",
    answer:
      "Анонимный режим без ввода ФИО пациентов, защищённое хранение учётной записи и личных заметок врача. В протокол не переносятся данные пациента, пока врач сам их не впишет.",
  },
];

export const GUEST_ACCESS_TIERS: GuestAccessTier[] = [
  {
    title: "Студент",
    badge: "Шаг 1 · 0 ₽",
    description: "Знакомство без нового аккаунта и без оплаты.",
    items: [
      { label: "Клин. нормы УЗИ", href: "/tools/refs/norms" },
      { label: "Калькулятор эластографии", href: "/tools/calc/gyn/elastography" },
      { label: "Клинический кабинет", href: "/app", note: "демо-режим" },
    ],
  },
  {
    title: "Ординатор / Врач",
    badge: "Шаг 2–3 · 0 ₽",
    description: "Кабинет открыт сразу; профиль — когда сохраняете кейсы.",
    items: [
      { label: "Открыть кабинет", href: "/app" },
      { label: "FMF · скрининг", href: "/ai/consultants/fmf" },
      { label: "Войти для сохранения", href: "/login?redirectedFrom=/app" },
    ],
  },
  {
    title: "PRO",
    badge: "Шаг 4 · расширение",
    description: "Снимите лимиты — когда готовы к потоку кейсов и оплата будет включена.",
    items: [
      { label: "Узнать о PRO", href: "/pricing" },
      { label: "Безлимит AI", href: "/pricing", locked: true },
      { label: "Тарифы и условия", href: "/pricing" },
    ],
  },
];

export const LANDING_PILLARS = [
  {
    icon: Stethoscope,
    title: "FIGO · матка · аденомиоз",
    body: "3D-срез, маркеры миом, ниша рубца — учебный и рабочий режим.",
  },
  {
    icon: Sparkles,
    title: "PWA + мобильное",
    body: MOBILE_STORE_LINE_RU,
  },
  {
    icon: ShieldCheck,
    title: "Безопасность данных",
    body: "Анонимный режим без ФИО пациентов. Учётная запись и заметки врача хранятся защищённо.",
  },
];

export const PRICING_PLANS = [
  {
    id: "free",
    title: "Free",
    price: "0 ₽",
    period: "навсегда",
    description: "Знакомство с калькуляторами и открытыми материалами.",
    features: [
      "Рабочий стол врача: доступ к калькуляторам и справочникам",
      "Базовые калькуляторы",
      "Лимиты на разборы и кейсы",
    ],
    cta: "Открыть кабинет",
    href: "/app",
    highlighted: false,
  },
  {
    id: "pro",
    title: "PRO",
    price: formatProPriceLabelRub(),
    period: proSubscriptionPeriodLabelRu(),
    description: `Подписка с оплатой через ${PAYMENT_PROVIDER_PUBLIC_NAME_RU}. Полный доступ к квотам платформы.`,
    features: [
      "Расширенные лимиты кейсов",
      "Очередь AI-анализа",
      "Оплата картой РФ, чек на email",
    ],
    cta: "Войти и оформить PRO",
    href: "/login?redirectedFrom=/profile/pro",
    highlighted: true,
    icon: CreditCard,
  },
] as const;
