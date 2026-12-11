/** Единая формулировка для калькуляторов / CDSS (web + mobile). */
export const CDSS_SHORT_DISCLAIMER =
  "Не является диагнозом. Интерпретация — лечащий специалист." as const;

/** Текстовая подпись уровня стратификации (не заменяет ROM; дополняет цвет). */
export function cdssOradsCategoryBandLabel(category: number): string {
  if (category <= 1) return "Низкая категория стратификации (O-RADS)";
  if (category === 2) return "Обычно доброкачественная категория (O-RADS 2)";
  if (category === 3) return "Промежуточная категория (O-RADS 3)";
  if (category === 4) return "Повышенная категория (O-RADS 4)";
  return "Наивысшая категория стратификации (O-RADS 5)";
}

/** Фраза для протокола. Сторону не дописывает: её указывает врач. */
export function oradsProtocolSentence(
  category: number,
  risk: string,
  subject = "Образование яичника",
): string {
  const band = cdssOradsCategoryBandLabel(category);
  const riskText = risk.trim();
  const riskSentence =
    riskText && /%|Неоценим/i.test(riskText)
      ? ` Риск злокачественности по O-RADS US: ${riskText}.`
      : "";
  return `${subject} соответствует категории O-RADS ${category} (${band}).${riskSentence} ${CDSS_SHORT_DISCLAIMER}`;
}
