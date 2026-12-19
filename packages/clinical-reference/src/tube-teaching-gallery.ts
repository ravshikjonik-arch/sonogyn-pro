export type TubeTeachingGalleryCard = {
  id: string;
  src: string;
  title: string;
  note?: string;
};

/** User teaching posters for fallopian tubes. Not O-RADS ovary cards. */
export const TUBE_TEACHING_GALLERY: readonly TubeTeachingGalleryCard[] = [
  {
    id: "hydrosalpinx",
    src: "/clinical/tube-teaching/hydrosalpinx.jpg",
    title: "Гидросальпинкс",
    note: "Расширенная маточная труба с жидкостным содержимым. Неполные перегородки могут быть складками стенки.",
  },
  {
    id: "pyosalpinx",
    src: "/clinical/tube-teaching/pyosalpinx.jpg",
    title: "Пиосальпинкс",
    note: "Расширенная маточная труба с гнойным содержимым. Оценка вместе с клинической картиной.",
  },
];
