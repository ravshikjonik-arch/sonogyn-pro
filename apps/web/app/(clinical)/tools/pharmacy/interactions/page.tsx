import { Suspense } from "react";

import { InteractionChecker } from "@/components/pharmacy/InteractionChecker";
import { PharmacyChrome } from "@/components/pharmacy/PharmacyChrome";

export const metadata = {
  title: "Взаимодействия · Аптека врача",
  description: "Сверка названий с регистрационной выгрузкой. Корпус взаимодействий не загружен.",
};

export default function PharmacyInteractionsPage() {
  return (
    <PharmacyChrome>
      <Suspense fallback={<p className="text-sm text-[var(--clinical-foreground-muted)]">Открываем сверку…</p>}>
        <InteractionChecker />
      </Suspense>
    </PharmacyChrome>
  );
}
