/**
 * mecEngine.ts — детерминированный движок категорий приемлемости контрацепции
 * (изменение №10; модуль contraception-engine).
 *
 * Принципы платформы: LLM не «считает» — категории выдаёт lookup-движок по
 * машинно-читаемому реестру; каждое состояние/квалификатор имеет начало и
 * продолжение использования; категорию выставляет врач (дисклеймер в ответе).
 * Данные — собственные формулировки «по мотивам» ВОЗ MEC 5-е изд., отечественных
 * критериев 2023 и КР МЗ РФ 2026; SEED-контур, сверять с полным реестром.
 */
import raw from "./mecData.json";

export interface MecMethod {
  id: string;
  name: string;
}

export interface MecRow {
  methodId: string;
  methodName: string;
  start: number;
  cont: number;
  note?: string;
}

export interface MecCondition {
  id: string;
  name: string;
  summary: string;
  rows: Record<string, [number, number] | [number, number, string]>;
}

export interface MecLookupResult {
  conditionId: string;
  conditionName: string;
  summary: string;
  rows: MecRow[];
  attribution: { organization: string; document: string; year: number };
  disclaimer: string;
}

interface MecData {
  id: string;
  version: string;
  organization: string;
  document: string;
  year: number;
  status: string;
  disclaimer: string;
  methods: MecMethod[];
  legend: Record<string, string>;
  conditions: MecCondition[];
}

const data = raw as unknown as MecData;

export function mecData(): MecData {
  return data;
}

export function mecMethods(): MecMethod[] {
  return data.methods;
}

export function mecConditions(): Array<Pick<MecCondition, "id" | "name" | "summary">> {
  return data.conditions.map((c) => ({ id: c.id, name: c.name, summary: c.summary }));
}

export function mecLegend(): Record<string, string> {
  return data.legend;
}

const isRow = (v: unknown): v is [number, number] | [number, number, string] =>
  Array.isArray(v) && v.length >= 2 && typeof v[0] === "number" && typeof v[1] === "number" &&
  v[0] >= 1 && v[0] <= 4 && v[1] >= 1 && v[1] <= 4;

/** Lookup: состояние → категории по всем методам (начало/продолжение). */
export function mecLookup(conditionId: string): MecLookupResult | null {
  const cond = data.conditions.find((c) => c.id === conditionId);
  if (!cond) return null;
  const rows: MecRow[] = [];
  for (const m of data.methods) {
    const cell = cond.rows[m.id];
    if (!isRow(cell)) continue;
    rows.push({
      methodId: m.id,
      methodName: m.name,
      start: cell[0],
      cont: cell[1],
      note: typeof cell[2] === "string" && cell[2].length > 0 ? cell[2] : undefined,
    });
  }
  if (rows.length === 0) return null;
  return {
    conditionId: cond.id,
    conditionName: cond.name,
    summary: cond.summary,
    rows,
    attribution: { organization: data.organization, document: data.document, year: data.year },
    disclaimer: data.disclaimer,
  };
}

/** Категория конкретного «состояние × метод» (для интеграций и тестов). */
export function mecCategory(
  conditionId: string,
  methodId: string,
): { start: number; cont: number; note?: string } | null {
  const res = mecLookup(conditionId);
  if (!res) return null;
  const row = res.rows.find((r) => r.methodId === methodId);
  if (!row) return null;
  return { start: row.start, cont: row.cont, note: row.note };
}

/** Пак знаний для шины (KnowledgeBus): по одному чанку на состояние + SPR-сводка. */
export function mecPack(): {
  id: string;
  nosology: string;
  description: string;
  chunks: Array<{
    id: string;
    nosology: string[];
    topic: string;
    text: string;
    citation: { organization: string; document: string; year: number; status: string };
  }>;
} {
  const citation = {
    organization: data.organization,
    document: data.document,
    year: data.year,
    status: data.status,
  };
  const chunks = data.conditions.map((c, i) => {
    const parts: string[] = [];
    for (const m of data.methods) {
      const cell = c.rows[m.id];
      if (!isRow(cell)) continue;
      parts.push(
        `${m.name}: начало ${cell[0]}/продолжение ${cell[1]}${typeof cell[2] === "string" && cell[2] ? ` (${cell[2]})` : ""}`,
      );
    }
    return {
      id: `mec-${c.id}`,
      nosology: ["contraception"],
      topic: `Контрацепция · ${c.name}`,
      text: `${c.summary} Категории (1 нет ограничений · 2 преимущества перевешивают · 3 риски перевешивают · 4 не использовать): ${parts.join("; ")}. ${data.disclaimer} [${data.organization}, ${data.year}]`,
      citation,
    };
  });
  chunks.push({
    id: "mec-legend",
    nosology: ["contraception"],
    topic: "Контрацепция · шкала категорий MEC",
    text: "Категории приемлемости: 1 — нет ограничений; 2 — преимущества в целом перевешивают риски; 3 — риски обычно перевешивают преимущества; 4 — не использовать. Категории определяются отдельно для начала и для продолжения использования. Категорию выставляет врач — решение за врачом.",
    citation,
  });
  return {
    id: "contraception-mec-ru",
    nosology: "contraception",
    description: "Категории приемлемости контрацепции (MEC): состояние × метод",
    chunks,
  };
}
