import { Suspense } from "react";

import { PharmacistPanel } from "@/components/pharmacy/PharmacistPanel";
import { PharmacyChrome } from "@/components/pharmacy/PharmacyChrome";

export const metadata = {
  title: "Фармацевт · Аптека врача",
  description: "Ответ только по полям регистрационной выгрузки. Дозы и назначения не выдумываются.",
};

export default function PharmacyPharmacistPage() {
  return (
    <PharmacyChrome>
      <Suspense fallback={<p className="text-sm text-[var(--clinical-foreground-muted)]">Открываем форму…</p>}>
        <PharmacistPanel />
      </Suspense>
    </PharmacyChrome>
  );
}
