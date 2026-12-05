"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  LYMPH_NODE_LOCATIONS,
  describeLymphNodeWorksheet,
  emptyLymphNodeWorksheet,
  formatOneDecimalComma,
  isLymphNodeDescriptionComplete,
  lymphNodeLimitations,
  lymphNodeLongShortRatio,
  type ElastographyUnit,
  type LymphNodeContourValue,
  type LymphNodeEchogenicityValue,
  type LymphNodeHilumValue,
  type LymphNodeHomogeneityValue,
  type LymphNodeLocationId,
  type LymphNodeShapeValue,
  type LymphNodeVascularity,
  type LymphNodeWorksheet as LymphNodeWorksheetState,
  type MorphologyAssessment,
} from "@/lib/lymph-node/describe-lymph-node";

const controlClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinical-primary)]";

const chipClass = `${controlClass} rounded-full border px-3 py-1 text-sm font-semibold`;

const ASSESSMENTS: { id: MorphologyAssessment; label: string }[] = [
  { id: "not_assessed", label: "не оценено" },
  { id: "detected", label: "выявлено" },
  { id: "not_detected", label: "не выявлено" },
  { id: "unknown", label: "неясно" },
];

const SHAPE_VALUES: { id: LymphNodeShapeValue; label: string }[] = [
  { id: "oval", label: "овальная" },
  { id: "round", label: "округлая" },
  { id: "irregular", label: "неправильная" },
];

const CONTOUR_VALUES: { id: LymphNodeContourValue; label: string }[] = [
  { id: "smooth", label: "ровный" },
  { id: "uneven", label: "неровный" },
];

const ECHO_VALUES: { id: LymphNodeEchogenicityValue; label: string }[] = [
  { id: "hypoechoic", label: "гипоэхогенный" },
  { id: "isoechoic", label: "изоэхогенный" },
  { id: "hyperechoic", label: "гиперэхогенный" },
];

const HOMOGENEITY_VALUES: { id: LymphNodeHomogeneityValue; label: string }[] = [
  { id: "homogeneous", label: "однородная" },
  { id: "heterogeneous", label: "неоднородная" },
];

const HILUM_VALUES: { id: LymphNodeHilumValue; label: string }[] = [
  { id: "preserved", label: "сохранены" },
  { id: "displaced", label: "смещены" },
  { id: "not_identified", label: "не определяются" },
];

const VASCULAR_VALUES: { id: Exclude<LymphNodeVascularity, "not_assessed">; label: string }[] = [
  { id: "hilar", label: "воротный" },
  { id: "peripheral", label: "периферический" },
  { id: "mixed", label: "смешанный" },
  { id: "avascular", label: "аваскулярный" },
  { id: "unclear", label: "неясно" },
];

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!trimmed || trimmed === "." || trimmed === "-" || trimmed === "-.") return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

function chipTone(active: boolean): string {
  return active
    ? "border-[var(--clinical-primary)] bg-[var(--clinical-muted)] text-[var(--clinical-primary-deep)]"
    : "border-[var(--clinical-border)] bg-[var(--clinical-card)] text-[var(--clinical-foreground)]";
}

