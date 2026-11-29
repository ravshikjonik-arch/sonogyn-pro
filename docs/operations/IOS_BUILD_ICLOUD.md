# iOS: локальная сборка и ловушка iCloud

## Симптом

`xcodebuild` падает в **ReactCodegen** / `react-native-svg`:

- в `rnsvg.h` / `rnsvg-generated.mm` появляются имена с пробелом: `NativeSvgRenderableModule 2Spec`
- ObjC: `expected unqualified-id`, redefinition `__hostFunction_*`
- `pod install`: `ExpoAsset` vs `ExpoAsset 2`

## Причина

В `node_modules` тысячи файлов-дубликатов macOS с суффиксом **` 2`** (конфликт **iCloud** на `Desktop` / синхронизируемых папках). Codegen считает их вторыми TurboModule spec.

Проверка:

```bash
find node_modules -name '* 2*' 2>/dev/null | wc -l
# норма: 0
```

## Восстановление (локально)

```bash
# из корня monorepo
rm -rf node_modules apps/mobile/node_modules apps/web/node_modules
corepack pnpm install:deps

cd apps/mobile/ios
rm -rf build/generated
pod install

# Simulator (пример)
xcodebuild -workspace SonoGynPro.xcworkspace -scheme SonoGynPro \
  -configuration Debug -sdk iphonesimulator \
  -destination 'platform=iOS Simulator,name=iPhone 17 Pro' build
```

Или из `apps/mobile`:

```bash
npx expo run:ios
```

**Workspace:** `apps/mobile/ios/SonoGynPro.xcworkspace` (не `ExpoAppDev`).

## Профилактика

1. Держать репозиторий **вне iCloud Desktop** (например `~/Developer/`) или отключить синхронизацию папки проекта.
2. В `.gitignore` уже есть `node_modules` — не коммитить и не копировать дерево зависимостей в облако.
3. Перед «странным» iOS codegen — снова `wc -l` на `* 2*`.

## JS-слой (без Xcode)

```bash
corepack pnpm --filter @repo/mobile check
```

## Облако EAS (чище локали)

Профиль симулятора: `preview-simulator` в `apps/mobile/eas.json`.

```bash
cd apps/mobile
npx eas-cli build --platform ios --profile preview-simulator --non-interactive
```

Prod-внутренняя / TestFlight: `preview` или `production` (нужны credentials в EAS).

## EAS (облако)

Профиль `preview-simulator` — сборка под симулятор без Apple signing.

**2026-11-29:** очередь стартовала, но **free quota iOS builds исчерпана** (сброс ~1 день). Локальный `xcodebuild` / `expo run:ios` — основной путь до сброса или апгрейда плана на [expo.dev/billing](https://expo.dev/accounts/yakrav7700/settings/billing).

## Статус (2026-11-29)

| Проверка | Результат |
|----------|-----------|
| `@repo/mobile check` | OK |
| `xcodebuild` → iPhone 17 Pro Simulator | **BUILD SUCCEEDED** после чистого `install:deps` |
| `expo run:ios` → натив | **Build Succeeded**, установка на симулятор |
| Metro bundle | если `Unable to resolve "./bishop.js"` — импорты в `toolRegistry.ts` / `clinicalBrain.ts` без `.js` (Metro + pnpm monorepo) |
| EAS `preview-simulator` | не стартовал — лимит Free |