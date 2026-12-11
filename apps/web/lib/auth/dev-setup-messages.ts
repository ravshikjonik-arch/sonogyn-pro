/** Только локальная разработка. В production-сборку не попадает. */

export function devSetupMessage(flag: string | null): string | null {
  if (flag === "service_role") {
    return "Автовход на этом компьютере не настроен. Войдите email и паролем вручную.";
  }
  if (flag === "failed") {
    return "Автовход не удался. Войдите email и паролем вручную.";
  }
  return null;
}
