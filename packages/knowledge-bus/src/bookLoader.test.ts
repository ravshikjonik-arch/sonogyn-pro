import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { loadBookPacksFromDir } from "./bookLoader.js";
import { KnowledgeBus } from "./bus.js";

describe("bookLoader: приватные паки книг → шина знаний", () => {
  let dir0 = "";
  let dir1 = "";
  before(async () => {
    dir0 = await mkdtemp(path.join(tmpdir(), "kb-empty-"));
    dir1 = await mkdtemp(path.join(tmpdir(), "kb-books-"));
  });
  const fixture = {
    id: "book-test-book",
    nosology: "obstetrics",
    description: "Книга: Тестовое руководство (чанков 2)",
    private: true,
    chunks: [
      {
        id: "book-test-book-0001-00001",
        nosology: ["obstetrics"],
        topic: "Глава 1. Скрининг",
        text: "Комбинированный скрининг включает измерение воротникового пространства и биохимию. Выявляемость синдрома Дауна достигает девяноста процентов.",
        page: 1,
        citation: { organization: "SonoGyn Press", document: "Тестовое руководство — Тестов Т.Т.", year: 2025, status: "книга · внутренний движок, не публично" },
      },
      {
        id: "book-test-book-0002-00002",
        nosology: ["adnexa"],
        topic: "Глава 2. Придатки",
        text: "Простое однокамерное безэховое образование придатков практически всегда доброкачественное. Тактика зависит от размера.",
        page: 2,
        citation: { organization: "SonoGyn Press", document: "Тестовое руководство — Тестов Т.Т.", year: 2025, status: "книга · внутренний движок, не публично" },
      },
      { id: "bad", nosology: [], topic: "", text: "", citation: {} },
    ],
  };

  after(async () => {
    await rm(dir0, { force: true, recursive: true });
    await rm(dir1, { force: true, recursive: true });
  });

  it("отсутствующий каталог → 0 паков, без исключения", async () => {
    const r = await loadBookPacksFromDir(path.join(dir0, "nope"));
    assert.equal(r.packs.length, 0);
    assert.equal(r.loaded, 0);
  });

  it("читает пак: чанки с цитатами, битые чанки отбрасываются, private сохранён", async () => {
    await writeFile(path.join(dir1, "book-test-book.json"), JSON.stringify(fixture), "utf-8");
    await writeFile(path.join(dir1, "index.json"), JSON.stringify([{ pack: "book-test-book.json" }]), "utf-8");
    await writeFile(path.join(dir1, "not-a-pack.txt"), "nope", "utf-8");
    const r = await loadBookPacksFromDir(dir1);
    assert.equal(r.loaded, 1);
    assert.equal(r.packs.length, 1);
    const pack = r.packs[0];
    assert.equal(pack.chunks.length, 2, "пустой/битый чанк отброшен");
    assert.equal(pack.chunks[0].citation.year, 2025);
    assert.ok(pack.chunks[0].citation.status.includes("не публично"));
    // битый файл JSON пропускается без падения
    await writeFile(path.join(dir1, "broken.json"), "{не-json", "utf-8");
    const r2 = await loadBookPacksFromDir(dir1);
    assert.equal(r2.loaded, 1);
    assert.deepEqual(r2.skipped.includes("broken.json"), true);
  });

  it("паки книг в шине: поиск и фильтры работают; цитата атрибуирована", async () => {
    const r = await loadBookPacksFromDir(dir1);
    const bus = new KnowledgeBus();
    for (const pack of r.packs) bus.registerPack(pack);
    const hits = bus.search("воротниковое пространство скрининг", { nosology: "obstetrics" });
    assert.ok(hits.length >= 1);
    assert.ok(hits[0].chunk.citation.document.includes("Тестовое руководство"));
    const stats = bus.stats();
    assert.ok((stats.byNosology["adnexa"] ?? 0) >= 1, "второй чанк в шине");
  });
});
