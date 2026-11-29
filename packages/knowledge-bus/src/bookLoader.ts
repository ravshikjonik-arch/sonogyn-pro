/**
 * bookLoader.ts — загрузка приватных book-паков «движка знаний» (изменение №3).
 *
 * Паки создаются конвейером scripts/ingest/ingest.py (книги PDF/TXT/MD → чанки)
 * в каталог packages/knowledge-engine/packs/. Они НЕ публичны: читаются только
 * серверным мозгом; сырые тексты не отдаются клиенту — только краткие цитаты
 * с атрибуцией в ответах ассистента (усечение на стороне оркестратора).
 * Паки не коммитятся в git (.gitignore) — остаются на устройстве владельца.
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import type { KnowledgePack } from "./types.js";

/** Структурная форма чанка книги (совместима с KnowledgeChunk, доп. поля ок). */
interface BookChunkLike {
  id: string;
  nosology: string[];
  topic: string;
  text: string;
  page?: number;
  citation: { organization: string; document: string; year?: number; status: string; url?: string };
}

interface BookPackLike {
  id: string;
  nosology: string;
  description?: string;
  private?: boolean;
  chunks: BookChunkLike[];
}

export interface LoadBookPacksResult {
  packs: KnowledgePack[];
  loaded: number;
  skipped: string[];
}

/** Парсит JSON пака книги в KnowledgePack (для fs и remote). */
export function knowledgePackFromBookJson(raw: unknown, fileName: string): KnowledgePack | null {
  const book = raw as BookPackLike;
  if (!book || !Array.isArray(book.chunks) || book.chunks.length === 0) return null;
  const chunks = book.chunks
    .filter(
      (c) =>
        c &&
        typeof c.id === "string" &&
        c.id.length > 0 &&
        typeof c.text === "string" &&
        c.text.trim().length > 0,
    )
    .map((c) => ({
      id: c.id,
      nosology: Array.isArray(c.nosology) && c.nosology.length > 0 ? c.nosology : ["other"],
      topic: c.topic || "",
      text: c.text || "",
      citation: {
        organization: c.citation?.organization ?? "Книга (внутренний движок)",
        document: c.citation?.document ?? fileName,
        year:
          typeof c.citation?.year === "number" && c.citation.year > 1900
            ? c.citation.year
            : new Date().getFullYear(),
        status: c.citation?.status ?? "книга · внутренний движок, не публично",
      },
    }));
  if (chunks.length === 0) return null;
  return {
    id: book.id || fileName.replace(/\.json$/, ""),
    nosology: book.nosology || "other",
    description: book.description ?? (book.private ? "Приватный пак книги" : undefined),
    chunks,
  };
}

/** Читает каталог паков; отсутствующий каталог → пустой результат (не ошибка). */
export async function loadBookPacksFromDir(dir: string): Promise<LoadBookPacksResult> {
  const result: LoadBookPacksResult = { packs: [], loaded: 0, skipped: [] };
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return result; // каталога нет — книг не загружено, мозг работает без них
  }
  for (const name of names.sort()) {
    if (!name.endsWith(".json") || name === "index.json") continue;
    try {
      const raw = JSON.parse(await readFile(path.join(dir, name), "utf-8")) as unknown;
      const pack = knowledgePackFromBookJson(raw, name);
      if (!pack) {
        result.skipped.push(name);
        continue;
      }
      result.packs.push(pack);
      result.loaded += 1;
    } catch {
      result.skipped.push(name);
    }
  }
  return result;
}

/** Объединяет remote + local без дублей по pack.id (remote приоритетнее). */
export function mergeBookPackResults(
  primary: LoadBookPacksResult,
  secondary: LoadBookPacksResult,
): LoadBookPacksResult {
  const byId = new Map<string, KnowledgePack>();
  for (const p of primary.packs) byId.set(p.id, p);
  for (const p of secondary.packs) {
    if (!byId.has(p.id)) byId.set(p.id, p);
  }
  return {
    packs: [...byId.values()],
    loaded: byId.size,
    skipped: [...new Set([...primary.skipped, ...secondary.skipped])],
  };
}

/** Каталог паков по умолчанию: env KNOWLEDGE_PACKS_DIR или стандартные пути монорепо. */
export function defaultBookPacksDir(candidates: string[] = []): string | undefined {
  const envDir = (() => {
    try {
      return typeof process !== "undefined" ? process.env?.KNOWLEDGE_PACKS_DIR : undefined;
    } catch {
      return undefined;
    }
  })();
  if (envDir) return envDir;
  const cwd = (() => {
    try {
      return typeof process !== "undefined" ? process.cwd() : "";
    } catch {
      return "";
    }
  })();
  const list = [
    ...candidates,
    cwd ? path.join(cwd, "packages", "knowledge-engine", "packs") : undefined,
    cwd ? path.join(cwd, "..", "packages", "knowledge-engine", "packs") : undefined,
    cwd ? path.join(cwd, "..", "..", "packages", "knowledge-engine", "packs") : undefined,
  ].filter((v): v is string => Boolean(v));
  return list[0];
}
