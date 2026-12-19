export type OradsTeachingGalleryCard = {
  id: string;
  src: string;
  title: string;
  /** Short gallery note. The picture does not assign the O-RADS category. */
  note?: string;
};

/** One list for the gallery above the calculator and for the result card. */
export const ORADS_TEACHING_GALLERY: readonly OradsTeachingGalleryCard[] = [
  { id: "normal-ovary", src: "/clinical/orads-teaching/normal-ovary.jpg", title: "Нормальный яичник" },
  { id: "postmenopausal-ovary", src: "/clinical/orads-teaching/postmenopausal-ovary.jpg", title: "Яичник в постменопаузе" },
  { id: "multifollicular-ovary", src: "/clinical/orads-teaching/multifollicular-ovary.jpg", title: "Мультифолликулярный яичник" },
  { id: "corpus-luteum", src: "/clinical/orads-teaching/corpus-luteum.jpg", title: "Жёлтое тело" },
  { id: "functional-cyst", src: "/clinical/orads-teaching/functional-cyst.jpg", title: "Функциональная киста яичника" },
  { id: "hemorrhagic-cyst", src: "/clinical/orads-teaching/hemorrhagic-cyst.jpg", title: "Геморрагическая киста яичника" },
  { id: "endometrioma", src: "/clinical/orads-teaching/endometrioma.jpg", title: "Эндометриома яичника" },
  { id: "dermoid", src: "/clinical/orads-teaching/dermoid.jpg?v=2", title: "Дермоидная киста яичника" },
  { id: "multilocular-cyst", src: "/clinical/orads-teaching/multilocular-cyst.jpg?v=6", title: "Многокамерная киста яичника" },
  { id: "mucinous-cyst", src: "/clinical/orads-teaching/mucinous-cyst.jpg?v=4", title: "Муцинозная киста яичника" },
  {
    id: "multilocular-free-fluid",
    src: "/clinical/orads-teaching/multilocular-free-fluid.jpg?v=2",
    title: "Многокамерное образование и свободная жидкость",
  },
  {
    id: "unilocular-papillary",
    src: "/clinical/orads-teaching/unilocular-papillary.jpg",
    title: "Однокамерное образование с папиллярным разрастанием",
  },
  { id: "mural-component", src: "/clinical/orads-teaching/mural-component.jpg?v=2", title: "Образование с пристеночным компонентом" },
  { id: "paraovarian-cyst", src: "/clinical/orads-teaching/paraovarian-cyst.jpg", title: "Параовариальная киста" },
  { id: "peritoneal-inclusion", src: "/clinical/orads-teaching/peritoneal-inclusion.jpg?v=2", title: "Серозоцеле" },
  {
    id: "ovarian-apoplexy",
    src: "/clinical/orads-teaching/ovarian-apoplexy.jpg",
    title: "Апоплексия яичника",
    note: "Не категория O-RADS. Острая боль и свободная жидкость требуют исключения других причин, включая внематочную беременность.",
  },
];
