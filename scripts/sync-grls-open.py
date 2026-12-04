#!/usr/bin/env python3
"""Refresh the pharmacy index from the public ESNSI GRLS extract.

Source: classifier 26361, open data, no cabinet key.
Writes apps/web/lib/pharmacy/grls-index.json.
"""

from __future__ import annotations

import json
import re
import urllib.request
import zipfile
from io import BytesIO
from pathlib import Path

DOWNLOAD = "https://esnsi.gosuslugi.ru/public/api/v1/classifiers/26361/open-data/download"
ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "apps/web/lib/pharmacy/grls-index.json"


def main() -> None:
    request = urllib.request.Request(DOWNLOAD, headers={"User-Agent": "SonoGyn-grls-sync"})
    with urllib.request.urlopen(request, timeout=120) as response:
        payload = response.read()
    rows: dict[str, list[str]] = {}
    created = None
    revision = None
    with zipfile.ZipFile(BytesIO(payload)) as archive:
        for name in archive.namelist():
            match = re.search(r"Svedeniya_GRLS_(\d+)_", name)
            if match:
                revision = int(match.group(1))
            if not name.endswith(".json"):
                continue
            data = json.loads(archive.read(name))
            created = data.get("creationDate") or created
            names = {item["uid"]: item["techName"] for item in data["classifier"]["attributes"]}
            for record in data["data"]["records"]:
                fields = {
                    names.get(value["attributeUid"], ""): (value.get("value") or "").strip()
                    for value in record.get("attributeValues") or []
                }
                number = fields.get("RegistrationCertificateNumber") or ""
                trade = fields.get("TradeName") or ""
                if not number or not trade:
                    continue
                registered = fields.get("RegistrationCertificateDate") or ""
                ends = fields.get("RegistrationEndDate") or ""
                previous = rows.get(number)
                if previous is None or (previous[3] in {"", "-"} and ends not in {"", "-"}):
                    rows[number] = [number, trade, registered, ends]
    items = sorted(rows.values(), key=lambda row: (row[1].casefold(), row[0]))
    document = {
        "source": "ЕСНСИ, классификатор 26361 «Сведения ГРЛС для Единого сервиса ОПЦП»",
        "sourceUrl": "https://esnsi.gosuslugi.ru/classifiers/26361",
        "downloadUrl": DOWNLOAD,
        "registryUrl": "https://grls.minzdrav.gov.ru/GRLS.aspx",
        "revision": revision,
        "createdAt": created,
        "count": len(items),
        "items": items,
    }
    DEST.parent.mkdir(parents=True, exist_ok=True)
    DEST.write_text(json.dumps(document, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{DEST} {len(items)} records {created}")


if __name__ == "__main__":
    main()
