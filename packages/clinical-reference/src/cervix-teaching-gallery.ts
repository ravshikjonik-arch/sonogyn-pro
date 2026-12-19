export type CervixTeachingGalleryCard = {
  id: string;
  src: string;
  title: string;
  note?: string;
};

/** User teaching poster for cervical canal polyp. The picture does not set a diagnosis. */
export const CERVIX_TEACHING_GALLERY: readonly CervixTeachingGalleryCard[] = [
  {
    id: "cervical-canal-polyp",
    src: "/clinical/cervix-teaching/cervical-canal-polyp.jpg",
    title: "Полип цервикального канала",
    note: "Локальное образование внутри цервикального канала. Точный тип устанавливают гистологически.",
  },
];
