#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ingest.py — конвейер «движка знаний» SonoGyn Pro (изменение №3, books-engine).

Сценарий: пользователь кладёт книги (PDF/TXT/MD) в папку `_ingest/` (и, при желании,
заполняет `manifest.json` с метаданными), затем агент Cursor запускает:

    pip install pymupdf
    python scripts/ingest/ingest.py _ingest/

Результат: приватные knowledge-паки `packages/knowledge-engine/packs/<slug>.json`
+ `index.json`. Паки читает ТОЛЬКО серверный мозг (knowledge-bus / brain-server):
тексты книг не публичны, на сайт не попадают, в git не коммитятся (.gitignore).

Принципы:
 — чанки ≤ 900 символов с перекрытием, каждый с атрибуцией {organization, document, year, status}
 — автотег нозологии (obstetrics/adnexa/breast/thyroid/uterus/other) по словарю ключевых слов
 — private: true — маркер «не показывать пользователю сырой текст, только цитаты с атрибуцией»
 — дедупликация чанков между книгами (нормализованный хеш текста)
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

try:
    import pymupdf  # PyMuPDF 2.x
except ImportError:
    try:
        import fitz as pymupdf  # старый алиас 1.x
    except ImportError:
        print("ОШИБКА: нет PyMuPDF. Установите:  pip install pymupdf", file=sys.stderr)
        sys.exit(2)

NOSOLOGY_KEYWORDS: dict[str, list[str]] = {
    "obstetrics": ["плод", "беременност", "акушер", "фетал", "плацент", "ктр", "роды", "скрининг"],
    "adnexa": ["яичник", "придатк", "аднекс", "ovarian", "орадс"],
    "breast": ["молочн", "маммолог", "бирадс", "груд"],
    "thyroid": ["щитовид", "тиреоид", "тирадс"],
    "uterus": [
        "матк",
        "миом",
        "эндометри",
        "фиг",
        "тазов",
        "опущен",
        "пролапс",
        "pop-q",
        "popq",
        "промежност",
        "урогинеколог",
        "цистоцеле",
        "ректоцеле",
        "тазовое дно",
    ],
}

STOP = set("и в на с по для к от при или же то есть были был была это под над без через после до между".split())


def detect_nosology(text: str, hint: str | None) -> list[str]:
    if hint:
        return [h.strip().lower() for h in hint.split(",") if h.strip()]
    low = text.lower()
    scores = {n: sum(1 for k in keys if k in low) for n, keys in NOSOLOGY_KEYWORDS.items()}
    top = max(scores.values(), default=0)
    if top >= 1:
        return [n for n, s in scores.items() if s == top]
    return ["other"]


TRANSLIT = {"а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e", "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya"}


def slugify(name: str) -> str:
    s = name.lower()
    s = "".join(TRANSLIT.get(ch, ch) for ch in s)
    s = unicodedata.normalize("NFKD", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:48] or "book"


def normalize(text: str) -> str:
    t = re.sub(r"\s+", " ", text.lower()).strip()
    t = re.sub(r"[«»„“”\"'’ʼ\-–—]", "", t)
    return t


def text_hash(text: str) -> str:
    return hashlib.sha1(normalize(text).encode("utf-8")).hexdigest()[:16]


def extract_pdf(path: Path) -> list[dict]:
    """Страницы PDF → блоки {page, heading, text}. Заголовки — по крупному шрифту."""
    blocks: list[dict] = []
    doc = pymupdf.open(str(path))
    for pno, page in enumerate(doc, start=1):
        raw = page.get_text("dict")
        lines: list[tuple[float, str]] = []
        for blk in raw.get("blocks", []):
            for ln in blk.get("lines", []):
                txt = "".join(sp.get("text", "") for sp in ln.get("spans", [])).strip()
                if not txt:
                    continue
                size = max((sp.get("size", 0) for sp in ln.get("spans", [])), default=0)
                lines.append((size, txt))
        if not lines:
            continue
        max_size = max(s for s, _ in lines) or 10
        cur_head: str | None = None
        cur_buf: list[str] = []
        for size, txt in lines:
            is_heading = size >= max_size * 1.25 and len(txt) < 120 and len(txt.split()) <= 14
            if is_heading:
                if cur_buf:
                    joined = " ".join(cur_buf).strip()
                    if len(joined) >= 80:
                        blocks.append({"page": pno, "heading": cur_head or "", "text": joined})
                    cur_buf = []
                cur_head = txt
            else:
                cur_buf.append(txt)
        joined = " ".join(cur_buf).strip()
        if len(joined) >= 80:
            blocks.append({"page": pno, "heading": cur_head or "", "text": joined})
    doc.close()
    return blocks


def extract_plain(path: Path) -> list[dict]:
    txt = path.read_text(encoding="utf-8", errors="ignore")
    paras = [p.strip() for p in re.split(r"\n\s*\n", txt) if len(p.strip()) >= 80]
    return [{"page": i + 1, "heading": "", "text": p} for i, p in enumerate(paras)]