function ChoiceChips<T extends string>({
  legend,
  value,
  options,
  onChange,
  disabled = false,
}: {
  legend: string;
  value: T | null;
  options: readonly { id: T; label: string }[];
  onChange: (id: T) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-2 disabled:opacity-60">
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="flex min-w-0 flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`${chipClass} ${chipTone(value === option.id)}`}
            aria-pressed={value === option.id}
            disabled={disabled}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function MillimetreField({
  id,
  label,
  value,
  onChange,
  placeholder = "мм",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label htmlFor={id} className="block min-w-0 text-sm font-semibold">
      {label}
      <Input
        id={id}
        className="mt-1 min-w-0 max-w-full"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function LymphNodeWorksheet() {
  const phiId = useId();
  const fileId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [worksheet, setWorksheet] = useState<LymphNodeWorksheetState>(emptyLymphNodeWorksheet);
  const [longRaw, setLongRaw] = useState("");
  const [shortRaw, setShortRaw] = useState("");
  const [cortexRaw, setCortexRaw] = useState("");
  const [elastoRaw, setElastoRaw] = useState("");
  const [frame, setFrame] = useState<File | null>(null);
  const [phiClear, setPhiClear] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState("");

  useEffect(() => {
    if (!frame || !phiClear) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(frame);
    setPreviewUrl(url);
    return () => {
      setPreviewUrl((current) => (current === url ? null : current));
      URL.revokeObjectURL(url);
    };
  }, [frame, phiClear]);

  const model: LymphNodeWorksheetState = {
    ...worksheet,
    longAxisMm: parseOptionalNumber(longRaw),
    shortAxisMm: parseOptionalNumber(shortRaw),
    cortexThicknessMm: parseOptionalNumber(cortexRaw),
    vascularity: worksheet.cdcPerformed ? worksheet.vascularity : "not_assessed",
    elastographyValue: worksheet.elastographyPerformed ? parseOptionalNumber(elastoRaw) : null,
  };
  const description = describeLymphNodeWorksheet(model);
  const limitations = lymphNodeLimitations(model);
  const ratio = lymphNodeLongShortRatio(model.longAxisMm, model.shortAxisMm);
  const complete = isLymphNodeDescriptionComplete(model);

  function clearFrame() {
    setFrame(null);
    setPhiClear(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function copyDescription() {
    try {
      await navigator.clipboard.writeText(description);
      setCopyNote("Описание скопировано.");
    } catch {
      setCopyNote("Выделите текст описания и скопируйте его на этом экране.");
    }
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-6 overflow-x-clip px-4 py-8 lg:px-8" data-e2e-lymph-node>
      <header className="min-w-0 space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-primary-deep)]">Бланк</p>
        <h1 className="break-words text-3xl font-black tracking-tight">Лимфоузлы</h1>
        <p className="max-w-2xl text-sm text-[var(--clinical-foreground-muted)]">Бланк врача. Детектор не подключён.</p>
      </header>

      <div className="grid min-w-0 max-w-full gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="min-w-0 space-y-4">
          <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">Кадр для своего просмотра</h2>
            <p className="text-sm text-[var(--clinical-foreground-muted)]">
              Файл остаётся в браузере. На сервер он не отправляется и никуда не сохраняется.
            </p>
            <input
              id={fileId}
              ref={fileRef}
              className="sr-only"
              type="file"
              accept="image/*"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null;
                setFrame(next);
                setPhiClear(false);
              }}
            />
            <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()}>
              {frame ? "Выбрать другой кадр" : "Выбрать кадр"}
            </Button>
            {frame ? <p className="text-sm">Кадр выбран и остаётся на этом экране.</p> : null}
            <div className="flex min-w-0 items-start gap-3">
              <Checkbox
                id={phiId}
                className="mt-0.5"
                checked={phiClear}
                disabled={!frame}
                onCheckedChange={(checked) => setPhiClear(checked === true)}
              />
              <label htmlFor={phiId} className="min-w-0 text-sm leading-snug">
                На кадре нет имени, даты рождения и номера исследования
              </label>
            </div>
            {frame && !phiClear ? (
              <p className="text-sm text-[var(--clinical-foreground-muted)]">
                Отметьте подтверждение — тогда кадр откроется только здесь.
              </p>
            ) : null}
            {frame && phiClear && previewUrl ? (
              // Object URL stays in this browser. next/image would try to optimize a file that must not leave the page.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Локальный просмотр кадра на этом экране"
                className="max-h-64 max-w-full rounded-2xl border border-[var(--clinical-border)] object-contain"
              />
            ) : null}
            {frame ? (
              <Button type="button" variant="secondary" onClick={clearFrame}>
                Убрать кадр
              </Button>
            ) : null}
          </section>

          <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <label htmlFor="lymph-location" className="block min-w-0 text-sm font-semibold">
              Локализация
              <select
                id="lymph-location"
                className={`${controlClass} mt-1 w-full min-w-0 max-w-full rounded-[var(--radius-control)] border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-2 text-sm`}
                value={worksheet.location ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  setWorksheet((current) => ({
                    ...current,
                    location: value ? (value as LymphNodeLocationId) : null,
                  }));
                }}
              >
                <option value="">Не выбрана</option>
                {LYMPH_NODE_LOCATIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            {worksheet.location ? null : (
              <p className="text-sm text-[var(--clinical-foreground-muted)]">Локализация не выбрана. Без неё описание неполное.</p>
            )}

            <div className="flex min-w-0 items-center justify-between gap-3">
              <label htmlFor="lymph-cdc" className="text-sm font-semibold">
                ЦДК выполнялось
              </label>
              <Switch
                id="lymph-cdc"
                checked={worksheet.cdcPerformed}
                onCheckedChange={(checked) =>
                  setWorksheet((current) => ({
                    ...current,
                    cdcPerformed: checked,
                    vascularity: checked ? current.vascularity : "not_assessed",
                  }))
                }
              />
            </div>
            <div className="flex min-w-0 items-center justify-between gap-3">
              <label htmlFor="lymph-elasto" className="text-sm font-semibold">
                Эластография выполнялась
              </label>
              <Switch
                id="lymph-elasto"
                checked={worksheet.elastographyPerformed}
                onCheckedChange={(checked) => {
                  setWorksheet((current) => ({ ...current, elastographyPerformed: checked }));
                  if (!checked) setElastoRaw("");
                }}
              />
            </div>
          </section>

          <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">Размеры, мм</h2>
            <div className="grid min-w-0 gap-3">
              <MillimetreField id="lymph-long" label="Длинная ось" value={longRaw} onChange={setLongRaw} />
              <MillimetreField id="lymph-short" label="Короткая ось" value={shortRaw} onChange={setShortRaw} />
              <MillimetreField id="lymph-cortex" label="Толщина коры" value={cortexRaw} onChange={setCortexRaw} />
            </div>
            <p className="break-words text-sm">
              {ratio != null ? `L/S: ${formatOneDecimalComma(ratio)}` : "L/S нет, пока не заданы обе оси."}
            </p>
          </section>

          <section className="min-w-0 space-y-4 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">Морфология</h2>
            <ChoiceChips
              legend="Форма"
              value={worksheet.shape}
              options={ASSESSMENTS}
              onChange={(shape) =>
                setWorksheet((current) => ({
                  ...current,
                  shape,
                  shapeValue: shape === "detected" ? current.shapeValue : null,
                }))
              }
            />
            {worksheet.shape === "detected" ? (
              <ChoiceChips
                legend="Вариант формы"
                value={worksheet.shapeValue}
                options={SHAPE_VALUES}
                onChange={(shapeValue) => setWorksheet((current) => ({ ...current, shapeValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Контур"
              value={worksheet.contour}
              options={ASSESSMENTS}
              onChange={(contour) =>
                setWorksheet((current) => ({
                  ...current,
                  contour,
                  contourValue: contour === "detected" ? current.contourValue : null,
                }))
              }
            />
            {worksheet.contour === "detected" ? (
              <ChoiceChips
                legend="Вариант контура"
                value={worksheet.contourValue}
                options={CONTOUR_VALUES}
                onChange={(contourValue) => setWorksheet((current) => ({ ...current, contourValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Эхогенность"
              value={worksheet.echogenicity}
              options={ASSESSMENTS}
              onChange={(echogenicity) =>
                setWorksheet((current) => ({
                  ...current,
                  echogenicity,
                  echogenicityValue: echogenicity === "detected" ? current.echogenicityValue : null,
                }))
              }
            />
            {worksheet.echogenicity === "detected" ? (
              <ChoiceChips
                legend="Вариант эхогенности"
                value={worksheet.echogenicityValue}
                options={ECHO_VALUES}
                onChange={(echogenicityValue) => setWorksheet((current) => ({ ...current, echogenicityValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Однородность"
              value={worksheet.homogeneity}
              options={ASSESSMENTS}
              onChange={(homogeneity) =>
                setWorksheet((current) => ({
                  ...current,
                  homogeneity,
                  homogeneityValue: homogeneity === "detected" ? current.homogeneityValue : null,
                }))
              }
            />
            {worksheet.homogeneity === "detected" ? (
              <ChoiceChips
                legend="Вариант однородности"
                value={worksheet.homogeneityValue}
                options={HOMOGENEITY_VALUES}
                onChange={(homogeneityValue) => setWorksheet((current) => ({ ...current, homogeneityValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Жировые ворота"
              value={worksheet.hilum}
              options={ASSESSMENTS}
              onChange={(hilum) =>
                setWorksheet((current) => ({
                  ...current,
                  hilum,
                  hilumValue: hilum === "detected" ? current.hilumValue : null,
                }))
              }
            />
            {worksheet.hilum === "detected" ? (
              <ChoiceChips
                legend="Вариант ворот"
                value={worksheet.hilumValue}
                options={HILUM_VALUES}
                onChange={(hilumValue) => setWorksheet((current) => ({ ...current, hilumValue }))}
              />
            ) : null}
            <ChoiceChips
              legend="Кистозные изменения"
              value={worksheet.cysticChanges}
              options={ASSESSMENTS}
              onChange={(cysticChanges) => setWorksheet((current) => ({ ...current, cysticChanges }))}
            />
            <ChoiceChips
              legend="Кальцинаты"
              value={worksheet.calcifications}
              options={ASSESSMENTS}
              onChange={(calcifications) => setWorksheet((current) => ({ ...current, calcifications }))}
            />
            <ChoiceChips
              legend="Некроз"
              value={worksheet.necrosis}
              options={ASSESSMENTS}
              onChange={(necrosis) => setWorksheet((current) => ({ ...current, necrosis }))}
            />
          </section>

          <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">ЦДК и эластография</h2>
            {worksheet.cdcPerformed ? (
              <ChoiceChips
                legend="Васкуляризация"
                value={worksheet.vascularity}
                options={[{ id: "not_assessed", label: "не оценено" }, ...VASCULAR_VALUES]}
                onChange={(vascularity) => setWorksheet((current) => ({ ...current, vascularity }))}
              />
            ) : (
              <p className="text-sm">ЦДК не выполнялось. Выбор васкуляризации выключен.</p>
            )}
            {worksheet.elastographyPerformed ? (
              <div className="min-w-0 space-y-3">
                <MillimetreField
                  id="lymph-elasto-value"
                  label="Число эластографии"
                  value={elastoRaw}
                  placeholder="число"
                  onChange={setElastoRaw}
                />
                <ChoiceChips
                  legend="Единица"
                  value={worksheet.elastographyUnit}
                  options={[
                    { id: "kpa" as ElastographyUnit, label: "кПа" },
                    { id: "m_s" as ElastographyUnit, label: "м/с" },
                  ]}
                  onChange={(elastographyUnit) => setWorksheet((current) => ({ ...current, elastographyUnit }))}
                />
              </div>
            ) : (
              <p className="text-sm">Эластография не выполнялась</p>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
          <section className="min-w-0 space-y-2 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4" aria-label="Ограничения">
            <h2 className="text-sm font-bold">Ограничения</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {limitations.map((item) => (
                <li key={item} className="break-words">
                  {item}
                </li>
              ))}
            </ul>
          </section>
          <section className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
            <h2 className="text-sm font-bold">Описание</h2>
            <p className="text-sm text-[var(--clinical-foreground-muted)]">
              {complete ? "Локализация указана." : "Описание неполное: локализация не выбрана."}
            </p>
            <pre className="max-w-full whitespace-pre-wrap break-words font-sans text-sm leading-relaxed [overflow-wrap:anywhere]">
              {description}
            </pre>
            <Button type="button" onClick={() => void copyDescription()}>
              Скопировать описание
            </Button>
            {copyNote ? (
              <p className="text-sm" role="status">
                {copyNote}
              </p>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
