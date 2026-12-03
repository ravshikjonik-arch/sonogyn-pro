# SonoGyn · Реестр открытых 3D-атласов анатомии (лицензионно-чистый)

> Единый манифест для интеграции 3D-атласа в платформу SonoGyn Pro.
> Статус: **только разрешённые для коммерческой платформы источники** (CC BY / CC BY-SA, без NC).
> Подготовлено на базе анализа открытых репозиториев. Перед релизом — финальная сверка лицензий юристом (см. раздел «Гигиена»).

---

## 1. Принцип отбора (одна строка)

| Флаг лицензии | Значение | Для коммерческой SonoGyn |
|---|---|---|
| **CC BY 4.0** | атрибуция, без ShareAlike | ✅ брать — производные можно не открывать |
| **CC BY-SA 4.0 / 2.1 Japan** | атрибуция + ShareAlike | ✅ брать — производные **3D-файлов** остаются открытыми (код/UI — ваш) |
| **CC BY-NC / CC BY-NC-SA** | non-commercial | ❌ **запрет** — не использовать в платной платформе |
| прочее (радио-сеть и т.п.) | не анатомия | ❌ не относится |

---

## 2. ✅ БЕРЁМ — итоговый список источников

### A. NIH 3D (приоритет №1 — самая свободная)
- **Репозиторий / источник:** https://3d.nih.gov  ·  серия «Human Skeleton» (автор My Segmenter)
- **Лицензия:** **CC BY 4.0** (без SA)
- **Что брать:** скелетные модели (таз, кости конечностей)
- **Почему:** коммерция разрешена, атрибуция только BY, **ShareAlike НЕТ** → переработанные модели можно держать закрытыми.
- **Атрибуция:** `NIH 3D (3d.nih.gov) — "Human Skeleton" by My Segmenter, CC BY 4.0`

### B. Anatomy Digital (лучший «готовый» набор)
- **Репозиторий:** https://github.com/MJunJunJun/anatomy-digital-models
- **Лицензия:** **CC BY-SA 4.0**
- **Что брать:** релизы (GLB/FBX по 9 системам органов), уже **вырезаны NC-части** (ухо, почка)
- **Почему:** оптимизированы для веба, системный разбой, сразу готовы к рендеру
- **Атрибуция (единый блок):**
  ```
  Z-Anatomy – The libre 3D atlas of anatomy – CC BY-SA 4.0
  BodyParts3D – The Database Center for Life Science – CC BY-SA 2.1 Japan
  Adapted by Arjun Technology for Anatomy Digital – CC BY-SA 4.0
  ```

### C. BodyParts3D (корень атрибуции)
- **Репозиторий:** https://github.com/Kevin-Mattheus-Moerman/BodyParts3D  ·  DBCLS, Япония
- **Лицензия:** **CC BY-SA 2.1 Japan**
- **Что брать:** как канонический первоисточник для честной атрибуции (особенно если используете производные A/B/C)
- **Нюанс:** «сырой» формат (STL/OBJ), тяжёлый, только мужская модель, FMA-названия — для веба брать готовые производные (B), а не исходник
- **Атрибуция:** `BodyParts3D, (c) The Database Center for Life Science, licensed under CC Attribution-Share Alike 2.1 Japan`
- **Цитирование:** Mitsuhashi N, Fujieda K, Tamura T, Kawamoto S, Takagi T, Okubo K. BodyParts3D: 3D structure database for anatomical concepts. Nucleic Acids Res. 2009;37(Database issue):D782-5. DOI: 10.18908/lsdba.nbdc00837-000

### D. Z-Anatomy (детализация — С ФИЛЬТРАЦИЕЙ)
- **Репозиторий:** https://github.com/Z-Anatomy/Models-of-human-anatomy
- **Лицензия:** **CC BY-SA 4.0**, но **часть файлов — CC BY-NC** (см. раздел 3)
- **Что брать:** только чистые BY-SA-файлы (большинство систем)
- **Чего НЕ брать:** внутреннее ухо (Dundee), почка (Lissie Cowley) — они NC
- **Авторы:** Gauthier KERVYN (design, 3D, anatomy), Marcin ZIELINSKI (Python/Bender)
- **Атрибуция:** `Z-Anatomy - The libre 3D atlas of anatomy - CC-BY-SA 4.0` и `BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan`

### E. Производные (точечно, всё CC BY-SA 4.0)
- **Anatomia Aperta 3D** — https://github.com/tspiriev/Anatomia-Aperta-3D (расширенная нервная система; автор Toma Spiriev, MD, PhD)
- **lucgrn3/anatomy-models** — https://github.com/lucgrn3/anatomy-models (кости/мышцы/связки, glTF 2.0; источники: Z-Anatomy, BodyParts3D, NIH 3D, Sketchfab CC BY 4.0 — Elon Univ., USF, OSU)
- **Aphtharsia/anatomy-models** — https://github.com/Aphtharsia/anatomy-models (185 адаптированных файлов; 6 skin-файлов MakeHuman **CC0** — публичное достояние, можно без атрибуции)

---

## 3. ❌ НЕ БЕРЁМ — чёрный список (NC / не по теме)