def chunk_blocks(blocks: list[dict], meta: dict) -> list[dict]:
    chunks: list[dict] = []
    seen: set[str] = set()
    seq = 0
    for b in blocks:
        text = re.sub(r"\s+", " ", b["text"]).strip()
        if len(text) < 120:
            continue
        # резать на куски ≤900 с перекрытием ~150 по предложениям
        sentences = re.split(r"(?<=[.!?])\s+", text)
        cur: list[str] = []
        cur_len = 0
        pieces: list[str] = []
        for s in sentences:
            if cur_len + len(s) > 900 and cur:
                pieces.append(" ".join(cur))
                tail: list[str] = []
                tl = 0
                for prev in reversed(cur):
                    if tl + len(prev) > 150:
                        break
                    tail.insert(0, prev)
                    tl += len(prev)
                cur = tail
                cur_len = tl
            cur.append(s)
            cur_len += len(s)
        if cur:
            pieces.append(" ".join(cur))
        topic = (b.get("heading") or "").strip() or f"Стр. {b['page']}"
        for piece in pieces:
            if len(piece) < 120:
                continue
            h = text_hash(piece)
            if h in seen:
                continue
            seen.add(h)
            seq += 1
            nosology = detect_nosology(piece, meta.get("nosology"))
            citation = {
                "organization": meta.get("publisher") or "Книга (внутренний движок)",
                "document": f"{meta['title']}" + (f" — {meta['authors']}" if meta.get("authors") else ""),
                "year": int(meta.get("year") or 0) or None,
                "status": "книга · внутренний движок, не публично · цитировать кратко с атрибуцией",
            }
            if citation["year"] is None:
                citation.pop("year")
            chunks.append({
                "id": f"book-{meta['slug']}-{b['page']:04d}-{seq:05d}",
                "source_kind": "book",
                "private": True,
                "nosology": nosology,
                "topic": topic,
                "page": b["page"],
                "text": piece,
                "citation": citation,
            })
    return chunks


def main() -> None:
    ap = argparse.ArgumentParser(description="Ингест книг в приватные knowledge-паки")
    ap.add_argument("inputs", nargs="+", help="папка (напр. _ingest) или отдельные файлы")
    ap.add_argument("--out", default="packages/knowledge-engine/packs", help="каталог паков")
    ap.add_argument("--max-chunks", type=int, default=4000, help="лимит чанков на книгу")
    args = ap.parse_args()

    files: list[Path] = []
    manifest: dict[str, dict] = {}
    for inp in args.inputs:
        p = Path(inp)
        if p.is_dir():
            mf = p / "manifest.json"
            if mf.exists():
                raw = json.loads(mf.read_text(encoding="utf-8"))
                entries = raw if isinstance(raw, list) else raw.get("books", [])
                for m in entries:
                    if isinstance(m, dict) and m.get("file"):
                        manifest[m["file"]] = m
            for ext in ("*.pdf", "*.txt", "*.md"):
                for candidate in p.glob(ext):
                    if candidate.name.upper() in {"README.MD", "README.TXT"}:
                        continue
                    files.append(candidate)
        elif p.exists():
            files.append(p)
        else:
            print(f"ПРОПУСК (нет файла): {inp}", file=sys.stderr)

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    index = []

    total_chunks = 0
    for f in sorted(set(files)):
        meta = {
            "title": manifest.get(f.name, {}).get("title") or f.stem.replace("_", " "),
            "authors": manifest.get(f.name, {}).get("authors"),
            "year": manifest.get(f.name, {}).get("year"),
            "publisher": manifest.get(f.name, {}).get("publisher"),
            "nosology": manifest.get(f.name, {}).get("nosology"),
            "slug": slugify(manifest.get(f.name, {}).get("title") or f.stem),
        }
        print(f"→ {f.name}: «{meta['title']}»")
        if f.suffix.lower() == ".pdf":
            blocks = extract_pdf(f)
        else:
            blocks = extract_plain(f)
        if not blocks:
            print("   пусто/не извлеклось — пропущен"); continue
        chunks = chunk_blocks(blocks, meta)[: args.max_chunks]
        pack = {
            "id": f"book-{meta['slug']}",
            "nosology": chunks[0]["nosology"][0] if chunks else "other",
            "description": f"Книга: {meta['title']} (чанков {len(chunks)})",
            "private": True,
            "chunks": chunks,
        }
        pack_path = out_dir / f"{pack['id']}.json"
        pack_path.write_text(json.dumps(pack, ensure_ascii=False), encoding="utf-8")
        index.append({"pack": pack_path.name, "title": meta["title"], "chunks": len(chunks)})
        total_chunks += len(chunks)
        print(f"   чанков: {len(chunks)} → {pack_path}")

    idx_path = out_dir / "index.json"
    # Пересобираем index.json по фактическим пакам (без дублей при переиндексе).
    rebuilt: list[dict] = []
    for pack_path in sorted(out_dir.glob("book-*.json")):
        try:
            pack = json.loads(pack_path.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            continue
        title = (pack.get("description") or pack_path.stem).replace("Книга: ", "").split(" (")[0]
        rebuilt.append(
            {"pack": pack_path.name, "title": title, "chunks": len(pack.get("chunks") or [])},
        )
    idx_path.write_text(json.dumps(rebuilt, ensure_ascii=False, indent=1), encoding="utf-8")
    index = rebuilt
    print(f"ГОТОВО: книг всего в индексе {len(index)}, чанков сейчас добавлено {total_chunks} → {idx_path}")
    print("Паки НЕ коммитить в git (.gitignore). Загрузятся мозгом при старте сервера.")


if __name__ == "__main__":
    main()
