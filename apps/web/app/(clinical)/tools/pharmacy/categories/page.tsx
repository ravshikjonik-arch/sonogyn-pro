import { CategoryList } from "@/components/pharmacy/CategoryList";
import { PharmacyChrome } from "@/components/pharmacy/PharmacyChrome";

export const metadata = {
  title: "Категории · Аптека врача",
  description: "Двенадцать клинических полок. Препараты в них не размечены: нет лицензированного источника.",
};

export default function PharmacyCategoriesPage() {
  return (
    <PharmacyChrome>
      <CategoryList />
    </PharmacyChrome>
  );
}