| Источник / файл | Лицензия | Причина отказа |
|---|---|---|
| Inner ear (Cranial Nerves & Foramina) — Univ. of Dundee, CAHID | **CC BY-NC-SA 4.0** | non-commercial → запрет |
| Anatomy of the Inner Ear — Univ. of Dundee School of Medicine | **CC BY-NC-SA 4.0** | non-commercial → запрет |
| Kidney — Lissie Cowley | **CC BY-NC 4.0** | non-commercial → запрет |
| RadioNyra (RadioNyra99/RadioNyra) | — | не анатомия (радио-сеть США) — ложное совпадение имени |

> Эти NC-файлы **уже удалены** в наборе Anatomy Digital (B) — поэтому B берём целиком, а D (Z-Anatomy) фильтруем вручную.

---

## 4. Соответствие систем → ниша SonoGyn (OB/GYN + УЗИ)

| Система (из наборов B/C/D) | Файл в наборах | Релевантность для SonoGyn |
|---|---|---|
| Skeletal (таз) | `01_skeletal` (таз, крестец, бедро FMA24474/24477/24480) | ⭐⭐⭐ база акушерского таза |
| Visceral | `08_visceral` (матка, яичники, трубы, мочевой пузырь, прямая кишка) | ⭐⭐⭐ ядро гинекологии |
| Cardiovascular | `05_cardiovascular` (маточные артерии, тазовое венозное сплетение) | ⭐⭐⭐ УЗИ сосудов малого таза |
| Nervous & sense | `07_nervous_sense` (крестцовое сплетение, n. pudendus) | ⭐⭐ регионарная анестезия |
| Lymphoid | `06_lymphoid` | ⭐⭐ лимфоузлы таза |
| Muscular / joints | `03_joints`, `04_muscles` | ⭐⭐ промежность, тазовое дно |
| Regions | `09_regions` | ⭐⭐ топография малого таза |
| **Fetal / Obstetric** | — | ❌ **в открытых наборах НЕТ** → нужна отдельная закупка (Primal Pictures / Complete Anatomy) или собственная сборка |

---

## 5. Готовый блок CREDITS.md (вставить в платформу, страница «Источники»)

```markdown
# Источники 3D-моделей анатомии

SonoGyn использует открытые анатомические модели под лицензиями Creative Commons.

- BodyParts3D, (c) The Database Center for Life Science — CC BY-SA 2.1 Japan
  Mitsuhashi N, et al. BodyParts3D: 3D structure database for anatomical concepts.
  Nucleic Acids Res. 2009;37(Database issue):D782-5. https://doi.org/10.18908/lsdba.nbdc00837-000
- Z-Anatomy — The libre 3D atlas of anatomy — CC BY-SA 4.0
  (Gauthier Kervyn, Marcin Zielinski)
- Anatomy Digital — adaptation of Z-Anatomy / BodyParts3D — CC BY-SA 4.0
  (Arjun Technology)
- NIH 3D (3d.nih.gov) — "Human Skeleton" by My Segmenter — CC BY 4.0
- Anatomia Aperta 3D — based on BodyParts3D/Z-Anatomy — CC BY-SA 4.0 (Toma Spiriev)
- MakeHuman body surfaces — CC0 (public domain)

Модели, адаптированные SonoGyn, распространяются под той же лицензией, что и
исходные 3D-файлы (CC BY / CC BY-SA). UI, обучающий слой, квизы и интеграция
с калькуляторами являются собственностью SonoGyn.
```

---

## 6. CI-фильтр (блокировать попадание NC в билд)

Добавить в сборку проверку — любой из этих маркеров в пути/имени файла → **ошибка сборки**:

```
# запрещённые (non-commercial)
*inner*ear*, *inner-ear*, *cranial*nerve*foramina*, *kidney*Lissie*, *dundee*,
*CC-BY-NC*, *BY-NC*, *non-commercial*
```

Белый список разрешённых лицензионных строк для автоматической проверки:
```
CC BY 4.0
CC BY-SA 4.0
CC BY-SA 2.1 Japan
CC0
```

Проверка путей: `pnpm check:atlas-licenses` (`scripts/check-atlas-licenses.mjs`), шаг CI сразу после checkout. Смотрит имена файлов в git, кроме `docs/` и `*.md`, чтобы этот чёрный список сам сборку не ронял.

---

## 7. Итоговый вердикт

| Действие | Источник | Лицензия | Статус |
|---|---|---|---|
| Брать (база) | Anatomy Digital | CC BY-SA 4.0 (NC-free) | ✅ |
| Брать (корень атрибуции) | BodyParts3D | CC BY-SA 2.1 Japan | ✅ |
| Брать (свободные куски) | NIH 3D | CC BY 4.0 | ✅ |
| Брать (детализация, фильтр) | Z-Anatomy (чистые) | CC BY-SA 4.0 | ✅ |
| Брать (точечно) | Anatomia Aperta / lucgrn3 / Aphtharsia | CC BY-SA 4.0 / CC0 | ✅ |
| Исключить | ухо Dundee, почка Lissie | CC BY-NC | ❌ |
| Не относится | RadioNyra | — | ❌ |

**Вывод:** коммерчески-чистый 3D-атлас собирается из B + C + NIH 3D + (D минус NC).
Уникальный слой SonoGyn (OB/GYN-разметка, квизы, связка со шкалами BI-RADS/O-RADS)
остаётся собственностью платформы. Фетальные модели — отдельная закупка.
