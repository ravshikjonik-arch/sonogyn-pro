# EAS — напоминание (iOS quota + Android)

**Аккаунт:** `yakrav7700` · профили: `apps/mobile/eas.json`

## ~1 декабря 2026 — iOS (после сброса free quota)

```bash
cd apps/mobile
npx eas-cli whoami

# Симулятор
npx eas-cli build --platform ios --profile preview-simulator --non-interactive

# Устройство / internal
npx eas-cli build --platform ios --profile preview --non-interactive
```

TestFlight: профиль `production` + `eas submit`.

## Android (можно в любой день — отдельная квота)

```bash
cd apps/mobile
npx eas-cli build --platform android --profile preview --non-interactive
```

APK: ссылка в выводе EAS → установка на телефон (разрешить unknown sources).

## Prod URLs в профиле preview

`EXPO_PUBLIC_WEB_APP_URL` / `EXPO_PUBLIC_API_BASE_URL` = `https://sonogyn-pro.ru`