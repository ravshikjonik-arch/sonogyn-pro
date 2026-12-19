export type UterusTeachingGalleryCard = {
  id: string;
  src: string;
  title: string;
  /** Short gallery note. The picture does not set the endometrium assessment. */
  note?: string;
};

/** Teaching cards above the endometrium calculator. One list for web and mobile. */
export const UTERUS_TEACHING_GALLERY: readonly UterusTeachingGalleryCard[] = [
  {
    id: "serometra",
    src: "/clinical/uterus-teaching/serometra.jpg",
    title: "Серозометра",
    note: "Жидкость в полости матки, не свободная жидкость малого таза. Толщину жидкости не включают в измерение эндометрия.",
  },
  {
    id: "endometrial-polyp",
    src: "/clinical/uterus-teaching/endometrial-polyp.jpg",
    title: "Полип эндометрия",
    note: "УЗИ позволяет предположить полип. Окончательный тип образования устанавливают гистологически.",
  },
  {
    id: "endometrial-hyperplasia",
    src: "/clinical/uterus-teaching/endometrial-hyperplasia.jpg",
    title: "Гиперплазия эндометрия",
    note: "Утолщение эндометрия не равно гиперплазии. Диагноз устанавливают гистологически.",
  },
  {
    id: "tamoxifen-endometrium",
    src: "/clinical/uterus-teaching/tamoxifen-endometrium.jpg",
    title: "Тамоксифен и эндометрий",
    note: "УЗИ не подтверждает гиперплазию. Толщина сама по себе не определяет диагноз.",
  },
];
