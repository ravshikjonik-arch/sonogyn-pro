import { ClinicalDomainHub } from "@/components/clinical/ClinicalDomainHub";
import { TOOLS_HOME_DOMAINS, type DomainHubGroup } from "@/lib/nav/domain-hubs";
import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools");

const GROUPS: DomainHubGroup[] = [
  {
    title: "Специальности",
    cards: TOOLS_HOME_DOMAINS.map((domain) => ({
      href: domain.href,
      title: domain.title,
      description: domain.description,
    })),
  },
  {
    title: "Ещё",
    cards: [
      {
        href: "/tools/pharmacy",
        title: "Аптека врача",
        description: "Регистрационные удостоверения ГРЛС",
      },
      {
        href: "/tools/contraception",
        title: "Контрацепция · MEC / SPR",
        description: "Подбор метода, пропуск КОК, исключение беременности",
        primary: true,
      },
      {
        href: "/tools/consensus",
        title: "Международные стандарты",
        description: "Консенсусы: комнаты, калькуляторы, статусы",
        primary: true,
      },
      {
        href: "/tools/refs",
        title: "Справочник",
        description: "КР, нормы, атласы и курсы",
      },
      {
        href: "/tools/mapping",
        title: "Анатомические макеты",
        description: "Матка, яичник, молочная железа",
      },
      {
        href: "/cases",
        title: "Чат врачей",
        description: "Общий канал",
      },
    ],
  },
];

export default function ToolsHubPage() {
  return (
    <ClinicalDomainHub
      title="Три роли"
      description="Сначала специальность: УЗИ, акушер или гинеколог. Внутри — шкалы, протоколы и гайды."
      groups={GROUPS}
      backHref="/home"
      backLabel="← Разделы"
    />
  );
}
