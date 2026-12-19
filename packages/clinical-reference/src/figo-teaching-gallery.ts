export type FigoTeachingGalleryCard = {
  id: string;
  src: string;
  title: string;
  note?: string;
};

/** User teaching posters for uterine fibroid FIGO. The picture does not assign the type. */
export const FIGO_TEACHING_GALLERY: readonly FigoTeachingGalleryCard[] = [
  {
    id: "overview",
    src: "/clinical/figo-teaching/figo-overview.jpg",
    title: "Классификация миом матки FIGO",
    note: "Типы 0–8 и гибридные формы. Первая цифра — отношение к эндометрию, вторая — к серозе.",
  },
  {
    id: "0",
    src: "/clinical/figo-teaching/figo-0.jpg",
    title: "FIGO 0",
    note: "Субмукозный узел на ножке, полностью в полости. Интрамурального компонента нет.",
  },
  {
    id: "1",
    src: "/clinical/figo-teaching/figo-1.jpg",
    title: "FIGO 1",
    note: "Субмукозный узел, интрамуральная часть < 50%.",
  },
  {
    id: "2",
    src: "/clinical/figo-teaching/figo-2.jpg",
    title: "FIGO 2",
    note: "Субмукозный узел, интрамуральная часть ≥ 50%.",
  },
  {
    id: "3",
    src: "/clinical/figo-teaching/figo-3.jpg",
    title: "FIGO 3",
    note: "Интрамуральный узел с контактом с эндометрием, в полость не выступает.",
  },
  {
    id: "4",
    src: "/clinical/figo-teaching/figo-4.jpg",
    title: "FIGO 4",
    note: "Интрамуральный узел без контакта с эндометрием и серозой.",
  },
  {
    id: "5",
    src: "/clinical/figo-teaching/figo-5.jpg",
    title: "FIGO 5",
    note: "Субсерозный узел, интрамуральная часть ≥ 50%.",
  },
  {
    id: "6",
    src: "/clinical/figo-teaching/figo-6.jpg",
    title: "FIGO 6",
    note: "Субсерозный узел, интрамуральная часть < 50%.",
  },
  {
    id: "7",
    src: "/clinical/figo-teaching/figo-7.jpg",
    title: "FIGO 7",
    note: "Субсерозный узел на ножке. Интрамурального компонента нет.",
  },
  {
    id: "8",
    src: "/clinical/figo-teaching/figo-8.jpg",
    title: "FIGO 8",
    note: "Другие локализации: шейка, связки, паразитарный узел. На карточке пример шеечной миомы.",
  },
  {
    id: "2-5",
    src: "/clinical/figo-teaching/figo-2-5.jpg",
    title: "FIGO 2–5",
    note: "Гибридный узел: первая цифра — отношение к эндометрию, вторая — к серозе.",
  },
  {
    id: "2-6",
    src: "/clinical/figo-teaching/figo-2-6.jpg",
    title: "FIGO 2–6",
    note: "Гибридный узел: субмукозный и субсерозный компоненты.",
  },
  {
    id: "3-5",
    src: "/clinical/figo-teaching/figo-3-5.jpg",
    title: "FIGO 3–5",
    note: "Гибридный узел: контакт с эндометрием, в полость не выступает, субсерозный компонент.",
  },
  {
    id: "3-6",
    src: "/clinical/figo-teaching/figo-3-6.jpg",
    title: "FIGO 3–6",
    note: "Гибридный узел: контакт с эндометрием и субсерозный компонент.",
  },
];
