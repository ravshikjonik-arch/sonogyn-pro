export const DISCLAIMER =
  "Это не диагноз и не решение о родоразрешении. Класс считается только по введённым параметрам и одному выбранному стандарту. Пропущенные числа не достраиваются.";

export function result(partial) {
  return {
    status: partial.status,
    protocol: partial.protocol ?? null,
    protocolVersion: partial.protocolVersion ?? null,
    classification: partial.classification ?? null,
    classificationLabel: partial.classificationLabel ?? null,
    features: partial.features ?? [],
    explanations: partial.explanations ?? [],
    warnings: partial.warnings ?? [],
    limitations: partial.limitations ?? [],
    disclaimer: DISCLAIMER,
  };
}
