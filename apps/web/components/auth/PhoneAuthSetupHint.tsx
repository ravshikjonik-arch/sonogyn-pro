"use client";

type PhoneAuthSetupHintProps = {
  visible: boolean;
};

/**
 * В production не показывает и не кладёт в скрипт страницы имена ключей.
 * Подсказка остаётся только в локальной сборке.
 */
export function PhoneAuthSetupHint({ visible }: PhoneAuthSetupHintProps) {
  if (process.env.NODE_ENV === "production" || !visible) return null;
  // В боевой сборке эта ветка вырезается, файл подсказки в скрипт страницы не входит.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PhoneAuthSetupHintDev } = require("./PhoneAuthSetupHintDev") as typeof import("./PhoneAuthSetupHintDev");
  return <PhoneAuthSetupHintDev />;
}
