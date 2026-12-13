import Link from "next/link";

const ROLES = [
  {
    href: "/tools/ultrasound",
    image: "/marketing/roles/card-machine.jpg?v=plain",
    imageAlt: "Аппарат УЗИ",
    kicker: "Ультразвук",
    title: "Я врач УЗИ",
    text: "Все шкалы, атласы, протоколы и гайды ультразвука.",
    points: ["O-RADS · BI-RADS · TI-RADS · IOTA", "Атласы и плоскости сканирования", "Протоколы и клинические рекомендации"],
  },
  {
    href: "/tools/obstetrics",
    image: "/marketing/roles/card-baby.jpg",
    imageAlt: "Новорождённый",
    kicker: "Беременность",
    title: "Я акушер",
    text: "Срок, плод, допплер, КТГ и акушерский протокол.",
    points: ["Фетометрия, FMF, ISUOG", "КТГ, Bishop, VBAC", "Акушерский протокол"],
  },
  {
    href: "/tools/gynecology",
    image: "/marketing/roles/card-chair.jpg",
    imageAlt: "Кресло гинеколога",
    kicker: "Гинекология",
    title: "Я гинеколог",
    text: "Придатки, матка, шейка, контрацепция и протоколы.",
    points: ["O-RADS, FIGO, эндометриоз", "Контрацепция MEC", "Шейка и протокол придатков"],
  },
] as const;

export function RoleDoors() {
  return (
    <section id="roles" className="scroll-mt-24 px-5 pb-16 pt-16 md:px-8 md:pt-20" aria-labelledby="role-doors-heading">
      <div className="mx-auto max-w-6xl">
        <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-[var(--clinical-primary)]">
          Три входа
        </p>
        <h2
          id="role-doors-heading"
          className="mt-3 max-w-3xl font-serif text-4xl leading-tight text-[var(--clinical-foreground)] md:text-5xl"
        >
          Один рабочий стол.
          <span className="mt-1 block italic">Три роли врача.</span>
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
          Шкалы, протоколы и гайды разложены по специальности. Справочно, не диагноз.
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {ROLES.map((role) => (
            <Link key={role.href} href={role.href} className="group flex flex-col">
              <div className="relative aspect-[3/4] overflow-hidden border border-[var(--clinical-border)] bg-[#101116]">
                <img
                  src={role.image}
                  alt={role.imageAlt}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <span className="mt-4 text-[11px] uppercase tracking-[0.16em] text-[var(--clinical-primary)]">
                {role.kicker}
              </span>
              <span className="mt-2 font-serif text-3xl leading-none text-[var(--clinical-foreground)]">
                {role.title}
              </span>
              <span className="mt-3 text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
                {role.text}
              </span>
              <ul className="mt-4 space-y-1.5 text-sm text-[var(--clinical-foreground)]">
                {role.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <span className="mt-5 inline-flex w-fit rounded-full border border-[color-mix(in_srgb,var(--clinical-primary)_40%,transparent)] px-4 py-2 text-sm text-[var(--clinical-primary)]">
                Открыть маршрут
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
