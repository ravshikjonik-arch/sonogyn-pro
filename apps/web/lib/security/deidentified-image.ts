/** Client must send this before a new clinical image is stored. No OCR in this slice. */
export const DEIDENTIFIED_IMAGE_REQUIRED_MESSAGE =
  "Загрузка изображения отклонена: перед сохранением подтвердите, что снимок обезличен (поле deidentified: true). Имена на изображении в этой версии не распознаются.";

export function isDeidentifiedFlag(value: unknown): boolean {
  return value === true || value === "true";
}
